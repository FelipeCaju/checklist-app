import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ProgressBar from '@/components/ProgressBar';
import ItemCard from '@/components/run/ItemCard';
import { Button } from '@/components/ui/button';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Play, Send, Loader2 } from 'lucide-react';
import { getPosition, distanceMeters, logAudit, itemProgress } from '@/lib/checklist';
import { isExecutionExecutor } from '@/lib/executions';
import OutOfRadiusMap from '@/components/run/OutOfRadiusMap';

export default function RunExecution() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [exec, setExec] = useState(null);
  const [busy, setBusy] = useState(false);
  const [uploadingItems, setUploadingItems] = useState(() => new Set());
  const [radiusMap, setRadiusMap] = useState({ open: false, workerPos: null, location: null });
  const execRef = useRef(null);
  const persistenceQueueRef = useRef(Promise.resolve());

  useEffect(() => {
    base44.entities.Execution.get(id).then((execution) => {
      execRef.current = execution;
      setExec(execution);
    });
  }, [id]);

  if (!exec) return <p className="text-slate-400">Carregando...</p>;

  const isExecutor = isExecutionExecutor(exec, user);
  const editable = isExecutor && ['em_execucao', 'correcao_solicitada'].includes(exec.status);
  const p = itemProgress(exec.items);

  const persist = async (patch) => {
    const next = { ...execRef.current, ...patch };
    execRef.current = next;
    setExec(next);
    const save = persistenceQueueRef.current
      .catch(() => undefined)
      .then(() => base44.entities.Execution.update(id, patch));
    persistenceQueueRef.current = save;
    await save;
  };

  const start = async () => {
    setBusy(true);
    const pos = await getPosition();
    if (exec.requires_start_location && !pos) {
      toast({ title: 'Localização necessária', description: 'Permita o acesso à localização para iniciar.', variant: 'destructive' });
      setBusy(false);
      return;
    }
    let out_of_radius = false;
    if (pos && exec.location_id) {
      const loc = await base44.entities.Location.get(exec.location_id);
      if (loc?.latitude != null && loc?.longitude != null) {
        const dist = Math.round(distanceMeters(pos, loc));
        out_of_radius = dist > (loc.allowed_radius || 200);
        if (out_of_radius && exec.requires_start_location) {
          setRadiusMap({ open: true, workerPos: pos, location: loc });
          setBusy(false);
          return;
        }
        if (out_of_radius) toast({ title: 'Fora do raio do local', description: 'O registro será marcado como fora do raio.' });
      }
    }
    await persist({
      status: 'em_execucao',
      started_at: new Date().toISOString(),
      start_latitude: pos?.latitude,
      start_longitude: pos?.longitude,
      start_accuracy: pos?.accuracy,
      out_of_radius,
    });
    await logAudit(user, 'Execution', id, 'execucao_iniciada', exec.template_name, pos);
    setBusy(false);
  };

  const submit = async () => {
    if (uploadingItems.size > 0) {
      toast({ title: 'Fotos ainda estão sendo enviadas', description: 'Aguarde o término dos anexos antes de finalizar.', variant: 'destructive' });
      return;
    }
    const missing = exec.items.filter((i) =>
      (i.required && (!i.status || i.status === 'pendente')) ||
      (i.photo_required && (i.photos || []).length === 0) ||
      (i.observation_required && !i.observation) ||
      (i.needs_correction && !i.observation)
    );
    if (missing.length) {
      toast({ title: 'Itens obrigatórios pendentes', description: `${missing.length} item(ns) precisam ser preenchidos.`, variant: 'destructive' });
      return;
    }
    setBusy(true);
    const pos = await getPosition();
    const now = new Date();

    // Calcula tempo excedido se finalizou depois do horário final previsto
    let overtimeMinutes = 0;
    if (exec.scheduled_date && exec.end_time) {
      const endDateTime = new Date(`${exec.scheduled_date}T${exec.end_time}:00`);
      if (now > endDateTime) {
        overtimeMinutes = Math.round((now.getTime() - endDateTime.getTime()) / 60000);
      }
    }

    await persist({
      status: exec.requires_approval ? 'aguardando_aprovacao' : 'aprovado',
      finished_at: now.toISOString(),
      submitted_at: now.toISOString(),
      overtime_minutes: overtimeMinutes,
      items: exec.items.map((i) => ({ ...i, needs_correction: false })),
    });
    await logAudit(user, 'Execution', id, 'execucao_enviada', exec.template_name, pos);
    setBusy(false);
    toast({ title: 'Checklist enviado', description: exec.requires_approval ? 'Aguardando aprovação.' : 'Concluído.' });
    navigate('/meus-checklists');
  };

  const updateItem = async (index, nextOrUpdater) => {
    const currentItem = execRef.current.items[index];
    const next = typeof nextOrUpdater === 'function'
      ? nextOrUpdater(currentItem)
      : nextOrUpdater;
    const items = execRef.current.items.map((x, i) => (i === index ? next : x));
    await persist({ items });
  };

  const updateUploadState = (index, uploading) => {
    setUploadingItems((current) => {
      const next = new Set(current);
      if (uploading) next.add(index);
      else next.delete(index);
      return next;
    });
  };

  return (
    <div>
      <PageHeader back title={exec.template_name} subtitle={`${exec.location_name || ''} ${exec.location_address ? '· ' + exec.location_address : ''}`}>
        <StatusBadge status={exec.status} />
      </PageHeader>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="grid gap-3 text-sm text-slate-600 sm:grid-cols-2">
          <p>Data prevista: {exec.scheduled_date ? new Date(exec.scheduled_date + 'T00:00:00').toLocaleDateString('pt-BR') : '—'}</p>
          <p>Horário: {exec.start_time || '—'} às {exec.end_time || exec.due_at || '—'}</p>
          <p>Aprovador: {exec.approver_name || '—'}</p>
          <p>Prioridade: {exec.priority}</p>
          <p>Início: {exec.started_at ? new Date(exec.started_at).toLocaleString('pt-BR') : '—'}</p>
        </div>
        {exec.instructions && <p className="rounded-xl bg-slate-50 p-4 text-sm text-slate-600">{exec.instructions}</p>}
        {exec.status === 'correcao_solicitada' && exec.approval_comment && (
          <p className="rounded-xl bg-orange-50 p-4 text-sm text-orange-800">Correção solicitada: {exec.approval_comment}</p>
        )}
        {exec.start_latitude != null && (
          <p className="flex items-center gap-1 text-xs text-slate-400">
            <MapPin className="w-3 h-3" />{exec.start_latitude.toFixed(5)}, {exec.start_longitude?.toFixed(5)}
            {exec.out_of_radius && <span className="text-amber-600">· fora do raio permitido</span>}
          </p>
        )}
        <ProgressBar {...p} />
        {isExecutor && exec.status === 'disponivel' && (
          <Button size="lg" className="w-full" disabled={busy} onClick={start}>
            {busy ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Play className="w-4 h-4 mr-2" />}Iniciar checklist
          </Button>
        )}
        {!isExecutor && <p className="text-sm text-amber-600">Somente o executor definido pode responder este checklist.</p>}
      </div>

      <div className="mt-8 space-y-4">
        {exec.items.map((item, i) => (
          <ItemCard
            key={i}
            item={item}
            index={i}
            disabled={!editable}
            onChange={(next) => updateItem(i, next)}
            onUploadStateChange={updateUploadState}
          />
        ))}
      </div>

      {editable && (
        <div className="sticky bottom-0 mt-8 -mx-4 border-t border-slate-200 bg-white/90 px-4 py-4 pb-6 backdrop-blur sm:mx-0 sm:rounded-2xl sm:border safe-bottom">
          <Button size="lg" className="w-full" disabled={busy || uploadingItems.size > 0} onClick={submit}>
            {(busy || uploadingItems.size > 0) ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Send className="w-4 h-4 mr-2" />}
            {uploadingItems.size > 0 ? 'Aguardando envio das fotos...' : 'Finalizar e enviar para aprovação'}
          </Button>
        </div>
      )}

      <OutOfRadiusMap
        open={radiusMap.open}
        onOpenChange={(o) => setRadiusMap((s) => ({ ...s, open: o }))}
        workerPos={radiusMap.workerPos}
        location={radiusMap.location}
      />
    </div>
  );
}

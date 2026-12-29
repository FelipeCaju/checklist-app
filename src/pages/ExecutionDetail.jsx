import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import useCurrentUser from '@/hooks/useCurrentUser';
import PageHeader from '@/components/PageHeader';
import StatusBadge from '@/components/StatusBadge';
import ProgressBar from '@/components/ProgressBar';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Image } from '@/components/ui/image';
import { useToast } from '@/components/ui/use-toast';
import { MapPin, Check, X, RotateCcw, Ban } from 'lucide-react';
import { canApprove, canManage, logAudit, itemProgress } from '@/lib/checklist';
import ConfirmDialog from '@/components/ConfirmDialog';
import PhotoLightbox from '@/components/PhotoLightbox';

const ITEM_LABELS = { pendente: 'Pendente', concluido: 'Concluído', nao_conforme: 'Não conforme', nao_aplicavel: 'Não aplicável' };

export default function ExecutionDetail() {
  const { id } = useParams();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [exec, setExec] = useState(null);
  const [comment, setComment] = useState('');
  const [itemObs, setItemObs] = useState({});
  const [correctItems, setCorrectItems] = useState([]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [photoViewer, setPhotoViewer] = useState({ open: false, photos: [], index: 0 });

  useEffect(() => { base44.entities.Execution.get(id).then(setExec); }, [id]);
  if (!exec) return <p className="text-slate-400">Carregando...</p>;

  const isApprover = canApprove(user) && exec.executor_id !== user?.id;
  const pending = exec.status === 'aguardando_aprovacao';
  const p = itemProgress(exec.items);

  const cancelExec = async () => {
    await base44.entities.Execution.update(id, { status: 'cancelado' });
    await logAudit(user, 'Execution', id, 'execucao_cancelada', exec.template_name);
    setExec({ ...exec, status: 'cancelado' });
    setCancelOpen(false);
    toast({ title: 'Execução cancelada' });
  };

  const decide = async (decision) => {
    // Se reprovar, observações geral e por item são obrigatórias
    if (decision === 'reprovado') {
      if (!comment.trim()) {
        toast({ title: 'Observação geral obrigatória para reprovar', variant: 'destructive' });
        return;
      }
      const missingItems = exec.items.filter((_, i) => !itemObs[i] || !itemObs[i].trim());
      if (missingItems.length) {
        toast({ title: 'Observação por item obrigatória', description: 'Todos os itens precisam de observação ao reprovar.', variant: 'destructive' });
        return;
      }
    }

    const patch = {
      status: decision,
      approval_comment: comment,
      approved_at: new Date().toISOString(),
      approver_id: user.id,
      approver_name: user.full_name || user.email,
    };

    // Salva observações do aprovador em cada item
    if (Object.keys(itemObs).length > 0 || decision === 'correcao_solicitada') {
      patch.items = exec.items.map((it, i) => ({
        ...it,
        approver_observation: itemObs[i] || it.approver_observation || '',
        needs_correction: decision === 'correcao_solicitada' ? correctItems.includes(i) : false,
      }));
    }

    await base44.entities.Execution.update(id, patch);
    await logAudit(user, 'Execution', id, decision === 'aprovado' ? 'execucao_aprovada' : decision === 'reprovado' ? 'execucao_reprovada' : 'correcao_solicitada', comment);
    setExec({ ...exec, ...patch });
    setComment('');
    setItemObs({});
    toast({ title: 'Decisão registrada' });
  };

  const minutes = exec.started_at && exec.submitted_at
    ? Math.round((new Date(exec.submitted_at) - new Date(exec.started_at)) / 60000) : null;

  return (
    <div>
      <PageHeader back title={exec.template_name} subtitle={`${exec.location_name || ''} · Executor: ${exec.executor_name || '—'}`}>
        <StatusBadge status={exec.status} />
      </PageHeader>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-3 text-sm text-slate-600">
        <div className="grid gap-2 sm:grid-cols-2">
          <p>Início: {exec.started_at ? new Date(exec.started_at).toLocaleString('pt-BR') : '—'}</p>
          <p>Envio: {exec.submitted_at ? new Date(exec.submitted_at).toLocaleString('pt-BR') : '—'}</p>
          <p>Tempo total: {minutes != null ? `${minutes} min` : '—'}</p>
          <p>Aprovador: {exec.approver_name || '—'}</p>
          {exec.overtime_minutes > 0 && <p className="text-red-600 font-medium">Tempo excedido: {exec.overtime_minutes} min além do previsto</p>}
        </div>
        {exec.start_latitude != null && (
          <p className="flex items-center gap-1 text-xs text-slate-400"><MapPin className="w-3 h-3" />{exec.start_latitude.toFixed(5)}, {exec.start_longitude?.toFixed(5)}{exec.out_of_radius && ' · fora do raio'}</p>
        )}
        <ProgressBar {...p} />
        {exec.approval_comment && <p className="rounded-xl bg-slate-50 p-4">Comentário: {exec.approval_comment}</p>}
      </div>

      <div className="mt-8 space-y-4">
        {exec.items.map((it, i) => (
          <div key={i} className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div className="min-w-0 flex-1 space-y-2">
                <p className="font-medium text-slate-900">{i + 1}. {it.description_snapshot}</p>
                <p className="text-sm text-slate-500 mt-0.5">Resposta: {it.response_value || '—'}</p>
                {it.observation && (
                  <div className="rounded-lg bg-slate-50 px-3 py-2 text-sm text-slate-700">
                    <span className="font-medium text-slate-500">Observação:</span> {it.observation}
                  </div>
                )}
                {it.approver_observation && (
                  <div className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-800">
                    <span className="font-medium">Obs. do aprovador:</span> {it.approver_observation}
                  </div>
                )}
                {it.completed_at && <p className="text-xs text-slate-400 mt-1">{new Date(it.completed_at).toLocaleString('pt-BR')}{it.latitude != null && ` · ${it.latitude.toFixed(5)}, ${it.longitude?.toFixed(5)}`}</p>}
              </div>
              <span className={`w-fit shrink-0 rounded-full px-2.5 py-0.5 text-xs ${it.status === 'nao_conforme' ? 'bg-red-100 text-red-700' : it.status === 'concluido' ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}`}>
                {ITEM_LABELS[it.status] || 'Pendente'}
              </span>
            </div>
            {(it.photos || []).length > 0 && (
              <div className="mt-3 flex flex-wrap gap-2">
                {it.photos.map((url, photoIndex) => (
                  <button
                    key={url}
                    type="button"
                    className="h-24 w-24 overflow-hidden rounded-lg focus:outline-none focus:ring-2 focus:ring-slate-900 focus:ring-offset-2"
                    onClick={() => setPhotoViewer({ open: true, photos: it.photos || [], index: photoIndex })}
                  >
                    <Image
                      src={url}
                      className="h-24 w-24 rounded-lg object-cover"
                      alt="Foto da execução"
                      onError={() => toast({
                        title: 'Não foi possível carregar a foto',
                        description: 'O anexo salvo está indisponível ou possui uma URL inválida.',
                        variant: 'destructive',
                      })}
                    />
                  </button>
                ))}
              </div>
            )}
            {isApprover && pending && (
              <div className="mt-3 space-y-2">
                <Textarea rows={2} placeholder="Observação do aprovador para este item" value={itemObs[i] || ''} onChange={(e) => setItemObs((p) => ({ ...p, [i]: e.target.value }))} />
                <label className="flex items-center gap-2 text-xs text-slate-500">
                  <input type="checkbox" checked={correctItems.includes(i)} onChange={(e) => setCorrectItems(e.target.checked ? [...correctItems, i] : correctItems.filter((x) => x !== i))} />
                  Marcar este item para correção
                </label>
              </div>
            )}
          </div>
        ))}
      </div>

      {canManage(user) && exec.status === 'disponivel' && (
        <div className="mt-8 flex justify-end">
          <Button variant="destructive" onClick={() => setCancelOpen(true)}><Ban className="w-4 h-4 mr-1.5" />Cancelar execução</Button>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title="Cancelar execução"
        description="Tem certeza que deseja cancelar esta execução? O funcionário não poderá iniciá-la."
        confirmLabel="Cancelar execução"
        destructive
        onConfirm={cancelExec}
      />
      <PhotoLightbox
        photos={photoViewer.photos}
        initialIndex={photoViewer.index}
        open={photoViewer.open}
        onOpenChange={(open) => setPhotoViewer((s) => ({ ...s, open }))}
      />
      {isApprover && pending && (
        <div className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 space-y-3">
          <p className="font-medium">Decisão de aprovação</p>
          <Textarea rows={3} placeholder="Observação geral (obrigatória para reprovar ou solicitar correção)" value={comment} onChange={(e) => setComment(e.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button onClick={() => decide('aprovado')}><Check className="w-4 h-4 mr-1.5" />Aprovar</Button>
            <Button variant="destructive" onClick={() => decide('reprovado')}><X className="w-4 h-4 mr-1.5" />Reprovar</Button>
            <Button variant="outline" onClick={() => decide('correcao_solicitada')}><RotateCcw className="w-4 h-4 mr-1.5" />Solicitar correção</Button>
          </div>
        </div>
      )}
      {pending && !isApprover && (
        <p className="mt-8 text-sm text-amber-600">O executor não pode aprovar a própria execução.</p>
      )}
    </div>
  );
}

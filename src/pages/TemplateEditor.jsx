import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import ItemEditor from '@/components/templates/ItemEditor';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Plus, Save, Send } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { logAudit } from '@/lib/checklist';

const emptyItem = (order) => ({
  description: '', instructions: '', order_number: order, response_type: 'concluido',
  required: true, photo_required: false, observation_required: false, location_required: false,
  allows_not_applicable: false, active: true,
});

const flags = [
  ['requires_approval', 'Exige aprovação'],
  ['requires_start_location', 'Exige localização no início'],
  ['requires_end_location', 'Exige localização no final'],
];

export default function TemplateEditor() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useCurrentUser();
  const isNew = id === 'novo';
  const orgId = user?.organization_id;
  const orgName = user?.organization_name;
  const [t, setT] = useState({
    name: '', description: '', category: '', instructions: '', version: 1, status: 'rascunho',
    requires_approval: true, requires_start_location: true, requires_end_location: false, items: [],
  });
  const [loading, setLoading] = useState(!isNew);

  useEffect(() => {
    if (isNew) return;
    base44.entities.ChecklistTemplate.get(id).then((data) => {
      setT({ ...data, items: data.items || [] });
      setLoading(false);
    });
  }, [id, isNew]);

  const set = (patch) => setT((prev) => ({ ...prev, ...patch }));

  const save = async (status) => {
    const payload = {
      name: t.name, description: t.description, category: t.category, instructions: t.instructions,
      status: status || t.status, version: t.version || 1,
      requires_approval: t.requires_approval, requires_start_location: t.requires_start_location,
      requires_end_location: t.requires_end_location, estimated_minutes: t.estimated_minutes,
      items: t.items.map((it, i) => ({ ...it, order_number: i + 1 })),
    };
    let saved;
    if (isNew) {
      payload.organization_id = orgId;
      payload.organization_name = orgName;
      saved = await base44.entities.ChecklistTemplate.create(payload);
    }
    else saved = await base44.entities.ChecklistTemplate.update(id, payload);
    await logAudit(user, 'ChecklistTemplate', saved.id || id, isNew ? 'modelo_criado' : 'modelo_editado', t.name);
    navigate('/modelos');
  };

  if (loading) return <p className="text-slate-400">Carregando...</p>;

  return (
    <div>
      <PageHeader back title={isNew ? 'Novo modelo' : 'Editar modelo'} subtitle="Defina os dados gerais e os itens do checklist">
        <Button variant="outline" onClick={() => save()} disabled={!t.name}><Save className="w-4 h-4 mr-1.5" />Salvar</Button>
        <Button onClick={() => save('publicado')} disabled={!t.name || t.items.length === 0}><Send className="w-4 h-4 mr-1.5" />Publicar</Button>
      </PageHeader>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 space-y-4">
        <div className="space-y-1">
          <Label>Nome do modelo *</Label>
          <Input placeholder="Ex: Auditoria de loja" value={t.name} onChange={(e) => set({ name: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <div className="space-y-1">
            <Label>Categoria</Label>
            <Input placeholder="Ex: Auditoria, Inspeção..." value={t.category || ''} onChange={(e) => set({ category: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>Tempo estimado (min)</Label>
            <Input type="number" value={t.estimated_minutes ?? ''} onChange={(e) => set({ estimated_minutes: Number(e.target.value) })} />
          </div>
        </div>
        <div className="space-y-1">
          <Label>Descrição</Label>
          <Textarea rows={2} value={t.description || ''} onChange={(e) => set({ description: e.target.value })} />
        </div>
        <div className="space-y-1">
          <Label>Instruções gerais para o executor</Label>
          <Textarea rows={3} value={t.instructions || ''} onChange={(e) => set({ instructions: e.target.value })} />
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {flags.map(([key, label]) => (
            <label key={key} className="flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2 text-sm">
              {label}<Switch checked={!!t[key]} onCheckedChange={(v) => set({ [key]: v })} />
            </label>
          ))}
        </div>
      </div>

      <div className="mt-10 mb-4 flex items-center justify-between">
        <h2 className="text-lg font-medium">Itens ({t.items.length})</h2>
        <Button variant="outline" onClick={() => set({ items: [...t.items, emptyItem(t.items.length + 1)] })}>
          <Plus className="w-4 h-4 mr-1.5" />Adicionar item
        </Button>
      </div>

      <div className="space-y-4">
        {t.items.map((item, i) => (
          <ItemEditor
            key={i}
            item={item}
            index={i}
            total={t.items.length}
            onChange={(next) => set({ items: t.items.map((x, j) => (j === i ? next : x)) })}
            onRemove={(idx) => set({ items: t.items.filter((_, j) => j !== idx) })}
            onMove={(idx, dir) => {
              const arr = [...t.items];
              const [it] = arr.splice(idx, 1);
              arr.splice(idx + dir, 0, it);
              set({ items: arr });
            }}
          />
        ))}
      </div>
    </div>
  );
}
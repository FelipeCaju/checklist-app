import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import * as SwitchPrimitives from '@radix-ui/react-switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { PasswordInput } from '@/components/ui/password-input';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { logAudit } from '@/lib/checklist';
import ConfirmDialog from '@/components/ConfirmDialog';

function ActiveToggle({ active, onClick }) {
  return (
    <div className="inline-flex min-w-[108px] items-center gap-2 rounded-full px-1 py-1 text-sm font-medium text-slate-600 transition hover:bg-slate-50">
      <SwitchPrimitives.Root
        checked={!!active}
        className="relative inline-flex h-[24px] w-[44px] shrink-0 cursor-pointer items-center rounded-full border border-slate-300 bg-white p-0.5 shadow-sm transition-colors data-[state=checked]:bg-red-600 data-[state=unchecked]:bg-slate-200"
        style={{ width: 44, height: 24, minHeight: 24 }}
        onCheckedChange={onClick}
        aria-label={active ? 'Funcionario ativo' : 'Funcionario inativo'}
      >
        <SwitchPrimitives.Thumb
          className="block h-[20px] w-[20px] rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-[20px] data-[state=checked]:bg-white data-[state=unchecked]:translate-x-0"
          style={{ width: 20, height: 20 }}
        />
      </SwitchPrimitives.Root>
      <span className={active ? 'whitespace-nowrap text-slate-700' : 'whitespace-nowrap text-slate-400'}>
        {active ? 'Ativo' : 'Inativo'}
      </span>
    </div>
  );
}

function FieldInput({ field, value, onChange }) {
  switch (field.type) {
    case 'textarea':
      return <Textarea rows={2} placeholder={field.label} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
    case 'switch':
      return <ActiveToggle active={!!value} onClick={onChange} />;
    case 'select':
      return <Select value={value || ''} onValueChange={onChange}><SelectTrigger><SelectValue placeholder={field.label} /></SelectTrigger><SelectContent>{field.options.map((o) => <SelectItem key={o.value} value={o.value}>{o.label}</SelectItem>)}</SelectContent></Select>;
    case 'number':
      return <Input type="number" placeholder={field.label} value={value ?? ''} onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)} />;
    case 'password':
      return <PasswordInput name={field.key} autoComplete={field.autoComplete} placeholder={field.label} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
    default:
      return <Input name={field.key} autoComplete={field.autoComplete} type={field.type || 'text'} placeholder={field.label} value={value || ''} onChange={(e) => onChange(e.target.value)} />;
  }
}

export default function RegistryPage({ entityName, title, subtitle, fields, auditPrefix, onCreate, onUpdate, onDelete, toggleActive, onToggleActive }) {
  const qc = useQueryClient();
  const { user } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({});
  const [confirmItem, setConfirmItem] = useState(null);
  const [toggleItem, setToggleItem] = useState(null);

  const isPlatformAdmin = user?.is_platform_admin === true;
  const orgId = user?.organization_id;
  const orgName = user?.organization_name;

  const { data: items = [] } = useQuery({
    queryKey: [entityName, orgId],
    queryFn: () => isPlatformAdmin
      ? base44.entities[entityName].list('-created_date', 200)
      : base44.entities[entityName].filter({ organization_id: orgId }, '-created_date', 200),
    enabled: isPlatformAdmin || !!orgId,
  });

  const listFields = fields.filter((f) => f.list);
  const isVisibleField = (field) => {
    if (field.computed) return false;
    if (field.createOnly && editing) return false;
    if (field.editOnly && !editing) return false;
    if (field.visibleWhen && !field.visibleWhen({ editing, form, user })) return false;
    return true;
  };
  const formFields = fields.filter(isVisibleField);

  const openNew = () => {
    const defaults = {};
    fields.forEach((f) => { if (f.default !== undefined) defaults[f.key] = f.default; });
    setEditing(null);
    setForm(defaults);
    setOpen(true);
  };

  const openEdit = (item) => {
    setEditing(item);
    setForm(item);
    setOpen(true);
  };
  const set = (key, val) => setForm((p) => ({ ...p, [key]: val }));

  const save = async () => {
    try {
      const data = {};
      formFields.filter((f) => !f.transient).forEach((f) => { if (form[f.key] !== undefined) data[f.key] = form[f.key]; });
      if (editing) {
        await base44.entities[entityName].update(editing.id, data);
        if (onUpdate) {
          try { await onUpdate(editing, data, form); } catch (e) { /* não bloqueia edição do registro */ }
        }
        await logAudit(user, entityName, editing.id, `${auditPrefix}_editado`, data.name);
        qc.invalidateQueries({ queryKey: [entityName] });
        setOpen(false);
      } else {
        if (orgId) {
          data.organization_id = orgId;
          data.organization_name = orgName;
        }
        if (onCreate) {
          const result = await onCreate({ ...form, organization_id: orgId, organization_name: orgName });
          if (result && typeof result === 'object') Object.assign(data, result);
        }
        const created = await base44.entities[entityName].create(data);
        await logAudit(user, entityName, created.id, `${auditPrefix}_criado`, data.name);
        qc.invalidateQueries({ queryKey: [entityName] });
        setOpen(false);
      }
    } catch (e) {
      // mantém o modal aberto com os dados preenchidos
    }
  };

  const remove = async () => {
    const item = confirmItem;
    if (!item) return;
    if (onDelete) {
      try { await onDelete(item); } catch (e) { /* não bloqueia exclusão do registro */ }
    }
    await base44.entities[entityName].delete(item.id);
    await logAudit(user, entityName, item.id, `${auditPrefix}_removido`, item.name);
    qc.invalidateQueries({ queryKey: [entityName] });
    setConfirmItem(null);
  };

  const toggle = async () => {
    const item = toggleItem;
    if (!item) return;
    const newActive = !item.active;
    try {
      if (onToggleActive) {
        await onToggleActive(item, newActive);
      }
      await base44.entities[entityName].update(item.id, { active: newActive });
      await logAudit(user, entityName, item.id, newActive ? `${auditPrefix}_ativado` : `${auditPrefix}_inativado`, item.name);
      qc.invalidateQueries({ queryKey: [entityName] });
      setToggleItem(null);
    } catch (e) {
      setToggleItem(null);
    }
  };

  const missingRequired = formFields.some((f) => f.required && !form[f.key]);

  return (
    <div>
      <PageHeader title={title} subtitle={subtitle}>
        <Button onClick={openNew}><Plus className="w-4 h-4 mr-1.5" />Novo</Button>
      </PageHeader>

      {items.length === 0 ? (
        <EmptyState title="Nenhum registro" description="Clique em Novo para começar." />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {items.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
              <div className="space-y-0.5">
                {listFields.map((f) => (
                  <p key={f.key} className={f.primary ? 'font-medium text-slate-900' : 'text-sm text-slate-500'}>
                    {f.render ? f.render(item) : (item[f.key] ?? '—')}
                  </p>
                ))}
              </div>
              <div className="flex min-w-[144px] items-center justify-end gap-1">
                <Button variant="ghost" size="icon" onClick={() => openEdit(item)}><Pencil className="w-4 h-4" /></Button>
                {toggleActive ? (
                  <ActiveToggle active={item.active} onClick={() => setToggleItem(item)} />
                ) : (
                  <Button variant="ghost" size="icon" onClick={() => setConfirmItem(item)}><Trash2 className="w-4 h-4 text-red-500" /></Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader><DialogTitle>{editing ? 'Editar registro' : 'Novo registro'}</DialogTitle></DialogHeader>
          <div className="space-y-3">
            {formFields.map((f) => (
              <div key={f.key} className={f.type === 'switch' ? 'flex items-center justify-between rounded-lg bg-slate-50 px-3 py-2' : ''}>
                {f.type !== 'switch' && <label className="text-sm text-slate-600 mb-1 block">{f.label}{f.required && ' *'}</label>}
                {f.type === 'switch' && <span className="text-sm text-slate-600">{f.label}</span>}
                <FieldInput field={f} value={form[f.key]} onChange={(v) => set(f.key, v)} />
              </div>
            ))}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button onClick={save} disabled={missingRequired}>Salvar</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={!!confirmItem}
        onOpenChange={(v) => !v && setConfirmItem(null)}
        title="Excluir registro"
        description="Tem certeza que deseja excluir este registro? Esta ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        onConfirm={remove}
      />

      {toggleActive && (
        <ConfirmDialog
          open={!!toggleItem}
          onOpenChange={(v) => !v && setToggleItem(null)}
          title={toggleItem?.active ? 'Inativar funcionário' : 'Ativar funcionário'}
          description={toggleItem?.active
            ? 'O funcionário perderá acesso ao sistema e não poderá realizar execuções em campo.'
            : 'O funcionário voltará a ter acesso ao sistema.'}
          confirmLabel="Confirmar"
          destructive={toggleItem?.active}
          onConfirm={toggle}
        />
      )}
    </div>
  );
}

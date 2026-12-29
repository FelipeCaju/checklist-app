import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const DEFAULT_FEATURES = {
  max_users: 5,
  max_templates: 10,
  max_executions_per_month: 100,
  max_locations: 5,
  max_storage_mb: 500,
  max_photos_per_checklist: 5,
  max_approvers: 1,
  max_admins: 1,
  gps_radius_meters: 100,
  allows_geofencing: true,
  allows_location_validation: true,
  requires_start_in_radius: true,
  can_upload_video: false,
  can_export_pdf: false,
  can_export_excel: false,
  can_use_action_plan: false,
  can_use_qrcode: false,
  can_use_recurrence: false,
  allows_notifications: false,
  can_use_tracking: false,
};

const LIMIT_FIELDS = [
  { key: 'max_users', label: 'Máx. usuários', hint: '-1 = ilimitado' },
  { key: 'max_templates', label: 'Máx. modelos', hint: '-1 = ilimitado' },
  { key: 'max_executions_per_month', label: 'Execuções/mês', hint: '-1 = ilimitado' },
  { key: 'max_locations', label: 'Máx. locais', hint: '-1 = ilimitado' },
  { key: 'max_storage_mb', label: 'Armazenamento (MB)', hint: '-1 = ilimitado' },
  { key: 'max_photos_per_checklist', label: 'Fotos por checklist' },
  { key: 'max_approvers', label: 'Máx. aprovadores', hint: '-1 = ilimitado' },
  { key: 'max_admins', label: 'Máx. administradores', hint: '-1 = ilimitado' },
  { key: 'gps_radius_meters', label: 'Raio GPS (m)', hint: '-1 = sem limite' },
];

const GPS_TOGGLES = [
  { key: 'allows_geofencing', label: 'Permite geofencing' },
  { key: 'allows_location_validation', label: 'Validar localização' },
  { key: 'requires_start_in_radius', label: 'Obrigatório iniciar no raio' },
];

const FEATURE_TOGGLES = [
  { key: 'can_upload_video', label: 'Upload de vídeo' },
  { key: 'can_export_pdf', label: 'Relatórios PDF' },
  { key: 'can_export_excel', label: 'Exportação Excel' },
  { key: 'can_use_action_plan', label: 'Plano de ação' },
  { key: 'can_use_qrcode', label: 'QR Code' },
  { key: 'can_use_recurrence', label: 'Recorrência de execuções' },
  { key: 'allows_notifications', label: 'Habilitar notificações de lembrete' },
  { key: 'can_use_tracking', label: 'Rastreamento de funcionários no mapa' },
];

export default function PlanForm({ open, plan, onClose, onSave }) {
  const [form, setForm] = useState({
    name: '', description: '', color: '#6366f1', order: 0, status: 'ativo',
    monthly_price: 0, annual_price: 0, trial_days: 0,
    features: { ...DEFAULT_FEATURES },
  });

  useEffect(() => {
    if (plan) {
      setForm({
        name: plan.name || '',
        description: plan.description || '',
        color: plan.color || '#6366f1',
        order: plan.order || 0,
        status: plan.status || 'ativo',
        monthly_price: (plan.monthly_price || 0) / 100,
        annual_price: (plan.annual_price || 0) / 100,
        trial_days: plan.trial_days || 0,
        features: { ...DEFAULT_FEATURES, ...(plan.features || {}) },
      });
    } else {
      setForm({
        name: '', description: '', color: '#6366f1', order: 0, status: 'ativo',
        monthly_price: 0, annual_price: 0, trial_days: 0,
        features: { ...DEFAULT_FEATURES },
      });
    }
  }, [plan, open]);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));
  const setFeature = (key, value) => setForm((p) => ({ ...p, features: { ...p.features, [key]: value } }));

  const save = () => {
    if (!form.name) return;
    onSave({
      ...form,
      monthly_price: Math.round(form.monthly_price * 100),
      annual_price: Math.round(form.annual_price * 100),
    });
  };

  return (
    <Dialog open={open} onOpenChange={onClose}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{plan ? 'Editar plano' : 'Novo plano'}</DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-2">
          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-900">Informações básicas</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Nome *</Label>
                <Input value={form.name} onChange={(e) => set({ name: e.target.value })} placeholder="Ex: Professional" />
              </div>
              <div>
                <Label>Cor</Label>
                <div className="flex gap-2">
                  <input type="color" value={form.color} onChange={(e) => set({ color: e.target.value })} className="h-9 w-12 rounded border border-input" />
                  <Input value={form.color} onChange={(e) => set({ color: e.target.value })} />
                </div>
              </div>
            </div>
            <div>
              <Label>Descrição</Label>
              <Input value={form.description} onChange={(e) => set({ description: e.target.value })} />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <Label>Ordem</Label>
                <Input type="number" value={form.order} onChange={(e) => set({ order: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Dias de teste</Label>
                <Input type="number" value={form.trial_days} onChange={(e) => set({ trial_days: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Status</Label>
                <Select value={form.status} onValueChange={(v) => set({ status: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ativo">Ativo</SelectItem>
                    <SelectItem value="inativo">Inativo</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-900">Preços (R$)</p>
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label>Valor mensal</Label>
                <Input type="number" step="0.01" value={form.monthly_price} onChange={(e) => set({ monthly_price: Number(e.target.value) })} />
              </div>
              <div>
                <Label>Valor anual</Label>
                <Input type="number" step="0.01" value={form.annual_price} onChange={(e) => set({ annual_price: Number(e.target.value) })} />
              </div>
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-900">Limites</p>
            <div className="grid gap-3 sm:grid-cols-3">
              {LIMIT_FIELDS.map((f) => (
                <div key={f.key}>
                  <Label>{f.label}</Label>
                  <Input type="number" value={form.features[f.key]} onChange={(e) => setFeature(f.key, Number(e.target.value))} />
                  {f.hint && <p className="text-[10px] text-slate-400 mt-0.5">{f.hint}</p>}
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-900">Configurações de GPS</p>
            <div className="space-y-2">
              {GPS_TOGGLES.map((t) => (
                <div key={t.key} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <Label className="text-sm font-normal">{t.label}</Label>
                  <Switch checked={form.features[t.key]} onCheckedChange={(v) => setFeature(t.key, v)} />
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <p className="text-sm font-medium text-slate-900">Recursos disponíveis</p>
            <div className="space-y-2">
              {FEATURE_TOGGLES.map((t) => (
                <div key={t.key} className="flex items-center justify-between rounded-lg border border-slate-200 px-3 py-2">
                  <Label className="text-sm font-normal">{t.label}</Label>
                  <Switch checked={form.features[t.key]} onCheckedChange={(v) => setFeature(t.key, v)} />
                </div>
              ))}
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={!form.name}>{plan ? 'Salvar' : 'Criar plano'}</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
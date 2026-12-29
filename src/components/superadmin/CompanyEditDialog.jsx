import React, { useState, useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

const STATUS_OPTIONS = [
  { value: 'ativa', label: 'Ativo' },
  { value: 'teste', label: 'Teste' },
  { value: 'pendente', label: 'Pendente' },
  { value: 'atrasada', label: 'Atrasado' },
  { value: 'inadimplente', label: 'Inadimplente' },
  { value: 'bloqueada', label: 'Bloqueado' },
  { value: 'suspensa', label: 'Suspenso' },
  { value: 'cancelada', label: 'Cancelado' },
  { value: 'expirada', label: 'Expirado' },
];

export default function CompanyEditDialog({ org, onClose }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [form, setForm] = useState({});
  const [saving, setSaving] = useState(false);

  const { data: plans = [] } = useQuery({
    queryKey: ['sa-plans'],
    queryFn: () => base44.entities.Plan.list('order', 50),
  });

  useEffect(() => {
    setForm({
      name: org.name || '',
      document: org.document || '',
      contact_name: org.contact_name || '',
      phone: org.phone || '',
      email: org.email || '',
      address: org.address || '',
      city: org.city || '',
      state: org.state || '',
      plan_id: org.plan_id || '',
      subscription_status: org.subscription_status || 'ativa',
      expires_at: org.expires_at ? org.expires_at.slice(0, 10) : '',
    });
  }, [org]);

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const save = async () => {
    setSaving(true);
    try {
      const selectedPlan = plans.find(p => p.id === form.plan_id);
      await base44.entities.Organization.update(org.id, {
        ...form,
        expires_at: form.expires_at ? new Date(form.expires_at).toISOString() : null,
        plan_name: selectedPlan?.name || org.plan_name,
      });
      toast({ title: 'Empresa atualizada' });
      queryClient.invalidateQueries(['sa-organizations']);
      onClose();
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  return (
    <Dialog open onOpenChange={onClose}>
      <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Editar empresa</DialogTitle>
        </DialogHeader>
        <div className="space-y-3 py-2">
          <div>
            <Label>Nome / Razão social</Label>
            <Input value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div>
            <Label>CNPJ</Label>
            <Input value={form.document} onChange={(e) => set({ document: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Responsável</Label>
              <Input value={form.contact_name} onChange={(e) => set({ contact_name: e.target.value })} />
            </div>
            <div>
              <Label>Telefone</Label>
              <Input value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
          </div>
          <div>
            <Label>E-mail</Label>
            <Input value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div>
            <Label>Endereço</Label>
            <Input value={form.address} onChange={(e) => set({ address: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Cidade</Label>
              <Input value={form.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div>
              <Label>Estado</Label>
              <Input value={form.state} onChange={(e) => set({ state: e.target.value })} />
            </div>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label>Plano</Label>
              <Select value={form.plan_id} onValueChange={(v) => set({ plan_id: v })}>
                <SelectTrigger><SelectValue placeholder="Selecione" /></SelectTrigger>
                <SelectContent>
                  {plans.map(p => <SelectItem key={p.id} value={p.id}>{p.name}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Status</Label>
              <Select value={form.subscription_status} onValueChange={(v) => set({ subscription_status: v })}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {STATUS_OPTIONS.map(s => <SelectItem key={s.value} value={s.value}>{s.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <div>
            <Label>Vencimento</Label>
            <Input type="date" value={form.expires_at} onChange={(e) => set({ expires_at: e.target.value })} />
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancelar</Button>
          <Button onClick={save} disabled={saving}>Salvar</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
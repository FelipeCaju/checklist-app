import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Plus, Pencil, Trash2 } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import PlanForm from '@/components/superadmin/PlanForm';
import ConfirmDialog from '@/components/ConfirmDialog';

const formatCurrency = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function SuperAdminPlans() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [formOpen, setFormOpen] = useState(false);
  const [editPlan, setEditPlan] = useState(null);
  const [deletePlan, setDeletePlan] = useState(null);

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['sa-plans'],
    queryFn: () => base44.entities.Plan.list('order', 50),
  });

  const save = async (data) => {
    try {
      if (editPlan) {
        await base44.entities.Plan.update(editPlan.id, data);
        toast({ title: 'Plano atualizado' });
      } else {
        await base44.entities.Plan.create(data);
        toast({ title: 'Plano criado' });
      }
      queryClient.invalidateQueries({ queryKey: ['sa-plans'] });
      setFormOpen(false);
      setEditPlan(null);
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const remove = async () => {
    const plan = deletePlan;
    if (!plan) return;
    try {
      await base44.entities.Plan.delete(plan.id);
      toast({ title: 'Plano excluído' });
      queryClient.invalidateQueries({ queryKey: ['sa-plans'] });
      setDeletePlan(null);
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  return (
    <div>
      <PageHeader title="Planos" subtitle="Crie e gerencie os planos da plataforma">
        <Button onClick={() => { setEditPlan(null); setFormOpen(true); }}>
          <Plus className="w-4 h-4" /> Novo plano
        </Button>
      </PageHeader>
      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : plans.length === 0 ? (
        <EmptyState title="Nenhum plano cadastrado" description="Crie seu primeiro plano para começar a vender" />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {plans.map((plan) => {
            const f = plan.features || {};
            return (
              <div key={plan.id} className="rounded-2xl border border-slate-200 bg-white p-5">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 rounded-full" style={{ backgroundColor: plan.color || '#6366f1' }} />
                    <h3 className="font-semibold text-slate-900">{plan.name}</h3>
                  </div>
                  {plan.status === 'inativo' && <span className="text-xs text-slate-400">Inativo</span>}
                </div>
                {plan.description && <p className="text-sm text-slate-500 mb-3">{plan.description}</p>}
                <div className="flex gap-4 mb-4">
                  <div>
                    <p className="text-xs text-slate-400">Mensal</p>
                    <p className="font-semibold">{formatCurrency(plan.monthly_price || 0)}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-400">Anual</p>
                    <p className="font-semibold">{formatCurrency(plan.annual_price || 0)}</p>
                  </div>
                  {plan.trial_days > 0 && (
                    <div>
                      <p className="text-xs text-slate-400">Teste</p>
                      <p className="font-semibold">{plan.trial_days} dias</p>
                    </div>
                  )}
                </div>
                <div className="space-y-1 text-xs text-slate-500 mb-4">
                  <p>Usuários: {f.max_users === -1 ? 'Ilimitado' : f.max_users}</p>
                  <p>Modelos: {f.max_templates === -1 ? 'Ilimitado' : f.max_templates}</p>
                  <p>Locais: {f.max_locations === -1 ? 'Ilimitado' : f.max_locations}</p>
                  <p>Raio GPS: {f.gps_radius_meters === -1 ? 'Sem limite' : `${f.gps_radius_meters}m`}</p>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => { setEditPlan(plan); setFormOpen(true); }}>
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setDeletePlan(plan)}>
                    <Trash2 className="w-3.5 h-3.5 text-red-500" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
      {formOpen && <PlanForm open={formOpen} plan={editPlan} onClose={() => { setFormOpen(false); setEditPlan(null); }} onSave={save} />}

      <ConfirmDialog
        open={!!deletePlan}
        onOpenChange={(v) => !v && setDeletePlan(null)}
        title="Excluir plano"
        description={`Tem certeza que deseja excluir o plano "${deletePlan?.name}"? Esta ação não pode ser desfeita.`}
        confirmLabel="Excluir"
        destructive
        onConfirm={remove}
      />
    </div>
  );
}

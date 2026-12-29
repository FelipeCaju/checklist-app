import React from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Check, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';

const formatCurrency = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

export default function Onboarding() {
  const navigate = useNavigate();

  const { data: plans = [], isLoading } = useQuery({
    queryKey: ['active-plans'],
    queryFn: () => base44.entities.Plan.filter({ status: 'ativo' }, 'order', 50),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 safe-top safe-bottom">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Escolha seu plano</h1>
        <p className="mt-2 text-muted-foreground">Selecione o plano ideal para sua empresa</p>
      </div>
      {plans.length === 0 ? (
        <p className="text-muted-foreground">Nenhum plano disponível no momento.</p>
      ) : (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4 max-w-6xl w-full">
          {plans.map((plan, i) => {
            const f = plan.features || {};
            const highlight = i === 1;
            return (
              <div key={plan.id} className={`relative rounded-2xl border-2 bg-card p-6 flex flex-col ${highlight ? 'border-primary shadow-lg' : 'border-border'}`}>
                {highlight && (
                  <span className="absolute -top-3 left-1/2 -translate-x-1/2 rounded-full bg-primary px-3 py-1 text-xs font-medium text-primary-foreground">
                    Recomendado
                  </span>
                )}
                <div className="flex items-center gap-2 mb-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: plan.color || '#6366f1' }} />
                  <h2 className="text-lg font-semibold">{plan.name}</h2>
                </div>
                {plan.description && <p className="text-sm text-muted-foreground mb-4">{plan.description}</p>}
                <div className="space-y-1 mb-4">
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold">{formatCurrency(plan.monthly_price || 0)}</span>
                    <span className="text-sm text-muted-foreground">/mês</span>
                  </div>
                  <div className="flex items-baseline gap-1">
                    <span className="text-2xl font-bold">{formatCurrency(plan.annual_price || 0)}</span>
                    <span className="text-sm text-muted-foreground">/ano</span>
                  </div>
                </div>
                <ul className="space-y-1.5 mb-6 flex-1">
                  <li className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {f.max_users === -1 ? 'Usuários ilimitados' : `${f.max_users} usuários`}
                  </li>
                  <li className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {f.max_templates === -1 ? 'Modelos ilimitados' : `${f.max_templates} modelos`}
                  </li>
                  <li className="flex items-center gap-2 text-xs text-muted-foreground">
                    <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                    {f.max_locations === -1 ? 'Locais ilimitados' : `${f.max_locations} locais`}
                  </li>
                  {f.can_export_pdf && (
                    <li className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Relatórios PDF
                    </li>
                  )}
                  {f.can_export_excel && (
                    <li className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Exportação Excel
                    </li>
                  )}
                  {f.can_use_action_plan && (
                    <li className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> Plano de ação
                    </li>
                  )}
                  {f.can_use_qrcode && (
                    <li className="flex items-center gap-2 text-xs text-muted-foreground">
                      <Check className="w-3.5 h-3.5 text-emerald-500 shrink-0" /> QR Code
                    </li>
                  )}
                </ul>
                <div className="space-y-2">
                  <Button
                    className="w-full"
                    variant={highlight ? 'default' : 'outline'}
                    onClick={() => navigate(`/cadastro-empresa?plan_id=${plan.id}&cycle=mensal`)}
                  >
                    Mensal
                  </Button>
                  <Button
                    className="w-full"
                    variant="outline"
                    onClick={() => navigate(`/cadastro-empresa?plan_id=${plan.id}&cycle=anual`)}
                  >
                    Anual
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
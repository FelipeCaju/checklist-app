import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { CreditCard, CalendarClock, BadgeCheck } from 'lucide-react';
import { canQueryCurrentUser } from '@/lib/authPageGuards';

const PLAN_LABELS = {
  mensal: 'Mensal',
  anual: 'Anual',
};

const STATUS_LABELS = {
  ativa: { label: 'Em dia', className: 'bg-emerald-100 text-emerald-700' },
  atrasada: { label: 'Atrasado', className: 'bg-amber-100 text-amber-700' },
  bloqueada: { label: 'Bloqueado', className: 'bg-red-100 text-red-700' },
  cancelada: { label: 'Cancelado', className: 'bg-slate-200 text-slate-500' },
};

function formatCurrency(cents) {
  if (!cents && cents !== 0) return '—';
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(cents / 100);
}

export default function PlanCard() {
  const { data: org } = useQuery({
    queryKey: ['my-organization'],
    queryFn: async () => {
      const me = await base44.auth.me();
      if (!me?.organization_id) return null;
      return base44.entities.Organization.get(me.organization_id);
    },
    enabled: canQueryCurrentUser(),
    retry: false,
  });

  const { data: subs = [] } = useQuery({
    queryKey: ['my-subscription', org?.id],
    queryFn: () => base44.entities.Subscription.filter({ organization_id: org.id }, '-created_date', 1),
    enabled: !!org?.id,
  });

  const sub = subs[0];
  const statusCfg = STATUS_LABELS[org?.subscription_status] || STATUS_LABELS.ativa;
  const nextInvoice = org?.expires_at || sub?.expires_at;

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between gap-2">
          <span className="flex items-center gap-2"><CreditCard className="w-4 h-4" />Assinatura</span>
          {org && (
            <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium ${statusCfg.className}`}>
              <BadgeCheck className="w-3.5 h-3.5" />{statusCfg.label}
            </span>
          )}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        {!org ? (
          <p className="text-slate-500">Nenhuma assinatura vinculada a esta conta.</p>
        ) : (
          <>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Plano atual</span>
              <span className="font-medium text-slate-900">{PLAN_LABELS[org.plan] || org.plan}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Valor pago</span>
              <span className="font-medium text-slate-900">{formatCurrency(sub?.amount)}</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500 flex items-center gap-1.5"><CalendarClock className="w-3.5 h-3.5" />Próxima fatura</span>
              <span className="font-medium text-slate-900">
                {nextInvoice ? new Date(nextInvoice).toLocaleDateString('pt-BR') : '—'}
              </span>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

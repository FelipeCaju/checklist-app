import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { DollarSign, TrendingUp, Clock } from 'lucide-react';

const formatCurrency = (cents) => (cents / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

const STATUS_CONFIG = {
  paga: { label: 'Paga', className: 'bg-emerald-100 text-emerald-700' },
  pendente: { label: 'Pendente', className: 'bg-amber-100 text-amber-700' },
  atrasada: { label: 'Atrasada', className: 'bg-red-100 text-red-700' },
  cancelada: { label: 'Cancelada', className: 'bg-slate-200 text-slate-500' },
};

function StatCard({ label, value, icon: Icon, color = 'text-slate-900' }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between">
        <p className="text-xs uppercase tracking-wider text-slate-400">{label}</p>
        <Icon className="w-4 h-4 text-slate-400" />
      </div>
      <p className={`mt-2 text-3xl font-semibold ${color}`}>{value}</p>
    </div>
  );
}

export default function SuperAdminFinance() {
  const { data: subs = [], isLoading } = useQuery({
    queryKey: ['sa-subs'],
    queryFn: () => base44.entities.Subscription.list('-created_date', 500),
  });

  const paid = subs.filter(s => s.status === 'paga');
  const mrr = paid.reduce((sum, s) => sum + (s.plan === 'anual' ? (s.amount || 0) / 12 : (s.amount || 0)), 0);
  const arr = paid.reduce((sum, s) => sum + (s.amount || 0), 0);
  const pending = subs.filter(s => s.status === 'pendente').reduce((sum, s) => sum + (s.amount || 0), 0);

  return (
    <div>
      <PageHeader title="Financeiro" subtitle="Acompanhe a receita e as assinaturas da plataforma" />
      <div className="grid gap-4 sm:grid-cols-3 mb-8">
        <StatCard label="MRR" value={formatCurrency(mrr)} icon={DollarSign} color="text-emerald-600" />
        <StatCard label="ARR" value={formatCurrency(arr)} icon={TrendingUp} color="text-emerald-600" />
        <StatCard label="Pendente" value={formatCurrency(pending)} icon={Clock} color="text-amber-600" />
      </div>
      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : subs.length === 0 ? (
        <EmptyState title="Nenhuma assinatura" description="As assinaturas aparecerão aqui quando os clientes pagarem" />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3 font-medium">Empresa</th>
                <th className="px-4 py-3 font-medium">Plano</th>
                <th className="px-4 py-3 font-medium">Valor</th>
                <th className="px-4 py-3 font-medium">Pagamento</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Data</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {subs.map((sub) => {
                const cfg = STATUS_CONFIG[sub.status] || STATUS_CONFIG.pendente;
                return (
                  <tr key={sub.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3 font-medium text-slate-900">{sub.organization_name || '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{sub.plan === 'anual' ? 'Anual' : 'Mensal'}</td>
                    <td className="px-4 py-3 text-slate-600">{formatCurrency(sub.amount || 0)}</td>
                    <td className="px-4 py-3 text-slate-600">{sub.payment_method === 'pix' ? 'Pix' : 'Cartão'}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{sub.last_payment_at ? new Date(sub.last_payment_at).toLocaleDateString('pt-BR') : '-'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
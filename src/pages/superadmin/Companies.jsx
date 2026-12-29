import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Ban, CheckCircle2, RotateCcw, XCircle, Search, Pencil } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import CompanyEditDialog from '@/components/superadmin/CompanyEditDialog';

const STATUS_CONFIG = {
  ativa: { label: 'Ativo', className: 'bg-emerald-100 text-emerald-700' },
  teste: { label: 'Teste', className: 'bg-blue-100 text-blue-700' },
  pendente: { label: 'Pendente', className: 'bg-slate-100 text-slate-600' },
  atrasada: { label: 'Atrasado', className: 'bg-amber-100 text-amber-700' },
  inadimplente: { label: 'Inadimplente', className: 'bg-red-100 text-red-700' },
  bloqueada: { label: 'Bloqueado', className: 'bg-red-100 text-red-700' },
  suspensa: { label: 'Suspenso', className: 'bg-orange-100 text-orange-700' },
  cancelada: { label: 'Cancelado', className: 'bg-slate-200 text-slate-500' },
  expirada: { label: 'Expirado', className: 'bg-slate-200 text-slate-500' },
};

export default function SuperAdminCompanies() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [search, setSearch] = useState('');
  const [editOrg, setEditOrg] = useState(null);

  const { data: orgs = [], isLoading } = useQuery({
    queryKey: ['sa-organizations'],
    queryFn: () => base44.entities.Organization.list('-created_date', 500),
  });

  const filtered = orgs.filter(o =>
    !search || o.name?.toLowerCase().includes(search.toLowerCase()) || o.email?.toLowerCase().includes(search.toLowerCase()) || o.document?.includes(search)
  );

  const updateStatus = async (org, status, extra = {}) => {
    try {
      await base44.entities.Organization.update(org.id, { subscription_status: status, ...extra });
      toast({ title: 'Status atualizado' });
      queryClient.invalidateQueries(['sa-organizations']);
    } catch (e) {
      toast({ title: 'Erro', description: e.message, variant: 'destructive' });
    }
  };

  const resetTrial = async (org) => {
    const trialEnd = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString();
    await updateStatus(org, 'teste', { trial_ends_at: trialEnd });
  };

  return (
    <div>
      <PageHeader title="Empresas" subtitle="Gerencie todas as empresas cadastradas na plataforma" />
      <div className="relative mb-6 max-w-sm">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
        <Input className="pl-9" placeholder="Buscar por nome, e-mail ou CNPJ..." value={search} onChange={(e) => setSearch(e.target.value)} />
      </div>
      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : filtered.length === 0 ? (
        <EmptyState title="Nenhuma empresa encontrada" description={search ? 'Tente outra busca' : 'As empresas aparecerão aqui quando os clientes se cadastrarem'} />
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-left text-xs uppercase tracking-wider text-slate-400">
                <th className="px-4 py-3 font-medium">Empresa</th>
                <th className="px-4 py-3 font-medium">Contato</th>
                <th className="px-4 py-3 font-medium">Local</th>
                <th className="px-4 py-3 font-medium">Plano</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Vencimento</th>
                <th className="px-4 py-3 font-medium">Ações</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {filtered.map((org) => {
                const cfg = STATUS_CONFIG[org.subscription_status] || STATUS_CONFIG.ativa;
                return (
                  <tr key={org.id} className="hover:bg-slate-50">
                    <td className="px-4 py-3">
                      <p className="font-medium text-slate-900">{org.name}</p>
                      <p className="text-xs text-slate-400">{org.document || 'Sem CNPJ'}</p>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-slate-600">{org.contact_name || '-'}</p>
                      <p className="text-xs text-slate-400">{org.email || '-'}</p>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{org.city ? `${org.city}/${org.state}` : '-'}</td>
                    <td className="px-4 py-3 text-slate-600">{org.plan_name || (org.plan === 'anual' ? 'Anual' : 'Mensal')}</td>
                    <td className="px-4 py-3">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-xs font-medium ${cfg.className}`}>{cfg.label}</span>
                    </td>
                    <td className="px-4 py-3 text-slate-600">{org.expires_at ? new Date(org.expires_at).toLocaleDateString('pt-BR') : '-'}</td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <Button size="icon" variant="ghost" onClick={() => setEditOrg(org)} title="Editar">
                          <Pencil className="w-4 h-4" />
                        </Button>
                        {['bloqueada', 'suspensa'].includes(org.subscription_status) ? (
                          <Button size="icon" variant="ghost" onClick={() => updateStatus(org, 'ativa')} title="Desbloquear">
                            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                          </Button>
                        ) : (
                          <Button size="icon" variant="ghost" onClick={() => updateStatus(org, 'bloqueada')} title="Bloquear">
                            <Ban className="w-4 h-4 text-red-600" />
                          </Button>
                        )}
                        <Button size="icon" variant="ghost" onClick={() => resetTrial(org)} title="Reiniciar teste">
                          <RotateCcw className="w-4 h-4 text-blue-600" />
                        </Button>
                        {org.subscription_status !== 'cancelada' && (
                          <Button size="icon" variant="ghost" onClick={() => updateStatus(org, 'cancelada')} title="Cancelar">
                            <XCircle className="w-4 h-4 text-slate-500" />
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {editOrg && <CompanyEditDialog org={editOrg} onClose={() => setEditOrg(null)} />}
    </div>
  );
}
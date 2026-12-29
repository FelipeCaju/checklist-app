import React from 'react';
import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const STATUS_LABELS = {
  ativa: 'Ativo', teste: 'Teste', pendente: 'Pendente', atrasada: 'Atrasado',
  inadimplente: 'Inadimplente', bloqueada: 'Bloqueado', suspensa: 'Suspenso',
  cancelada: 'Cancelado', expirada: 'Expirado',
};

function Row({ label, value }) {
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4 py-3 border-b border-slate-100 last:border-0">
      <p className="text-sm text-slate-400 sm:w-48 shrink-0">{label}</p>
      <p className="text-sm font-medium text-slate-900">{value || '—'}</p>
    </div>
  );
}

export default function SuperAdminCompanyDetail() {
  const { id } = useParams();
  const { data: org, isLoading } = useQuery({
    queryKey: ['sa-organization', id],
    queryFn: () => base44.entities.Organization.get(id),
    enabled: !!id,
  });

  if (isLoading) return <p className="text-slate-400">Carregando...</p>;
  if (!org) return <p className="text-slate-400">Empresa não encontrada</p>;

  return (
    <div>
      <PageHeader title={org.name} subtitle="Visualização da empresa (somente leitura)" back />
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader><CardTitle>Dados cadastrais</CardTitle></CardHeader>
          <CardContent>
            <Row label="Nome / Razão social" value={org.name} />
            <Row label="CNPJ" value={org.document} />
            <Row label="Responsável" value={org.contact_name} />
            <Row label="Telefone" value={org.phone} />
            <Row label="E-mail" value={org.email} />
            <Row label="Endereço" value={org.address} />
            <Row label="Cidade" value={org.city} />
            <Row label="Estado" value={org.state} />
          </CardContent>
        </Card>
        <Card>
          <CardHeader><CardTitle>Assinatura</CardTitle></CardHeader>
          <CardContent>
            <Row label="Plano" value={org.plan_name || (org.plan === 'anual' ? 'Anual' : 'Mensal')} />
            <Row label="Ciclo de cobrança" value={org.plan === 'anual' ? 'Anual' : 'Mensal'} />
            <Row label="Status" value={STATUS_LABELS[org.subscription_status] || org.subscription_status} />
            <Row label="Fim do teste" value={org.trial_ends_at ? new Date(org.trial_ends_at).toLocaleDateString('pt-BR') : null} />
            <Row label="Vencimento" value={org.expires_at ? new Date(org.expires_at).toLocaleDateString('pt-BR') : null} />
            <Row label="Ativa" value={org.active ? 'Sim' : 'Não'} />
            <Row label="Criada em" value={new Date(org.created_date).toLocaleDateString('pt-BR')} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
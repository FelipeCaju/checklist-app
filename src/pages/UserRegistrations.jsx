import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useToast } from '@/components/ui/use-toast';

export default function UserRegistrations() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { data: users = [], isLoading } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 500),
  });

  const updateRole = async (user, role) => {
    await base44.functions.invoke('set-user-role', { email: user.email, app_role: role });
    qc.invalidateQueries({ queryKey: ['users'] });
    toast({ title: 'Perfil atualizado' });
  };

  return (
    <div>
      <PageHeader title="Cadastros" subtitle="Gerencie quem está se cadastrando no aplicativo" />
      {isLoading ? (
        <p className="text-slate-400">Carregando...</p>
      ) : users.length === 0 ? (
        <EmptyState title="Nenhum usuário cadastrado" />
      ) : (
        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
          {users.map((u) => (
            <div key={u.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
              <div>
                <p className="font-medium text-slate-900">{u.full_name || u.email}</p>
                <p className="text-sm text-slate-500">
                  {u.email} · Cadastrado em {new Date(u.created_date).toLocaleDateString('pt-BR')}
                </p>
              </div>
              <Select value={u.app_role || 'executor'} onValueChange={(v) => updateRole(u, v)}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="diretor">Diretor</SelectItem>
                  <SelectItem value="gerente">Gerente</SelectItem>
                  <SelectItem value="aprovador">Aprovador</SelectItem>
                  <SelectItem value="executor">Executor</SelectItem>
                  <SelectItem value="visualizador">Visualizador</SelectItem>
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

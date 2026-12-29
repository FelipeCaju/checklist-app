import React, { useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { UserPlus } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import useCurrentUser from '@/hooks/useCurrentUser';
import { availableManagedRoles } from '@/lib/roles';

const ROLE_LABELS = {
  diretor: 'diretor',
  gerente: 'gerente',
  aprovador: 'aprovador',
  executor: 'executor',
  visualizador: 'visualizador',
};

export default function Users() {
  const qc = useQueryClient();
  const { toast } = useToast();
  const { user: currentUser } = useCurrentUser();
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState('');
  const [inviteRole, setInviteRole] = useState('user');

  const { data: users = [] } = useQuery({
    queryKey: ['users'],
    queryFn: () => base44.entities.User.list('-created_date', 200),
  });

  const availableRoles = () => {
    return availableManagedRoles(currentUser);
  };

  const setRole = async (u, app_role) => {
    try {
      await base44.functions.invoke('set-user-role', { email: u.email, app_role });
      qc.invalidateQueries({ queryKey: ['users'] });
      toast({ title: 'Perfil atualizado', description: `${u.email} agora é ${ROLE_LABELS[app_role] || app_role}.` });
    } catch (e) {
      toast({ title: 'Erro ao alterar perfil', description: e?.message || 'Falha ao atualizar', variant: 'destructive' });
    }
  };

  const setStatus = async (u) => {
    await base44.entities.User.update(u.id, { status: u.status === 'inativo' ? 'ativo' : 'inativo' });
    qc.invalidateQueries({ queryKey: ['users'] });
  };

  const invite = async () => {
    await base44.users.inviteUser(email, inviteRole);
    toast({ title: 'Convite enviado', description: email });
    setEmail('');
    setOpen(false);
  };

  return (
    <div>
      <PageHeader title="Usuários" subtitle="Perfis e permissões da empresa">
        <Button onClick={() => setOpen(true)}><UserPlus className="w-4 h-4 mr-1.5" />Convidar usuário</Button>
      </PageHeader>

      <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200 bg-white">
        {users.map((u) => (
          <div key={u.id} className="flex flex-wrap items-center justify-between gap-4 px-5 py-4">
            <div>
              <p className="font-medium text-slate-900">{u.full_name || u.email}</p>
              <p className="text-sm text-slate-500">{u.email} {u.status === 'inativo' && '· inativo'}</p>
            </div>
            <div className="flex items-center gap-2">
              <Select value={u.app_role || 'executor'} onValueChange={(v) => setRole(u, v)}>
                <SelectTrigger className="w-40"><SelectValue /></SelectTrigger>
                <SelectContent>{availableRoles().map((r) => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
              </Select>
              <Button variant="ghost" size="sm" onClick={() => setStatus(u)}>{u.status === 'inativo' ? 'Ativar' : 'Inativar'}</Button>
            </div>
          </div>
        ))}
      </div>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Convidar usuário</DialogTitle></DialogHeader>
          <div className="space-y-3">
            <Input placeholder="E-mail" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Select value={inviteRole} onValueChange={setInviteRole}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="user">Usuário</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-slate-500">Após aceitar o convite, defina o perfil de checklist do usuário nesta tela.</p>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setOpen(false)}>Cancelar</Button>
            <Button disabled={!email} onClick={invite}>Enviar convite</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Trash2, User, AlertTriangle } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { useToast } from '@/components/ui/use-toast';
import PlanCard from '@/components/PlanCard';
import ChangePasswordCard from '@/components/ChangePasswordCard';
import { isAdmin, isDiretor } from '@/lib/checklist';

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

export default function Profile() {
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  // Busca o registro de funcionário para obter o cargo
  const { data: funcionario } = useQuery({
    queryKey: ['profile-funcionario', user?.email],
    queryFn: () => base44.entities.Funcionario.filter({ email: normalizeEmail(user.email), active: true }, '-created_date', 1),
    enabled: !!user?.email,
  });
  const rawCargo = funcionario?.[0]?.position || user?.app_role || 'Funcionário';
  const cargo = rawCargo ? rawCargo.charAt(0).toUpperCase() + rawCargo.slice(1) : rawCargo;

  const handleDelete = async () => {
    if (confirmText !== 'EXCLUIR') return;
    try {
      await base44.auth.updateMe({ status: 'inativo' });
    } catch {}
    toast({
      title: 'Conta desativada',
      description: 'Sua conta foi marcada para exclusão. Contate o administrador para confirmar a exclusão completa dos dados.',
    });
    await base44.auth.logout('/login');
  };

  return (
    <div>
      <PageHeader title="Perfil & Configurações" subtitle="Gerencie sua conta" />

      <div className="space-y-6 max-w-2xl">
        <Card>
          <CardHeader><CardTitle className="flex items-center gap-2"><User className="w-4 h-4" />Dados do usuário</CardTitle></CardHeader>
          <CardContent className="space-y-2 text-sm">
            <p><span className="text-slate-500">Nome:</span> {user?.full_name || '—'}</p>
            <p><span className="text-slate-500">E-mail:</span> {user?.email || '—'}</p>
            <p><span className="text-slate-500">Cargo:</span> {cargo}</p>
            <p><span className="text-slate-500">Organização:</span> {user?.organization_name || '—'}</p>
          </CardContent>
        </Card>

        <ChangePasswordCard user={user} />

        {isDiretor(user) && <PlanCard />}

        {isAdmin(user) && (
        <Card className="border-red-200">
          <CardHeader><CardTitle className="flex items-center gap-2 text-red-600"><AlertTriangle className="w-4 h-4" />Zona de perigo</CardTitle></CardHeader>
          <CardContent>
            <p className="text-sm text-slate-600 mb-4">
              A exclusão da conta é permanente e removerá seu acesso ao sistema.
              Seus dados de execuções e histórico serão preservados para fins de auditoria,
              mas você não poderá mais acessar a plataforma.
            </p>
            <Button variant="destructive" onClick={() => setDeleteOpen(true)}>
              <Trash2 className="w-4 h-4 mr-1.5" />Excluir minha conta
            </Button>
          </CardContent>
        </Card>
        )}
      </div>

      <Dialog open={deleteOpen} onOpenChange={(v) => { setDeleteOpen(v); if (!v) setConfirmText(''); }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Confirmar exclusão da conta</DialogTitle>
            <DialogDescription>
              Esta ação não pode ser desfeita. Para confirmar, digite <strong>EXCLUIR</strong> abaixo.
              Você será desconectado e deverá contatar um administrador para reativar ou excluir completamente seus dados.
            </DialogDescription>
          </DialogHeader>
          <Input placeholder="Digite EXCLUIR" value={confirmText} onChange={(e) => setConfirmText(e.target.value)} />
          <DialogFooter>
            <Button variant="outline" onClick={() => { setDeleteOpen(false); setConfirmText(''); }}>Cancelar</Button>
            <Button variant="destructive" disabled={confirmText !== 'EXCLUIR'} onClick={handleDelete}>
              Excluir conta
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

import React, { useState } from 'react';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Lock } from 'lucide-react';
import { PasswordInput } from '@/components/ui/password-input';
import { useToast } from '@/components/ui/use-toast';

export default function ChangePasswordCard({ user }) {
  const { toast } = useToast();
  const [form, setForm] = useState({ current: '', next: '', confirm: '' });
  const [loading, setLoading] = useState(false);

  const handleChange = async () => {
    if (!form.current || !form.next || !form.confirm) return;
    if (form.next !== form.confirm) {
      toast({ title: 'Erro', description: 'As senhas não coincidem.', variant: 'destructive' });
      return;
    }
    if (form.next.length < 6) {
      toast({ title: 'Erro', description: 'A nova senha deve ter no mínimo 6 caracteres.', variant: 'destructive' });
      return;
    }
    setLoading(true);
    try {
      await base44.auth.changePassword({
        userId: user.id,
        currentPassword: form.current,
        newPassword: form.next,
      });
      try {
        await base44.integrations.Core.SendEmail({
          to: user.email,
          subject: 'Sua senha foi alterada — CheckPoint Pro',
          body: `Olá${user?.full_name ? ', ' + user.full_name : ''},\n\nSua senha de acesso ao sistema CheckPoint Pro foi alterada com sucesso.\n\nSe você não fez esta alteração, entre em contato com o administrador do sistema imediatamente.\n\n— Equipe CheckPoint Pro`,
        });
      } catch {}
      toast({ title: 'Senha alterada', description: 'Sua senha foi alterada com sucesso. Você recebeu um e-mail de confirmação.' });
      setForm({ current: '', next: '', confirm: '' });
    } catch (e) {
      toast({ title: 'Erro ao alterar senha', description: e?.message || 'Senha atual incorreta ou erro de conexão.', variant: 'destructive' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <Card>
      <CardHeader><CardTitle className="flex items-center gap-2"><Lock className="w-4 h-4" />Alterar senha</CardTitle></CardHeader>
      <CardContent className="space-y-3">
        <div>
          <label className="text-sm text-slate-600 mb-1 block">Senha atual</label>
          <PasswordInput value={form.current} onChange={(e) => setForm((f) => ({ ...f, current: e.target.value }))} />
        </div>
        <div>
          <label className="text-sm text-slate-600 mb-1 block">Nova senha</label>
          <PasswordInput value={form.next} onChange={(e) => setForm((f) => ({ ...f, next: e.target.value }))} />
        </div>
        <div>
          <label className="text-sm text-slate-600 mb-1 block">Confirmar nova senha</label>
          <PasswordInput value={form.confirm} onChange={(e) => setForm((f) => ({ ...f, confirm: e.target.value }))} />
        </div>
        <Button onClick={handleChange} disabled={loading || !form.current || !form.next || !form.confirm}>
          {loading ? 'Alterando...' : 'Alterar senha'}
        </Button>
      </CardContent>
    </Card>
  );
}
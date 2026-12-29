import React from 'react';
import { base44 } from '@/api/base44Client';
import RegistryPage from '@/components/RegistryPage';
import { useToast } from '@/components/ui/use-toast';
import useCurrentUser from '@/hooks/useCurrentUser';
import { isDiretor, isGerente } from '@/lib/checklist';
import { getFunctionPayload } from '@/lib/base44Response';
import { canResetEmployeePassword } from '@/lib/roles';

const roleMapFromPosition = (position) => {
  const roleMap = { 'Diretor': 'diretor', 'Gerente': 'gerente' };
  return roleMap[position] || 'executor';
};

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();

export default function Funcionarios() {
  const { toast } = useToast();
  const { user } = useCurrentUser();
  const canManageGerente = isGerente(user);
  const canManageDiretor = isDiretor(user);
  const handleCreate = async (data) => {
    const normalizedEmail = normalizeEmail(data.email);
    if (!normalizedEmail || !data._password) return;
    const roleMap = { 'Diretor': 'diretor', 'Gerente': 'gerente' };
    const role = roleMap[data.position] || 'executor';
    let registerError = null;
    try {
      await base44.auth.register({ email: normalizedEmail, password: data._password });
    } catch (e) {
      registerError = e?.message || String(e);
      if (!/already|existe|exists/i.test(registerError)) {
        toast({ title: 'Erro ao criar login', description: registerError, variant: 'destructive' });
        throw new Error(registerError);
      }
    }
    // Define cargo e organização. O funcionário verifica o e-mail no primeiro login.
    try {
      const result = await base44.functions.invoke('set-user-role', {
        email: normalizedEmail,
        app_role: role,
        organization_id: data.organization_id,
        organization_name: data.organization_name,
      });
      toast({ title: 'Funcionário criado', description: 'O funcionário receberá um código de verificação no primeiro login.' });
      const payload = getFunctionPayload(result);
      return { user_id: payload?.user_id, email: normalizedEmail };
    } catch (e) {
      toast({ title: 'Aviso', description: 'Login criado, mas houve falha ao definir o cargo. Tente editar e salvar novamente.', variant: 'destructive' });
    }
  };

  const handleUpdate = async (oldItem, newData, options = {}) => {
    const roleMap = { 'Diretor': 'diretor', 'Gerente': 'gerente' };
    const oldRole = roleMap[oldItem.position] || 'executor';
    const newRole = roleMap[newData.position] || 'executor';
    const email = normalizeEmail(oldItem.email);
    const forceSync = options.forceSync === true;
    if ((!forceSync && oldRole === newRole) || !email) return;
    try {
      await base44.functions.invoke('set-user-role', {
        email,
        app_role: newRole,
      });
      const roleLabel = { diretor: 'Diretor', gerente: 'Gerente', executor: 'Funcionário' }[newRole] || 'Funcionário';
      toast({ title: 'Perfil de acesso atualizado', description: `O funcionário agora tem acesso de ${roleLabel}. Na próxima entrada no sistema, ele verá os menus atualizados.` });
    } catch (e) {
      toast({ title: 'Aviso', description: 'Registro atualizado, mas houve falha ao alterar o perfil de acesso. Tente salvar novamente.', variant: 'destructive' });
    }
  };

  const handleEmployeeUpdate = async (oldItem, newData, formData = {}) => {
    const shouldSyncLoginUser =
      roleMapFromPosition(oldItem.position) !== roleMapFromPosition(newData.position) ||
      (!oldItem.user_id && newData.active !== false);

    if (shouldSyncLoginUser) {
      await handleUpdate(oldItem, newData, { forceSync: !oldItem.user_id });
    }

    const resetPassword = String(formData._reset_password || '').trim();
    const email = normalizeEmail(oldItem.email);
    if (!resetPassword || !email) return;

    if (resetPassword.length < 6) {
      toast({ title: 'Senha muito curta', description: 'A nova senha deve ter no minimo 6 caracteres.', variant: 'destructive' });
      return;
    }

    try {
      await base44.functions.invoke('reset-user-password', {
        email,
        new_password: resetPassword,
      });
      toast({ title: 'Senha redefinida', description: 'O funcionario ja pode entrar com a nova senha.' });
    } catch (e) {
      toast({ title: 'Aviso', description: e?.message || 'Registro atualizado, mas houve falha ao redefinir a senha.', variant: 'destructive' });
    }
  };

  const handleToggleActive = async (item, newActive) => {
    const email = normalizeEmail(item.email);
    if (!email) return;
    try {
      if (newActive) {
        await base44.functions.invoke('activate-user', { email });
        toast({ title: 'Funcionário ativado', description: 'O login voltou a ter acesso ao sistema.' });
      } else {
        await base44.functions.invoke('deactivate-user', { email });
        toast({ title: 'Funcionário inativado', description: 'O login foi bloqueado e não terá mais acesso ao sistema.' });
      }
    } catch (e) {
      const message = e?.response?.data?.error || e?.message || 'Falha ao alterar o acesso do funcionario.';
      toast({ title: 'Erro ao alterar status', description: message, variant: 'destructive' });
      throw e;
    }
  };

  return (
    <RegistryPage
      entityName="Funcionario"
      title="Funcionários"
      subtitle="Equipe responsável pelas execuções em campo"
      auditPrefix="funcionario"
      onCreate={handleCreate}
      onUpdate={handleEmployeeUpdate}
      toggleActive
      onToggleActive={handleToggleActive}
      fields={[
        { key: 'name', label: 'Nome', required: true, list: true, primary: true },
        { key: 'document', label: 'CPF', list: true },
        { key: 'phone', label: 'Telefone', list: true },
        { key: 'email', label: 'E-mail (usado para login no app de campo)', type: 'email', autoComplete: 'off', required: true },
        { key: '_password', label: 'Senha inicial (mínimo 8 caracteres)', type: 'password', autoComplete: 'new-password', required: true, transient: true, createOnly: true },
        { key: '_reset_password', label: 'Nova senha do funcionario (opcional)', type: 'password', transient: true, editOnly: true,
          visibleWhen: ({ editing }) => canResetEmployeePassword(user, { app_role: roleMapFromPosition(editing?.position) }) },
        { key: 'position', label: 'Cargo', type: 'select', default: 'Funcionário', list: true,
          options: canManageDiretor
            ? [
                { value: 'Diretor', label: 'Diretor' },
                { value: 'Gerente', label: 'Gerente' },
                { value: 'Funcionário', label: 'Funcionário' },
              ]
            : canManageGerente
              ? [
                  { value: 'Gerente', label: 'Gerente' },
                  { value: 'Funcionário', label: 'Funcionário' },
                ]
              : [
                  { value: 'Funcionário', label: 'Funcionário' },
                ] },
        { key: 'active', label: 'Ativo', type: 'switch', default: true, list: true,
          render: (item) => item.active ? 'Ativo' : 'Inativo' },
      ]}
    />
  );
}

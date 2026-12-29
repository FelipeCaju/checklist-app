import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    const isPlatformAdmin = !!user.is_platform_admin;
    const isGerente = user.app_role === 'gerente';
    const isDiretor = user.app_role === 'diretor';

    if (!isPlatformAdmin && !isGerente && !isDiretor) {
      return Response.json({ error: 'Sem permissão' }, { status: 403 });
    }

    const { email } = await req.json();
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
      return Response.json({ error: 'E-mail é obrigatório' }, { status: 400 });
    }

    // Busca o usuário alvo
    const users = await base44.asServiceRole.entities.User.filter({ email: normalizedEmail });
    if (users.length === 0) {
      return Response.json({ error: 'Usuário não encontrado' }, { status: 404 });
    }

    const targetUser = users[0];

    // Não-admins só podem desativar usuários da sua própria organização
    if (!isPlatformAdmin) {
      if (!user.organization_id) {
        return Response.json({ error: 'Você não possui organização vinculada' }, { status: 403 });
      }
      if (targetUser.organization_id && targetUser.organization_id !== user.organization_id) {
        return Response.json({ error: 'Você só pode gerenciar usuários da sua própria organização' }, { status: 403 });
      }
      if (targetUser.is_platform_admin) {
        return Response.json({ error: 'Administradores da plataforma não podem ser desativados por esta tela' }, { status: 403 });
      }
      if (isGerente && ['admin', 'diretor'].includes(targetUser.app_role)) {
        return Response.json({ error: 'Gerentes não podem desativar diretores ou administradores' }, { status: 403 });
      }
      if (isDiretor && targetUser.app_role === 'admin') {
        return Response.json({ error: 'Diretores não podem desativar administradores' }, { status: 403 });
      }
    }

    await base44.asServiceRole.entities.User.update(targetUser.id, { status: 'inativo' });

    return Response.json({ success: true, user_id: targetUser.id, status: 'inativo' });
  } catch (error) {
    console.error('deactivate-user error:', error?.message || error);
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}

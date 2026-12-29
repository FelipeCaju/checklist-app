import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const normalizeEmail = (value) => String(value || '').trim().toLowerCase();

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Nao autorizado' }, { status: 401 });

    const isPlatformAdmin = !!user.is_platform_admin;
    const isGerente = user.app_role === 'gerente';
    const isDiretor = user.app_role === 'diretor';

    if (!isPlatformAdmin && !isGerente && !isDiretor) {
      return Response.json({ error: 'Sem permissao' }, { status: 403 });
    }

    const { email } = await req.json();
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail) {
      return Response.json({ error: 'E-mail e obrigatorio' }, { status: 400 });
    }

    const users = await base44.asServiceRole.entities.User.filter({ email: normalizedEmail });
    if (users.length === 0) {
      return Response.json({ error: 'Usuario nao encontrado' }, { status: 404 });
    }

    const targetUser = users[0];

    if (!isPlatformAdmin) {
      if (!user.organization_id) {
        return Response.json({ error: 'Voce nao possui organizacao vinculada' }, { status: 403 });
      }
      if (targetUser.organization_id && targetUser.organization_id !== user.organization_id) {
        return Response.json({ error: 'Voce so pode gerenciar usuarios da sua propria organizacao' }, { status: 403 });
      }
      if (targetUser.is_platform_admin) {
        return Response.json({ error: 'Administradores da plataforma nao podem ser ativados por esta tela' }, { status: 403 });
      }
      if (isGerente && ['admin', 'diretor'].includes(targetUser.app_role)) {
        return Response.json({ error: 'Gerentes nao podem ativar diretores ou administradores' }, { status: 403 });
      }
      if (isDiretor && targetUser.app_role === 'admin') {
        return Response.json({ error: 'Diretores nao podem ativar administradores' }, { status: 403 });
      }
    }

    await base44.asServiceRole.entities.User.update(targetUser.id, { status: 'ativo' });

    return Response.json({ success: true, user_id: targetUser.id, status: 'ativo' });
  } catch (error) {
    console.error('activate-user error:', error?.message || error);
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}

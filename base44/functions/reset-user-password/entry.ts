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

    const { email, new_password } = await req.json();
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !new_password) {
      return Response.json({ error: 'E-mail e nova senha sao obrigatorios' }, { status: 400 });
    }
    if (String(new_password).length < 6) {
      return Response.json({ error: 'A nova senha deve ter no minimo 6 caracteres' }, { status: 400 });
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
        return Response.json({ error: 'Administradores da plataforma nao podem ter senha redefinida por esta tela' }, { status: 403 });
      }
      if (isGerente && ['admin', 'diretor'].includes(targetUser.app_role)) {
        return Response.json({ error: 'Gerentes nao podem redefinir senha de diretores ou administradores' }, { status: 403 });
      }
      if (isDiretor && targetUser.app_role === 'admin') {
        return Response.json({ error: 'Diretores nao podem redefinir senha de administradores' }, { status: 403 });
      }
    }

    const appId = req.headers.get('Base44-App-Id');
    const serviceAuth = req.headers.get('Base44-Service-Authorization');
    const serverUrl = req.headers.get('Base44-Api-Url') || 'https://base44.app';

    if (!appId || !serviceAuth) {
      return Response.json({ error: 'Credenciais de servico indisponiveis para redefinir senha' }, { status: 500 });
    }

    const resetResponse = await fetch(`${serverUrl}/api/apps/${appId}/auth/change-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-App-Id': appId,
        'Authorization': serviceAuth,
      },
      body: JSON.stringify({
        user_id: targetUser.id,
        current_password: '',
        new_password: String(new_password),
      }),
    });

    if (!resetResponse.ok) {
      let errorMessage = 'Falha ao redefinir senha';
      try {
        const errorBody = await resetResponse.json();
        errorMessage = errorBody?.error || errorBody?.message || errorMessage;
      } catch {}
      return Response.json({ error: errorMessage }, { status: resetResponse.status });
    }

    return Response.json({ success: true, user_id: targetUser.id });
  } catch (error) {
    console.error('reset-user-password error:', error?.message || error);
    return Response.json({ error: error.message || 'Erro interno' }, { status: 500 });
  }
}

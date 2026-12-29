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

    const body = await req.json();
    const { email, app_role, organization_id, organization_name } = body;
    const normalizedEmail = normalizeEmail(email);
    if (!normalizedEmail || !app_role) {
      return Response.json({ error: 'Email e app_role são obrigatórios' }, { status: 400 });
    }

    const allowedRoles = isPlatformAdmin
      ? ['diretor', 'gerente', 'aprovador', 'executor', 'visualizador']
      : isDiretor
        ? ['gerente', 'aprovador', 'executor', 'visualizador']
        : ['aprovador', 'executor', 'visualizador'];

    if (!allowedRoles.includes(app_role)) {
      return Response.json({ error: 'Você não pode conceder este perfil' }, { status: 403 });
    }

    // Gerentes não podem conceder perfis 'admin' ou 'diretor' (apenas diretor, platform admin e admin da org)
    if (isGerente && ['admin', 'diretor'].includes(app_role)) {
      return Response.json({ error: 'Gerentes não podem conceder perfil de diretor ou administrador' }, { status: 403 });
    }

    // Diretores não podem conceder o perfil 'admin' (apenas platform admin e admin da org)
    if (isDiretor && app_role === 'admin') {
      return Response.json({ error: 'Diretores não podem conceder perfil de administrador' }, { status: 403 });
    }

    let users = [];
    for (let attempt = 0; attempt < 8; attempt++) {
      users = await base44.asServiceRole.entities.User.filter({ email: normalizedEmail });
      if (users.length > 0) break;
      await new Promise((r) => setTimeout(r, 1000));
    }
    if (users.length === 0) {
      return Response.json({ error: 'Usuário não encontrado após várias tentativas' }, { status: 404 });
    }

    const targetUser = users[0];

    // Gerentes e admins de organização só podem atuar sobre usuários da sua própria organização.
    // Usuários recém-cadastrados ainda sem organization_id podem ser reivindicados pelo gerente/admin da org.
    if (!isPlatformAdmin) {
      if (!user.organization_id) {
        return Response.json({ error: 'Você não possui organização vinculada' }, { status: 403 });
      }
      if (targetUser.organization_id && targetUser.organization_id !== user.organization_id) {
        return Response.json({ error: 'Você só pode gerenciar usuários da sua própria organização' }, { status: 403 });
      }
    }

    // Não define email_verified aqui — o funcionário verifica no primeiro login
    const updateData = { app_role, status: 'ativo' };

    // Busca o contact_name (responsável) da organização para armazenar no usuário
    const orgIdToUse = (organization_id && isPlatformAdmin) ? organization_id : user.organization_id;
    let orgContactName = '';
    if (orgIdToUse) {
      try {
        const orgs = await base44.asServiceRole.entities.Organization.filter({ id: orgIdToUse }, '-created_date', 1);
        orgContactName = orgs[0]?.contact_name || '';
      } catch (e) {
        console.error('Failed to fetch org contact_name:', e?.message || e);
      }
    }

    // Platform admin pode definir qualquer organização; gerente/admin define a sua própria
    if (organization_id && isPlatformAdmin) {
      updateData.organization_id = organization_id;
      updateData.organization_name = organization_name || '';
      updateData.organization_contact_name = orgContactName;
    } else if (!isPlatformAdmin && !targetUser.organization_id) {
      // Reivindica o usuário para a organização do solicitante
      updateData.organization_id = user.organization_id;
      updateData.organization_name = user.organization_name || '';
      updateData.organization_contact_name = orgContactName;
    }

    try {
      await base44.asServiceRole.entities.User.update(users[0].id, updateData);
    } catch (e) {
      console.error('User update failed:', e?.message || e);
      return Response.json({ error: 'Falha ao atualizar usuário: ' + (e?.message || e) }, { status: 500 });
    }

    return Response.json({ success: true, user_id: users[0].id, app_role });
  } catch (error) {
    return Response.json({ error: error.message }, { status: 500 });
  }
}

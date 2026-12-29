import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

export default async function(req) {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    // Apenas usuários sem organização vinculada podem verificar (para cadastro de nova empresa)
    if (user.organization_id) {
      return Response.json({ error: 'Você já possui uma empresa cadastrada' }, { status: 403 });
    }

    const { email, document } = await req.json();

    const normalizedEmail = (email || '').toLowerCase().trim();
    const normalizedDoc = (document || '').replace(/\D/g, '');

    if (!normalizedEmail && !normalizedDoc) {
      return Response.json({ exists: false });
    }

    // Search all organizations using service role (bypasses RLS)
    const allOrgs = await base44.asServiceRole.entities.Organization.list('-created_date', 500);

    const match = allOrgs.find((org) => {
      const orgEmail = (org.email || '').toLowerCase().trim();
      const orgDoc = (org.document || '').replace(/\D/g, '');
      return (normalizedEmail && orgEmail === normalizedEmail) ||
             (normalizedDoc && orgDoc === normalizedDoc && normalizedDoc.length > 0);
    });

    if (match) {
      return Response.json({
        exists: true,
        organization: {
          id: match.id,
          name: match.name,
          email: match.email,
          document: match.document,
        },
      });
    }

    return Response.json({ exists: false });
  } catch (error) {
    console.error('check-organization-exists error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
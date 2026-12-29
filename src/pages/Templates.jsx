import React from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import PageHeader from '@/components/PageHeader';
import EmptyState from '@/components/EmptyState';
import { Button } from '@/components/ui/button';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Copy, Archive } from 'lucide-react';
import useCurrentUser from '@/hooks/useCurrentUser';
import { logAudit } from '@/lib/checklist';

export default function Templates() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const { user } = useCurrentUser();

  const isPlatformAdmin = user?.is_platform_admin === true;
  const orgId = user?.organization_id;
  const orgName = user?.organization_name;

  const { data: templates = [] } = useQuery({
    queryKey: ['templates', orgId, isPlatformAdmin],
    queryFn: () => isPlatformAdmin
      ? base44.entities.ChecklistTemplate.list('-created_date', 200)
      : base44.entities.ChecklistTemplate.filter({ organization_id: orgId }, '-created_date', 200),
    enabled: isPlatformAdmin || !!orgId,
  });

  const duplicate = async (t) => {
    const copy = await base44.entities.ChecklistTemplate.create({
      ...t, id: undefined, name: `${t.name} (cópia)`, status: 'rascunho', version: 1, organization_id: orgId, organization_name: orgName,
    });
    await logAudit(user, 'ChecklistTemplate', copy.id, 'modelo_duplicado', t.name);
    qc.invalidateQueries({ queryKey: ['templates'] });
  };

  const archive = async (t) => {
    await base44.entities.ChecklistTemplate.update(t.id, { status: 'arquivado' });
    await logAudit(user, 'ChecklistTemplate', t.id, 'modelo_arquivado', t.name);
    qc.invalidateQueries({ queryKey: ['templates'] });
  };

  return (
    <div>
      <PageHeader title="Modelos de checklist" subtitle="Estruturas reutilizáveis para gerar execuções">
        <Button onClick={() => navigate('/modelos/novo')}><Plus className="w-4 h-4 mr-1.5" />Novo modelo</Button>
      </PageHeader>

      {templates.length === 0 ? (
        <EmptyState title="Nenhum modelo criado" description="Crie um modelo com os itens que o executor deverá responder." />
      ) : (
        <div className="space-y-4">
          {templates.map((t) => (
            <div key={t.id} className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5">
              <div>
                <div className="flex items-center gap-2">
                  <p className="font-medium text-slate-900">{t.name}</p>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs">{t.status}</span>
                  <span className="text-xs text-slate-400">v{t.version}</span>
                </div>
                <p className="text-sm text-slate-500">{t.category || 'Sem categoria'} · {(t.items || []).length} itens</p>
              </div>
              <div className="flex gap-2">
                <Button variant="ghost" size="sm" onClick={() => duplicate(t)}><Copy className="w-4 h-4 mr-1.5" />Duplicar</Button>
                {t.status !== 'arquivado' && <Button variant="ghost" size="sm" onClick={() => archive(t)}><Archive className="w-4 h-4 mr-1.5" />Arquivar</Button>}
                {(t.created_by_id === user?.id || isPlatformAdmin) && <Link to={`/modelos/${t.id}`}><Button variant="outline" size="sm">Editar</Button></Link>}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
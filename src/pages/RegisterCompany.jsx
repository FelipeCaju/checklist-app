import React, { useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { base44 } from '@/api/base44Client';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Building2, Loader2 } from 'lucide-react';
import { Label } from '@/components/ui/label';
import useCurrentUser from '@/hooks/useCurrentUser';
import { useToast } from '@/components/ui/use-toast';
import { appParams } from '@/lib/app-params';

export default function RegisterCompany() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const [params] = useSearchParams();
  const { user } = useCurrentUser();
  const { toast } = useToast();
  const [form, setForm] = useState({ name: '', document: '', contact_name: '', phone: '', email: '', address: '', city: '', state: '' });
  const [saving, setSaving] = useState(false);
  const planId = params.get('plan_id');
  const cycle = params.get('cycle') || 'mensal';

  const { data: plan } = useQuery({
    queryKey: ['plan', planId],
    queryFn: () => base44.entities.Plan.get(planId),
    enabled: !!planId,
  });

  const set = (patch) => setForm((p) => ({ ...p, ...patch }));

  const save = async () => {
    if (!form.name) {
      toast({ title: 'Nome da empresa é obrigatório', variant: 'destructive' });
      return;
    }
    setSaving(true);
    try {
      // 1. Verifica se o usuário já possui organização cadastrada
      const myOrgs = await base44.entities.Organization.filter({ created_by_id: user?.id }, '-created_date', 1);
      if (myOrgs && myOrgs.length > 0) {
        toast({ title: 'Você já possui uma empresa cadastrada', description: 'Não é possível cadastrar uma nova empresa com a mesma conta.', variant: 'destructive' });
        setSaving(false);
        return;
      }

      // 2. Verifica se já existe organização com o mesmo e-mail ou CNPJ
      const checkResp = await fetch('/api/functions/check-organization-exists', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'X-App-Id': appParams.appId },
        body: JSON.stringify({ email: form.email, document: form.document }),
      });
      const checkData = await checkResp.json();
      if (checkData.exists) {
        const reason = form.email && checkData.organization.email?.toLowerCase() === form.email.toLowerCase()
          ? 'Já existe uma empresa cadastrada com este e-mail.'
          : 'Já existe uma empresa cadastrada com este CNPJ.';
        toast({ title: 'Empresa já cadastrada', description: reason, variant: 'destructive' });
        setSaving(false);
        return;
      }
      let stripeSubId = null;
      let stripeCustId = null;
      const sessionId = params.get('session_id');
      if (sessionId) {
        try {
          const resp = await fetch('/api/functions/get-session', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'X-App-Id': appParams.appId,
            },
            body: JSON.stringify({ session_id: sessionId }),
          });
          const sessionData = await resp.json();
          stripeSubId = sessionData.subscription_id;
          stripeCustId = sessionData.customer_id;
        } catch {}
      }
      const expiresAt = cycle === 'anual'
        ? new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString()
        : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
      const amount = cycle === 'anual' ? (plan?.annual_price || 49990) : (plan?.monthly_price || 4990);
      const org = await base44.entities.Organization.create({
        ...form,
        plan: cycle,
        plan_id: planId || '',
        plan_name: plan?.name || '',
        subscription_status: 'ativa',
        expires_at: expiresAt,
      });
      await base44.entities.Subscription.create({
        organization_id: org.id,
        organization_name: org.name,
        user_id: user?.id,
        user_email: user?.email,
        plan: cycle,
        amount,
        payment_method: params.get('method') || 'pix',
        status: 'paga',
        stripe_session_id: sessionId,
        stripe_subscription_id: stripeSubId,
        stripe_customer_id: stripeCustId,
        started_at: new Date().toISOString(),
        expires_at: expiresAt,
        last_payment_at: new Date().toISOString(),
      });
      await base44.auth.updateMe({ app_role: 'gerente', organization_id: org.id, organization_name: org.name, organization_contact_name: form.contact_name || '' });
      toast({ title: 'Empresa cadastrada com sucesso!' });
      qc.removeQueries({ queryKey: ['my-organization'] });
      qc.removeQueries({ queryKey: ['my-funcionario'] });
      qc.invalidateQueries({ queryKey: ['me'] });
      navigate('/');
    } catch (error) {
      toast({ title: 'Erro ao cadastrar', description: error.message, variant: 'destructive' });
    }
    setSaving(false);
  };

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-4 safe-top safe-bottom">
      <div className="w-full max-w-lg">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-primary text-primary-foreground mb-3">
            <Building2 className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Cadastre sua empresa</h1>
          <p className="mt-2 text-muted-foreground">Último passo para começar a usar o CheckPoint Pro</p>
          {plan && (
            <p className="mt-3 inline-flex items-center gap-2 rounded-full bg-muted px-3 py-1 text-sm text-muted-foreground">
              Plano <strong>{plan.name}</strong> · {cycle === 'anual' ? 'Anual' : 'Mensal'}
            </p>
          )}
        </div>
        <div className="rounded-2xl border border-border bg-card p-6 space-y-4">
          <div className="space-y-1">
            <Label>Nome ou razão social *</Label>
            <Input value={form.name} onChange={(e) => set({ name: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>CNPJ</Label>
            <Input value={form.document} onChange={(e) => set({ document: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Pessoa de contato</Label>
              <Input value={form.contact_name} onChange={(e) => set({ contact_name: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Telefone</Label>
              <Input value={form.phone} onChange={(e) => set({ phone: e.target.value })} />
            </div>
          </div>
          <div className="space-y-1">
            <Label>E-mail</Label>
            <Input value={form.email} onChange={(e) => set({ email: e.target.value })} />
          </div>
          <div className="space-y-1">
            <Label>Endereço</Label>
            <Input value={form.address} onChange={(e) => set({ address: e.target.value })} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div className="space-y-1">
              <Label>Cidade</Label>
              <Input value={form.city} onChange={(e) => set({ city: e.target.value })} />
            </div>
            <div className="space-y-1">
              <Label>Estado</Label>
              <Input value={form.state} onChange={(e) => set({ state: e.target.value })} />
            </div>
          </div>
          <Button className="w-full" size="lg" disabled={saving} onClick={save}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            Cadastrar e começar
          </Button>
        </div>
      </div>
    </div>
  );
}
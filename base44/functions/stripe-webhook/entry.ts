import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';
import Stripe from 'npm:stripe@17.0.0';
import { secrets } from 'base44:runtime';

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));

    const body = await req.text();
    const signature = req.headers.get('stripe-signature');

    let event;
    try {
      event = await stripe.webhooks.constructEventAsync(
        body,
        signature,
        secrets.get('STRIPE_WEBHOOK_SECRET')
      );
    } catch (err) {
      console.error('Webhook signature verification failed:', err);
      return Response.json({ error: 'Invalid signature' }, { status: 400 });
    }

    if (event.type === 'checkout.session.completed') {
      const session = event.data.object;
      const subs = await base44.asServiceRole.entities.Subscription.filter({
        stripe_session_id: session.id,
      });
      if (subs.length > 0) {
        await base44.asServiceRole.entities.Subscription.update(subs[0].id, {
          stripe_subscription_id: session.subscription,
          stripe_customer_id: session.customer,
          status: 'paga',
        });
      }
    }

    if (event.type === 'invoice.paid') {
      const invoice = event.data.object;
      const subId = invoice.subscription;
      if (subId) {
        const subs = await base44.asServiceRole.entities.Subscription.filter({
          stripe_subscription_id: subId,
        });
        if (subs.length > 0) {
          const sub = subs[0];
          const expiresAt = sub.plan === 'anual'
            ? new Date(Date.now() + 365 * 86400000).toISOString()
            : new Date(Date.now() + 30 * 86400000).toISOString();
          await base44.asServiceRole.entities.Subscription.update(sub.id, {
            status: 'paga',
            last_payment_at: new Date().toISOString(),
            expires_at: expiresAt,
          });
          if (sub.organization_id) {
            await base44.asServiceRole.entities.Organization.update(sub.organization_id, {
              subscription_status: 'ativa',
              expires_at: expiresAt,
            });
          }
        }
      }
    }

    if (event.type === 'invoice.payment_failed') {
      const invoice = event.data.object;
      const subId = invoice.subscription;
      if (subId) {
        const subs = await base44.asServiceRole.entities.Subscription.filter({
          stripe_subscription_id: subId,
        });
        if (subs.length > 0) {
          const sub = subs[0];
          await base44.asServiceRole.entities.Subscription.update(sub.id, {
            status: 'atrasada',
          });
          if (sub.organization_id) {
            await base44.asServiceRole.entities.Organization.update(sub.organization_id, {
              subscription_status: 'bloqueada',
            });
          }
        }
      }
    }

    return Response.json({ received: true });
  } catch (error) {
    console.error('Webhook error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
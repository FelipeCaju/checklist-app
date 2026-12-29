import Stripe from 'npm:stripe@17.0.0';
import { secrets } from 'base44:runtime';
import { createClientFromRequest } from 'npm:@base44/sdk@0.8.40';

const PRICE_MAP = {
  mensal: 'price_1U0SV0AlfMVdc3IZzZxyAgga',
  anual: 'price_1U0SV0AlfMVdc3IZNJaCkDrt',
};

export default async function(req: Request): Promise<Response> {
  try {
    const base44 = createClientFromRequest(req);
    const user = await base44.auth.me();
    if (!user) return Response.json({ error: 'Não autorizado' }, { status: 401 });

    const { plan, payment_method, user_email } = await req.json();
    const priceId = PRICE_MAP[plan];
    if (!priceId) return Response.json({ error: 'Plano inválido' }, { status: 400 });

    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    const origin = new URL(req.url).origin;

    const session = await stripe.checkout.sessions.create({
      mode: 'subscription',
      line_items: [{ price: priceId, quantity: 1 }],
      payment_method_types: payment_method === 'pix' ? ['pix'] : ['card'],
      success_url: `${origin}/cadastro-empresa?plan=${plan}&method=${payment_method}&session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${origin}/onboarding`,
      customer_email: user_email || undefined,
      metadata: {
        base44_app_id: Deno.env.get("BASE44_APP_ID") || '',
        plan,
        payment_method,
      },
    });

    return Response.json({ url: session.url });
  } catch (error) {
    console.error('Checkout error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
import Stripe from 'npm:stripe@17.0.0';
import { secrets } from 'base44:runtime';

export default async function(req: Request): Promise<Response> {
  try {
    const { session_id } = await req.json();
    if (!session_id) return Response.json({ error: 'session_id required' }, { status: 400 });

    const stripe = new Stripe(secrets.get('STRIPE_SECRET_KEY'));
    const session = await stripe.checkout.sessions.retrieve(session_id);

    return Response.json({
      subscription_id: session.subscription,
      customer_id: session.customer,
      payment_status: session.payment_status,
    });
  } catch (error) {
    console.error('Get session error:', error);
    return Response.json({ error: error.message }, { status: 500 });
  }
}
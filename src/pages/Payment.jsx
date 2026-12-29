import React, { useState } from 'react';
import { useSearchParams, useNavigate } from 'react-router-dom';
import { Loader2, QrCode, CreditCard, ArrowLeft } from 'lucide-react';
import { useToast } from '@/components/ui/use-toast';
import { appParams } from '@/lib/app-params';

export default function Payment() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);
  const plan = params.get('plan') || 'mensal';

  const startCheckout = async (method) => {
    if (window.self !== window.top) {
      toast({
        title: 'Pagamento indisponível no preview',
        description: 'O checkout funciona apenas no aplicativo publicado. Abra em uma nova aba.',
        variant: 'destructive',
      });
      return;
    }
    setLoading(true);
    try {
      const response = await fetch('/api/functions/create-checkout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Id': appParams.appId,
        },
        body: JSON.stringify({
          plan,
          payment_method: method,
        }),
      });
      const data = await response.json();
      if (data.url) {
        window.location.href = data.url;
      } else {
        toast({ title: 'Erro ao criar checkout', description: data.error || 'Tente novamente', variant: 'destructive' });
      }
    } catch (error) {
      toast({ title: 'Erro', description: error.message, variant: 'destructive' });
    }
    setLoading(false);
  };

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 safe-top safe-bottom">
      <div className="text-center mb-8">
        <h1 className="text-3xl font-bold tracking-tight">Forma de pagamento</h1>
        <p className="mt-2 text-slate-500">
          Plano {plan === 'anual' ? 'Anual' : 'Mensal'} · {plan === 'anual' ? 'R$ 499,90/ano' : 'R$ 49,90/mês'}
        </p>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 max-w-2xl w-full">
        <button
          disabled={loading}
          onClick={() => startCheckout('pix')}
          className="flex flex-col items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-8 hover:border-slate-900 transition-colors disabled:opacity-50 select-none"
        >
          <QrCode className="w-10 h-10" />
          <span className="text-lg font-semibold">Pix</span>
          <span className="text-sm text-slate-500">Pagamento instantâneo</span>
        </button>
        <button
          disabled={loading}
          onClick={() => startCheckout('cartao_credito')}
          className="flex flex-col items-center gap-3 rounded-2xl border-2 border-slate-200 bg-white p-8 hover:border-slate-900 transition-colors disabled:opacity-50 select-none"
        >
          <CreditCard className="w-10 h-10" />
          <span className="text-lg font-semibold">Cartão de Crédito</span>
          <span className="text-sm text-slate-500">Visa, Mastercard, Elo</span>
        </button>
      </div>
      {loading && (
        <div className="mt-6 flex items-center gap-2 text-slate-500">
          <Loader2 className="w-4 h-4 animate-spin" />Redirecionando para o pagamento...
        </div>
      )}
      <button onClick={() => navigate('/onboarding')} className="mt-8 flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-600">
        <ArrowLeft className="w-4 h-4" />Voltar
      </button>
    </div>
  );
}
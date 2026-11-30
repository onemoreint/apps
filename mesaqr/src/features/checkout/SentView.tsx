import { CheckCircle2 } from 'lucide-react';
import { formatExchangeRate, formatRateDate } from '@/shared/lib/exchangeRate';
import { formatBs, formatUsd } from '@/shared/lib/money';
import type { SentOrder } from '@/features/menu/session';
import { DEMO_MODE } from '@/shared/lib/env';
import { WhatsAppGlyph } from './CheckoutSheet';

interface Props {
  order: SentOrder;
  onContinue: () => void;
}

/**
 * wa.me solo abre el chat con el texto escrito: no podemos saber si el cliente
 * pulsó Enviar. Por eso esta pantalla lo dice claramente y ofrece reabrir WhatsApp.
 */
export function SentView({ order, onContinue }: Props) {
  return (
    <div className="fixed inset-0 z-40 overflow-y-auto bg-paper" role="dialog" aria-modal="true" aria-labelledby="sent-title">
      <div className="mx-auto flex min-h-full max-w-md flex-col px-6 pt-16 pb-8">
        <CheckCircle2 size={56} className="rise text-send" aria-hidden />
        <h1 id="sent-title" className="rise mt-4 font-display text-3xl leading-tight font-extrabold">
          {DEMO_MODE ? 'Mensaje preparado para WhatsApp' : 'Pedido registrado. Envíalo por WhatsApp'}
        </h1>
        <p className="mt-3 text-lg text-ink-2">
          Pedido <strong className="font-display text-ink">#{order.code}</strong> por{' '}
          <strong className="font-display text-ink">{formatUsd(order.totalUsd)}</strong>
          {order.totalBs !== null && <span className="text-ink-3"> (≈ {formatBs(order.totalBs)})</span>}.
        </p>
        {order.totalBs !== null && order.exchangeRate != null && (
          <p className="mt-2 text-sm text-ink-2">Tasa aplicada al pedido: Bs. {formatExchangeRate(order.exchangeRate)} por USD.</p>
        )}
        {order.bcvRate && (
          <p className="mt-1 text-sm text-ink-2">
            Dólar BCV: Bs. {formatExchangeRate(order.bcvRate.usd)} por USD · Fecha valor {formatRateDate(order.bcvRate.effectiveDate)}.
          </p>
        )}
        {order.priceChanged && (
          <p role="alert" className="mt-4 rounded-2xl bg-mustard/40 px-4 py-3 text-sm font-medium">
            Algunos precios cambiaron mientras elegías. El total de arriba es el actualizado.
          </p>
        )}
        <p className="mt-6 rounded-2xl bg-shelf px-4 py-3">
          {order.table && <strong className="block">Mesa {order.table}</strong>}
          Pulsa <strong>Enviar</strong> en WhatsApp para que el restaurante lo reciba y te confirme.
        </p>

        <div className="mt-auto space-y-3 pt-10">
          <a
            href={order.link}
            className="flex h-14 w-full items-center justify-center gap-2 rounded-full bg-send font-display text-lg font-bold text-white"
          >
            <WhatsAppGlyph /> Abrir WhatsApp
          </a>
          <button type="button" onClick={onContinue} className="h-12 w-full rounded-full bg-shelf font-display font-bold">
            Agregar otro pedido
          </button>
        </div>
      </div>
    </div>
  );
}

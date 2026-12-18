import type { BcvQuote } from '@/shared/lib/exchangeRate';
import { createOrder, type OrderLineInput } from '@/shared/lib/rpc';
import { buildOrderMessage, waLink } from '@/shared/lib/whatsapp';
import { toCents } from '@/shared/lib/money';
import type { CustomerInfo } from '@/shared/types/menu';
import { MAX_NOTES } from '@/features/cart/cartMath';
import type { CartLine } from '@/features/cart/cartMath';
import type { SentOrder } from '@/features/menu/session';

export function toOrderLines(lines: CartLine[]): OrderLineInput[] {
  return lines.map((l) => ({
    product_id: l.productId,
    quantity: l.quantity,
    option_ids: l.options.map((o) => o.id),
    notes: l.note?.trim() || null,
  }));
}

/**
 * 1) Registra el pedido en el servidor (precios recalculados allí).
 * 2) Construye el mensaje con la respuesta del servidor.
 * 3) Devuelve el enlace de WhatsApp listo para abrir.
 */
export async function sendOrder(params: {
  slug: string;
  lines: CartLine[];
  customer: CustomerInfo;
  notes: string;
  expectedTotalCents: number;
  whatsapp: string;
  table?: string;
  bcvRate?: BcvQuote | null;
}): Promise<SentOrder> {
  const table = params.customer.type === 'dine_in' ? params.table : undefined;
  const tableNote = table ? `Mesa ${table}` : '';
  const customerNotes = params.notes.trim();
  const notes = [tableNote, customerNotes].filter(Boolean).join('\n');
  if (notes.length > MAX_NOTES) throw new Error('Acorta las observaciones para incluir el número de mesa.');
  const order = await createOrder(params.slug, toOrderLines(params.lines), params.customer, notes);
  return {
    code: order.code,
    ...(table ? { table } : {}),
    link: waLink(params.whatsapp, buildOrderMessage(order, params.bcvRate)),
    exchangeRate: Number(order.exchange_rate),
    bcvRate: params.bcvRate ?? null,
    totalUsd: Number(order.total_usd),
    totalBs: order.show_bs ? Number(order.total_bs) : null,
    priceChanged: toCents(order.total_usd) !== params.expectedTotalCents,
    at: Date.now(),
  };
}

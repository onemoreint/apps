import { Flame, Home, ShoppingBag, UtensilsCrossed } from 'lucide-react';
import { formatUsd, fromCents } from '@/shared/lib/money';
import { CountUp } from '@/shared/ui/CountUp';
import type { CartTotals } from '@/features/cart/cartMath';

export type View = 'inicio' | 'menu' | 'ofertas';

interface Props {
  view: View;
  showOffers: boolean;
  totals: CartTotals;
  onView: (v: View) => void;
  onCart: () => void;
}

/**
 * Navegación inferior. "Mi pedido" siempre visible: con productos se convierte
 * en el botón principal con cantidad y total.
 */
export function BottomNav({ view, showOffers, totals, onView, onCart }: Props) {
  const item = (v: View, label: string, Icon: typeof Home) => {
    const on = view === v;
    return (
      <button
        type="button"
        onClick={() => onView(v)}
        aria-current={on ? 'page' : undefined}
        className={`flex min-w-14 flex-1 flex-col items-center justify-center gap-1 text-[11px] leading-none font-semibold ${on ? 'text-brand' : 'text-ink-2'}`}
      >
        <Icon size={22} strokeWidth={on ? 2.25 : 1.75} aria-hidden />
        {label}
      </button>
    );
  };
  const has = totals.count > 0;

  return (
    <nav
      aria-label="Navegación"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-line-soft bg-paper pb-[env(safe-area-inset-bottom)]"
    >
      <div className="mx-auto flex h-16 max-w-xl items-stretch gap-1 px-2 py-1.5">
        {item('inicio', 'Inicio', Home)}
        {item('menu', 'Menú', UtensilsCrossed)}
        {showOffers && item('ofertas', 'Ofertas', Flame)}
        <button
          type="button"
          onClick={onCart}
          aria-label={has ? `Mi pedido: ${totals.count} productos, ${formatUsd(fromCents(totals.totalCents))}` : 'Mi pedido, vacío'}
          className={`flex items-center justify-center gap-2 rounded-lg px-3 font-semibold transition-[flex-grow,background-color] duration-300 ${
            has ? 'my-0.5 flex-[2.2] rounded-lg bg-brand text-brand-ink' : 'flex-1 flex-col gap-1 text-[11px] leading-none font-semibold text-ink-2'
          }`}
        >
          <span className="relative flex">
            <ShoppingBag size={22} aria-hidden />
            {has && (
              <span
                key={totals.count}
                className="bump absolute -top-2 -right-2.5 grid min-w-5 place-items-center rounded-full bg-paper px-1 text-[0.6875rem] leading-5 font-semibold text-brand tabular-nums"
              >
                {totals.count}
              </span>
            )}
          </span>
          {has ? (
            <span className="flex flex-col items-start leading-tight">
              <span className="text-[0.8125rem] opacity-90">Mi pedido</span>
              <CountUp usd={fromCents(totals.totalCents)} />
            </span>
          ) : (
            'Pedido'
          )}
        </button>
      </div>
    </nav>
  );
}

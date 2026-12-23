import { useMemo, useState } from 'react';
import { assistantName, type MenuProduct } from '@/shared/types/menu';
import { CRAVINGS } from '@/shared/config/experience';
import { Sheet } from '@/shared/ui/Sheet';
import { cravingMatches, searchProducts } from './catalog';
import type { MenuIndex } from './menuIndex';
import { McLorenzBadge } from './McLorenzBadge';
import { ProductRow } from './ProductRow';

interface Props {
  idx: MenuIndex;
  qtyInCart: Map<string, number>;
  onOpen: (p: MenuProduct) => void;
  onQuickAdd: (p: MenuProduct) => void;
  onClose: () => void;
}

/**
 * "¿No sabes qué pedir?": filtra el catálogo por antojos (etiquetas que pone el
 * restaurante) y por precio. Solo aparecen los antojos que tienen productos.
 */
export function CravingSheet({ idx, qtyInCart, onOpen, onQuickAdd, onClose }: Props) {
  const options = useMemo(
    () => [
      { key: 'hamburguesa', emoji: '🍔', label: 'Quiero una hamburguesa', products: searchProducts(idx, 'hamburguesa').filter((p) => p.available) },
      ...CRAVINGS.map((c) => ({ ...c, products: cravingMatches(idx, c.key) })),
    ].filter((c) => c.products.length > 0),
    [idx],
  );
  const [pick, setPick] = useState<string | null>(null);
  const current = options.find((o) => o.key === pick);
  const { business } = idx.menu;

  return (
    <Sheet open onClose={onClose} title={assistantName(business)}>
      <div className="motion-safe:animate-[mc-lorenz-in_240ms_ease-out] flex items-center gap-3 rounded-[14px] bg-shelf p-4">
        <McLorenzBadge mood="greeting" />
        <div>
          <p className="text-lg font-semibold">¡Soy {assistantName(business)}!</p>
          <p className="text-sm text-ink-2">¿Qué te provoca hoy? Te ayudo a armar tu pedido.</p>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Antojos">
        {options.map((o) => {
          const on = o.key === pick;
          return (
            <button
              key={o.key}
              type="button"
              aria-pressed={on}
              onClick={() => setPick(on ? null : o.key)}
              className={`min-h-11 rounded-full border-2 px-4 font-semibold transition-colors ${on ? 'border-ink bg-ink text-white' : 'border-line bg-paper'}`}
            >
              <span aria-hidden className="mr-1">
                {o.emoji}
              </span>
              {o.label}
            </button>
          );
        })}
      </div>

      {current ? (
        <div className="mt-4 divide-y divide-line" aria-live="polite">
          {current.products.map((p) => (
            <ProductRow
              key={p.id}
              product={p}
              rate={business.exchange_rate}
              showBs={business.show_bs}
              inCart={qtyInCart.get(p.id) ?? 0}
              onOpen={onOpen}
              onQuickAdd={onQuickAdd}
            />
          ))}
        </div>
      ) : (
        <p className="mt-6 pb-4 text-center text-ink-3">{options.length ? 'Elige un antojo y te muestro qué hay en el menú.' : 'Por ahora no tengo recomendaciones disponibles. Puedes explorar el menú.'}</p>
      )}
    </Sheet>
  );
}

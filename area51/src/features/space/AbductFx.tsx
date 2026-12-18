import { useEffect, useRef, useState } from 'react';
import { useCart } from '@/features/cart/cartStore';

/**
 * Cada vez que el pedido crece, un platillo cruza la pantalla y "abduce"
 * el producto hacia el pedido. Solo decorativo: el aviso real lo da el toast.
 */
export function AbductFx() {
  const count = useCart((s) => s.lines.reduce((n, l) => n + l.quantity, 0));
  const prev = useRef(count);
  const [shot, setShot] = useState(0);

  useEffect(() => {
    if (count > prev.current && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) setShot((n) => n + 1);
    prev.current = count;
  }, [count]);

  if (!shot) return null;
  return (
    <div key={shot} className="abduct" aria-hidden>
      <div className="abduct-ufo">
        <svg viewBox="0 0 120 50">
          <path d="M42 24a18 17 0 0 1 36 0z" fill="#3df5a6" />
          <ellipse cx="60" cy="28" rx="56" ry="10" fill="#3df5a6" />
          <ellipse cx="60" cy="26" rx="48" ry="5" fill="#b6ffe0" opacity=".6" />
          <circle cx="24" cy="30" r="3" fill="#c8ff2e" />
          <circle cx="60" cy="34" r="3" fill="#c8ff2e" />
          <circle cx="96" cy="30" r="3" fill="#c8ff2e" />
        </svg>
        <span className="abduct-beam" />
        <span className="abduct-label">¡Abducido al pedido! 👽</span>
      </div>
    </div>
  );
}

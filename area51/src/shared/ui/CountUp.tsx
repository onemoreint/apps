import { useEffect, useRef, useState } from 'react';
import { formatUsd } from '@/shared/lib/money';

const easeOut = (t: number) => 1 - (1 - t) ** 3;

/**
 * Monto en USD que "cuenta" hasta el nuevo valor cuando cambia ($20.53 → $23.50).
 * Con «reducir movimiento» cambia al instante.
 */
export function CountUp({ usd, className = '', duration = 520 }: { usd: number; className?: string; duration?: number }) {
  const [shown, setShown] = useState(usd);
  const from = useRef(usd);
  const raf = useRef(0);

  useEffect(() => {
    const start = from.current;
    if (start === usd || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      from.current = usd;
      setShown(usd);
      return;
    }
    const t0 = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - t0) / duration);
      const v = start + (usd - start) * easeOut(t);
      from.current = v;
      setShown(v);
      if (t < 1) raf.current = requestAnimationFrame(tick);
    };
    raf.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf.current);
  }, [usd, duration]);

  return (
    <span className={`tabular-nums ${className}`}>
      {formatUsd(Math.round(shown * 100) / 100)}
    </span>
  );
}

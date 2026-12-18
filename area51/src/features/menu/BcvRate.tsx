import { useEffect, useState } from 'react';

import { formatExchangeRate, formatRateDate, type BcvQuote } from '@/shared/lib/exchangeRate';

// Tasa oficial BCV. Primero DolarApi (ve.dolarapi.com); si falla, bcv.today.
const SOURCES: { url: string; read: (j: any) => { usd: unknown; date: unknown } }[] = [
  { url: 'https://ve.dolarapi.com/v1/dolares/oficial', read: (j) => ({ usd: j?.promedio, date: typeof j?.fechaActualizacion === 'string' ? j.fechaActualizacion.slice(0, 10) : null }) },
  { url: 'https://bcv.today/api/v1/rate.json', read: (j) => ({ usd: j?.USD, date: j?.effective_date }) },
];

function valid(usd: unknown, date: unknown): usd is number {
  if (typeof usd !== 'number' || !Number.isFinite(usd) || usd <= 0) return false;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const d = new Date(date + 'T00:00:00Z');
  return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === date;
}

export function useBcvRate() {
  const [rate, setRate] = useState<BcvQuote | null>();
  useEffect(() => {
    let mounted = true;
    const controllers: AbortController[] = [];

    async function load() {
      for (const src of SOURCES) {
        const controller = new AbortController();
        controllers.push(controller);
        const timeout = window.setTimeout(() => controller.abort(), 5000);
        try {
          const response = await fetch(src.url, { signal: controller.signal });
          if (!response.ok) continue;
          const { usd, date } = src.read(await response.json());
          if (valid(usd, date)) {
            if (mounted) setRate({ usd, effectiveDate: date as string });
            return;
          }
        } catch {
          // probar la siguiente fuente
        } finally {
          window.clearTimeout(timeout);
        }
      }
      if (mounted) setRate(null);
    }

    void load();
    return () => {
      mounted = false;
      controllers.forEach((c) => c.abort());
    };
  }, []);

  return rate;
}

export function BcvRate({ rate }: { rate: BcvQuote | null | undefined; menuRate?: number | null }) {
  return (
    <aside aria-label="Tasa del dólar BCV" className="bcv-bar">
      <span className="bcv-chip">💵 Dólar BCV</span>
      <span role="status" className="min-w-0 tabular-nums">
        {rate ? (
          <>
            <strong>Bs. {formatExchangeRate(rate.usd)}</strong>
            <span className="bcv-date"> · {formatRateDate(rate.effectiveDate)}</span>
          </>
        ) : rate === null ? (
          'Tasa no disponible en este momento'
        ) : (
          'Consultando la tasa del día…'
        )}
      </span>
      <a href="https://www.bcv.org.ve/" target="_blank" rel="noopener" className="bcv-src">
        Fuente
      </a>
    </aside>
  );
}

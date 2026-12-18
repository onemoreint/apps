import { useEffect, useState } from 'react';

import { formatExchangeRate, formatRateDate, type BcvQuote } from '@/shared/lib/exchangeRate';

const endpoint = 'https://bcv.today/api/v1/rate.json';

export function useBcvRate() {
  const [rate, setRate] = useState<BcvQuote | null>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = window.setTimeout(() => controller.abort(), 5000);
    let mounted = true;

    async function load() {
      try {
        const response = await fetch(endpoint, { signal: controller.signal });
        if (!response.ok) throw new Error('Tasa no disponible');
        const { USD, effective_date } = await response.json();
        const date = new Date(effective_date + 'T00:00:00Z');
        if (typeof USD !== 'number' || !Number.isFinite(USD) || USD <= 0 ||
            typeof effective_date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(effective_date) ||
            !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== effective_date) {
          throw new Error('Respuesta inválida');
        }
        if (mounted) setRate({ usd: USD, effectiveDate: effective_date });
      } catch {
        if (mounted) setRate(null);
      } finally {
        window.clearTimeout(timeout);
      }
    }

    void load();
    return () => {
      mounted = false;
      controller.abort();
      window.clearTimeout(timeout);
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
      <a href="https://bcv.today/dolar-bcv/" target="_blank" rel="noopener" className="bcv-src">
        Fuente
      </a>
    </aside>
  );
}

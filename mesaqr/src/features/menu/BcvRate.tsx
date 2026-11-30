import { useEffect, useState } from 'react';

const endpoint = 'https://bcv.today/api/v1/rate.json';
const rateFormat = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const dateFormat = new Intl.DateTimeFormat('es-VE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

type Rate = { usd: number; date: Date };

export function BcvRate({ menuRate }: { menuRate: number | null }) {
  const [rate, setRate] = useState<Rate | null>();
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
        if (mounted) setRate({ usd: USD, date });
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

  return (
    <aside aria-label="Tipo de cambio del dólar" className="mx-4 mt-3 rounded-xl bg-shelf px-3 py-2 text-sm">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <a href="https://bcv.today/dolar-bcv/" target="_blank" rel="noopener" className="font-bold underline underline-offset-2">
          Dólar BCV
        </a>
        <span role="status" className="tabular-nums">
          {rate ? (
            <>1 USD = <strong>Bs. {rateFormat.format(rate.usd)}</strong> <span className="text-ink-2">· Fecha valor {dateFormat.format(rate.date)}</span></>
          ) : rate === null ? 'Tasa no disponible' : 'Consultando tasa…'}
        </span>
      </div>
      {rate && menuRate !== null && Math.abs(menuRate - rate.usd) >= 0.00005 && (
        <p className="mt-1 text-xs text-ink-2">Tasa aplicada por el menú: Bs. {rateFormat.format(menuRate)} por USD.</p>
      )}
    </aside>
  );
}

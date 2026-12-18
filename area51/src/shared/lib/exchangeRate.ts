export interface BcvQuote {
  usd: number;
  effectiveDate: string;
}

const rateFormat = new Intl.NumberFormat('es-VE', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
const dateFormat = new Intl.DateTimeFormat('es-VE', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });

export const formatExchangeRate = (rate: number) => rateFormat.format(rate);
export const formatRateDate = (date: string) => dateFormat.format(new Date(date + 'T00:00:00Z'));

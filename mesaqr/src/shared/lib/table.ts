/** Acepta números impresos en el QR, del 1 al 999. */
export function readTable(url: string): string | undefined {
  const value = new URL(url).searchParams.get('mesa');
  return value && /^[1-9]\d{0,2}$/.test(value) ? value : undefined;
}

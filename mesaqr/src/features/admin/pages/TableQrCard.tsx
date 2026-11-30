import { useState } from 'react';
import QRCode from 'qrcode';
import { readTable } from '@/shared/lib/table';
import { Button, Card, Field, Input } from '../ui';

export function TableQrCard() {
  const [number, setNumber] = useState('1');
  const [qr, setQr] = useState<{ image: string; url: string; table: string } | null>(null);
  const [error, setError] = useState('');
  const url = new URL(import.meta.env.BASE_URL, window.location.origin);
  url.searchParams.set('mesa', number);
  const table = readTable(url.href);

  async function generate() {
    if (!table) return;
    setError('');
    try {
      const image = await QRCode.toDataURL(url.href, { width: 512, margin: 4, errorCorrectionLevel: 'M' });
      setQr({ image, url: url.href, table });
    } catch {
      setError('No se pudo crear el QR. Intenta de nuevo.');
    }
  }

  return (
    <Card className="space-y-3">
      <h2 className="font-display text-lg font-bold">QR por mesa</h2>
      <Field label="Número de mesa" htmlFor="table-qr-number" hint="Del 1 al 999">
        <Input id="table-qr-number" inputMode="numeric" maxLength={3} value={number} onChange={(e) => { setNumber(e.target.value); setQr(null); setError(''); }} />
      </Field>
      <Button type="button" disabled={!table} onClick={() => void generate()}>Generar QR</Button>
      {error && <p role="alert">{error}</p>}
      {qr && qr.table === table && (
        <div className="space-y-2">
          <img src={qr.image} alt={`QR del menú para mesa ${qr.table}`} width={180} height={180} />
          <a className="block underline" href={qr.image} download={`MesaQR-mesa-${qr.table}.png`}>Descargar QR de mesa {qr.table}</a>
          <a className="block underline" href={qr.url} target="_blank" rel="noopener">Probar enlace de mesa</a>
        </div>
      )}
    </Card>
  );
}

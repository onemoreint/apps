import { BetoSvg } from './DonBeto';

/**
 * Al enviar: Don Beto camina con la comanda y un platillo la sube con su rayo
 * rumbo a la cocina. Dura menos de 2 s y luego se abre WhatsApp.
 */
export function BetoCarry() {
  return (
    <div className="carry" role="status" aria-live="polite">
      <p className="carry-t">
        Llevando tu pedido a la cocina<span className="carry-dots">…</span>
      </p>
      <div className="carry-ufo" aria-hidden>
        <svg viewBox="0 0 120 50">
          <path d="M42 24a18 17 0 0 1 36 0z" fill="#3df5a6" />
          <ellipse cx="60" cy="28" rx="56" ry="10" fill="#3df5a6" />
          <ellipse cx="60" cy="26" rx="48" ry="5" fill="#b6ffe0" opacity=".6" />
          <circle cx="24" cy="30" r="3" fill="#c8ff2e" />
          <circle cx="60" cy="34" r="3" fill="#c8ff2e" />
          <circle cx="96" cy="30" r="3" fill="#c8ff2e" />
        </svg>
        <span className="carry-beam" />
      </div>
      <div className="carry-w" aria-hidden>
        <BetoSvg box="0 0 156 220" />
        <span className="carry-n">
          <i />
          <i />
          <i />
        </span>
      </div>
    </div>
  );
}

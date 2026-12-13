import type { Badge } from '@/shared/types/menu';
import { BADGES } from '@/shared/config/experience';

/** Estilo Airbnb: píldoras discretas; solo la oferta lleva el acento. */
const TONE = {
  brand: 'bg-[#fff0f3] text-[#e00b41]',
  mustard: 'bg-shelf-2 text-ink',
  ink: 'bg-shelf-2 text-ink',
  send: 'bg-shelf-2 text-ink',
} as const;

export function BadgeChip({ badge, className = '' }: { badge: Badge; className?: string }) {
  const b = BADGES[badge];
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs leading-none font-semibold whitespace-nowrap ${TONE[b.tone]} ${className}`}>
      {b.label}
    </span>
  );
}

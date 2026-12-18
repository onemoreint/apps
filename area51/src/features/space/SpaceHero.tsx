import { useEffect, useMemo, useState } from 'react';
import type { MenuProduct, PublicBusiness } from '@/shared/types/menu';
import { asset } from '@/shared/lib/asset';
import { formatUsd } from '@/shared/lib/money';
import { waLink } from '@/shared/lib/whatsapp';
import { WhatsAppGlyph } from '@/features/checkout/CheckoutSheet';

interface Props {
  business: PublicBusiness;
  products: MenuProduct[];
  onOpen: (p: MenuProduct) => void;
  onAllMenu: () => void;
}

const TICKER = ['🍔 Hamburguesas', '🌭 Perros calientes', '🌭 Terneritos', '🌯 Pepitos', '🍟 Salchipapas', '🛵 Delivery Maracay', '👽 Una experiencia de otro planeta'];

/**
 * Portada: un platillo volador abduce, uno tras otro, los platos de la casa.
 * Tocar el plato que va subiendo lo abre. Debajo, una cinta que no para.
 */
export function SpaceHero({ business, products, onOpen, onAllMenu }: Props) {
  const shows = useMemo(() => {
    const seen = new Set<string>();
    return products.filter((p) => p.image_url && !p.image_url.endsWith('.svg') && p.available && !seen.has(p.image_url) && seen.add(p.image_url));
  }, [products]);
  const [i, setI] = useState(0);
  useEffect(() => {
    if (shows.length < 2 || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const t = window.setInterval(() => setI((n) => (n + 1) % shows.length), 3200);
    return () => window.clearInterval(t);
  }, [shows.length]);
  const current = shows[i % Math.max(shows.length, 1)];

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="hero-top">
        <div className="flex min-w-0 items-center gap-2.5">
          {business.logo_url && <img src={asset(business.logo_url)!} alt="" width={44} height={44} className="hero-logo" />}
          <span className="min-w-0">
            <span className="block truncate text-base font-bold">{business.name}</span>
            <span className="block truncate text-xs text-ink-2">@{business.instagram ?? 'area51'}</span>
          </span>
        </div>
        <a
          href={waLink(business.whatsapp, `Hola ${business.name} 👽, quiero hacer un pedido.`)}
          className="hero-wa"
          aria-label="Escríbenos por WhatsApp"
        >
          <WhatsAppGlyph size={17} />
          <span>WhatsApp</span>
        </a>
      </div>

      <div className="hero-stage">
        <svg className="hero-ring" viewBox="0 0 300 300" aria-hidden>
          <defs>
            <path id="hero-circle" d="M150 150 m-122 0 a122 122 0 1 1 244 0 a122 122 0 1 1 -244 0" />
          </defs>
          <text textLength="752" lengthAdjust="spacingAndGlyphs">
            <textPath href="#hero-circle" startOffset="0">
              ÁREA 51 FAST FOOD ✦ EL PANA DE LAS HAMBURGUESAS ✦
            </textPath>
          </text>
        </svg>
        <div className="hero-ufo" aria-hidden>
          <svg viewBox="0 0 200 90">
            <ellipse cx="100" cy="34" rx="34" ry="28" fill="#9dffd6" opacity=".35" />
            <path d="M68 40a32 30 0 0 1 64 0z" fill="#3df5a6" />
            <circle cx="88" cy="30" r="5" fill="#07140d" />
            <circle cx="112" cy="30" r="5" fill="#07140d" />
            <ellipse cx="100" cy="50" rx="92" ry="18" fill="#1d3b2c" />
            <ellipse cx="100" cy="46" rx="92" ry="14" fill="#3df5a6" />
            <ellipse cx="100" cy="43" rx="80" ry="7" fill="#b6ffe0" opacity=".55" />
            <g className="ufo-lights">
              <circle cx="34" cy="50" r="4" />
              <circle cx="67" cy="57" r="4" />
              <circle cx="100" cy="59" r="4" />
              <circle cx="133" cy="57" r="4" />
              <circle cx="166" cy="50" r="4" />
            </g>
          </svg>
        </div>
        <div className="hero-beam" aria-hidden />
        {current && (
          <button
            key={current.id + i}
            type="button"
            className="hero-dish"
            onClick={() => onOpen(current)}
            aria-label={`Ver ${current.name}, ${formatUsd(current.price_usd)}`}
          >
            <img src={asset(current.image_url)!} alt="" />
            <span className="hero-dish-tag">
              {current.name} · <b>{formatUsd(current.price_usd)}</b>
            </span>
          </button>
        )}
        <div className="hero-ground" aria-hidden />
      </div>

      <div className="hero-copy">
        <p className="hero-kicker">Santa Rita · Maracay</p>
        <h1 id="hero-title" className="hero-title">
          Una experiencia de <span className="glitch" data-text="otro planeta">otro planeta</span>
        </h1>
        <p className="hero-sub">Hamburguesas, perros, terneritos, pepitos y salchipapas. Arma tu pedido y llega directo a nuestro WhatsApp.</p>
        <div className="hero-ctas">
          <button type="button" onClick={onAllMenu} className="air-btn-primary hero-cta">
            🛸 Ver el menú
          </button>
          <a href={waLink(business.whatsapp, `Hola ${business.name} 👽, quiero hacer un pedido.`)} className="air-btn-secondary">
            <WhatsAppGlyph size={18} /> Pedir por WhatsApp
          </a>
        </div>
      </div>

      <div className="ticker" aria-hidden>
        <div className="ticker-track">
          {[0, 1].map((k) => (
            <span key={k} className="ticker-run">
              {TICKER.map((t) => (
                <span key={t + k}>{t}</span>
              ))}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}

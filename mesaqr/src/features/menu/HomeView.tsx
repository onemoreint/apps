import { useMemo, useState } from 'react';
import { ChevronRight, Plus, Search, X } from 'lucide-react';
import { BurgerBuild } from './BurgerBuild';
import { ORDER_TYPE_EMOJI, ORDER_TYPE_LABEL, type MenuProduct } from '@/shared/types/menu';
import { BADGES, EXPERIENCE } from '@/shared/config/experience';
import { asset } from '@/shared/lib/asset';
import { formatUsd } from '@/shared/lib/money';
import { waLink } from '@/shared/lib/whatsapp';
import { displayPhone } from '@/shared/lib/phone';
import { WhatsAppGlyph } from '@/features/checkout/CheckoutSheet';
import { ProductImage } from '@/shared/ui/ProductImage';
import { favorites, searchProducts, topBadge } from './catalog';
import type { MenuIndex } from './menuIndex';
import { McLorenzBadge } from './McLorenzBadge';
import { ProductRow } from './ProductRow';

interface Props {
  idx: MenuIndex;
  qtyInCart: Map<string, number>;
  onOpen: (p: MenuProduct) => void;
  onQuickAdd: (p: MenuProduct) => void;
  onCategory: (categoryId: string) => void;
  onCraving: () => void;
  onAllMenu: () => void;
}

/** Inicio: bienvenida, buscador, favoritos de la casa y categorías visuales. */
export function HomeView({ idx, qtyInCart, onOpen, onQuickAdd, onCategory, onCraving, onAllMenu }: Props) {
  const { business, categories } = idx.menu;
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchProducts(idx, query), [idx, query]);
  const favs = useMemo(() => favorites(idx), [idx]);
  const featured = favs.find((product) => product.image_url);
  const searching = query.trim().length > 0;
  const suggestions = favs.filter(p => p.image_url).slice(0, 3);
  const [activeSuggestion, setActiveSuggestion] = useState(0);
  const suggestion = suggestions[activeSuggestion % Math.max(suggestions.length, 1)];

  const search = (
    <div className="px-4 pt-4 sm:px-6">
      <div className="mb-4 flex items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2.5">
          {business.logo_url && (
            <img src={asset(business.logo_url)!} alt="" width={36} height={36} className="size-9 shrink-0 rounded-full bg-black object-contain" />
          )}
          <span className="truncate text-base font-semibold">{business.name}</span>
        </div>
        <a
          href={waLink(business.whatsapp, `Hola ${business.name}, tengo una consulta.`)}
          className="inline-flex min-h-10 shrink-0 items-center gap-2 rounded-full border border-line px-3.5 text-sm font-semibold hover:bg-shelf"
          aria-label={`Escríbenos por WhatsApp al ${displayPhone(business.whatsapp)}`}
        >
          <WhatsAppGlyph size={17} />
          <span>WhatsApp</span>
        </a>
      </div>
      <label className="air-search">
        <span className="min-w-0 flex-1">
          <span className="air-search-label">{EXPERIENCE.welcome}</span>
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={EXPERIENCE.searchPlaceholder}
            aria-label="Buscar en el menú"
            enterKeyHint="search"
            className="!h-auto"
          />
        </span>
        {searching ? (
          <button type="button" onClick={() => setQuery('')} aria-label="Borrar búsqueda" className="grid size-9 shrink-0 place-items-center rounded-full bg-shelf-2">
            <X size={16} />
          </button>
        ) : null}
        <span className="air-orb" aria-hidden>
          <Search size={18} strokeWidth={3} />
        </span>
      </label>
    </div>
  );

  return (
    <>
      {search}
      {!searching && (
        <>
          <BurgerBuild
            title={
              business.logo_url ? (
                <img src={asset(business.logo_url)!} alt={business.name} width={64} height={64} className="rounded-full bg-black object-contain" />
              ) : (
                business.name
              )
            }
            edition="MC Lorenz · Smart Menu"
            description={business.description}
            onExplore={onAllMenu}
          />
          <header className="space-y-6 px-4 pt-2 sm:px-6">
            {featured && (
              <button type="button" onClick={() => onOpen(featured)} className="air-card block w-full text-left">
                <span className="air-card-photo relative block aspect-[4/3] sm:aspect-[16/9]">
                  <ProductImage key={featured.id} src={featured.image_url} alt="" eager className="absolute inset-0 size-full" />
                  <span className="air-pill-badge absolute top-3 left-3">Destacado de la casa</span>
                </span>
                <span className="mt-3 flex items-baseline justify-between gap-3">
                  <span className="text-[17px] leading-snug font-semibold">{featured.name}</span>
                  <span className="shrink-0 font-semibold tabular-nums">{formatUsd(featured.price_usd)}</span>
                </span>
                {featured.description && <span className="mt-0.5 line-clamp-1 text-[15px] text-ink-2">{featured.description}</span>}
              </button>
            )}

            <section className="air-panel" aria-label="Asistente de menú">
              <div className="flex items-start gap-3">
                <McLorenzBadge />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-semibold text-ink-2">MC Lorenz · Asistente de menú</p>
                  <p className="mt-1 text-[22px] leading-tight font-semibold tracking-[-0.02em]">¿No sabes qué pedir?</p>
                  <p className="mt-1 text-[15px] text-ink-2">Cuéntame qué te provoca y te ayudo a elegir.</p>
                </div>
              </div>
              <div className="mt-4 grid gap-2 min-[400px]:grid-cols-2">
                <button type="button" onClick={onCraving} className="air-btn-primary">
                  Encontrar mi antojo
                </button>
                <button type="button" onClick={onAllMenu} className="air-btn-secondary">
                  Ver menú
                </button>
              </div>
              {suggestion && (
                <div className="mt-4 flex items-center gap-3 border-t border-line-soft pt-4">
                  <button type="button" onClick={() => onOpen(suggestion)} className="flex min-w-0 flex-1 items-center gap-3 text-left">
                    <ProductImage src={suggestion.image_url} alt="" className="size-14 shrink-0 rounded-lg" />
                    <span className="min-w-0">
                      <span className="block text-xs text-ink-2">Favorito de la casa</span>
                      <span className="block truncate font-semibold">{suggestion.name}</span>
                      <span className="block text-sm tabular-nums">{formatUsd(suggestion.price_usd)}</span>
                    </span>
                  </button>
                  {suggestions.length > 1 && (
                    <button
                      type="button"
                      className="grid size-9 shrink-0 place-items-center rounded-full border border-line hover:shadow-md"
                      aria-label="Siguiente recomendación"
                      onClick={() => setActiveSuggestion((n) => (n + 1) % suggestions.length)}
                    >
                      <ChevronRight size={16} />
                    </button>
                  )}
                </div>
              )}
            </section>

            <div className="flex flex-wrap items-center gap-2">
              {business.order_types.map((t) => (
                <span key={t} className="ticket px-3.5 py-1.5 text-sm font-medium">
                  <span aria-hidden>{ORDER_TYPE_EMOJI[t]}</span> {ORDER_TYPE_LABEL[t]}
                </span>
              ))}
            </div>
          </header>
        </>
      )}

      {searching ? (
        <section className="px-4 pt-4 sm:px-6" aria-live="polite" aria-label="Resultados">
          {results.length > 0 ? (
            <>
              <p className="text-sm text-ink-3">
                {results.length} {results.length === 1 ? 'resultado' : 'resultados'}
              </p>
              <div className="divide-y divide-line">
                {results.map((p) => (
                  <ProductRow
                    key={p.id}
                    product={p}
                    rate={business.exchange_rate}
                    showBs={business.show_bs}
                    inCart={qtyInCart.get(p.id) ?? 0}
                    onOpen={onOpen}
                    onQuickAdd={onQuickAdd}
                  />
                ))}
              </div>
            </>
          ) : (
            <div className="py-10 text-center">
              <p className="text-4xl" aria-hidden>
                🔎
              </p>
              <p className="mt-2 text-xl font-semibold">No encontramos “{query.trim()}”</p>
              <p className="mt-1 text-ink-2">Prueba con otra palabra o mira el menú completo.</p>
              <button type="button" onClick={onAllMenu} className="air-btn-secondary mt-4">
                Ver el menú completo
              </button>
            </div>
          )}
        </section>
      ) : (
        <>
          {favs.length > 0 && (
            <section className="pt-10" aria-labelledby="favs-title">
              <div className="flex items-end justify-between gap-3 px-4 sm:px-6">
                <h2 id="favs-title" className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">
                  {EXPERIENCE.favoritesTitle}
                </h2>
                <button type="button" onClick={onAllMenu} className="shrink-0 text-sm font-semibold underline underline-offset-2">
                  Ver todo
                </button>
              </div>
              <ul className="no-scrollbar mt-4 flex snap-x scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 sm:grid sm:grid-cols-4 sm:overflow-visible sm:px-6">
                {favs.map((p, i) => {
                  const badge = topBadge(p);
                  const inCart = qtyInCart.get(p.id) ?? 0;
                  return (
                    <li key={p.id} className="air-card w-[62%] max-w-60 min-w-44 shrink-0 snap-start sm:w-auto sm:max-w-none sm:min-w-0">
                      <div className="relative">
                        <button type="button" tabIndex={-1} aria-hidden onClick={() => onOpen(p)} className="air-card-photo block aspect-square w-full">
                          <ProductImage src={p.image_url} alt="" eager={i < 2} className="size-full" />
                        </button>
                        {badge && (
                          <span className="air-pill-badge pointer-events-none absolute top-3 left-3">{BADGES[badge].label}</span>
                        )}
                        <button
                          type="button"
                          onClick={() => onQuickAdd(p)}
                          aria-label={`Agregar ${p.name}`}
                          className={`air-icon-btn absolute top-3 right-3 active:scale-90 ${inCart ? '!bg-brand !text-brand-ink' : ''}`}
                        >
                          {inCart ? <span className="text-xs font-bold tabular-nums">{inCart}</span> : <Plus size={16} strokeWidth={2.75} aria-hidden />}
                        </button>
                      </div>
                      <button type="button" onClick={() => onOpen(p)} className="mt-2.5 block w-full text-left" aria-label={`Ver ${p.name}, ${formatUsd(p.price_usd)}`}>
                        <span className="line-clamp-1 text-[15px] font-semibold">{p.name}</span>
                        {p.description && <span className="line-clamp-1 text-[15px] text-ink-2">{p.description}</span>}
                        <span className="mt-0.5 block text-[15px] tabular-nums">
                          <span className="font-semibold">{formatUsd(p.price_usd)}</span>
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <section className="px-4 pt-10 sm:px-6" aria-labelledby="cats-title">
            <h2 id="cats-title" className="text-[22px] leading-tight font-semibold tracking-[-0.02em]">
              {EXPERIENCE.categoriesTitle}
            </h2>
            <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-6 sm:grid-cols-3 lg:grid-cols-4">
              {categories.map((c) => {
                const products = idx.byCategory.get(c.id) ?? [];
                if (products.length === 0) return null;
                const cover = c.image_url ?? products.find((p) => p.image_url)?.image_url ?? null;
                return (
                  <li key={c.id}>
                    <button type="button" onClick={() => onCategory(c.id)} className="air-card block w-full text-left">
                      <span className="air-card-photo block aspect-square">
                        <ProductImage src={cover} alt="" className="size-full" />
                      </span>
                      <span className="mt-2.5 block text-[15px] leading-tight font-semibold">
                        {c.emoji && (
                          <span className="mr-1" aria-hidden>
                            {c.emoji}
                          </span>
                        )}
                        {c.name}
                      </span>
                      <span className="block text-sm text-ink-2">
                        {products.length} {products.length === 1 ? 'opción' : 'opciones'}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>
        </>
      )}
    </>
  );
}

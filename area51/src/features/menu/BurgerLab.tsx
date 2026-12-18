import { useEffect, useMemo, useRef, useState, type PointerEvent } from 'react';
import { Check, Plus } from 'lucide-react';
import type { MenuOption, MenuProduct } from '@/shared/types/menu';
import type { AddInput } from '@/features/cart/cartStore';
import { asset } from '@/shared/lib/asset';
import { toCents } from '@/shared/lib/money';
import { CountUp } from '@/shared/ui/CountUp';
import { groupsFor, type MenuIndex } from './menuIndex';

/**
 * «Arma tu hamburguesa» (inspirado en el "Build a bowl" del reel de NOREN):
 * el cliente toca los ingredientes, cada capa cae y se acomoda en la pila,
 * el plato sigue al dedo y el precio cuenta hasta el nuevo total.
 * Siempre termina en un producto REAL del menú (nombre y precio del restaurante),
 * así que el pedido que llega a WhatsApp es el mismo de siempre.
 */

// Productos del menú que corresponden a cada combinación de extras.
const RECIPES = {
  base: 'hamburguesa clasica',
  queso: 'hamburguesa con queso',
  quesoTocineta: 'hamburguesa con queso y tocineta',
} as const;

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

// Capas recortadas (public/burger/*.webp). Medidas en píxeles de la foto original:
// x0/x1 = posición horizontal, h = alto del recorte, step = cuánto sube la pila con esta capa.
const STACK_X0 = 115;
const STACK_W = 845;
const STACK_H = 1016;

type LayerKey = 'pan-base' | 'carne' | 'queso' | 'tocineta' | 'tomate' | 'lechuga' | 'pan-tapa';
const LAYERS: { key: LayerKey; x0: number; x1: number; h: number; step: number }[] = [
  { key: 'pan-base', x0: 164, x1: 910, h: 286, step: 170 },
  { key: 'carne', x0: 170, x1: 902, h: 306, step: 122 },
  { key: 'queso', x0: 179, x1: 898, h: 241, step: 118 },
  { key: 'tocineta', x0: 155, x1: 925, h: 263, step: 88 },
  { key: 'tomate', x0: 160, x1: 919, h: 184, step: 70 },
  { key: 'lechuga', x0: 115, x1: 959, h: 253, step: 110 },
  { key: 'pan-tapa', x0: 160, x1: 915, h: 338, step: 0 },
];
const FULL_HEIGHT = LAYERS.reduce((s, l) => s + l.step, 0) + (LAYERS.at(-1)?.h ?? 0);

interface Props {
  idx: MenuIndex;
  onAdd: (input: AddInput, product: MenuProduct) => void;
}

export function BurgerLab({ idx, onAdd }: Props) {
  const recipes = useMemo(() => {
    const byName = new Map(idx.menu.products.map((p) => [norm(p.name), p]));
    const pick = (n: string) => {
      const p = byName.get(n);
      return p && p.available ? p : null;
    };
    return { base: pick(RECIPES.base), queso: pick(RECIPES.queso), quesoTocineta: pick(RECIPES.quesoTocineta) };
  }, [idx]);

  const [queso, setQueso] = useState(false);
  const [tocineta, setTocineta] = useState(false);
  const [proteinId, setProteinId] = useState<string | null>(null);
  const plate = useRef<HTMLDivElement>(null);
  // Primera vez: las capas caen una tras otra. Después, solo cae la que se agrega.
  const section = useRef<HTMLElement>(null);
  const firstPaint = useRef(true);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = section.current;
    if (!el || inView) return;
    const obs = new IntersectionObserver(([e]) => e?.isIntersecting && setInView(true), { threshold: 0.35 });
    obs.observe(el);
    return () => obs.disconnect();
  }, [inView]);
  useEffect(() => {
    if (!inView) return;
    const t = window.setTimeout(() => (firstPaint.current = false), 1200);
    return () => window.clearTimeout(t);
  }, [inView]);

  const product = tocineta ? recipes.quesoTocineta : queso ? recipes.queso : recipes.base;
  const proteinGroup = product ? groupsFor(idx, product).find((g) => g.selection === 'single' && g.min_select > 0) : undefined;
  const protein: MenuOption | undefined = proteinGroup?.options.find((o) => o.id === proteinId) ?? proteinGroup?.options[0];

  // Sin los tres productos en el menú, la sección no aparece.
  if (!recipes.base || !product) return null;

  const total = product.price_usd + (protein?.price_delta_usd ?? 0);
  const canQueso = !!recipes.queso;
  const canTocineta = !!recipes.quesoTocineta;

  const toggleQueso = () => {
    const next = !queso;
    setQueso(next);
    if (!next) setTocineta(false);
  };
  const toggleTocineta = () => {
    const next = !tocineta;
    setTocineta(next);
    if (next) setQueso(true);
  };

  // Pila visible y altura de cada capa (las que faltan se saltan y la pila baja).
  const visible = LAYERS.filter((l) => (l.key === 'queso' ? queso : l.key === 'tocineta' ? tocineta : true));
  let acc = 0;
  const placed = new Map<LayerKey, number>();
  for (const l of visible) {
    placed.set(l.key, acc);
    acc += l.step;
  }
  const lift = FULL_HEIGHT - (acc + (LAYERS.at(-1)?.h ?? 0));

  // El plato se inclina siguiendo el dedo o el ratón.
  const onMove = (e: PointerEvent<HTMLDivElement>) => {
    const el = plate.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
    el.style.setProperty('--rx', `${(-y * 12).toFixed(2)}deg`);
  };
  const onLeave = () => {
    plate.current?.style.setProperty('--ry', '0deg');
    plate.current?.style.setProperty('--rx', '0deg');
  };

  const add = () => {
    onAdd(
      {
        productId: product.id,
        name: product.name,
        baseCents: toCents(product.price_usd),
        options: protein && proteinGroup ? [{ id: protein.id, name: protein.name, groupName: proteinGroup.name, deltaCents: toCents(protein.price_delta_usd) }] : [],
        quantity: 1,
        note: '',
      },
      product,
    );
  };

  const chip = (on: boolean, label: string, onClick: () => void, extra?: string) => (
    <button type="button" onClick={onClick} aria-pressed={on} className="lab-chip">
      <span className="lab-chip-mark" aria-hidden>
        {on ? <Check size={14} strokeWidth={3} /> : <Plus size={14} strokeWidth={3} />}
      </span>
      {label}
      {extra && <span className="lab-chip-extra">{extra}</span>}
    </button>
  );

  return (
    <section ref={section} data-in={inView ? '' : undefined} className="lab mx-4 mt-7 sm:mx-6" aria-labelledby="lab-title">
      <div className="lab-head">
        <p className="lab-kicker">Arma tu hamburguesa</p>
        <h2 id="lab-title" className="lab-title">
          Tu burger, <span>tus reglas.</span>
        </h2>
      </div>

      <div ref={plate} className="lab-plate" onPointerMove={onMove} onPointerLeave={onLeave}>
        <div className="lab-ring" aria-hidden />
        <div className="lab-shadow" aria-hidden />
        <div
          className="lab-stack"
          style={{ aspectRatio: `${STACK_W} / ${STACK_H}` }}
          role="img"
          aria-label={`${product.name}${protein ? ` de ${protein.name.toLowerCase()}` : ''}`}
        >
          <div className="lab-lift" style={{ transform: `translateY(${((lift / STACK_H) * 100).toFixed(2)}%)` }}>
            {visible.map((l, i) => (
              <div
                key={l.key}
                className="lab-layer"
                style={{
                  left: `${((l.x0 - STACK_X0) / STACK_W) * 100}%`,
                  width: `${((l.x1 - l.x0) / STACK_W) * 100}%`,
                  bottom: `${(((placed.get(l.key) ?? 0) / STACK_H) * 100).toFixed(2)}%`,
                  height: `${(l.h / STACK_H) * 100}%`,
                  zIndex: i + 1,
                  animationDelay: firstPaint.current ? `${i * 90}ms` : '0ms',
                }}
              >
                <img src={asset(`/burger/${l.key}.webp`)!} alt="" draggable={false} decoding="async" />
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="lab-price" aria-hidden>
        <span>Tu burger</span>
        <CountUp usd={total} />
      </div>

      {proteinGroup && proteinGroup.options.length > 1 && (
        <fieldset className="mt-4">
          <legend className="lab-label">{proteinGroup.name}</legend>
          <div className="lab-seg" role="radiogroup">
            {proteinGroup.options.map((o) => {
              const on = o.id === protein?.id;
              return (
                <button key={o.id} type="button" role="radio" aria-checked={on} onClick={() => setProteinId(o.id)} className="lab-seg-btn">
                  {o.name}
                  {o.price_delta_usd > 0 && <small>+${o.price_delta_usd.toFixed(2)}</small>}
                </button>
              );
            })}
          </div>
        </fieldset>
      )}

      {(canQueso || canTocineta) && (
        <div className="mt-4">
          <p className="lab-label">Extras</p>
          <div className="flex flex-wrap gap-2">
            {canQueso && chip(queso, 'Queso', toggleQueso)}
            {canTocineta && chip(tocineta, 'Tocineta', toggleTocineta, 'con queso')}
          </div>
        </div>
      )}

      <button type="button" onClick={add} className="lab-cta">
        <span className="min-w-0 truncate text-left">
          <small>Agregar al pedido</small>
          {product.name}
        </span>
        <CountUp usd={total} className="shrink-0" />
      </button>
    </section>
  );
}

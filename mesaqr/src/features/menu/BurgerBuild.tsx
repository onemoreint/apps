import { useEffect, useRef, type ReactNode } from 'react';
import { ArrowDown, ArrowRight } from 'lucide-react';
import { asset } from '@/shared/lib/asset';

/**
 * Portada de Inicio: al bajar, cada capa de la hamburguesa cae y se apila.
 * Un solo bucle requestAnimationFrame escribe los estilos directo en el DOM
 * (sin estado de React mientras se desplaza). Con «reducir movimiento» se
 * muestra la hamburguesa ya armada y sin escena fija.
 */

const clamp = (v: number, min = 0, max = 1) => Math.min(max, Math.max(min, v));
const range = (v: number, a: number, b: number) => clamp((v - a) / (b - a));
const easeOutCubic = (t: number) => 1 - (1 - t) ** 3;
/** Caída con un pequeño rebote al aterrizar. */
const easeOutBack = (t: number) => {
  const c = 1.35;
  return 1 + (c + 1) * (t - 1) ** 3 + c * (t - 1) ** 2;
};

// Capas recortadas de una foto (public/burger/*.webp). Medidas en píxeles de la foto
// original: x0/x1 = posición horizontal, h = alto del recorte, bottom = altura a la
// que queda cada capa en la hamburguesa armada (contada desde la base).
const STACK_X0 = 115;
const STACK_W = 845;
const STACK_H = 1016;

interface Layer {
  key: string;
  label: string;
  x0: number;
  x1: number;
  h: number;
  bottom: number;
  tilt: number;
}

const LAYERS: Layer[] = [
  { key: 'pan-base', label: 'Pan', x0: 164, x1: 910, h: 286, bottom: 0, tilt: -6 },
  { key: 'carne', label: 'Carne', x0: 170, x1: 902, h: 306, bottom: 170, tilt: 7 },
  { key: 'queso', label: 'Queso', x0: 179, x1: 898, h: 241, bottom: 292, tilt: -9 },
  { key: 'tocineta', label: 'Tocineta', x0: 155, x1: 925, h: 263, bottom: 410, tilt: 10 },
  { key: 'tomate', label: 'Tomate', x0: 160, x1: 919, h: 184, bottom: 498, tilt: -5 },
  { key: 'lechuga', label: 'Lechuga', x0: 115, x1: 959, h: 253, bottom: 568, tilt: 8 },
  { key: 'pan-tapa', label: 'Pan', x0: 160, x1: 915, h: 338, bottom: 678, tilt: -12 },
];

// Cada capa cae en su propia ventana del recorrido (0–1 de la escena fija).
// El pan de abajo ya está en el plato al llegar, para que la primera pantalla no salga vacía.
const FALL_START = 0.04;
const FALL_STEP = 0.11;
const FALL_LEN = 0.12;
const windowOf = (i: number) =>
  i === 0 ? ([-1, -0.5] as const) : ([FALL_START + (i - 1) * FALL_STEP, FALL_START + (i - 1) * FALL_STEP + FALL_LEN] as const);
const LAST_LAND = windowOf(LAYERS.length - 1)[1];

interface Props {
  title: ReactNode;
  edition: string;
  description?: string | null;
  onExplore: () => void;
}

export function BurgerBuild({ title, edition, description, onExplore }: Props) {
  const section = useRef<HTMLElement>(null);
  const stack = useRef<HTMLDivElement>(null);
  const shadow = useRef<HTMLDivElement>(null);
  const hint = useRef<HTMLParagraphElement>(null);
  const step = useRef<HTMLParagraphElement>(null);
  const stepNum = useRef<HTMLSpanElement>(null);
  const stepName = useRef<HTMLSpanElement>(null);
  const finale = useRef<HTMLDivElement>(null);
  const layers = useRef<(HTMLDivElement | null)[]>([]);

  useEffect(() => {
    const el = section.current;
    if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    el.dataset.live = '1';

    let raf = 0;
    let last = -1;
    let shownStep = -2;

    const render = (p: number, vh: number) => {
      const fall = vh * 1.05;
      let landed = 0;
      let squash = 0;

      LAYERS.forEach((_, i) => {
        const node = layers.current[i];
        if (!node) return;
        const [a, b] = windowOf(i);
        const t = range(p, a, b);
        if (t >= 1) landed = i + 1;
        // Aplastamiento breve de la pila justo después de cada aterrizaje.
        const impact = range(p, b, b + 0.035);
        if (impact > 0 && impact < 1) squash = Math.max(squash, Math.sin(Math.PI * impact));
        const e = easeOutBack(t);
        const y = (1 - e) * -fall;
        const rot = (1 - easeOutCubic(t)) * (LAYERS[i]?.tilt ?? 0);
        node.style.opacity = t > 0 ? '1' : '0';
        node.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0) rotate(${rot.toFixed(2)}deg)`;
      });

      if (stack.current) {
        const s = 1 - squash * 0.045;
        stack.current.style.transform = `scale(${(2 - s).toFixed(4)}, ${s.toFixed(4)})`;
      }
      if (shadow.current) {
        shadow.current.style.opacity = (0.25 + 0.55 * (landed / LAYERS.length)).toFixed(3);
        shadow.current.style.transform = `translateX(-50%) scaleX(${(0.7 + 0.3 * (landed / LAYERS.length)).toFixed(3)})`;
      }
      if (hint.current) hint.current.style.opacity = String(1 - range(p, 0.01, 0.07));

      // Rótulo del ingrediente que está cayendo (o el último que cayó).
      let current = -1;
      LAYERS.forEach((_, i) => {
        if (p >= windowOf(i)[0]) current = i;
      });
      if (p >= LAST_LAND + 0.02) current = -1;
      if (current !== shownStep && step.current && stepNum.current && stepName.current) {
        shownStep = current;
        if (current >= 0) {
          stepNum.current.textContent = String(current + 1).padStart(2, '0');
          stepName.current.textContent = LAYERS[current]?.label ?? '';
          step.current.style.opacity = '1';
          step.current.animate?.([{ transform: 'translateY(10px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'ease-out' });
        } else {
          step.current.style.opacity = '0';
        }
      }

      if (finale.current) {
        const t = easeOutCubic(range(p, LAST_LAND + 0.02, LAST_LAND + 0.12));
        finale.current.style.opacity = t.toFixed(3);
        finale.current.style.transform = `translate3d(0, ${((1 - t) * 18).toFixed(1)}px, 0)`;
        finale.current.style.pointerEvents = t > 0.6 ? 'auto' : 'none';
      }
    };

    const loop = () => {
      raf = requestAnimationFrame(loop);
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      if (rect.bottom < 0 || rect.top > vh) return;
      const p = clamp(-rect.top / Math.max(1, rect.height - vh));
      if (Math.abs(p - last) < 0.00005) return;
      last = p;
      render(p, vh);
    };
    raf = requestAnimationFrame(loop);
    const onResize = () => (last = -1);
    window.addEventListener('resize', onResize);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', onResize);
      delete el.dataset.live;
    };
  }, []);

  return (
    <section ref={section} className="bb-stage" aria-label="Arma tu hamburguesa">
      <div className="bb-pin">
        <div className="bb-glow" aria-hidden />
        <header className="bb-top">
          <h1 className="bb-brand">{title}</h1>
          <span className="mesaqr-edition">{edition}</span>
        </header>

        <p ref={hint} className="bb-hint">
          Desliza y ármala <ArrowDown size={16} aria-hidden />
        </p>
        <p ref={step} className="bb-step" aria-hidden>
          <span ref={stepNum} className="bb-step-num">01</span>
          <span ref={stepName} className="bb-step-name">Pan</span>
        </p>

        <div className="bb-plate">
          <div ref={shadow} className="bb-shadow" aria-hidden />
          <div ref={stack} className="bb-stack" style={{ aspectRatio: `${STACK_W} / ${STACK_H}` }} role="img" aria-label="Hamburguesa con pan, carne, queso, tocineta, tomate y lechuga">
            {LAYERS.map((layer, i) => (
              <div
                key={layer.key}
                ref={(node) => {
                  layers.current[i] = node;
                }}
                className="bb-layer"
                style={{
                  left: `${((layer.x0 - STACK_X0) / STACK_W) * 100}%`,
                  width: `${((layer.x1 - layer.x0) / STACK_W) * 100}%`,
                  bottom: `${(layer.bottom / STACK_H) * 100}%`,
                  height: `${(layer.h / STACK_H) * 100}%`,
                  zIndex: i + 1,
                }}
              >
                <img src={asset(`/burger/${layer.key}.webp`)!} alt="" draggable={false} decoding="async" />
              </div>
            ))}
          </div>
        </div>

        <div ref={finale} className="bb-finale">
          <p className="mesaqr-headline bb-headline">
            Tu antojo.
            <br />
            Otro nivel.
          </p>
          {description && <p className="bb-desc">{description}</p>}
          <button type="button" onClick={onExplore} className="bb-cta">
            Explorar menú <ArrowRight size={18} aria-hidden />
          </button>
        </div>
      </div>
    </section>
  );
}

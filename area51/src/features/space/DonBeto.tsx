import { useCallback, useEffect, useRef, useState } from 'react';
import type { MenuProduct } from '@/shared/types/menu';
import { useCart } from '@/features/cart/cartStore';
import { asset } from '@/shared/lib/asset';
import { formatUsd } from '@/shared/lib/money';
import type { MenuIndex } from '@/features/menu/menuIndex';

/**
 * Don Beto, el mesero (traído de Delicias Eliana), en versión «IA»:
 * piensa antes de hablar (aura y escaneo), responde palabra por palabra como un
 * asistente, recomienda platos según el pedido y la hora, y su globo entra con
 * física de resortes (D3 Motion: pop 520/16, seguimiento 900/50).
 * Todo es local: no consulta ningún servicio externo.
 */

type Act = { label: string; fn: () => void; main?: boolean };
type Pick = { product: MenuProduct; reason: string };
type Bubble = { text: string; acts: Act[]; pick?: Pick };

const KEY_GONE = 'area51-beto';
const KEY_VOICE = 'area51-beto-voz';
const get = (k: string) => {
  try {
    return localStorage.getItem(k);
  } catch {
    return null;
  }
};
const put = (k: string, v: string) => {
  try {
    localStorage.setItem(k, v);
  } catch {
    /* sin almacenamiento */
  }
};
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const sheetOpen = () => !!document.querySelector('dialog[open]');
const norm = (x: string) => x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Resorte con velocidad inicial cero (D3 Motion). Devuelve 0→1 con un rebote. */
function useSpring(trigger: unknown, stiffness = 520, damping = 16) {
  const [v, setV] = useState(1);
  useEffect(() => {
    if (trigger == null) return;
    if (calm()) {
      setV(1);
      return;
    }
    let x = 0;
    let vel = 0;
    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = Math.min(0.032, (now - last) / 1000);
      last = now;
      // integración semiimplícita, 4 subpasos para estabilidad
      for (let i = 0; i < 4; i++) {
        const h = dt / 4;
        vel += (stiffness * (1 - x) - damping * vel) * h;
        x += vel * h;
      }
      setV(x);
      if (Math.abs(1 - x) > 0.001 || Math.abs(vel) > 0.01) raf = requestAnimationFrame(step);
      else setV(1);
    };
    setV(0);
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [trigger, stiffness, damping]);
  return v;
}

interface Props {
  idx: MenuIndex;
  onHelp: () => void;
  onCart: () => void;
  onAdd: (p: MenuProduct) => void;
}

export function DonBeto({ idx, onHelp, onCart, onAdd }: Props) {
  const [gone, setGone] = useState(() => get(KEY_GONE) === 'no');
  const [voice, setVoice] = useState(() => get(KEY_VOICE) === 'si' && 'speechSynthesis' in window);
  const [bubble, setBubble] = useState<Bubble | null>(null);
  const [shown, setShown] = useState(0); // palabras visibles
  const [thinking, setThinking] = useState(false);
  const [talking, setTalking] = useState(false);
  const [tada, setTada] = useState(false);
  const [walk, setWalk] = useState(!calm());
  const [tilt, setTilt] = useState({ x: 0, y: 0 });
  const hideT = useRef<number>(0);
  const typeT = useRef<number>(0);
  const thinkT = useRef<number>(0);
  const seed = useRef(0);
  const box = useRef<HTMLDivElement>(null);

  const lines = useCart((s) => s.lines);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const prev = useRef(count);
  const pop = useSpring(bubble);

  const hide = useCallback(() => {
    window.clearTimeout(hideT.current);
    window.clearTimeout(thinkT.current);
    window.clearInterval(typeT.current);
    setBubble(null);
    setThinking(false);
    setTalking(false);
  }, []);

  const speak = useCallback(
    (t: string) => {
      if (!voice) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(t.replace(/\p{Extended_Pictographic}/gu, ''));
        u.lang = 'es-VE';
        u.rate = 1.03;
        u.pitch = 0.92;
        const v = speechSynthesis.getVoices().filter((x) => /^es/i.test(x.lang));
        const pick = v.find((x) => /VE|CO|MX|419|US/.test(x.lang)) ?? v[0];
        if (pick) u.voice = pick;
        speechSynthesis.speak(u);
      } catch {
        /* sin voz */
      }
    },
    [voice],
  );

  /** Piensa (aura + puntos) y luego escribe palabra por palabra, como un asistente de IA. */
  const say = useCallback(
    (text: string, acts: Act[] = [], opts: { think?: number; pick?: Pick } = {}) => {
      if (gone || sheetOpen()) return;
      window.clearTimeout(hideT.current);
      window.clearTimeout(thinkT.current);
      window.clearInterval(typeT.current);
      const words = text.split(' ');
      const stream = () => {
        setThinking(false);
        setBubble({ text, acts, pick: opts.pick });
        speak(text);
        setTada(true);
        window.setTimeout(() => setTada(false), 1900);
        if (calm()) {
          setShown(words.length);
        } else {
          let i = 0;
          setShown(0);
          setTalking(true);
          typeT.current = window.setInterval(() => {
            i += 1;
            setShown(i);
            if (i >= words.length) {
              window.clearInterval(typeT.current);
              setTalking(false);
            }
          }, 55);
        }
        hideT.current = window.setTimeout(hide, (acts.length || opts.pick ? 12000 : 5000) + text.length * 25);
      };
      const ms = calm() ? 0 : (opts.think ?? 650);
      if (ms) {
        setBubble(null);
        setThinking(true);
        thinkT.current = window.setTimeout(stream, ms);
      } else stream();
    },
    [gone, hide, speak],
  );

  /** Recomendación local: complementa lo que hay en el pedido y cambia según la hora. */
  const recommend = useCallback((): Pick | null => {
    const products = idx.menu.products.filter((p) => p.available && p.image_url && !p.image_url.endsWith('.svg'));
    if (!products.length) return null;
    const inCart = new Set(useCart.getState().lines.map((l) => l.productId));
    const cartCats = new Set([...inCart].map((id) => idx.productById.get(id)?.category_id));
    const catName = (p: MenuProduct) => idx.menu.categories.find((c) => c.id === p.category_id)?.name ?? '';
    const h = new Date().getHours();
    let pool = products.filter((p) => !inCart.has(p.id) && !cartCats.has(p.category_id));
    if (!pool.length) pool = products.filter((p) => !inCart.has(p.id));
    if (!pool.length) pool = products;
    // a la noche, más contundente; temprano, algo más ligero
    pool = [...pool].sort((a, b) => {
      const score = (p: MenuProduct) =>
        (p.featured ? 2 : 0) + (p.cravings.includes('contundente') ? (h >= 18 ? 2 : -1) : h < 18 ? 1 : 0) + (p.badges.length ? 1 : 0);
      return score(b) - score(a);
    });
    const p = pool[seed.current++ % Math.min(pool.length, 4)]!;
    const n = norm(catName(p));
    const reason = inCart.size
      ? `Va perfecto con lo que llevas: ${catName(p).toLowerCase()} para completar.`
      : h >= 18
        ? 'Para esta hora, algo contundente de otro planeta.'
        : n.includes('perro')
          ? 'Rápido, rico y económico.'
          : 'Uno de los favoritos de la casa.';
    return { product: p, reason };
  }, [idx]);

  const suggest = useCallback(() => {
    const pick = recommend();
    if (!pick) return onHelp();
    say(`Analicé el menú y tu pedido. Te recomiendo ${pick.product.name}.`, [], { think: 1300, pick });
  }, [onHelp, recommend, say]);

  // Entrada y saludo
  useEffect(() => {
    const t1 = window.setTimeout(() => setWalk(false), 1050);
    const t2 = window.setTimeout(() => {
      const h = new Date().getHours();
      const g = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
      if (useCart.getState().lines.length) {
        say(`${g} Aquí sigue tu pedido, cuando quieras lo revisamos.`, [{ label: 'Ver mi pedido', fn: onCart, main: true }]);
      } else {
        say(`${g} Soy Don Beto, tu mesero inteligente en Área 51. ¿Te recomiendo algo?`, [
          { label: '✦ Recomiéndame', fn: suggest, main: true },
          { label: 'Miro primero', fn: () => {} },
        ]);
      }
    }, 1200);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
    // Solo al entrar
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Al agregar algo: sugerir de tomar si aún no hay bebida
  useEffect(() => {
    if (count > prev.current) {
      const t = window.setTimeout(() => {
        if (sheetOpen()) return;
        const drinks = idx.menu.categories.find((c) => /bebida/i.test(c.name));
        const drinkIds = new Set((drinks ? (idx.byCategory.get(drinks.id) ?? []) : []).map((p) => p.id));
        const hasDrink = useCart.getState().lines.some((l) => drinkIds.has(l.productId));
        const drink = [...drinkIds].map((id) => idx.productById.get(id)).find((p) => p?.available && p.upsell);
        if (!hasDrink && drink) {
          say('¡Buena elección! Detecto que falta algo de tomar.', [
            { label: `${drink.name} · ${formatUsd(drink.price_usd)}`, fn: () => onAdd(drink), main: true },
            { label: 'No, gracias', fn: () => {} },
          ]);
        } else {
          say('¡Anotado! ¿Completo tu pedido con una recomendación?', [
            { label: '✦ Recomiéndame', fn: suggest, main: true },
            { label: 'Ver mi pedido', fn: onCart },
          ]);
        }
      }, 700);
      prev.current = count;
      return () => window.clearTimeout(t);
    }
    prev.current = count;
  }, [count, idx, onAdd, onCart, say, suggest]);

  // Esconderse si se abre una hoja
  useEffect(() => {
    const obs = new MutationObserver(() => sheetOpen() && hide());
    obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    return () => obs.disconnect();
  }, [hide]);

  // Inclinación magnética hacia el dedo o el cursor (resorte de seguimiento)
  const onMove = (e: React.PointerEvent) => {
    if (calm() || !box.current) return;
    const r = box.current.getBoundingClientRect();
    setTilt({ x: ((e.clientX - r.left) / r.width - 0.5) * 2, y: ((e.clientY - r.top) / r.height - 0.5) * 2 });
  };

  const click = () => {
    if (gone) {
      setGone(false);
      put(KEY_GONE, 'si');
      window.setTimeout(() => say('Aquí estoy. ¿En qué te ayudo?', [{ label: '✦ Recomiéndame', fn: suggest, main: true }]), 50);
      return;
    }
    const acts: Act[] = [
      { label: '✦ Recomiéndame', fn: suggest, main: true },
      { label: 'Ayúdame a elegir', fn: onHelp },
    ];
    if (useCart.getState().lines.length) acts.push({ label: 'Ver mi pedido', fn: onCart });
    if ('speechSynthesis' in window) {
      acts.push(
        voice
          ? {
              label: 'Hablar sin voz',
              fn: () => {
                setVoice(false);
                put(KEY_VOICE, 'no');
                try {
                  speechSynthesis.cancel();
                } catch {
                  /* */
                }
              },
            }
          : {
              label: 'Háblame con voz',
              fn: () => {
                setVoice(true);
                put(KEY_VOICE, 'si');
              },
            },
      );
    }
    acts.push({
      label: 'Puedes retirarte',
      fn: () => {
        setGone(true);
        put(KEY_GONE, 'no');
      },
    });
    say('A la orden. ¿En qué te ayudo?', acts, { think: 350 });
  };

  const cls = ['beto', gone && 'gone', walk && 'walk', talking && 'talk', tada && 'tada', thinking && 'thinking'].filter(Boolean).join(' ');
  const words = bubble ? bubble.text.split(' ') : [];
  const done = bubble ? shown >= words.length : false;

  return (
    <>
      <div className={cls} ref={box} onPointerMove={onMove} onPointerLeave={() => setTilt({ x: 0, y: 0 })}>
        {!gone && <span className="beto-aura" aria-hidden />}
        {thinking && <span className="beto-scan" aria-hidden />}
        <button
          type="button"
          className="beto-btn"
          onClick={click}
          aria-label={gone ? 'Llamar a Don Beto' : 'Hablar con Don Beto'}
          style={{ transform: `perspective(400px) rotateY(${tilt.x * 10}deg) rotateX(${-tilt.y * 6}deg)` }}
        >
          <BetoSvg box={gone ? '38 8 66 66' : '0 0 156 220'} />
        </button>
      </div>
      {thinking && !gone && (
        <div className="beto-bubble beto-think" role="status" aria-label="Don Beto está pensando">
          <span className="beto-tag">✦ Don Beto · IA</span>
          <span className="beto-dots">
            <i />
            <i />
            <i />
          </span>
          <span className="beto-think-t">Analizando el menú…</span>
        </div>
      )}
      {bubble && !gone && (
        <div
          className="beto-bubble"
          role="status"
          style={{ transform: `translateY(${(1 - pop) * 14}px) scale(${0.86 + 0.14 * pop})`, opacity: Math.min(1, pop * 1.5) }}
        >
          <span className="beto-tag">✦ Don Beto · IA</span>
          <p>
            {words.slice(0, shown).map((w, i) => (
              <span key={i} className="beto-w">
                {w}{' '}
              </span>
            ))}
            {!done && <span className="beto-caret" aria-hidden />}
          </p>
          {done && bubble.pick && (
            <div className="beto-pick">
              <img src={asset(bubble.pick.product.image_url)!} alt="" />
              <div className="min-w-0">
                <b>{bubble.pick.product.name}</b>
                <small>{bubble.pick.reason}</small>
                <span className="beto-price">{formatUsd(bubble.pick.product.price_usd)}</span>
              </div>
            </div>
          )}
          {done && (bubble.acts.length > 0 || bubble.pick) && (
            <div className="beto-acts">
              {bubble.pick && (
                <>
                  <button
                    type="button"
                    className="main"
                    onClick={() => {
                      const p = bubble.pick!.product;
                      hide();
                      onAdd(p);
                    }}
                  >
                    Agregar
                  </button>
                  <button type="button" onClick={suggest}>
                    Otra opción
                  </button>
                </>
              )}
              {bubble.acts.map((a) => (
                <button
                  key={a.label}
                  type="button"
                  className={a.main ? 'main' : undefined}
                  onClick={() => {
                    hide();
                    a.fn();
                  }}
                >
                  {a.label}
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </>
  );
}

export function BetoSvg({ box }: { box: string }) {
  return (
    <svg className="bt" viewBox={box} aria-hidden="true" focusable="false">
      <g className="bt-all">
        <ellipse cx="70" cy="214" rx="34" ry="4" fill="#3df5a6" opacity=".35" />
        <path d="M54 132h15l-1 72H55zM71 132h15l-1 72H72z" fill="#3b4266" />
        <path d="M61 134l-1 68M78 134l1 68" stroke="#ecb84f" strokeWidth="1.4" opacity=".75" />
        <path d="M52 203h17v8H46q-2-6 6-8zM71 203h17q8 2 6 8H71z" fill="#8a5a2f" />
        <g className="bt-up">
          <path d="M47 80q23-10 46 0l2 56H45z" fill="#fbf6ea" />
          <path d="M47 81l17-6 6 28 6-28 17 6 2 53q-25 12-50 0z" fill="#1d3f9e" />
          <path d="M46 124q24 11 48 0l1 10q-25 12-50 0z" fill="#d3202c" />
          <path d="M46 118q24 11 48 0l.3 6q-24 11-48 0z" fill="#f6c500" />
          <circle cx="70" cy="108" r="2.1" fill="#ecb84f" />
          <circle cx="70" cy="116" r="2.1" fill="#ecb84f" />
          <g className="bt-towel">
            <path d="M49 86l-12 37" stroke="#fbf6ea" strokeWidth="13" strokeLinecap="round" />
            <circle cx="35" cy="128" r="6.5" fill="#efc197" />
            <path d="M26 121h21l3 34q-13 6-26 0z" fill="#fff" />
            <path d="M26 121h21l.7 7H25.5z" fill="#e4d9bf" />
          </g>
          <g className="bt-arm">
            <path d="M91 87l18 19 14-22" fill="none" stroke="#fbf6ea" strokeWidth="12.5" strokeLinecap="round" strokeLinejoin="round" />
            <circle cx="124" cy="80" r="6.5" fill="#efc197" />
            <ellipse cx="124" cy="75" rx="27" ry="4.5" fill="#d9dde6" />
            <ellipse cx="124" cy="74" rx="27" ry="3" fill="#f1f3f8" />
            <ellipse cx="124" cy="68" rx="15" ry="6" fill="#e8b65a" />
            <path d="M112 69q12 5 24 0l-1 2q-11 4-22 0z" fill="#7a3f1d" />
            <g className="bt-lid">
              <path d="M100 73a24 24 0 0 1 48 0z" fill="#bfc6d3" />
              <path d="M106 69a19 19 0 0 1 13-14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85" />
              <circle cx="124" cy="46" r="3.8" fill="#ecb84f" />
            </g>
            <g className="bt-stars" fill="#c8ff2e">
              <path d="M104 44l1.8 4 4 1.8-4 1.8-1.8 4-1.8-4-4-1.8 4-1.8zM146 38l1.5 3.3 3.3 1.5-3.3 1.5-1.5 3.3-1.5-3.3-3.3-1.5 3.3-1.5z" />
            </g>
          </g>
          <g className="bt-head">
            <path d="M63 62h14v18q-7 5-14 0z" fill="#e5b58a" />
            <path d="M60 76l10 8 10-8 3 7-13 6-13-6z" fill="#fff" />
            <path d="M70 85l-13-7v14zM70 85l13-7v14z" fill="#ecb84f" />
            <rect x="66.5" y="81.5" width="7" height="7" rx="2" fill="#c98f2c" />
            <ellipse cx="47" cy="45" rx="4.5" ry="7" fill="#efc197" />
            <ellipse cx="93" cy="45" rx="4.5" ry="7" fill="#efc197" />
            <ellipse cx="70" cy="42" rx="23" ry="27" fill="#f4cda6" />
            <path d="M46 40q-3-27 25-28 25 0 24 27-5-13-13-15-16 7-31 3-3 5-5 13z" fill="#3a2316" />
            <path d="M57 33q5-3 10 0M74 33q5-3 10 0" fill="none" stroke="#3a2316" strokeWidth="2.3" strokeLinecap="round" />
            <g className="bt-eyes">
              <ellipse cx="62" cy="40" rx="2.9" ry="3.8" fill="#21140c" />
              <ellipse cx="79" cy="40" rx="2.9" ry="3.8" fill="#21140c" />
              <circle cx="63" cy="38.8" r="1" fill="#fff" />
              <circle cx="80" cy="38.8" r="1" fill="#fff" />
            </g>
            <path d="M70 42q3 5 1 8" fill="none" stroke="#c98d62" strokeWidth="1.8" strokeLinecap="round" />
            <ellipse cx="55" cy="49" rx="4.5" ry="2.8" fill="#ef9f83" opacity=".5" />
            <ellipse cx="85" cy="49" rx="4.5" ry="2.8" fill="#ef9f83" opacity=".5" />
            <ellipse className="bt-open" cx="70.5" cy="59" rx="5.5" ry="4.5" fill="#6e1d17" />
            <path className="bt-smile" d="M63 58q7.5 5 15 0" fill="none" stroke="#6e1d17" strokeWidth="1.8" strokeLinecap="round" />
            <path className="bt-stache" d="M70.5 52q-5-3-10 0-5 3-9-1 1 7 8 6 7 0 11-3 4 3 11 3 7 1 8-6-4 4-9 1-5-3-10 0z" fill="#3a2316" />
          </g>
        </g>
      </g>
    </svg>
  );
}

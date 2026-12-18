import { useCallback, useEffect, useRef, useState } from 'react';
import type { MenuProduct } from '@/shared/types/menu';
import { useCart } from '@/features/cart/cartStore';
import { formatUsd } from '@/shared/lib/money';
import type { MenuIndex } from '@/features/menu/menuIndex';

/**
 * Don Beto, el mesero (traído de Delicias Eliana): camina desde la izquierda,
 * saluda según la hora, ayuda a elegir, sugiere algo de tomar al agregar y
 * puede hablar en voz alta o retirarse. Se esconde mientras hay una hoja abierta.
 */

type Act = { label: string; fn: () => void };
type Mood = 'tada' | null;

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

interface Props {
  idx: MenuIndex;
  onHelp: () => void;
  onCart: () => void;
  onAdd: (p: MenuProduct) => void;
}

export function DonBeto({ idx, onHelp, onCart, onAdd }: Props) {
  const [gone, setGone] = useState(() => get(KEY_GONE) === 'no');
  const [voice, setVoice] = useState(() => get(KEY_VOICE) === 'si' && 'speechSynthesis' in window);
  const [bubble, setBubble] = useState<{ text: string; acts: Act[] } | null>(null);
  const [typed, setTyped] = useState('');
  const [talking, setTalking] = useState(false);
  const [mood, setMood] = useState<Mood>(null);
  const [walk, setWalk] = useState(!calm());
  const hideT = useRef<number>(0);
  const typeT = useRef<number>(0);

  const lines = useCart((s) => s.lines);
  const count = lines.reduce((n, l) => n + l.quantity, 0);
  const prev = useRef(count);

  const hide = useCallback(() => {
    window.clearTimeout(hideT.current);
    window.clearInterval(typeT.current);
    setBubble(null);
    setTalking(false);
  }, []);

  const speak = useCallback(
    (t: string) => {
      if (!voice) return;
      try {
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(t.replace(/[👽🛸]/gu, ''));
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

  const say = useCallback(
    (text: string, acts: Act[] = [], m: Mood = 'tada') => {
      if (gone || sheetOpen()) return;
      window.clearTimeout(hideT.current);
      window.clearInterval(typeT.current);
      setBubble({ text, acts });
      speak(text);
      if (m) {
        setMood(m);
        window.setTimeout(() => setMood(null), 1900);
      }
      if (calm()) {
        setTyped(text);
      } else {
        let i = 0;
        setTyped('');
        setTalking(true);
        typeT.current = window.setInterval(() => {
          i += 1;
          setTyped(text.slice(0, i));
          if (i >= text.length) {
            window.clearInterval(typeT.current);
            setTalking(false);
          }
        }, 22);
      }
      hideT.current = window.setTimeout(hide, (acts.length ? 11000 : 5000) + text.length * 22);
    },
    [gone, hide, speak],
  );

  // Entrada y saludo
  useEffect(() => {
    const t1 = window.setTimeout(() => setWalk(false), 1050);
    const t2 = window.setTimeout(() => {
      const h = new Date().getHours();
      const g = h < 12 ? '¡Buenos días!' : h < 19 ? '¡Buenas tardes!' : '¡Buenas noches!';
      if (useCart.getState().lines.length) {
        say(`${g} Aquí sigue tu pedido, cuando quieras lo revisamos.`, [{ label: 'Ver mi pedido', fn: onCart }]);
      } else {
        say(`${g} Soy Don Beto, tu mesero en Área 51. ¿Te ayudo a elegir?`, [
          { label: 'Ayúdame a elegir', fn: onHelp },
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
        const drinkIds = new Set((drinks ? idx.byCategory.get(drinks.id) ?? [] : []).map((p) => p.id));
        const hasDrink = useCart.getState().lines.some((l) => drinkIds.has(l.productId));
        const suggest = [...drinkIds].map((id) => idx.productById.get(id)).find((p) => p?.available && p.upsell);
        if (!hasDrink && suggest) {
          say('¡Buena elección! ¿Algo de tomar con eso?', [
            {
              label: `${suggest.name} · ${formatUsd(suggest.price_usd)}`,
              fn: () => onAdd(suggest),
            },
            { label: 'No, gracias', fn: () => {} },
          ]);
        } else {
          say('¡Anotado! Cuando quieras revisamos tu pedido.', [{ label: 'Ver mi pedido', fn: onCart }]);
        }
      }, 700);
      prev.current = count;
      return () => window.clearTimeout(t);
    }
    prev.current = count;
  }, [count, idx, onAdd, onCart, say]);

  // Esconderse si se abre una hoja
  useEffect(() => {
    const obs = new MutationObserver(() => sheetOpen() && hide());
    obs.observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
    return () => obs.disconnect();
  }, [hide]);

  const click = () => {
    if (gone) {
      setGone(false);
      put(KEY_GONE, 'si');
      window.setTimeout(() => say('Aquí estoy. ¿En qué te ayudo?'), 50);
      return;
    }
    const acts: Act[] = [{ label: 'Ayúdame a elegir', fn: onHelp }];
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
    say('A la orden. ¿En qué te ayudo?', acts);
  };

  const cls = ['beto', gone && 'gone', walk && 'walk', talking && 'talk', mood].filter(Boolean).join(' ');

  return (
    <>
      <div className={cls}>
        <button type="button" className="beto-btn" onClick={click} aria-label={gone ? 'Llamar a Don Beto' : 'Hablar con Don Beto'}>
          <BetoSvg box={gone ? '38 8 66 66' : '0 0 156 220'} />
        </button>
      </div>
      {bubble && !gone && (
        <div className="beto-bubble" role="status">
          <p>{typed}</p>
          {typed === bubble.text && bubble.acts.length > 0 && (
            <div className="beto-acts">
              {bubble.acts.map((a) => (
                <button
                  key={a.label}
                  type="button"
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

function BetoSvg({ box }: { box: string }) {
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

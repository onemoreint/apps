type Mood = 'idle' | 'greeting' | 'combo';

/**
 * «Zeta», el alien de Área 51 (inspirado en el logo: cabeza menta, ojos negros,
 * anillo de platillo y barbilla en punta). Flota, parpadea, la antena brilla y,
 * cuando sugiere un combo, enciende el rayo abductor.
 */
export function AlienBadge({ mood = 'idle' }: { mood?: Mood }) {
  return (
    <svg className={`alien alien--${mood}`} viewBox="0 0 140 160" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="alien-beam" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#c8ff2e" stopOpacity=".8" />
          <stop offset="1" stopColor="#c8ff2e" stopOpacity="0" />
        </linearGradient>
      </defs>
      <ellipse cx="70" cy="154" rx="30" ry="4" fill="#3df5a6" opacity=".3" />
      <path className="al-beam" d="M56 108 L30 156 H110 L84 108 Z" fill="url(#alien-beam)" />
      <g className="al-all">
        <path className="al-antenna" d="M70 22 Q66 10 75 4" fill="none" stroke="#3df5a6" strokeWidth="3" strokeLinecap="round" />
        <circle className="al-tip" cx="75" cy="5" r="4.5" fill="#c8ff2e" />
        {/* cabeza */}
        <ellipse cx="70" cy="58" rx="38" ry="38" fill="#3df5a6" />
        <path d="M44 42c6-12 16-17 26-17" fill="none" stroke="#bfffe2" strokeWidth="4" strokeLinecap="round" opacity=".7" />
        <g className="al-eyes">
          <path d="M38 60c2-10 16-9 23 2 4 8 0 14-8 13-9-1-16-8-15-15z" fill="#07140d" />
          <path d="M102 60c-2-10-16-9-23 2-4 8 0 14 8 13 9-1 16-8 15-15z" fill="#07140d" />
          <circle cx="48" cy="62" r="2.8" fill="#fff" opacity=".9" />
          <circle cx="92" cy="62" r="2.8" fill="#fff" opacity=".9" />
        </g>
        {/* anillo del platillo */}
        <ellipse cx="70" cy="88" rx="64" ry="13" fill="#3df5a6" />
        <ellipse cx="70" cy="85" rx="60" ry="8" fill="#8dffd0" opacity=".5" />
        <g className="al-lights" fill="#c8ff2e">
          <circle cx="24" cy="90" r="3" />
          <circle cx="47" cy="96" r="3" />
          <circle cx="70" cy="98" r="3" />
          <circle cx="93" cy="96" r="3" />
          <circle cx="116" cy="90" r="3" />
        </g>
        {/* barbilla */}
        <path d="M54 99 L70 118 L86 99 Z" fill="#3df5a6" />
        <path className="al-mouth" d="M64 104q6 5 12 0" fill="none" stroke="#07140d" strokeWidth="2.6" strokeLinecap="round" />
        <g className="al-stars" fill="#c8ff2e">
          <path d="M120 28l2 5 5 2-5 2-2 5-2-5-5-2 5-2zM16 36l1.6 3.6 3.6 1.6-3.6 1.6-1.6 3.6-1.6-3.6-3.6-1.6 3.6-1.6z" />
        </g>
      </g>
    </svg>
  );
}

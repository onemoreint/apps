type Mood = 'idle' | 'greeting' | 'combo';

export function McLorenzBadge({ mood = 'idle' }: { mood?: Mood }) {
  return (
    <svg className={`mc-lorenz mc-lorenz--${mood}`} viewBox="0 0 156 220" aria-hidden="true" focusable="false">
      <g className="bt-all">
        <ellipse cx="70" cy="214" rx="34" ry="4" fill="#000" opacity=".45"/>
        <path d="M54 132h15l-1 72H55zM71 132h15l-1 72H72z" fill="#3b4266"/>
        <path d="M61 134l-1 68M78 134l1 68" stroke="#ecb84f" strokeWidth="1.4" opacity=".75"/>
        <path d="M52 203h17v8H46q-2-6 6-8zM71 203h17q8 2 6 8H71z" fill="#8a5a2f"/>
        <g className="bt-up">
          <path d="M47 80q23-10 46 0l2 56H45z" fill="#fbf6ea"/>
          <path d="M47 81l17-6 6 28 6-28 17 6 2 53q-25 12-50 0z" fill="#1d3f9e"/>
          <path d="M46 124q24 11 48 0l1 10q-25 12-50 0z" fill="#d3202c"/>
          <path d="M46 118q24 11 48 0l.3 6q-24 11-48 0z" fill="#f6c500"/>
          <circle cx="70" cy="108" r="2.1" fill="#ecb84f"/>
          <circle cx="70" cy="116" r="2.1" fill="#ecb84f"/>
          <g className="bt-towel">
            <path d="M49 86l-12 37" stroke="#fbf6ea" strokeWidth="13" strokeLinecap="round"/>
            <circle cx="35" cy="128" r="6.5" fill="#efc197"/>
            <path d="M26 121h21l3 34q-13 6-26 0z" fill="#fff"/>
            <path d="M26 121h21l.7 7H25.500z" fill="#e4d9bf"/>
          </g>
          <g className="bt-arm">
            <path d="M91 87l18 19 14-22" fill="none" stroke="#fbf6ea" strokeWidth="12.500" strokeLinecap="round" strokeLinejoin="round"/>
            <circle cx="124" cy="80" r="6.500" fill="#efc197"/>
            <ellipse cx="124" cy="75" rx="27" ry="4.500" fill="#d9dde6"/>
            <ellipse cx="124" cy="74" rx="27" ry="3" fill="#f1f3f8"/>
            <ellipse className="bt-food" cx="124" cy="68" rx="15" ry="6" fill="#e8b65a"/>
            <path className="bt-food" d="M112 69q12 5 24 0l-1 2q-11 4-22 0z" fill="#7a3f1d"/>
            <g className="bt-lid">
              <path d="M100 73a24 24 0 0 1 48 0z" fill="#bfc6d3"/>
              <path d="M106 69a19 19 0 0 1 13-14" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".85"/>
              <circle cx="124" cy="46" r="3.800" fill="#ecb84f"/>
            </g>
            <g className="bt-stars" fill="#ecb84f">
              <path d="M104 44l1.800 4 4 1.800-4 1.800-1.800 4-1.800-4-4-1.800 4-1.800zM146 38l1.500 3.300 3.300 1.500-3.300 1.500-1.500 3.300-1.500-3.300-3.300-1.500 3.300-1.500z"/>
            </g>
          </g>
          <g className="bt-head">
            <path d="M63 62h14v18q-7 5-14 0z" fill="#e5b58a"/>
            <path d="M60 76l10 8 10-8 3 7-13 6-13-6z" fill="#fff"/>
            <path d="M70 85l-13-7v14zM70 85l13-7v14z" fill="#ecb84f"/>
            <rect x="66.500" y="81.500" width="7" height="7" rx="2" fill="#c98f2c"/>
            <ellipse cx="47" cy="45" rx="4.500" ry="7" fill="#efc197"/>
            <ellipse cx="93" cy="45" rx="4.500" ry="7" fill="#efc197"/>
            <ellipse cx="70" cy="42" rx="23" ry="27" fill="#f4cda6"/>
            <path d="M46 40q-3-27 25-28 25 0 24 27-5-13-13-15-16 7-31 3-3 5-5 13z" fill="#3a2316"/>
            <path d="M57 33q5-3 10 0M74 33q5-3 10 0" fill="none" stroke="#3a2316" strokeWidth="2.300" strokeLinecap="round"/>
            <g className="bt-eyes">
              <ellipse cx="62" cy="40" rx="2.900" ry="3.800" fill="#21140c"/>
              <ellipse cx="79" cy="40" rx="2.900" ry="3.800" fill="#21140c"/>
              <circle cx="63" cy="38.800" r="1" fill="#fff"/>
              <circle cx="80" cy="38.800" r="1" fill="#fff"/>
            </g>
            <path d="M70 42q3 5 1 8" fill="none" stroke="#c98d62" strokeWidth="1.800" strokeLinecap="round"/>
            <ellipse cx="55" cy="49" rx="4.500" ry="2.800" fill="#ef9f83" opacity=".5"/>
            <ellipse cx="85" cy="49" rx="4.500" ry="2.800" fill="#ef9f83" opacity=".5"/>
            <ellipse className="bt-open" cx="70.500" cy="59" rx="5.500" ry="4.500" fill="#6e1d17"/>
            <path className="bt-smile" d="M63 58q7.500 5 15 0" fill="none" stroke="#6e1d17" strokeWidth="1.800" strokeLinecap="round"/>
            <path className="bt-stache" d="M70.500 52q-5-3-10 0-5 3-9-1 1 7 8 6 7 0 11-3 4 3 11 3 7 1 8-6-4 4-9 1-5-3-10 0z" fill="#3a2316"/>
          </g>
        </g>
      </g>
    </svg>
  );
}

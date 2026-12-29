/* Elemento propio: la carretilla. Cada caja lleva impresa la foto de su producto. */
(() => {
  const BASE = new URL("../img/p/", document.currentScript.src).href;
  window.foto = (p, extra = "") => `<img src="${BASE}${typeof p === "string" ? p : p.foto}.webp" width="400" height="400" alt="" decoding="async" ${extra}>`;
  window.estrella = (c = "#F7C81C") => { let s = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? 4.6 : 11; s += `${(12 + q * Math.cos(a)).toFixed(1)},${(12.8 + q * Math.sin(a)).toFixed(1)} `; } return `<svg viewBox="0 0 24 24" aria-hidden="true"><polygon points="${s}" fill="${c}"/></svg>`; };
  const g = (id, v, st) => `<linearGradient id="${id}" ${v ? 'x1="0" y1="0" x2="0" y2="1"' : ""}>${st.map(([o, c]) => `<stop offset="${o}" stop-color="${c}"/>`).join("")}</linearGradient>`;
  const DEFS = `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${g("k-frente", 0, [[0, "#B98A52"], [.12, "#CFA167"], [.7, "#C79759"], [1, "#A5753D"]])}${g("k-tapa", 1, [[0, "#E9CC9C"], [1, "#D3A86C"]])}
    ${g("k-cinta", 0, [[0, "#B48A4C"], [.3, "#DDBB83"], [.55, "#C79E5F"], [1, "#A67A3E"]])}
    ${g("k-tubo", 0, [[0, "#6E7687"], [.35, "#F4F6FA"], [.6, "#AEB6C5"], [1, "#4F5668"]])}${g("k-base", 1, [[0, "#EDF0F6"], [.4, "#A2AABA"], [1, "#4B5264"]])}
    <radialGradient id="k-llanta" cx=".4" cy=".35"><stop offset="0" stop-color="#5A5E6B"/><stop offset=".6" stop-color="#23252D"/><stop offset="1" stop-color="#0B0C10"/></radialGradient>
    <radialGradient id="k-rin" cx=".35" cy=".3"><stop offset="0" stop-color="#FFE27A"/><stop offset="1" stop-color="#C99708"/></radialGradient></defs></svg>`;
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", () => document.body.insertAdjacentHTML("afterbegin", DEFS)) : document.body.insertAdjacentHTML("afterbegin", DEFS);

  const n1 = v => +v.toFixed(1);
  function caja(x, y, w, h, img) {
    const t = Math.min(6, h * .28), e = h - 5, lado = Math.min(e, 30), ex = x + w - lado - 4;
    return `<path d="M${x} ${n1(y)}L${x + 5} ${n1(y - t)}H${x + w - 3}L${x + w} ${n1(y)}Z" fill="url(#k-tapa)"/><path d="M${n1(x + w * .22)} ${n1(y)}L${n1(x + w * .22 + 3)} ${n1(y - t)}H${n1(x + w * .38 + 2)}L${n1(x + w * .38)} ${n1(y)}Z" fill="#CDA669"/>
      <rect x="${x}" y="${n1(y)}" width="${w}" height="${n1(h)}" fill="url(#k-frente)"/><rect x="${n1(x + w * .22)}" y="${n1(y)}" width="${n1(w * .16)}" height="${n1(h)}" fill="url(#k-cinta)" opacity=".85"/>
      <path d="M${x} ${n1(y + .5)}H${x + w}" stroke="#F0D9B2" stroke-width=".8"/><path d="M${x} ${n1(y + h - .5)}H${x + w}" stroke="#6E4A20" stroke-opacity=".55"/>
      ${lado > 5 ? `<rect x="${n1(ex)}" y="${n1(y + 2.5)}" width="${n1(lado)}" height="${n1(e)}" fill="#fff"/><image href="${BASE}${img}.webp" x="${n1(ex + .7)}" y="${n1(y + 3.2)}" width="${n1(lado - 1.4)}" height="${n1(e - 1.4)}" preserveAspectRatio="xMidYMid slice"/>` : ""}`;
  }
  /* bultos = [{foto, caja}] de abajo hacia arriba */
  window.carretilla = (bultos, nuevos = 0, alto = 150) => {
    const piso = alto - 17; let y = piso, out = "";
    const total = bultos.reduce((s, b) => s + (b.caja ? 34 : 23), 0), k = Math.min(1, (piso - 14) / Math.max(total, 1));
    bultos.forEach((b, i) => {
      const h = (b.caja ? 34 : 23) * k; y -= h; const n = i >= bultos.length - nuevos;
      out += `<g class="${n ? "bulto nuevo" : "bulto"}" style="animation-delay:${n ? (i - bultos.length + nuevos) * 70 : 0}ms">${caja(b.caja ? 27 : 30, y, b.caja ? 61 : 50, h, b.foto)}</g>`;
    });
    return `<svg viewBox="0 0 96 ${alto}" aria-hidden="true"><ellipse cx="52" cy="${alto - 2.5}" rx="42" ry="2.500" fill="#0A0D28" opacity=".35"/>
      <path d="M14 7L23 ${piso}" stroke="url(#k-tubo)" stroke-width="5"/><rect x="10.500" y="5" width="7" height="${n1(piso - 3)}" rx="3" transform="rotate(-4 14 5)" fill="url(#k-tubo)"/>
      <rect x="1" y="2.500" width="17" height="7" rx="3.500" fill="#1B1D26"/><rect x="3" y="3.500" width="12" height="1.500" rx=".7" fill="#777D8E"/>
      <rect x="19" y="${n1(piso * .38)}" width="8" height="3" fill="url(#k-base)"/><rect x="21" y="${n1(piso * .72)}" width="7" height="3" fill="url(#k-base)"/>
      ${out}<path d="M20 ${piso}H90L92 ${piso + 4}H20Z" fill="url(#k-base)"/><circle cx="19" cy="${alto - 11}" r="9.500" fill="url(#k-llanta)"/><circle cx="19" cy="${alto - 11}" r="4.800" fill="url(#k-rin)"/><circle cx="19" cy="${alto - 11}" r="1.600" fill="#5B5F6C"/></svg>`;
  };
})();

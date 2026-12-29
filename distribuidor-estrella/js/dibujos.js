/* Dibujos propios de los productos, sin marcas. Cada uno ocupa 96 x 96. */
(() => {
  const N = "#1A2160", K = "#C99A5B", KO = "#9C7138", KC = "#E2BC85", B = "#FFFFFF";
  const r = (x, y, w, h, f, rx = 0, x2 = "") => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${f}" ${x2}/>`;
  const p = (d, f, x2 = "") => `<path d="${d}" fill="${f}" ${x2}/>`;
  const l = (d, c, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const e = (cx, cy, rx, ry, f) => `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="${f}"/>`;
  const star = (cx, cy, R, f) => {
    let s = ""; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, q = i % 2 ? R * .42 : R; s += `${(cx + q * Math.cos(a)).toFixed(1)},${(cy + q * Math.sin(a)).toFixed(1)} `; }
    return `<polygon points="${s}" fill="${f}"/>`;
  };
  const sombra = "rgba(26,33,96,.16)", luz = "rgba(255,255,255,.45)";
  const empaque = (dentro, borde = "#BFD0E8") => r(12, 20, 72, 58, "#F7FAFF", 5, `stroke="${borde}" stroke-width="2"`) + dentro + r(12, 20, 72, 9, N, 3) + star(48, 24.5, 3.6, "#F7C81C");
  const papitas = (y) => [26, 33, 40, 47, 54, 61].map((x, i) => r(x, y + [6, 0, 4, -3, 3, 7][i], 7, 34, i % 2 ? "#F7C81C" : "#EFB51A", 1.5)).join("");
  const D = {
    vaso: o => { const t = o.alto ? 12 : 22; return (o.faja ? r(24, t - 6, 48, 8, "#F7FAFF", 3, 'stroke="#BFD0E8" stroke-width="1.5"') : "") + p(`M26 ${t}H70L63 84Q62 87 59 87H37Q34 87 33 84Z`, o.c) + p(`M58 ${t}H70L63 84Q62 87 59 87H54Z`, sombra) + (o.faja ? p(`M28.5 40H67.5L64.5 66H31.5Z`, o.faja) : r(24, t - 3, 48, 6, "#B9CCE8", 3) + l(`M30 ${t + 18}H66M32 ${t + 30}H64`, "#B9CCE8", 2)); },
    cajita: () => p("M14 46L24 24H72L82 46Z", KC) + p("M14 46H82L76 80H20Z", K) + p("M58 46H82L76 80H56Z", sombra) + r(40, 42, 16, 9, KO, 2) + star(40, 65, 8, N),
    bandeja: () => p("M10 50H86L76 76H20Z", K) + p("M10 50H86L82 59H14Z", KO) + p("M16 50Q48 34 80 50Z", KC) + star(48, 68, 5, N),
    papas: o => (o.vacio ? p("M26 34Q48 24 70 34L70 40H26Z", KO) : papitas(18)) + p("M24 38Q48 50 72 38L66 86H30Z", o.vacio ? K : "#C8372D") + p("M56 44Q66 42 72 38L66 86H54Z", sombra) + star(46, 66, 8, o.vacio ? N : "#F7C81C"),
    servilleta: () => [0, 1, 2, 3, 4].map(i => r(18, 66 - i * 7, 60, 7, i % 2 ? "#DDE6F4" : B, 1, 'stroke="#BFD0E8" stroke-width="1.5"')).join("") + p("M18 38L30 24H90L78 38Z", B, 'stroke="#BFD0E8" stroke-width="1.5"') + p("M78 38L90 24V60L78 73Z", "#C9D7EC") + r(40, 38, 14, 35, N) + star(47, 55, 5, "#F7C81C"),
    tenedor: () => [[-16, KO], [0, K], [16, KC]].map(([a, c]) => `<g transform="rotate(${a} 48 88)">${r(45, 42, 6, 44, c, 3)}${p("M38 12H41V28H46.5V12H49.5V28H55V12H58V34Q58 44 48 44T38 34Z", c)}</g>`).join(""),
    pitillo: () => [[-14, "#C8372D"], [-5, N], [5, "#4F9A6B"], [14, "#E58A3A"]].map(([a, c]) => `<g transform="rotate(${a} 48 90)">${r(44.5, 10, 7, 76, B, 2, 'stroke="#C9D7EC" stroke-width="1"')}${[14, 26, 38, 50, 62, 74].map(y => p(`M44.5 ${y + 5}L51.5 ${y}V${y + 5}L44.5 ${y + 10}Z`, c)).join("")}</g>`).join("") + r(30, 62, 36, 12, K, 2) + star(48, 68, 4, N),
    bolsa: o => p("M24 18L30 13L36 18L42 13L48 18L54 13L60 18L66 13L72 18V86H24Z", o.c) + p("M60 18L66 13L72 18V86H60Z", sombra) + (o.papa ? r(31, 34, 32, 34, B, 3) + `<g transform="translate(26 32) scale(.44)">${papitas(14)}${p("M24 38Q48 50 72 38L66 72H30Z", N)}</g>` : star(44, 52, 11, N)),
    caja: o => r(12, 34, 72, 44, o.c, 3) + r(12, 34, 72, 12, N, 3) + p("M34 34Q48 20 62 34Q48 42 34 34Z", "#A9CBEC") + `<text x="48" y="69" text-anchor="middle" font-size="19" font-weight="800" fill="#fff" font-family="Sofia Sans">${o.t}</text>`,
    salchicha: o => empaque([36, 47, 58, 69].map(y => r(19, y - 1, 58, 9, o.c || "#D9695C", 4.5) + r(24, y + 1, 30, 2, luz, 1)).join("")),
    carne: () => empaque([[32, 45], [64, 45], [32, 65], [64, 65]].map(([x, y]) => e(x, y + 1, 14, 9, "#6E3326") + e(x, y - 1, 14, 9, "#8F4636") + e(x - 4, y - 3, 3, 1.5, "#B06A58")).join("")),
    tocineta: () => empaque([36, 47, 58, 69].map((y, i) => l(`M20 ${y + 2}Q28 ${y - 3} 36 ${y + 2}T52 ${y + 2}T68 ${y + 2}T76 ${y + 1}`, i % 2 ? "#B84A3E" : "#CB5E50", 7) + l(`M20 ${y + 2}Q28 ${y - 3} 36 ${y + 2}T52 ${y + 2}T68 ${y + 2}T76 ${y + 1}`, "#F6D9C8", 2)).join("")),
    jamon: () => empaque([0, 1, 2].map(i => e(34 + i * 14, 54, 16, 18, ["#E9A3A0", "#F0B4B0", "#F6C7C3"][i]) + `<ellipse cx="${34 + i * 14}" cy="54" rx="16" ry="18" fill="none" stroke="#C9736E" stroke-width="2"/>`).join("")),
    queso: () => empaque([0, 1, 2, 3].map(i => r(22 + i * 6, 34 + i * 4, 32, 26, i % 2 ? "#FBE9A6" : "#F9DE7E", 2, 'stroke="#E3BF4C" stroke-width="1.5"')).join("")),
    lata: o => { const una = (x, y) => r(x, y, 24, 44, o.c, 4) + r(x + 2, y - 3, 20, 5, "#C4CEDC", 2) + r(x + 2, y + 42, 20, 4, "#AEB9CA", 2) + r(x + 4, y + 4, 4, 36, luz, 2) + star(x + 13, y + 22, 7, o.c === "#F7C81C" ? N : B); return una(13, 22) + una(59, 22) + una(36, 36); },
    botella: o => { const una = (x, y) => p(`M${x + 8} ${y}H${x + 16}V${y + 16}Q${x + 23} ${y + 21} ${x + 23} ${y + 30}V${y + 56}Q${x + 23} ${y + 59} ${x + 20} ${y + 59}H${x + 4}Q${x + 1} ${y + 59} ${x + 1} ${y + 56}V${y + 30}Q${x + 1} ${y + 21} ${x + 8} ${y + 16}Z`, o.c) + r(x + 7, y - 3, 10, 5, "#F7C81C", 1.5) + r(x + 1, y + 32, 22, 16, o.e) + star(x + 12, y + 40, 5, N) + r(x + 4, y + 24, 3, 32, luz, 1.5); return una(12, 16) + una(60, 16) + una(36, 26); },
    pet: o => { const s = o.peq ? ' transform="translate(9.6 17.5) scale(.8)"' : ""; return `<g${s}>` + r(41, 5, 14, 8, o.e === "#FFFFFF" ? N : o.e, 2) + p("M42 13H54V20Q68 28 68 40V84Q68 90 62 90H34Q28 90 28 84V40Q28 28 42 20Z", o.c) + r(28, 42, 40, 22, o.e) + star(48, 53, 7, o.e === "#FFFFFF" || o.e === "#F7E04B" ? N : B) + r(33, 32, 4, 52, luz, 2) + l("M30 74H66M30 81H66", "rgba(255,255,255,.35)", 2) + "</g>"; },
    licor: o => { const a = o.ancho ? 6 : 0, s = o.peq ? ' transform="translate(12 22) scale(.75)"' : ""; return `<g${s}>` + r(42, 5, 12, 14, N, 2) + p(`M43 19H53V28Q${66 + a} 32 ${66 + a} 42V86Q${66 + a} 90 ${62 + a} 90H${34 - a}Q${30 - a} 90 ${30 - a} 86V42Q${30 - a} 32 43 28Z`, o.c) + r(30 - a, 48, 36 + 2 * a, 28, o.e) + star(48, 62, 9, o.e === "#F4E7CC" ? "#8A4A1C" : "#F7C81C") + r(35 - a, 40, 4, 46, luz, 2) + "</g>"; },
    vino: () => r(43, 5, 10, 18, "#8E1F35", 2) + p("M43 22H53V34Q64 40 64 50V86Q64 90 60 90H36Q32 90 32 86V50Q32 40 43 34Z", "#2B3A2E") + r(32, 54, 32, 24, "#F4E7CC") + star(48, 66, 7, "#8E1F35") + r(36, 46, 3, 40, luz, 1.5),
    pan: () => [[8, 44], [40, 44], [24, 20]].map(([x, y]) => p(`M${x} ${y + 24}Q${x} ${y} ${x + 24} ${y}T${x + 48} ${y + 24}Z`, "#D98F3D") + r(x, y + 25, 48, 9, "#F0C586", 4) + [[14, 12], [24, 7], [33, 13]].map(([a, b]) => e(x + a, y + b, 2.2, 1.4, "#FBE7C0")).join("")).join(""),
    panlargo: () => [20, 42, 64].map(y => r(10, y, 76, 19, "#D98F3D", 9.5) + r(14, y + 3, 60, 4, "#EBB26A", 2) + l(`M18 ${y + 12}H78`, "#F6DDAF", 3)).join(""),
    galon: o => p("M36 12H52V20H62Q74 22 74 36V82Q74 88 68 88H28Q22 88 22 82V38Q22 24 36 20Z", o.c) + p("M56 27H62Q67 28 67 36V46H60V36H56Z", "#E9EDF7") + r(35, 6, 18, 9, N, 2) + r(22, 52, 52, 24, o.claro ? N : B) + star(48, 64, 8, o.claro ? "#F7C81C" : N) + r(27, 34, 4, 48, luz, 2),
    burger: () => p("M14 44Q14 18 48 18T82 44Z", "#D98F3D") + [[34, 30], [48, 25], [62, 31]].map(([x, y]) => e(x, y, 3, 1.8, "#FBE7C0")).join("") + p("M12 48Q20 56 28 48T44 48T60 48T76 48T84 48V52H12Z", "#5FA85A") + r(14, 52, 68, 6, "#F7C81C", 1) + r(12, 57, 72, 11, "#7A3A2A", 5) + p("M14 71H82V74Q82 82 72 82H24Q14 82 14 74Z", "#D98F3D"),
    perro: () => `<g transform="rotate(-18 48 48)">` + r(8, 40, 80, 26, "#D98F3D", 13) + r(4, 34, 88, 17, "#C8503F", 8.5) + r(12, 50, 72, 14, "#EBB26A", 7) + l("M14 42Q21 35 28 42T42 42T56 42T70 42T82 42", "#F7C81C", 4) + "</g>",
    cafe: () => l("M38 12Q34 18 38 24M50 10Q46 17 50 24", "#9AA6C4", 3) + r(20, 30, 50, 6, B, 3, 'stroke="#BFD0E8" stroke-width="1.5"') + p("M24 36H66L61 84Q60 88 56 88H34Q30 88 29 84Z", K) + p("M26 48H64L62 68H28Z", "#8A5E2B") + star(45, 58, 7, "#F7C81C")
  };
  window.dibujo = (t, o = {}) => `<svg viewBox="0 0 96 96" aria-hidden="true">${D[t](o)}</svg>`;
  window.estrella = (c = "#F7C81C") => `<svg viewBox="0 0 24 24" aria-hidden="true">${star(12, 12.8, 11, c)}</svg>`;

  /* Elemento propio: la carretilla. bultos = [{color, caja}] de abajo hacia arriba. */
  window.carretilla = (bultos, nuevos = 0, alto = 150, claro = true) => {
    const c = claro ? "#FFFFFF" : N, piso = alto - 16; let y = piso, out = "";
    const total = bultos.reduce((s, b) => s + (b.caja ? 26 : 17), 0), esc = Math.min(1, (piso - 12) / Math.max(total, 1));
    bultos.forEach((b, i) => {
      const h = (b.caja ? 26 : 17) * esc, w = b.caja ? 58 : 44; y -= h;
      const n = i >= bultos.length - nuevos;
      out += `<g class="${n ? "bulto nuevo" : "bulto"}" style="animation-delay:${n ? (i - bultos.length + nuevos) * 70 : 0}ms">${r(29, y.toFixed(1), w, (h - 1).toFixed(1), KC, 2)}${r(29 + w * .4, y.toFixed(1), w * .2, (h - 1).toFixed(1), KO)}${r(29 + w - 13, (y + h * .3).toFixed(1), 9, (h * .4).toFixed(1), b.color, 1)}</g>`;
    });
    return `<svg viewBox="0 0 96 ${alto}" aria-hidden="true">${l(`M8 6H16L24 ${piso + 1}H88`, c, 5)}${l(`M18.5 ${piso * .4}H24M21 ${piso * .72}H26`, c, 3)}<circle cx="20" cy="${alto - 9}" r="8" fill="${claro ? "#F7C81C" : N}"/><circle cx="20" cy="${alto - 9}" r="3" fill="${claro ? N : "#F7C81C"}"/>${out}</svg>`;
  };
})();

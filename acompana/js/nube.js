// Conexión mínima con Supabase (sin librerías): sesión, consultas y cambios con control de versión.
const NUBE = (() => {
  const C = window.ACOMPANA || {}, K = 'acompana-sesion';
  let ses = null, renovando = null; const VER = {};
  try { ses = JSON.parse(localStorage.getItem(K)) } catch (e) {}
  const guardaSes = s => { ses = s; try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K) } catch (e) {} };
  const falla = (m, c) => Object.assign(new Error(m), { c });
  async function pide(ruta, metodo, cuerpo, cab) {
    let r; try { r = await fetch(C.url + ruta, { method: metodo || 'GET', headers: { apikey: C.key, 'Content-Type': 'application/json', ...cab }, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }) }
    catch (e) { throw falla('Sin conexión. El cambio no se guardó.', 'red') }
    const t = await r.text(); let j = null; try { j = t ? JSON.parse(t) : null } catch (e) {}
    if (!r.ok) throw falla((j && (j.message || j.error_description || j.msg || j.error)) || 'Error ' + r.status, r.status); return j;
  }
  const sesion = j => guardaSes({ a: j.access_token, r: j.refresh_token, x: Date.now() + (j.expires_in - 60) * 1000, uid: j.user.id, correo: j.user.email });
  const renueva = () => renovando ||= (async () => {
    // Otra pestaña pudo renovar antes: se usa la sesión más reciente guardada.
    try { const g = JSON.parse(localStorage.getItem(K)); if (g && g.x > ses.x && g.x > Date.now()) { ses = g; return } } catch (e) {}
    try { sesion(await pide('/auth/v1/token?grant_type=refresh_token', 'POST', { refresh_token: ses.r })) }
    catch (e) { if (e.c !== 'red') { guardaSes(null); throw falla('Tu sesión terminó. Entra de nuevo.', 'sesion') } throw e }
  })().finally(() => renovando = null);
  async function db(ruta, metodo, cuerpo, prefer) {
    if (!ses) throw falla('Entra de nuevo.', 'sesion'); if (Date.now() > ses.x) await renueva();
    return pide('/rest/v1/' + ruta, metodo, cuerpo, { Authorization: 'Bearer ' + ses.a, ...(prefer ? { Prefer: prefer } : {}) });
  }
  const rpc = (f, d) => db('rpc/' + f, 'POST', d);
  const COL = ['n','tel','acu','barrio','edad','via','f','et','resp','grupo','ps','tr','asis','log','esp','no'];
  async function todas(ruta) { let r = [], p; do { p = await db(ruta + `&limit=1000&offset=${r.length}`); r = r.concat(p) } while (p.length === 1000); return r }
  return {
    lista: !!(C.url && C.key), slug: C.slug, get hay() { return !!ses }, get correo() { return ses?.correo }, rpc,
    async entrar(email, password) { try { sesion(await pide('/auth/v1/token?grant_type=password', 'POST', { email, password })) } catch (e) { throw e.c === 'red' ? falla('Sin conexión. Inténtalo de nuevo.', 'red') : falla('Correo o clave incorrectos') } },
    async salir() { const s = ses; guardaSes(null); if (s) pide('/auth/v1/logout?scope=local', 'POST', undefined, { Authorization: 'Bearer ' + s.a }).catch(() => {}) },
    equipo: d => pide('/functions/v1/equipo', 'POST', d),
    publica: slug => pide('/rest/v1/rpc/iglesia_publica', 'POST', { p_slug: slug }),
    registroPublico: (slug, d) => pide('/rest/v1/rpc/registro_publico', 'POST', { p_slug: slug, d }),
    async cargar(prefer) {
      const I = await db('iglesias?select=id,slug,nombre,config&order=nombre'); if (!I.length) throw falla('Tu cuenta no tiene acceso activo a ninguna iglesia. Habla con tu pastor.', 'acceso');
      const i = I.find(x => x.id === prefer) || I[0], q = '&iglesia_id=eq.' + i.id;
      const [m, g, p] = await Promise.all([db('miembros?select=id,nombre,rol,activo,user_id&order=creado' + q), db('grupos?select=id,nombre,barrio,dia,hora,lider&order=nombre' + q), todas('personas?select=id,version,origen,autorizo_el,' + COL.join() + ',privados(ora,nota)&order=f.desc,id' + q)]);
      const yo = m.find(x => x.user_id === ses.uid); for (const k in VER) delete VER[k];
      return { iglesias: I.map(x => ({ id: x.id, n: x.nombre })), yo: { id: yo.id, rol: yo.rol }, S: { igl: { id: i.id, slug: i.slug, nombre: i.nombre }, cfg: conBase(i.config), team: m.map(x => ({ id: x.id, n: x.nombre, rol: x.rol, activo: x.activo, cuenta: !!x.user_id })), grupos: g,
        p: p.map(x => { const { version, privados, autorizo_el, ...o } = x; VER[x.id] = version; return { ...o, ok: iso(new Date(autorizo_el)), priv: !!privados, ora: privados?.ora || '', nota: privados?.nota || '' } }) } };
    },
    // Compara el estado anterior con el nuevo y envía solo lo que cambió.
    async sincroniza(A, B) {
      const igual = (x, y) => JSON.stringify(x) === JSON.stringify(y);
      if (A.igl.nombre !== B.igl.nombre || !igual(A.cfg, B.cfg)) await uno(db('iglesias?select=id&id=eq.' + B.igl.id, 'PATCH', { nombre: B.igl.nombre, config: B.cfg }, 'return=representation'));
      for (const g of B.grupos) { const v = A.grupos.find(x => x.id === g.id); if (!v) await db('grupos', 'POST', { ...g, iglesia_id: B.igl.id }, 'return=minimal'); else if (!igual(v, g)) { const { id, ...c } = g; await uno(db('grupos?select=id&id=eq.' + id, 'PATCH', c, 'return=representation')) } }
      for (const p of B.p) { const v = A.p.find(x => x.id === p.id); if (!v || igual(v, p)) continue;
        const c = {}; COL.forEach(k => { if (!igual(v[k], p[k])) c[k] = p[k] ?? null });
        if (Object.keys(c).length) { const r = await db(`personas?select=version&id=eq.${p.id}&version=eq.${VER[p.id]}`, 'PATCH', c, 'return=representation'); if (!r.length) throw falla('Otra persona cambió este registro. Lo recargué: revisa y repite el cambio.', 'version'); VER[p.id] = r[0].version }
        if (p.priv && (v.ora !== p.ora || v.nota !== p.nota)) await uno(db('privados?select=persona_id&persona_id=eq.' + p.id, 'PATCH', { ora: p.ora, nota: p.nota }, 'return=representation')) }
      for (const v of A.p) if (!B.p.some(x => x.id === v.id)) await uno(db('personas?select=id&id=eq.' + v.id, 'DELETE', undefined, 'return=representation'));
      for (const v of A.grupos) if (!B.grupos.some(x => x.id === v.id)) await uno(db('grupos?select=id&id=eq.' + v.id, 'DELETE', undefined, 'return=representation'));
    },
    miembro: (id, c) => uno(db('miembros?select=id&id=eq.' + id, 'PATCH', c, 'return=representation')),
    pasarPersonas: (de, a) => db('personas?resp=eq.' + de, 'PATCH', { resp: a }, 'return=minimal')
  };
  async function uno(pr) { const r = await pr; if (!r.length) throw falla('No tienes permiso para hacer ese cambio.', 'permiso'); return r }
})();

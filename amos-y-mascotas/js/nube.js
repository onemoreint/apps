/* Conexión real: Supabase. Cliente = enlace secreto; equipo = sesión con clave. */
AYM.nube = function (sb, token) {
  const oy = []; let t; const avisar = () => { clearTimeout(t); t = setTimeout(() => oy.forEach(o => o()), 150); };
  const abrir = async () => { if (!token) await sb.realtime.setAuth(); let ya = false;
    sb.channel(token ? 'c:' + token : 'equipo', {config:{private: !token}}).on('broadcast', {event:'cambio'}, avisar).subscribe(s => { if (s === 'SUBSCRIBED') { if (ya) avisar(); ya = true; } }); };
  abrir(); document.addEventListener('visibilitychange', () => { if (!document.hidden) avisar(); }); addEventListener('online', avisar);
  return { suscribir: cb => oy.push(cb), async llamar(fn, a) { const {data, error} = await sb.rpc(fn, token ? {...a, t: token} : a);
    if (error) throw Error(error.code === 'P0001' ? error.message : navigator.onLine === false ? 'Sin conexión. Inténtalo cuando vuelva la señal' : 'No se pudo completar. Inténtalo de nuevo'); return data; } };
};

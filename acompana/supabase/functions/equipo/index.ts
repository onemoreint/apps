// Acompaña · crea la cuenta de un servidor invitado o cambia su clave con un enlace de un solo uso.
// Se despliega con verify_jwt = false: la autorización es el código, que solo genera un administrador.
const URL_ = Deno.env.get("SUPABASE_URL")!;
const KEY = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
const H = { "Access-Control-Allow-Origin": "*", "Access-Control-Allow-Headers": "authorization, apikey, content-type", "Content-Type": "application/json" };
const sale = (x: unknown, s = 200) => new Response(JSON.stringify(x), { status: s, headers: H });
const api = (ruta: string, metodo: string, cuerpo?: unknown) =>
  fetch(URL_ + ruta, { method: metodo, headers: { apikey: KEY, Authorization: "Bearer " + KEY, "Content-Type": "application/json" }, body: cuerpo ? JSON.stringify(cuerpo) : undefined });

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") return new Response(null, { headers: H });
  if (req.method !== "POST") return sale({ error: "Método no permitido" }, 405);
  try {
    const b = await req.json();
    const codigo = String(b.codigo ?? "");
    if (!/^[0-9a-f]{64}$/.test(codigo)) return sale({ error: "El enlace no es válido" }, 400);
    const r = await api("/rest/v1/rpc/srv_mirar", "POST", { p_codigo: codigo });
    if (!r.ok) throw new Error("srv_mirar " + r.status);
    const inv = await r.json();
    if (!inv) return sale({ error: "El enlace venció o ya se usó. Pide uno nuevo." }, 410);
    if (b.accion === "mirar") return sale({ tipo: inv.tipo, nombre: inv.nombre, iglesia: inv.iglesia });

    const clave = String(b.clave ?? "");
    if (clave.length < 8 || clave.length > 72) return sale({ error: "La clave debe tener al menos 8 caracteres" }, 400);
    const usar = async (id: string) => (await (await api("/rest/v1/rpc/srv_usar", "POST", { p_codigo: codigo, p_user: id })).json()) === true;

    if (inv.tipo === "clave") {
      if (!(await usar(inv.user_id))) return sale({ error: "El enlace ya se usó. Pide uno nuevo." }, 410);
      const u = await api("/auth/v1/admin/users/" + inv.user_id, "PUT", { password: clave });
      if (!u.ok) return sale({ error: "No se aceptó esa clave. Pide otro enlace y usa una más segura." }, 400);
      return sale({ ok: true, correo: (await u.json()).email });
    }
    const correo = String(b.correo ?? "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) return sale({ error: "Revisa el correo" }, 400);
    const u = await api("/auth/v1/admin/users", "POST", { email: correo, password: clave, email_confirm: true });
    if (!u.ok) return sale({ error: u.status === 422 ? "Ese correo ya tiene cuenta o la clave es muy débil. Prueba con otro correo u otra clave." : "No se pudo crear la cuenta" }, 400);
    const id = (await u.json()).id;
    if (!(await usar(id))) {
      await api("/auth/v1/admin/users/" + id, "DELETE");
      return sale({ error: "El enlace ya se usó. Pide uno nuevo." }, 410);
    }
    return sale({ ok: true, correo });
  } catch (e) {
    console.error(e);
    return sale({ error: "Algo falló. Inténtalo de nuevo." }, 500);
  }
});

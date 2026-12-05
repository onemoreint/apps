// Activar licencia o pedir una demo de 7, 12 o 21 días.
import * as estado from '../estado.js';
import { $, toast, datosForm } from '../util.js';
import { VENDEDOR, ir } from '../comun.js';
import { extraer } from '../licencia.js';

export async function render(main, { q }) {
  main.innerHTML = `
  <section class="activar">
    <div class="activar-marca"><img src="icons/icon.svg" alt=""><div><h1>SONRISA SMART CO</h1><p>Software para consultorios odontológicos</p></div></div>

    <div class="tarjeta">
      <h2>Prueba gratis</h2>
      <p class="muted">Elige cuántos días quieres probarla y te enviamos tu licencia demo por WhatsApp. Tiene todas las funciones.</p>
      <form id="f-demo" class="grid2">
        <label>Tu nombre<input name="nombre" required maxlength="60" placeholder="Ej: Dra. Laura Gómez"></label>
        <label>Consultorio o clínica<input name="clinica" required maxlength="60" placeholder="Ej: Sonríe Dental"></label>
        <label>Ciudad<input name="ciudad" maxlength="40" placeholder="Ej: Medellín"></label>
        <fieldset class="dias"><legend>Días de demo</legend>
          ${[7, 12, 21].map((d, i) => `<label class="chip"><input type="radio" name="dias" value="${d}" ${i === 0 ? 'checked' : ''}><span>${d} días</span></label>`).join('')}
        </fieldset>
        <button class="btn verde ancho">Pedir mi demo por WhatsApp</button>
      </form>
    </div>

    <div class="tarjeta">
      <h2>Ya tengo una licencia</h2>
      <p class="muted">Pega el código que te llegó (empieza por <span class="mono">SS1.</span>) o abre directamente el enlace de activación.</p>
      <form id="f-activar">
        <textarea name="codigo" rows="3" required placeholder="SS1.…" class="mono"></textarea>
        <button class="btn ancho">Activar</button>
      </form>
      <p id="msg" class="oculto"></p>
    </div>

    <p class="centro"><a href="#/inicio">Explorar la app sin licencia (solo lectura)</a> · <a href="index.html">Ver planes y precios</a></p>
  </section>`;

  $('#f-demo').onsubmit = e => {
    e.preventDefault();
    const d = datosForm(e.target);
    const texto = `Hola, quiero probar SONRISA SMART CO.\n\nNombre: ${d.nombre}\nConsultorio: ${d.clinica}${d.ciudad ? '\nCiudad: ' + d.ciudad : ''}\nDemo de: ${d.dias} días`;
    window.open(`https://wa.me/${VENDEDOR.whatsapp}?text=${encodeURIComponent(texto)}`, '_blank', 'noopener');
  };

  const intentarActivar = async codigo => {
    const msg = $('#msg');
    try {
      const e = await estado.activar(codigo);
      dispatchEvent(new Event('licencia:cambio'));
      toast(`Licencia activada: ${e.tipo.nombre} · plan ${e.plan.nombre}`);
      ir('#/inicio');
    } catch (err) {
      msg.textContent = err.message;
      msg.className = 'alerta-caja';
    }
  };

  $('#f-activar').onsubmit = e => { e.preventDefault(); intentarActivar(e.target.codigo.value); };

  // Enlace de activación: #/activar?l=SS1....
  const codigo = extraer(q.l || '');
  if (codigo) { $('#f-activar').codigo.value = codigo; intentarActivar(codigo); }
  else if (q.l) { const m = $('#msg'); m.textContent = 'El enlace no trae una licencia completa. Pega el código a mano.'; m.className = 'alerta-caja'; }
}

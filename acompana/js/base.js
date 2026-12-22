// Textos y valores de fábrica. Todo se puede cambiar en Ajustes, por iglesia.
const BASE = {
  etapas: [['primera','Primera visita'],['contactado','Contactado'],['volvio','Volvió'],['grupo','En un grupo'],['discipulado','Discipulado'],['integrado','Integrado']].map(([id,n])=>({id,n})),
  fijas: ['primera','contactado','volvio','grupo'],
  pasos: [
    {k:'m1',d:1,on:true,n:'Mensaje de bienvenida',m:'Hola, {nombre}. Soy {servidor}, de {iglesia}. Nos alegró mucho conocerte. ¿Cómo te sentiste con nosotros?'},
    {k:'ll',d:3,on:true,n:'Llamada para escuchar',m:'Hola, {nombre}. Soy {servidor}, de {iglesia}. ¿A qué hora te queda bien una llamada corta? Quiero saber cómo estás.'},
    {k:'inv',d:6,on:true,n:'Invitación al domingo',m:'Hola, {nombre}. Este domingo a las 10 a. m. nos reunimos de nuevo y me gustaría verte. Si vienes, te espero en la entrada. {servidor}'},
    {k:'gr',d:12,on:true,n:'Invitación a un grupo',m:'Hola, {nombre}. Tenemos grupos pequeños en casas durante la semana. ¿Te cuento cuál queda más cerca de ti? {servidor}'},
    {k:'mes',d:30,on:true,n:'Conversación del primer mes',m:'Hola, {nombre}. Ya pasó un mes desde tu primera visita. ¿Cómo has estado y en qué te podemos acompañar? {servidor}'}],
  menor: 'Hola, {acudiente}. Soy {servidor}, de {iglesia}. Gracias por permitir que {nombre} nos acompañara. Quedo a tu disposición para cualquier pregunta.',
  vias: ['Lo invitó alguien','Instagram','Pasó por el lugar','Evento especial','Otra'],
  sinVenir: 14, repartir: 'true', qr: 'true', oraCoord: 'false', saludoQr: 'Nos alegra que estés aquí. Déjanos tus datos y alguien del equipo te escribirá esta semana.'
};
const EDADES = ['18 a 25','26 a 40','41 a 60','Más de 60','Menor de 18'];
const autoriza = (igl, menor) => `${menor?'Como acudiente, autorizo':'Autorizo'} a ${igl} a guardar estos datos para acompañamiento y contacto. Sé que revelan una convicción religiosa, que son datos sensibles, que no es obligatorio darlos y que puedo pedir que se consulten, corrijan o borren.`;
const conBase = c => ({...structuredClone(BASE), ...(c||{})});
const $ = s => document.querySelector(s), E = s => String(s??'').replace(/[&<>"']/g, c => '&#'+c.charCodeAt(0)+';');
const iso = d => d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const D = s => { const [a,b,c] = s.split('-').map(Number); return new Date(a,b-1,c) };
const hoy = () => iso(new Date()), mas = (s,n) => { const d = D(s); d.setDate(d.getDate()+n); return iso(d) }, dif = (a,b) => Math.round((D(a)-D(b))/864e5);
const dom = () => mas(hoy(), -new Date().getDay()), fe = s => s ? D(s).toLocaleDateString('es-CO',{weekday:'short',day:'numeric',month:'short'}) : '';
const digitos = t => String(t||'').replace(/\D/g,'');

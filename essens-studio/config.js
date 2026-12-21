/* ESSENS STUDIO — datos del negocio (panel, portal y tarjeta los leen de aquí).
   Los marcados con (*) vienen de ejemplo: cámbialos por los reales de Pedro.
   Si Pedro ya abrió su panel, allí se cambian desde "Más". */
window.HSB = {
  negocio: 'Essens Studio',
  lema: 'Barber Shop & Hair Salon',
  ciudad: 'La Estrella, Antioquia',
  barbero: 'Pedro Espinosa',
  whatsapp: '3196382616',
  instagram: 'home_servicebarber',
  correo: 'homeservicebarberoficial@gmail.com',

  // (*) Servicios y precios FICTICIOS. Al poner los reales, cambia preciosDeEjemplo a false
  preciosDeEjemplo: true,
  servicios: [
    { id: 's1', name: 'Corte clásico', desc: 'Tijera o máquina, con acabado y peinado.', price: 35000, duration: 45, active: true },
    { id: 's2', name: 'Degradado', desc: 'Fade bajo, medio o alto con contornos.', price: 40000, duration: 45, active: true },
    { id: 's3', name: 'Corte + barba', desc: 'Corte completo y barba perfilada.', price: 55000, duration: 60, active: true },
    { id: 's4', name: 'Barba', desc: 'Perfilado con navaja y toalla caliente.', price: 25000, duration: 30, active: true },
    { id: 's5', name: 'Corte niño', desc: 'Para menores de 12 años.', price: 30000, duration: 40, active: true },
    { id: 's6', name: 'Papá e hijo', desc: 'Dos cortes en la misma visita.', price: 60000, duration: 90, active: true },
    { id: 's7', name: 'Cejas', desc: 'Perfilado de cejas.', price: 12000, duration: 15, active: true },
    { id: 's8', group: 'Peluquería', name: 'Ácido hialurónico', desc: 'Hidratación del cabello: aporta brillo, baja el frizz y da suavidad.', price: 120000, duration: 90, active: true },
    { id: 's9', group: 'Peluquería', name: 'Colágeno', desc: 'Hidratación del cabello: reduce volumen, puntas hidratadas y mayor elasticidad.', price: 140000, duration: 120, active: true }
  ],
  // (*) Horario. Días: 0 domingo … 6 sábado
  horario: { dias: [0, 1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '18:00', descansoDesde: '13:00', descansoHasta: '14:00' },
  // (*) Horario especial de la noche con recargo
  especial: { on: true, until: '22:00', surcharge: 10000 },
  // Pago y anticipo: apagados hasta tener los datos de Pedro
  pago: { on: false, key: '', bank: '', type: 'Ahorros', account: '', holder: 'Pedro Espinosa' },
  anticipo: { on: false, amount: 15000, holdMin: 60 }
};

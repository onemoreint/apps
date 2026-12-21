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

  // Barbería (s1 a s7): precios reales. (*) Peluquería (s8 y s9): precios de EJEMPLO; al poner los reales, cambia preciosDeEjemplo a false
  // consultar: true = el precio varía según el largo del cabello; el portal muestra el botón "Consultar precio"
  preciosDeEjemplo: true,
  servicios: [
    { id: 's1', name: 'Corte clásico', desc: 'Tijera o máquina, con acabado y peinado.', price: 20000, duration: 45, active: true },
    { id: 's2', name: 'Degradado', desc: 'Fade bajo, medio o alto con contornos.', price: 25000, duration: 45, active: true },
    { id: 's3', name: 'Corte + barba', desc: 'Corte completo y barba perfilada.', price: 30000, duration: 60, active: true },
    { id: 's4', name: 'Barba', desc: 'Perfilado con navaja y toalla caliente.', price: 15000, duration: 30, active: true },
    { id: 's5', name: 'Corte niño', desc: 'Para menores de 12 años.', price: 25000, duration: 40, active: true },
    { id: 's6', name: 'Papá e hijo', desc: 'Dos cortes en la misma visita.', price: 40000, duration: 90, active: true },
    { id: 's7', name: 'Cejas', desc: 'Perfilado de cejas.', price: 10000, duration: 15, active: true },
    { id: 's8', group: 'Peluquería', name: 'Ácido hialurónico', desc: 'Hidratación del cabello: aporta brillo, baja el frizz y da suavidad.', price: 120000, duration: 90, active: true },
    { id: 's9', group: 'Peluquería', name: 'Colágeno', desc: 'Hidratación del cabello: reduce volumen, puntas hidratadas y mayor elasticidad.', price: 140000, duration: 120, active: true },
    { id: 's10', group: 'Peluquería', name: 'Corte de flequillo', desc: 'Corte y perfilado del flequillo.', price: 0, consultar: true, duration: 15, active: true },
    { id: 's11', group: 'Peluquería', name: 'Lavado', desc: 'Lavado y secado del cabello.', price: 0, consultar: true, duration: 30, active: true },
    { id: 's12', group: 'Peluquería', name: 'Planchado', desc: 'Planchado del cabello con protector térmico.', price: 0, consultar: true, duration: 45, active: true },
    { id: 's13', group: 'Peluquería', name: 'Reflejos', desc: 'Reflejos para dar luz al cabello.', price: 0, consultar: true, duration: 120, active: true },
    { id: 's14', group: 'Peluquería', name: 'Mechas', desc: 'Mechas con el tono que elijas.', price: 0, consultar: true, duration: 150, active: true },
    { id: 's15', group: 'Peluquería', name: 'Alisado', desc: 'Alisado del cabello.', price: 0, consultar: true, duration: 180, active: true },
    { id: 's16', group: 'Peluquería', name: 'Nanoplastia', desc: 'Alisado con nanoplastia.', price: 0, consultar: true, duration: 180, active: true },
    { id: 's17', group: 'Peluquería', name: 'Keratina', desc: 'Tratamiento de keratina.', price: 0, consultar: true, duration: 180, active: true },
    { id: 's18', group: 'Peluquería', name: 'Hidratación', desc: 'Hidratación profunda del cabello.', price: 0, consultar: true, duration: 60, active: true }
  ],
  // Turnos de 1 hora: 9, 10, 11, 12 · descanso 1 a 2 · 2, 3, 4, 5, 6 (último termina a las 7). (*) Días: 0 domingo … 6 sábado
  horario: { dias: [0, 1, 2, 3, 4, 5, 6], abre: '09:00', cierra: '19:00', descansoDesde: '13:00', descansoHasta: '14:00' },
  // Horario especial de la noche con recargo: apagado
  especial: { on: false, until: '22:00', surcharge: 10000 },
  // Pago y anticipo: apagados hasta tener los datos de Pedro
  pago: { on: false, key: '', bank: '', type: 'Ahorros', account: '', holder: 'Pedro Espinosa' },
  anticipo: { on: false, amount: 15000, holdMin: 60 }
};

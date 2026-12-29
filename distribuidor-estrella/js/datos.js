/* Datos de la demo. Los productos y precios son EJEMPLOS, no los del negocio. */
window.NEGOCIO = {
  nombre: "Distribuidor de la Estrella",
  direccion: "Cra. 60 # 80 Sur 84, parque principal de La Estrella",
  /* Mientras sea propuesta, los pedidos llegan a José Lugo (JC Soluciones), no al negocio. */
  whatsapp: "573126387467"
};
window.CATEGORIAS = [
  { id: "des", nombre: "Desechables" },
  { id: "car", nombre: "Carnes frías" },
  { id: "cer", nombre: "Cervezas", adultos: true },
  { id: "gas", nombre: "Gaseosas" },
  { id: "lic", nombre: "Licores", adultos: true },
  { id: "ins", nombre: "Insumos" }
];
/* p: [presentación, unidades que trae, precio, ¿es caja?] */
window.PRODUCTOS = [
  ["vaso7","des","Vaso plástico 7 oz",[["Paquete x 50",50,3200],["Caja x 1.000",1000,58000,1]]],
  ["cafe","des","Vaso para café con tapa",[["Paquete x 25",25,14500],["Caja x 500",500,268000,1]]],
  ["kraft","des","Vaso kraft 8 oz",[["Paquete x 50",50,12500],["Caja x 1.000",1000,232000,1]]],
  ["serv","des","Servilleta blanca",[["Paquete x 300",300,4200],["Caja x 24 paquetes",7200,92000,1]]],
  ["tenedor","des","Cubiertos de madera",[["Paquete x 100",100,8900],["Caja x 1.000",1000,82000,1]]],
  ["pitillo","des","Pitillo de papel",[["Paquete x 100",100,4500],["Caja x 2.000",2000,82000,1]]],
  ["bolsa","des","Bolsa de papel kraft para domicilio",[["Paquete x 100",100,16500],["Caja x 500",500,76000,1]]],
  ["guante","des","Guantes de nitrilo",[["Caja x 100",100,24000],["Cartón x 10 cajas",1000,225000,1]]],

  ["salchi","car","Salchicha para perro",[["Paquete x 20",20,17500],["Caja x 10 paquetes",200,168000,1]]],
  ["carneh","car","Carne de hamburguesa 120 g",[["Paquete x 10",10,24500],["Caja x 8 paquetes",80,188000,1]]],
  ["tocineta","car","Tocineta ahumada tajada",[["Paquete 500 g",0,21000],["Paquete 1 kg",0,39500]]],
  ["jamon","car","Jamón tajado",[["Paquete 500 g",0,12500],["Paquete 1 kg",0,23800]]],
  ["chorizo","car","Chorizo para asar",[["Paquete x 10",10,16800],["Caja x 8 paquetes",80,128000,1]]],
  ["queso","car","Queso en bloque",[["Libra",0,14500],["Bloque 2,5 kg",0,69000]]],

  ["poker","cer","Cerveza Poker 330 ml",[["Six pack",6,18600],["Caja x 30",30,88000,1]]],
  ["aguila","cer","Cerveza Águila Light 330 ml",[["Six pack",6,18600],["Caja x 30",30,88000,1]]],
  ["costena","cer","Cerveza Costeña 350 ml",[["Six pack",6,17400],["Caja x 30",30,82000,1]]],
  ["costenita","cer","Cerveza Costeñita 175 ml",[["Six pack",6,11400],["Caja x 38",38,68000,1]]],

  ["coke","gas","Coca-Cola Light lata 355 ml",[["Six pack",6,20400],["Paca x 24",24,78000,1]]],
  ["naranja","gas","Gaseosa naranja 591 ml",[["Unidad",1,4200],["Paca x 12",12,47000,1]]],
  ["aguas","gas","Agua con gas 600 ml",[["Unidad",1,2200],["Paca x 24",24,48000,1]]],

  ["guaro","lic","Aguardiente Antioqueño 1 L",[["Botella",1,62000],["Caja x 12",12,725000,1]]],
  ["ron","lic","Ron Zacapa XO 700 ml",[["Botella",1,590000],["Caja x 6",6,3450000,1]]],
  ["whisky","lic","Whisky Dewar's White Label",[["Botella",1,89000],["Caja x 12",12,1030000,1]]],
  ["vino","lic","Vino tinto 750 ml",[["Botella",1,38000],["Caja x 12",12,438000,1]]],

  ["panh","ins","Pan para hamburguesa",[["Paquete x 8",8,7800],["Canasta x 10 paquetes",80,74000,1]]],
  ["panp","ins","Pan para perro",[["Paquete x 10",10,7500],["Canasta x 10 paquetes",100,71000,1]]],
  ["papa","ins","Papa a la francesa",[["Bolsa 2,5 kg",0,24500],["Caja x 5 bolsas",0,118000,1]]],
  ["chips","ins","Papa en hojuela",[["Bolsa 1 kg",0,19800],["Caja x 6 bolsas",0,114000,1]]],
  ["tomate","ins","Salsa de tomate 1 L",[["Botella",1,15800],["Caja x 6",6,91000,1]]],
  ["mayo","ins","Mayonesa 1,4 L",[["Frasco",1,26500],["Caja x 6",6,152000,1]]],
  ["pina","ins","Dulce de piña",[["Frasco",1,13500],["Caja x 12",12,155000,1]]],
  ["aceite","ins","Aceite para freír",[["Botella 5 L",0,46500],["Caja x 4 botellas",0,181000,1]]]
].map(([id, cat, nombre, p]) => ({
  id, cat, nombre, foto: id,
  p: p.map(([n, u, precio, caja]) => ({ n, u, precio, caja: !!caja }))
}));
/* Listas por tipo de negocio: [producto, presentación, cantidad] */
window.LISTAS = [
  { id: "burger", nombre: "Hamburguesas", foto: "panh", items: [["panh",1,1],["carneh",1,1],["queso",1,1],["tocineta",1,1],["tomate",0,2],["bolsa",0,1],["serv",0,4]] },
  { id: "perros", nombre: "Perros", foto: "salchi", items: [["panp",1,1],["salchi",0,5],["queso",0,2],["chips",0,3],["pina",0,2],["tomate",0,2],["serv",0,4]] },
  { id: "salchi", nombre: "Salchipapas", foto: "papa", items: [["papa",1,1],["salchi",0,4],["tenedor",0,1],["aceite",0,2],["mayo",0,2],["serv",0,3]] },
  { id: "cafe", nombre: "Cafetería", foto: "cafe", items: [["cafe",0,4],["kraft",0,2],["serv",0,3],["jamon",1,1],["queso",0,2],["aguas",1,1]] }
];

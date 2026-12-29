/* Datos de la demo. Los productos y precios son EJEMPLOS, no los del negocio. */
window.NEGOCIO = {
  nombre: "Distribuidor de la Estrella",
  direccion: "Cra. 60 # 80 Sur 84, parque principal de La Estrella",
  /* Mientras sea propuesta, los pedidos llegan a José Lugo (JC Soluciones), no al negocio. */
  whatsapp: "573126387467"
};
window.CATEGORIAS = [
  { id: "des", nombre: "Desechables", color: "#D9A45F" },
  { id: "car", nombre: "Carnes frías", color: "#D9695C" },
  { id: "cer", nombre: "Cervezas", color: "#F7C81C", adultos: true },
  { id: "gas", nombre: "Gaseosas", color: "#4E8FD0" },
  { id: "lic", nombre: "Licores", color: "#4F9A6B", adultos: true },
  { id: "ins", nombre: "Insumos", color: "#E58A3A" }
];
/* p: [presentación, unidades que trae, precio, ¿es caja?] */
window.PRODUCTOS = [
  ["vaso7","des","Vaso plástico 7 oz","vaso",{c:"#DCE8F7"},[["Paquete x 50",50,3200],["Caja x 1.000",1000,58000,1]]],
  ["vaso12","des","Vaso plástico 12 oz","vaso",{c:"#DCE8F7",alto:1},[["Paquete x 50",50,5800],["Caja x 1.000",1000,108000,1]]],
  ["cafe","des","Vaso de cartón para café 8 oz","vaso",{c:"#C99A5B",faja:"#8A5E2B"},[["Paquete x 50",50,9500],["Caja x 1.000",1000,178000,1]]],
  ["cajah","des","Caja para hamburguesa","cajita",{},[["Paquete x 50",50,14500],["Caja x 500",500,135000,1]]],
  ["bandeja","des","Bandeja de cartón para perro","bandeja",{},[["Paquete x 100",100,9500],["Caja x 1.000",1000,88000,1]]],
  ["cono","des","Vaso para papas y salchipapa","papas",{vacio:1},[["Paquete x 50",50,11000],["Caja x 500",500,99000,1]]],
  ["serv","des","Servilleta blanca","servilleta",{},[["Paquete x 300",300,4200],["Caja x 24 paquetes",7200,92000,1]]],
  ["tenedor","des","Tenedor de madera","tenedor",{},[["Paquete x 100",100,8900],["Caja x 1.000",1000,82000,1]]],
  ["pitillo","des","Pitillo de papel","pitillo",{},[["Paquete x 100",100,4500],["Caja x 2.000",2000,82000,1]]],
  ["bolsa","des","Bolsa de papel kraft para domicilio","bolsa",{c:"#C99A5B"},[["Paquete x 100",100,16500],["Caja x 500",500,76000,1]]],
  ["guante","des","Guantes de nitrilo","caja",{c:"#4E8FD0",t:"100"},[["Caja x 100",100,24000],["Cartón x 10 cajas",1000,225000,1]]],

  ["salchi","car","Salchicha para perro","salchicha",{},[["Paquete x 20",20,17500],["Caja x 10 paquetes",200,168000,1]]],
  ["carneh","car","Carne de hamburguesa 120 g","carne",{},[["Paquete x 10",10,24500],["Caja x 8 paquetes",80,188000,1]]],
  ["tocineta","car","Tocineta ahumada tajada","tocineta",{},[["Paquete 500 g",0,21000],["Paquete 1 kg",0,39500]]],
  ["jamon","car","Jamón tajado","jamon",{},[["Paquete 500 g",0,12500],["Paquete 1 kg",0,23800]]],
  ["chorizo","car","Chorizo para asar","salchicha",{c:"#A5402F"},[["Paquete x 10",10,16800],["Caja x 8 paquetes",80,128000,1]]],
  ["queso","car","Queso mozzarella tajado","queso",{},[["Paquete 500 g",0,16500],["Paquete 2,5 kg",0,78000]]],

  ["crubia","cer","Cerveza rubia en lata 330 ml","lata",{c:"#F7C81C"},[["Six pack",6,17400],["Caja x 24",24,66000,1]]],
  ["croja","cer","Cerveza roja en lata 330 ml","lata",{c:"#C8372D"},[["Six pack",6,20400],["Caja x 24",24,78000,1]]],
  ["cnegra","cer","Cerveza negra en botella 330 ml","botella",{c:"#5B3A1E",e:"#F4E7CC"},[["Six pack",6,22800],["Caja x 24",24,88000,1]]],
  ["cligera","cer","Cerveza ligera en botella 330 ml","botella",{c:"#4F9A6B",e:"#FFFFFF"},[["Six pack",6,18600],["Caja x 24",24,71000,1]]],

  ["cola15","gas","Gaseosa cola 1,5 L","pet",{c:"#4A2A20",e:"#C8372D"},[["Unidad",1,6200],["Paca x 12",12,70000,1]]],
  ["cola400","gas","Gaseosa cola 400 ml","pet",{c:"#4A2A20",e:"#C8372D",peq:1},[["Unidad",1,2900],["Paca x 12",12,32000,1]]],
  ["manzana","gas","Gaseosa manzana 1,5 L","pet",{c:"#E88C9C",e:"#FFFFFF"},[["Unidad",1,5600],["Paca x 12",12,63000,1]]],
  ["naranja","gas","Gaseosa naranja 400 ml","pet",{c:"#F08A24",e:"#FFFFFF",peq:1},[["Unidad",1,2700],["Paca x 12",12,30000,1]]],
  ["agua","gas","Agua sin gas 600 ml","pet",{c:"#BFDDF3",e:"#2C5FA8",peq:1},[["Unidad",1,1900],["Paca x 24",24,41000,1]]],
  ["te","gas","Té frío limón 400 ml","pet",{c:"#D49A3A",e:"#F7E04B",peq:1},[["Unidad",1,2800],["Paca x 12",12,31000,1]]],

  ["guaro","lic","Aguardiente 750 ml","licor",{c:"#D6E8F5",e:"#1E5AA8"},[["Botella",1,48000],["Caja x 12",12,560000,1]]],
  ["guarom","lic","Aguardiente 375 ml","licor",{c:"#D6E8F5",e:"#1E5AA8",peq:1},[["Media",1,27000],["Caja x 24",24,630000,1]]],
  ["ron","lic","Ron añejo 750 ml","licor",{c:"#8A4A1C",e:"#F4E7CC"},[["Botella",1,56000],["Caja x 12",12,650000,1]]],
  ["whisky","lic","Whisky 750 ml","licor",{c:"#C47A22",e:"#1A2160",ancho:1},[["Botella",1,92000],["Caja x 12",12,1070000,1]]],
  ["vino","lic","Vino tinto 750 ml","vino",{},[["Botella",1,34000],["Caja x 12",12,396000,1]]],

  ["panh","ins","Pan para hamburguesa","pan",{},[["Paquete x 8",8,7800],["Canasta x 10 paquetes",80,74000,1]]],
  ["panp","ins","Pan para perro","panlargo",{},[["Paquete x 10",10,7500],["Canasta x 10 paquetes",100,71000,1]]],
  ["papa","ins","Papa a la francesa congelada","bolsa",{c:"#F7C81C",papa:1},[["Bolsa 2,5 kg",0,24500],["Caja x 5 bolsas",0,118000,1]]],
  ["ripio","ins","Papa ripio","bolsa",{c:"#E58A3A",papa:1},[["Bolsa 1 kg",0,17800],["Caja x 10 bolsas",0,170000,1]]],
  ["tomate","ins","Salsa de tomate","galon",{c:"#C8372D"},[["Galón 4 kg",0,23500],["Caja x 4 galones",0,90000,1]]],
  ["mayo","ins","Mayonesa","galon",{c:"#F6EDCF"},[["Galón 4 kg",0,36000],["Caja x 4 galones",0,139000,1]]],
  ["pina","ins","Salsa de piña","galon",{c:"#F2B51D"},[["Galón 4 kg",0,27500],["Caja x 4 galones",0,106000,1]]],
  ["aceite","ins","Aceite para freír","galon",{c:"#F0CB4A",claro:1},[["Botella 3 L",0,28500],["Bidón 20 L",0,176000,1]]]
].map(([id, cat, nombre, dibujo, op, p]) => ({
  id, cat, nombre, dibujo, op,
  p: p.map(([n, u, precio, caja]) => ({ n, u, precio, caja: !!caja }))
}));
/* Listas por tipo de negocio: [producto, presentación, cantidad] */
window.LISTAS = [
  { id: "burger", nombre: "Hamburguesas", dibujo: "burger", items: [["panh",1,1],["carneh",1,1],["queso",1,1],["tocineta",1,1],["cajah",0,2],["tomate",0,1],["serv",0,4]] },
  { id: "perros", nombre: "Perros", dibujo: "perro", items: [["panp",1,1],["salchi",0,5],["queso",0,2],["ripio",0,3],["bandeja",0,1],["pina",0,1],["serv",0,4]] },
  { id: "salchi", nombre: "Salchipapas", dibujo: "papas", items: [["papa",1,1],["salchi",0,4],["cono",0,2],["tenedor",0,1],["aceite",1,1],["mayo",0,1]] },
  { id: "cafe", nombre: "Cafetería", dibujo: "cafe", items: [["cafe",0,4],["serv",0,3],["jamon",1,1],["queso",0,2],["agua",1,1],["te",1,1]] }
];

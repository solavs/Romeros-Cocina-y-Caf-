/* Menú de MUESTRA para la vista previa: se reemplaza por el menú real de Romeros.
   Cada platillo: id único, nombre y descripción en ES/EN, precio en dólares. */
window.MENU = [
  {
    id: "desayunos",
    es: "Desayunos", en: "Breakfast",
    photos: [
      { src: "photo-f162871405", w: 960, h: 960, es: "Desayuno con huevos, casamiento, plátano frito, crema y café", en: "Breakfast plate with eggs, rice and beans, fried plantain, cream and coffee" },
      { src: "photo-f1334479", w: 960, h: 540, es: "Plátanos friéndose en el sartén", en: "Plantains frying in a pan" }
    ],
    items: [
      { id: "d1", price: 4.5, es: ["Desayuno típico", "Huevos al gusto, frijoles fritos, plátano frito, queso fresco, crema y tortillas."], en: ["Traditional breakfast", "Eggs your way, refried beans, fried plantain, fresh cheese, cream and tortillas."] },
      { id: "d2", price: 5.0, es: ["Huevos rancheros", "Bañados en salsa de tomate, con casamiento, queso duro y aguacate."], en: ["Ranchero eggs", "Topped with tomato sauce, with rice and beans, aged cheese and avocado."] },
      { id: "d3", price: 6.0, es: ["Desayuno de montaña", "Chorizo asado, huevo estrellado, casamiento, plátano y café de olla."], en: ["Mountain breakfast", "Grilled chorizo, fried egg, rice and beans, plantain and pot-brewed coffee."] },
      { id: "d4", price: 3.25, es: ["Plátanos fritos con crema", "Con frijoles volteados y tortillas recién hechas."], en: ["Fried plantains with cream", "With refried beans and fresh tortillas."] },
      { id: "d5", price: 3.75, es: ["Panqueques", "Tres panqueques con miel y fruta de temporada."], en: ["Pancakes", "Three pancakes with honey and seasonal fruit."] }
    ]
  },
  {
    id: "almuerzos",
    es: "Almuerzos", en: "Lunch",
    photos: [
      { src: "photo-f103534120", w: 960, h: 720, es: "Plato de almuerzo con arroz, plátano y crema", en: "Lunch plate with rice, plantain and cream" },
      { src: "photo-f4146460", w: 960, h: 638, es: "Chorizos asados con limón", en: "Grilled sausages with lime" }
    ],
    items: [
      { id: "a1", price: 6.5, es: ["Pollo guisado", "Con arroz, ensalada fresca y tortillas."], en: ["Chicken stew", "With rice, fresh salad and tortillas."] },
      { id: "a2", price: 8.5, es: ["Carne asada", "Con chirmol, casamiento, aguacate y tortillas."], en: ["Grilled steak", "With tomato salsa, rice and beans, avocado and tortillas."] },
      { id: "a3", price: 7.5, es: ["Sopa de gallina india", "Con verduras, arroz y tortillas a mano."], en: ["Free-range hen soup", "With vegetables, rice and handmade tortillas."] },
      { id: "a4", price: 7.0, es: ["Lomo de cerdo en salsa", "Con papas doradas, arroz y ensalada."], en: ["Pork loin in sauce", "With golden potatoes, rice and salad."] },
      { id: "a5", price: 9.5, es: ["Pescado frito", "Pescado entero con arroz, ensalada y tostones."], en: ["Fried fish", "Whole fish with rice, salad and plantain chips."] }
    ]
  },
  {
    id: "cenas",
    es: "Cenas", en: "Dinner",
    photos: [
      { src: "photo-f23648248", w: 960, h: 640, es: "Pupusas recién salidas del comal", en: "Pupusas fresh off the griddle" },
      { src: "photo-f48544179", w: 960, h: 720, es: "Pupusas con curtido y salsa de tomate", en: "Pupusas with curtido and tomato sauce" }
    ],
    items: [
      { id: "c1", price: 3.0, es: ["Pupusas revueltas (3)", "Chicharrón, frijol y queso, con curtido y salsa."], en: ["Pupusas revueltas (3)", "Pork, bean and cheese, with curtido slaw and salsa."] },
      { id: "c2", price: 3.25, es: ["Pupusas de queso con loroco (3)", "Con curtido y salsa de tomate."], en: ["Cheese and loroco pupusas (3)", "With curtido slaw and tomato salsa."] },
      { id: "c3", price: 3.0, es: ["Tamales de pollo (2)", "Masa suave envuelta en hoja de plátano."], en: ["Chicken tamales (2)", "Soft corn dough wrapped in banana leaf."] },
      { id: "c4", price: 4.0, es: ["Cena típica", "Frijoles, queso fresco, crema, plátano y tortillas."], en: ["Traditional supper", "Beans, fresh cheese, cream, plantain and tortillas."] },
      { id: "c5", price: 4.5, es: ["Panes con pollo", "Pollo en salsa criolla con berro, pepino y tomate."], en: ["Panes con pollo", "Chicken in creole sauce on bread with watercress, cucumber and tomato."] }
    ]
  },
  {
    id: "antojitos",
    es: "Antojitos", en: "Snacks",
    photos: [
      { src: "photo-f36888964", w: 960, h: 720, es: "Pastelitos dorados en un plato", en: "Golden pastries on a plate" },
      { src: "photo-f11540878", w: 960, h: 722, es: "Tostones de plátano", en: "Plantain chips" }
    ],
    items: [
      { id: "t1", price: 4.0, es: ["Yuca frita con chicharrón", "Con curtido y salsa de tomate."], en: ["Fried cassava with pork crackling", "With curtido slaw and tomato sauce."] },
      { id: "t2", price: 2.0, es: ["Empanadas de plátano (2)", "Rellenas de leche poleada o frijol."], en: ["Plantain empanadas (2)", "Filled with sweet custard or beans."] },
      { id: "t3", price: 2.5, es: ["Pastelitos de carne (4)", "Masa de maíz crujiente, con curtido."], en: ["Meat pastelitos (4)", "Crispy corn turnovers, with curtido."] },
      { id: "t4", price: 3.0, es: ["Enchiladas salvadoreñas (3)", "Tortilla tostada, frijol, huevo y queso."], en: ["Salvadoran enchiladas (3)", "Crisp tortilla, beans, egg and cheese."] },
      { id: "t5", price: 2.75, es: ["Tostones con chirmol", "Plátano verde frito y salsa fresca."], en: ["Tostones with salsa", "Fried green plantain with fresh salsa."] }
    ]
  },
  {
    id: "calientes",
    es: "Bebidas calientes", en: "Hot drinks",
    photos: [
      { src: "photo-f88133838", w: 960, h: 640, es: "Café con leche en vaso de vidrio", en: "Coffee with milk in a glass" },
      { src: "photo-f10056387", w: 960, h: 632, es: "Atol de elote", en: "Sweet corn atole" }
    ],
    items: [
      { id: "h1", price: 1.5, es: ["Café de olla", "Café de altura con canela y dulce de panela."], en: ["Pot-brewed coffee", "Highland coffee with cinnamon and raw cane sugar."] },
      { id: "h2", price: 1.5, es: ["Café americano", ""], en: ["Americano", ""] },
      { id: "h3", price: 2.0, es: ["Café con leche", ""], en: ["Coffee with milk", ""] },
      { id: "h4", price: 2.75, es: ["Capuchino", ""], en: ["Cappuccino", ""] },
      { id: "h5", price: 2.25, es: ["Chocolate de tablilla", "Chocolate de cacao en agua o leche."], en: ["Hot chocolate", "Stone-ground cacao, with water or milk."] },
      { id: "h6", price: 1.75, es: ["Atol de elote", "Maíz tierno, canela y un toque de sal."], en: ["Sweet corn atole", "Fresh corn, cinnamon and a pinch of salt."] }
    ]
  },
  {
    id: "frias",
    es: "Bebidas frías", en: "Cold drinks",
    photos: [
      { src: "photo-f76529447", w: 960, h: 960, es: "Vaso de horchata con hielo", en: "Glass of horchata over ice" },
      { src: "photo-f201072176", w: 960, h: 972, es: "Fresco natural en vaso", en: "Fresh fruit drink in a glass" }
    ],
    items: [
      { id: "b1", price: 1.5, es: ["Horchata", "De morro, bien fría."], en: ["Horchata", "Made with morro seeds, ice cold."] },
      { id: "b2", price: 1.75, es: ["Fresco de ensalada", "Piña, marañón, manzana y berro picado."], en: ["Fresco de ensalada", "Pineapple, cashew fruit, apple and chopped watercress."] },
      { id: "b3", price: 2.75, es: ["Licuado de banano o fresa", "Con leche o con agua."], en: ["Banana or strawberry smoothie", "With milk or water."] },
      { id: "b4", price: 2.75, es: ["Café frío", "Café de altura con hielo y leche."], en: ["Iced coffee", "Highland coffee over ice with milk."] },
      { id: "b5", price: 1.5, es: ["Fresco de tamarindo", ""], en: ["Tamarind drink", ""] },
      { id: "b6", price: 1.25, es: ["Gaseosa", ""], en: ["Soda", ""] }
    ]
  }
];

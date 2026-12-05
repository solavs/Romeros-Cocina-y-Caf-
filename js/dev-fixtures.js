/* SOLO DESARROLLO (break-ui): se carga únicamente con ?data=worst|empty|one en la URL.
   Datos del peor caso realista para el menú y el carrito. */
(function () {
  var mode = (location.search.match(/[?&]data=(\w+)/) || [])[1];
  var base = window.MENU || [];
  var fixtures = {
    demo: base,
    empty: [],
    one: [{ id: "unico", es: "Desayunos", en: "Breakfast", photos: [], items: [
      { id: "u1", price: 1, es: ["Café", ""], en: ["Coffee", ""] }
    ] }],
    worst: [
      { id: "w1", es: "Especialidades de la casa para compartir en familia", en: "House specialities to share with the whole family",
        photos: [{ src: "photo-f162871405", w: 960, h: 960, es: "Desayuno", en: "Breakfast" }, { src: "photo-no-existe", w: 960, h: 720, es: "Foto que falta", en: "Missing photo" }],
        items: [
          { id: "w1a", price: 1250, es: ["Parrillada familiar para 12 personas con carne asada, chorizo de Chalatenango, pollo y costillas", "Incluye casamiento, chirmol, guacamole, queso fresco, crema, plátanos, tortillas a mano y dos jarras de fresco de ensalada para toda la mesa."], en: ["Family grill platter for 12 with grilled steak, Chalatenango sausage, chicken and ribs", "Comes with rice and beans, salsa, guacamole, fresh cheese, cream, plantains, handmade tortillas and two jugs of fruit fresco for the table."] },
          { id: "w1b", price: 0.25, es: ["Té", ""], en: ["Tea", ""] },
          { id: "w1c", price: 4.5, es: ["Pupusas de chicharrón con queso, frijol y loroco (revueltas)", "Con curtido."], en: ["Pupusas filled with pork crackling, cheese, beans and loroco", "With curtido."] },
          { id: "w1d", price: 10, es: ["Sopa de pata", "Pata de res, panza, yuca, güisquil, elote, repollo y plátano, servida con limón, chile y tortillas. Solo los domingos, hasta agotar existencias."], en: ["Cow's foot soup", "Beef trotter, tripe, cassava, chayote, corn, cabbage and plantain, served with lime, chili and tortillas. Sundays only, while it lasts."] }
        ] },
      { id: "w2", es: "Cenas", en: "Dinner", photos: [], items: [] },
      { id: "w3", es: "Bebidas", en: "Drinks", items: [
        { id: "w3a", price: 2.5, es: ["Café", ""], en: ["Coffee", ""] }
      ] }
    ]
  };
  if (mode && fixtures[mode]) window.MENU = fixtures[mode];
  window.__DEV_DATA = mode;
})();

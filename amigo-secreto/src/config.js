/* Fixed addresses and storage keys. Change them here only. */

// Página de links (proyecto Mapagino). Los nombres van después de "#", así el servidor no los recibe.
var DEFAULT_BASE='https://demos.mapagino.com/amigo-secreto/ver/';
var APP_URL='https://demos.mapagino.com/amigo-secreto/';
// API: repo privado amigo-secreto-api.
// La misma dirección va en ver/ver.js y en el CSP (connect-src) de index.html y ver/index.html.
var API_URL='https://amigo-api.carrascomori-ginoluis.workers.dev';
// localStorage: la lista y el sorteo (KEY), la clave del organizador para la API (CLOUD_KEY).
var KEY='amigo-secreto-v1';
var CLOUD_KEY='amigo-secreto-api';

export {DEFAULT_BASE,APP_URL,API_URL,KEY,CLOUD_KEY};

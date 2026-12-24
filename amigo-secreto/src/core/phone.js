/* Phone numbers with a country code. Pure logic, no DOM. */

// Texto, no banderas: Windows muestra las banderas emoji como dos letras.
var COUNTRIES=[['51','Perú'],['54','Argentina'],['591','Bolivia'],['55','Brasil'],['56','Chile'],['57','Colombia'],
  ['506','Costa Rica'],['53','Cuba'],['593','Ecuador'],['503','El Salvador'],['34','España'],['1','Estados Unidos y Canadá'],
  ['502','Guatemala'],['504','Honduras'],['52','México'],['505','Nicaragua'],['507','Panamá'],['595','Paraguay'],
  ['598','Uruguay'],['58','Venezuela'],['49','Alemania'],['61','Australia'],['32','Bélgica'],['86','China'],
  ['33','Francia'],['39','Italia'],['81','Japón'],['31','Países Bajos'],['351','Portugal'],['44','Reino Unido'],['41','Suiza']];
var DEFAULT_CC='51';
function phoneDigits(s){return String(s||'').replace(/\D/g,'');}
// Teléfono válido: 8 a 15 dígitos (con código de país). Se ignoran +, espacios, guiones y paréntesis.
function phoneOk(s){var d=phoneDigits(s);return /^[\d\s()+.-]*$/.test(String(s||''))&&d.length>=8&&d.length<=15&&d[0]!=='0';}
function isCc(c){return COUNTRIES.some(function(x){return x[0]===c;});}
// Los números guardados ya traen el código de país: se busca el código más largo de la lista.
// cc '' = "Otro": la persona escribe el número entero, con código.
function splitPhone(s){
  var d=phoneDigits(s);
  if(!d) return {cc:DEFAULT_CC,local:''};
  for(var len=3;len>=1;len--){var c=d.slice(0,len);if(isCc(c)&&d.length>len) return {cc:c,local:d.slice(len)};}
  // Número corto sin código (guardado antes de esta versión): es un número de Perú.
  if(d.length<=9) return {cc:DEFAULT_CC,local:d};
  return {cc:'',local:d};
}
function joinPhone(cc,local){
  var d=phoneDigits(local);
  if(!d) return '';
  if(!cc) return '+'+d;
  d=d.replace(/^0+/,'');
  // La persona escribió el código otra vez (ej. 51987654321 con Perú elegido): no repetirlo.
  if(d.length>10&&d.indexOf(cc)===0) d=d.slice(cc.length);
  return '+'+cc+' '+d;
}

export {COUNTRIES,DEFAULT_CC,phoneDigits,phoneOk,splitPhone,joinPhone};

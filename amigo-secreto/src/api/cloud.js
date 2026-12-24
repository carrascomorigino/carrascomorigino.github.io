/* Wish lists: talk to the API (private repo amigo-secreto-api).
   A la API van nombres, teléfonos y SHA-256 del token de cada link.
   Nunca el token, el PIN ni quién le regala a quién. La clave del organizador queda en este navegador. */

import {state} from "../state.js";
import {API_URL,CLOUD_KEY} from "../config.js";

function cloudGet(){try{return JSON.parse(localStorage.getItem(CLOUD_KEY)||'null')||{};}catch(e){return {};}}
function cloudSet(c){try{localStorage.setItem(CLOUD_KEY,JSON.stringify(c));}catch(e){}}
function sha256hex(s){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){return [].map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});}
function api(path,body,key){
  var h={'Content-Type':'application/json'};if(key)h.Authorization=key;
  return fetch(API_URL+path,{method:'POST',headers:h,body:JSON.stringify(body)}).then(function(r){
    return r.json().catch(function(){return {};}).then(function(j){j.status=r.status;return j;});
  },function(){return {status:0,error:'network'};});
}
var API_ERR={network:'No hay conexión con el servidor. Intenta otra vez.',slow_down:'Demasiados intentos. Espera un rato.',
  app_limit:'La app llegó a su límite de uso. Intenta más tarde.',server:'El servidor no responde bien. Intenta más tarde.',locked:'Demasiados códigos equivocados. Espera 24 horas.',
  bad_code:'El código no es correcto.',code:'El código tiene 6 números.',same_name:'Hay dos personas con el mismo nombre. Cambia uno y sortea de nuevo.',
  link_taken:'Estos links ya están guardados con otro correo.',expired:'El servidor ya no guarda sorteos de esta temporada.',email:'Revisa el correo.'};
function apiMsg(r){return API_ERR[r.error]||'Algo falló ('+(r.error||r.status)+'). Intenta otra vez.';}
// Cambia con cada sorteo nuevo: así se sabe si falta guardar otra vez.
function drawSig(){return (state.links||[]).map(function(l){return l.token.slice(-6);}).join('');}
function cloudPeople(){
  return Promise.all(state.drawPeople.map(function(p,i){
    return sha256hex(state.links[i].token).then(function(h){return {name:p.name,phone:p.phone||'',tokenHash:h};});
  }));
}

export {cloudGet,cloudSet,api,apiMsg,drawSig,cloudPeople};

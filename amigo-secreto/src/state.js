/* The app state: the list, the modes and the last draw. Saved in localStorage.
   Other files read 'state' (a live binding). To replace the whole object, call setState(). */

import {KEY} from "./config.js";

function defaults(){
  // Elena0 Luis1 Marta2 Carlos3 Sofia4 Pedro5 Lucia6 Diego7
  var names=['Elena','Luis','Marta','Carlos','Sofia','Pedro','Lucia','Diego'];
  var people=names.map(function(n){return {name:n,no:[]};});
  [[0,6],[1,4],[2,7]].forEach(function(p){people[p[0]].no.push(p[1]);people[p[1]].no.push(p[0]);});
  return {people:people,result:null,seen:[],view:'setup',secret:true,test:true};
}
var state=defaults();
function setState(s){state=s;}
// Estado de la pantalla que no se guarda: el mensaje rojo y "Ver sorteo completo".
var ui={msg:'',showAll:false};
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.people)state=s;}catch(e){}
  // Modo secreto y modo prueba vienen marcados, salvo que el organizador los haya quitado.
  // Un sorteo abierto de una versión vieja sin modo secreto sigue sin modo secreto.
  if(state.secret===undefined)state.secret=!(state.view==='draw'&&state.result&&!state.drawPeople);
  if(state.test===undefined)state.test=true;
  // Las direcciones viejas de artifacts de Claude son privadas: usar la página de Mapagino.
  if(state.base&&/claude\.(ai|site)|^https:\/\/(www\.)?mapagino\.com\/amigo-secreto/i.test(state.base)){state.base=null;save();}}

export {state,setState,defaults,ui,save,load};

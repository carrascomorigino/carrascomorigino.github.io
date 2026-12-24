/* "Sortear": check the list, make the draw, then show it. */

import {state,ui,save} from "../state.js";
import {draw} from "../core/draw.js";
import {phoneOk} from "../core/phone.js";
import {MAX_NAME} from "../core/share-link.js";
import {cryptoOk} from "../secret/crypto.js";
import {makeLinks} from "../secret/links.js";
import {render} from "./render.js";

// Quiénes reciben mensaje en el próximo sorteo (null = no hace falta teléfono).
function recipients(){
  if(!state.secret)return null;
  return state.people.filter(function(p){return !state.test||p.t;});
}
function missingPhones(){
  var r=recipients();
  return r?r.filter(function(p){return !phoneOk(p.phone);}).map(function(p){return p.name;}):[];
}
// Las personas que entran en el próximo sorteo (en modo prueba, solo las marcadas).
function drawSubset(){
  var test=!!(state.secret&&state.test),idx=[];
  state.people.forEach(function(p,i){if(!test||p.t)idx.push(i);});
  var sub=idx.map(function(i){var p=state.people[i];return {name:p.name,phone:p.phone,src:i,no:p.no.map(function(j){return idx.indexOf(j);}).filter(function(j){return j>-1;})};});
  return {test:test,idx:idx,sub:sub};
}
function doDraw(){
  var d=drawSubset(),test=d.test,sub=d.sub;
  if(test&&d.idx.length<2){ui.msg='Modo prueba: marca al menos 2 personas con "Prueba".';state.view='setup';render();return;}
  if(missingPhones().length){ui.msg='';state.view='setup';render();return;}
  var long=state.people.filter(function(p){return p.name.length>MAX_NAME;}).map(function(p){return p.name.slice(0,20)+'…';});
  if(long.length){ui.msg='Nombre muy largo (máximo '+MAX_NAME+' letras): '+long.join(', ');state.view='setup';render();return;}
  if(state.secret&&!cryptoOk()){ui.msg='';state.view='setup';render();return;}
  var res=draw(sub);
  if(!res){ui.msg='';state.view='setup';render();var p=document.getElementById('problem');if(p){p.setAttribute('tabindex','-1');p.focus();}return;}
  state.drawPeople=sub;state.testRun=test;
  state.result=res;state.seen=[];state.sent=[];state.sentPin=[];state.links=null;state.view='draw';ui.showAll=false;ui.msg='';save();
  if(state.secret)makeLinks();
  render();
}

export {missingPhones,drawSubset,doDraw};

/* The secret link of each person: made once per draw, then sent by WhatsApp. */

import {state,save} from "../state.js";
import {DEFAULT_BASE} from "../config.js";
import {encPin,makePin} from "./crypto.js";
import {render} from "../ui/render.js";

// Hace el PIN y el link de cada persona una sola vez, al sortear. Reenviar usa los mismos.
// Otros archivos solo leen 'linking' y 'linkErr'. Para parar un trabajo en curso: cancelLinks().
var linkRun=0,linking=false,linkErr='';
function cancelLinks(){linkRun++;linking=false;}
function makeLinks(){
  var run=++linkRun,dp=state.drawPeople,res=state.result,test=state.testRun;
  linking=true;linkErr='';
  Promise.all(dp.map(function(p,i){
    var pin=makePin();
    return encPin(p.name+'\n'+dp[res[i]].name+(test?'\n1':''),pin).then(function(t){return {pin:pin,token:t};});
  })).then(function(links){
    if(run!==linkRun)return;
    linking=false;state.links=links;save();render();
  },function(){
    if(run!==linkRun)return;
    linking=false;linkErr='No se pudieron preparar los links. Toca "Sortear de nuevo".';render();
  });
}
function linkBase(){
  var b=(state.base==null?DEFAULT_BASE:state.base).trim().split('#')[0];
  if(!b)return DEFAULT_BASE; // campo vacío = página ver/ de demos.mapagino.com
  // Solo https (un http falso podría robar el PIN). http solo en esta computadora, para probar.
  return /^(https:\/\/|http:\/\/(localhost|127\.0\.0\.1)(:\d+)?\/)[^\s]*$/i.test(b)?b:'';
}
function waTo(p,text){return 'https://wa.me/'+(p.phone||'').replace(/\D/g,'')+'?text='+encodeURIComponent(text);}
// Un solo mensaje: el link trae el PIN y la página lo usa sola.
function waUrl(i){
  var p=state.drawPeople[i],link=linkBase()+'#p='+state.links[i].token+'&k='+state.links[i].pin;
  return waTo(p,(state.testRun?'🧪 PRUEBA de la amistad secreta (no es el sorteo real)':'🎁 Amistad secreta')+'\nHola '+p.name+', abre este link para ver a quién le regalas:\n'+link);
}

export {linking,linkErr,cancelLinks,makeLinks,linkBase,waUrl};

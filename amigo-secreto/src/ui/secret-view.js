/* Secret draw (secret mode ON): one WhatsApp link for each person. The organizer does not see the result. */

import {state,save} from "../state.js";
import {phoneOk,phoneDigits} from "../core/phone.js";
import {linking,linkErr,cancelLinks,makeLinks,linkBase,waUrl} from "../secret/links.js";
import {cloudGet,drawSig} from "../api/cloud.js";
import {app,esc,sheet,showSheet,hideSheet} from "./dom.js";
import {phoneFieldHtml,wirePhoneField} from "./phone-field.js";
import {render} from "./render.js";
import {doDraw} from "./do-draw.js";
import {openCloudSave,openStatus} from "./cloud-sheets.js";

function renderSecret(){
  var ok=!!linkBase(),sent=state.sent||[];
  var dp=state.drawPeople||state.people;
  var ready=!!(state.links&&state.links.length===dp.length);
  var h='<section class="intro"><p class="eyebrow">AMISTAD SECRETA</p><h1 class="display">'+(state.testRun?'🧪 Prueba':'Sorteo secreto')+'</h1><p class="lead">Cada persona recibe 1 mensaje por WhatsApp con su link. El link ya trae el PIN y se abre solo. Tú no ves a quién le toca. Si abres el link de otra persona, arruinas su sorpresa. 🎁</p></section>';
  if(state.testRun)h+='<div class="note test-note">🧪 <b>Modo prueba.</b> Solo las personas marcadas reciben el mensaje. Este no es el sorteo real.</div>';
  if(!ok)h+='<div class="msg" role="alert">La dirección de la página de links no es válida (debe empezar con https://). Vuelve atrás y corrígela en "Opciones avanzadas", o bórrala para usar la de demos.mapagino.com.</div>';
  // Un sorteo guardado sin links (versión anterior, o se cerró la app mientras los preparaba):
  // se hacen los links con el MISMO sorteo, así nadie recibe dos resultados distintos.
  if(!ready&&!linking&&!linkErr&&state.result&&state.drawPeople)makeLinks();
  if(!ready&&linking)h+='<div class="note" role="status">⏳ Preparando los links con PIN… Espera unos segundos.</div>';
  else if(!ready)h+='<div class="msg" role="alert">'+esc(linkErr||'No hay links. Toca "Sortear de nuevo".')+'</div>';
  h+='<div class="list">';
  dp.forEach(function(p,i){
    var s=sent.indexOf(i)>-1,pok=phoneOk(p.phone),can=ok&&pok&&ready;
    h+='<div class="card send-card"><div class="name">'+esc(p.name)
      +(pok?'<span class="rules">📱 '+esc(p.phone)+'</span>':'<span class="rules bad">Falta un número válido</span>')
      +(s?'<span class="seen">✓ link enviado</span>':'')+'</div>'
      +(can?'<div class="sends"><a class="wa" href="'+esc(waUrl(i))+'" target="_blank" rel="noopener" data-s="'+i+'">'+(s?'Reenviar link':'Enviar link')+'</a></div>':'')
      +'<button class="button button-secondary full" data-e="'+i+'">✎ Cambiar número</button></div>';
  });
  h+='</div>';
  if(ready){
    var cl=cloudGet(),saved=!!cl.sig&&cl.sig===drawSig();
    h+='<div class="card cloud-card"><div class="name">🎁 Listas de deseos<span class="rules">'+(saved?'✓ Sorteo guardado con '+esc(cl.email):'Guarda el sorteo para que cada persona pueda poner 3 deseos en su link.')+'</span></div>'
      +'<div class="row tools"><button class="button button-'+(saved?'secondary':'primary')+'" id="csave">'+(saved?'Guardar otra vez':'Guardar sorteo')+'</button>'
      +(saved&&cl.key?'<button class="button button-secondary" id="cstatus">Ver quién puso su lista</button>':'')+'</div></div>';
  }
  h+='<div class="hint">¿Número equivocado? Toca "Cambiar número" y reenvía el link. El link sigue igual.</div>';
  h+='<div class="row tools"><button class="button button-secondary" id="back">Volver atrás</button><button class="button button-secondary" id="again">Sortear de nuevo</button></div>';
  app.innerHTML=h;
  // Después de volver de WhatsApp, el foco queda en el siguiente paso de la misma persona.
  function mark(listName,i){
    if(!state[listName])state[listName]=[];if(state[listName].indexOf(i)===-1)state[listName].push(i);save();
    setTimeout(function(){render();var f=app.querySelector('[data-e="'+i+'"]')||app.querySelector('[data-s="'+i+'"]');if(f)f.focus();},500);
  }
  [].forEach.call(app.querySelectorAll('[data-s]'),function(a){a.onclick=function(){mark('sent',+a.dataset.s);};});
  [].forEach.call(app.querySelectorAll('[data-e]'),function(b){b.onclick=function(){editPhone(+b.dataset.e);};});
  document.getElementById('back').onclick=function(){cancelLinks();state.view='setup';state.result=null;state.links=null;save();render();};
  document.getElementById('again').onclick=function(){doDraw();};
  var cs=document.getElementById('csave');if(cs)cs.onclick=openCloudSave;
  var ct=document.getElementById('cstatus');if(ct)ct.onclick=openStatus;
}
// Cambiar el teléfono de una persona después del sorteo. El link de WhatsApp se arma otra vez al dibujar.
function editPhone(i){
  var p=state.drawPeople[i];
  var d=sheet('Cambiar número de '+p.name);
  d.innerHTML='<div class="in">'+phoneFieldHtml('eph',p.phone,'WhatsApp de <b>'+esc(p.name)+'</b>')
    +'<div class="msg" id="eerr" role="alert"></div>'
    +'<div class="row tools"><button class="button button-secondary" id="ecancel">Cancelar</button><button class="button button-primary" id="eok">Guardar</button></div></div>';
  showSheet(d);
  var read=wirePhoneField(d,'eph'),inp=d.querySelector('#eph');inp.focus();
  function close(){hideSheet(d);var b=app.querySelector('[data-e="'+i+'"]');if(b)b.focus();}
  d.querySelector('#ecancel').onclick=close;
  d.onkeydown=function(e){if(e.key==='Escape')close();else if(e.key==='Enter'&&e.target===inp)d.querySelector('#eok').click();};
  d.querySelector('#eok').onclick=function(){
    var v=read();
    if(!phoneOk(v)){d.querySelector('#eerr').textContent='Elige el país y escribe el número (8 a 15 dígitos en total).';return;}
    var changed=phoneDigits(v)!==phoneDigits(p.phone);
    p.phone=v;
    var src=typeof p.src==='number'?state.people[p.src]:null;
    if(!src||src.name!==p.name)src=state.people.filter(function(q){return q.name===p.name;})[0];
    if(src)src.phone=v;
    if(changed)['sent','sentPin'].forEach(function(l){var k=state[l]?state[l].indexOf(i):-1;if(k>-1)state[l].splice(k,1);});
    save();render();close();
  };
}

export {renderSecret};

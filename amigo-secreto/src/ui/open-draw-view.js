/* Open draw (secret mode OFF): pass the phone, each person taps their name and sees the result. */

import {state,ui,save} from "../state.js";
import {app,esc} from "./dom.js";
import {render} from "./render.js";
import {doDraw} from "./do-draw.js";
import {renderSecret} from "./secret-view.js";

function renderDraw(){
  if(state.secret)return renderSecret();
  var h='<section class="intro"><p class="eyebrow">AMISTAD SECRETA</p><h1 class="display">Sorteo listo</h1><p class="lead">Pasa el celular. Cada persona toca su nombre, mira, y toca "Ocultar".</p></section><div class="list">';
  state.people.forEach(function(p,i){
    var s=state.seen.indexOf(i)>-1;
    h+='<button class="pick" data-i="'+i+'"><span>'+esc(p.name)+'</span><span class="seen">'+(s?'✓ ya vio':'')+'</span></button>';
  });
  h+='</div>';
  h+='<button class="button button-secondary full" id="org">'+(ui.showAll?'🙈 Ocultar sorteo completo':'👁 Ver sorteo completo (organizador)')+'</button>';
  if(ui.showAll){
    h+='<div class="card people">';
    state.people.forEach(function(p,i){
      h+='<div class="person"><div class="name">'+esc(p.name)+' → '+esc(state.people[state.result[i]].name)+'</div></div>';
    });
    h+='</div>';
  }
  h+='<div class="row tools"><button class="button button-secondary" id="back">Volver a las reglas</button><button class="button button-secondary" id="again">Sortear de nuevo</button></div>';
  app.innerHTML=h;
  [].forEach.call(app.querySelectorAll('[data-i]'),function(b){b.onclick=function(){show(+b.dataset.i);};});
  document.getElementById('org').onclick=function(){ui.showAll=!ui.showAll;render();};
  document.getElementById('back').onclick=function(){state.view='setup';state.result=null;save();render();};
  document.getElementById('again').onclick=function(){doDraw();};
}
function show(i){
  var d=document.createElement('div');d.className='reveal hid';
  d.innerHTML='<div class="l">¿Eres <b>'+esc(state.people[i].name)+'</b>?</div><div class="n">Toca para ver</div><button id="see">Ver</button>';
  document.body.appendChild(d);
  d.querySelector('#see').onclick=function(){
    d.className='reveal';
    d.innerHTML='<div class="l">'+esc(state.people[i].name)+', le regalas a:</div><div class="n">'+esc(state.people[state.result[i]].name)+'</div><button id="hide">Ocultar</button>';
    d.querySelector('#hide').onclick=function(){
      if(state.seen.indexOf(i)===-1)state.seen.push(i);
      document.body.removeChild(d);save();render();
    };
  };
}

export {renderDraw};

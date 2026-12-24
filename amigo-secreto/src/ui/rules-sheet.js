/* Sheet "Reglas": whom one person cannot give to, and their WhatsApp number. */

import {state,save} from "../state.js";
import {app,esc,sheet,showSheet,hideSheet} from "./dom.js";
import {phoneFieldHtml,wirePhoneField} from "./phone-field.js";
import {render} from "./render.js";

function openRules(i){
  var p=state.people[i];
  var d=sheet('Reglas de '+p.name);
  function body(){
    var h='<div class="in"><p class="sheet-title"><b>'+esc(p.name)+'</b> no puede regalar a:</p><div class="chips">';
    state.people.forEach(function(q,j){
      if(j===i)return;
      h+='<button type="button" class="chip" aria-pressed="'+(p.no.indexOf(j)>-1)+'" data-j="'+j+'">'+esc(q.name)+'</button>';
    });
    h+='</div>'+phoneFieldHtml('ph',p.phone,'WhatsApp de '+esc(p.name)+' ('+(state.secret?'obligatorio en modo secreto':'opcional')+')')
      +'<button class="button button-primary big" id="ok">Listo</button></div>';
    d.innerHTML=h;
    wirePhoneField(d,'ph',function(v){p.phone=v;});
    [].forEach.call(d.querySelectorAll('[data-j]'),function(b){b.onclick=function(){
      var j=+b.dataset.j,k=p.no.indexOf(j);
      if(k>-1)p.no.splice(k,1);else p.no.push(j);
      body();var f=d.querySelector('[data-j="'+j+'"]');if(f)f.focus();
    };});
    d.querySelector('#ok').onclick=close;
  }
  function close(){hideSheet(d);save();render();var b=app.querySelector('[data-r="'+i+'"]');if(b)b.focus();}
  d.onkeydown=function(e){if(e.key==='Escape')close();};
  body();showSheet(d);
  var f=d.querySelector('.chip')||d.querySelector('#ph');if(f)f.focus();
}

export {openRules};

/* Wish lists: sheet to save the draw on the server, and sheet to see who wrote their list. */

import {state} from "../state.js";
import {cloudGet,cloudSet,api,apiMsg,drawSig,cloudPeople} from "../api/cloud.js";
import {esc,sheet,showSheet,hideSheet} from "./dom.js";
import {render} from "./render.js";

function openCloudSave(){
  var c=cloudGet(),d=sheet('Guardar sorteo');
  d.innerHTML='<div class="in"><h2 class="sheet-title">Guardar sorteo</h2>'
    +'<label class="hint" for="cmail">Tu correo. Si cambias de celular o borras los datos, te enviamos un código para recuperar el sorteo.</label>'
    +'<input id="cmail" class="field" type="email" autocomplete="email" maxlength="254" value="'+esc(c.email||'')+'">'
    +'<div id="ccodebox" hidden><label class="hint" for="ccode">Código de 6 números (revisa tu correo)</label>'
    +'<input id="ccode" class="field" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></div>'
    +'<p class="hint">Al servidor van los nombres, los teléfonos y una huella de cada link. Nunca el PIN ni quién le regala a quién.</p>'
    +'<div class="msg" id="cerr" role="alert"></div>'
    +'<div class="row tools"><button class="button button-secondary" id="ccancel">Cancelar</button><button class="button button-primary" id="cok">Guardar</button></div></div>';
  showSheet(d);
  var mail=d.querySelector('#cmail'),box=d.querySelector('#ccodebox'),code=d.querySelector('#ccode'),err=d.querySelector('#cerr'),ok=d.querySelector('#cok'),busy=false;
  mail.focus();
  function close(){hideSheet(d);var b=document.getElementById('csave');if(b)b.focus();}
  d.querySelector('#ccancel').onclick=close;
  d.onkeydown=function(e){if(e.key==='Escape')close();else if(e.key==='Enter'&&(e.target===mail||e.target===code))ok.click();};
  function idle(){busy=false;ok.removeAttribute('aria-disabled');}
  function fail(r){idle();err.textContent=apiMsg(r);}
  function saveDraw(email){
    var cur=cloudGet();
    return cloudPeople().then(function(people){
      return api('/draw',{email:email,people:people,test:!!state.testRun},cur.email===email?cur.key:null);
    }).then(function(r){
      if(r.key)cloudSet({email:email,key:r.key});
      if(r.ok){var n=cloudGet();n.sig=drawSig();cloudSet(n);close();render();return;}
      if(r.error!=='need_code')return fail(r);
      return api('/code/send',{email:email}).then(function(s){
        if(!s.ok)return fail(s);
        idle();box.hidden=false;ok.textContent='Confirmar código';code.focus();
        err.textContent='Este correo ya tiene un sorteo guardado. Te enviamos un código.';
      });
    });
  }
  ok.onclick=function(){
    if(busy)return;
    var email=mail.value.trim().toLowerCase();
    if(!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)){err.textContent='Escribe un correo válido.';mail.focus();return;}
    busy=true;ok.setAttribute('aria-disabled','true');err.textContent='';
    if(box.hidden){saveDraw(email);return;}
    api('/code/check',{email:email,code:code.value}).then(function(r){
      if(!r.key)return fail(r);
      cloudSet({email:email,key:r.key});
      return saveDraw(email);
    });
  };
}
// Quién ya puso su lista y cuántos deseos. El organizador no ve los deseos.
function openStatus(){
  var c=cloudGet(),d=sheet('Listas de deseos');
  d.innerHTML='<div class="in"><h2 class="sheet-title">Listas de deseos</h2><div id="slist" role="status">Cargando…</div>'
    +'<p class="hint">Solo ves cuántos deseos puso cada persona, no cuáles. Recuerda al grupo que pueden ponerlos en su mismo link.</p>'
    +'<div class="row tools"><button class="button button-secondary" id="sdel">Borrar datos del servidor</button><button class="button button-primary" id="sclose">Cerrar</button></div></div>';
  showSheet(d);
  var box=d.querySelector('#slist'),del=d.querySelector('#sdel'),armed=false;
  function close(){hideSheet(d);var b=document.getElementById('cstatus')||document.getElementById('csave');if(b)b.focus();}
  d.querySelector('#sclose').onclick=close;d.onkeydown=function(e){if(e.key==='Escape')close();};
  d.querySelector('#sclose').focus();
  api('/status',{email:c.email},c.key).then(function(r){
    if(!r.people){box.textContent=r.error==='need_code'?'Toca "Guardar otra vez" para confirmar tu correo.':apiMsg(r);return;}
    var n=r.people.filter(function(p){return p.wishes>0;}).length;
    box.innerHTML='<p><b>'+n+' de '+r.people.length+'</b> ya pusieron su lista.</p><ul class="wish-status">'
      +r.people.map(function(p){return '<li><span>'+(p.wishes?'✓ ':'')+esc(p.name)+'</span><span>'+(p.wishes?p.wishes+(p.wishes===1?' deseo':' deseos'):'todavía no')+'</span></li>';}).join('')+'</ul>';
  });
  // Sin confirm(): el primer toque arma el botón, el segundo borra.
  del.onclick=function(){
    if(!armed){armed=true;del.textContent='Toca otra vez para borrar todo';return;}
    api('/delete',{email:c.email},c.key).then(function(r){if(r.ok){cloudSet({});close();render();}else box.textContent=apiMsg(r);});
  };
}

export {openCloudSave,openStatus};

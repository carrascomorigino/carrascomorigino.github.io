/* Share the setup: make the '#s=' link, and open one that someone sent. */

import {state,setState,ui,save} from "../state.js";
import {APP_URL} from "../config.js";
import {encodeSetup,setupFromHash} from "../core/share-link.js";
import {cancelLinks} from "../secret/links.js";
import {esc,sheet,showSheet,hideSheet} from "./dom.js";

function shareUrl(withPhones){
  var base=/^https?:$/.test(location.protocol)?location.origin+location.pathname:APP_URL;
  return base+'#s='+encodeSetup(state,withPhones);
}
function openShare(){
  var d=sheet('Compartir configuración'),withPhones=true;
  function body(){
    var url=shareUrl(withPhones);
    d.innerHTML='<div class="in"><p class="sheet-title"><b>Compartir configuración</b></p>'
      +'<p class="hint">El link trae los nombres, las reglas, las marcas "Prueba" y los modos. No trae ningún sorteo. Quien lo abre no tiene que escribir todo otra vez.</p>'
      +'<label class="check"><input type="checkbox" id="shph"'+(withPhones?' checked':'')+'><span>Incluir los teléfonos</span></label>'
      +(withPhones?'<p class="msg">El link tiene los teléfonos. Envíalo solo a quien organiza el sorteo. Para enviarlo por WhatsApp desde aquí, quita los teléfonos.</p>':'')
      +'<input id="shurl" class="field" type="text" readonly value="'+esc(url)+'" aria-label="Link para compartir">'
      +'<div class="row wrap tools"><button class="button button-primary" id="shcopy">Copiar link</button>'
      +(withPhones?'':'<a class="button button-secondary" id="shwa" target="_blank" rel="noopener" href="'+esc('https://wa.me/?text='+encodeURIComponent('Configuración de la amistad secreta:\n'+url))+'">Enviar por WhatsApp</a>')
      +(navigator.share?'<button class="button button-secondary" id="shsys">Compartir…</button>':'')+'</div>'
      +'<p class="hint" id="shmsg" role="status"></p>'
      +'<button class="button button-secondary big" id="shclose">Cerrar</button></div>';
    d.querySelector('#shph').onchange=function(){withPhones=this.checked;body();};
    d.querySelector('#shcopy').onclick=function(){
      var inp=d.querySelector('#shurl'),m=d.querySelector('#shmsg');
      function done(){m.textContent='Link copiado.';}
      if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(url).then(done,function(){inp.select();m.textContent='Selecciona el link y cópialo.';});
      else{inp.select();try{document.execCommand('copy');done();}catch(e){m.textContent='Selecciona el link y cópialo.';}}
    };
    var sys=d.querySelector('#shsys');
    if(sys)sys.onclick=function(){navigator.share({title:'Amistad secreta',url:url}).catch(function(){});};
    d.querySelector('#shclose').onclick=close;
  }
  function close(){hideSheet(d);var b=document.getElementById('share');if(b)b.focus();}
  d.onkeydown=function(e){if(e.key==='Escape')close();};
  body();showSheet(d);d.querySelector('#shcopy').focus();
}
// Abre un link '#s=' y reemplaza la lista guardada, sin preguntar.
function importShared(){
  if(!/^#s=/.test(location.hash||''))return;
  var s=setupFromHash(location.hash);
  history.replaceState(null,'',location.pathname+location.search); // los teléfonos salen de la barra de direcciones
  if(!s){ui.msg='El link de configuración está dañado. No se cambió nada.';return;}
  var phones=s.people.filter(function(p){return p.phone;}).length;
  cancelLinks();
  setState({people:s.people,result:null,seen:[],view:'setup',secret:s.secret,test:s.test,base:state.base});
  // Un link falso podría cambiar un teléfono y mandar un link secreto a otra persona.
  ui.msg=phones?'Configuración cargada. Revisa los teléfonos y los modos antes de sortear.':'';save();
}

export {openShare,importShared};

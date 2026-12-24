/* First screen: the list of people, their rules, the modes and the "Sortear" button. */

import {state,setState,defaults,ui,save} from "../state.js";
import {DEFAULT_BASE} from "../config.js";
import {phoneOk} from "../core/phone.js";
import {MAX_NAME} from "../core/share-link.js";
import {movePerson} from "../core/people.js";
import {cryptoOk} from "../secret/crypto.js";
import {app,esc} from "./dom.js";
import {render} from "./render.js";
import {problemHtml} from "./problem.js";
import {missingPhones,drawSubset,doDraw} from "./do-draw.js";
import {openRules} from "./rules-sheet.js";
import {openShare} from "./share-sheet.js";

function renderSetup(){
  var d=drawSubset(),miss=missingPhones(),noCrypto=state.secret&&!cryptoOk();
  var few=d.test?d.idx.length<2:state.people.length<3;
  var prob=few?{html:'',stuck:[]}:problemHtml(d);
  var h='<section class="intro"><p class="eyebrow">Mapagino · Herramientas</p><h1 class="display">AMISTAD SECRETA</h1><p class="lead">Escribe los nombres. Marca quién no puede regalar a quién. Luego sortea.</p></section>';
  h+='<div class="card"><div class="row"><input id="nm" class="field" type="text" placeholder="Nombre" autocomplete="off" enterkeyhint="done" aria-label="Nombre"><button id="add" class="button button-primary">Agregar</button></div>';
  h+='<div class="hint">Puedes pegar varios nombres separados por coma.</div></div>';
  if(state.people.length){
    h+='<div class="card people">';
    state.people.forEach(function(p,i){
      var r=p.no.map(function(j){return state.people[j]?state.people[j].name:'';}).filter(Boolean).join(', ');
      var needPh=state.secret&&(!state.test||p.t);
      var ph=phoneOk(p.phone)?'<span class="rules">📱 '+esc(p.phone)+'</span>':(needPh?'<span class="rules bad">Falta el teléfono</span>':'');
      h+='<div class="person'+(prob.stuck.indexOf(i)>-1?' stuck':'')+'" data-p="'+i+'"><button class="grip" data-g="'+i+'" aria-label="Mover a '+esc(p.name)+'. Arrastra, o usa las flechas arriba y abajo." title="Arrastra para ordenar">⠿</button><div class="name">'+esc(p.name)+'<span class="rules">'+(r?'No puede regalar a: '+esc(r):'Sin restricciones')+'</span>'+ph+'</div>'
        +(state.secret&&state.test?'<label class="test-mark"><input type="checkbox" data-t="'+i+'"'+(p.t?' checked':'')+'>Prueba</label>':'')
        +'<button class="button button-secondary small" data-r="'+i+'">Reglas</button><button class="x" data-d="'+i+'" aria-label="Quitar a '+esc(p.name)+'">✕</button></div>';
    });
    h+='</div>';
  }
  h+='<div class="card"><label class="check"><input type="checkbox" id="sec"'+(state.secret?' checked':'')+'><span><b>Modo secreto</b><br><span class="hint">Envía un link por WhatsApp a cada persona. El organizador no ve el sorteo.</span></span></label>';
  if(state.secret){
    h+='<label class="check"><input type="checkbox" id="tst"'+(state.test?' checked':'')+'><span><b>🧪 Modo prueba</b><br><span class="hint">Solo las personas marcadas con "Prueba" reciben el mensaje. Es un sorteo aparte, no el real.</span></span></label>';
    h+='<details class="adv"><summary>Opciones avanzadas</summary><label class="hint" for="base">Dirección de la página de links</label><input id="base" class="field" type="text" inputmode="url" placeholder="'+DEFAULT_BASE+'" value="'+esc(state.base==null?DEFAULT_BASE:state.base)+'">';
    h+='<div class="hint">La persona abre el link en esta página. Cámbiala solo para hacer pruebas.</div></details>';
    h+='<div class="hint">Toca "Reglas" para poner el WhatsApp de cada uno. Es obligatorio.</div>';
  }
  h+='</div>';
  h+=prob.html;
  h+='<button class="button button-primary big" id="go"'+(few||miss.length||noCrypto||prob.html?' disabled':'')+'>Sortear</button>';
  if(noCrypto) h+='<div class="msg" role="alert">Este navegador no puede proteger los links con PIN. Abre la app con Chrome, Safari o Firefox actualizado.</div>';
  if(miss.length) h+='<div class="msg" id="missph" role="alert">No se puede sortear todavía. Falta un WhatsApp válido de: '+esc(miss.join(', '))+'. Toca "Reglas" en cada nombre.</div>';
  if(ui.msg) h+='<div class="msg" role="alert">'+esc(ui.msg)+'</div>';
  if(few) h+='<div class="hint">'+(d.test?'Modo prueba: marca al menos 2 personas con "Prueba".':'Agrega al menos 3 personas.')+'</div>';
  h+='<div class="row wrap tools"><button class="button button-secondary" id="share">Compartir configuración</button>'
    +'<button class="button button-secondary" id="reset">↺ Participantes por defecto</button></div>';
  app.innerHTML=h;
  var nm=document.getElementById('nm');
  function add(){
    var parts=nm.value.split(',').map(function(s){return s.trim();}).filter(Boolean);
    var long=parts.filter(function(s){return s.length>MAX_NAME;});
    parts.forEach(function(s){
      if(s.length>MAX_NAME)return;
      if(!state.people.some(function(p){return p.name.toLowerCase()===s.toLowerCase();})) state.people.push({name:s,no:[]});
    });
    ui.msg=long.length?'Nombre muy largo (máximo '+MAX_NAME+' letras).':'';save();render();var e=document.getElementById('nm');if(e)e.focus();
  }
  document.getElementById('add').onclick=add;
  nm.onkeydown=function(e){if(e.key==='Enter')add();};
  wireDrag();
  [].forEach.call(app.querySelectorAll('[data-d]'),function(b){b.onclick=function(){removePerson(+b.dataset.d);};});
  [].forEach.call(app.querySelectorAll('[data-r]'),function(b){b.onclick=function(){openRules(+b.dataset.r);};});
  [].forEach.call(app.querySelectorAll('[data-unrule]'),function(b){b.onclick=function(){
    var v=b.dataset.unrule.split(',').map(Number),g=state.people[v[0]],j=state.people[v[1]];
    if(!g||!j)return;
    g.no=g.no.filter(function(x){return x!==v[1];});
    if(v[2])j.no=j.no.filter(function(x){return x!==v[0];});
    ui.msg='';save();render();
    var p=document.getElementById('problem')||document.getElementById('go');if(p&&p.focus){p.setAttribute('tabindex','-1');p.focus();}
  };});
  document.getElementById('go').onclick=doDraw;
  document.getElementById('sec').onchange=function(){state.secret=this.checked;save();render();};
  var tst=document.getElementById('tst');
  if(tst)tst.onchange=function(){state.test=this.checked;save();render();};
  [].forEach.call(app.querySelectorAll('[data-t]'),function(c){c.onchange=function(){state.people[+c.dataset.t].t=c.checked;save();render();};});
  var bs=document.getElementById('base');
  if(bs)bs.oninput=function(){state.base=bs.value;save();};
  document.getElementById('share').onclick=openShare;
  document.getElementById('reset').onclick=function(){
    setState(defaults());ui.msg='';ui.showAll=false;save();render();
  };
}
// Ordenar la lista: arrastra el ⠿ (dedo o ratón) o usa las flechas con el ⠿ enfocado.
function wireDrag(){
  var rows=[].slice.call(app.querySelectorAll('.person[data-p]'));
  function done(from,to,focus){
    if(!movePerson(state.people,from,to))return;
    save();render();
    var g=app.querySelector('[data-g="'+(focus==null?to:focus)+'"]');if(g)g.focus();
  }
  [].forEach.call(app.querySelectorAll('[data-g]'),function(g){
    var from=+g.dataset.g,target=from,rowEl=rows[from];
    g.onkeydown=function(e){
      if(e.key==='ArrowUp'){e.preventDefault();done(from,from-1);}
      else if(e.key==='ArrowDown'){e.preventDefault();done(from,from+1);}
    };
    g.onpointerdown=function(e){
      if(e.button!==undefined&&e.button!==0)return;
      e.preventDefault();
      try{g.setPointerCapture(e.pointerId);}catch(_){}
      rowEl.classList.add('dragging');target=from;
      function mark(){rows.forEach(function(r,k){r.classList.toggle('drop',k===target&&k!==from);});}
      g.onpointermove=function(ev){
        var y=ev.clientY,t=from;
        rows.forEach(function(r,k){var b=r.getBoundingClientRect();if(y>=b.top&&y<=b.bottom)t=k;});
        var first=rows[0].getBoundingClientRect(),last=rows[rows.length-1].getBoundingClientRect();
        if(y<first.top)t=0;else if(y>last.bottom)t=rows.length-1;
        if(t!==target){target=t;mark();}
      };
      function end(ev){
        g.onpointermove=g.onpointerup=g.onpointercancel=null;
        rowEl.classList.remove('dragging');rows.forEach(function(r){r.classList.remove('drop');});
        if(ev.type==='pointerup')done(from,target);
      }
      g.onpointerup=end;g.onpointercancel=end;
    };
  });
}
function removePerson(i){
  state.people.splice(i,1);
  state.people.forEach(function(p){p.no=p.no.filter(function(j){return j!==i;}).map(function(j){return j>i?j-1:j;});});
  save();render();
}

export {renderSetup};

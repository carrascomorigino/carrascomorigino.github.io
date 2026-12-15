/* Amigo secreto: the draw app (index.html loads this file).
   Part 1 is pure logic (no DOM). tests/app.test.js tests it with node --test.
   Part 2 is the screen. It runs only in a browser. */

/* ===================== Part 1: logic ===================== */

// people: [{name, no:[indices que NO puede regalar]}]
// Devuelve 'res' donde res[i] = índice de a quién regala i, o null si es imposible.
function draw(people){
  var n=people.length;
  var allowed=allowedLists(people);
  if(!canDraw(people)) return null;
  function shuffle(a){a=a.slice();for(var i=a.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1));var t=a[i];a[i]=a[j];a[j]=t;}return a;}
  // Búsqueda al azar. Si se pasa del límite de pasos, prueba otra vez (sabemos que hay solución).
  for(var tries=0;tries<20;tries++){
    var res=new Array(n).fill(-1), used=new Array(n).fill(false), steps=0;
    var solve=function(){
      if(++steps>200000) return false;
      var best=-1,bestOpts=null;
      for(var i=0;i<n;i++){
        if(res[i]!==-1) continue;
        var opts=allowed[i].filter(function(j){return !used[j];});
        if(opts.length===0) return false;
        if(best===-1||opts.length<bestOpts.length){best=i;bestOpts=opts;}
      }
      if(best===-1) return true;
      var order=shuffle(bestOpts);
      for(var k=0;k<order.length;k++){
        res[best]=order[k];used[order[k]]=true;
        if(solve()) return true;
        res[best]=-1;used[order[k]]=false;
      }
      return false;
    };
    if(solve()) return res;
  }
  return null;
}

// A quién puede regalar cada persona (nunca a sí misma, nunca a quien sus reglas prohíben).
function allowedLists(people){
  return people.map(function(p,i){
    var out=[];
    for(var j=0;j<people.length;j++){ if(j!==i && p.no.indexOf(j)===-1) out.push(j); }
    return out;
  });
}
// Emparejamiento máximo (cada persona que regala con una que recibe). Caminos de aumento (Kuhn).
function maxMatch(allowed){
  var n=allowed.length, mG=new Array(n).fill(-1), mR=new Array(n).fill(-1), size=0;
  function aug(g,seen){
    for(var k=0;k<allowed[g].length;k++){
      var r=allowed[g][k];
      if(seen[r]) continue; seen[r]=true;
      if(mR[r]===-1||aug(mR[r],seen)){mR[r]=g;mG[g]=r;return true;}
    }
    return false;
  }
  for(var g=0;g<n;g++) if(aug(g,{})) size++;
  return {size:size,mG:mG,mR:mR};
}
// ¿Hay al menos un sorteo posible? (todos regalan y todos reciben)
function canDraw(people){
  return people.length>=2 && maxMatch(allowedLists(people)).size===people.length;
}
function withoutRule(people,g,j,both){
  return people.map(function(p,i){
    var no=p.no;
    if(i===g) no=no.filter(function(x){return x!==j;});
    if(both&&i===j) no=no.filter(function(x){return x!==g;});
    return {name:p.name,no:no};
  });
}
// Explica por qué no se puede sortear. null = sí se puede.
// stuck: grupo de personas que tiene menos personas a quién regalar que regalos (S).
// targets: las personas a quienes ese grupo sí puede regalar (N(S)); siempre hay 1 menos.
// rules: reglas que impiden regalar fuera de 'targets'. fix = quitar solo esa regla basta.
function diagnose(people){
  var n=people.length;
  if(n<2) return {few:true,stuck:[],targets:[],rules:[]};
  var al=allowedLists(people), m=maxMatch(al);
  if(m.size===n) return null;
  var u=m.mG.indexOf(-1), seenG={}, seenR={}, S=[u], NS=[], queue=[u];
  seenG[u]=true;
  while(queue.length){
    var g=queue.shift();
    al[g].forEach(function(r){
      if(seenR[r]) return;
      seenR[r]=true; NS.push(r);
      var g2=m.mR[r];
      if(g2>-1&&!seenG[g2]){seenG[g2]=true;S.push(g2);queue.push(g2);}
    });
  }
  var rules=[], done={};
  S.forEach(function(g){
    people[g].no.forEach(function(j){
      if(j===g||j<0||j>=n||seenR[j]) return;
      var both=people[j].no.indexOf(g)>-1;
      var key=both?Math.min(g,j)+'-'+Math.max(g,j):g+'>'+j;
      if(done[key]) return; done[key]=true;
      // Máximo 40 pruebas: con muchas reglas, cada prueba hace lenta la pantalla.
      rules.push({g:g,j:j,both:both,fix:rules.length<40&&canDraw(withoutRule(people,g,j,both))});
    });
  });
  rules.sort(function(a,b){return (b.fix?1:0)-(a.fix?1:0);});
  function byIdx(a,b){return a-b;}
  return {few:false,stuck:S.sort(byIdx),targets:NS.sort(byIdx),rules:rules};
}

/* ---------- Teléfono con código de país ---------- */
// Texto, no banderas: Windows muestra las banderas emoji como dos letras.
var COUNTRIES=[['51','Perú'],['54','Argentina'],['591','Bolivia'],['55','Brasil'],['56','Chile'],['57','Colombia'],
  ['506','Costa Rica'],['53','Cuba'],['593','Ecuador'],['503','El Salvador'],['34','España'],['1','Estados Unidos y Canadá'],
  ['502','Guatemala'],['504','Honduras'],['52','México'],['505','Nicaragua'],['507','Panamá'],['595','Paraguay'],
  ['598','Uruguay'],['58','Venezuela'],['49','Alemania'],['61','Australia'],['32','Bélgica'],['86','China'],
  ['33','Francia'],['39','Italia'],['81','Japón'],['31','Países Bajos'],['351','Portugal'],['44','Reino Unido'],['41','Suiza']];
var DEFAULT_CC='51';
function phoneDigits(s){return String(s||'').replace(/\D/g,'');}
// Teléfono válido: 8 a 15 dígitos (con código de país). Se ignoran +, espacios, guiones y paréntesis.
function phoneOk(s){var d=phoneDigits(s);return /^[\d\s()+.-]*$/.test(String(s||''))&&d.length>=8&&d.length<=15&&d[0]!=='0';}
function isCc(c){return COUNTRIES.some(function(x){return x[0]===c;});}
// Los números guardados ya traen el código de país: se busca el código más largo de la lista.
// cc '' = "Otro": la persona escribe el número entero, con código.
function splitPhone(s){
  var d=phoneDigits(s);
  if(!d) return {cc:DEFAULT_CC,local:''};
  for(var len=3;len>=1;len--){var c=d.slice(0,len);if(isCc(c)&&d.length>len) return {cc:c,local:d.slice(len)};}
  // Número corto sin código (guardado antes de esta versión): es un número de Perú.
  if(d.length<=9) return {cc:DEFAULT_CC,local:d};
  return {cc:'',local:d};
}
function joinPhone(cc,local){
  var d=phoneDigits(local);
  if(!d) return '';
  if(!cc) return '+'+d;
  d=d.replace(/^0+/,'');
  // La persona escribió el código otra vez (ej. 51987654321 con Perú elegido): no repetirlo.
  if(d.length>10&&d.indexOf(cc)===0) d=d.slice(cc.length);
  return '+'+cc+' '+d;
}

/* ---------- Link para compartir la configuración ---------- */
// '#s=' + base64url(JSON UTF-8). Solo nombres, reglas, teléfonos, marcas "Prueba" y los modos.
// Nunca el resultado, los PIN, los links ni la dirección de la página de links
// (un link falso podría mandar los PIN a otra página).
var MAX_NAME=60, MAX_PEOPLE=60;
function b64uText(s){
  var u=new TextEncoder().encode(s), b='';
  for(var i=0;i<u.length;i++) b+=String.fromCharCode(u[i]);
  return btoa(b).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');
}
function unb64uText(s){
  var b=atob(s.replace(/-/g,'+').replace(/_/g,'/')), u=new Uint8Array(b.length);
  for(var i=0;i<b.length;i++) u[i]=b.charCodeAt(i);
  return new TextDecoder('utf-8',{fatal:true}).decode(u);
}
function encodeSetup(st,withPhones){
  var o={v:1,s:st.secret?1:0,t:st.test?1:0,p:st.people.map(function(p){
    var q={n:p.name};
    if(p.no.length) q.x=p.no.slice();
    if(withPhones&&p.phone) q.f=p.phone;
    if(p.t) q.t=1;
    return q;
  })};
  return b64uText(JSON.stringify(o));
}
// Lee un link de otra persona: es texto no confiable. Devuelve null si algo está mal.
function decodeSetup(token){
  try{
    if(typeof token!=='string'||!/^[A-Za-z0-9_-]{4,20000}$/.test(token)) return null;
    var o=JSON.parse(unb64uText(token));
    if(!o||o.v!==1||!Array.isArray(o.p)||o.p.length>MAX_PEOPLE) return null;
    var people=[], map=[], seen=Object.create(null);
    o.p.forEach(function(q,i){
      map[i]=-1;
      if(!q||typeof q.n!=='string') return;
      var name=q.n.replace(/[\u0000-\u001f\u007f‎‏‪-‮⁦-⁩]/g,'').trim();
      if(!name||name.length>MAX_NAME) return;
      var key=name.toLowerCase();
      if(seen[key]) return; seen[key]=true;
      var phone=typeof q.f==='string'&&q.f.length<=24&&/^[\d\s()+.-]*$/.test(q.f)?q.f:'';
      map[i]=people.length;
      people.push({name:name,no:Array.isArray(q.x)?q.x:[],phone:phone,t:q.t===1});
    });
    if(!people.length) return null;
    people.forEach(function(p,i){
      var no=[];
      p.no.forEach(function(j){
        if(typeof j!=='number'||j%1!==0||j<0||j>=map.length) return;
        var k=map[j];
        if(k>-1&&k!==i&&no.indexOf(k)===-1) no.push(k);
      });
      p.no=no;
      if(!p.phone) delete p.phone;
      if(!p.t) delete p.t;
    });
    return {people:people,secret:o.s!==0,test:o.t!==0};
  }catch(e){return null;}
}
function setupFromHash(hash){
  var m=/^#s=([A-Za-z0-9_-]+)$/.exec(hash||'');
  return m?decodeSetup(m[1]):null;
}

// Mueve a la persona 'from' a la posición 'to' y arregla los números de las reglas.
function movePerson(people,from,to){
  var n=people.length;
  if(from===to||from<0||to<0||from>=n||to>=n)return false;
  var order=people.map(function(_,i){return i;});
  order.splice(to,0,order.splice(from,1)[0]);
  var at={};order.forEach(function(old,k){at[old]=k;});
  var list=order.map(function(old){return people[old];});
  list.forEach(function(q){q.no=q.no.map(function(j){return at[j];});});
  people.splice.apply(people,[0,n].concat(list));
  return true;
}

// Logo de Navidad: del 1 al 25 de diciembre (los dos incluidos), según la fecha de esta computadora.
function isXmas(d){return d.getMonth()===11&&d.getDate()>=1&&d.getDate()<=25;}

if(typeof module!=='undefined'){
  module.exports={draw:draw,canDraw:canDraw,diagnose:diagnose,maxMatch:maxMatch,allowedLists:allowedLists,
    splitPhone:splitPhone,joinPhone:joinPhone,phoneOk:phoneOk,encodeSetup:encodeSetup,decodeSetup:decodeSetup,
    setupFromHash:setupFromHash,movePerson:movePerson,isXmas:isXmas,COUNTRIES:COUNTRIES};
}

/* ===================== Part 2: screen ===================== */
if(typeof document!=='undefined')(function(){

if(isXmas(new Date())){
  [].forEach.call(document.querySelectorAll('img[data-xmas]'),function(img){img.src=img.dataset.xmas;});
}

var KEY='amigo-secreto-v1';
function defaults(){
  // Elena0 Luis1 Marta2 Carlos3 Sofia4 Pedro5 Lucia6 Diego7
  var names=['Elena','Luis','Marta','Carlos','Sofia','Pedro','Lucia','Diego'];
  var people=names.map(function(n){return {name:n,no:[]};});
  [[0,6],[1,4],[2,7]].forEach(function(p){people[p[0]].no.push(p[1]);people[p[1]].no.push(p[0]);});
  return {people:people,result:null,seen:[],view:'setup',secret:true,test:true};
}
var state=defaults();
function save(){try{localStorage.setItem(KEY,JSON.stringify(state));}catch(e){}}
function load(){try{var s=JSON.parse(localStorage.getItem(KEY)||'null');if(s&&s.people)state=s;}catch(e){}
  // Modo secreto y modo prueba vienen marcados, salvo que el organizador los haya quitado.
  // Un sorteo abierto de una versión vieja sin modo secreto sigue sin modo secreto.
  if(state.secret===undefined)state.secret=!(state.view==='draw'&&state.result&&!state.drawPeople);
  if(state.test===undefined)state.test=true;
  // Las direcciones viejas de artifacts de Claude son privadas: usar la página de Mapagino.
  if(state.base&&/claude\.(ai|site)|^https:\/\/(www\.)?mapagino\.com\/amigo-secreto/i.test(state.base)){state.base=null;save();}}
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function list(names){return names.length<2?names.join(''):names.slice(0,-1).join(', ')+' y '+names[names.length-1];}
var app=document.getElementById('app');
var msg='';var showAll=false;
// Página de links (proyecto Mapagino). Los nombres van después de "#", así el servidor no los recibe.
var DEFAULT_BASE='https://demos.mapagino.com/amigo-secreto/ver/';
var APP_URL='https://demos.mapagino.com/amigo-secreto/';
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
// Explica en la pantalla por qué no se puede sortear.
function problemHtml(d){
  var ds=d.sub,dg=diagnose(ds);
  if(!dg||dg.few)return {html:'',stuck:[]};
  var names=function(a){return a.map(function(i){return '<b>'+esc(ds[i].name)+'</b>';});};
  var h='<div class="note problem" id="problem" role="alert"><p class="problem-title">No se puede sortear con estas reglas.</p><p>';
  var out=ds.map(function(p,i){return i;}).filter(function(i){return dg.targets.indexOf(i)<0;});
  if(dg.stuck.length===ds.length&&out.length===1){
    h+='Nadie puede regalarle a '+names(out)[0]+'.';
    dg.stuck=out;
  }
  else if(!dg.targets.length)h+=names(dg.stuck)[0]+' no puede regalar a nadie'+(d.test?' de la prueba.':'.');
  else h+=list(names(dg.stuck))+(dg.stuck.length>1?' solo pueden':' solo puede')+' regalar a '+list(names(dg.targets))
    +': '+(dg.targets.length===1?'1 persona':dg.targets.length+' personas')+' para '+dg.stuck.length+' regalos.';
  h+='</p>';
  var fixes=dg.rules.filter(function(r){return r.fix;}),show=fixes.length?fixes:dg.rules;
  if(show.length){
    h+='<p>'+(fixes.length===1?'Quita esta regla:':fixes.length?'Quita una de estas reglas:':'Quita algunas de estas reglas:')+'</p><ul class="problem-rules">';
    show.forEach(function(r){
      var a=esc(ds[r.g].name),b=esc(ds[r.j].name);
      h+='<li><span>'+(r.both?a+' y '+b+' no se regalan entre sí':a+' no puede regalar a '+b)+'</span>'
        +'<button type="button" class="button button-secondary small" data-unrule="'+ds[r.g].src+','+ds[r.j].src+','+(r.both?1:0)+'">Quitar</button></li>';
    });
    h+='</ul>';
  }
  if(d.test)h+='<p>O marca a otra persona con "Prueba". Solo las personas marcadas entran en la prueba.</p>';
  return {html:h+'</div>',stuck:dg.stuck.map(function(i){return ds[i].src;})};
}

/* ---------- Campo de teléfono con código de país ---------- */
function phoneFieldHtml(id,phone,label){
  var sp=splitPhone(phone);
  var h='<label class="hint" for="'+id+'">'+label+'</label><div class="phone-row">'
    +'<select id="'+id+'-cc" class="field cc" aria-label="Código de país">';
  COUNTRIES.forEach(function(c){h+='<option value="'+c[0]+'"'+(c[0]===sp.cc?' selected':'')+'>'+esc(c[1])+' (+'+c[0]+')</option>';});
  h+='<option value=""'+(sp.cc===''?' selected':'')+'>Otro país (escribe el código)</option></select>'
    +'<input id="'+id+'" class="field" type="tel" inputmode="tel" autocomplete="off" placeholder="'+(sp.cc?'Número sin +'+sp.cc:'Ej: 595981123456')+'" value="'+esc(sp.local)+'"></div>';
  return h;
}
function wirePhoneField(root,id,onChange){
  var cc=root.querySelector('#'+id+'-cc'),inp=root.querySelector('#'+id);
  function read(){return joinPhone(cc.value,inp.value);}
  cc.onchange=function(){inp.placeholder=cc.value?'Número sin +'+cc.value:'Ej: 595981123456';if(onChange)onChange(read());};
  inp.oninput=function(){if(onChange)onChange(read());};
  return read;
}

function render(){
  if(state.view==='draw') return renderDraw();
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
  if(msg) h+='<div class="msg" role="alert">'+esc(msg)+'</div>';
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
    msg=long.length?'Nombre muy largo (máximo '+MAX_NAME+' letras).':'';save();render();var e=document.getElementById('nm');if(e)e.focus();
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
    msg='';save();render();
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
    state=defaults();msg='';showAll=false;save();render();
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
// Mientras una hoja está abierta, la página de atrás no recibe foco ni clics.
function setInert(on){
  [document.querySelector('.site-header'),document.getElementById('contenido'),document.querySelector('.footer')].forEach(function(el){
    if(!el)return; if(on)el.setAttribute('inert','');else el.removeAttribute('inert');
  });
}
function showSheet(d){document.body.appendChild(d);setInert(true);}
function hideSheet(d){if(d.parentNode)d.parentNode.removeChild(d);setInert(false);}
function sheet(label){
  var d=document.createElement('div');d.className='sheet';
  d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label',label);
  return d;
}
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
/* ---------- Compartir la configuración ---------- */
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
  if(!s){msg='El link de configuración está dañado. No se cambió nada.';return;}
  var phones=s.people.filter(function(p){return p.phone;}).length;
  linkRun++;linking=false;
  state={people:s.people,result:null,seen:[],view:'setup',secret:s.secret,test:s.test,base:state.base};
  // Un link falso podría cambiar un teléfono y mandar un link secreto a otra persona.
  msg=phones?'Configuración cargada. Revisa los teléfonos y los modos antes de sortear.':'';save();
}
function doDraw(){
  var d=drawSubset(),test=d.test,sub=d.sub;
  if(test&&d.idx.length<2){msg='Modo prueba: marca al menos 2 personas con "Prueba".';state.view='setup';render();return;}
  if(missingPhones().length){msg='';state.view='setup';render();return;}
  var long=state.people.filter(function(p){return p.name.length>MAX_NAME;}).map(function(p){return p.name.slice(0,20)+'…';});
  if(long.length){msg='Nombre muy largo (máximo '+MAX_NAME+' letras): '+long.join(', ');state.view='setup';render();return;}
  if(state.secret&&!cryptoOk()){msg='';state.view='setup';render();return;}
  var res=draw(sub);
  if(!res){msg='';state.view='setup';render();var p=document.getElementById('problem');if(p){p.setAttribute('tabindex','-1');p.focus();}return;}
  state.drawPeople=sub;state.testRun=test;
  state.result=res;state.seen=[];state.sent=[];state.sentPin=[];state.links=null;state.view='draw';showAll=false;msg='';save();
  if(state.secret)makeLinks();
  render();
}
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
  document.getElementById('back').onclick=function(){linkRun++;linking=false;state.view='setup';state.result=null;state.links=null;save();render();};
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
function renderDraw(){
  if(state.secret)return renderSecret();
  var h='<section class="intro"><p class="eyebrow">AMISTAD SECRETA</p><h1 class="display">Sorteo listo</h1><p class="lead">Pasa el celular. Cada persona toca su nombre, mira, y toca "Ocultar".</p></section><div class="list">';
  state.people.forEach(function(p,i){
    var s=state.seen.indexOf(i)>-1;
    h+='<button class="pick" data-i="'+i+'"><span>'+esc(p.name)+'</span><span class="seen">'+(s?'✓ ya vio':'')+'</span></button>';
  });
  h+='</div>';
  h+='<button class="button button-secondary full" id="org">'+(showAll?'🙈 Ocultar sorteo completo':'👁 Ver sorteo completo (organizador)')+'</button>';
  if(showAll){
    h+='<div class="card people">';
    state.people.forEach(function(p,i){
      h+='<div class="person"><div class="name">'+esc(p.name)+' → '+esc(state.people[state.result[i]].name)+'</div></div>';
    });
    h+='</div>';
  }
  h+='<div class="row tools"><button class="button button-secondary" id="back">Volver a las reglas</button><button class="button button-secondary" id="again">Sortear de nuevo</button></div>';
  app.innerHTML=h;
  [].forEach.call(app.querySelectorAll('[data-i]'),function(b){b.onclick=function(){show(+b.dataset.i);};});
  document.getElementById('org').onclick=function(){showAll=!showAll;render();};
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
/* ---------- Link secreto con PIN ---------- */
// El link se abre en la página ver/ de este mismo repo (ver/index.html + ver/ver.js), publicada en demos.mapagino.com.
// Formato (debe ser igual a decryptSecret() en ver/ver.js; si cambias uno, cambia el otro):
//   '#p=' + base64url([versión 1][salt 16 bytes][iv 12 bytes][AES-GCM(texto) + tag 16 bytes]) + '&k=' + PIN
//   (el PIN va dentro del mismo link: la página lo lee y abre sola; links viejos sin '&k=' piden el PIN)
//   clave = PBKDF2-SHA256(PIN, salt, 600000 vueltas) -> AES-GCM 256; additionalData = [versión]
//   texto = "da\nrecibe" o "da\nrecibe\n1" (1 = sorteo de prueba), sin relleno (versión 2: link corto).
//   La versión 1 (links ya enviados) rellenaba con bytes 0 hasta 128 bytes; ver/ver.js aún la abre.
// El PIN va dentro del link, así que quien tiene el link abre el secreto. Solo lo ven la
// persona que envía y la que recibe. No protege contra quien lee ese chat, ni contra quien
// usa este navegador: aquí se guardan el sorteo, los links y los PIN.
// Los links viejos '#v=' (XOR, sin PIN) los sigue abriendo la página ver/; esta app ya no los hace.
var PIN_ABC='ABCDEFGHJKMNPQRSTUVWXYZ23456789',PIN_LEN=6,LINK_VER=2,LINK_ROUNDS=600000;
function cryptoOk(){return !!(window.isSecureContext&&window.crypto&&crypto.subtle&&crypto.getRandomValues&&window.TextEncoder);}
function b64u(a){var s='';for(var i=0;i<a.length;i++)s+=String.fromCharCode(a[i]);return btoa(s).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
// PIN de 6 caracteres sin letras que se confunden (0 O 1 I L). Sin sesgo: se descartan los bytes >= 248.
function makePin(){
  var out='',b=new Uint8Array(16);
  while(out.length<PIN_LEN){crypto.getRandomValues(b);for(var i=0;i<b.length&&out.length<PIN_LEN;i++)if(b[i]<248)out+=PIN_ABC[b[i]%PIN_ABC.length];}
  return out;
}
function encPin(text,pin){
  var te=new TextEncoder(),salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),ver=new Uint8Array([LINK_VER]);
  return crypto.subtle.importKey('raw',te.encode(pin),'PBKDF2',false,['deriveKey']).then(function(base){
    return crypto.subtle.deriveKey({name:'PBKDF2',salt:salt,iterations:LINK_ROUNDS,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt']);
  }).then(function(key){
    return crypto.subtle.encrypt({name:'AES-GCM',iv:iv,additionalData:ver},key,te.encode(text));
  }).then(function(ct){
    var c=new Uint8Array(ct),o=new Uint8Array(29+c.length);
    o[0]=LINK_VER;o.set(salt,1);o.set(iv,17);o.set(c,29);
    return b64u(o);
  });
}
// Hace el PIN y el link de cada persona una sola vez, al sortear. Reenviar usa los mismos.
var linkRun=0,linking=false,linkErr='';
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
/* ---------- fin link secreto ---------- */
/* ---------- Listas de deseos (API) ---------- */
// API: repo privado amigo-secreto-api. A la API van nombres, teléfonos y SHA-256 del token de cada link.
// Nunca el token, el PIN ni quién le regala a quién. La clave del organizador queda en este navegador.
// La misma dirección va en ver/ver.js y en el CSP (connect-src) de index.html y ver/index.html.
var API_URL='https://amigo-api.carrascomori-ginoluis.workers.dev';
var CLOUD_KEY='amigo-secreto-api';
function cloudGet(){try{return JSON.parse(localStorage.getItem(CLOUD_KEY)||'null')||{};}catch(e){return {};}}
function cloudSet(c){try{localStorage.setItem(CLOUD_KEY,JSON.stringify(c));}catch(e){}}
function sha256hex(s){return crypto.subtle.digest('SHA-256',new TextEncoder().encode(s)).then(function(b){return [].map.call(new Uint8Array(b),function(x){return ('0'+x.toString(16)).slice(-2);}).join('');});}
function api(path,body,key){
  var h={'Content-Type':'application/json'};if(key)h.Authorization=key;
  return fetch(API_URL+path,{method:'POST',headers:h,body:JSON.stringify(body)}).then(function(r){
    return r.json().catch(function(){return {};}).then(function(j){j.status=r.status;return j;});
  },function(){return {status:0,error:'network'};});
}
var API_ERR={network:'No hay conexión con el servidor. Intenta otra vez.',slow_down:'Demasiados intentos. Espera un rato.',locked:'Demasiados códigos equivocados. Espera 24 horas.',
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
/* ---------- fin listas de deseos ---------- */
// Un link que apunta a esta app se abre en la página ver/.
if(/^#[vp]=[A-Za-z0-9_&=-]+$/.test(location.hash||''))location.replace(DEFAULT_BASE+location.hash);
else{load();importShared();render();window.addEventListener('hashchange',function(){if(/^#s=/.test(location.hash)){importShared();render();}});}
})();

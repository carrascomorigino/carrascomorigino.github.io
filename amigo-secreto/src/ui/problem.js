/* Box that says why the draw is impossible, with a "Quitar" button for each rule that fixes it. */

import {diagnose} from "../core/draw.js";
import {esc,list} from "./dom.js";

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

export {problemHtml};

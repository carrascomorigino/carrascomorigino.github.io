/* Phone field with a country list. */

import {COUNTRIES,splitPhone,joinPhone} from "../core/phone.js";
import {esc} from "./dom.js";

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

export {phoneFieldHtml,wirePhoneField};

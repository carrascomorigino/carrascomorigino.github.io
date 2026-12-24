/* Small screen helpers: escape text, join names, open and close a sheet (dialog). */

var app=document.getElementById('app');
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function list(names){return names.length<2?names.join(''):names.slice(0,-1).join(', ')+' y '+names[names.length-1];}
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

export {app,esc,list,sheet,showSheet,hideSheet};

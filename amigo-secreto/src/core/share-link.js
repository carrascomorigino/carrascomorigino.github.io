/* Link to share the setup ('#s=' + token). Pure logic, no DOM. */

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

export {MAX_NAME,MAX_PEOPLE,encodeSetup,decodeSetup,setupFromHash};

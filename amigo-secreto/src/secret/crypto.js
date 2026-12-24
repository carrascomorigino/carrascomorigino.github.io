/* PIN and encryption for the secret links. Runs in the browser (WebCrypto).
   El link se abre en la página ver/ de este mismo repo (ver/index.html + ver/ver.js), publicada en demos.mapagino.com.
   Formato (debe ser igual a decryptSecret() en ver/ver.js; si cambias uno, cambia el otro):
     '#p=' + base64url([versión 1][salt 16 bytes][iv 12 bytes][AES-GCM(texto) + tag 16 bytes]) + '&k=' + PIN
     (el PIN va dentro del mismo link: la página lo lee y abre sola; links viejos sin '&k=' piden el PIN)
     clave = PBKDF2-SHA256(PIN, salt, 600000 vueltas) -> AES-GCM 256; additionalData = [versión]
     texto = "da\nrecibe" o "da\nrecibe\n1" (1 = sorteo de prueba), sin relleno (versión 2: link corto).
     La versión 1 (links ya enviados) rellenaba con bytes 0 hasta 128 bytes; ver/ver.js aún la abre.
   El PIN va dentro del link, así que quien tiene el link abre el secreto. Solo lo ven la
   persona que envía y la que recibe. No protege contra quien lee ese chat, ni contra quien
   usa este navegador: aquí se guardan el sorteo, los links y los PIN.
   Los links viejos '#v=' (XOR, sin PIN) los sigue abriendo la página ver/; esta app ya no los hace.
*/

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

export {cryptoOk,encPin,makePin};

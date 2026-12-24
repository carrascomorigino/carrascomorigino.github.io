/* The draw: who gives to whom, and why a draw can be impossible. Pure logic, no DOM. */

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

export {draw,allowedLists,maxMatch,canDraw,diagnose};

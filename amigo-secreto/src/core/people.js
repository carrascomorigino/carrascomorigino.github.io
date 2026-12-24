/* Changes to the list of people. Pure logic, no DOM. */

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

export {movePerson};

/* Dates. Pure logic, no DOM. */

// Logo de Navidad: del 1 al 25 de diciembre (los dos incluidos), según la fecha de esta computadora.
function isXmas(d){return d.getMonth()===11&&d.getDate()>=1&&d.getDate()<=25;}

export {isXmas};

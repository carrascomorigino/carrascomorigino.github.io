/* Amigo secreto: start of the draw app. index.html loads this file.
   Folders:
     core/   pure logic, no DOM (Node tests: tests/app.test.js)
     secret/ PIN and secret links (WebCrypto)
     api/    wish-list server
     ui/     screens and sheets */

import {isXmas} from "./core/xmas.js";
import {DEFAULT_BASE} from "./config.js";
import {load} from "./state.js";
import {render} from "./ui/render.js";
import {importShared} from "./ui/share-sheet.js";

if(isXmas(new Date())){
  [].forEach.call(document.querySelectorAll('img[data-xmas]'),function(img){img.src=img.dataset.xmas;});
}
// Un link que apunta a esta app se abre en la página ver/.
if(/^#[vp]=[A-Za-z0-9_&=-]+$/.test(location.hash||''))location.replace(DEFAULT_BASE+location.hash);
else{load();importShared();render();window.addEventListener('hashchange',function(){if(/^#s=/.test(location.hash)){importShared();render();}});}

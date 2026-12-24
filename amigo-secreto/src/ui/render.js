/* Draw the screen again from 'state'. Every change calls render(). */

import {state} from "../state.js";
import {renderSetup} from "./setup-view.js";
import {renderDraw} from "./open-draw-view.js";

function render(){
  if(state.view==='draw') return renderDraw();
  return renderSetup();
}

export {render};

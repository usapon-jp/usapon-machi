// Keep the v15 test entry compatible with cached builds.
import {installTrialEntry as install} from '../winter-invite.js?v=18';
export function installTrialEntry(hud,play){
  install(()=>{hud.closeModal('mMenu');play();});
}

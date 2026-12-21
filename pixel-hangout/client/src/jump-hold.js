// Repeat at the normal jump cadence, independent of the OS key-repeat delay.
export function createJumpHold({jump,canJump,interval=32,setTimer=setInterval,clearTimer=clearInterval}){
 let timer=null,key=null;
 function stop(){if(timer!==null)clearTimer(timer);timer=null;key=null}
 function tick(){if(!canJump()){stop();return}jump()}
 return {
  start(code){if(key!==null)return false;if(!canJump())return false;key=code;tick();if(key!==null)timer=setTimer(tick,interval);return true},
  matches(code){return key!==null&&code===key},
  release(code){if(key===code)stop()},
  stop
 }
}

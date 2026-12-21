let context,ambientNode=null,ambientGain=null,ambientKind='off',ambientVol=0, muted = localStorage.getItem('pixel-sound') === 'off';
export function isMuted(){return muted}
export function toggleMuted(){muted=!muted;if(ambientGain&&context)ambientGain.gain.setTargetAtTime(muted?0:ambientVol,context.currentTime,.12);localStorage.setItem('pixel-sound',muted?'off':'on');return muted}
// Damped solid-body impact model: short wooden knocks and resin die clicks,
// not sustained white-noise scratching. Vary resonance and impact energy per bounce.
function diceClacks(c,t,kind){
 const rolls=kind==='dice-suspense'?[[0,1],[.092,.83],[.18,.76],[.31,.64],[.46,.58],[.64,.48],[.87,.40],[1.12,.34],[1.40,.31],[1.73,.28],[2.05,.22],[2.30,.16]]:kind==='dice-roll'?[[0,1],[.048,.88],[.104,.76],[.17,.73],[.25,.54],[.34,.43],[.44,.36],[.55,.22],[.63,.14]]:kind==='dice-grand-land'?[[0,1],[.042,.28]]:[[0,.75]];
 const final=kind.includes('land');
 for(const [i,[off,energy]] of rolls.entries()){
  const dur=.055,n=Math.floor(c.sampleRate*dur),buffer=c.createBuffer(1,n,c.sampleRate),samples=buffer.getChannelData(0),pitch=.90+Math.random()*.20;
  const modes=[[196,11,.8],[392,7,.44],[715,4.5,.25],[1390,2.7,.17],[2250,1.5,.09]];
  for(let j=0;j<n;j++){
   const tm=j/c.sampleRate,attack=Math.min(1,tm/.00065);let v=0;
   for(const [hz,ms,amp] of modes){v+=amp*Math.sin(2*Math.PI*hz*pitch*tm)*Math.exp(-tm/(ms/1000))}
   // Tiny sub-millisecond transient adds contact definition without a hiss.
   v+=.045*(Math.random()*2-1)*Math.exp(-tm/.00045);
   samples[j]=v*attack*.55;
  }
  const node=c.createBufferSource(),gain=c.createGain(),filter=c.createBiquadFilter();node.buffer=buffer;filter.type='lowpass';filter.frequency.value=final?2400:2850;filter.Q.value=.52;gain.gain.value=(final?.12:.105)*energy;node.connect(filter);filter.connect(gain);gain.connect(c.destination);node.start(t+off);
 }
}
export function sound(kind='click'){
  if(muted)return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if(context.state==='suspended')context.resume().catch(()=>{});
    const t=context.currentTime;
    if(kind.startsWith('dice-')){diceClacks(context,t,kind);if(kind==='dice-roll'||kind==='dice-land')return;}
    if(kind.startsWith('step-')){
      const surface=kind.slice(5),spec=({grass:[1100,.025,.055],stone:[300,.032,.038],sand:[650,.022,.075],wood:[360,.025,.07],snow:[1300,.012,.13],bridge:[260,.028,.10],dirt:[500,.023,.065],mud:[240,.02,.08]})[surface]||[900,.02,.05];
      const [hz,vol,dur]=spec,n=Math.floor(context.sampleRate*dur),buf=context.createBuffer(1,n,context.sampleRate),v=buf.getChannelData(0);
      for(let i=0;i<n;i++){const q=i/n;v[i]=(Math.random()*2-1)*Math.pow(1-q,surface==='snow'?1.5:3)*(surface==='snow'?Math.min(1,q*15):1);}
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();noise.buffer=buf;filter.type='lowpass';filter.frequency.value=hz;gain.gain.value=vol;noise.connect(filter);filter.connect(gain);gain.connect(context.destination);noise.start(t);if(surface==='wood'||surface==='bridge'){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(surface==='bridge'?102:155,t);o.frequency.exponentialRampToValueAtTime(surface==='bridge'?67:100,t+.08);g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(surface==='bridge'?.018:.012,t+.008);g.gain.exponentialRampToValueAtTime(.0001,t+.10);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.11)}return;
    }
    const notes={'npc-gasp':[[390,.09,0,.045],[730,.11,.03,.03],[1040,.13,.1,.018],[620,.08,.20,.014]],'dice-suspense':[[150,.10,0,.025],[190,.10,.13,.025],[214,.10,.26,.027],[242,.12,.42,.028],[270,.13,.60,.03],[303,.14,.82,.034],[340,.16,1.08,.036],[394,.19,1.39,.039],[440,.23,1.81,.043]],'dice-grand-land':[[92,.44,0,.063],[185,.26,0,.044],[392,.31,.04,.037],[523,.42,.09,.036],[784,.43,.16,.032]],'dice-roll':[[145,.08,0,.018],[192,.08,.11,.02],[162,.08,.22,.018],[236,.08,.35,.019]],'dice-land':[[240,.06,0,.035],[523,.18,.045,.028]],'loot-rare':[[392,.17,0,.035],[587,.22,.09,.035],[784,.34,.18,.045]],'loot-epic':[[440,.18,0,.036],[659,.21,.09,.04],[880,.26,.18,.045],[1109,.4,.28,.035]],'loot-mythic':[[330,.30,0,.032],[523,.20,.09,.036],[659,.2,.18,.038],[784,.3,.27,.04],[1047,.48,.38,.04],[1568,.52,.48,.022]],discover:[[523.25,.38,0,.035],[659.25,.36,.09,.031],[783.99,.4,.19,.03],[1046.5,.6,.31,.027],[1318.51,.54,.40,.016]],impact:[[130,.13,0,.045],[240,.08,.015,.025]],critical:[[155,.15,0,.045],[523,.10,.045,.028],[784,.18,.10,.03]],miss:[[260,.1,0,.024],[195,.12,.045,.018]],dash:[[360,.07,0,.027],[520,.10,.035,.024]],dodge:[[480,.10,0,.024],[660,.13,.06,.023]],click:[[420,.07,0,.035],[630,.06,.015,.021]],choose:[[540,.08,0,.024]],join:[[392,.17,0,.035],[523,.19,.08,.035],[659,.26,.16,.038]],spell:[[349,.16,0,.028],[698,.18,.06,.024]],chat:[[780,.1,0,.021],[980,.08,.04,.012]],jump:[[210,.07,0,.023],[320,.1,.025,.017]],travel:[[330,.17,0,.03],[495,.18,.07,.03],[660,.21,.14,.025]],error:[[210,.13,0,.035],[150,.18,.08,.026]]}[kind]||[];
    for(const [f,d,offset,volume] of notes){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+offset);o.frequency.exponentialRampToValueAtTime(f*.87,t+offset+d);g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(volume,t+offset+.009);g.gain.exponentialRampToValueAtTime(.0001,t+offset+d);o.connect(g);g.connect(context.destination);o.start(t+offset);o.stop(t+offset+d+.01)}
  }catch{}
}
// Procedurally generated quiet loop. All users hear the host-selected ambience
// after a local audio gesture, and retain their own mute control.
// Several nearby NPCs make short, staggered startled voices. This is original
// synthetic game audio, deliberately gentle, and uses the same mute control.
export function npcScaredVoices(count=1){
 if(muted)return;try{context ||=new (window.AudioContext||window.webkitAudioContext)();if(context.state==='suspended')context.resume().catch(()=>{});const t=context.currentTime;
 const voices=Math.min(9,Math.max(1,Math.trunc(count)||1));
 for(let i=0;i<voices;i++){const at=t+i*.075+Math.random()*.035,d=.22+Math.random()*.12,base=260+Math.random()*240,o=context.createOscillator(),h=context.createOscillator(),g=context.createGain(),f=context.createBiquadFilter();o.type='triangle';h.type='sine';o.frequency.setValueAtTime(base,at);o.frequency.exponentialRampToValueAtTime(base*1.7,at+.065);o.frequency.exponentialRampToValueAtTime(base*.72,at+d);h.frequency.setValueAtTime(base*2.1,at);h.frequency.exponentialRampToValueAtTime(base*3.4,at+.065);h.frequency.exponentialRampToValueAtTime(base*1.3,at+d);const overtone=context.createGain();overtone.gain.value=.14;h.connect(overtone);overtone.connect(g);o.connect(g);g.gain.setValueAtTime(.0001,at);g.gain.exponentialRampToValueAtTime(.024/Math.sqrt(voices),at+.025);g.gain.exponentialRampToValueAtTime(.0001,at+d);f.type='lowpass';f.frequency.value=1700;g.connect(f);f.connect(context.destination);o.start(at);h.start(at);o.stop(at+d+.015);h.stop(at+d+.015)}
 }catch{}
}
export function ambientSound(kind='off',volume=35){
 const specs={rain:[1600,.055],wind:[380,.036],ocean:[540,.045],forest:[940,.020]},spec=specs[kind];ambientVol=spec?spec[1]*Math.max(0,Math.min(100,volume))/100:0;
 try{
  if(!context){if(kind==='off')return;context=new (window.AudioContext||window.webkitAudioContext)()}
  if(ambientNode&&ambientKind!==kind){const old=ambientNode;ambientGain?.gain.setTargetAtTime(0,context.currentTime,.12);setTimeout(()=>{try{old.stop()}catch{}},500);ambientNode=null;ambientGain=null}
  if(!spec){ambientKind='off';return}
  if(!ambientNode){const len=context.sampleRate*4,buffer=context.createBuffer(1,len,context.sampleRate),data=buffer.getChannelData(0);let low=0;
   for(let i=0;i<len;i++){low=.92*low+.08*(Math.random()*2-1);const wave=kind==='ocean'?.42+.58*(.5+.5*Math.sin(i/len*Math.PI*2)):kind==='wind'?.55+.45*Math.sin(i/len*Math.PI*2)**2:1;data[i]=(kind==='rain'?Math.random()*2-1:low)*wave}
   const node=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();node.buffer=buffer;node.loop=true;filter.type='lowpass';filter.frequency.value=spec[0];gain.gain.value=0;node.connect(filter);filter.connect(gain);gain.connect(context.destination);node.start();ambientNode=node;ambientGain=gain;ambientKind=kind
  }ambientGain.gain.setTargetAtTime(muted?0:ambientVol,context.currentTime,.2);
 }catch{}
}
export function installFeedback(){
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b||b.disabled||b.id==='sound'||b.hasAttribute('data-dir'))return;
    sound();b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse')
  });
}

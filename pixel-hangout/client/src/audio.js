let context, muted = localStorage.getItem('pixel-sound') === 'off';
export function isMuted(){return muted}
export function toggleMuted(){muted=!muted;localStorage.setItem('pixel-sound',muted?'off':'on');return muted}
export function sound(kind='click'){
  if(muted)return;
  try {
    context ||= new (window.AudioContext || window.webkitAudioContext)();
    if(context.state==='suspended')context.resume().catch(()=>{});
    const t=context.currentTime;
    if(kind.startsWith('step-')){
      const surface=kind.slice(5),spec=({grass:[1100,.025,.055],stone:[300,.032,.038],sand:[650,.022,.075],wood:[180,.029,.05],snow:[2100,.02,.08],dirt:[500,.023,.065],mud:[240,.02,.08]})[surface]||[900,.02,.05];
      const [hz,vol,dur]=spec,n=Math.floor(context.sampleRate*dur),buf=context.createBuffer(1,n,context.sampleRate),v=buf.getChannelData(0);
      for(let i=0;i<n;i++)v[i]=(Math.random()*2-1)*Math.pow(1-i/n,3);
      const noise=context.createBufferSource(),filter=context.createBiquadFilter(),gain=context.createGain();noise.buffer=buf;filter.type='lowpass';filter.frequency.value=hz;gain.gain.value=vol;noise.connect(filter);filter.connect(gain);gain.connect(context.destination);noise.start(t);return;
    }
    const notes={click:[[420,.07,0,.035],[630,.06,.015,.021]],choose:[[540,.08,0,.024]],join:[[392,.17,0,.035],[523,.19,.08,.035],[659,.26,.16,.038]],spell:[[349,.16,0,.028],[698,.18,.06,.024]],chat:[[780,.1,0,.021],[980,.08,.04,.012]],jump:[[210,.07,0,.023],[320,.1,.025,.017]],travel:[[330,.17,0,.03],[495,.18,.07,.03],[660,.21,.14,.025]],error:[[210,.13,0,.035],[150,.18,.08,.026]]}[kind]||[];
    for(const [f,d,offset,volume] of notes){const o=context.createOscillator(),g=context.createGain();o.type='sine';o.frequency.setValueAtTime(f,t+offset);o.frequency.exponentialRampToValueAtTime(f*.87,t+offset+d);g.gain.setValueAtTime(.0001,t+offset);g.gain.exponentialRampToValueAtTime(volume,t+offset+.009);g.gain.exponentialRampToValueAtTime(.0001,t+offset+d);o.connect(g);g.connect(context.destination);o.start(t+offset);o.stop(t+offset+d+.01)}
  }catch{}
}
export function installFeedback(){
  document.addEventListener('click',event=>{
    const b=event.target.closest('button');if(!b||b.disabled||b.id==='sound'||b.hasAttribute('data-dir'))return;
    sound();b.classList.remove('pulse');void b.offsetWidth;b.classList.add('pulse')
  });
}

export function playPositionalGuardFootstep(bus,event){
  const {ctx,noise,output,pitch}=bus
  const now=ctx.currentTime
  const gravel=event.type==='gravel'
  const pan=ctx.createStereoPanner()
  pan.pan.value=event.x/403-1
  pan.connect(output)
  const speed=pitch()
  for(let i=0;i<(gravel?4:1);i++){
    const source=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    const gain=ctx.createGain()
    const at=now+i*.016
    source.buffer=noise
    source.playbackRate.value=speed
    filter.type='bandpass'
    filter.frequency.value=(gravel?1700+i*700:340)*speed
    filter.Q.value=.88
    gain.gain.setValueAtTime(.0001,at)
    gain.gain.linearRampToValueAtTime(event.quiet?.026:.104,at+.005)
    gain.gain.exponentialRampToValueAtTime(.0001,at+.096)
    source.connect(filter).connect(gain).connect(pan)
    source.start(at,.12*i)
    source.stop(at+.11)
  }
  const heel=ctx.createOscillator()
  const body=ctx.createGain()
  heel.type='sine'
  heel.frequency.value=112*speed
  heel.frequency.exponentialRampToValueAtTime(48,now+.09)
  body.gain.value=event.quiet?.014:.06
  body.gain.exponentialRampToValueAtTime(.0001,now+.11)
  heel.connect(body).connect(pan)
  heel.start(now)
  heel.stop(now+.12)
}

export function wakeGlasshouseAudio(){
  const ctx=new AudioContext()
  const output=ctx.createGain()
  output.gain.value=.72
  const limiter=ctx.createDynamicsCompressor()
  limiter.threshold.value=-14
  output.connect(limiter).connect(ctx.destination)
  const noise=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate)
  const samples=noise.getChannelData(0)
  let seed=735109
  function variation(){
    seed=(Math.imul(seed,1664525)+1013904223)>>>0
    return seed/4294967296
  }
  for(let i=0;i<samples.length;i++) samples[i]=variation()*2-1
  return {ctx,output,noise,pitch:()=>.96+.08*variation()}
}

export function drainCourtSounds(bus,s,foley){
  if(s.alert>.5&&s.clock>=(s.pulse||0)){
    s.pulse=s.clock+1-s.alert*.55
    s.sounds.push({type:'pulse',x:s.p.x})
  }
  if(bus){
    bus.output.gain.setTargetAtTime(s.muted?0:.72,bus.ctx.currentTime,.01)
    if(!s.muted){
      for(const sound of s.sounds){
        if(sound.type==='step'||sound.type==='gravel'){
          playPositionalGuardFootstep(bus,sound)
        }else{
          foley(bus,sound,s.alert)
        }
      }
    }
  }
  s.sounds.length=0
}


export function playStealthSteamAndCrankFoley(bus,event,alert){
  const {ctx,output,noise,pitch}=bus
  const at=ctx.currentTime
  const pan=ctx.createStereoPanner()
  pan.pan.value=Math.max(-1,Math.min(1,event.x/403-1))
  pan.connect(output)
  function ring(note,offset,duration,level){
    const voice=ctx.createOscillator()
    const amp=ctx.createGain()
    const start=at+offset
    voice.type='sine'
    voice.frequency.value=note*pitch()
    amp.gain.setValueAtTime(.0001,start)
    amp.gain.linearRampToValueAtTime(level,start+.006)
    amp.gain.exponentialRampToValueAtTime(level*.38,start+duration*.24)
    amp.gain.linearRampToValueAtTime(level*.3,start+duration*.52)
    amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
    voice.connect(amp).connect(pan)
    voice.start(start)
    voice.stop(start+duration+.01)
  }
  function hiss(freq,delay,duration){
    const src=ctx.createBufferSource()
    const filter=ctx.createBiquadFilter()
    const amp=ctx.createGain()
    const start=at+delay
    src.buffer=noise
    src.playbackRate.value=pitch()
    filter.type='bandpass'
    filter.frequency.setValueAtTime(freq,start)
    filter.frequency.exponentialRampToValueAtTime(freq*.38,start+duration)
    amp.gain.setValueAtTime(.0001,start)
    amp.gain.linearRampToValueAtTime(.24,start+.012)
    amp.gain.exponentialRampToValueAtTime(.0001,start+duration)
    src.connect(filter).connect(amp).connect(pan)
    src.start(start)
    src.stop(start+duration)
  }
  switch(event.type){
    case 'crank':
      for(let i=0;i<5;i++){
        hiss(1250,.08*i,.09)
        ring(208+i*28,.08*i,.14,.072)
      }
      ring(87,.39,.35,.11)
      break
    case 'alarm':
      for(let i=0;i<3;i++){
        ring(234+i*56,.16*i,.39,.13)
        ring(350+i*84,.16*i,.37,.06)
      }
      break
    case 'chime':
    case 'seal':
      ring(660,0,.75,.1)
      ring(990,.09,.68,.07)
      ring(1320,.19,.8,.045)
      break
    case 'steam':
      hiss(4600,0,1.53)
      hiss(2200,.15,1.5)
      break
    case 'dash':
      hiss(940,0,.29)
      break
    case 'pebble':
      hiss(2800,0,.07)
      ring(480,.04,.14,.06)
      ring(320,.13,.1,.04)
      break
    case 'pulse':
      ring(74+alert*30,0,.19,.15)
      ring(65,.15,.17,.09)
      break
    default:
      hiss(2450,0,.09)
      ring(497,0,.13,.076)
      ring(321,.096,.12,.05)
  }
}


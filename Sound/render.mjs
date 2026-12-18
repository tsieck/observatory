// Observatory · run node Sound/render.mjs to regenerate this soundscape.
// Supply an optional output path for a 20-second default stereo preview.
// Four circular beds and six independently shuffled phrases. No samples or dependencies.
const seed = 0x53544152
import { mkdirSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
const folder = fileURLToPath(new URL('../Resources/audio/', import.meta.url))
mkdirSync(folder, {recursive:true})
const sr = 16000, tau = Math.PI * 2
const sin = Math.sin, cos = Math.cos, exp = Math.exp, sqrt = Math.sqrt
let state = seed
function random() {
  state ^= state << 13; state ^= state >>> 17; state ^= state << 5
  return (state >>> 0) / 4294967296
}
const range = (a,b) => a + (b-a)*random()
const white = () => (random()+random()+random()-1.5)*2
const array = n => new Float32Array(n)
const stereo = n => [array(n),array(n)]
const samples = seconds => Math.round(seconds * sr)
const toDB = x => (20*Math.log10(x)).toFixed(1)

function wav(path, audio) {
  let n = audio[0].length, data = Buffer.alloc(44 + n*4)
  data.write('RIFF',0); data.writeUInt32LE(n*4+36,4); data.write('WAVEfmt ',8)
  data.writeUInt32LE(16,16); data.writeUInt16LE(1,20); data.writeUInt16LE(2,22)
  data.writeUInt32LE(sr,24); data.writeUInt32LE(sr*4,28)
  data.writeUInt16LE(4,32); data.writeUInt16LE(16,34)
  data.write('data',36); data.writeUInt32LE(n*4,40)
  for (let ch=0;ch<2;ch++) for (let i=0;i<n;i++) {
    let v = Math.round(audio[ch][i]*32768)
    if (Math.abs(v)>=32767 || !Number.isFinite(v)) throw Error(path+': invalid sample')
    data.writeInt16LE(v,44+4*i+2*ch)
    audio[ch][i]=v/32768
  }
  writeFileSync(path,data)
}

// Constant-peak bandpass, warmed up on the tail before filtering a loop.
function band(x,hz,q,wrap=false) {
  const w = tau*hz/sr, a = sin(w)/(2*q)
  const p = a/(1+a), k1 = 2*cos(w)/(1+a), k2 = (a-1)/(a+1)
  let x1=0,x2=0,y1=0,y2=0
  for(let i=wrap?-Math.min(x.length,samples(.65)):0;i<x.length;i++) {
    let j=i<0?i+x.length:i, v=x[j], y=p*(v-x2)+k1*y1+k2*y2
    x2=x1; x1=v; y2=y1; y1=y
    if(i>=0) x[j]=y
  }
}
function scale(x,target) {
  let sum=0
  for(let i=0;i<x.length;i++) sum+=x[i]*x[i]
  let gain=target/sqrt(sum/x.length)
  for(let i=0;i<x.length;i++) x[i]*=gain
}
function bed(audio, hz, q, amount, width, envelope) {
  let n=audio[0].length
  for(let channel=0; channel<3; channel++) {
    let x=array(n)
    for(let i=0;i<n;i++) x[i]=white()
    band(x,hz,q,true); band(x,hz,q*.72,true)
    scale(x, amount*(channel===2?sqrt(1-width*width):width))
    for(let i=0;i<n;i++){
      let v=x[i]*envelope(i/n)
      if(channel!==1) audio[0][i]+=v
      if(channel!==0) audio[1][i]+=v
    }
  }
}
// Each event is written into a circular buffer. The instrument keeps ringing
// at the head if it was struck near the end. Each sound has an independent pan and
// very short damped reflections.
function place(audio,x,time,amp,pan,room) {
  const n=audio[0].length
  for(let ch=0;ch<2;ch++){
    let p=(2*ch-1)*pan
    let offset=samples(time+.00031*(1-p))
    for(let k=0;k<4;k++){
      let delayed = k === 0 ? 0 : k === 1 ? .0083+.004*ch : k === 2 ? .024-.0031*ch : .047+.0067*ch
      let volume = amp * (k===0 ? sqrt(1+p) : room*[0,.34,.21,.125][k]*sqrt(1-.5*p))
      if(!volume) continue
      let j=(offset + samples(delayed)+n)%n, lp=0
      for(let i=0;i<x.length;i++){
        lp+=.36*(x[i]-lp)
        audio[ch][j]+=volume*(k===0 ? x[i] : lp)
        if(++j===n) j=0
      }
    }
  }
}
// Shape the attack and spectrum independently for brief, filtered transients.
function burst(x,hz,q,attack,decay,gain,delay=0) {
  let offset=samples(delay), l=Math.min(x.length-offset,samples(decay*7)), y=array(l)
  for(let i=0;i<l;i++) y[i]=white()
  band(y,hz,q); band(y,hz,Math.min(q,.95))
  scale(y,gain)
  for(let i=0;i<l;i++){
    const t=i/sr
    x[i+offset]+=y[i]*exp(-t/decay)*(1-exp(-t/attack))
  }
}
function ring(x,hz,attack,decay,gain,change=0,delay=0){
  let offset=samples(delay), l=Math.min(x.length-offset,samples(decay*8))
  for(let i=0;i<l;i++){
    let t=i/sr
    x[i+offset]+=gain*sin(tau*hz*(t+change*.016*(1-exp(-t/.016))))*exp(-t/decay)*(1-exp(-t/attack))
  }
}
function swell(...modes){
  const list=modes.map(([n,a])=>[tau*n,a,tau*random()])
  return t=>{let v=1;for(let i=0;i<list.length;i++) v+=list[i][1]*sin(list[i][0]*t+list[i][2]);return v}
}

function stats(audio) {
  let peak=0,squares=0,mean=0
  for(let x of audio) for(let i=0;i<x.length;i++){
    peak=Math.max(peak,Math.abs(x[i])); squares+=x[i]*x[i]; mean+=x[i]
  }
  let n=audio.length*audio[0].length
  let rms=sqrt(squares/n)
  return {peak,rms,mean:mean/n}
}
function report(name,a){
  let {peak,rms,mean}=stats(a)
  console.log(name, a[0].length/sr+' s', 'peak', toDB(peak),'rms',toDB(rms),'dBFS, DC',mean.toFixed(7))
}
function bake(name,layer,rms,knee){
  let gain=rms/stats(layer).rms
  for(let x of layer) for(let i=0;i<x.length;i++) x[i]=knee*Math.tanh(gain*x[i]/knee)
  wav(folder+name+'.wav',layer)
  report(name,layer)
  return layer
}

// Gentle multi-tap diffusion. Alternating arrival directions soften the image
// and give even the longest voices a smooth tail at the wrap point.
function scatter(a,x,at,level,pan,size=1,damping=.39) {
  place(a,x,at,level,pan,.42)
  const wet=x.slice()
  for (let i=0;i<14;i++) {
    let s=0
    if(i%3===0) for(let j=0;j<wet.length;j++) wet[j]=s+=.39*(wet[j]-s)
    let delay=(.041+i*.048+.009*i*i)*size*range(.94,1.06)
    place(a,wet,at+delay,level*damping*exp(-i*.19)*range(.7,1.18),range(-.8,.8),0)
  }
}

function render(beds,events) {
  const tracks=beds.map(([name,generate,rms,knee])=>bake(name,generate(),rms,knee))
  let top=0
  for(let n=0;n<events.length;n++){
    const a=events[n]()
    wav(folder+'echo-'+(n+1)+'.wav',a)
    top=Math.max(top,stats(a).peak)
    report('echo-'+(n+1),a)
    if(n===0) tracks.push(a)
  }
  const bound=tracks.slice(0,4).reduce((sum,t)=>sum+stats(t).peak,top)
  console.log('Upper bound at full volume',toDB(bound),'dBFS')
  if(!(bound<.985)) throw Error('Rebalance peak headroom before release.')
  if(process.argv[2]){
    let a=stereo(samples(20))
    for(let j=0;j<tracks.length;j++) for(let ch=0;ch<2;ch++){
      let y=a[ch],x=tracks[j][ch],gain=j<2?.38:.50,offset=j===4?samples(5.7):0
      for(let i=offset;i<y.length;i++){
        if(j===4 && i>=offset+x.length)break
        let v=Math.min(1,i/samples(1.3),(y.length-i)/samples(.6))
        y[i]+=v*v*(3-2*v)*x[(i-offset)%x.length]*gain
      }
    }
    wav(process.argv[2],a)
    report('preview',a)
  }
}

// D Dorian, eight measures in slow 4/4. The harmony and answering chimes
// share a 48-second form. Soft upper partials and the open-fifth drone
// rotate on other periods, so their relative phases change on each pass.
const hz=n=>440*2**((n-69)/12)
const beat=1.5, cycle=32*beat
const score=[
  [38,50,57,60,65], // Dm7
  [43,50,57,59,64], // G6/9
  [36,48,55,62,64], // Cadd9
  [45,52,55,62,64], // A7sus4
  [38,50,57,65,69], // Dm
  [43,50,57,59,62], // Gadd9
  [40,52,55,59,62], // Em7
  [45,52,57,60,67]  // Am7
]

function velvet(a,midi,start,duration,level,pan) {
  const f=hz(midi), n=samples(duration)
  // Slow, unrelated bow pressure on three detuned, near-sine partials.
  let p=range(0,tau), q=range(0,tau), r=range(0,tau)
  const offset=tau*range(.081,.204)
  for(let i=0,k=(samples(start)+a[0].length)%a[0].length;i<n;i++,k=(k+1)%a[0].length){
    let t=i/sr,u=i/n,phi=tau*f*t+.13*sin(t*2.56+q)+p
    let env=sin(Math.PI*u)**1.9*(.92+.08*cos(q+t*1.75))
    let inner=sin(phi)+.137*cos(2*phi+.2*sin(2*t))+.053*cos(3*phi+.5*sin(t))
    let wings=.34*sin(phi+q+offset*t)+.26*sin(phi+r-offset*1.36*t)
    a[0][k]+=level*env*sqrt(1-pan)*(inner+wings)
    a[1][k]+=level*env*sqrt(1+pan)*(inner+.32*sin(phi+q+1.35+offset*t)+.28*sin(phi+r-1.3-offset*1.36*t))
  }
}
function continuum(){
  let a=stereo(samples(cycle))
  for(let k=0;k<score.length;k++)for(let voice=0;voice<5;voice++){
    let at=k*4*beat+range(-.28,.28)
    let duration=range(11.4,13.4)
    velvet(a,score[k][voice],at+beat*2-duration/2,duration,[.81,.61,.44,.375,.19][voice],[.01,.08,-.27,.32,-.18][voice])
  }
  return a
}
function ether(){
  const length=51.277,a=stereo(samples(length))
  const wave=swell([1,.26],[2,.09],[5,.14],[16,.05])
  for(let [f,volume] of [[89,.24],[167,.15],[327,.13],[600,.11],[1300,.064],[2480,.037],[4850,.011]]){
    bed(a,f,.95,volume,.76,wave)
  }
  for(let j=0;j<8;j++){
    velvet(a,38,length*j/8-6,range(12,16),.44,.02)
    velvet(a,45,length*j/8-3,range(10,14),.33,-.13)
    velvet(a,j%2?62:69,length*j/8-1,range(12,16),.091,j%2?.29:-.34)
  }
  return a
}
// Mallets and long glass tubes. High partials fade earlier and diverge
// slightly in pitch. A small hammer sound diffuses into the tail.
function bell(midi,small=false){
  const f=hz(midi),x=array(samples(small?5.1:8.25)), touch=range(.85,1.11)
  const attack=small?.047:.025
  for(let [ratio,amp,fall] of [[1,1,1.83],[2.003,.27,.92],[3.012,.122,.82],[4.136,.052,.44],[5.05,.022,.22]]){
    if(f*ratio>6200)continue
    let initial=range(0,tau), freq=tau*f*ratio
    for(let i=0;i<x.length;i++){
      let t=i/sr
      let env=exp(-t/(touch*fall*(small?.71:1)))*(1-exp(-t/attack))*Math.min(1,(x.length-i)/samples(.8))**2
      x[i]+=amp*env*sin(initial+freq*t+.052*sin(t*6.2))*(.83+.17*cos(t*3.1))
    }
  }
  burst(x,Math.min(3200,4*f),1.2,.022,.13,.041)
  return x
}
function arcs(){
  // Four related two-bar gestures. The penultimate gesture illuminates
  // the Dorian sixth B. A short, quiet response opens the next cycle.
  const phrases=[
    [[.0,62,.9],[.73,69,.52],[1.49,72,.58],[3,65,.48]],
    [[.0,67,.76],[.75,71,.51],[1.5,74,.47],[2.99,69,.56]],
    [[.0,64,.74],[1.5,67,.47],[2,72,.38],[3.25,67,.31]],
    [[.0,69,.83],[1,64,.46],[2.5,62,.43]],
    [[.0,62,.89],[.75,69,.58],[1.49,77,.31],[3,72,.56]],
    [[.0,71,.72],[.75,74,.45],[2.25,69,.48],[3.23,67,.38]],
    [[.0,64,.81],[.75,71,.49],[1.5,74,.38],[2.99,67,.43]],
    [[.0,69,.73],[1,64,.43],[2.51,60,.47]]
  ]
  const a=stereo(samples(cycle))
  for(let bar=0;bar<8;bar++) for(let [offset,pitch,gain] of phrases[bar]){
    const when=(bar*4+offset)*beat+.22+range(-.024,.024),pan=range(-.47,.47)
    let tone=bell(pitch)
    scatter(a,tone,when,gain,pan,1.38,.32)
    place(a,tone,when+beat*.75,gain*.185,-pan,.9)
    place(a,tone,when+beat*1.5,gain*.091,pan,.5)
  }
  return a
}
function orbit(){
  const duration=43.719,a=stereo(samples(duration))
  for(let [at,pitch,pan,gain] of [[2.6,81,-.46,.45],[6.8,74,.34,.63],[11.1,69,.36,.47],[18.6,76,-.38,.43],[28.1,74,.48,.65],[30.52,81,-.42,.44],[39.1,69,.23,.54]]) {
    scatter(a,bell(pitch,true),at,gain,pan,1.27,.44)
    velvet(a,pitch-12,at-2.5,8,.11,-pan)
  }
  return a
}
// These drifting harmonics may begin anywhere in the score. Stay close to
// the D/A pedal and swell in gently to avoid introducing an off-grid beat.
function transit(index){
  const a=stereo(samples(11.25))
  const notes=[[57,69,74],[50,57,69],[62,69,81],[45,57,64],[57,62,74],[50,69,76]][index]
  for(let k=0;k<3;k++){
    const length=range(6.4,8.1)
    velvet(a,notes[k],.17+k*1.24,length,[.018,.011,.006][k],[-.53,.52,.19][k])
  }
  return a
}
render([
  ['air',arcs,.026,.19],
  ['hull',orbit,.009,.113],
  ['drift',continuum,.049,.241],
  ['hydrophone',ether,.024,.149]
],Array.from({length:6},(_,i)=>()=>transit(i)))

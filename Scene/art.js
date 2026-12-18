// Painter in design coordinates. Cache detailed layers at the viewport resolution.
function painter(g){
  const line=(c,w,...v)=>{g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.strokeStyle=c;g.lineWidth=w;g.stroke()};
  const poly=(c,...v)=>{g.beginPath();for(let i=0;i<v.length;i+=2)g.lineTo(v[i],v[i+1]);g.closePath();g.fillStyle=c;g.fill()};
  const box=(c,x,y,w,h,r=0)=>{g.fillStyle=c;if(!r)g.fillRect(x,y,w,h);else{g.beginPath();g.roundRect(x,y,w,h,r);g.fill()}};
  const oval=(c,x,y,a,b=a,theta=0)=>{g.fillStyle=c;g.beginPath();g.ellipse(x,y,Math.abs(a),Math.abs(b),theta,0,Math.PI*2);g.fill()};
  function ramp(x,y,u,v,...colors){const r=g.createLinearGradient(x,y,u,v);colors.forEach((c,i)=>r.addColorStop(i/(colors.length-1),c));return r}
  function haze(c,x,y,a,b=a,k=1){
    g.save();g.translate(x,y);g.scale(a,b);g.globalCompositeOperation='lighter';g.globalAlpha*=k;
    const r=g.createRadialGradient(0,0,0,0,0,1);r.addColorStop(0,c);r.addColorStop(.21,c+'7f');r.addColorStop(.53,c+'29');r.addColorStop(1,c+'00');
    box(r,-1,-1,2,2);g.restore();
  }
  return {line,poly,box,oval,ramp,haze};
}
function seedRand(start){return ()=>((start=(Math.imul(start,1664525)+1013904223)>>>0)/4294967296);}
function sheet(w,h,func){
  const cv=document.createElement('canvas');cv.width=w;cv.height=h;
  const g=cv.getContext('2d');g.scale(h/1000,h/1000);func(g,1000*w/h);return cv;
}
const tau=Math.PI*2, {sin,cos,atan2,abs,floor,exp,pow,min,max,sqrt}=Math;
const wrap=(x,size)=>((x%size)+size)%size;


function globe(id){
  const pix=396, c=document.createElement('canvas');c.width=c.height=pix;
  const g=c.getContext('2d'),rgba=g.createImageData(pix,pix);
  const tones=[[166,134,246],[51,174,219],[244,116,69],[224,111,166],[73,213,176],[235,189,108]];
  const hue=tones[wrap(id,tones.length)],r=seedRand(719+id);
  const heights=[r()*4,r()*14,r()*22,r()*24];
  for(let y=0;y<pix;y++)for(let x=0;x<pix;x++){
    let u=(x+.5)*2/pix-1,v=(y+.5)*2/pix-1;
    const sq=u*u+v*v;
    if(sq>=1)continue;
    const z=sqrt(1-sq);
    // Project cloud bands onto a sphere, distort them around an oval storm.
    const q=v+.125*z;
    const dx=u+.22,dy=v-.10;
    const storm=exp(-52*(dx*dx*.38+dy*dy*2.6));
    const lat=q+.019*sin(q*26+heights[0]+u*13)+.033*sin(u*6+q*15+id)+.012*sin(17*u-4*q)+.064*storm*sin(u*13);
    const clouds=.7+.18*sin(lat*18+heights[1])+.061*sin(lat*94+3*u)+.078*sin(lat*43+heights[2])+.12*sin(lat*9+1)+.062*r();
    let band=pow(max(0,sin(13*lat-2.5)),5)*.26+.23*storm;
    const light=-.67*u-.48*v+.47*z;
    const lit=.075+.891*pow(max(0,light),.61);
    const rim=pow(1-z,2.1)*(.5+.43*light);
    const i=(y*pix+x)*4;
    for(let k=0;k<3;k++){
      rgba.data[i+k]=(hue[k]*clouds+band*[202,162,139][k])*lit+
        [134,188,241][k]*rim+[20,9,36][k]+[71,44,93][k]*pow(max(0,light),5);
    }
    rgba.data[i+3]=255;
  }
  g.putImageData(rgba,0,0);
  return c;
}
function makeArt(){
  let sky,land,pane,W,base,dome,st,seq=seedRand(36957);
  const population=Array.from({length:470},()=>[seq(),seq(),seq(),seq()*tau]);
  const planets=new Map();
  function skyPaint(g,width){
    const {poly,haze,box,line,ramp,oval}=painter(g), r=seedRand(4461);
    box(ramp(0,0,0,988,'#050820','#0d1231','#221742','#6c3564','#df754e'),0,0,width,1000);
    // A many-armed galaxy inclined to the observer, with broken lanes of dust.
    g.save();g.translate(width*.29,276);g.rotate(-.405);
    haze('#4245ad',0,0,1115,283,.48);haze('#bd5adf',35,0,721,102,.59);
    for(let i=0;i<610;i++){
      let theta=r()*tau, radius=pow(r(),.83)*950,side=i%2===0?1:-1;
      let x=cos(radius*.0052+sin(theta)*.38)*radius*side,y=sin(radius*.0052+sin(theta)*.38)*radius*.133*side;
      let scale=.09+.93*r();
      if(i%3===1){x=r()*1791-880;y=(r()+r()-1)*190}
      haze(['#a458df','#5e8bff','#2977de','#ff997c'][i%4],x,y,40+123*scale,17+49*scale,.082*scale);
    }
    for(let i=0;i<4500;i++){
      const x=(r()*2-1)*991;
      const y=(r()+r()-1)*191+43*sin(x*.004);
      g.globalAlpha=.13+r()*.42;
      box(i%4?'#a2bcff':'#ffdbc5',x,y,1.5+r()*3.8,1+r()*1.91);
    }
    g.globalAlpha=1;
    haze('#f0d2fc',0,0,185,46,.66);haze('#fcd4c1',0,0,84,29,.75);
    g.restore();
    for(let i=0;i<2800;i++){
      const x=r()*width,y=r()*884,k=1+r()**2*3.6;
      g.globalAlpha=.22+.62*r();
      box(i%3?'#7ba1ed':'#dec9ed',x,y,k,k);
    }
    g.globalAlpha=1;
  }
  function ground(g,width){
    const {poly,line,box,ramp,oval,haze}=painter(g),r=seedRand(4827);
    const s=min(1,width/1450);
    for(let j=0;j<4;j++){
      const points=[0,1000];
      for(let k=0;k<=120;k++){
        const x=k*width/120,y=748+j*56+sin(x*.011+j*1.84)*36+cos(x*.0053+j*2.4)*48 + r()*31;
        points.push(x,y);
        if(j>0 && r()>.66)poly('#0b0f23',x-13,y+30,x+2,y-r()*77,x+13,y+30);
      }
      poly(['#362451','#251c43','#11162e','#080e22'][j],...points,width,1000);
    }
    // Warm pinpricks below the ridge.
    for(let i=0;i<72;i++){
      let x=r()*width,y=809+31*sin(x*.02)+r()*30;
      if(sin(x*.013)<-.46)continue;
      box('#ffd488',x,y,6,4);haze('#ff6b35',x,y,27,15,.43);
    }
    let hill=[0,1000];
    for(let x=0;x<=width+19;x+=17){
      const y=949-137*exp(-pow((x-width*.216)/(342*s),2))+18*r();
      hill.push(x,y);
      if(r()>.55)poly('#080c1a',x-12,y+12,x,y-25-r()*67,x+16,y+16);
    }
    poly('#050a17',...hill,width+15,1000);
    g.save();g.translate(width*.217,832);g.scale(s,s);
    const dome=ramp(-142,-100,159,-154,'#211c36','#313467','#0b1127','#17152f','#715477');
    // The observing slit and telescope project above the summit.
    g.save();g.translate(8,-164);g.rotate(-.61);
    box('#0a0e1d',0,-27,248,54,6);
    box('#4d4069',0,-26,242,7);
    for(let k=0;k<3;k++)box('#211d38',124+k*46,-32,15,64);
    box('#080f22',217,-38,31,76);box('#f7b78d',248,-33,5,67);
    g.restore();
    g.beginPath();g.arc(0,-147,151,Math.PI,tau);g.closePath();g.fillStyle=dome;g.fill();
    g.save();g.clip();
    for(let k=-3;k<=3;k++){
      g.beginPath();g.ellipse(0,-146,abs(47*k)+3,152,0,Math.PI,tau);g.strokeStyle='#8788b07c';g.lineWidth=3;g.stroke();
    }
    poly('#04091a',1,-306,56,-306,152,-168,85,-160);
    line('#b49cd7',4,0,-300,84,-162);g.restore();
    line('#afa6d5',6,-151,-145,-151,-170,-134,-217,-104,-254,-62,-286,-24,-296);
    box(dome,-143,-159,286,160);
    box('#0a1129',-166,-159,332,29);
    box('#c89077',-167,-161,334,5);
    box('#070b19',-184,-43,371,59);
    box('#0b1023',-236,-74,128,73);
    for(let j=0;j<12;j++){
      const x=-122+j*21;
      box(j%5?'#f68f45':'#522b41',x,-112,12,29);if(j%5)haze('#ff6f2e',x+7,-100,33,50,.58);
    }
    line('#784d65',4,-153,-66,154,-66);
    box('#ff9446',-209,-54,40,13);haze('#ff6426',-189,-43,74,39,.54);
    line('#0a0d1a',7,-198,-42,-198,-237);
    line('#17162c',4,-239,-178,-161,-178);oval('#ff7945',-198,-237,5);
    g.restore();
    for(let i=0;i<58;i++){
      let x=r()*width,y=991+r()*65,l=54+r()*115;
      if(x<width*.33)l*=.6;
      for(let k=0;k<5;k++)poly('#030814',x,y-l+k*l*.14,x-13-k*3,y-l+k*l*.145+l*.4,x+13+k*4,y-l+k*l*.145+l*.4);
    }
  }
  function showWorld(g,x,y,z,idx,t){
    if(!planets.has(idx)){
      if(planets.size>4)planets.delete(planets.keys().next().value);
      planets.set(idx,globe(idx));
    }
    const {line,poly,ramp,box,haze,oval}=painter(g);
    g.save();g.translate(x,y);g.rotate(-.365+.22*sin(idx*1.73)+.03*sin(t*.057));g.scale(z,z);
    const tint=['#aa88ef','#4aabd4','#f9b67d','#eb9cdf','#51e3ce','#ea9950'][wrap(idx,6)];
    haze(tint,0,0,562,423,.36);
    function rings(front){
      if(wrap(idx,4)===2)return;
      const a=front?0:Math.PI,b=front?Math.PI:tau;
      const bands=[[270,9,.23],[289,13,.5],[302,4,.8],[322,18,.49],[336,6,.96],[344,3,.44],[360,10,.79],[371,5,.66],[389,4,.54],[409,3,.39]];
      for(const [rad,w,f] of bands){
        g.beginPath();g.ellipse(0,0,rad,rad*.217,0,a,b);
        g.strokeStyle=ramp(-rad,0,rad,0,tint,'#f0e7ff','#c69ecb','#9381dc',tint);
        g.lineWidth=w;g.globalAlpha=f*(front?1:.82);g.stroke();
      }
      g.globalAlpha=1;
    }
    rings(false);
    function moons(front){
      for(let i=0;i<3;i++){
        const a=t*[.042,-.073,.107][i]+[2.67,5.264,.24][i]+idx*3;
        if((sin(a)>0)!==front)continue;
        let m=cos(a)*[529,371,283][i],n=sin(a)*[443,279,347][i]*.52+[-161,31,78][i],r=[38,22,14][i];
        let grad=g.createRadialGradient(m-r*.54,n-r*.61,0,m,n,r*1.06);
        grad.addColorStop(0,'#fff2d9');grad.addColorStop(.37,tint);grad.addColorStop(.87,'#140f31');grad.addColorStop(1,'#292049');
        oval(grad,m,n,r);haze(tint,m-r*.4,n-r*.5,r*1.86,r*1.68,.3);
      }
    }
    moons(false);
    g.drawImage(planets.get(idx),-204,-204,408,408);
    g.save();g.beginPath();g.arc(0,0,204,0,tau);g.clip();
    if(wrap(idx,4)!==2) {
      g.beginPath();g.ellipse(15,35,333,76,0,0,Math.PI);g.lineWidth=14;g.strokeStyle='#18082d77';g.stroke();
    }
    // A narrow band of light on the sunrise limb.
    g.beginPath();g.arc(0,0,202,Math.PI*.9,Math.PI*1.59);g.strokeStyle='#faf4ff98';g.lineWidth=5;g.stroke();g.restore();
    haze(tint,-148,-136,89,69,.49);
    rings(true);moons(true);g.restore();
  }
  return function paint(g,w,h,opts){
    const t=opts.distance,clock=opts.seconds;
    if(!sky||sky.height!==h||sky.width!==w){
      W=1000*w/h;sky=sheet(w,h,skyPaint);land=sheet(w,h,ground);
    }
    const {haze,box,oval,ramp,line}=painter(g);
    g.scale(h/1000,h/1000);
    const zoom=.68+.71*opts.amount, dx=W*(.054*sin(t*.017)+.046);
    g.drawImage(sky,-dx,-23,(1.12*W),1050);
    for(const [u,v,q,p] of population){
      const x=wrap(u*W-t*(1+5*q),W),y=v*790+(9+10*q)*sin(.034*t+p);
      const rad=2.7+q*q*3.2, bright=.72+.28*cos(clock*(1.1+q)+p);
      g.globalAlpha=bright;
      box(q<.5?'#caccfe':'#fff6de',x,y,rad,rad);
      if(q>.93){
        haze('#9db2ff',x+2,y+2,37,37,.46);line('#bfddffbf',3,x-11,y+3,x+17,y+3);line('#b7c8ffbf',3,x+3,y-18,x+3,y+24);
      }
    }
    g.globalAlpha=1;
    const d=t/145, pitch=W*1.194;
    for(let i=floor(d)-1;i<=floor(d)+1;i++){
      const x=.658*W+(i-d)*pitch, y=355+31*sin(.042*t+i*3.15);
      const z=zoom*min(1.09,W/1330)*(.975+.071*cos(i*1.17));
      if(x>-600*z&&x<W+600*z)showWorld(g,x,y,z,i,t);
    }
    // Sporadic shooting stars on several independent periods.
    for(let i=0;i<3;i++){
      const phase=wrap(t+51*i+21,26.8+8.7*i);
      if(phase<2.2) {
        let x=W*(.74-.176*i)-phase*284,y=65+phase*129;
        g.globalAlpha=sin(phase/2.2*Math.PI);
        line(ramp(x,y,x+230,y-105,'#dffaff','#94c7ff6b','#aeeeff00'),4,x,y,x+230,y-105);
        haze('#c1ddff',x,y,45,45,.85);oval('#ffffff',x,y,5);
        g.globalAlpha=1;
      }
    }
    g.drawImage(land,0,0,W,1000);
    const s=min(1,W/1450);haze('#ff6426',W*.217-198*s,832-237*s,43*s,41*s,.56+.43*sin(t*2.63));
  };
}

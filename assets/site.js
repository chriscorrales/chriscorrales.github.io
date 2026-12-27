(()=>{
'use strict';
const PT=document.documentElement.lang.toLowerCase().startsWith('pt'),tr=(p,e)=>PT?p:e;
const $=(s,e=document)=>e.querySelector(s), $$=(s,e=document)=>[...e.querySelectorAll(s)];
const clamp=(v,a,b)=>v<a?a:v>b?b:v;
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;
const GL='#$%&*+=<>/\\{}[]01:;~^';
const rg=()=>GL[(Math.random()*GL.length)|0];
function hash(x,y,s){let h=Math.imul(x|0,374761393)^Math.imul(y|0,668265263)^Math.imul((s|0)+1,982451653);h=Math.imul(h^(h>>>13),1274126177);h^=h>>>16;return (h>>>0)/4294967296}
const root=document.documentElement;
const rep=(c,n)=>c.repeat(Math.max(0,n));
const vlen=s=>s.replace(/[«»‹›]/g,'').length;
const padV=(s,n)=>s+rep(' ',n-vlen(s));
const ctr=(s,n)=>padV(rep(' ',Math.floor((n-vlen(s))/2))+s,n);

/* ---------- palette ---------- */
// colors live in CSS (theme + accent); the canvases read them from there
const DEF={bg:'#111111',fg:'#bdbdbd',hi:'#f3f3f3',acc:'#50ea80'};
const meta=$('meta[name=theme-color]');
let cc={t:-1e9,...DEF};
function colors(now){if(now-cc.t>50){const cs=getComputedStyle(root),g=(k,d)=>cs.getPropertyValue(k).trim()||d;cc={t:now,fg:g('--fg',DEF.fg),hi:g('--hi',DEF.hi),acc:g('--acc',DEF.acc)}}return cc}

/* ---------- light / dark ---------- */
function syncTheme(){const l=root.dataset.theme==='light';meta.content=l?'#f3f3f3':'#111111';$$('.tema').forEach(b=>b.setAttribute('aria-label',l?tr('Mudar para o tema escuro','Switch to dark theme'):tr('Mudar para o tema claro','Switch to light theme')))}
$$('.tema').forEach(b=>b.addEventListener('click',()=>{if(root.dataset.theme==='light')delete root.dataset.theme;else root.dataset.theme='light';try{localStorage.setItem('tema',root.dataset.theme==='light'?'claro':'escuro')}catch(_){}syncTheme()}));
syncTheme();

/* ---------- scramble text ---------- */
function scrambleTo(el,txt,dur=700){
  if(RM){el.textContent=txt;return}
  cancelAnimationFrame(el._r);const st=performance.now(),L=txt.length;
  const th=[...txt].map((_,i)=>i/L*.6+Math.random()*.3);
  const f=now=>{const k=(now-st)/dur;let s='';for(let i=0;i<L;i++){const c=txt[i];s+=(c===' '||k>=th[i]+.12)?c:(k>=th[i]-.2?rg():' ')}el.textContent=s;if(k<1.3)el._r=requestAnimationFrame(f);else el.textContent=txt};
  el._r=requestAnimationFrame(f);
}

/* ---------- ASCII field (hero + contato) ---------- */
const DENSE='#@%&$80BWM',MID='*+=xo{}<>';
class Field{
  constructor(host,opt){
    this.host=host;this.opt=opt;this.cv=document.createElement('canvas');this.cv.setAttribute('aria-hidden','true');host.prepend(this.cv);
    this.ctx=this.cv.getContext('2d');this.mx=this.my=-1e4;this.last=-1e9;this.auto=0;this.rings=[];this.on=false;this.ready=false;this.raf=0;
    const pt=e=>{const r=this.cv.getBoundingClientRect();this.mx=(e.clientX-r.left)/this.cw;this.my=(e.clientY-r.top)/this.ch;this.last=performance.now()};
    host.addEventListener('pointermove',pt,{passive:true});
    host.addEventListener('pointerdown',e=>{pt(e);this.ring(this.mx,this.my)},{passive:true});
    host.addEventListener('pointerleave',()=>{this.mx=this.my=-1e4});
    new ResizeObserver(()=>this.resize()).observe(host);
    new IntersectionObserver(([en])=>{this.on=en.isIntersecting;if(this.on&&!RM)this.loop();if(this.on&&opt.onShow&&!this.shown){this.shown=1;this.t0=performance.now();}}).observe(host);
  }
  ring(x,y){this.rings.push({x,y,t:performance.now()});if(this.rings.length>6)this.rings.shift()}
  resize(){
    const r=this.host.getBoundingClientRect(),W=Math.round(r.width),H=Math.round(r.height);
    if(!W||!H||(W===this.W&&H===this.H))return;
    const dpr=Math.min(2,devicePixelRatio||1);this.cv.width=W*dpr;this.cv.height=H*dpr;this.cv.style.width=W+'px';this.cv.style.height=H+'px';
    const ctx=this.ctx;ctx.setTransform(dpr,0,0,dpr,0,0);
    const fs=this.opt.fs?this.opt.fs(W):W<560?4.7:W<1000?7.6:10.6;
    ctx.font=`500 ${fs}px "JetBrains Mono",ui-monospace,monospace`;ctx.textBaseline='top';
    this.cw=ctx.measureText('MMMMMMMMMM').width/10;this.ch=Math.round(fs*1.22*10)/10;
    const cols=this.cols=Math.ceil(W/this.cw)+1,rows=this.rows=Math.ceil(H/this.ch)+1;this.W=W;this.H=H;
    // text mask
    const m=document.createElement('canvas');m.width=W;m.height=H;const mc=m.getContext('2d',{willReadFrequently:true});
    const lines=this.opt.lines?this.opt.lines(W,H):[],reg=this.opt.region?this.opt.region(W,H):{x:0,y:0,w:W,h:H},fam=this.opt.font;
    const LS=W<560?.09:.055;
    if(lines.length){
    mc.font=`100px ${fam}`;mc.letterSpacing=LS*100+'px';let mw=0;for(const l of lines)mw=Math.max(mw,mc.measureText(l).width);
    const cap=(mc.measureText('H').actualBoundingBoxAscent||72)/100,gap=.17;
    const size=Math.min(reg.w/mw*100,reg.h/(lines.length*cap+(lines.length-1)*gap));
    mc.font=`${size}px ${fam}`;mc.letterSpacing=LS*size+'px';mc.fillStyle='#fff';mc.textAlign='center';mc.textBaseline='alphabetic';
    let y=reg.y+(reg.h-(lines.length*cap*size+(lines.length-1)*gap*size))/2;
    for(const l of lines){y+=cap*size;mc.fillText(l,reg.x+reg.w/2,y);y+=gap*size}
    }
    const img=mc.getImageData(0,0,W,H).data,n=cols*rows;
    this.cov=new Float32Array(n);this.seed=new Float32Array(n);this.rev=new Float32Array(n);
    for(let yy=0;yy<rows;yy++)for(let xx=0;xx<cols;xx++){
      let s=0;for(let sy=0;sy<3;sy++)for(let sx=0;sx<3;sx++){const px=Math.floor((xx+(sx+.5)/3)*this.cw),py=Math.floor((yy+(sy+.5)/3)*this.ch);if(px<W&&py<H)s+=img[(py*W+px)*4+3]}
      const i=yy*cols+xx;this.cov[i]=s/9/255;this.seed[i]=hash(xx,yy,7);this.rev[i]=200+(xx/cols)*950+hash(xx,yy,3)*600;
    }
    // halo: keep the background noise away from the letters so the name reads
    this.near=new Uint8Array(n);
    for(let yy=0;yy<rows;yy++)for(let xx=0;xx<cols;xx++)if(this.cov[yy*cols+xx]>.27)
      for(let dy=-1;dy<=1;dy++)for(let dx=-2;dx<=2;dx++){const a=yy+dy,b=xx+dx;if(a>=0&&b>=0&&a<rows&&b<cols)this.near[a*cols+b]=1}
    this.buf=[...Array(6)].map(()=>new Array(cols));
    this.out=[...Array(6)].map(()=>new Array(rows));
    if(!this.ready){this.ready=true;if(!this.opt.onShow)this.t0=performance.now()}
    if(RM)this.draw(performance.now(),true);
  }
  loop(){if(this.raf)return;const f=now=>{this.raf=0;if(!this.on)return;if(this.ready&&this.t0!==undefined)this.draw(now);this.raf=requestAnimationFrame(f)};this.raf=requestAnimationFrame(f)}
  draw(now,still){
    const {ctx,cols,rows,cw,ch,cov,seed,rev,buf,out,near}=this;
    const ms=still?1e6:now-this.t0,t=ms/1000,col=colors(now);
    if(!still&&now-this.last>2600&&now-this.auto>2700&&ms>1900){this.auto=now;this.ring(Math.random()*cols,rows*(.15+Math.random()*.6))}
    this.rings=this.rings.filter(r=>now-r.t<2000);
    const rings=this.rings,mx=this.mx,my=this.my;
    for(let y=0;y<rows;y++){
      for(let b=0;b<6;b++)buf[b].fill(' ');
      const py=y*ch;
      for(let x=0;x<cols;x++){
        const i=y*cols+x,dx=(x-mx)*cw,dy=(y-my)*ch,d=Math.sqrt(dx*dx+dy*dy)/ch;
        let ex=0;
        if(d<15)ex+=(1-d/15)*(.5+.5*Math.sin(d*1.05-t*6.5));
        for(const r of rings){const age=(now-r.t)/1000,rx=(x-r.x)*cw,ry=(y-r.y)*ch,dd=Math.sqrt(rx*rx+ry*ry)/ch-age*32;if(dd>-3&&dd<3)ex+=Math.exp(-dd*dd/2)*(1-age/2)*1.5}
        const c=cov[i];
        if(c>.27&&ms>=rev[i]-520){
          if(ms<rev[i]){buf[2][x]=rg();continue}
          if(ex>.42){buf[5][x]=rg();continue}
          const core=c>.58,set=core?DENSE:MID,k=Math.floor(t*.6+seed[i]*40);
          buf[core?4:5][x]=set[(hash(x,y,k)*set.length)|0];continue;   // white core, accent rim
        }
        if(near[i]&&ex<.3&&ms>900)continue;
        const px=x*cw;
        let v=.5+.27*Math.sin(px*.011+t*.55+Math.sin(py*.008-t*.22)*2.3)+.23*Math.sin(py*.015-t*.42+Math.sin(px*.0065+t*.28)*2.8);
        v+=ex*.8;
        const th=.57+(this.opt.calm||0);
        if(v<th)continue;
        const lv=(v-th)/.5,R='.,:;-=+*';
        buf[ex>.75?5:lv<.22?0:lv<.45?1:lv<.75?2:3][x]=R[Math.min(7,(lv*8)|0)];
      }
      for(let b=0;b<6;b++)out[b][y]=buf[b].join('');
    }
    ctx.clearRect(0,0,this.W,this.H);
    const A=[.12,.24,.46,.88,1,1];
    for(let b=0;b<6;b++){ctx.globalAlpha=A[b];ctx.fillStyle=b===5?col.acc:b===4?col.hi:col.fg;const o=out[b];for(let y=0;y<rows;y++){const s=o[y];if(s.trim())ctx.fillText(s,0,y*ch)}}
    ctx.globalAlpha=1;
  }
}

/* ---------- seasonal hero: christmas from 1 to 25 December, new year from 26 December to 6 January ----------
   ?tema=natal or ?tema=ano-novo forces one, ?tema=0 turns both off (?xmas and ?xmas=0 still work). */
const SEASON=(()=>{
  const q=new URLSearchParams(location.search),x=q.get('xmas'),f=q.get('tema')??(x!==null?(x!=='0'?'natal':'0'):null);
  if(f!==null)return f==='natal'||f==='ano-novo'?f:'';
  const d=new Date(),m=d.getMonth(),day=d.getDate();
  return m===11&&day<=25?'natal':m===11||(m===0&&day<=6)?'ano-novo':'';
})();
const XMAS=SEASON==='natal',NEWYEAR=SEASON==='ano-novo';

/* ---------- christmas: a 3D point cloud, characters on a spinning cone lit by their normals, under falling snow;
   the name sits in front, in a black window. */
const XT={grow:300,garland:2700,orn:3400,lights:4300,star:5200,win:6500,name:6900};
const XCOL=[],XGLOW=[],XHUE=[];
// hue index: 0 green · 1 white · 2 gold · 3 red · 4 blue · 5 box green · 6 trunk · 7 warm light · 8 ground · 9 pink · 10 cyan · 11 orange · 12 purple · 13 lime · 14 magenta
[[[6,30,14],[105,240,110],9],[[50,56,72],[255,255,255],7],[[74,48,6],[255,228,120],8,1],[[58,8,14],[255,96,96],7],[[12,24,74],[120,175,255],6],
 [[8,58,28],[90,235,120],6],[[34,20,9],[160,104,58],5],[[110,72,26],[255,220,140],5,1],[[30,34,44],[104,112,132],4],[[58,10,44],[255,130,225],7],[[6,40,48],[120,240,255],7],
 [[64,26,4],[255,170,60],7,1],[[34,12,64],[195,140,255],7],[[26,52,6],[205,255,95],7],[[64,6,32],[255,85,175],7]].forEach(([a,b,n,g])=>{
  XHUE.push([XCOL.length,n]);for(let j=0;j<n;j++){const f=j/(n-1);XCOL.push(`rgb(${a.map((v,q)=>Math.round(v+(b[q]-v)*f)).join(',')})`);XGLOW.push(g&&j>=n-2?1:0)}});
const xl=(h,v)=>{const q=XHUE[h];return q[0]+Math.max(0,Math.min(q[1]-1,Math.round(v*(q[1]-1))))};
const mul32=a=>()=>{a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296};
const fib=n=>[...Array(n)].map((_,q)=>{const y=1-2*(q+.5)/n,r=Math.sqrt(1-y*y),a=q*2.39996;return [Math.cos(a)*r,y,Math.sin(a)*r]});
class XField extends Field{
  constructor(host,opt){
    super(host,opt);host.classList.add('xmas');this.T=XT;this.HUE=[3,2,0];
    // a tap during the intro skips to the name
    host.addEventListener('click',()=>{const w=this.T.win;if(this.t0!==undefined&&performance.now()-this.t0<w-300)this.t0=performance.now()-(w-300)});
  }
  tree(){
    const {W,H,ctx}=this;this.tW=W;this.tH=H;
    const tfs=W<560?7:W<1000?8.5:9.5;this.tfont=`500 ${tfs}px "JetBrains Mono",ui-monospace,monospace`;
    const nfs=this.opt.fs?this.opt.fs(W):W<560?4.7:W<1000?7.6:10.6;this.nfont=`500 ${nfs}px "JetBrains Mono",ui-monospace,monospace`;
    ctx.font=this.tfont;this.tcw=ctx.measureText('MMMMMMMMMM').width/10;this.tch=Math.round(tfs*1.22*10)/10;
    this.tcols=Math.ceil(W/this.tcw)+1;this.trows=Math.ceil(H/this.tch)+1;
    const gy=W<700?.5:.56;this.gyp=H*gy;this.S=Math.min((gy-.11)*H/2.25,W*.5/1.35);this.cxp=W/2;
    const n=this.tcols*this.trows;
    this.zb=new Float32Array(n);this.pid=new Int32Array(n);this.lay=new Int16Array(n);this.chr=new Array(n);
    this.mark=new Uint8Array(XCOL.length);this.tmp=new Array(Math.max(this.tcols,this.cols));
    this.build();
    // snow on the tree grid
    const rnd=mul32(11);this.flakes=[...Array(Math.round(n/8))].map(()=>({x:rnd()*W,y:rnd()*H,z:rnd(),p:rnd()*6.28}));
    // the name: its letters and the black window around it
    const {cols,rows,cw,ch,cov}=this,LID=this.lid=new Int16Array(cols*rows).fill(-1);
    let x0=1e9,x1=-1,y0=1e9,y1=-1,id=0;
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++)if(cov[y*cols+x]>.27){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y)}
    const has=r=>{for(let x=0;x<cols;x++)if(cov[r*cols+x]>.27)return true;return false};
    for(let y=0;y<rows;){
      if(!has(y)){y++;continue}
      let ye=y;while(ye<rows&&has(ye))ye++;let run=false;
      for(let x=0;x<cols;x++){let c=false;for(let r=y;r<ye;r++)if(cov[r*cols+x]>.27){c=true;break}
        if(c)run=true;else if(run){run=false;id++}
        if(c)for(let r=y;r<ye;r++)if(cov[r*cols+x]>.27)LID[r*cols+x]=id}
      if(run)id++;y=ye;
    }
    this.nb=[x0,x1,y0,y1];
    const pad=Math.max(14,(x1-x0+1)*cw*.045),tb=W<560?20:26;
    this.win={x:Math.round(x0*cw-pad),y:Math.round(y0*ch-pad-tb),w:Math.round((x1-x0+1)*cw+pad*2),h:Math.round((y1-y0+1)*ch+pad*2+tb),tb};
  }
  build(){
    const S=this.S,D=S*S/(this.tcw*this.tch),rnd=mul32(7),TAU=Math.PI*2,Y0=.22,Y1=2,Rb=.95;
    const env=this.env=y=>{const u=Math.min(1,Math.max(0,(Y1-y)/(Y1-Y0))),f=u*5.5+.15;return Rb*Math.pow(u,.92)*(.8+.2*(f-Math.floor(f)))};
    const X=[],Y=[],Z=[],NX=[],NY=[],NZ=[],HU=[],BR=[],CH=[],BT=[],K=[],PH=[],tips=[];
    const add=(x,y,z,nx,ny,nz,h,br,c,bt,k,ph=0)=>{const l=Math.hypot(nx,ny,nz)||1;X.push(x);Y.push(y);Z.push(z);NX.push(nx/l);NY.push(ny/l);NZ.push(nz/l);HU.push(h);BR.push(br);CH.push(c);BT.push(bt);K.push(k);PH.push(ph)};
    const pick=s=>s[(rnd()*s.length)|0],gs=()=>(rnd()+rnd()+rnd()-1.5)*1.15,grow=y=>XT.grow+(y-Y0)/(Y1-Y0)*2100;
    // ground: a dashed disc in perspective
    const Rg=Math.max(4,this.W/2/S*1.35);
    for(let j=Math.round(this.tcols*this.trows*.2);j--;){const r=Rg*Math.sqrt(rnd()),a=rnd()*TAU;add(Math.cos(a)*r,0,Math.sin(a)*r,0,1,0,8,.6+.4*rnd(),rnd()<.8?'-':'.',0,7)}
    // trunk
    for(let j=Math.round(.3*D*2.5);j--;){const a=rnd()*TAU;add(Math.cos(a)*.11,rnd()*(Y0+.12),Math.sin(a)*.11,Math.cos(a),0,Math.sin(a),6,.8+.3*rnd(),pick('#|H#'),XT.grow-250+rnd()*200,2)}
    // dark inner cone, so nothing shows through the branches
    const nTip=Math.round(5.7*D*3.4);
    for(let j=Math.round(nTip*.6);j--;){const y=Y0+(Y1-Y0)*rnd()*.97,a=rnd()*TAU,r=.7*env(y);add(Math.cos(a)*r,y,Math.sin(a)*r,Math.cos(a),.3,Math.sin(a),0,.3,pick('.:-=+'),grow(y)+rnd()*300,1)}
    // branch tips: random characters, lit by a jittered normal
    for(let j=nTip;j--;){const u=Math.sqrt(rnd()),yb=Y1-u*(Y1-Y0),a=rnd()*TAU,tl=.72+.28*Math.sqrt(rnd()),r=env(yb)*tl,y=yb-.09*u*tl*tl,snow=rnd()<.05;
      if(tl>.93)tips.push(X.length);
      add(Math.cos(a)*r,y,Math.sin(a)*r,Math.cos(a)+gs()*.3,.35+gs()*.25,Math.sin(a)+gs()*.3,snow?1:0,snow?.95:.72+.4*rnd(),pick('%&#@*xvWX^~=o0%&#*xv'),grow(y)+rnd()*350,0)}
    // gold garland: a helix that swags between the branches
    const turns=3.6,ng=Math.round(turns*TAU*.55*Math.sqrt(D)*2.6);
    for(let c=0;c<3;c++)for(let j=0;j<ng;j++){const u=j/ng,yg=Y0+.12+(Y1-Y0-.42)*u,ag=TAU*turns*u+.9,sw=-.07*Math.abs(Math.sin(ag*2.5)),rg=env(yg)+.05;
      add(Math.cos(ag)*rg+gs()*.018,yg+sw+gs()*.018,Math.sin(ag)*rg+gs()*.018,Math.cos(ag)+gs()*.5,.3+gs()*.4,Math.sin(ag)+gs()*.5,2,.85+.3*rnd(),pick('@#=*%@#~'),XT.garland+u*1300,3,u)}
    // baubles: mostly red, some gold and silver
    const rb=.058,sph=fib(Math.max(24,Math.round(4*Math.PI*rb*rb*D*3)));
    for(let k=0;k<34;k++){const u=(k+rnd())/34,y=Y0+.08+u*(Y1-Y0-.38),a=k*2.39996+rnd()*.4,e=env(y)+.02,q=rnd(),h=q<.68?3:q<.88?2:1,bt=XT.orn+rnd()*900;
      for(const [sx,sy,sz] of sph)add(Math.cos(a)*e+sx*rb,y-.03+sy*rb,Math.sin(a)*e+sz*rb,sx,sy,sz,h,1,pick('@%&O0'),bt,4)}
    // lights on the branch tips
    for(let k=0;k<Math.min(170,tips.length);k++){const p=tips[(rnd()*tips.length)|0];add(X[p]*1.04,Y[p]+.01,Z[p]*1.04,NX[p],NY[p],NZ[p],rnd()<.8?7:1,1,'*',XT.lights+rnd()*1300,5,rnd()*TAU)}
    // presents: boxes with a crossed ribbon and a bow
    [[.3,1.1,.3,.24,.28,.4,3,2],[1.5,1.16,.26,.3,.24,1.1,4,1],[2.6,1.08,.34,.18,.26,1,2,3],[3.7,1.15,.24,.26,.26,.2,3,2],[4.7,1.1,.3,.22,.3,.1,5,3],[5.6,1.18,.22,.2,.22,.7,4,2]]
    .forEach(([ang,dist,w,h,d,rot,body,rib],gi)=>{
      const bx=Math.cos(ang)*dist,bz=Math.sin(ang)*dist,cr=Math.cos(rot),sr=Math.sin(rot),bt=XT.garland-500+gi*160,dd=D*3;
      const put=(lx,ly,lz,nx,ny,nz,isR)=>add(bx+lx*cr-lz*sr,ly,bz+lx*sr+lz*cr,nx*cr-nz*sr,ny,nx*sr+nz*cr,isR?rib:body,isR?1:.9,isR?pick('#X@'):pick('#%X+=#'),bt,6);
      for(let j=Math.round(w*d*dd);j--;){const lx=(rnd()-.5)*w,lz=(rnd()-.5)*d;put(lx,h,lz,0,1,0,Math.abs(lx)<w*.12||Math.abs(lz)<d*.12)}
      for(let j=Math.round(w*h*dd);j--;){const lx=(rnd()-.5)*w,ly=rnd()*h,r=Math.abs(lx)<w*.12;put(lx,ly,d/2,0,0,1,r);put(lx,ly,-d/2,0,0,-1,r)}
      for(let j=Math.round(d*h*dd);j--;){const lz=(rnd()-.5)*d,ly=rnd()*h,r=Math.abs(lz)<d*.12;put(w/2,ly,lz,1,0,0,r);put(-w/2,ly,lz,-1,0,0,r)}
      for(const [sx,sy,sz] of fib(14))put(sx*.04,h+.025+sy*.03,sz*.04,sx,sy,sz,true);
    });
    const F=a=>Float32Array.from(a);
    this.P={X:F(X),Y:F(Y),Z:F(Z),NX:F(NX),NY:F(NY),NZ:F(NZ),HU:Uint8Array.from(HU),BR:F(BR),CH:CH,BT:F(BT),K:Uint8Array.from(K),PH:F(PH),n:X.length,Rg,Y1};
  }
  paint(lay,chr,c0,c1,r0,r1,stride,cw,ch,glow){
    const {ctx,mark,tmp}=this,pres=[];
    for(let y=r0;y<r1;y++){
      const o=y*stride;
      for(let x=c0;x<c1;x++){const L=lay[o+x];if(L>=0&&!mark[L]){mark[L]=1;pres.push(L)}}
      for(const L of pres){
        tmp.length=c1-c0;tmp.fill(' ');for(let x=c0;x<c1;x++)if(lay[o+x]===L)tmp[x-c0]=chr[o+x];
        ctx.fillStyle=XCOL[L];ctx.shadowBlur=glow&&XGLOW[L]?8:0;if(ctx.shadowBlur)ctx.shadowColor=XCOL[L];
        ctx.fillText(tmp.join(''),c0*cw,y*ch);mark[L]=0}
      pres.length=0;
    }
  }
  scene(ms,t,now,still){
    const {ctx,tcols:C,trows:R,tcw:cw,tch:ch,zb,pid,lay,chr,S,cxp,gyp,P}=this,n=C*R,TAU=Math.PI*2;
    zb.fill(1e9);pid.fill(-1);lay.fill(-1);
    const phi=still?.7:.6+t*.31,cp=Math.cos(phi),sp=Math.sin(phi),ca=Math.cos(.22),sa=Math.sin(.22),f=7;
    const {X,Y,Z,NX,NY,NZ,HU,BR,CH,BT,K,PH}=P;
    // project every point; keep the nearest per cell
    for(let p=0;p<P.n;p++){
      if(ms<BT[p])continue;
      const x=X[p],y=Y[p],z=Z[p],x1=x*cp-z*sp,z1=x*sp+z*cp,y2=y*ca+z1*sa,z2=z1*ca-y*sa,s=f/(f+z2);
      const col=((cxp+x1*S*s)/cw)|0,row=((gyp-y2*S*s)/ch)|0;
      if(col<0||row<0||col>=C||row>=R)continue;
      const i=row*C+col;if(z2<zb[i]){zb[i]=z2;pid[i]=p}
    }
    const LN=Math.hypot(.5,.55,.67),Lx=-.5/LN,Ly=.55/LN,Lz=-.67/LN;
    for(let i=0;i<n;i++){const p=pid[i];if(p<0)continue;
      const nx=NX[p],ny=NY[p],nz=NZ[p],nx1=nx*cp-nz*sp,nz1=nx*sp+nz*cp,ny2=ny*ca+nz1*sa,nz2=nz1*ca-ny*sa;
      const dif=Math.max(0,nx1*Lx+ny2*Ly+nz2*Lz),k=K[p],age=ms-BT[p];
      let b=(.14+.86*dif)*BR[p]*(1-.16*Math.max(-1,Math.min(1,zb[i]/1.2))),h=HU[p],c=CH[p];
      if(k===7)b=BR[p]*(.85-.5*Math.max(0,Math.min(1,(zb[i]+P.Rg)/(2*P.Rg))));
      else if(k===0&&age<520)h=1;                                   // fresh growth flashes white
      else if(k===3){if(age<220)h=1;else if((((PH[p]*5-t*.5)%1)+1)%1<.035){h=1;b=1}}   // glint running up the garland
      else if(k===4){if(age<140){h=1;b=1;c='O'}else if(dif>.9){h=1;b=1;c='o'}}       // bauble pop + highlight
      else if(k===5){b=.45+.55*Math.sin(t*3.2+PH[p]);c=b>.6?'*':'+';b=Math.max(.15,b)}  // twinkling lights
      lay[i]=xl(h,b);chr[i]=c;
    }
    // snow: far flakes stay behind the tree, near ones pass in front
    const dt=still?0:Math.min(.05,(now-(this.prev||now))/1000),spd=this.H/800,ts=now/1000;this.prev=now;
    for(const fl of this.flakes){
      fl.y+=(14+fl.z*40)*spd*dt;fl.x+=Math.sin(ts*(.6+fl.z*.5)+fl.p)*(6+fl.z*14)*dt;
      if(fl.y>this.H){fl.y=-4;fl.x=Math.random()*this.W}if(fl.x<0)fl.x+=this.W;if(fl.x>=this.W)fl.x-=this.W;
      const col=(fl.x/cw)|0,row=(fl.y/ch)|0;if(row<0||row>=R||col>=C)continue;const i=row*C+col;
      if(pid[i]>=0&&fl.z<.8)continue;
      lay[i]=xl(1,.3+.7*fl.z);chr[i]=fl.z>.7?'*':fl.z>.35?'+':'.';
    }
    // star: thin rays first, then a five-pointed star that bursts white and settles to gold
    if(ms>XT.star-700){
      const y=P.Y1+.1,z2=-y*sa,s=f/(f+z2),stx=cxp,sty=gyp-y*ca*S*s,size=.12*S;
      const on=Math.max(0,Math.min(1,(ms-XT.star)/300)),flash=Math.pow(Math.max(0,Math.min(1,1-(ms-XT.star)/1000)),2)*(ms>=XT.star?1:0);
      const pw=Math.min(1,(ms-(XT.star-700))/700)*(1+1.6*flash);
      for(let k=0;k<8;k++){
        const ang=k*TAU/8+.1*Math.sin(t*.7),reach=size*(3+.8*Math.sin(t*3+k*1.3))*(k%2?.6:1)*pw;
        const c="-/|\\"[Math.round((((ang*180/Math.PI)%180)+180)%180/45)%4];
        for(let s2=size*1.1;s2<reach;s2+=ch*.5){const col=((stx+Math.cos(ang)*s2)/cw)|0,row=((sty-Math.sin(ang)*s2)/ch)|0;
          if(col<0||row<0||col>=C||row>=R)continue;const i=row*C+col;lay[i]=flash>.2?xl(1,1-s2/reach*.6):xl(2,(1-s2/reach)*.9);chr[i]=c}
      }
      if(on>0){const r=size*on,P5=Math.PI/5;
        for(let row=Math.max(0,((sty-r)/ch)|0);row<=Math.min(R-1,((sty+r)/ch)|0);row++)for(let col=Math.max(0,((stx-r)/cw)|0);col<=Math.min(C-1,((stx+r)/cw)|0);col++){
          const dx=(col+.5)*cw-stx,dy=(row+.5)*ch-sty,d=Math.hypot(dx,dy);let a=Math.atan2(dx,-dy)+P5;a=((a%(2*P5))+2*P5)%(2*P5)-P5;
          const sd=d/(r-(r*.55)*Math.abs(a)/P5);if(sd>=1)continue;const i=row*C+col;
          lay[i]=flash>.15||sd<.3?xl(1,1):xl(2,.8+.2*(1-sd));chr[i]=sd<.5?'@':'#'}
      }
    }
    ctx.font=this.tfont;
    this.paint(lay,chr,0,C,0,R,C,cw,ch,!still);
  }
  name(ms,t,now){
    const {ctx,win,cols,cw,ch,cov,seed,rev,nb}=this,LID=this.lid,op=Math.max(0,Math.min(1,(ms-this.T.win)/380));
    if(op<=0)return;
    const e=1-Math.pow(1-op,3),hh=win.h*e,y0=win.y+(win.h-hh)/2;
    ctx.shadowBlur=0;ctx.fillStyle='rgba(0,0,0,.93)';ctx.fillRect(win.x,y0,win.w,hh);
    ctx.strokeStyle='rgba(140,150,175,.45)';ctx.lineWidth=1;ctx.strokeRect(win.x+.5,y0+.5,win.w-1,hh-1);
    if(op<1)return;
    const fs=win.tb<24?9:11;ctx.font=`500 ${fs}px "JetBrains Mono",ui-monospace,monospace`;ctx.textBaseline='middle';
    ctx.fillStyle='rgba(150,160,185,.75)';ctx.fillText('christian_corrales.py',win.x+12,win.y+win.tb/2+1);
    const run=this.status?this.status():tr('rodando','running'),rw=ctx.measureText(run).width;
    ctx.fillText(run,win.x+win.w-12-rw,win.y+win.tb/2+1);
    ctx.fillStyle=Math.sin(t*4)>-.2?'#ffd34d':'#7a5a1a';ctx.fillText('●',win.x+win.w-12-rw-fs*1.4,win.y+win.tb/2+1);
    ctx.fillStyle='rgba(140,150,175,.3)';ctx.fillRect(win.x+1,win.y+win.tb,win.w-2,1);
    ctx.textBaseline='top';
    // the letters cycle through the season's colors (red, gold, green at christmas), in a wave from left to right
    const nm=ms-this.T.name,[x0,x1,y0n,y1n]=nb,lay=this.nl||(this.nl=new Int16Array(cov.length)),chr=this.nc||(this.nc=new Array(cov.length));
    const rings=this.rings,mx=this.mx,my=this.my,HUE=this.HUE;
    for(let y=y0n;y<=y1n;y++)for(let x=x0;x<=x1;x++){const i=y*cols+x;lay[i]=-1;const cv=cov[i];
      if(cv<=.27||nm<rev[i]-520)continue;
      if(nm<rev[i]){lay[i]=xl(2,1);chr[i]=rg();continue}
      const dx=(x-mx)*cw,dy=(y-my)*ch,d=Math.sqrt(dx*dx+dy*dy)/ch;let ex=d<15?(1-d/15)*(.5+.5*Math.sin(d*1.05-t*6.5)):0;
      for(const r of rings){const age=(now-r.t)/1000,dd=Math.hypot((x-r.x)*cw,(y-r.y)*ch)/ch-age*32;if(dd>-3&&dd<3)ex+=Math.exp(-dd*dd/2)*(1-age/2)*1.5}
      if(ex>.42){lay[i]=xl(1,1);chr[i]=rg();continue}
      const j=Math.max(0,LID[i]),ph=t*1.5-j*.18,k=((Math.floor(ph)+j)%3+3)%3,core=cv>.58;
      lay[i]=xl(HUE[k],core?1:.62);
      chr[i]=ph-Math.floor(ph)<.07?rg():(core?DENSE:MID)[(hash(x,y,Math.floor(t*.6+seed[i]*40))*(core?DENSE:MID).length)|0];
    }
    ctx.font=this.nfont;
    this.paint(lay,chr,x0,x1+1,y0n,y1n+1,cols,cw,ch,false);
  }
  draw(now,still){
    if(this.tW!==this.W||this.tH!==this.H)this.tree();
    const ms=still?1e6:now-this.t0,t=ms/1000;
    if(!this.greeted&&ms-this.T.name>1200){this.greeted=1;this.opt.onName&&this.opt.onName()}
    this.rings=this.rings.filter(r=>now-r.t<2000);
    const ctx=this.ctx;ctx.clearRect(0,0,this.W,this.H);ctx.globalAlpha=1;
    this.scene(ms,t,now,still);
    this.name(ms,t,now);
    ctx.shadowBlur=0;
  }
}

/* ---------- new year: from 26 December to 6 January ----------
   ASCII fireworks over the hero: rockets climb, burst into shells (peony, ring, willow, crackle), and every
   few seconds one bursts into the year itself. The name sits in the same black window, with a countdown to midnight. */
const NT={win:2400,name:2800};
const NYEAR=(()=>{const d=new Date();return d.getMonth()===11?d.getFullYear()+1:d.getFullYear()})();
const NYAT=new Date(NYEAR,0,1).getTime();   // midnight in the visitor's own time zone
// shell colors: gold, white, red, blue, green, pink, cyan, orange, purple, lime, magenta
const FWH=[2,1,3,4,0,9,10,11,12,13,14];
const FDIR=['-','\\','|','/'];
const rpick=a=>a[(Math.random()*a.length)|0];
// every kind of shell the sky can fire, and how often each one comes up
const FWK=[['peony',3],['chrysanthemum',3],['ring',2],['double-ring',2],['saturn',1],['willow',2],['palm',2],['crossette',2],['crackle',2],['strobe',1],['heart',1],['star',1],['spiral',2],['rainbow',2],['ghost',2],['cluster',2]];
const FWKW=FWK.reduce((s,k)=>s+k[1],0);
function fwKind(){let r=Math.random()*FWKW;for(const [k,w] of FWK)if((r-=w)<0)return k;return 'peony'}

// One shell. Each star carries what it does: a trail of sparks, a color change halfway, a blink, or a split into more stars.
function fwShell(out,x,y,H,small,kind,hue){
  const k=kind||fwKind(),TAU=Math.PI*2,R=Math.random,n=small?.55:1,v0=H*.25*(.8+R()*.4);
  const c1=hue??(k==='willow'||k==='palm'?rpick([2,11]):k==='strobe'||k==='crackle'?1:rpick(FWH));
  let c2=rpick(FWH);if(c2===c1)c2=FWH[(FWH.indexOf(c1)+3)%FWH.length];
  const push=(dx,dy,dz,sp,o)=>out.push(Object.assign({k:'star',x,y,vx:dx*sp,vy:dy*sp,dz,age:0,life:1.3+R()*.7,drag:1.5,g:.4,hue:c1,s:R(),H},o));
  const sphere=(N,f)=>{for(let i=0;i<N;i++){const u=R()*2-1,a=R()*TAU,s=Math.sqrt(1-u*u);f(s*Math.cos(a),u,s*Math.sin(a),i)}};
  const ring=(N,tilt,f)=>{const ca=Math.cos(tilt),sa=Math.sin(tilt),spin=R()*TAU;for(let i=0;i<N;i++){const a=i/N*TAU+spin;f(Math.cos(a),Math.sin(a)*ca,Math.sin(a)*sa,i)}};
  const outline=(pts,o)=>{for(const [dx,dy] of pts)push(dx,dy,0,v0,o)};
  switch(k){
    case 'peony':sphere(Math.round(150*n),(dx,dy,dz,i)=>push(dx,dy,dz,v0*(.86+R()*.28),{hue:i%3?c1:c2}));break;
    case 'chrysanthemum':sphere(Math.round(120*n),(dx,dy,dz)=>push(dx,dy,dz,v0*(.9+R()*.2),{trail:.5,th:c1,life:1.6+R()*.6}));break;
    case 'ring':ring(Math.round(90*n),R()*Math.PI,(dx,dy,dz)=>push(dx,dy,dz,v0));break;
    case 'double-ring':{const t=R()*Math.PI;ring(Math.round(80*n),t,(dx,dy,dz)=>push(dx,dy,dz,v0));ring(Math.round(60*n),t+Math.PI/2,(dx,dy,dz)=>push(dx,dy,dz,v0*.7,{hue:c2}));break}
    case 'saturn':sphere(Math.round(70*n),(dx,dy,dz)=>push(dx,dy,dz,v0*.5*(.85+R()*.3),{hue:c2}));ring(Math.round(80*n),.35+R()*.3,(dx,dy,dz)=>push(dx,dy,dz,v0*1.05));break;
    case 'willow':sphere(Math.round(130*n),(dx,dy,dz)=>push(dx,dy,dz,v0*.8*(.86+R()*.28),{life:2.6+R()*.9,drag:2.3,g:.5,trail:.25,th:c1}));break;
    case 'palm':for(let i=0,N=9+(R()*5|0);i<N;i++){const a=-Math.PI/2+(i/(N-1)-.5)*Math.PI*1.7+(R()-.5)*.2;push(Math.cos(a),Math.sin(a),0,v0*(1+R()*.2),{k:'comet',life:2+R()*.5,drag:1.6,g:.55,trail:1,th:c1})}break;
    case 'crossette':sphere(Math.round(18*n+6),(dx,dy,dz)=>push(dx,dy,dz,v0*.9,{k:'cross',split:.55+R()*.15,c2,trail:.6,th:c1}));break;
    case 'crackle':sphere(Math.round(130*n),(dx,dy,dz)=>push(dx,dy,dz,v0*(.86+R()*.28),{k:'crackle'}));break;
    case 'strobe':sphere(Math.round(90*n),(dx,dy,dz)=>push(dx,dy,dz,v0*(.7+R()*.4),{k:'strobe',life:1.8+R()*.6}));break;
    case 'heart':{const P=[];for(let i=0,N=Math.round(70*n+20);i<N;i++){const t=i/N*TAU;P.push([Math.pow(Math.sin(t),3),-(13*Math.cos(t)-5*Math.cos(2*t)-2*Math.cos(3*t)-Math.cos(4*t))/16])}outline(P,{hue:hue??rpick([3,9,14])});break}
    case 'star':{const P=[],M=Math.round(8*n+4);for(let q=0;q<5;q++){const a0=-Math.PI/2+q*TAU/5,a1=a0+TAU/10,a2=a0+TAU/5,o=[[Math.cos(a0),Math.sin(a0)],[.42*Math.cos(a1),.42*Math.sin(a1)],[Math.cos(a2),Math.sin(a2)]];
      for(let s=0;s<2;s++)for(let j=0;j<M;j++){const f=j/M,A=o[s],B=o[s+1];P.push([A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f])}}outline(P,{hue:hue??rpick([2,1,13])});break}
    case 'spiral':{const arms=3+(R()*3|0),N=Math.round(120*n),spin=R()*TAU;for(let i=0;i<N;i++){const f=i/N,a=spin+f*TAU*1.4+(i%arms)*TAU/arms;push(Math.cos(a),Math.sin(a),0,v0*(.25+.85*f),{hue:i%arms%2?c1:c2})}break}
    case 'rainbow':{const RB=[3,11,2,13,0,10,4,12,14];sphere(Math.round(150*n),(dx,dy,dz)=>push(dx,dy,dz,v0*(.86+R()*.28),{hue:RB[Math.min(RB.length-1,((Math.atan2(dy,dx)+Math.PI)/TAU*RB.length)|0)]}));break}
    case 'ghost':sphere(Math.round(130*n),(dx,dy,dz)=>push(dx,dy,dz,v0*(.86+R()*.28),{shift:c2,life:1.8+R()*.6}));break;
    case 'cluster':for(let i=0,N=4+(R()*3|0);i<N;i++){const a=R()*TAU;push(Math.cos(a),Math.sin(a),0,v0*(.35+R()*.3),{k:'shell',split:.45+R()*.35,hue:rpick(FWH),life:2})}break;
  }
}
// moves every star; crossettes split in four, cluster shells burst into small shells, trails drop sparks
function fwUpdate(list,dt,g,cap){
  const R=Math.random;
  for(let i=list.length;i--;){const p=list[i];p.age+=dt;
    if(p.split&&p.age>=p.split){list.splice(i,1);
      if(p.k==='cross'){const a0=Math.atan2(p.vy,p.vx)+Math.PI/4,sp=p.H*.1;
        for(let q=0;q<4;q++){const a=a0+q*Math.PI/2;list.push({k:'star',x:p.x,y:p.y,vx:p.vx*.3+Math.cos(a)*sp,vy:p.vy*.3+Math.sin(a)*sp,dz:0,age:0,life:.7+R()*.3,drag:1.8,g:.4,hue:p.c2,s:R(),H:p.H,trail:.4,th:p.c2})}}
      else fwShell(list,p.x,p.y,p.H*.45,true,rpick(['peony','ring','crackle','ghost']),p.hue);
      continue}
    if(p.age>p.life){list.splice(i,1);continue}
    if(p.trail&&R()<p.trail)list.push({k:'spark',x:p.x,y:p.y,vx:(R()-.5)*12,vy:(R()-.5)*12+6,dz:0,age:0,life:.3+R()*.35,drag:3,g:.2,hue:p.th??7,s:R()});
    const d=Math.exp(-p.drag*dt);p.vx*=d;p.vy*=d;p.vy+=g*dt*p.g;p.x+=p.vx*dt;p.y+=p.vy*dt;
  }
  if(list.length>cap)list.splice(0,list.length-cap);
}
function fwDraw(p,t,H,put){
  const f=1-p.age/p.life;
  if(p.k==='spark'){put(p.x,p.y,f*.85,p.hue,f>.55?'*':f>.3?':':'.');return}
  if(p.k==='shell'){put(p.x,p.y,.9,p.hue,'o');return}
  if(p.age<.08){put(p.x,p.y,1,1,'@');return}                                    // the burst flashes white
  if(p.k==='crackle'&&f<.5){if(hash(p.s*1e4|0,Math.floor(t*14),3)>=.45)put(p.x,p.y,1,1,'*');return}
  if(p.k==='strobe'&&p.age>.35){if(hash(p.s*1e4|0,Math.floor(t*9),5)<.5)put(p.x,p.y,1,1,'+');return}
  const hue=p.shift!==undefined&&f<.5?p.shift:p.hue;                            // ghost shells change color halfway
  if(p.k==='comet'||p.k==='cross'){put(p.x,p.y,Math.max(.55,f),hue,f>.4?'@':'o');return}
  const sp=Math.hypot(p.vx,p.vy),b=Math.pow(f,.5)*(.82+.18*p.dz),fast=sp>H*.1;
  const c=fast?FDIR[Math.round(((Math.atan2(p.vy,p.vx)*180/Math.PI+180)%180)/45)%4]:b>.7?'*':b>.45?'+':b>.25?':':'.';
  if(sp>H*.05)put(p.x-p.vx*.05,p.y-p.vy*.05,b*.45,hue,fast?c:'.');              // a short streak behind each star
  put(p.x,p.y,Math.max(.12,b),hue,c);
}
// The hero at new year: only the name, in its black window, with the countdown. The fireworks live in the sky below.
class NYField extends XField{
  constructor(host,opt){super(host,opt);this.T=NT;this.HUE=[2,1,9]}
  status(){
    const left=NYAT-Date.now();if(left<=0)return tr('feliz ','happy ')+NYEAR;
    const s=Math.floor(left/1000),p=v=>String(v).padStart(2,'0');
    return `T-${Math.floor(s/86400)}d ${p(Math.floor(s/3600)%24)}:${p(Math.floor(s/60)%60)}:${p(s%60)}`;
  }
  build(){}
  scene(){}
}

// The new year sky: one fixed canvas behind the whole page, so every firework looks and moves the same.
// Rockets climb over the hero while it's on screen, every 15 s one bursts into the year above the name,
// and a click on any empty spot of the page bursts a shell there. The content is drawn on top.
const ANTON_F='Anton, Impact, "Arial Narrow", sans-serif';
class FireSky{
  constructor(hero){
    this.hero=hero;this.heroOn=!!hero;this.pt=[];this.rk=[];this.yr=[];this.raf=0;
    this.t0=performance.now();this.nextAt=500;this.yearAt=1500;this.before=Date.now()<NYAT;
    this.cv=document.createElement('canvas');this.cv.className='fire-sky';this.cv.setAttribute('aria-hidden','true');document.body.prepend(this.cv);
    this.ctx=this.cv.getContext('2d');this.bk=XCOL.map(()=>[]);
    this.resize();addEventListener('resize',()=>{this.resize();if(RM)this.still()});
    if(hero)new IntersectionObserver(([en])=>{this.heroOn=en.isIntersecting;this.wake()}).observe(hero);
    if(RM)document.fonts.ready.then(()=>this.still());else this.wake();
  }
  resize(){
    const d=Math.min(2,devicePixelRatio||1),c=this.ctx;this.W=innerWidth;this.H=innerHeight;this.g=this.H*.3;
    this.cv.width=this.W*d;this.cv.height=this.H*d;this.cv.style.width=this.W+'px';this.cv.style.height=this.H+'px';
    const fs=this.W<560?9:11;c.setTransform(d,0,0,d,0,0);c.font=`500 ${fs}px "JetBrains Mono",ui-monospace,monospace`;c.textAlign='center';c.textBaseline='middle';
    c.textAlign='left';c.textBaseline='top';
    this.cw=c.measureText('M').width||fs*.6;this.ch=Math.round(fs*1.22*10)/10;
    // the character grid every firework is drawn into
    this.cols=Math.ceil(this.W/this.cw)+1;this.rows=Math.ceil(this.H/this.ch)+1;const n=this.cols*this.rows;
    this.val=new Float32Array(n);this.top=new Float32Array(n);this.hue=new Int8Array(n);this.dir=new Array(n);
  }
  box(){if(!this.hero)return {x:0,y:0,w:this.W,h:this.H};const r=this.hero.getBoundingClientRect();return {x:r.left,y:r.top,w:r.width,h:r.height}}
  // where the year goes: above the name, inside the hero
  region(b){return b.w<700?{x:b.w*.08,y:b.h*.2,w:b.w*.84,h:b.h*.25}:{x:b.w*.28,y:b.h*.1,w:b.w*.44,h:b.h*.38}}
  launch(x,apex,kind,hue){
    const b=this.box(),y0=Math.min(this.H,b.y+b.h)+4,h=Math.max(this.H*.15,y0-apex);
    this.rk.push({x,y:y0,vx:(Math.random()-.5)*18,vy:-Math.sqrt(2*this.g*h),kind,hue});this.wake();
  }
  burst(x,y){fwShell(this.pt,x,y,this.H,this.W<700);this.wake()}
  year(sx,sy,hold){
    // the year drawn on a scratch canvas and sampled on the sky's character grid
    const b=this.box(),reg=this.region(b),W=Math.ceil(b.w),H=Math.ceil(b.h),txt=String(NYEAR);
    const m=document.createElement('canvas');m.width=W;m.height=H;const mc=m.getContext('2d',{willReadFrequently:true});
    mc.font=`100px ${ANTON_F}`;mc.letterSpacing='6px';const mw=mc.measureText(txt).width,cap=(mc.measureText('2').actualBoundingBoxAscent||72)/100;
    const size=Math.min(reg.w/mw*100,reg.h/cap);mc.font=`${size}px ${ANTON_F}`;mc.letterSpacing=size*.06+'px';mc.fillStyle='#fff';mc.textAlign='center';mc.textBaseline='alphabetic';
    mc.fillText(txt,reg.x+reg.w/2,reg.y+(reg.h+cap*size)/2);
    const img=mc.getImageData(0,0,W,H).data,h=rpick([2,2,1,11,9,10]);
    for(let y=reg.y;y<reg.y+reg.h;y+=this.ch)for(let x=reg.x;x<reg.x+reg.w;x+=this.cw){const px=x|0,py=y|0;
      if(px<W&&py<H&&img[(py*W+px)*4+3]>110){const tx=b.x+x,ty=b.y+y;this.yr.push({x:hold?tx:sx,y:hold?ty:sy,sx,sy,tx,ty,vx:0,vy:0,age:hold?2:0,life:4.4,s:Math.random(),h})}}
  }
  explode(r){if(r.kind==='year')this.year(r.x,r.y);else fwShell(this.pt,r.x,r.y,this.H,this.W<700,r.kind,r.hue)}
  step(dt){
    const g=this.g,R=Math.random;
    for(let i=this.rk.length;i--;){const r=this.rk[i];
      r.vy+=g*dt;r.x+=r.vx*dt;r.y+=r.vy*dt;
      if(R()<.85)this.pt.push({k:'spark',x:r.x,y:r.y+4,vx:(R()-.5)*16,vy:12+R()*24,dz:0,age:0,life:.3+R()*.3,drag:3,g:.2,hue:7,s:R()});
      if(r.vy>-g*.1){this.explode(r);this.rk.splice(i,1)}
    }
    for(let i=this.yr.length;i--;){const p=this.yr[i];p.age+=dt;
      if(p.age>p.life){this.yr.splice(i,1);continue}
      if(p.age<.9){const e=1-Math.pow(1-p.age/.9,3);p.x=p.sx+(p.tx-p.sx)*e;p.y=p.sy+(p.ty-p.sy)*e}
      else if(p.age<3.3){p.x=p.tx;p.y=p.ty}
      else{if(!p.vx){p.vx=(R()-.5)*30;p.vy=R()*10}p.vy+=g*.35*dt;p.x+=p.vx*dt;p.y+=p.vy*dt}
    }
    fwUpdate(this.pt,dt,g,3200);
  }
  render(t){
    // Every spark lands in a cell of the character grid. A cell adds up the light it gets (plus a faint halo from its
    // neighbours) and turns it into a character by density; its color comes from the brightest spark in it.
    const {ctx:c,bk,cols,rows,cw,ch,val,top,hue,dir}=this;
    val.fill(0);top.fill(0);hue.fill(-1);
    const add=(i,v,h)=>{val[i]+=v;if(hue[i]<0)hue[i]=h};
    const put=(x,y,b,h,k)=>{
      const cx=(x/cw)|0,cy=(y/ch)|0;if(cx<1||cy<1||cx>=cols-1||cy>=rows-1)return;
      const i=cy*cols+cx;val[i]+=b*.75;if(b>top[i]){top[i]=b;hue[i]=h;dir[i]=k}
      const g=b*.1;add(i-1,g,h);add(i+1,g,h);add(i-cols,g*.7,h);add(i+cols,g*.7,h);
    };
    c.clearRect(0,0,this.W,this.H);
    for(const p of this.yr){const f=1-p.age/p.life;
      if(p.age<.9)put(p.x,p.y,1,p.s<.5?1:p.h,rg());
      else if(p.age<3.3){const tw=.5+.5*Math.sin(t*5+p.s*40);put(p.x,p.y,.62+.38*tw,tw>.93?1:p.h,'#@%&$8'[(hash(p.tx|0,p.ty|0,Math.floor(t*2))*6)|0])}
      else put(p.x,p.y,Math.max(.15,f*1.4),p.h,f>.15?'*':'.')}
    for(const p of this.pt)fwDraw(p,t,this.H,put);
    for(const r of this.rk)put(r.x,r.y,1,7,'^');
    const RAMP=' .,:;-=+*#%@',L=RAMP.length-1,fr=Math.floor(t*12);
    for(let y=1;y<rows-1;y++)for(let x=1;x<cols-1;x++){const i=y*cols+x,v=val[i];if(v<.06)continue;
      const d=Math.min(1,v),k=dir[i];let g;
      if(top[i]>.06&&k&&'-\\|/^'.includes(k)&&d<.8)g=k;                                  // streaks keep their direction
      else if(top[i]>.06&&k&&'#@%&$8'.includes(k))g=k;                                  // the year keeps its own glyphs
      else g=RAMP[Math.max(1,Math.min(L,Math.round(d*L+(hash(x,y,fr)-.5)*1.2)))];      // a little dither so it shimmers
      bk[xl(hue[i],Math.min(1,.25+d*.85))].push(x*cw,y*ch,g);dir[i]=undefined;
    }
    for(let k=0;k<bk.length;k++){const a=bk[k];if(!a.length)continue;c.fillStyle=XCOL[k];for(let i=0;i<a.length;i+=3)c.fillText(a[i+2],a[i],a[i+1]);a.length=0}
  }
  wake(){if(!this.raf&&!RM){this.last=performance.now();this.raf=requestAnimationFrame(n=>this.frame(n))}}
  frame(now){
    const dt=Math.min(.05,(now-this.last)/1000),ms=now-this.t0,R=Math.random;this.last=now;
    if(this.heroOn){const b=this.box(),reg=this.region(b);
      if(ms>=this.nextAt){this.launch(b.x+b.w*(.1+.8*R()),b.y+b.h*(.08+.34*R()));this.nextAt=ms+(this.W<700?1200:700)+R()*900}
      if(ms>=this.yearAt){this.launch(b.x+reg.x+reg.w/2,b.y+reg.y+reg.h/2,'year');this.yearAt=ms+15000}
    }
    // midnight while the page is open: a burst of rockets
    if(this.before&&Date.now()>=NYAT){this.before=false;for(let k=0;k<12;k++)setTimeout(()=>this.launch(this.W*(.1+.8*R()),this.H*(.08+.3*R())),k*180)}
    this.step(dt);this.render(now/1000);
    this.raf=this.heroOn||this.pt.length||this.rk.length||this.yr.length?requestAnimationFrame(n=>this.frame(n)):0;
  }
  // reduced motion: one still frame, the year and three shells
  still(){
    this.pt=[];this.rk=[];this.yr=[];if(this.hero)this.year(0,0,true);
    const b=this.box();[[.16,.22,'peony',3],[.84,.3,'ring',10],[.5,.08,'willow',2]].forEach(([x,y,k,h])=>fwShell(this.pt,b.x+b.w*x,b.y+b.h*y,this.H,this.W<700,k,h));
    for(let i=0;i<10;i++)fwUpdate(this.pt,.05,this.g,3200);
    this.render(0);
  }
}

/* ---------- story arts ---------- */
const ART_W=44,ART_H=16;

function artCRT(ms){
  const S=[['$','./hello'],['','hello, world'],['$',tr('fatec --curso ads','fatec --course ads')],['','2016 ......... 2020  ok'],['$',tr('premio --ano 2018','award --year 2018')],['','BeTheBoss Fatec Sebrae'],['$',tr('cd ~/carreira','cd ~/career')]];
  const CPS=46;let cyc=3400;for(const [p,x] of S)cyc+=p?x.length*CPS+380:420;
  let t=ms%cyc;const shown=[];
  for(const [p,x] of S){if(t<=0)break;if(p){shown.push('‹$› '+x.slice(0,Math.min(x.length,Math.floor(t/CPS))));t-=x.length*CPS+380}else{shown.push('«'+x+'»');t-=420}}
  const v=shown.slice(-5),bl=Math.floor(ms/530)%2===0;
  if(v.length&&v[v.length-1].startsWith('‹$›'))v[v.length-1]+=bl?'«█»':' ';
  while(v.length<5)v.push('');
  const L=['╭'+rep('─',30)+'╮','│ ╭'+rep('─',26)+'╮ │'];
  for(const s of v)L.push('│ │ '+padV(s,24)+' │ │');
  L.push('│ ╰'+rep('─',26)+'╯ │','│  ‹fatec sorocaba›      [=] (o) │','╰'+rep('─',30)+'╯',rep(' ',11)+'┌'+rep('─',8)+'┐',rep(' ',7)+rep('─',4)+'┴'+rep('─',8)+'┴'+rep('─',4));
  return L;
}
artCRT.w=32;

function artMeter(ms){
  const t=ms%10200,P='   ',inner=26,row=s=>P+'│'+padV(s,inner)+'│';
  const done=t>=5700,typed=clamp(Math.floor((t-3900)/380),0,4);
  let d;
  if(done)d='0472'.split('').map(c=>'«'+c+'»');
  else if(t>=3500)d='0472'.split('').map((c,i)=>i<typed?'«'+c+'»':'‹_›');
  else{const k=Math.floor(t/110);d=[0,1,2,3].map(i=>hash(i,k,5)<.35?'?':String((hash(i,k,9)*10)|0))}
  const spin='|/-\\'[Math.floor(ms/140)%4];
  const dots=(s,dur)=>{const n=clamp(Math.floor((t-s)/dur*8),0,8);return rep('.',n)+rep(' ',8-n)};
  return[
    P+'╭'+rep('─',inner)+'╮',
    row('  ‹hidrozap›            m³'),
    row('   ┌────┬────┬────┬────┐'),
    row('   │'+d.map(x=>' '+x+'  │').join('')),
    row('   └────┴────┴────┴────┘'),
    row('          ╭───╮     x0,1'),
    row('          │ '+spin+' │'),
    row('          ╰───╯'),
    P+'╰'+rep('─',inner)+'╯',
    '',
    t>=200?'‹[ocr]› '+tr('tentativa','attempt')+' 1/2 '+dots(200,1100)+(t>=1400?' «'+tr('falhou','failed')+'»':''):'',
    t>=1700?'‹[ocr]› '+tr('tentativa','attempt')+' 2/2 '+dots(1700,1100)+(t>=2900?' «'+tr('falhou','failed')+'»':''):'',
    t>=3300?'‹[app]› '+tr('digite a leitura','enter reading')+': '+(done?'«0472 ok»':'0472'.slice(0,typed)+(Math.floor(ms/400)%2?'█':' ')):'',
    t>=6200?tr('‹[suporte]› «-80% de chamados»','‹[support]› «-80% tickets»'):''
  ];
}
artMeter.w=35;

function artLoad(ms){
  const t=ms%10800,Wc=32,H=8,BL=' ▁▂▃▄▅▆▇█';
  const f=c=>{if(c<=9)return .35+Math.pow(c/9,2)*2.25;if(c===10)return 2.75;if(c===11)return 2.95;if(c<=14)return 0;if(c===15)return .2;const k=Math.min(1,(c-15)/9),e=1-Math.pow(1-k,3);return .45+e*7.05+(c>23?Math.sin(c*1.9+ms/260)*.22:0)};
  const head=Math.min(Wc,t/6400*Wc),lab={7:'30k',4:'20k',2:'10k'};
  const L=[padV('‹'+tr('usuários simultâneos','concurrent users')+'›',29)+'‹checkout›'];
  for(let r=H-1;r>=0;r--){
    let s=(lab[r]||'').padStart(4,' ')+' '+(lab[r]?'┤':'│');
    for(let c=0;c<Wc;c++){
      const lim=(r===2&&c<16&&c%2===0)?'‹-›':' ';
      if(c>=head){s+=lim;continue}
      if(c>=12&&c<=13&&r===0){s+='«x»';continue}
      const v=f(c);
      s+=v>=r+1?'‹:›':v>r?'«'+BL[Math.max(1,Math.round((v-r)*8))]+'»':lim;
    }
    L.push(s);
  }
  L.push('   0 └'+rep('─',Wc),tr('      ‹lançamento 1›    ‹lançamento 2›','        ‹launch 1›        ‹launch 2›'),'');
  const hc=Math.min(Wc-1,Math.floor(head)),u=(Math.round(f(hc)*40)*100).toLocaleString(tr('pt-BR','en-US'));
  if(head<10.5)L.push(tr('‹carga:› ','‹load:› ')+u+tr(' simultâneos',' concurrent'));
  else if(head<15.5)L.push(tr('«503» ‹·› checkout fora do ar','«503» ‹·› checkout down'));
  else if(head<Wc)L.push(tr('‹carga:› ','‹load:› ')+u+tr(' simultâneos',' concurrent'));
  else L.push(tr('«200 ok» ‹·› «30.000+» simultâneos','«200 ok» ‹·› «30,000+» concurrent'));
  L.push(head>=15.5?tr('‹cache:› memória -> redis -> cloudfront','‹cache:› memory -> redis -> cloudfront'):'‹cache:› ‹—›');
  return L;
}
artLoad.w=38;

const QR=(()=>{const n=21,m=[...Array(n)].map((_,r)=>[...Array(n)].map((_,c)=>hash(r,c,41)>.5)),fin=new Set();
  const F=(r0,c0)=>{for(let r=-1;r<=7;r++)for(let c=-1;c<=7;c++){const rr=r0+r,cc=c0+c;if(rr<0||cc<0||rr>=n||cc>=n)continue;const inn=r>=0&&r<=6&&c>=0&&c<=6;m[rr][cc]=inn&&(r===0||r===6||c===0||c===6||(r>=2&&r<=4&&c>=2&&c<=4));fin.add(rr*n+cc)}};
  F(0,0);F(0,14);F(14,0);for(let i=8;i<13;i++){m[6][i]=i%2===0;m[i][6]=i%2===0}
  return{n,m,fin}})();
function artPix(ms){
  const t=ms%7800,{n,m,fin}=QR;
  const scan=t>=1700&&t<2900?Math.floor((t-1700)/1200*n):-1;
  const on=(r,c)=>r<n&&m[r][c]&&t>=(fin.has(r*n+c)?60:120+hash(r,c,13)*1350);
  const L=['┌'+rep('─',n+2)+'┐'];
  for(let y=0;y<Math.ceil(n/2);y++){
    let s='│ ';
    for(let x=0;x<n;x++){const a=on(2*y,x),b=on(2*y+1,x),ch=a&&b?'█':a?'▀':b?'▄':' ';const sc=2*y===scan||2*y+1===scan,fi=fin.has(2*y*n+x)||fin.has((2*y+1)*n+x);s+=ch===' '?(sc?'«─»':' '):(fi||sc?'«'+ch+'»':ch)}
    L.push(s+' │');
  }
  L.push('└'+rep('─',n+2)+'┘',tr('‹pix · copia e cola›','‹pix · copy and paste›'),'00020126580014br.gov.bcb.pix…');
  L.push(t>=3000?tr('«pago» ‹·› compra aprovada','«paid» ‹·› purchase approved'):tr('‹aguardando pagamento›','‹awaiting payment›')+rep('.',Math.floor(ms/350)%4));
  return L.map(l=>ctr(l,32));
}
artPix.w=32;

const FO=(()=>{const S=n=>rep(' ',n),Hh=n=>rep('─',n),b3=(a,b,c)=>a+S(2)+b+S(2)+c;
  const T=[S(14)+'┌'+Hh(13)+'┐',S(14)+'│'+ctr('checkout',13)+'│',S(14)+'└'+Hh(6)+'┬'+Hh(6)+'┘',S(21)+'│',S(14)+'┌'+Hh(6)+'┴'+Hh(6)+'┐',S(14)+'│'+ctr(tr('porta PSP','PSP port'),13)+'│',S(14)+'└'+Hh(6)+'┬'+Hh(6)+'┘',S(6)+'┌'+Hh(14)+'┼'+Hh(14)+'┐',S(6)+'│'+S(14)+'│'+S(14)+'│',
    b3(...[0,0,0].map(()=>'┌'+Hh(5)+'┴'+Hh(5)+'┐')),b3('│'+ctr('pagarme',11)+'│','│'+ctr('mercadopago',11)+'│','│'+ctr('stripe',11)+'│'),b3(...[0,0,0].map(()=>'└'+Hh(11)+'┘'))];
  const trunk=[[2,21],[3,21],[4,21],[6,21],[7,21]],left=[...trunk];for(let c=20;c>=6;c--)left.push([7,c]);left.push([8,6],[9,6]);
  return{T,left,mid:[...trunk,[8,21],[9,21]]}})();
function artFailover(ms){
  const t=ms%11800,DOWN=3600,down=t>=DOWN;
  const g=FO.T.map(l=>[...l.padEnd(43,' ')].map(c=>[c,0]));while(g.length<15)g.push([...rep(' ',43)].map(c=>[c,0]));
  for(const [r,c] of (down?FO.mid:FO.left))g[r][c][1]=1;
  if(down)for(let r=9;r<=11;r++)for(let c=0;c<=12;c++)g[r][c][1]=2;
  let arrived=0;
  for(let s=0;s<=t;s+=430){const rt=s<DOWN?FO.left:FO.mid,p=Math.floor((t-s)/42);if(p<rt.length){const [r,c]=rt[p];g[r][c]=['o',1]}else if(s>=DOWN)arrived++}
  const put=(r,cx,str,k)=>{const st=cx-Math.floor(str.length/2);for(let i=0;i<str.length;i++)g[r][st+i]=[str[i],k]};
  if(!down){put(12,6,'ok 200',1);put(12,21,tr('em espera','standby'),2)}
  else{put(12,6,Math.floor(ms/320)%2?'x 503':'     ',1);put(12,21,'ok 200',1)}
  put(12,36,tr('em espera','standby'),2);
  if(down){const n=Math.min(131,arrived*12);put(14,21,'fallback: '+(n>=130?'130+':String(n))+tr(' assinaturas',' subscriptions'),n>=130?1:0)}
  else put(14,21,tr('gateway principal: pagarme','primary gateway: pagarme'),2);
  return g;
}
artFailover.w=43;

function artObs(ms){
  const t=ms%9600,N=32,step=Math.floor(ms/110),BL=' ▁▂▃▄▅▆▇█',row=s=>'│ '+padV(s,36)+' │';
  const inc=i=>{const m=((i*110)%9600+9600)%9600;return m>=2500&&m<3900};
  const val=i=>clamp(.2+.12*Math.sin(i*.55)+.1*hash(i,3,3)+(inc(i)?.55+.15*hash(i,1,1):0),0,1);
  const sp=[2,1,0].map(r=>{let s='    ';for(let k=0;k<N;k++){const i=step-N+1+k,u=clamp(Math.round(val(i)*24-r*8),0,8),c=BL[u];s+=inc(i)&&u>0?'«'+c+'»':c}return s});
  let xx='‹5xx› ';for(let k=0;k<N;k++)xx+=inc(step-N+1+k)?'«x»':'‹·›';
  const hot=t>=2500&&t<5200,p95=hot?'«'+(880+((hash(step,2,2)*110)|0))+'ms»':(170+((hash(step,2,2)*25)|0))+'ms';
  return[
    '┌─ ‹grafana · jusprocessos› '+rep('─',13)+'┐',
    row(tr('disponib. «99,999%»','uptime    «99.999%»')+'      p95 '+p95),
    row(''),...sp.map(row),row(xx),
    '├'+rep('─',38)+'┤',
    row(t<2900?tr('‹>› status  «tudo verde»','‹>› status  «all green»'):tr('‹>› sentry  erro 500 em /api/prazos','‹>› sentry  500 on /api/deadlines')),
    row(t>=3500?tr('‹>› slack   #alertas: 7 usuários/1 min','‹>› slack   #alerts: 7 users/1 min'):''),
    row(t>=5200?'‹>› deploy  fix 3f2a1c ‹·› «'+tr('resolvido','resolved')+'»':''),
    '└'+rep('─',38)+'┘','',
    ctr(tr('‹8/8 times ·›','‹8/8 teams ·›')+' bug: 1-2 h -> «10-15 min»',40)
  ];
}
artObs.w=40;

function artAI(ms){
  const t=ms%12500,row=x=>'│ '+padV(x,36)+' │',at=(a,b)=>clamp((t-a)/(b-a),0,1);
  const dots=(p,n)=>rep('.',Math.round(p*n))+rep(' ',n-Math.round(p*n));
  const sc=at(700,2300),ts=at(3500,5100),L=[];
  {const h='claude · '+tr('rotina de segunda','monday routine');L.push('┌─ ‹'+h+'› '+rep('─',35-h.length)+'┐')}
  L.push(row(tr('‹seg 08:00 ·› cron disparou','‹mon 08:00 ·› cron fired')));
  L.push(row(t<700?'':'‹>› '+tr('deps vulneráveis','vulnerable deps')+' '+dots(sc,10)+' '+(sc<1?String(Math.round(sc*34)).padStart(2,' '):'«34»')));
  L.push(row(t<2700?'':'‹>› git checkout -b chore/deps'));
  L.push(row(t<3500?'':'‹>› npm test '+dots(ts,19)+' '+(ts<1?'':'«ok»')));
  L.push(row(t<5500?'':tr('‹>› gh pr create «#418 aberto»','‹>› gh pr create «#418 opened»')));
  L.push('├'+rep('─',38)+'┤');
  L.push(row(t<6300?'':tr('‹review ·› regras · segurança · testes','‹review ·› rules · security · tests')));
  L.push(row(t<6800?'':tr('‹         › complexidade · mutação','‹         › complexity · mutation')));
  L.push(row(t<7600?'':tr('‹veredito ·› sem risco «-> pré-aprovado»','‹verdict ·› low risk «-> pre-approved»')));
  L.push('└'+rep('─',38)+'┘','');
  L.push(t<8300?'':ctr(tr('«130+»‹/mês ·› 4 times copiaram ‹·› «5» repos','«130+»‹/mo ·› copied by 4 teams ‹·› «5» repos'),40));
  return L;
}
artAI.w=40;

function artVolte(ms){
  const per=1150,cyc=per*10+2800,t=ms%cyc,taps=Math.min(10,Math.floor(t/per)),since=t-taps*per;
  const tap=taps>0&&since<320,ci=17,PW=21;
  const st=i=>i<taps?(i===taps-1&&since<750?'(«*»)':'(*)'):'( )';
  const card=['╭'+rep('─',ci)+'╮','│'+padV(' «volte»',10)+padV(String(taps).padStart(2,'0')+'/10',7)+'│','│'+rep(' ',ci)+'│',
    '│ '+[0,1,2,3,4].map(st).join('')+' │','│ '+[5,6,7,8,9].map(st).join('')+' │','│'+rep(' ',ci)+'│',
    '│'+ctr(taps>=10?tr('«* prêmio! *»','«* reward! *»'):tr('‹sua loja›','‹your shop›'),ci)+'│','╰'+rep('─',ci)+'╯'];
  const E='│'+rep(' ',PW)+'│';
  const ph=['╭'+rep('─',PW)+'╮','│'+ctr('‹───›',PW)+'│',...card.map(c=>'│ '+c+' │'),E,'│'+ctr(tr('‹toque para carimbar›','‹tap to get stamped›'),PW)+'│',E,'│'+ctr('‹──›',PW)+'│','╰'+rep('─',PW)+'╯'];
  const w=Math.floor(ms/200)%4,waves=tap?'«))))»':'‹'+rep(')',w)+rep(' ',4-w)+'›';
  const dev={4:'┌─────┐',5:'│ «nfc» │',6:'└─────┘'};
  const L=ph.map((p,i)=>padV(dev[i]||'',7)+(i===5?waves:'    ')+(tap?'':' ')+p);
  L.push(ctr(tap?tr('«encostou, carimbou.»','«tap, stamped.»'):tr('‹encostou, carimbou.›','‹tap, stamped.›'),35));
  return L;
}
artVolte.w=35;

function artGit(ms){
  const c1='git log --oneline',c2=tr('git checkout -b proximo-capitulo','git checkout -b next-chapter'),CPS=48,t=ms%17000;
  const log=PT?[['7c1e9a0','«(HEAD)» volte: assistente de ia'],['5e1b7d3','jusfy: rotinas com claude'],['4b2d811','jusfy: pagamentos e escala'],['9e03f5c','eduzz: pix no dia um'],['2a7710b','eduzz: checkout em escala'],['d41c0e2','tegra: estágio -> júnior'],['0000001','fatec: hello, world']]
    :[['7c1e9a0','«(HEAD)» volte: ai assistant'],['5e1b7d3','jusfy: claude routines'],['4b2d811','jusfy: payments at scale'],['9e03f5c','eduzz: pix on day one'],['2a7710b','eduzz: checkout at scale'],['d41c0e2','tegra: intern -> junior'],['0000001','fatec: hello, world']];
  let k=t;const L=[];
  const ty=s=>{const n=clamp(Math.floor(k/CPS),0,s.length);k-=s.length*CPS+320;return s.slice(0,n)};
  L.push('‹$› '+ty(c1));
  if(k>0){for(let i=0;i<log.length;i++)if(k>i*110)L.push('‹'+log[i][0]+'› '+log[i][1]);k-=log.length*110+600}
  if(k>0)L.push('‹$› '+ty(c2));
  if(k>0){L.push(tr("«Switched to a new branch 'proximo-capitulo'»","«Switched to a new branch 'next-chapter'»"));k-=240}
  if(k>0)L.push('‹$› ');
  L[L.length-1]+=Math.floor(ms/530)%2===0?'«█»':' ';
  return L;
}
artGit.w=44;

const ACTS=[
 {pal:{bg:'#050c07',fg:'#4cbf6a',hi:'#c4ffd2'},art:artCRT,still:9000},
 {pal:{bg:'#060b18',fg:'#6f9ff0',hi:'#d6e4ff'},art:artMeter,still:6500},
 {pal:{bg:'#170e06',fg:'#e39342',hi:'#ffdcae'},art:artLoad,still:7000},
 {pal:{bg:'#03110f',fg:'#32bcad',hi:'#c6fff6'},art:artPix,still:3500},
 {pal:{bg:'#0e0a1c',fg:'#a08df7',hi:'#e6e0ff'},art:artFailover,still:11000},
 {pal:{bg:'#170810',fg:'#ec6a85',hi:'#ffd6df'},art:artObs,still:5400},
 {pal:{bg:'#0d0e05',fg:'#c2cf4e',hi:'#f6ffc8'},art:artAI,still:9000},
 {pal:{bg:'#0a0d10',fg:'#2cc5d6',hi:'#d4f9fd'},art:artVolte,still:7400},
 {pal:{bg:'#0c0c0c',fg:'#b8b8b8',hi:'#ffffff'},art:artGit,still:16000}
];

function parse(lines,w){
  let rows;
  if(Array.isArray(lines[0]))rows=lines;
  else rows=lines.map(l=>{const o=[];let k=0;for(const c of l){if(c==='«'){k=1;continue}if(c==='»'||c==='›'){k=0;continue}if(c==='‹'){k=2;continue}o.push([c,k])}return o});
  const W=w||Math.max(...rows.map(r=>r.length)),ox=Math.max(0,Math.floor((ART_W-W)/2)),oy=Math.max(0,Math.floor((ART_H-rows.length)/2));
  const g=[];for(let y=0;y<ART_H;y++){const r=rows[y-oy],row=[];for(let x=0;x<ART_W;x++){const c=r&&r[x-ox];row.push(c||[' ',0])}g.push(row)}
  g.h=rows.length;
  return g;
}
const esc=c=>c==='<'?'&lt;':c==='>'?'&gt;':c==='&'?'&amp;':c;
function toHTML(g){let s='';for(const row of g){let k=0;for(const [c,kk] of row){if(kk!==k){if(k===1)s+='</b>';else if(k===2)s+='</i>';if(kk===1)s+='<b>';else if(kk===2)s+='<i>';k=kk}s+=esc(c)}if(k===1)s+='</b>';else if(k===2)s+='</i>';s+='\n'}return s}

/* ---------- story engine ---------- */
if($('#historia')){
const story=$('#historia'),pre=$('#art'),cap=$('.caption'),bar=$('#bar'),rings=$('.rings'),disp=$('#disp'),hint=$('#hint'),actsNav=$('.acts');
story.style.setProperty('--acts',ACTS.length);
const chaps=$$('.chap',cap);chaps.forEach(c=>{const h=$('h3',c);h.dataset.t=h.textContent});
ACTS.forEach((a,i)=>{const b=document.createElement('button');b.type='button';b.textContent=String(i).padStart(2,'0');b.setAttribute('role','tab');b.setAttribute('aria-controls','cap-'+i);b.setAttribute('aria-label',$('h3',chaps[i]).dataset.t);b.onclick=()=>{const span=story.offsetHeight-innerHeight;scrollTo({top:story.offsetTop+span*(i+.5)/ACTS.length,behavior:RM?'auto':'smooth'})};actsNav.appendChild(b)});
const navBtns=$$('button',actsNav);
let cur=-1,actT0=0,swT=-1e9,prevG=null,lastG=null,storyOn=false,capTm=0;
function fill(i){
  chaps.forEach((c,k)=>c.classList.toggle('on',k===i));const h=$('h3',chaps[i]);scrambleTo(h,h.dataset.t);
}
function go(i,quiet){
  const now=performance.now();prevG=quiet?null:lastG;cur=i;actT0=now;swT=now;
  navBtns.forEach((b,k)=>{b.classList.toggle('on',k===i);b.setAttribute('aria-selected',k===i)});
  fit();
  if(quiet){fill(i);return}
  cap.classList.add('out');clearTimeout(capTm);capTm=setTimeout(()=>{fill(i);cap.classList.remove('out')},240);
  if(!RM){rings.classList.remove('go');void rings.offsetWidth;rings.classList.add('go')}
  if(RM)renderArt(now);
}
// zoom each drawing to fill the stage: narrow/short arts get bigger, never past the box
function fit(){
  const a=ACTS[cur];if(!a)return;
  const base=pre.offsetHeight,avail=pre.parentElement.clientHeight;if(!base)return;
  const k=Math.min(1.34,ART_W/(a.art.w||ART_W),avail/(base*(a._h||ART_H)/ART_H)*.94);
  pre.style.setProperty('--k',Math.max(.55,k).toFixed(3));
}
addEventListener('resize',fit);
function renderArt(now){
  const a=ACTS[cur],g=parse(a.art(RM?a.still:now-actT0),a.art.w);
  if(!a._h||g.h>a._h){a._h=g.h;fit()}
  let out=g;const k=(now-swT)/720;
  if(prevG&&k<1&&!RM){
    const e=k*1.4;
    out=g.map((row,y)=>row.map((cell,x)=>{const o=prevG[y][x];if(cell[0]===' '&&o[0]===' ')return cell;const h=hash(x,y,cur*7+1);if(h<e-.4)return cell;if(h<e)return[rg(),Math.random()<.35?1:0];return o}));
    disp.setAttribute('scale',(10*(1-k)).toFixed(2));pre.classList.add('warp');
  }else{if(prevG){prevG=null;pre.classList.remove('warp')}}
  lastG=out;pre.innerHTML=toHTML(out);
}
let lastF=0;
function tick(now){requestAnimationFrame(tick);if(!storyOn||RM)return;if(now-lastF<40)return;lastF=now;renderArt(now)}
function onScroll(){
  const r=story.getBoundingClientRect(),span=r.height-innerHeight,p=clamp(-r.top/span,0,1);
  bar.style.transform=`scaleX(${p})`;
  const i=Math.min(ACTS.length-1,Math.floor(p*ACTS.length));
  const mid=innerHeight*.5,inS=r.top<mid&&r.bottom>mid;
  hint.classList.toggle('off',p>.04);
  if(i!==cur)go(i,cur===-1);
}
let sq=0;addEventListener('scroll',()=>{if(!sq){sq=1;requestAnimationFrame(()=>{sq=0;onScroll()})}},{passive:true});
addEventListener('resize',onScroll);
new IntersectionObserver(([en])=>{storyOn=en.isIntersecting;if(storyOn&&RM)renderArt(performance.now())}).observe(story);
onScroll();renderArt(performance.now());requestAnimationFrame(tick);
}

/* ---------- nav path / reveals / scramble ---------- */
const pathEl=$('#path'),navLinks=$$('.nav ul a');
const secObs=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){const p=e.target.dataset.path;if(pathEl.textContent!==p)scrambleTo(pathEl,p,400);navLinks.forEach(a=>a.classList.toggle('on',a.getAttribute('href')==='#'+e.target.id))}},{rootMargin:'-48% 0px -48% 0px'});
$$('[data-path]').forEach(s=>secObs.observe(s));
const rv=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){e.target.classList.add('in');rv.unobserve(e.target);const v=$('.v',e.target);if(v)setTimeout(()=>scrambleTo(v,v.dataset.v,900),120)}},{threshold:.15});
$$('.reveal').forEach((el,i)=>{if(el.classList.contains('stat'))el.style.transitionDelay=(i%4)*.08+'s';rv.observe(el)});
const sc=new IntersectionObserver(es=>{for(const e of es)if(e.isIntersecting){sc.unobserve(e.target);const t=$('.t',e.target);if(t)scrambleTo(t,t.textContent,800)}},{threshold:.6});
$$('[data-scramble]').forEach(h=>sc.observe(h));

/* experience toggles */
$$('.tog').forEach(b=>b.addEventListener('click',()=>{const li=b.closest('li'),o=li.classList.toggle('open'),n=+b.dataset.n;b.textContent=o?tr('- recolher','- show less'):tr(`+ mostrar mais ${n} ${n>1?'linhas':'linha'}`,`+ show ${n} more ${n>1?'lines':'line'}`)}));

/* mail copy */
$('#mail')?.addEventListener('click',e=>{const t=e.target;if(t.id==='mailgo'){e.preventDefault();navigator.clipboard?.writeText('chriscorrales29@gmail.com').then(()=>{t.textContent=tr('copiado ✓','copied ✓');setTimeout(()=>t.textContent=tr('copiar','copy'),1800)})}});

/* hero typing + fields */
const roleTxt='senior software engineer',roleEl=$('#role');
function typeRole(wait){if(!roleEl)return;if(RM){roleEl.textContent=roleTxt;return}let i=0;const f=()=>{roleEl.textContent=roleTxt.slice(0,++i);if(i<roleTxt.length)setTimeout(f,38+Math.random()*50)};setTimeout(f,wait)}
const fonts=Promise.race([Promise.all([document.fonts.load('100px Anton'),document.fonts.load('500 12px "JetBrains Mono"')]).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
fonts.then(()=>{
  const ANTON='Anton, Impact, "Arial Narrow", sans-serif';
  const hero={font:ANTON,lines:()=>['CHRISTIAN','CORRALES'],region:(W,H)=>W<700?{x:W*.05,y:H*.15,w:W*.9,h:H*.4}:{x:W*.07,y:H*.14,w:W*.86,h:H*.52}};
  // in December the name moves below the tree, into its own window
  if(XMAS||NEWYEAR){hero.region=(W,H)=>W<700?{x:W*.1,y:H*.56,w:W*.8,h:H*.125}:{x:W*.29,y:H*.615,w:W*.42,h:H*.17};hero.fs=W=>W<560?4.4:W<1000?5:6}
  if($('#hero')){if(XMAS){hero.onName=()=>{const s=$('.hero-top span');if(s)scrambleTo(s,tr('// feliz natal · ','// merry christmas · ')+new Date().getFullYear(),900)};new XField($('#hero'),hero)}
  else if(NEWYEAR){hero.onName=()=>{const s=$('.hero-top span');if(s)scrambleTo(s,Date.now()<NYAT?tr('// contagem para ','// counting down to ')+NYEAR:tr('// feliz ','// happy ')+NYEAR,900)};new NYField($('#hero'),hero)}
  else new Field($('#hero'),hero)}
  // contact: only the moving ASCII background, no big text (left out at new year, when clicks there fire fireworks)
  if($('#contato')&&!NEWYEAR)new Field($('#contato'),{onShow:true,calm:.06});
  typeRole(RM?900:XMAS?XT.name+600:NEWYEAR?NT.name+600:900);
});

/* new year: the whole page keeps the deep night of the footer,
   and a click on an empty part of the page bursts a firework there */
if(NEWYEAR){
  const night=()=>{if(root.dataset.theme==='light'){root.style.removeProperty('--bg');return}root.style.setProperty('--bg','#040407');meta.content='#040407'};
  new MutationObserver(night).observe(root,{attributes:true,attributeFilter:['data-theme']});night();
  $('#contato')?.classList.add('plain');
  const sky=new FireSky($('#hero'));
  if(!RM)document.addEventListener('click',e=>{
    const el=e.target;
    if(e.button>0||getSelection().toString())return;
    if(el.closest('a,button,input,textarea,select,summary,label,[role=tab],.term,.cmds,.qa,.chap,.stat,figure,img,pre,code,table,.posts,.vids,.tree,.log'))return;
    if([...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return;          // a click on text is not a click on the background
    sky.burst(e.clientX,e.clientY);
  });
}

/* language switch: remember the choice so the root page stops redirecting */
$$('.lang a').forEach(a=>a.addEventListener('click',()=>{try{localStorage.setItem('lang',a.dataset.lang)}catch(_){}const h=a.getAttribute('href');a.href=(location.protocol==='file:'&&h.endsWith('/')?h+'index.html':h)+location.hash}));
})();

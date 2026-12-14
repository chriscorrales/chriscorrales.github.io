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
const DEF={bg:'#110c07',fg:'#c98a4b',hi:'#ffd9a0'};
let palKey='';
const meta=$('meta[name=theme-color]');
function setPal(p){const k=p.bg+p.fg;if(k===palKey)return;palKey=k;root.style.setProperty('--bg',p.bg);root.style.setProperty('--fg',p.fg);root.style.setProperty('--hi',p.hi);meta.content=p.bg}
let cc={t:-1e9,fg:DEF.fg,hi:DEF.hi};
function colors(now){if(now-cc.t>50){const cs=getComputedStyle(root);cc={t:now,fg:cs.getPropertyValue('--fg').trim()||DEF.fg,hi:cs.getPropertyValue('--hi').trim()||DEF.hi}}return cc}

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
    const fs=W<560?4.7:W<1000?7.6:10.6;
    ctx.font=`500 ${fs}px "JetBrains Mono",ui-monospace,monospace`;ctx.textBaseline='top';
    this.cw=ctx.measureText('MMMMMMMMMM').width/10;this.ch=Math.round(fs*1.22*10)/10;
    const cols=this.cols=Math.ceil(W/this.cw)+1,rows=this.rows=Math.ceil(H/this.ch)+1;this.W=W;this.H=H;
    // text mask
    const m=document.createElement('canvas');m.width=W;m.height=H;const mc=m.getContext('2d',{willReadFrequently:true});
    const lines=this.opt.lines(W,H),reg=this.opt.region(W,H),fam=this.opt.font;
    const LS=W<560?.09:.055;
    mc.font=`100px ${fam}`;mc.letterSpacing=LS*100+'px';let mw=0;for(const l of lines)mw=Math.max(mw,mc.measureText(l).width);
    const cap=(mc.measureText('H').actualBoundingBoxAscent||72)/100,gap=.17;
    const size=Math.min(reg.w/mw*100,reg.h/(lines.length*cap+(lines.length-1)*gap));
    mc.font=`${size}px ${fam}`;mc.letterSpacing=LS*size+'px';mc.fillStyle='#fff';mc.textAlign='center';mc.textBaseline='alphabetic';
    let y=reg.y+(reg.h-(lines.length*cap*size+(lines.length-1)*gap*size))/2;
    for(const l of lines){y+=cap*size;mc.fillText(l,reg.x+reg.w/2,y);y+=gap*size}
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
    this.buf=[...Array(5)].map(()=>new Array(cols));
    this.out=[...Array(5)].map(()=>new Array(rows));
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
      for(let b=0;b<5;b++)buf[b].fill(' ');
      const py=y*ch;
      for(let x=0;x<cols;x++){
        const i=y*cols+x,dx=(x-mx)*cw,dy=(y-my)*ch,d=Math.sqrt(dx*dx+dy*dy)/ch;
        let ex=0;
        if(d<15)ex+=(1-d/15)*(.5+.5*Math.sin(d*1.05-t*6.5));
        for(const r of rings){const age=(now-r.t)/1000,rx=(x-r.x)*cw,ry=(y-r.y)*ch,dd=Math.sqrt(rx*rx+ry*ry)/ch-age*32;if(dd>-3&&dd<3)ex+=Math.exp(-dd*dd/2)*(1-age/2)*1.5}
        const c=cov[i];
        if(c>.27&&ms>=rev[i]-520){
          if(ms<rev[i]){buf[2][x]=rg();continue}
          if(ex>.42){buf[4][x]=rg();continue}
          const core=c>.58,set=core?DENSE:MID,k=Math.floor(t*.6+seed[i]*40);
          buf[core?4:3][x]=set[(hash(x,y,k)*set.length)|0];continue;
        }
        if(near[i]&&ex<.3&&ms>900)continue;
        const px=x*cw;
        let v=.5+.27*Math.sin(px*.011+t*.55+Math.sin(py*.008-t*.22)*2.3)+.23*Math.sin(py*.015-t*.42+Math.sin(px*.0065+t*.28)*2.8);
        v+=ex*.8;
        const th=.57+(this.opt.calm||0);
        if(v<th)continue;
        const lv=(v-th)/.5,R='.,:;-=+*';
        buf[ex>.75?4:lv<.22?0:lv<.45?1:lv<.75?2:3][x]=R[Math.min(7,(lv*8)|0)];
      }
      for(let b=0;b<5;b++)out[b][y]=buf[b].join('');
    }
    ctx.clearRect(0,0,this.W,this.H);
    const A=[.12,.24,.46,.88,1];
    for(let b=0;b<5;b++){ctx.globalAlpha=A[b];ctx.fillStyle=b===4?col.hi:col.fg;const o=out[b];for(let y=0;y<rows;y++){const s=o[y];if(s.trim())ctx.fillText(s,0,y*ch)}}
    ctx.globalAlpha=1;
  }
}

/* ---------- christmas intro: only in December (?xmas forces it, ?xmas=0 turns it off) ---------- */
const XMAS=(()=>{const q=new URLSearchParams(location.search).get('xmas');return q!==null?q!=='0':new Date().getMonth()===11})();
const XC=[['#d6e6ff',.45],['#ffffff',.92],['#1c5f33',1],['#2a914c',1],['#4fcf74',1],['#c4ffd0',1],['#b8862b',1],['#ffd34d',1],['#ffffff',1],['#ff3d52',1],['#5cb6ff',1],['#9a6333',1],['#b3263a',.9],['#efe8da',.62],['#5b3a1d',1]];
// 0 snow far · 1 snow near · 2-4 greens · 5 mint · 6 gold dim · 7 gold · 8 white · 9 red · 10 blue · 11 trunk · 12 red dim · 13 white dim · 14 trunk shade
const XT={build:350,garland:2500,orn:3300,star:4200,out:7000,name:7700};
class XField extends Field{
  constructor(host,opt){
    super(host,opt);this.flakes=[];
    // a tap during the tree skips straight to the name
    host.addEventListener('click',()=>{if(this.t0!==undefined&&performance.now()-this.t0<XT.out-150)this.t0=performance.now()-(XT.out-150)});
  }
  tree(){
    const {cols,rows,cw,ch,W,H,cov}=this,n=cols*rows;this.tW=W;this.tH=H;
    const top=H*.12,base=H*.69,h=base-top,cx=this.cx=W/2,hw=Math.min(W*.44,h*.43);
    const ro=Math.max(h*.06,ch*4.2),sy0=top+ro,fTop=this.fTop=top+ro*1.6,fBot=base-h*.075,hf=this.hf=fBot-fTop,trW=Math.max(hw*.12,cw*3);
    this.ro=ro;this.thick=Math.max(ch*1.05,6.5);this.orr=Math.max(ch*.95,5.5);
    const K=this.tk=new Uint8Array(n),V=this.tv=new Float32Array(n),S=this.tsn=new Float32Array(n),B=this.tb=new Float32Array(n),R=this.tr=new Float32Array(n),A=this.ta=new Float32Array(n),C=this.cap=new Uint8Array(n),LID=this.lid=new Int16Array(n).fill(-1);
    const tiers=[[0,.4,0,.5],[.27,.7,.24,.77],[.55,1,.4,1]];
    const rad=this.rad=v=>{let w=0,k=-1;for(let j=0;j<3;j++){const [a0,b0,c0,e0]=tiers[j];if(v>=a0&&v<=b0){const r=(c0+(e0-c0)*(v-a0)/(b0-a0))*hw;if(r>w){w=r;k=j}}}return [w,k]};
    // light from the upper left, in front of the tree
    const LN=Math.hypot(.75,.45,.6),Lx=-.75/LN,Ly=.45/LN,Lz=.6/LN;
    const lit=(s,up)=>{const c=Math.sqrt(Math.max(0,1-s*s)),nl=Math.hypot(s,up,c);return Math.max(0,(s*Lx+up*Ly+c*Lz)/nl)};
    const P5=Math.PI/5;
    for(let y=0;y<rows;y++){const py=(y+.5)*ch;
      for(let x=0;x<cols;x++){const px=(x+.5)*cw,dx=px-cx,i=y*cols+x;
        // star (spins per frame; here only its widest outline)
        const sy=py-sy0,d=Math.hypot(dx,sy);let a=Math.atan2(dx,-sy)+P5;a=((a%(2*P5))+2*P5)%(2*P5)-P5;
        const sd=d/(ro-(ro*.58)*Math.abs(a)/P5);
        if(sd<1){K[i]=4;S[i]=dx;V[i]=sy;continue}
        if(sd<2.2&&py<fTop&&hash(x,y,17)<.32){K[i]=5;V[i]=sd;continue}
        const v=(py-fTop)/hf;
        if(v>=0&&v<=1){const [w,tk]=rad(v);
          if(w>0&&Math.abs(dx)<w){const s=dx/w;K[i]=1;V[i]=v;S[i]=s;R[i]=w;
            let b=lit(s,.45);if(tk>0&&v-tiers[tk][0]<.05)b*=.45;   // shadow under the tier above
            B[i]=.03+.97*Math.pow(b,1.25);A[i]=XT.build+(1-v)*1900+hash(x,y,31)*450;continue}
        }
        if(py>fBot-ch*.5&&py<base&&Math.abs(dx)<trW){const s=dx/trW;K[i]=6;S[i]=s;B[i]=lit(s,0);V[i]=1;A[i]=XT.build-100+hash(x,y,31)*250}
      }}
    // ornaments live on the cone surface: angle + height
    const os=Math.max(30,hw*.25),cnt=Math.round(1.6*hw*hf/(os*os));
    this.orns=[...Array(cnt)].map((_,k)=>[k*2.39996,.1+.85*Math.sqrt((k+.5)/cnt),(hash(k,3,7)*3)|0,hash(k,5,13)]);
    // snow caps: the top cells of every letter stroke
    const m=Math.max(1,Math.round((W<700?11:24)/ch));
    for(let y=0;y<rows;y++)for(let x=0;x<cols;x++){const i=y*cols+x;if(cov[i]<=.27)continue;for(let k=1;k<=m;k++)if(y-k<0||cov[i-k*cols]<=.27){C[i]=1;break}}
    // split the name into letters: bands of rows, then runs of columns
    let id=0;
    for(let y=0;y<rows;){
      const has=r=>{for(let x=0;x<cols;x++)if(cov[r*cols+x]>.27)return true;return false};
      if(!has(y)){y++;continue}
      let y1=y;while(y1<rows&&has(y1))y1++;
      let inRun=false;
      for(let x=0;x<cols;x++){let col=false;for(let r=y;r<y1;r++)if(cov[r*cols+x]>.27){col=true;break}
        if(col&&!inRun){inRun=true}else if(!col&&inRun){inRun=false;id++}
        if(col)for(let r=y;r<y1;r++)if(cov[r*cols+x]>.27)LID[r*cols+x]=id}
      if(inRun)id++;y=y1;
    }
    this.xb=[...Array(XC.length)].map(()=>new Array(cols));this.xo=[...Array(XC.length)].map(()=>new Array(rows));
    this.sg=new Uint8Array(n);this.sc=new Uint8Array(n);this.om=new Int16Array(n);this.oc=new Float32Array(n);
  }
  snow(now,still){
    const {W,H,cols,rows,cw,ch,sg,sc}=this,F=this.flakes,want=Math.round(W*H/(W<700?4200:7000));
    while(F.length<want)F.push({x:Math.random()*W,y:Math.random()*H,z:Math.random(),p:Math.random()*6.28});
    F.length=want;
    const dt=still?0:Math.min(.05,(now-(this.prev||now))/1000),sp=H/800,ts=now/1000;this.prev=now;sg.fill(0);
    for(const f of F){
      f.y+=(10+f.z*36)*sp*dt;f.x+=Math.sin(ts*(.6+f.z*.5)+f.p)*(6+f.z*14)*dt;
      if(f.y>H){f.y=-4;f.x=Math.random()*W}if(f.x<0)f.x+=W;if(f.x>=W)f.x-=W;
      const x=(f.x/cw)|0,y=(f.y/ch)|0;if(y<0||y>=rows||x>=cols)continue;
      const i=y*cols+x;sg[i]=f.z>.55?2:1;sc[i]=f.z>.8?42:f.z>.55?43:46;
    }
  }
  draw(now,still){
    if(this.tW!==this.W||this.tH!==this.H)this.tree();
    const {ctx,cols,rows,cw,ch,cov,seed,rev,near,xb,xo,sg,sc,orns,om,oc,cx,fTop,hf,ro,thick,orr}=this,K=this.tk,V=this.tv,S=this.tsn,B=this.tb,R=this.tr,A=this.ta,C=this.cap,LID=this.lid;
    const ms=still?1e6:now-this.t0,t=ms/1000,nm=ms-XT.name,treeOn=!still&&ms<XT.out+1300;
    if(!this.greeted&&nm>1200){this.greeted=1;this.opt.onName&&this.opt.onName()}
    if(!still&&nm>1900&&now-this.last>2600&&now-this.auto>2700){this.auto=now;this.ring(Math.random()*cols,rows*(.15+Math.random()*.6))}
    this.rings=this.rings.filter(r=>now-r.t<2000);
    this.snow(now,still);
    const rings=this.rings,mx=this.mx,my=this.my,NL=XC.length,used=new Uint8Array(NL),TAU=Math.PI*2,P5=Math.PI/5;
    const phi=t*.85,cs=Math.cos(phi),sq=Math.max(.16,Math.abs(cs)),NG=4.5,PH=tr('FELIZNATAL','MERRYCHRISTMAS');
    const OC=[9,7,10],OD=[12,6,10],NC=[4,9,7],ND=[3,12,6];
    // project the ornaments that face the viewer this frame
    if(treeOn){om.fill(-1);
      for(let k=0;k<orns.length;k++){const q=orns[k],a=q[0]+phi,ca=Math.cos(a);if(ca<.12)continue;
        const [w]=this.rad(q[1]);if(w<orr*1.5)continue;
        const ox=cx+w*Math.sin(a)*.9,oy=fTop+q[1]*hf,r=orr*(.65+.35*ca);
        for(let y=Math.max(0,((oy-r)/ch)|0);y<=Math.min(rows-1,((oy+r)/ch)|0);y++)for(let x=Math.max(0,((ox-r*1.3)/cw)|0);x<=Math.min(cols-1,((ox+r*1.3)/cw)|0);x++){
          const ex=((x+.5)*cw-ox)/1.15,ey=(y+.5)*ch-oy,i=y*cols+x;if(K[i]===1&&ex*ex+ey*ey<r*r){om[i]=k;oc[i]=ca}}
      }}
    for(let y=0;y<rows;y++){
      const row=new Uint8Array(NL);for(let b=0;b<NL;b++)xb[b].fill(' ');
      for(let x=0;x<cols;x++){
        const i=y*cols+x,dx=(x-mx)*cw,dy=(y-my)*ch,d=Math.sqrt(dx*dx+dy*dy)/ch;
        let ex=0;
        if(d<15)ex+=(1-d/15)*(.5+.5*Math.sin(d*1.05-t*6.5));
        for(const r of rings){const age=(now-r.t)/1000,rx=(x-r.x)*cw,ry=(y-r.y)*ch,dd=Math.sqrt(rx*rx+ry*ry)/ch-age*32;if(dd>-3&&dd<3)ex+=Math.exp(-dd*dd/2)*(1-age/2)*1.5}
        let L=-1,c=' ';const cv=cov[i];
        // the name: every letter cycles green -> red -> yellow, in a wave from left to right
        if(cv>.27&&nm>=rev[i]-520){
          if(nm<rev[i]){L=7;c=rg()}
          else if(ex>.42){L=8;c=rg()}
          else{const core=cv>.58,set=core?DENSE:MID;c=set[(hash(x,y,Math.floor(t*.6+seed[i]*40))*set.length)|0];
            const j=Math.max(0,LID[i]),ph=nm-j*120,st=Math.floor(ph/1100),k=((j+st)%3+3)%3;
            if(C[i]){const hb=hash(x,y,51);if(hb<.1){L=Math.sin(t*2.3+hb*90)>-.3?[9,7,10,4][(hb*40)|0]:6;c='o'}else{L=core?8:13;if(hb>.55)c='#'}}
            else if(ph-st*1100<130){L=core?NC[k]:ND[k];c=rg()}
            else L=core?NC[k]:ND[k]}
        }
        // the tree
        else if(treeOn&&K[i]){
          const k=K[i],h1=hash(x,y,41),die=k===4||k===5?XT.out+650+h1*450:XT.out+h1*750+(k===1?V[i]:1)*250;
          if(ms<die){
            if(ms>=die-170){L=7;c=rg()}
            else if(k===4){ // spinning star: squash it sideways by cos(phi), dim when its back faces us
              const sx=S[i]/sq,sy=V[i],dd=Math.hypot(sx,sy);let a=Math.atan2(sx,-sy)+P5;a=((a%(2*P5))+2*P5)%(2*P5)-P5;
              const sd=dd/(ro-(ro*.58)*Math.abs(a)/P5);
              if(sd<1&&ms>=XT.star+sd*350){L=ms<XT.star+sd*350+120?8:cs>0?(sd<.35?8:7):6;c=sd<.45?'#':'*'}}
            else if(k===5){if(ms>XT.star+350&&hash(x,y,Math.floor(t*4))<.35){L=6;c=V[i]<1.5?'+':'.'}}
            else if(ms>=A[i]-260){
              if(ms<A[i]){L=5;c=rg()}
              else if(k===6){const u=Math.floor((Math.asin(S[i])+phi)*6/Math.PI);L=B[i]>.45?11:14;c=u%2?'|':'#'}
              else{
                const s=S[i],v=V[i],th=Math.asin(s)+phi,g=NG*v-th/TAU,dg=Math.abs(g-Math.round(g))*hf/NG,gL=XT.garland+v*1700,o=om[i];
                if(dg<thick/2&&ms>=gL){const q=((v*7-t*.55)%1+1)%1;L=ms<gL+180||q<.05?8:B[i]>.42?7:6;c='~*=~'[(h1*4)|0]}
                else if(o>=0&&ms>=XT.orn+orns[o][3]*900){const q=orns[o],oa=XT.orn+q[3]*900,on=Math.sin(t*2.6+q[3]*30)>-.35;
                  L=ms<oa+140?8:on&&oc[i]>.45?OC[q[2]]:OD[q[2]];c=ms<oa+140?'O':oc[i]>.6?'@':'o'}
                else if(Math.abs(s)>.95){L=B[i]>.35?4:3;c=s<0?'/':'\\'}
                else{
                  const nc=Math.max(6,Math.round(TAU*R[i]/cw)),u=Math.floor(th/TAU*nc),b2=B[i]*(.75+.5*hash(u,y,3));
                  if(hash(u,y,Math.floor(t*3))<.005){L=8;c='*'}
                  else if(b2<.17){L=2;c=b2<.1?'.':':'}
                  else{L=b2<.38?2:b2<.6?3:b2<.83?4:5;c=PH[((u+y*3)%PH.length+PH.length)%PH.length]}
                }
              }
            }
          }
        }
        if(L<0){
          if(sg[i]&&!(near[i]&&nm>900)){L=sg[i]===2?1:0;c=String.fromCharCode(sc[i])}
          else if(ex>.55&&nm>0){L=0;c=ex>.95?'*':ex>.75?'+':'.'}
        }
        if(L>=0){xb[L][x]=c;row[L]=1}
      }
      for(let b=0;b<NL;b++){xo[b][y]=row[b]?xb[b].join(''):'';if(row[b])used[b]=1}
    }
    ctx.clearRect(0,0,this.W,this.H);const glow=treeOn;
    for(let b=0;b<NL;b++){if(!used[b])continue;ctx.globalAlpha=XC[b][1];ctx.fillStyle=XC[b][0];ctx.shadowBlur=glow&&(b===7||b===9||b===10)?7:0;ctx.shadowColor=XC[b][0];const o=xo[b];for(let y=0;y<rows;y++)if(o[y])ctx.fillText(o[y],0,y*ch)}
    ctx.globalAlpha=1;ctx.shadowBlur=0;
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
  setPal(inS?ACTS[i].pal:DEF);
  hint.classList.toggle('off',p>.04);
  if(i!==cur)go(i,cur===-1);
}
let sq=0;addEventListener('scroll',()=>{if(!sq){sq=1;requestAnimationFrame(()=>{sq=0;onScroll()})}},{passive:true});
addEventListener('resize',onScroll);
new IntersectionObserver(([en])=>{storyOn=en.isIntersecting;if(storyOn&&RM)renderArt(performance.now())}).observe(story);
onScroll();renderArt(performance.now());requestAnimationFrame(tick);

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
$('#mail').addEventListener('click',e=>{const t=e.target;if(t.id==='mailgo'){e.preventDefault();navigator.clipboard?.writeText('chriscorrales29@gmail.com').then(()=>{t.textContent=tr('copiado ✓','copied ✓');setTimeout(()=>t.textContent=tr('copiar','copy'),1800)})}});

/* hero typing + fields */
const roleTxt='ai engineer',roleEl=$('#role');
function typeRole(wait){if(RM){roleEl.textContent=roleTxt;return}let i=0;const f=()=>{roleEl.textContent=roleTxt.slice(0,++i);if(i<roleTxt.length)setTimeout(f,38+Math.random()*50)};setTimeout(f,wait)}
const fonts=Promise.race([Promise.all([document.fonts.load('100px Anton'),document.fonts.load('500 12px "JetBrains Mono"')]).catch(()=>{}),new Promise(r=>setTimeout(r,2500))]);
fonts.then(()=>{
  const ANTON='Anton, Impact, "Arial Narrow", sans-serif';
  const hero={font:ANTON,lines:()=>['CHRISTIAN','CORRALES'],region:(W,H)=>W<700?{x:W*.05,y:H*.15,w:W*.9,h:H*.4}:{x:W*.07,y:H*.14,w:W*.86,h:H*.52}};
  if(XMAS){hero.onName=()=>{const s=$('.hero-top span');if(s)scrambleTo(s,tr('// feliz natal · ','// merry christmas · ')+new Date().getFullYear(),900)};new XField($('#hero'),hero)}
  else new Field($('#hero'),hero);
  new Field($('#contato'),{font:ANTON,onShow:true,calm:.06,lines:(W)=>PT?(W<700?['FALA','COMIGO']:['VAMOS','CONVERSAR?']):["LET'S",'TALK'],region:(W,H)=>W<700?{x:W*.05,y:H*.1,w:W*.9,h:H*.3}:{x:W*.1,y:H*.07,w:W*.8,h:H*.36}});
  typeRole(XMAS&&!RM?XT.name+600:900);
});

/* language switch: remember the choice so the root page stops redirecting */
$$('.lang a').forEach(a=>a.addEventListener('click',()=>{try{localStorage.setItem('lang',a.dataset.lang)}catch(_){}const h=a.getAttribute('href');a.href=(location.protocol==='file:'&&h.endsWith('/')?h+'index.html':h)+location.hash}));
})();

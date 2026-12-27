// Água-viva em ASCII: guardada para janeiro (pedido em 26/12/2026).
// Deve ficar só na seção de contato (no lugar do "VAMOS CONVERSAR?"), não no site todo.
// O formato ainda não agradou: rever antes de usar. Precisa de hash, clamp, colors e RM do site.js.
// CSS usado: .jelly-sea{position:absolute;inset:0;display:block;pointer-events:none;z-index:1}

/* ---------- jellyfish: generative ASCII jellies drifting through the site ---------- */
// Each jelly is drawn into a character grid: a pulsing bell (brighter at the membrane edge, with canals
// and gonads inside), thin tentacles and frilly oral arms that wave and trail behind the swim.
const JRAMP=' .,:;-~=+*o%#@';
class JellySea{
  constructor(host,o){
    this.o=o;this.host=host;this.on=true;this.mx=-1e4;this.my=-1e4;this.sy=scrollY;
    this.cv=document.createElement('canvas');this.cv.className='jelly-sea'+(o.fixed?' fixed':'');this.cv.setAttribute('aria-hidden','true');
    if(o.fixed)document.body.prepend(this.cv);else host.prepend(this.cv);
    this.ctx=this.cv.getContext('2d');
    this.resize();
    this.list=[];for(let i=0;i<o.count();i++)this.list.push(this.spawn());
    addEventListener('resize',()=>this.resize());
    addEventListener('pointermove',e=>{const r=o.fixed?{left:0,top:0}:this.cv.getBoundingClientRect();this.mx=e.clientX-r.left;this.my=e.clientY-r.top},{passive:true});
    // the fixed sea scrolls a little with the page, deeper jellies less, so they feel like they're in the water around the content
    if(o.fixed)addEventListener('scroll',()=>{const d=scrollY-this.sy;this.sy=scrollY;for(const j of this.list)j.y-=d*(.2+.3*j.z)},{passive:true});
    else new IntersectionObserver(([en])=>{this.on=en.isIntersecting}).observe(host);
    if(RM){this.frame(0,0);return}
    let last=performance.now(),lastF=0;
    const step=now=>{requestAnimationFrame(step);if(!this.on||now-lastF<40)return;const dt=Math.min(.08,(now-last)/1000);last=lastF=now;this.frame(now/1000,dt)};
    requestAnimationFrame(step);
  }
  resize(){
    const o=this.o,W=o.fixed?innerWidth:this.host.clientWidth,H=o.fixed?innerHeight:this.host.clientHeight,d=Math.min(2,devicePixelRatio||1);
    if(W===this.W&&H===this.H)return;
    this.W=W;this.H=H;this.cv.width=W*d;this.cv.height=H*d;this.cv.style.width=W+'px';this.cv.style.height=H+'px';
    const c=this.ctx;c.setTransform(d,0,0,d,0,0);this.fs=o.fs(W);c.font=`${this.fs}px "JetBrains Mono", ui-monospace, monospace`;c.textBaseline='top';
    this.cw=c.measureText('M').width||this.fs*.6;this.ch=this.fs*1.2;
    this.cols=Math.ceil(W/this.cw);this.rows=Math.ceil(H/this.ch);
    this.val=new Float32Array(this.cols*this.rows);this.kind=new Uint8Array(this.cols*this.rows);
  }
  spawn(){
    const o=this.o,z=o.zMin+Math.random()*(o.zMax-o.zMin),R=o.R(this.W)*z*(.85+Math.random()*.3);
    return {z,R,x:Math.random()*this.W,y:Math.random()*this.H,vx:0,vy:0,c:0,
      ang:(Math.random()-.5)*.5,ph:Math.random(),rate:.36+Math.random()*.18,seed:Math.random()*100,nt:6+(Math.random()*3|0),na:3};
  }
  move(j,t,dt){
    const p=(t*j.rate+j.ph)%1;j.c=p<.3?Math.sin(p/.3*Math.PI):0; // the bell contracts in a short beat, then relaxes
    j.ang+=(Math.sin(t*.11+j.seed)*.45-j.ang)*dt*.4;
    const thrust=j.c*j.R*2.3,sink=j.R*.12;
    let ax=Math.sin(j.ang)*thrust,ay=-Math.cos(j.ang)*thrust+sink;
    const dx=j.x-this.mx,dy=j.y+j.R*.6-this.my,d=Math.hypot(dx,dy),near=j.R*3;
    if(d<near){const f=(1-d/near)*j.R*3/(d||1);ax+=dx*f;ay+=dy*f} // drift away from the pointer
    const k=Math.min(1,dt*2.5);j.vx+=(ax-j.vx)*k;j.vy+=(ay-j.vy)*k;j.x+=j.vx*dt;j.y+=j.vy*dt;
    // leaving at the top (or pushed out by a long scroll) brings it back in from the other edge, at a new spot
    const lo=-j.R*4.6,span=this.H+j.R*1.3-lo;
    if(j.y<lo||j.y>lo+span){j.y=lo+(((j.y-lo)%span)+span)%span;j.x=Math.random()*this.W}
    if(j.x<-j.R*2)j.x=this.W+j.R*2;else if(j.x>this.W+j.R*2)j.x=-j.R*2;
  }
  paint(j,t){
    const {cw,ch,cols,rows,val,kind}=this,R=j.R,c=j.c,depth=.55+.45*Math.min(1,j.z);
    const bw=R*(1.1-.2*c),bh=R*(.78+.26*c),ca=Math.cos(j.ang),sa=Math.sin(j.ang);
    const put=(lx,ly,v,kd)=>{const x=((j.x+lx*ca-ly*sa)/cw)|0,y=((j.y+lx*sa+ly*ca)/ch)|0;if(x<0||y<0||x>=cols||y>=rows)return;const i=y*cols+x;v*=depth;if(v>val[i]){val[i]=v;kind[i]=kd}};
    // bell: walk the cells around it and map each one back into the jelly's own (rotated) frame
    const x0=Math.max(0,((j.x-R*1.3)/cw)|0),x1=Math.min(cols-1,((j.x+R*1.3)/cw)|0),y0=Math.max(0,((j.y-R*1.3)/ch)|0),y1=Math.min(rows-1,((j.y+R*1.5)/ch)|0);
    for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
      const dx=(x+.5)*cw-j.x,dy=(y+.5)*ch-j.y,lx=dx*ca+dy*sa,ly=-dx*sa+dy*ca;
      const ex=lx/bw,ey=(ly-bh)/bh,rr=ex*ex+ey*ey,hem=bh+R*.07*Math.sin(ex*9+t*2.2+j.seed);
      if(rr>1||ly>hem)continue;
      const e=Math.sqrt(rr),a=Math.atan2(ey,ex);
      let v=.3+.66*e**3;                                                    // see-through middle, bright membrane
      v+=.14*Math.max(0,Math.cos(a*8+j.seed))*(1-e)*(e>.25);               // radial canals
      for(const s of[-1,1]){const gx=(lx-s*bw*.3)/(bw*.17),gy=(ly-bh*.62)/(bh*.2);v+=.42*Math.exp(-(gx*gx+gy*gy))} // gonads
      v+=.06*Math.sin(t*3+x*.7+y*1.3);                                     // shimmer
      const rim=ly>hem-ch*1.1;
      const i=y*cols+x,vv=Math.min(1,rim?Math.max(v,.82):v)*depth;if(vv>val[i]){val[i]=vv;kind[i]=rim?3:1}
    }
    // tentacles trail against the swim and wave slowly
    const vl=j.vx*ca+j.vy*sa,step=ch*.45;
    for(let i=0;i<j.nt;i++){
      const ax=bw*(-.86+1.72*i/(j.nt-1)),L=R*(2.8+1.8*hash(i,7,j.seed*10|0))*(1-.15*c);
      for(let s=0;s<L;s+=step){const f=s/L;put(ax*(1+.08*f)+R*.3*f*Math.sin(t*1.7-s/R*2.4+i*1.3+j.seed)-vl*f*.35,bh+s*.97,.12+.4*(1-f)**.6,2)}
    }
    // oral arms: shorter, wider, frilly
    for(let k=0;k<j.na;k++){
      const ax=bw*(-.22+.44*k/(j.na-1)),L=R*(.9+.5*hash(k,3,j.seed*10|0));
      for(let s=0;s<L;s+=step*.9){const f=s/L,w=R*.05*(1-.5*f),cx=ax*(1-.5*f)+R*.3*f*Math.sin(t*1.2-s/R*3.2+k*2+j.seed)-vl*f*.25;
        for(let o=-w;o<=w;o+=cw*.9)put(cx+o,bh*.92+s,(.42+.2*Math.sin(s*.8+o*.6+t*3))*(1-.6*f),2)}
    }
  }
  frame(t,dt){
    this.val.fill(0);
    for(const j of this.list){if(dt)this.move(j,t,dt);this.paint(j,t)}
    const {ctx,val,kind,cols,cw,ch}=this,col=colors(performance.now()),n=JRAMP.length-1;
    ctx.clearRect(0,0,this.W,this.H);
    // the fixed sea stays faint over the hero (the name) and gets clearer below it
    ctx.globalAlpha=this.o.alpha*(this.o.fixed?clamp(scrollY/innerHeight,.3,1):1);
    // the contact sea fades out at its top edge, so a jelly leaving the section dissolves instead of being cut
    const fade=this.o.fixed?0:120/ch;
    for(const [kd,fill] of [[2,col.fg],[1,col.acc],[3,col.hi]]){
      ctx.fillStyle=fill;
      for(let i=0;i<val.length;i++){
        if(kind[i]!==kd||val[i]<.07)continue;
        const y=(i/cols)|0,v=fade&&y<fade?val[i]*y/fade:val[i],g=JRAMP[Math.min(n,Math.round(v*n))];
        if(g!==' ')ctx.fillText(g,(i%cols)*cw,y*ch);
      }
    }
  }
}
// a few small ones across the whole page, bigger ones where the big "let's talk" text used to be
new JellySea(document.body,{fixed:true,count:()=>innerWidth<700?3:5,fs:()=>10,R:W=>W<700?32:48,zMin:.7,zMax:1.25,alpha:.5});
if($('#contato'))new JellySea($('#contato'),{count:()=>innerWidth<700?2:4,fs:()=>13,R:W=>W<700?56:88,zMin:.8,zMax:1.3,alpha:.95});

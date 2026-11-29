/* c3e4-reel_v03.js: the drift reel, five pointillist scenes crossfading at random, ported from the portfolio page (plain canvas, no library).
   Same scenes, hold (17 s), crossfade (5 s), random order and caption; the caption steps to the next scene on tap.
   Recoloured to the C3-E4 palette: white and greys, the odd lime spark, the warm firefly points kept. Scenes carry no data meaning.
   Light on the phone: pixel ratio capped at 2, fewer points under 600 px, paused when the tab is hidden or the band is off screen,
   one still frame when the phone asks for reduced motion. Short bands draw the scene at a taller virtual height, scaled down. */
(function(){
  if(window.self!==window.top){document.documentElement.classList.add('in-frame');return}
  var band=document.querySelector('.c3-reel');if(!band)return;
  var canvas=band.querySelector('canvas'),ctx=canvas.getContext('2d');
  var capEl=band.querySelector('.c3-cap'),driftEl=band.querySelector('.c3-drift');
  var reduced=window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DPR=Math.min(window.devicePixelRatio||1,2);
  var W=0,H=0,S=1,RK=1,DENS=1,CW=0,CH=0;
  var VMIN=260;                                      /* virtual scene height for short bands */

  /* palette: rest points near white, the breath sweeps greys to white, a few points lime, fireflies warm */
  var REST=[226,226,221],TEAL=[196,196,190],GLOW=[255,255,255],WATER=[150,150,146],
      GOLD=[214,176,104],LIME=[196,245,60];
  var SPECTRUM=[[120,120,116],[180,180,175],[255,255,255],[210,210,204],[150,150,146]];
  function lerp(a,b,t){return a+(b-a)*t}
  function mixc(a,b,t){return[lerp(a[0],b[0],t),lerp(a[1],b[1],t),lerp(a[2],b[2],t)]}
  function dot(x,y,r,c,a){
    if(a<=0)return;
    ctx.fillStyle='rgba('+(c[0]|0)+','+(c[1]|0)+','+(c[2]|0)+','+a.toFixed(3)+')';
    ctx.beginPath();ctx.arc(x,y,r*RK,0,6.2832);ctx.fill();
  }
  function spectrumAt(u){u=Math.max(0,Math.min(.9999,u));var i=Math.floor(u*4),f=u*4-i;return mixc(SPECTRUM[i],SPECTRUM[i+1],f)}
  function breath(t){var P=48,u=(t%P)/P;if(u<.62)return 0;var v=(u-.62)/.38;return Math.pow(Math.sin(v*Math.PI),2)}
  function tinted(rest,hs,xn,b){
    if(hs>0.985)return LIME;                         /* the odd lime spark */
    if(b<=.001)return rest;
    var sweep=Math.max(0,Math.min(1,xn*1.4-(1-b)*.9+hs*.15));
    var local=b*Math.pow(Math.sin(sweep*Math.PI),2);
    return local>.01?mixc(rest,spectrumAt(hs),local):rest;
  }
  function n(k){return Math.max(1,Math.round(k*DENS))}

  var scenes=[
  { label:'future tides · the tidal plane',
    seed:function(){
      this.pts=[];var rows=30,N=n(1500);
      for(var r=0;r<rows;r++){
        var depth=r/(rows-1),y0=H*0.94-depth*depth*H*0.52;
        var cols=Math.max(2,Math.floor(N/rows*(1.35-depth*0.7)));
        for(var c=0;c<cols;c++)this.pts.push({
          x:(c/(cols-1))*W+(Math.random()-0.5)*(W/cols),
          y0:y0+(Math.random()-0.5)*6,depth:depth,
          ph:Math.random()*6.2832,sp:0.35+Math.random()*0.5,
          amp:(1-depth)*10+2,r:(1-depth)*1.5+0.5,hs:Math.random()});
      }},
    draw:function(t,fade,rest,b){
      for(var i=0;i<this.pts.length;i++){
        var p=this.pts[i];
        var y=p.y0+Math.sin(t*p.sp+p.ph)*p.amp+Math.sin(t*0.18+p.x*0.004)*p.amp*0.6;
        var col=tinted(rest,p.hs,p.x/W,b);
        if(p.depth<0.12)col=mixc(col,TEAL,0.25);
        dot(p.x,y,p.r,col,(0.10+(1-p.depth)*0.29)*fade);
      }}},
  { label:'future tides · manhatta, horizonless',
    seed:function(){
      this.towers=[];this.base=[];
      var nT=Math.max(24,Math.floor(W/26*DENS));
      for(var i=0;i<nT;i++){
        var xn=i/(nT-1),x=24+xn*(W-48);
        var h=(28+Math.random()*105)*(0.55+0.45*Math.sin(xn*Math.PI));
        var col=[];
        for(var o=0;o<h;o+=4.5)col.push({o:o,j:(Math.random()-0.5)*2.5,ph:Math.random()*6.2832,hs:Math.random()});
        this.towers.push({x:x,xn:xn,pts:col});
      }
      for(var bx=10;bx<W-10;bx+=3.5/DENS)this.base.push({x:bx,xn:bx/W,j:(Math.random()-0.5)*2,ph:Math.random()*6.2832,hs:Math.random()});
    },
    draw:function(t,fade,rest,b){
      var k=0.20+0.05*Math.sin(t*0.09);
      function yBase(xn){var d=(xn-0.5)*2;return H*0.82-d*d*k*H}
      var i,p,y;
      for(i=0;i<this.base.length;i++){
        p=this.base[i];y=yBase(p.xn)+p.j+Math.sin(t*0.5+p.ph)*1.5;
        dot(p.x,y,0.8,mixc(rest,TEAL,0.35),0.30*fade);
      }
      for(i=0;i<this.towers.length;i++){
        var tw=this.towers[i],yb=yBase(tw.xn);
        for(var j=0;j<tw.pts.length;j++){
          p=tw.pts[j];
          var a=(0.10+0.14*(0.5+0.5*Math.sin(t*0.6+p.ph)))*fade;
          dot(tw.x+p.j,yb-p.o,0.8,tinted(rest,p.hs,tw.xn,b),a);
        }}}},
  { label:'future tides · cdmx, the lake returning',
    seed:function(){
      this.bed=[];
      var R=Math.min(W,H)*0.55;
      for(var i=0;i<n(420);i++){
        var ang=Math.random()*6.2832,rad=Math.pow(Math.random(),0.6)*R;
        this.bed.push({x:W*0.5+Math.cos(ang)*rad*1.45,y:H*0.64+Math.sin(ang)*rad*0.5,
          ph:Math.random()*6.2832,hs:Math.random()});
      }},
    draw:function(t,fade,rest,b){
      var cx=W*0.5,cy=H*0.64,i;
      for(i=0;i<this.bed.length;i++){
        var p=this.bed[i];
        var a=(0.05+0.09*(0.5+0.5*Math.sin(t*0.4+p.ph)))*fade;
        dot(p.x,p.y,0.8,mixc(tinted(rest,p.hs,p.x/W,b),WATER,0.2),a);
      }
      var maxR=Math.min(W,H)*0.62;
      for(var j=0;j<5;j++){
        var r=(t*20+j*maxR/5)%maxR,frac=r/maxR;
        var nn=Math.floor(r*0.55*DENS)+12,a2=(1-frac)*0.26*fade;
        for(var k2=0;k2<nn;k2++){
          var ang2=k2/nn*6.2832+j*1.3;
          dot(cx+Math.cos(ang2)*r*1.45,cy+Math.sin(ang2)*r*0.5,0.9,
            mixc(rest,GLOW,0.4*(1-frac)),a2);
        }}}},
  { label:'phylla-kodama · point cloud forests',
    seed:function(){
      this.trees=[];this.flies=[];
      var nTr=Math.max(9,Math.floor(W/90));
      for(var i=0;i<nTr;i++){
        var depth=Math.random(),x=Math.random()*W;
        var base=H*(0.95-depth*0.35),h=(60+Math.random()*90)*(1-depth*0.55);
        var pts=[];
        for(var c=0;c<n(52);c++){
          var gx=(Math.random()+Math.random()+Math.random()-1.5)/1.5;
          var gy=(Math.random()+Math.random()+Math.random()-1.5)/1.5;
          pts.push({dx:gx*h*0.45,dy:-h+gy*h*0.3,canopy:1,ph:Math.random()*6.2832,hs:Math.random()});
        }
        for(var o=0;o<h*0.75;o+=5)pts.push({dx:(Math.random()-0.5)*2,dy:-o,canopy:0,ph:Math.random()*6.2832,hs:Math.random()});
        this.trees.push({x:x,base:base,depth:depth,r:(1-depth)*1.3+0.5,pts:pts});
      }
      for(i=0;i<n(22);i++)this.flies.push({ax:Math.random()*W,ay:H*(0.4+Math.random()*0.5),
        ph:Math.random()*6.2832,sp:0.2+Math.random()*0.3,rad:20+Math.random()*40});
    },
    draw:function(t,fade,rest,b){
      var i,j;
      for(i=0;i<this.trees.length;i++){
        var tr=this.trees[i],sway=Math.sin(t*0.3+i)*(1-tr.depth)*3;
        for(j=0;j<tr.pts.length;j++){
          var p=tr.pts[j];
          var col=tinted(rest,p.hs,tr.x/W,b);
          if(p.canopy)col=mixc(col,TEAL,0.15);
          dot(tr.x+p.dx+sway*(p.canopy?1:0.3),tr.base+p.dy,tr.r,col,
            (0.08+(1-tr.depth)*0.20)*fade);
        }}
      for(i=0;i<this.flies.length;i++){
        var f=this.flies[i];
        var fx=f.ax+Math.cos(t*f.sp+f.ph)*f.rad,fy=f.ay+Math.sin(t*f.sp*1.3+f.ph)*f.rad*0.6;
        var blink=0.5+0.5*Math.sin(t*1.7+f.ph*3);
        dot(fx,fy,3,GOLD,(0.06+0.10*blink)*fade);
        dot(fx,fy,1.3,GOLD,(0.22+0.5*blink)*fade);
      }}},
  { label:'phylla-kodama · mycelial kingdoms',
    seed:function(){
      var nodes=[],i,j;
      for(i=0;i<24;i++)nodes.push({x:Math.random()*W,y:H*(0.34+Math.random()*0.6)});
      this.nodes=nodes;this.ep=[];
      for(i=0;i<nodes.length;i++){
        var d1=1e9,d2=1e9,n1=-1,n2=-1;
        for(j=0;j<nodes.length;j++){
          if(j===i)continue;
          var dd=Math.hypot(nodes[i].x-nodes[j].x,nodes[i].y-nodes[j].y);
          if(dd<d1){d2=d1;n2=n1;d1=dd;n1=j}else if(dd<d2){d2=dd;n2=j}
        }
        var tgt=[n1,n2];
        for(var e=0;e<2;e++){
          var a=nodes[i],c=nodes[tgt[e]];if(!c)continue;
          var L=Math.hypot(c.x-a.x,c.y-a.y),steps=Math.floor(L/7);
          var nx=-(c.y-a.y)/L,ny=(c.x-a.x)/L;
          for(var s=0;s<=steps;s++){
            var u=s/steps,jit=(Math.random()-0.5)*3;
            this.ep.push({x:lerp(a.x,c.x,u)+nx*jit,y:lerp(a.y,c.y,u)+ny*jit,hs:Math.random()});
          }}}},
    draw:function(t,fade,rest,b){
      var sx=W*(0.5+0.35*Math.sin(t*0.07)),sy=H*(0.65+0.15*Math.cos(t*0.05));
      var i;
      for(i=0;i<this.ep.length;i++){
        var p=this.ep[i];
        var dd=Math.hypot(p.x-sx,p.y-sy);
        var bright=0.5+0.5*Math.sin(dd*0.015-t*1.4);
        var col=mixc(tinted(rest,p.hs,p.x/W,b),GLOW,bright*0.35);
        dot(p.x,p.y,0.8,col,(0.06+0.22*bright*bright)*fade);
      }
      for(i=0;i<this.nodes.length;i++)
        dot(this.nodes[i].x,this.nodes[i].y,1.6,TEAL,0.45*fade);
    }}
  ];

  var HOLD=17,FADE=5;
  var cur=Math.floor(Math.random()*scenes.length),nxt=-1;
  var motionT=0,cycleT=0,lastTs=null,playing=!reduced,raf=0,onScreen=true;
  /* test hook: ?reel=<0..4> starts on that scene, &t=<s> sets the time, &still=1 draws one frame */
  var q=new URLSearchParams(location.search),qs=q.get('reel'),qt=q.get('t');
  if(qs!==null&&scenes[+qs])cur=+qs;
  if(q.get('still')==='1'){reduced=true;playing=false}

  function pick(){var k;do{k=Math.floor(Math.random()*scenes.length)}while(k===cur);return k}
  function setCaption(i){
    capEl.style.opacity=0;
    setTimeout(function(){capEl.textContent=scenes[i].label;capEl.style.opacity=1},450);
  }
  function resize(){
    var r=band.getBoundingClientRect();
    CW=r.width;CH=r.height;if(!CW||!CH)return;
    S=Math.min(1,CH/VMIN);H=CH/S;W=CW/S;RK=1/Math.sqrt(S);
    DENS=CW<600?0.6:1;
    canvas.width=Math.round(CW*DPR);canvas.height=Math.round(CH*DPR);
    ctx.setTransform(DPR*S,0,0,DPR*S,0,0);
    for(var i=0;i<scenes.length;i++)scenes[i].seed();
    if(reduced||!raf)render();
  }
  function render(){
    ctx.clearRect(0,0,W,H);
    ctx.globalCompositeOperation='lighter';
    var b=breath(motionT);
    if(nxt===-1&&cycleT>HOLD&&playing){nxt=pick();setCaption(nxt)}
    if(nxt!==-1){
      var f=Math.min(1,(cycleT-HOLD)/FADE),e=f*f*(3-2*f);
      scenes[cur].draw(motionT,1-e,REST,b);
      scenes[nxt].draw(motionT,e,REST,b);
      if(f>=1){cur=nxt;nxt=-1;cycleT=0}
    }else scenes[cur].draw(motionT,1,REST,b);
    window.__c3reel={scene:cur,next:nxt,t:motionT};
  }
  function loop(ts){
    raf=0;
    if(document.hidden||!onScreen){lastTs=null;return}
    if(lastTs===null)lastTs=ts;
    var dt=Math.min(0.05,(ts-lastTs)/1000);lastTs=ts;
    motionT+=dt;
    if(playing||nxt!==-1)cycleT+=dt;
    render();
    raf=requestAnimationFrame(loop);
  }
  function wake(){if(!reduced&&!raf&&!document.hidden&&onScreen){lastTs=null;raf=requestAnimationFrame(loop)}}
  capEl.addEventListener('click',function(){
    if(reduced){cur=pick();capEl.textContent=scenes[cur].label;render();return}
    if(nxt===-1){cycleT=HOLD+0.001;nxt=pick();setCaption(nxt)}
  });
  driftEl.addEventListener('click',function(){
    playing=!playing;
    driftEl.innerHTML=playing?'⏸ drift':'▸ drift';
    driftEl.setAttribute('aria-pressed',String(playing));
    driftEl.setAttribute('aria-label',playing?'Pause background drift':'Resume background drift');
  });
  document.addEventListener('visibilitychange',wake);
  if('IntersectionObserver' in window)new IntersectionObserver(function(es){onScreen=es[0].isIntersecting;wake()}).observe(band);
  window.addEventListener('resize',resize);
  motionT=qt!==null?+qt:(reduced?11:0);
  capEl.textContent=scenes[cur].label;
  resize();
  if(reduced){driftEl.style.display='none';render()}
  else wake();
})();

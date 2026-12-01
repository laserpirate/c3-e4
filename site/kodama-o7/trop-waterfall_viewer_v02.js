/* trop waterfall viewer v01 (30 Nov 2026). Draws the layers that the data files beside the page push to window.TWL,
   on three.js r128 from the kodama lib v18. Frame of the data: x east, ly north, z elevation, metres, true size.
   The page draws heights at 2x (VE). No storage, no network. */
(function(){'use strict';
var CFG=window.TW_CFG,B=window.TWB,LAY=(window.TWL||[]).slice();
var ERR=[];window.addEventListener('error',function(e){ERR.push(String(e.message));});
var _ce=console.error;console.error=function(){ERR.push(Array.prototype.join.call(arguments,' '));_ce.apply(console,arguments);};
var Q=new URLSearchParams(location.search),$=function(id){return document.getElementById(id);};
var VE=2,W=B.W,H=B.H,ZR=B.zr;
function P(x,ly,z){return new THREE.Vector3(x-W/2,(z-ZR)*VE,H/2-ly);}
function b64(s){var b=atob(s),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);return u;}
var stage=$('stage'),canvas=$('cv'),ov=$('ov');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true,preserveDrawingBuffer:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));renderer.setClearColor(0x07090e,1);
var scene=new THREE.Scene();
scene.add(new THREE.HemisphereLight(0xdfe6ff,0x20222c,0.62));
var sun=new THREE.DirectionalLight(0xffffff,0.78);sun.position.set(-60,120,-90);scene.add(sun);   /* light from the north-west and above: the river face is lit */
var fill=new THREE.DirectionalLight(0x9fb0d8,0.22);fill.position.set(80,40,60);scene.add(fill);
var pcam=new THREE.PerspectiveCamera(42,1,0.5,2000),ocam=new THREE.OrthographicCamera(-1,1,1,-1,-2000,4000),cam=pcam;
var TU={value:0},LVU={value:0},FU={value:0.5};
/* flow control: one value 0 (dry) to 1 (full); five named marks */
var FMARKS=[['dry',0],['trickle',0.25],['ribbons',0.5],['sheets',0.75],['full',1]];
function flowFromQ(s){if(s===null||s===undefined||s==='')return 0.5;for(var i=0;i<FMARKS.length;i++)if(FMARKS[i][0]===s)return FMARKS[i][1];var v=parseFloat(s);return isFinite(v)?Math.min(1,Math.max(0,v)):0.5;}
var FLOW=B.flow||{};   /* texture -> [start, full] from the design contract */
/* ---------- materials ---------- */
function mat(col,o){o=o||{};var m=new THREE.MeshLambertMaterial({color:new THREE.Color(col),side:THREE.DoubleSide,transparent:o.a!==undefined&&o.a<1,opacity:o.a===undefined?1:o.a});
  if(o.a!==undefined&&o.a<1)m.depthWrite=false;if(o.flat)m.flatShading=true;return m;}
var WV='varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
var NOISE='float h1(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}float n2(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+vec2(1,1)),f.x),f.y);}';
/* Water on the wall. Every wet run is one of seven textures; each texture has its own shader, and each fades in
   between its own start and full values of the flow control (uS, uE). g = how wet this run is, 0 to 1.
   uv: x across the run (metres / 3, or 0..1 across a rill), y down the run (metres / 3). */
var WVB='uniform float uF,uS,uE;varying vec2 vUv;varying vec3 vP;void main(){vUv=uv;float g=smoothstep(uS,max(uE,uS+0.001),uF);vec3 p=position;p.y-=(1.0-g)*0.30;vec4 w=modelMatrix*vec4(p,1.0);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}';
var WHITE='vec3(0.96,0.98,1.0)',BLUE='vec3(0.36,0.56,0.82)';
function waterMat(kind,tex,f0,f1){
  var head='uniform float uT,uF,uS,uE;varying vec2 vUv;varying vec3 vP;'+NOISE+'void main(){float g=smoothstep(uS,max(uE,uS+0.001),uF);float pr=smoothstep(uS,uS+0.06,uF);float hi=smoothstep(0.75,1.0,uF);';
  /* pr: the run is wet at all (on soon after its start); g: how far it has come (coverage, width) */
  var fs=head;
  if(kind==='river'){fs+='float s=n2(vec2(vP.x*0.22+uT*0.05,vP.z*0.6-uT*0.11));float r=n2(vec2(vP.x*0.9,vP.z*2.3+uT*0.3));vec3 c=mix(vec3(0.10,0.19,0.36),vec3(0.20,0.33,0.56),s);c+=vec3(0.25,0.3,0.35)*smoothstep(0.78,0.95,r)*0.5;gl_FragColor=vec4(c,0.80);}';}
  else if(kind==='film'){/* smooth sheet: a thin even film; it spreads in patches from the top as the flow rises */
    fs+='float cover=smoothstep(1.0-g-0.12,1.0-g+0.12,n2(vUv*vec2(2.2,0.9))*0.7+0.3*(1.0-fract(vUv.y*0.05)));float s=n2(vec2(vUv.x*9.0,vUv.y*1.6-uT*1.9));float r=n2(vec2(vUv.x*31.0,vUv.y*5.0-uT*3.1));'+
      'float a=pr*cover*(0.34+0.28*smoothstep(0.55,0.9,s)+0.25*smoothstep(0.8,0.97,r));if(a<0.01)discard;gl_FragColor=vec4(mix('+BLUE+','+WHITE+',smoothstep(0.5,0.95,s*0.6+r*0.6)),a);}';}
  else if(kind==='chute'){/* rippled chute: rows of carved ripples break the sheet into many small white falls */
    fs+='vec2 q=vec2(vUv.x*3.0/0.55,vUv.y*3.0/0.45);float row=floor(q.y);q.x+=0.5*mod(row,2.0);vec2 f=fract(q)-0.5;float crest=smoothstep(0.25,0.0,abs(f.y+0.18-0.12*f.x*f.x))*smoothstep(0.5,0.2,abs(f.x));'+
      'float s=n2(vec2(vUv.x*20.0,vUv.y*6.0-uT*3.5));float tr=smoothstep(0.1,-0.3,f.y)*(1.0-g);float a=pr*(0.30*mix(tr,1.0,g)+0.65*crest*g*(0.6+0.4*s)+0.15*hi*s);if(a<0.01)discard;gl_FragColor=vec4(mix('+BLUE+','+WHITE+',clamp(crest*1.2+0.2*s,0.0,1.0)),a);}';}
  else if(kind==='rill'){/* rills: narrow carved channels; x runs 0..1 across the channel */
    fs+='float c=1.0-abs(vUv.x*2.0-1.0);float s=n2(vec2(vUv.x*4.0,vUv.y*9.0-uT*5.0));float a=pr*smoothstep(0.55-0.5*g,0.9-0.5*g,c)*(0.85+0.15*s);if(a<0.01)discard;gl_FragColor=vec4(mix('+BLUE+','+WHITE+',0.62+0.38*s*c),a);}';}
  else if(kind==='step'){/* stepped cascade: thin sheets over scalloped lips, turning to white water at full */
    fs+='float s=n2(vec2(vUv.x*16.0,vUv.y*7.0-uT*4.0));float foam=n2(vec2(vUv.x*7.0+uT*0.3,vUv.y*4.0-uT*2.0));float notch=smoothstep(0.55,0.75,n2(vec2(vUv.x*25.0,0.3)));float a=pr*mix(notch,1.0,g)*(0.40+0.30*s+0.30*hi*foam);if(a<0.01)discard;gl_FragColor=vec4(mix('+BLUE+','+WHITE+',clamp(0.35+0.5*hi+0.3*foam,0.0,1.0)),a);}';}
  else if(kind==='fall'||kind==='spill'){/* free fall and lip-to-lip spill: curtains; at low flow separate narrow ribbons, at full one joined curtain */
    var K=kind==='fall'?6.0:9.0;
    fs+='float cover=mix(0.30,1.05,g*g*0.6+g*0.4);float col=n2(vec2(vUv.x*'+K.toFixed(1)+',0.5));float band=smoothstep(col-0.03,col+0.03,cover);'+
      'float s=n2(vec2(vUv.x*14.0,vUv.y*2.2-uT*4.2));float a=pr*band*(0.50+0.45*smoothstep(0.25,0.8,s));a*=1.0-0.30*clamp(vUv.y,0.0,1.0);if(a<0.01)discard;gl_FragColor=vec4(mix(vec3(0.62,0.80,0.96),'+WHITE+',smoothstep(0.35,0.9,s)+0.3*hi),a);}';}
  else if(kind==='basin'){/* still basin: a level pool; holds a little water when dry, brims as the flow rises */
    fs+='float s=n2(vec2(vP.x*1.3+uT*0.08,vP.z*1.3-uT*0.05));float a=0.42+0.36*g;vec3 c=mix(vec3(0.16,0.27,0.46),vec3(0.42,0.60,0.84),0.35*g+0.25*s);gl_FragColor=vec4(c,a);}';}
  var r=(FLOW[tex]||[0,1]).slice();if(f0!==undefined)r[0]=f0;if(f1!==undefined)r[1]=f1;
  var U={uT:TU,uF:FU,uS:{value:r[0]},uE:{value:r[1]}};
  return new THREE.ShaderMaterial({uniforms:U,vertexShader:kind==='basin'?WVB:WV,fragmentShader:fs,transparent:true,depthWrite:false,side:THREE.DoubleSide});}
var WM={river:waterMat('river')},WMC={};
function wmat(kind,tex,fs,fe){var k=kind+'|'+(tex||'')+'|'+fs+'|'+fe;if(!WMC[k])WMC[k]=waterMat(kind,tex,fs,fe);return WMC[k];}
/* ---------- builders: one per primitive type of the data ---------- */
function meshGeo(it){var v=new Int16Array(b64(it.v).buffer),n=v.length/3,pos=new Float32Array(n*3);
  for(var i=0;i<n;i++){pos[i*3]=v[i*3]/100-W/2;pos[i*3+1]=(v[i*3+2]/100-ZR)*VE;pos[i*3+2]=H/2-v[i*3+1]/100;}
  var g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(pos,3));
  var ix=new Uint32Array(b64(it.i).buffer);g.setIndex(new THREE.BufferAttribute(ix,1));
  if(it.uv){var q=new Uint16Array(b64(it.uv).buffer),uv=new Float32Array(q.length);for(var j=0;j<q.length;j++)uv[j]=q[j]/1000;g.setAttribute('uv',new THREE.BufferAttribute(uv,2));}
  g.computeVertexNormals();return g;}
function build(it,grp){var o=null;
  if(it.t==='mesh'){o=new THREE.Mesh(meshGeo(it),it.w?wmat(it.w,it.tex,it.fs,it.fe):mat(it.col,{a:it.a,flat:it.flat}));if(it.w)o.renderOrder=it.w==='basin'?4:5;if(it.a!==undefined&&it.a<1)o.renderOrder=4;}
  else if(it.t==='river'){var g=new THREE.PlaneGeometry(it.x1-it.x0,it.ly1-it.ly0,1,1);g.rotateX(-Math.PI/2);o=new THREE.Mesh(g,WM.river);o.position.set((it.x0+it.x1)/2-W/2,0,H/2-(it.ly0+it.ly1)/2);o.renderOrder=3;o.userData.river=1;}
  else if(it.t==='line'){var pts=it.p.map(function(p){return P(p[0],p[1],p[2]);});var gl=new THREE.BufferGeometry().setFromPoints(pts);
    var m=it.dash?new THREE.LineDashedMaterial({color:new THREE.Color(it.col),dashSize:it.dash[0],gapSize:it.dash[1]}):new THREE.LineBasicMaterial({color:new THREE.Color(it.col)});
    o=new THREE.Line(gl,m);if(it.dash)o.computeLineDistances();o.renderOrder=6;if(it.lv!==undefined)o.userData.lv=it.lv;}
  else if(it.t==='segs'){var a=new Int16Array(b64(it.v).buffer),n=a.length/3,pp=new Float32Array(n*3);for(var i=0;i<n;i++){pp[i*3]=a[i*3]/100-W/2;pp[i*3+1]=(a[i*3+2]/100-ZR)*VE;pp[i*3+2]=H/2-a[i*3+1]/100;}
    var gs=new THREE.BufferGeometry();gs.setAttribute('position',new THREE.BufferAttribute(pp,3));o=new THREE.LineSegments(gs,new THREE.LineBasicMaterial({color:new THREE.Color(it.col),transparent:it.a!==undefined,opacity:it.a===undefined?1:it.a}));}
  if(o){o.frustumCulled=false;if(it.secx!==undefined)o.userData.secx=it.secx;grp.add(o);}}
var root=new THREE.Group();scene.add(root);
var L={},ORDER=[],SEC=null;
LAY.sort(function(a,b){return a.ui-b.ui;});
LAY.forEach(function(l){if(l.only&&l.only!==CFG.id)return;var g=new THREE.Group();l.items.forEach(function(it){build(it,g);});root.add(g);if(l.hidden){SEC=g;return;}
  var on=l.def===undefined?true:(typeof l.def==='object'?!!l.def[CFG.id]:!!l.def);L[l.id]={d:l,g:g,on:on};ORDER.push(l.id);});
/* ---------- state ---------- */
var VIEWS=[['wide','Wide shot, looking south'],['plan','Plan'],['section','Section'],['axon','Axon'],['exploded','Exploded axon'],['overlook','From the skywalk'],['close','Cells, close'],['behind','From behind the wall, looking north']];
var S={view:Q.get('view')||'wide',level:Q.get('level')||'median',flow:flowFromQ(Q.get('flow')),ex:Q.has('ex')?parseFloat(Q.get('ex')):1,tt:false,az:0,zoom:1,pan:new THREE.Vector3(),ui:Q.get('ui')!=='0',t:0,frames:0,fps:0};
(Q.get('off')||'').split(',').forEach(function(k){if(L[k])L[k].on=false;});(Q.get('on')||'').split(',').forEach(function(k){if(L[k])L[k].on=true;});
if(Q.get('only')){ORDER.forEach(function(k){L[k].on=false;});Q.get('only').split(',').forEach(function(k){if(L[k])L[k].on=true;});}
function lvZ(){var l=B.levels.filter(function(x){return x.k===S.level;})[0]||B.levels[0];return l.z;}
function ovKey(){var k=CFG.overlook;if(L[k]&&L[k].on)return k;for(var i=0;i<ORDER.length;i++){var d=L[ORDER[i]].d;if(d.eye&&L[ORDER[i]].on)return ORDER[i];}return k;}
/* ---------- camera ---------- */
function fitPts(){var a=B.fit.slice();ORDER.forEach(function(k){if(L[k].on&&L[k].d.fit)a=a.concat(L[k].d.fit);});return a;}
function exLift(k){return (S.view==='exploded')?L[k].d.lift*B.exStep*S.ex:0;}
function fitOrtho(dir,up,pts,margin,keep){keep=keep||1;ocam.up.copy(up);var tg=new THREE.Vector3();pts.forEach(function(p){tg.add(p);});tg.multiplyScalar(1/pts.length);
  ocam.position.copy(tg).addScaledVector(dir,-800);ocam.lookAt(tg);ocam.updateMatrixWorld(true);var inv=ocam.matrixWorldInverse,x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,v=new THREE.Vector3();
  pts.forEach(function(p){v.copy(p).applyMatrix4(inv);x0=Math.min(x0,v.x);x1=Math.max(x1,v.x);y0=Math.min(y0,v.y);y1=Math.max(y1,v.y);});
  var a=S.cw*keep/S.ch,cx=(x0+x1)/2,cy=(y0+y1)/2,hh=Math.max((y1-y0)/2,(x1-x0)/2/a)*margin/S.zoom;
  ocam.left=cx-hh*a;ocam.right=cx+hh*a+hh*2*(S.cw/S.ch-a);ocam.top=cy+hh;ocam.bottom=cy-hh;ocam.updateProjectionMatrix();cam=ocam;S.ppm=S.ch/(2*hh);}
function fitPersp(v,pts){/* the camera slides along its own line of sight until every fit point is inside the frame: the frame comes from the projected outline, not a zoom factor */
  var t=P(v.t[0],v.t[1],v.t[2]),c0=P(v.c[0],v.c[1],v.c[2]),d=c0.clone().sub(t),len=d.length();d.normalize();pcam.fov=v.fov;pcam.aspect=S.cw/S.ch;pcam.updateProjectionMatrix();
  var lo=len*0.25,hi=len*4,q=new THREE.Vector3(),mx=v.mx||0.9,my=v.my||0.9;
  function ok(L_){pcam.position.copy(t).addScaledVector(d,L_);pcam.lookAt(t);pcam.updateMatrixWorld(true);pcam.matrixWorldInverse.copy(pcam.matrixWorld).invert();
    for(var i=0;i<pts.length;i++){q.copy(pts[i]).project(pcam);if(q.z>1||Math.abs(q.x)>mx||q.y>my||q.y<-0.98)return false;}return true;}
  if(v.fit===false){ok(len);}else{for(var i=0;i<26;i++){var m=(lo+hi)/2;if(ok(m))hi=m;else lo=m;}ok(hi/S.zoom);}cam=pcam;}
function applyCam(){var r=stage.getBoundingClientRect();S.cw=Math.max(2,r.width|0);S.ch=Math.max(2,r.height|0);renderer.setSize(S.cw,S.ch,false);
  var v=S.view,fp=fitPts().map(function(p){return P(p[0],p[1],p[2]);});renderer.clippingPlanes=[];
  if(v==='plan'){fitOrtho(new THREE.Vector3(0,-1,0),new THREE.Vector3(0,0,-1),(Q.get('fit')==='wall'&&B.wallFit?B.wallFit:B.planFit).map(function(p){return P(p[0],p[1],p[2]);}),1.04);}
  else if(v==='section'){var sx=L[ovKey()]&&L[ovKey()].d.secx!==undefined?L[ovKey()].d.secx:B.secx;S.secx=sx;
    renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(-1,0,0),sx-W/2)];   /* keeps the west side; the eye is in the east, south on the left, north on the right */
    fitOrtho(new THREE.Vector3(-1,0,0),new THREE.Vector3(0,1,0),B.secFit.map(function(p){return P(p[0],p[1],p[2]);}),1.10);}
  else if(v==='axon'||v==='exploded'){var az=B.axon.az+S.az,el=B.axon.el,dir=new THREE.Vector3(-Math.sin(az)*Math.cos(el),-Math.sin(el),-Math.cos(az)*Math.cos(el));
    var pts=fp.slice();if(v==='exploded'){var top=0;ORDER.forEach(function(k){if(L[k].on)top=Math.max(top,exLift(k));});pts=pts.concat(fp.map(function(p){return p.clone().setY(p.y+top);}));}
    fitOrtho(dir,new THREE.Vector3(0,1,0),pts,v==='exploded'?1.06:1.10,v==='exploded'?0.70:1);}
  else if(v==='overlook'){var e=L[ovKey()].d.eye;fitPersp({c:e.c,t:e.t,fov:e.fov,fit:false},fp);}
  else if(v==='wide'){fitPersp(B.views.wide,fp);}
  else{var vv=B.views[v];fitPersp({c:vv.c,t:vv.t,fov:vv.fov,fit:false},fp);}
  if(cam===ocam&&(S.pan.x||S.pan.y)){var m=ocam.matrixWorld.elements,k=1/S.ppm;ocam.position.x+=(-m[0]*S.pan.x+m[4]*S.pan.y)*k;ocam.position.y+=(-m[1]*S.pan.x+m[5]*S.pan.y)*k;ocam.position.z+=(-m[2]*S.pan.x+m[6]*S.pan.y)*k;ocam.updateMatrixWorld(true);}
  cam.updateMatrixWorld(true);S.dirty=true;}
function camInfo(){var d=new THREE.Vector3();cam.getWorldDirection(d);var hd=(Math.atan2(d.x,-d.z)*180/Math.PI+360)%360;   /* 0 = north, 90 = east, 180 = south */
  var p=cam.position;return {view:S.view,pos:[+(p.x+W/2).toFixed(2),+(H/2-p.z).toFixed(2),+(p.y/VE+ZR).toFixed(2)],heading:+hd.toFixed(1),pitch:+(Math.asin(d.y)*180/Math.PI).toFixed(1),persp:cam===pcam};}
/* ---------- layers, levels, explode ---------- */
function applyLayers(){ORDER.forEach(function(k){var l=L[k];l.g.visible=l.on;l.g.position.y=exLift(k)/1;});
  var z=lvZ();root.traverse(function(o){if(o.userData.river){o.position.y=(z-ZR)*VE;o.scale.x=S.view==='exploded'?0.5:1;}});
  if(SEC){SEC.visible=S.view==='section'&&L.ground.on;SEC.children.forEach(function(o){o.visible=Math.abs(o.userData.secx-S.secx)<0.06;});}S.dirty=true;}
/* ---------- interface ---------- */
function el(tag,cls,txt,par){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!==undefined&&txt!==null)e.textContent=txt;if(par)par.appendChild(e);return e;}
var vrow=$('views'),lrow=$('levels'),lp=$('layers'),exr=$('exr'),exs=$('ex'),cap=$('cap'),narrow=$('north'),labs=[];
VIEWS.forEach(function(v){var b=el('button','vb',v[1],vrow);b.dataset.v=v[0];b.addEventListener('click',function(){setView(v[0]);});});
var bTT=el('button','',"Turntable",vrow);bTT.id='bTT';bTT.addEventListener('click',function(){if(S.view!=='axon'&&S.view!=='exploded')setView('axon');S.tt=!S.tt;bTT.classList.toggle('on',S.tt);});
B.levels.forEach(function(l){var b=el('button','lv',l.name,lrow);b.dataset.k=l.k;b.addEventListener('click',function(){setLevel(l.k);});});
el('div','ph','Layers',lp);var pb=el('div','pb',null,lp);var bOn=el('button','',"All on",pb),bOff=el('button','',"All off",pb);
bOn.addEventListener('click',function(){ORDER.forEach(function(k){L[k].on=true;});syncUI();});bOff.addEventListener('click',function(){ORDER.forEach(function(k){L[k].on=false;});syncUI();});
ORDER.forEach(function(k){var l=L[k],r=el('label','lr',null,lp);var c=document.createElement('input');c.type='checkbox';c.dataset.k=k;r.appendChild(c);
  var sw=el('span','sw'+(l.d.sty?' '+l.d.sty:''),null,r);sw.style.setProperty('--c',l.d.sw);el('span','ln',l.d.name,r);if(l.d.sub)el('span','ls',l.d.sub,r);
  c.addEventListener('change',function(){l.on=c.checked;syncUI();});l.cb=c;l.row=r;});
(B.key||[]).forEach(function(kx,i){if(i===0)el('div','ph k2','Key',lp);var r=el('div','lr kk',null,lp);var sw=el('span','sw'+(kx.sty?' '+kx.sty:''),null,r);sw.style.setProperty('--c',kx.sw);el('span','ln',kx.name,r);});
/* water textures key: the same line pattern and grey value as the water textures layer drawn on the plan */
var PATSVG={
 'free fall':'<line x1="2" y1="5" x2="40" y2="5" stroke="V" stroke-width="2.4"/><line x1="2" y1="10" x2="40" y2="10" stroke="V" stroke-width="2.4"/>',
 'lip-to-lip spill':'<line x1="2" y1="4" x2="40" y2="4" stroke="V" stroke-width="1.6"/>'+[4,10,16,22,28,34].map(function(x){return '<line x1="'+x+'" y1="4" x2="'+x+'" y2="12" stroke="V" stroke-width="1.6"/>';}).join(''),
 'stepped cascade':[3,7,11,15].map(function(y){return '<path d="M2 '+y+' q3 2 6 0 t6 0 t6 0 t6 0 t6 0 t6 0" fill="none" stroke="V" stroke-width="1.4"/>';}).join(''),
 'rippled chute':[0,1].map(function(r){return [0,1,2,3,4].map(function(c){var x=3+c*8+r*4,y=4+r*7;return '<path d="M'+x+' '+y+' q3 4 6 0" fill="none" stroke="V" stroke-width="1.5"/>';}).join('');}).join(''),
 'rills':'<path d="M4 1 q4 7 0 14 M12 1 q4 7 2 14 M20 1 q3 7 4 14 M28 1 q2 7 7 14 M36 1 q1 7 4 14" fill="none" stroke="V" stroke-width="1.5"/>',
 'smooth sheet':'<rect x="2" y="2" width="38" height="12" fill="none" stroke="V" stroke-width="1.5" stroke-dasharray="6 3"/>',
 'still basin':'<rect x="2" y="2" width="38" height="12" fill="none" stroke="V" stroke-width="1.5"/>'+[8,16,24,32].map(function(x){return '<circle cx="'+x+'" cy="8" r="1.6" fill="V"/>';}).join('')};
if((B.textures||[]).length){el('div','ph k2','Water textures (layer "water textures")',lp);
  B.textures.forEach(function(t){var r=el('div','lr kk',null,lp);var s=document.createElementNS('http://www.w3.org/2000/svg','svg');s.setAttribute('viewBox','0 0 42 16');s.setAttribute('width','42');s.setAttribute('height','16');s.setAttribute('class','tsw');
    s.innerHTML=(PATSVG[t.name]||'').replace(/V/g,t.val);r.appendChild(s);el('span','ln',t.name+(t.share!==undefined?' · '+Math.round(t.area)+' m²':''),r);if(t.sound)el('span','ls',t.sound,r);});}
(B.notes||[]).forEach(function(n){el('div','nt',n,lp);});
exs.addEventListener('input',function(){S.ex=parseFloat(exs.value);syncUI();});
/* ---------- flow control (independent of the river levels) ---------- */
var frow=$('flowr'),fin=el('input','',null,frow);fin.type='range';fin.id='flow';fin.min='0';fin.max='1';fin.step='0.01';fin.setAttribute('list','flowmarks');fin.setAttribute('aria-label','Water flow, dry to full');
var fdl=el('datalist',null,null,frow);fdl.id='flowmarks';FMARKS.forEach(function(m){var o=document.createElement('option');o.value=String(m[1]);o.label=m[0];fdl.appendChild(o);});
var fbs=el('span','fmk',null,frow);FMARKS.forEach(function(m){var b=el('button','fm',m[0],fbs);b.dataset.f=String(m[1]);b.addEventListener('click',function(){setFlow(m[1]);});});
var fval=el('span','fv','',frow);
fin.addEventListener('input',function(){setFlow(parseFloat(fin.value));});
function flowName(f){var best=FMARKS[0];FMARKS.forEach(function(m){if(Math.abs(m[1]-f)<Math.abs(best[1]-f))best=m;});return Math.abs(best[1]-f)<0.005?best[0]:(f*100).toFixed(0)+'%';}
function setFlow(f){S.flow=Math.min(1,Math.max(0,f));FU.value=S.flow;fin.value=String(S.flow);fval.textContent=flowName(S.flow);
  document.querySelectorAll('.fm').forEach(function(b){b.classList.toggle('on',Math.abs(parseFloat(b.dataset.f)-S.flow)<0.005);});caption();sound();S.dirty=true;}
/* ---------- sound hook: optional files sound/<texture>.mp3 (or .ogg, .wav); none is loaded until the mute button is clicked ---------- */
var SND={on:false,a:{}},TEXN=(B.textures||[]).map(function(t){return t.file;});
var bS=el('button','snd','Sound: off',frow);bS.title='Plays sound/<texture>.mp3 files if present; none are included';
bS.addEventListener('click',function(){SND.on=!SND.on;bS.textContent='Sound: '+(SND.on?'on':'off');bS.classList.toggle('on',SND.on);if(SND.on)loadSnd();sound();});
function loadSnd(){TEXN.forEach(function(n){if(SND.a[n]!==undefined)return;SND.a[n]=null;var ext=['mp3','ogg','wav'],i=0;
  (function tryNext(){if(i>=ext.length)return;var a=new Audio();a.loop=true;a.preload='auto';a.volume=0;
    a.addEventListener('canplaythrough',function ok(){a.removeEventListener('canplaythrough',ok);SND.a[n]=a;sound();},{once:true});
    a.addEventListener('error',function(){i++;tryNext();},{once:true});a.src='sound/'+n+'.'+ext[i];})();});}
function wetOf(name){var r=FLOW[name]||[0,1],t=Math.min(1,Math.max(0,(S.flow-r[0])/Math.max(1e-3,r[1]-r[0])));return t*t*(3-2*t);}
function sound(){(B.textures||[]).forEach(function(t){var a=SND.a[t.file];if(!a)return;var v=SND.on?wetOf(t.name)*t.share:0;a.volume=Math.min(1,Math.max(0,v));
  if(v>0.001&&a.paused){var p=a.play();if(p&&p.catch)p.catch(function(){});}else if(v<=0.001&&!a.paused)a.pause();});}
function syncUI(){document.querySelectorAll('.vb').forEach(function(b){b.classList.toggle('on',b.dataset.v===S.view);});
  document.querySelectorAll('.lv').forEach(function(b){b.classList.toggle('on',b.dataset.k===S.level);});
  ORDER.forEach(function(k){L[k].cb.checked=L[k].on;});exr.style.display=S.view==='exploded'?'flex':'none';exs.value=String(S.ex);
  applyLayers();applyCam();applyLayers();caption();labels();}
function setView(v){if(!VIEWS.some(function(x){return x[0]===v;}))v='wide';S.view=v;S.zoom=1;S.pan.set(0,0,0);S.az=0;if(v!=='axon'&&v!=='exploded'){S.tt=false;bTT.classList.remove('on');}syncUI();}
function setLevel(k){S.level=k;syncUI();}
function setLayer(k,on){if(L[k]){L[k].on=!!on;syncUI();}}
function caption(){var ci=camInfo(),t='';var pt=['north','north-east','east','south-east','south','south-west','west','north-west'][Math.round(ci.heading/45)%8];
  if(S.view==='plan')t='Plan, north up';else if(S.view==='section')t='Section at x '+(S.secx!==undefined?S.secx:(L[ovKey()]&&L[ovKey()].d.secx!==undefined?L[ovKey()].d.secx:B.secx)).toFixed(1)+' m, looking west: S on the left, N on the right';
  else if(S.view==='axon'||S.view==='exploded')t=(S.view==='axon'?'Axon':'Exploded axon')+', seen from the '+['south','south-west','west','north-west','north','north-east','east','south-east'][Math.round(ci.heading/45)%8]+', looking '+pt;
  else t=VIEWS.filter(function(x){return x[0]===S.view;})[0][1].split(',')[0]+', looking '+pt;
  var l=B.levels.filter(function(x){return x.k===S.level;})[0];cap.textContent=t+'  ·  '+l.name+'  ·  flow: '+flowName(S.flow)+'  ·  heights drawn at 2x';
  /* north arrow: the screen direction of north at the scene centre */
  var a=P(84,45,ZR).project(cam),b=P(84,60,ZR).project(cam),dx=(b.x-a.x)*S.cw,dy=-(b.y-a.y)*S.ch,n=Math.hypot(dx,dy);
  if(n<1e-3||cam===pcam){narrow.style.display=cam===pcam?'none':'block';}else narrow.style.display='block';
  if(n>1e-3)$('nar').setAttribute('transform','rotate('+(Math.atan2(dx,-dy)*180/Math.PI).toFixed(1)+' 30 30)');
  $('sn').style.display=S.view==='section'?'block':'none';}
function labels(){labs.forEach(function(e){e.remove();});labs=[];
  (B.labels||[]).forEach(function(lb){if(lb.v.indexOf(S.view)<0||(lb.layer&&!(L[lb.layer]&&L[lb.layer].on)))return;var p=P(lb.p[0],lb.p[1],lb.p[2]).project(cam);
    var e=el('div','xl pl'+(lb.cls?' '+lb.cls:''),lb.txt,ov);e.style.left=((p.x+1)/2*S.cw+8)+'px';e.style.top=((1-p.y)/2*S.ch)+'px';if(lb.c)e.style.borderLeftColor=lb.c;labs.push(e);});
  var sb=$('sb');if(cam===ocam&&S.view!=='exploded'){var m=S.view==='section'?5:10;sb.style.display='block';$('sbl').style.width=(m*S.ppm).toFixed(1)+'px';$('sbt').textContent=m+' m ('+(m*3.28084).toFixed(1)+' ft)'+(S.view==='section'?' across; heights at 2x':'');}else sb.style.display='none';
  var lead=$('lead');lead.innerHTML='';
  if(S.view!=='exploded'||S.ex<0.25)return;
  /* exploded axon: names in a side column at the right, each tied to its layer by a leader line */
  var big=document.documentElement.classList.contains('big'),lh=big?46:24,colx=S.cw-(big?720:330),items=[];
  ORDER.forEach(function(k){var l=L[k];if(!l.on||!l.d.anchor)return;var p=P(l.d.anchor[0],l.d.anchor[1],l.d.anchor[2]);p.y+=exLift(k);p.project(cam);
    items.push({name:l.d.name,ax:(p.x+1)/2*S.cw,ay:(1-p.y)/2*S.ch});});
  items.sort(function(a,b){return a.ay-b.ay;});var top=big?130:70,bot=S.ch-(big?150:70);lh=Math.min(lh,(bot-top)/Math.max(1,items.length));
  var y=top;items.forEach(function(it){it.y=Math.max(it.ay,y);y=it.y+lh;});
  if(y>bot)items.forEach(function(it,i){it.y=top+i*lh;});   /* too many to follow their anchors: an even stack that fits the frame */
  var svg='';items.forEach(function(it){var e=el('div','xl',it.name,ov);e.style.left=colx+'px';e.style.top=it.y+'px';labs.push(e);
    svg+='<polyline points="'+it.ax.toFixed(1)+','+it.ay.toFixed(1)+' '+(colx-24).toFixed(1)+','+it.y.toFixed(1)+' '+colx+','+it.y.toFixed(1)+'" fill="none" stroke="#ffffff" stroke-width="'+(big?2.5:1.2)+'"/><circle cx="'+it.ax.toFixed(1)+'" cy="'+it.ay.toFixed(1)+'" r="'+(big?6:3)+'" fill="#ffffff"/>';});
  lead.innerHTML=svg;}
/* ---------- pointer: zoom by wheel, pan by drag in the drawn views, turn by drag in the axons ---------- */
var drag=null;
stage.addEventListener('pointerdown',function(e){if(e.target.closest&&e.target.closest('button,input,label,a'))return;drag={x:e.clientX,y:e.clientY};});
window.addEventListener('pointermove',function(e){if(!drag)return;var dx=e.clientX-drag.x,dy=e.clientY-drag.y;drag.x=e.clientX;drag.y=e.clientY;
  if((S.view==='axon'||S.view==='exploded')&&!e.shiftKey)S.az-=dx*0.006;else if(cam===ocam){S.pan.x+=dx;S.pan.y+=dy;}applyCam();caption();labels();});
window.addEventListener('pointerup',function(){drag=null;});
stage.addEventListener('wheel',function(e){e.preventDefault();S.zoom=Math.min(8,Math.max(0.4,S.zoom*Math.exp(-e.deltaY*0.0012)));applyCam();labels();},{passive:false});
window.addEventListener('resize',function(){applyCam();caption();labels();});
if(!S.ui)document.documentElement.classList.add('still');if(Q.get('big')==='1')document.documentElement.classList.add('big');
/* ---------- loop ---------- */
var last=performance.now(),acc=0,fr=0,MAN=Q.has('clock');
function frame(now){var dt=Math.min(0.1,(now-last)/1000);last=now;if(!MAN)S.t+=dt;TU.value=S.t;
  if(S.tt){S.az+=dt*0.35;applyCam();caption();labels();}
  renderer.render(scene,cam);S.frames++;fr++;acc+=dt;if(acc>=1){S.fps=fr/acc;fr=0;acc=0;}requestAnimationFrame(frame);}
setFlow(S.flow);syncUI();requestAnimationFrame(frame);
window.__tw={S:S,L:L,ERR:ERR,order:ORDER,setView:setView,setLevel:setLevel,setLayer:setLayer,setFlow:setFlow,cam:camInfo,
  wet:function(){var o={};(B.textures||[]).forEach(function(t){o[t.name]=+wetOf(t.name).toFixed(3);});return o;},
  step:function(t){S.t=t;TU.value=t;renderer.render(scene,cam);},
  proj:function(x,ly,z,lift){var p=P(x,ly,z);if(lift)p.y+=lift;p.project(cam);return [+((p.x+1)/2).toFixed(4),+((1-p.y)/2).toFixed(4),+p.z.toFixed(4)];},
  state:function(){return {view:S.view,level:S.level,flow:S.flow,ex:S.ex,layers:ORDER.map(function(k){return [k,L[k].on,L[k].g.visible,L[k].g.position.y];}),errors:ERR.slice(),fps:+S.fps.toFixed(1),frames:S.frames,cam:camInfo()};}};
})();

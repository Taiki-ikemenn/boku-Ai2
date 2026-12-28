/* ミニキャラ ボーンリグ（WebGL・2.5D・顔追跡） */
const MR={onToast:null,onStatus:null,onCam:null,talking:false,thinking:false};
(()=>{
const clampL=0;


const clamp=(v,a,b)=>v<a?a:v>b?b:v, lerp=(a,b,t)=>a+(b-a)*t;
const sstep=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)};
const rad=d=>d*Math.PI/180;
const VER="__BUILD__";

/* ====================== 設定 ====================== */
const defaults={mirror:true,invX:false,invY:false,invZ:false,smileEye:false,pointer:true,gain:110,smooth:18,zoom:100,phys:100,bg:"checker",guide:false,fur:true};
let S=Object.assign({},defaults);try{Object.assign(S,JSON.parse(localStorage.getItem("mr_set")||"{}"))}catch(e){}
const saveS=()=>{try{localStorage.setItem("mr_set",JSON.stringify(S))}catch(e){}};
let cal={yaw:0,pitch:0,roll:0,x:0,y:0};try{Object.assign(cal,JSON.parse(localStorage.getItem("mr_cal")||"{}"))}catch(e){}
function toast(t){if(MR.onToast)MR.onToast(t)}

/* ====================== パラメータ ====================== */
const DEF={angleX:0,angleY:0,angleZ:0,bodyX:0,bodyY:0,eyeL:1,eyeR:1,eyeX:0,eyeY:0,browL:0,browR:0,mouthOpen:0,mouthForm:.35,mouthO:0,blush:.25,eyeSmile:0,squint:0,wink:0,tear:0,sparkle:0,armLSh:0,armLEl:0,armRSh:0,armREl:0,armUpR:0,armUpL:0};
const RANGE={angleX:[-30,30],angleY:[-25,25],angleZ:[-25,25],bodyX:[-1,1],bodyY:[-1,1],eyeL:[0,1],eyeR:[0,1],eyeX:[-1,1],eyeY:[-1,1],browL:[-1,1],browR:[-1,1],mouthOpen:[0,1],mouthForm:[-1,1],mouthO:[0,1],blush:[0,1],eyeSmile:[0,1],squint:[0,1],wink:[0,1],tear:[0,1],sparkle:[0,1],armLSh:[-20,175],armLEl:[-60,100],armRSh:[-60,175],armREl:[-60,100],armUpR:[0,1],armUpL:[0,1]};
const LABEL={angleX:"顔 左右",angleY:"顔 上下",angleZ:"顔 傾き",bodyX:"体 位置",bodyY:"体 上下",eyeL:"左目 開き",eyeR:"右目 開き",eyeX:"目線 左右",eyeY:"目線 上下",browL:"左眉",browR:"右眉",mouthOpen:"口 開き",mouthForm:"口 笑い",mouthO:"口 おちょぼ",blush:"ほっぺ",eyeSmile:"にっこり目",squint:"ぎゅっ目",wink:"ウィンク",tear:"汗・涙",sparkle:"キラキラ",armLSh:"左腕 肩",armLEl:"左腕 ひじ",armRSh:"右腕 肩",armREl:"右腕 ひじ",armUpR:"右手 あげる",armUpL:"左手 あげる"};
const RATE={angleX:16,angleY:16,angleZ:16,bodyX:8,bodyY:8,eyeL:34,eyeR:34,eyeX:20,eyeY:20,browL:18,browR:18,mouthOpen:30,mouthForm:16,mouthO:18,blush:6,eyeSmile:14,squint:14,wink:20,tear:8,sparkle:5,armLSh:7,armLEl:9,armRSh:7,armREl:9,armUpR:9,armUpL:9};
const T=Object.assign({},DEF),P=Object.assign({},DEF),M={};   // 目標 / 現在 / 手動
const ACT={v:{},until:0},GEST={fn:null,t:0,dur:1};
const GESTS={
 "うなずく":{d:1.2,f:(u,e)=>({angleY:Math.sin(u*Math.PI*4)*11*(1-u*.4),bodyY:Math.sin(u*Math.PI*4)*.12})},
 "いやいや":{d:1.4,f:(u,e)=>({angleX:Math.sin(u*Math.PI*4)*16*(1-u*.4),angleZ:Math.sin(u*Math.PI*4)*4})},
 "かしげる":{d:1.8,f:(u,e)=>({angleZ:16*e,eyeX:.3*e})},
 "おじぎ":{d:1.6,f:(u,e)=>({angleY:-18*e,bodyY:.3*e})},
 "はねる":{d:.9,f:(u,e)=>({bodyY:-Math.abs(Math.sin(u*Math.PI*2))*.9})},
 "びくっ":{d:.7,f:(u,e)=>({bodyY:-.5*Math.exp(-u*5),angleY:8*Math.exp(-u*5),eyeL:0,eyeR:0})},
 "ふりかえる":{d:2.2,f:(u,e)=>({angleX:-24*e,eyeX:-.6*e})},
 "ゆれる":{d:2.4,f:(u,e)=>({bodyX:Math.sin(u*Math.PI*4)*.35,angleZ:Math.sin(u*Math.PI*4)*7})}};
const EMO={};let emoName="",poseName="";

/* ====================== リグ ====================== */
let RIG=null,RIG0=null;
async function loadRig(){RIG0=await (await fetch("rig.json?v="+VER)).json();RIG=JSON.parse(JSON.stringify(RIG0));}
const mul=(m,n)=>[m[0]*n[0]+m[2]*n[1],m[1]*n[0]+m[3]*n[1],m[0]*n[2]+m[2]*n[3],m[1]*n[2]+m[3]*n[3],m[0]*n[4]+m[2]*n[5]+m[4],m[1]*n[4]+m[3]*n[5]+m[5]];
function localM(pv,deg,sx,sy,tx,ty){const r=rad(deg),c=Math.cos(r),s=Math.sin(r);const a=c*sx,b=s*sx,cc=-s*sy,d=c*sy;return[a,b,cc,d,pv[0]+tx-(a*pv[0]+cc*pv[1]),pv[1]+ty-(b*pv[0]+d*pv[1])]}
const IDM=[1,0,0,1,0,0];

/* ====================== WebGL ====================== */
const cv=document.getElementById("mrGL");const gl=cv.getContext("webgl",{premultipliedAlpha:true,alpha:true,antialias:true,preserveDrawingBuffer:true});
if(!gl){document.body.insertAdjacentHTML("beforeend","<p style='position:fixed;top:80px;left:20px'>WebGLが使えません</p>");}
const vs=`attribute vec2 aP;attribute vec2 aU;uniform vec2 uS;uniform vec2 uO;varying vec2 vU;void main(){vU=aU;vec2 p=aP*uS+uO;gl_Position=vec4(p.x,-p.y,0.,1.);}`;
const fs=`precision mediump float;varying vec2 vU;uniform sampler2D uT;uniform float uA;void main(){gl_FragColor=texture2D(uT,vU)*uA;}`;
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);return o}
const prog=gl.createProgram();gl.attachShader(prog,sh(gl.VERTEX_SHADER,vs));gl.attachShader(prog,sh(gl.FRAGMENT_SHADER,fs));gl.linkProgram(prog);gl.useProgram(prog);
const aP=gl.getAttribLocation(prog,"aP"),aU=gl.getAttribLocation(prog,"aU"),uS=gl.getUniformLocation(prog,"uS"),uO=gl.getUniformLocation(prog,"uO"),uA=gl.getUniformLocation(prog,"uA");
gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);

function makeTex(src){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,src);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);return t}
function loadImg(src){return new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=()=>rej(new Error("load "+src));i.src=src})}
function shadowCanvas(){const c=document.createElement("canvas");c.width=256;c.height=64;const x=c.getContext("2d");x.translate(128,32);x.scale(1,.25);const g=x.createRadialGradient(0,0,0,0,0,128);g.addColorStop(0,"rgba(70,100,130,.38)");g.addColorStop(.7,"rgba(70,100,130,.22)");g.addColorStop(1,"rgba(70,100,130,0)");x.fillStyle=g;x.beginPath();x.arc(0,0,128,0,7);x.fill();return c}

const PS=[];   // 描画用パーツ
function buildParts(){
 for(const p of PS){if(p.tex)gl.deleteTexture(p.tex);gl.deleteBuffer(p.pb);gl.deleteBuffer(p.ub);gl.deleteBuffer(p.ib)}
 PS.length=0;
 for(const d of RIG.parts){const p={d,tex:null,w:d.w||0,h:d.h||0,ready:false,alpha:1};PS.push(p)}
}
async function loadTextures(){
 await Promise.all(PS.map(async p=>{
  try{let img;if(p.d.kind==="shadow")img=shadowCanvas();else img=await loadImg(p.d.file+"?v="+VER);
   p.img=img;if(!p.w){p.w=img.width*p.d.s;p.h=img.height*p.d.s}else if(!p.h)p.h=p.w*img.height/img.width;
   if(p.d.kind==="shadow"){p.w=p.d.w||420;p.h=p.d.h||70}
   p.tex=makeTex(img);initMesh(p);p.ready=true}catch(e){console.warn(e.message)}}));
}
function initMesh(p){
 const [gx,gy]=p.d.grid||[6,6];p.gx=gx;p.gy=gy;const n=(gx+1)*(gy+1);
 p.rest=new Float32Array(n*2);p.pos=new Float32Array(n*2);const uv=new Float32Array(n*2);const idx=[];
 const x0=p.d.cx-p.w/2,y0=p.d.cy-p.h/2;
 for(let j=0;j<=gy;j++)for(let i=0;i<=gx;i++){const k=j*(gx+1)+i;p.rest[k*2]=x0+p.w*i/gx;p.rest[k*2+1]=y0+p.h*j/gy;uv[k*2]=i/gx;uv[k*2+1]=j/gy}
 for(let j=0;j<gy;j++)for(let i=0;i<gx;i++){const a=j*(gx+1)+i,b=a+1,c=a+gx+1,d=c+1;idx.push(a,b,c,b,d,c)}
 p.nidx=idx.length;p.pb=gl.createBuffer();p.ub=gl.createBuffer();p.ib=gl.createBuffer();
 gl.bindBuffer(gl.ARRAY_BUFFER,p.ub);gl.bufferData(gl.ARRAY_BUFFER,uv,gl.STATIC_DRAW);
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ib);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(idx),gl.STATIC_DRAW);
 p.cxm=p.d.cx;p.cym=p.d.cy;
}

/* ====================== 骨格・変形 ====================== */
let tuftA=0,tuftV=0,swayL=0,swayLV=0,swayR=0,swayRV=0,prevBX=0,prevZ=0,time=0;
const W={};
function computeBones(dt){
 const B=RIG.bones,r=P;
 const breath=Math.sin(time*1.9),bob=breath*2.2+r.bodyY*14;
 const bodyZ=r.angleZ*.28+Math.sin(time*.6)*.6;
 const loc={
  root:localM(B.root.pv,0,1,1,r.bodyX*46,bob),
  torso:localM(B.torso.pv,bodyZ,1+.006*breath,1+.014*breath,0,0),
  head:localM(B.head.pv,r.angleZ*.8,1,1,0,-r.angleY*.5),
  shL:localM(B.shL.pv,r.armLSh+swayL,1,1,0,0),elL:localM(B.elL.pv,r.armLEl+swayL*.6,1,1,0,0),
  shR:localM(B.shR.pv,r.armRSh,1,1,0,0),elR:localM(B.elR.pv,r.armREl+swayR,1,1,0,0),
  tuft:localM(B.tuft.pv,tuftA,1,1,0,0)};
 for(const k of Object.keys(B)){const par=B[k].p;W[k]=par?mul(W[par],loc[k]||IDM):(loc[k]||IDM)}
 // 物理
 const ph=S.phys/100;
 const vx=((r.bodyX-prevBX)/Math.max(dt,1e-3))*46+((r.angleZ-prevZ)/Math.max(dt,1e-3))*3;prevBX=r.bodyX;prevZ=r.angleZ;
 const drive=clamp(-vx*.04,-40,40)*ph;
 const sp=(a,v,tg,k,c)=>{v+=(k*(tg-a)-c*v)*dt;a+=v*dt;return[a,v]};
 [tuftA,tuftV]=sp(tuftA,tuftV,drive+Math.sin(time*1.3)*4*ph,70,6.5);
 [swayL,swayLV]=sp(swayL,swayLV,clamp(drive*.5,-12,12),55,7);
 [swayR,swayRV]=sp(swayR,swayRV,clamp(drive*.5,-12,12),55,7);
 tuftA=clamp(tuftA,-35,35);
}
function applyHead(p,x,y){ // 2.5D 頭の回転
 const [cx,cy]=RIG.head.center,R=RIG.head.R,z=p.d.z||0;
 const yaw=rad(P.angleX),pit=rad(P.angleY);
 let dx=x-cx,dy=y-cy;
 const X=cx+dx*(1-(1-Math.cos(yaw))*.8)+z*R*Math.sin(yaw);
 const Y=cy+dy*(1-(1-Math.cos(pit))*.8)-z*R*Math.sin(pit);
 return[X,Y]}
const smooth=sstep;
function alphaAndWarp(p){
 const d=p.d,k=d.kind||"",side=d.side;let a=1,sx=1,sy=1,ox=0,oy=0,ax=d.cx,ay=d.cy;
 const open=side==="L"?P.eyeL:P.eyeR;const eo=sstep(.12,.32,open);
 const nsm=(1-P.eyeSmile)*(1-P.squint);const wk=side==="L"?(1-P.wink):1;
 const brow=(side==="L"?P.browL:P.browR);
 if(k==="eye"){a=eo*nsm*wk;sy=Math.max(.08,open);ax=d.cx;ay=d.cy+p.h*.18;ox=P.eyeX*8;oy=P.eyeY*7-brow*5}
 else if(k==="blink"){a=(1-eo)*nsm*wk;ox=P.eyeX*3;oy=-brow*5}
 else if(k==="happy"){a=P.eyeSmile*(1-P.squint);oy=-brow*5}
 else if(k==="squint"){a=P.squint;oy=-brow*4}
 else if(k==="wink"){a=P.wink*(1-P.eyeSmile);oy=-brow*5}
 else if(k==="mouthSmile"){const ms=sstep(.06,.2,P.mouthOpen);a=(1-ms)*(1-P.mouthO);const f=P.mouthForm;sy=f>=0?.45+.55*f:f*1.0;if(Math.abs(sy)<.2)sy=sy<0?-.2:.2;sx=1+.1*clamp(f,0,1);ay=d.cy-p.h*.15}
 else if(k==="mouthOpen"){const ms=sstep(.06,.2,P.mouthOpen);a=ms*(1-P.mouthO);ay=d.cy-p.h*.5;sy=.35+.65*clamp(P.mouthOpen*1.1,0,1);sx=1+.12*clamp(P.mouthForm,0,1)-.1*clamp(-P.mouthForm,0,1)}
 else if(k==="mouthO"){a=P.mouthO;ay=d.cy-p.h*.5;sy=.55+.45*clamp(P.mouthOpen*1.4,0,1);sx=.9+.1*sy}
 else if(k==="armUp"){a=side==="R"?P.armUpR:P.armUpL}
 else if(k==="armDown"){a=1-(side==="R"?P.armUpR:P.armUpL)}
 else if(k==="blush"){a=clamp(P.blush,0,1)}
 else if(k==="tears"){a=P.tear;oy=Math.sin(time*2)*2}
 else if(k==="sparkle"){a=P.sparkle;oy=Math.sin(time*2.4)*8;ox=Math.sin(time*1.7)*4}
 p.alpha=a;p.wsx=sx;p.wsy=sy;p.wax=ax;p.way=ay;p.wox=ox;p.woy=oy;
}
function skinPart(p){
 alphaAndWarp(p);const d=p.d,n=p.rest.length/2;
 const bone=d.bone,chain=d.chain;
 for(let i=0;i<n;i++){
  let x=p.rest[i*2],y=p.rest[i*2+1];
  x=p.wax+(x-p.wax)*p.wsx+p.wox;y=p.way+(y-p.way)*p.wsy+p.woy;
  if(d.head)[x,y]=applyHead(p,x,y);
  let X,Y;
  if(chain){
   const J=chain.joints,Bn=chain.bones;let s=0;
   if(J.length>=2){const ax=J[0][0],ay=J[0][1],bx=J[1][0],by=J[1][1],vx=bx-ax,vy=by-ay;const t=((x-ax)*vx+(y-ay)*vy)/(vx*vx+vy*vy);s=sstep(.15,.85,clamp(t,0,1))}
   const m0=W[Bn[0]],m1=W[Bn[1]];const a0=m0[0]*x+m0[2]*y+m0[4],b0=m0[1]*x+m0[3]*y+m0[5],a1=m1[0]*x+m1[2]*y+m1[4],b1=m1[1]*x+m1[3]*y+m1[5];
   X=a0+(a1-a0)*s;Y=b0+(b1-b0)*s;
  }else{const m=W[bone||"root"];X=m[0]*x+m[2]*y+m[4];Y=m[1]*x+m[3]*y+m[5]}
  p.pos[i*2]=X;p.pos[i*2+1]=Y;
 }
}

/* ====================== 描画 ====================== */
let VW=1,VH=1,dpr=1,view={k:1,ox:0,oy:0};
const ov=document.createElement("canvas"),octx=ov.getContext("2d");
function resize(){dpr=Math.min(window.devicePixelRatio||1,2.5);VW=Math.max(2,Math.round((cv.clientWidth||300)*dpr));VH=Math.max(2,Math.round((cv.clientHeight||300)*dpr));for(const c of[cv,ov]){c.width=VW;c.height=VH}gl.viewport(0,0,VW,VH)}
ov.style.cssText="position:absolute;inset:0;width:100%;height:100%;pointer-events:none";if(cv.parentNode)cv.parentNode.appendChild(ov);new ResizeObserver(()=>resize()).observe(cv);MR.fur=()=>furSpawn();
let FOCUS={x0:100,y0:20,x1:900,y1:1060};const FOCI={full:{x0:100,y0:20,x1:900,y1:1060},bust:{x0:240,y0:70,x1:780,y1:610}};
function setView(){const f=FOCUS,fw=f.x1-f.x0,fh=f.y1-f.y0,k=Math.min(VW/fw,VH/fh)*(S.zoom/100);view.k=k;view.ox=VW/2-(f.x0+fw/2)*k;view.oy=VH/2-(f.y0+fh/2)*k}
function render(){
 gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
 setView();
 gl.uniform2f(uS,2*view.k/VW,2*view.k/VH);gl.uniform2f(uO,2*view.ox/VW-1,2*view.oy/VH-1);
 gl.uniform1i(gl.getUniformLocation(prog,"uT"),0);
 for(const p of PS){if(!p.ready)continue;skinPart(p);if(p.alpha<.003)continue;
  gl.bindBuffer(gl.ARRAY_BUFFER,p.pb);gl.bufferData(gl.ARRAY_BUFFER,p.pos,gl.DYNAMIC_DRAW);gl.enableVertexAttribArray(aP);gl.vertexAttribPointer(aP,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,p.ub);gl.enableVertexAttribArray(aU);gl.vertexAttribPointer(aU,2,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,p.ib);gl.bindTexture(gl.TEXTURE_2D,p.tex);gl.uniform1f(uA,clamp(p.alpha,0,1));
  gl.drawElements(gl.TRIANGLES,p.nidx,gl.UNSIGNED_SHORT,0)}
 octx.clearRect(0,0,VW,VH);if(S.guide)drawGuide();furStep();
}

/* ====================== 毛がふわっと落ちる ====================== */
const FUR=[];let furNext=4,furLast=performance.now();
function furSpawn(){const sg=Math.random()<.5?-1:1,hood=Math.random()<.6;
 FUR.push({x:500+sg*(hood?150+Math.random()*45:190+Math.random()*50),y:hood?190+Math.random()*260:470+Math.random()*300,vx:sg*(6+Math.random()*10),vy:6+Math.random()*8,r:Math.random()*6.28,vr:(Math.random()-.5)*2.2,sz:13+Math.random()*9,t:0,max:4.5+Math.random()*2.5,ph:Math.random()*6.28,fl:Math.random()<.5?-1:1})}
function furDraw(c,f,a){c.save();c.translate(f.x,f.y);c.rotate(f.r);c.scale(f.fl,1);c.globalAlpha=a;const s=f.sz;
 c.beginPath();c.moveTo(-s,0);c.bezierCurveTo(-s*.4,-s*.55,s*.5,-s*.45,s,-s*.05);c.bezierCurveTo(s*.45,s*.4,-s*.35,s*.35,-s,0);c.closePath();
 c.fillStyle="#d4e9f2";c.strokeStyle="#6f93ab";c.lineWidth=1.6;c.fill();c.stroke();
 c.beginPath();c.moveTo(-s*.6,0);c.quadraticCurveTo(0,-s*.18,s*.6,-s*.04);c.strokeStyle="rgba(255,255,255,.8)";c.lineWidth=1.1;c.stroke();c.restore()}
function furStep(){const now=performance.now(),dt=Math.min(.05,(now-furLast)/1000);furLast=now;
 if(S.fur&&!document.hidden){furNext-=dt;if(furNext<=0){furSpawn();if(Math.random()<.3)furSpawn();furNext=7+Math.random()*10}}
 const c=octx;c.save();c.translate(view.ox,view.oy);c.scale(view.k,view.k);
 for(let i=FUR.length-1;i>=0;i--){const f=FUR[i];f.t+=dt;if(f.t>f.max||f.y>1010){FUR.splice(i,1);continue}
  f.vy=Math.min(f.vy+14*dt,48);f.x+=(f.vx+Math.sin(f.t*2.4+f.ph)*16)*dt;f.y+=f.vy*dt;f.vx*=.992;f.r+=f.vr*dt;
  const a=Math.min(1,f.t/.4)*Math.min(1,(f.max-f.t)/1.2);furDraw(c,f,a)}
 c.restore()}
function drawGuide(){
 const c=octx;c.save();c.translate(view.ox,view.oy);c.scale(view.k,view.k);c.lineWidth=2/view.k;
 const B=RIG.bones;
 for(const k of Object.keys(B)){const pv=B[k].pv;const m=W[B[k].p||""]||IDM;const q=[m[0]*pv[0]+m[2]*pv[1]+m[4],m[1]*pv[0]+m[3]*pv[1]+m[5]];
  const mm=W[k];const me=[mm[0]*pv[0]+mm[2]*pv[1]+mm[4],mm[1]*pv[0]+mm[3]*pv[1]+mm[5]];
  c.strokeStyle="#e0457b";c.fillStyle="#e0457b";c.beginPath();c.arc(me[0],me[1],7/view.k,0,7);c.fill();
  if(B[k].p){const pp=B[B[k].p].pv,pm=W[B[k].p];const pe=[pm[0]*pp[0]+pm[2]*pp[1]+pm[4],pm[1]*pp[0]+pm[3]*pp[1]+pm[5]];c.beginPath();c.moveTo(pe[0],pe[1]);c.lineTo(me[0],me[1]);c.stroke()}
  c.fillStyle="#7b1fa2";c.font=(14/view.k)+"px sans-serif";c.fillText(k,me[0]+10/view.k,me[1]-8/view.k)}
 const hc=RIG.head.center,hm=W.head;const hp=[hm[0]*hc[0]+hm[2]*hc[1]+hm[4],hm[1]*hc[0]+hm[3]*hc[1]+hm[5]];
 c.strokeStyle="#1b9e77";c.beginPath();c.arc(hp[0],hp[1],RIG.head.R,0,7);c.stroke();
 c.restore()}

/* ====================== 入力ソース ====================== */
let track={on:false,lastSeen:0},ptr={x:0,y:0,on:false};
let blinkT=2,blinkP=-1,gazeT=0,gazeX=0,gazeY=0;
function idleStep(dt){
 // 瞬き
 blinkT-=dt;if(blinkT<=0&&blinkP<0){blinkP=0;blinkT=1.8+Math.random()*3.5}
 let bl=1;if(blinkP>=0){blinkP+=dt/.16;bl=Math.abs(blinkP-.5)*2;if(blinkP>=1){blinkP=-1;bl=1}}
 gazeT-=dt;if(gazeT<=0){gazeT=.8+Math.random()*2.2;gazeX=(Math.random()-.5)*.9;gazeY=(Math.random()-.5)*.6}
 const out={eyeL:Math.min(1,bl),eyeR:Math.min(1,bl),eyeX:gazeX,eyeY:gazeY};
 out.angleX=Math.sin(time*.5)*3;out.angleY=Math.sin(time*.37)*2;out.angleZ=Math.sin(time*.43)*2.5;
 out.bodyX=Math.sin(time*.3)*.06;
 if(S.pointer&&ptr.on){const [hx,hy]=headScreen();out.angleX=clamp((ptr.x-hx)/(160*dpr)*22,-26,26);out.angleY=clamp(-(ptr.y-hy)/(160*dpr)*18,-20,20);out.eyeX=clamp((ptr.x-hx)/(240*dpr),-1,1);out.eyeY=clamp(-(ptr.y-hy)/(240*dpr),-1,1)}
 return out}
function headScreen(){const c=RIG.head.center;return[view.ox+c[0]*view.k,view.oy+c[1]*view.k]}
addEventListener("pointermove",e=>{const r=cv.getBoundingClientRect();ptr.x=(e.clientX-r.left)*dpr;ptr.y=(e.clientY-r.top)*dpr;ptr.on=true});

/* ====================== 表情・ポーズ ====================== */
const EMOS={
 "にこにこ":{eyeSmile:1,mouthOpen:.55,mouthForm:1,blush:.9,sparkle:1},
 "えがお":{eyeSmile:1,mouthOpen:.5,mouthForm:1,blush:.9},
 "びっくり":{eyeL:1,eyeR:1,mouthO:1,mouthOpen:.8,blush:.1,browL:.8,browR:.8},
 "ウィンク":{wink:1,mouthOpen:.4,mouthForm:1,blush:.7},
 "ぎゅっ":{squint:1,mouthOpen:.6,mouthForm:.6,blush:.6},
 "しょんぼり":{mouthForm:-.8,eyeL:.65,eyeR:.65,tear:1,blush:0,browL:-.6,browR:-.6,eyeY:-.4},
 "てれ":{blush:1,mouthForm:.8,eyeSmile:.0,eyeX:.5,eyeY:-.2}};
const POSES={
 "あいさつ":{armUpR:1,armRSh:0,armREl:0,wave:7},
 "ばいばい":{armUpR:1,armRSh:0,armREl:0,wave:22},
 "ばんざい":{armUpR:1,armUpL:1,armRSh:-12,armREl:0,armLSh:12,armLEl:0},
 "おろす":{armUpR:0,armUpL:0,armRSh:0,armREl:0,armLSh:0,armLEl:0},
 "てをあげる(左)":{armUpL:1,armLSh:0,armLEl:0}};
/* ====================== トラッキング ====================== */
let landmarker=null,stream=null,lastVT=-1;const vid=document.createElement("video");vid.playsInline=true;vid.muted=true;vid.setAttribute("playsinline","");function status(t){if(MR.onStatus)MR.onStatus(t)}
async function startCam(){
 const st={set textContent(t){status(t)}};st.textContent="カメラを起動中";
 try{stream=await navigator.mediaDevices.getUserMedia({video:{facingMode:"user",width:{ideal:640},height:{ideal:480}},audio:false});}
 catch(e){st.textContent="カメラを使えません";toast("カメラの許可が必要です（設定でSafariのカメラを許可）",3500);if(MR.onCam)MR.onCam(false);return}
 vid.srcObject=stream;await vid.play().catch(()=>{});vid.classList.toggle("nm",!S.mirror);
 if(!landmarker){st.textContent="顔認識モデルを読み込み中";
  try{
   const vision=await import("./vendor/vision_bundle.mjs");
   const fsr=await vision.FilesetResolver.forVisionTasks("./vendor/wasm");
   const base={modelAssetPath:"https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task"};
   const opt=(del)=>({baseOptions:{...base,delegate:del},runningMode:"VIDEO",numFaces:1,outputFaceBlendshapes:true,outputFacialTransformationMatrixes:true});
   try{landmarker=await vision.FaceLandmarker.createFromOptions(fsr,opt("GPU"))}catch(e){console.warn("GPU失敗",e);landmarker=await vision.FaceLandmarker.createFromOptions(fsr,opt("CPU"))}
  }catch(e){console.error(e);st.textContent="モデル読み込み失敗";toast("顔認識モデルの読み込みに失敗しました（通信を確認）",4000);stopCam();return}}
 track.on=true;st.textContent="追跡中";if(MR.onCam)MR.onCam(true);toast("カメラ追跡を開始。正面を向いて「中央合わせ」を押してね");
}
function stopCam(){track.on=false;if(stream){stream.getTracks().forEach(t=>t.stop());stream=null}vid.srcObject=null;if(MR.onCam)MR.onCam(false);status("")}
const bsMap={};let lastRaw={yaw:0,pitch:0,roll:0,nx:.5,ny:.5};
function processFace(res){
 if(!res||!res.faceLandmarks||!res.faceLandmarks.length){status("顔が見つかりません");return null}
 const bs=bsMap;for(const c of res.faceBlendshapes[0].categories)bs[c.categoryName]=c.score;
 const m=res.facialTransformationMatrixes[0].data;
 let yaw=Math.atan2(m[8],m[10])*180/Math.PI,pitch=Math.atan2(m[9],Math.hypot(m[8],m[10]))*180/Math.PI,roll=Math.atan2(m[4],m[5])*180/Math.PI;
 const lm=res.faceLandmarks[0][1];lastRaw={yaw,pitch,roll,nx:lm.x,ny:lm.y};
 return fromRaw(bs,lastRaw)}
function fromRaw(bs,raw){
 const g=S.gain/100,mir=S.mirror?-1:1;
 let yaw=(raw.yaw-cal.yaw)*mir*(S.invX?-1:1),pit=(raw.pitch-cal.pitch)*(S.invY?-1:1),roll=(raw.roll-cal.roll)*mir*(S.invZ?-1:1);
 const o={angleX:clamp(yaw*g,-30,30),angleY:clamp(pit*g,-25,25),angleZ:clamp(roll*g,-25,25)};
 o.bodyX=clamp((raw.nx-cal.x)*-mir*3.2,-1,1);o.bodyY=clamp(-(raw.ny-cal.y)*3,-1,1);
 const bl=(v)=>clamp(1-(v-.18)/.45,0,1);
 const bL=S.mirror?bs.eyeBlinkRight:bs.eyeBlinkLeft,bR=S.mirror?bs.eyeBlinkLeft:bs.eyeBlinkRight;
 o.eyeL=bl(bL||0);o.eyeR=bl(bR||0);
 const lk=(a,b)=>(bs[a]||0)-(bs[b]||0);
 const gx=(lk("eyeLookOutLeft","eyeLookInLeft")+lk("eyeLookInRight","eyeLookOutRight"))/2; // 正=ユーザーの左
 o.eyeX=clamp(gx*2.2*(S.mirror?-1:1),-1,1);
 o.eyeY=clamp(-((bs.eyeLookUpLeft||0)+(bs.eyeLookUpRight||0)-(bs.eyeLookDownLeft||0)-(bs.eyeLookDownRight||0))/2*2,-1,1);
 const jaw=bs.jawOpen||0,smile=((bs.mouthSmileLeft||0)+(bs.mouthSmileRight||0))/2,frown=((bs.mouthFrownLeft||0)+(bs.mouthFrownRight||0))/2;
 o.mouthOpen=clamp(jaw*1.7,0,1);o.mouthForm=clamp(.2+smile*1.9-frown*1.6,-1,1);
 o.mouthO=clamp(((bs.mouthPucker||0)+(bs.mouthFunnel||0))*1.3-.25,0,1);
 const bi=bs.browInnerUp||0,bdL=bs.browDownLeft||0,bdR=bs.browDownRight||0,buL=bs.browOuterUpLeft||0,buR=bs.browOuterUpRight||0;
 const bL2=clamp(bi*.8+buL-bdL,-1,1),bR2=clamp(bi*.8+buR-bdR,-1,1);o.browL=S.mirror?bR2:bL2;o.browR=S.mirror?bL2:bR2;
 o.blush=clamp(.2+smile*.9,0,1);
 if(S.smileEye)o.eyeSmile=sstep(.55,.85,smile);
 return o}
function trackStep(){
 if(!track.on||!landmarker||vid.readyState<2||vid.currentTime===lastVT)return null;lastVT=vid.currentTime;
 let res;try{res=landmarker.detectForVideo(vid,performance.now())}catch(e){return null}
 const o=processFace(res);if(o){track.lastSeen=time;status("追跡中  X"+lastRaw.yaw.toFixed(0)+" Y"+lastRaw.pitch.toFixed(0)+" Z"+lastRaw.roll.toFixed(0))}
 return o}
let trk=null;
function calibrate(){if(!track.on){toast("先にカメラをつけてね");return}cal={yaw:lastRaw.yaw,pitch:lastRaw.pitch,roll:lastRaw.roll,x:lastRaw.nx,y:lastRaw.ny};try{localStorage.setItem("mr_cal",JSON.stringify(cal))}catch(e){}toast("今の向きを正面にしました")}
function toggleCam(){track.on||stream?stopCam():startCam()}

/* ====================== 毎フレーム ====================== */
let last=performance.now(),fpsA=0,fpsN=0,fpsT=0;
function frame(now){
 const dt=Math.min(.05,(now-last)/1000);last=now;time+=dt;
 const idle=idleStep(dt);const tr=trackStep();if(tr)trk=tr;
 const faceOk=track.on&&trk&&(time-track.lastSeen<1.2);
 // 目標
 for(const k in DEF)T[k]=DEF[k];
 Object.assign(T,idle);
 if(faceOk){Object.assign(T,trk);}
 else if(track.on&&landmarker===null){}
 
 // 表情
 if(!faceOk&&!emoName)Object.assign(T,EMOS['えがお']);
 Object.assign(T,EMO);
 // ポーズ
 if(poseName){const ps=POSES[poseName];for(const k in ps)if(k!=="wave")T[k]=ps[k];if(ps.wave){const a=ps.wave;T.armREl=Math.sin(time*(a>10?9:5))*a;T.armRSh=-8+Math.sin(time*(a>10?4.5:2.5))*a*.25}}
 if(MR.thinking){T.eyeY=-.6;T.eyeX=.5;T.mouthOpen=0;T.mouthForm=.1;T.angleZ+=5}
 if(MR.talking){const tt=time*13;T.mouthOpen=Math.max(T.mouthOpen,.18+.5*Math.abs(Math.sin(tt))*(.65+.35*Math.sin(tt*.41)));T.mouthO=0}
 if(ACT.until>time){for(const k in ACT.v)T[k]=ACT.v[k]}
 if(GEST.fn){GEST.t+=dt;const u=GEST.t/GEST.dur;if(u>=1)GEST.fn=null;else{const d=GEST.fn(u,Math.sin(Math.PI*u));for(const k in d)T[k]=(T[k]||0)+d[k]}}
 for(const k in M)T[k]=M[k];
 // 平滑化
 const sm=S.smooth/18;
 for(const k in DEF){const lim=RANGE[k];T[k]=clamp(T[k],lim[0]-.001,lim[1]+.001);const r=RATE[k]*sm;P[k]+=(T[k]-P[k])*(1-Math.exp(-dt*r))}
 computeBones(dt);render();

 requestAnimationFrame(frame)}


MR.P=P;MR.T=T;MR.M=M;MR.S=S;MR.EMOS=EMOS;MR.POSES=POSES;MR.video=vid;MR.saveS=saveS;
MR.setEmo=k=>{emoName=k||"";for(const x in EMO)delete EMO[x];if(k&&EMOS[k])Object.assign(EMO,EMOS[k])};
MR.setPose=k=>{poseName=k||""};MR.act=(o,sec=4)=>{ACT.v={};for(const k in o){if(RANGE[k]&&isFinite(+o[k]))ACT.v[k]=clamp(+o[k],RANGE[k][0],RANGE[k][1])}ACT.until=time+sec};MR.gesture=n=>{const g=GESTS[n];if(!g)return false;GEST.fn=g.f;GEST.t=0;GEST.dur=g.d;return true};MR.GESTS=Object.keys(GESTS);MR.RANGE=RANGE;MR.LABEL=LABEL;MR.getEmo=()=>emoName;MR.getPose=()=>poseName;
MR.setFocus=k=>{FOCUS=FOCI[k]||FOCI.full};MR.startCam=startCam;MR.stopCam=stopCam;MR.toggleCam=toggleCam;MR.calibrate=calibrate;
MR.isCam=()=>track.on;MR.resize=resize;MR.fromRaw=fromRaw;MR.getRIG=()=>RIG;
MR.fakeTrack=o=>{trk=o;track.on=true;track.lastSeen=1e9;landmarker=landmarker||{}};
MR.ready=(async()=>{resize();await loadRig();buildParts();await loadTextures();requestAnimationFrame(frame);MR.loaded=true})();
})();

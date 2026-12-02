import { LAYOUT_NAMES, LAYOUTS, MATERIALS } from '../constants/studio';
import type { CardStageEngine } from '../engine/CardStageEngine';
import type { StudioSettings } from '../types/studio';
import { blobToBase64, sanitizeFileName } from '../utils/media';

// Self-contained Three.js r128 player script for exported HTML files.
// Written as a plain string so Vite minification/renaming never breaks it.
const EMBED_PLAYER_SCRIPT = `
let LM=null,W=CFG.W,H=CFG.H,rot=CFG.rot,dur=CFG.dur,ext=2.5,GEO=[],cards=[],lay=0,imgs=[null,null],mat="k",t=0,rad=CFG.rad,thick=CFG.thick,edge=CFG.edge,shine=CFG.shine,rev=CFG.rev,ez=CFG.ez;
const an=new Set(CFG.an),LN=["k"],LAYS={k:CFG.lay},MATS={k:CFG.m},TC=[0,0],TA=[0,0],vl=[-1,-1];
const sm=x=>x*x*x*(x*(x*6-15)+10),cl=x=>Math.min(1,Math.max(0,x));
const fit=(a,m)=>Math.max(H*m,ext*1.1/a)/(2*Math.tan(.30543));
function bz(c,x){if(x<=0)return 0;if(x>=1)return 1;let lo=0,hi=1,t=x;for(let i=0;i<24;i++){t=(lo+hi)/2;const u=1-t;(3*u*u*t*c[0]+3*u*t*t*c[2]+t*t*t<x)?lo=t:hi=t}const u=1-t;return 3*u*u*t*c[1]+3*u*t*t*c[3]+t*t*t}
const EZ=[sm,x=>x,x=>1+2.70158*(x-1)**3+1.70158*(x-1)**2,x=>x*x*x,x=>1-(1-x)**3,x=>{const n=7.5625,d=2.75;return x<1/d?n*x*x:x<2/d?n*(x-=1.5/d)*x+.75:x<2.5/d?n*(x-=2.25/d)*x+.9375:n*(x-=2.625/d)*x+.984375},x=>x<=0?0:x>=1?1:Math.pow(2,-10*x)*Math.sin((x*10-.75)*2.0943951)+1,x=>2.70158*x*x*x-1.70158*x*x,x=>Math.min(1,Math.floor(x*5)/4),x=>bz(CFG.cbz,x)];
function dm(m){return[m.videoWidth||m.naturalWidth||m.width,m.videoHeight||m.naturalHeight||m.height]}
function shape(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
function uv(m){const u=m.geometry.attributes.uv;for(let i=0;i<u.count;i++)u.setXY(i,u.getX(i)/W+.5,u.getY(i)/H+.5)}
function envTex(r){const c=document.createElement('canvas');c.width=512;c.height=256;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,512,0);if(r)['#ff3df0','#19e6ff','#fff23d','#2dff9a','#ff3df0'].forEach((k,i)=>g.addColorStop(i/4,k));else{g.addColorStop(0,'#e8e8e8');g.addColorStop(1,'#8e8e8e')}x.fillStyle=g;x.fillRect(0,0,512,256);x.fillStyle='rgba(255,255,255,.95)';x.fillRect(60,40,90,60);x.fillRect(330,70,120,40);x.fillStyle='rgba(0,0,0,.35)';x.fillRect(0,170,512,86);const tx=new THREE.CanvasTexture(c);tx.mapping=THREE.EquirectangularReflectionMapping;return pm.fromEquirectangular(tx).texture}
function tex(i){const a=W/H,c=document.createElement('canvas');c.height=1024;c.width=Math.round(1024*a);const x=c.getContext('2d'),im=imgs[i];x.imageSmoothingQuality='high';TC[i]=c;if(im){const[iw,ih]=dm(im),s=Math.max(c.width/iw,1024/ih),w=iw*s,h=ih*s;x.drawImage(im,(c.width-w)/2,(1024-h)/2,w,h)}else{const g=x.createLinearGradient(0,0,c.width,1024);g.addColorStop(0,i?'#000':'#4a4a4a');g.addColorStop(1,i?'#555':'#0a0a0a');x.fillStyle=g;x.fillRect(0,0,c.width,1024)}let ta=0;if(im){try{const d=x.getImageData(0,0,c.width,1024).data;for(let k=3;k<d.length;k+=32)if(d[k]<250){ta=1;break}}catch(e){}}else if(i&&TA[0]&&TC[0]){x.globalCompositeOperation='destination-in';x.save();x.translate(c.width,0);x.scale(-1,1);x.drawImage(TC[0],0,0,c.width,1024);x.restore();x.globalCompositeOperation='source-over';ta=1}if(!ta){x.globalCompositeOperation='destination-over';x.fillStyle='#fff';x.fillRect(0,0,c.width,1024);x.globalCompositeOperation='source-over'}TA[i]=ta;const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;if(im&&im.tagName=='VIDEO'){t.generateMipmaps=false;t.minFilter=THREE.LinearFilter}t.anisotropy=rd.capabilities.getMaxAnisotropy();return t}
function applyMat(){const[r,m,cc,ccr,h]=MATS[mat];[M.f,M.b].forEach((k,i)=>{k.alphaTest=TA[i]?.4:0;k.alphaToCoverage=!!TA[i];k.roughness=r;k.metalness=m;k.clearcoat=cc;k.clearcoatRoughness=ccr;k.envMap=h?E2:E1;k.envMapIntensity=(h?1.3:.9)*shine;k.needsUpdate=true});M.e.color.set(edge);if(LM)LM.color.set(edge)}
function build(){GEO.forEach(g=>g.dispose());root.clear();cards=[];const L=LAYS[LN[lay]],sh=shape(W,H,Math.min(W,H)*rad),T=thick,gs=new THREE.ShapeGeometry(sh,32),ge=new THREE.ExtrudeGeometry(sh,{depth:T,bevelEnabled:false,curveSegments:32});GEO=[gs,ge];uv({geometry:gs});let LT=null;if(TA[0]||TA[1]){const src=TC[TA[0]?0:1],c=document.createElement('canvas');c.width=512;c.height=Math.round(512*src.height/src.width);const x=c.getContext('2d');x.fillStyle='#000';x.fillRect(0,0,c.width,c.height);const q=document.createElement('canvas');q.width=c.width;q.height=c.height;const y=q.getContext('2d');if(!TA[0]){y.translate(c.width,0);y.scale(-1,1)}y.drawImage(src,0,0,c.width,c.height);y.globalCompositeOperation='source-in';y.setTransform(1,0,0,1,0,0);y.fillStyle='#fff';y.fillRect(0,0,c.width,c.height);x.drawImage(q,0,0);LT=new THREE.CanvasTexture(c);LM=new THREE.MeshStandardMaterial({color:edge,roughness:.4,alphaMap:LT,alphaTest:.5,side:THREE.DoubleSide});GEO.push(LM,LT)}L.forEach(()=>{const g=new THREE.Group(),f=new THREE.Mesh(gs,M.f),b=new THREE.Mesh(gs,M.b),e=new THREE.Mesh(ge,M.e);f.position.z=T/2+.001;b.position.z=-T/2-.001;b.rotation.y=Math.PI;e.position.z=-T/2;e.visible=!(TA[0]||TA[1]);g.add(f,b,e);if(LT){const n=Math.min(12,Math.max(3,Math.round(T*400)));for(let k=0;k<n;k++){const l=new THREE.Mesh(gs,LM);l.position.z=-T/2+T*k/(n-1);g.add(l)}}root.add(g);cards.push(g)});ext=(Math.max(...L.map(l=>Math.abs(l[0])))*W*2+W)*1.25}
function ang(p){if(rot%360){const tri=p<.5?p*2:2-2*p;return EZ[ez](cl((tri-.1)/.8))*Math.PI}const s=p*rot/180,k=Math.floor(s);return(k+EZ[ez](cl((s-k-.14)/.72)))*Math.PI}
function pose(tm){const p0=tm/dur,hh=H/2;cards.forEach((c,i)=>{const p=((p0-i*.1)%1+1)%1,l=LAYS[LN[lay]][i],a=ang(p)*rev,s=Math.sin(p*6.2832);let rx=0,ry=0,rz=l[3],x=l[0]*W,y=l[1];if(an.has(0))ry+=a;if(an.has(1))rx+=a;if(an.has(2)){rx+=a*.6;ry+=a*.8}if(an.has(3)){y+=s*.2;ry+=s*.35;rx+=Math.cos(p*6.2832)*.1}if(an.has(4)){const th=s*.5;rz+=th;x+=hh*Math.sin(th);y+=hh*(1-Math.cos(th));ry+=s*.15}c.scale.setScalar(1);c.position.set(x,y,l[2]);c.rotation.set(rx,ry,rz)});sweep.position.set(Math.sin(p0*6.2832)*4,2,5)}
function vup(){[0,1].forEach(i=>{const v=imgs[i];if(v&&v.tagName=='VIDEO'&&v.readyState>1&&v.currentTime!=vl[i]){vl[i]=v.currentTime;const c=TC[i],x=c.getContext('2d'),[iw,ih]=dm(v),s=Math.max(c.width/iw,c.height/ih),w=iw*s,h=ih*s;x.imageSmoothingQuality='medium';x.drawImage(v,(c.width-w)/2,(c.height-h)/2,w,h);(i?M.b:M.f).map.needsUpdate=true}})}
const cv=document.getElementById('c'),rd=new THREE.WebGLRenderer({canvas:cv,alpha:true,antialias:true});
rd.outputEncoding=THREE.sRGBEncoding;rd.setClearColor(0,0);
const sc=new THREE.Scene(),cam=new THREE.PerspectiveCamera(35,1,.1,100),root=new THREE.Group(),dl=new THREE.DirectionalLight(0xffffff,.9),sweep=new THREE.PointLight(0xffffff,.5,0),pm=new THREE.PMREMGenerator(rd);
dl.position.set(3,4,5);sc.add(root,new THREE.AmbientLight(0xffffff,.55),dl,sweep);
const E1=envTex(0),E2=envTex(1),M={f:new THREE.MeshPhysicalMaterial(),b:new THREE.MeshPhysicalMaterial(),e:new THREE.MeshStandardMaterial({color:'#e9ecf3',roughness:.4})};
let drag=0,vis=1,last=performance.now();
const ld=s=>new Promise(r=>{if(!s)return r(null);const v=s[0]=='v',m=document.createElement(v?'video':'img');if(v){m.muted=m.loop=m.playsInline=true;m.onloadeddata=()=>{m.play().catch(()=>{});r(m)}}else m.onload=()=>r(m);m.src=s[1]});
const rs=()=>{const w=cv.clientWidth,h=cv.clientHeight;if(!w||!h)return;rd.setPixelRatio(Math.min(2,devicePixelRatio));rd.setSize(w,h,false);cam.aspect=w/h;cam.updateProjectionMatrix()};
const tick=n=>{requestAnimationFrame(tick);const d=Math.min(.05,(n-last)/1000);last=n;if(!vis)return;t+=d;if(t>=dur){if(CFG.loop)t%=dur;else t=dur}if(!drag){root.rotation.x*=.92;root.rotation.y*=.92}cam.position.z=fit(cam.aspect,1.35);pose(t);vup();rd.render(sc,cam)};
Promise.all(CFG.s.map(ld)).then(m=>{imgs=m;M.f.map=tex(0);M.b.map=tex(1);applyMat();build();new ResizeObserver(rs).observe(cv);new IntersectionObserver(e=>{vis=e[0].isIntersecting}).observe(cv);rs();if(CFG.drag){cv.style.cursor='grab';cv.onpointerdown=e=>{drag=1;cv.setPointerCapture(e.pointerId);cv.style.cursor='grabbing'};cv.onpointermove=e=>{if(drag){root.rotation.y+=e.movementX*.01;root.rotation.x=Math.max(-.9,Math.min(.9,root.rotation.x+e.movementY*.01))}};cv.onpointerup=cv.onpointercancel=()=>{drag=0;cv.style.cursor='grab'}}requestAnimationFrame(tick)});
`.trim();

export async function buildEmbedHtml(
  engine: CardStageEngine,
  settings: StudioSettings,
  onProgress?: (fraction: number) => void
): Promise<string> {
  const imgs = engine.getMediaTuple();
  const fileSources = engine.getFileSources();
  const texCanvases = engine.getTextureCanvases();
  const videoCount = engine.getVideos().length;
  const sources: (0 | ['i' | 'v', string])[] = [0, 0];

  let videosDone = 0;
  for (let i = 0; i < 2; i++) {
    const m = imgs[i];
    if (!m) {
      sources[i] = 0;
    } else if (m instanceof HTMLVideoElement && fileSources[i]) {
      sources[i] = [
        'v',
        await blobToBase64(fileSources[i]!, (p) => {
          onProgress?.((videosDone + p) / Math.max(1, videoCount));
        }),
      ];
      videosDone++;
    } else if (texCanvases[i]) {
      sources[i] = ['i', texCanvases[i]!.toDataURL('image/jpeg', 0.9)];
    }
  }

  const layoutName = LAYOUT_NAMES[settings.lay] || 'Single';
  const cfg = {
    W: engine.cardW,
    H: engine.cardH,
    rot: settings.rot,
    dur: settings.dur,
    loop: settings.loop ? 1 : 0,
    rad: settings.rad,
    thick: settings.thick,
    edge: settings.edge,
    shine: settings.shine,
    rev: settings.rev,
    ez: settings.ez,
    cbz: settings.cbz,
    bg: settings.htmlSolidBg ? settings.htmlBgColor : '',
    an: settings.an,
    lay: LAYOUTS[layoutName],
    m: MATERIALS[settings.mat],
    drag: settings.htmlDrag,
    s: sources,
  };

  const title = sanitizeFileName(settings.fileName).replace(/[<>&"]/g, '');
  const code = `const CFG=${JSON.stringify(cfg)};\n${EMBED_PLAYER_SCRIPT}`;

  return (
    `<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8">` +
    `<meta name="viewport" content="width=device-width,initial-scale=1">` +
    `<title>${title}</title>` +
    `<style>html,body{margin:0;height:100%;background:${cfg.bg || 'transparent'};overflow:hidden}canvas{display:block;width:100%;height:100%;touch-action:pan-y}</style>` +
    `</head><body><canvas id="c"></canvas>\n` +
    `<script src="https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js"><\/script>\n` +
    `<script>\n${code}\n<\/script></body></html>`
  );
}

export async function buildIframeEmbedCode(
  engine: CardStageEngine,
  settings: StudioSettings
): Promise<{ code: string; hasVideo: boolean; fileName: string }> {
  const fileName = sanitizeFileName(settings.fileName);
  const ar = Math.min(2.2, Math.max(0.6, (engine.cardExt * 1.1) / (engine.cardH * 1.35))).toFixed(2);
  const maxW = Math.round(Math.min(900, Number(ar) * 620));
  const bg = settings.htmlSolidBg ? settings.htmlBgColor : 'transparent';
  const attrs = ` style="width:100%;max-width:${maxW}px;aspect-ratio:${ar};border:0;background:${bg}" allowtransparency="true" loading="lazy"></iframe>`;
  const hasVideo = engine.getVideos().length > 0;

  if (hasVideo) {
    return {
      code: `<iframe title="${fileName}" src="${fileName}.html"${attrs}`,
      hasVideo: true,
      fileName,
    };
  }

  const html = await buildEmbedHtml(engine, settings);
  const escaped = html.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
  return {
    code: `<iframe title="${fileName}" srcdoc="${escaped}"${attrs}`,
    hasVideo: false,
    fileName,
  };
}

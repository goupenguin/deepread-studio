// Two optically separate exhibits, rendered into one scissored alpha surface.
import * as T from "./three-study.js";
import {R,L,AXLE,SPAN,baseX} from "./nassau-physics.js";

const PI=Math.PI, TAU=2*PI;
function texture(w,h,draw) {
  const c=document.createElement("canvas");
  c.width=w;c.height=h;
  draw(c.getContext("2d"),w,h);
  const t=new T.CanvasTexture(c);
  t.colorSpace=T.SRGBColorSpace;
  return t;
}

// A wraparound reflection of this window, a dark ceiling, two soft boxes and
// the leather blotter. The direct lights sit on the same sides as the photograph.
function studio(photo) {
  const t=texture(1024,512,(c,w,h)=>{
    const grad=c.createLinearGradient(0,0,0,h);
    for (const [k,col] of [[0,"#100e0d"],[.24,"#172332"],[.46,"#a4bac6"],[.52,"#121a1b"],[.67,"#173333"],[1,"#031313"]])
      grad.addColorStop(k,col);
    c.fillStyle=grad;c.fillRect(0,0,w,h);
    if (photo.naturalWidth) {
      for(let j=0;j<3;j++) c.drawImage(photo,j*350,142,350,207);
    }
    for(const [x,y,a,b,color] of [[18,132,40,116,"#ffb961"],[107,74,174,69,"#fff1d0"],
      [855,120,22,158,"#9adaff"],[365,116,30,111,"#fff9f1"],[294,148,51,92,"#080504"],
      [574,86,241,13,"#ffead1"],[736,160,36,63,"#d5f3ff"],[948,72,66,109,"#fff0c8"]]) {
      c.fillStyle=color;c.fillRect(x,y,a,b);
    }
  });
  t.mapping=T.EquirectangularReflectionMapping;
  return t;
}

function rounded(w,d,r,h,bevel=.035) {
  const shape=new T.Shape(),x=w/2,z=d/2;
  shape.moveTo(-x+r,-z);shape.lineTo(x-r,-z);
  shape.quadraticCurveTo(x,-z,x,-z+r);shape.lineTo(x,z-r);
  shape.quadraticCurveTo(x,z,x-r,z);shape.lineTo(-x+r,z);
  shape.quadraticCurveTo(-x,z,-x,z-r);shape.lineTo(-x,-z+r);
  shape.quadraticCurveTo(-x,-z,-x+r,-z);
  const geo=new T.ExtrudeGeometry(shape,{depth:h,bevelEnabled:true,bevelThickness:bevel,
    bevelSize:bevel,bevelSegments:4,curveSegments:8});
  geo.rotateX(-PI/2);
  return geo;
}
function standard(color,metalness,roughness,props={}) {
  return new T.MeshStandardMaterial({color,metalness,roughness,...props});
}
function add(parent,geometry,material,x=0,y=0,z=0) {
  const obj=new T.Mesh(geometry,material);
  obj.position.set(x,y,z);parent.add(obj);return obj;
}
function cylinder(radius,height,segments=32) {
  return new T.CylinderGeometry(radius,radius,height,segments);
}
function rod(parent, material, radius, a, b) {
  const p=new T.Vector3(...a), q=new T.Vector3(...b);
  const obj=add(parent,cylinder(radius,q.distanceTo(p),16),material);
  obj.position.copy(p).lerp(q,.5);
  obj.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.sub(p).normalize());
  return obj;
}
function camera(width,height,aim,angle) {
  const cam=new T.OrthographicCamera(-width/2,width/2,height/2,-height/2,.1,40);
  cam.position.set(0,aim+Math.sin(angle)*14,Math.cos(angle)*14);
  cam.lookAt(0,aim,0);
  return cam;
}

export function createStudio(canvas,photo,prints,onLoss) {
  const options={alpha:true,antialias:true,depth:true,stencil:false,premultipliedAlpha:true,powerPreference:"high-performance"};
  const context=canvas.getContext("webgl2",options);
  if(!context)return null;
  const renderer=new T.WebGLRenderer({canvas,context,...options});
  renderer.autoClear=false;
  renderer.toneMapping=T.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.18;
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.setClearColor(0,0);
  const env=studio(photo);
  const shade=texture(256,256,c=>{
    const g=c.createRadialGradient(128,128,2,128,128,128);
    for(const [at,color] of [[0,"#000e"],[.38,"#000b"],[.65,"#0006"],[1,"#0000"]])g.addColorStop(at,color);
    c.fillStyle=g;c.fillRect(0,0,256,256);
  });
  function shadow(parent,width,depth,x,y,z,opacity) {
    const mat=new T.MeshBasicMaterial({map:shade,transparent:true,depthWrite:false,opacity,toneMapped:false});
    const obj=add(parent,new T.PlaneGeometry(width,depth),mat,x,y,z);
    obj.rotation.x=-PI/2;
    return obj;
  }
  const models=[new T.Scene(),new T.Scene()];
  const [cradle,coin]=models;
  const lamps=[];
  for(const scene of models) {
    scene.environment=env;
    const amber=new T.DirectionalLight(0xffd597,3.35);amber.position.set(-5,5,3);
    const rim=new T.DirectionalLight(0x97dfff,2.95);rim.position.set(3,3,-3);
    const fill=new T.HemisphereLight(0xf3f9ff,0x496d68,.88);
    scene.add(amber,rim,fill);
    lamps.push(amber);
  }
  const cams=[camera(SPAN,SPAN/1.86,1.55,.295),camera(3.58,3.58,.87,.495)];
  const brass=standard(0xedb360,.92,.22);
  const dark=standard(0x1a2226,.66,.31);
  const chrome=standard(0xe4e9ef,.96,.116,{envMapIntensity:1.95});
  const copper=standard(0xbe7634,.91,.28);
  const cord=standard(0xc8b890,.69,.4);
  const leather=standard(0x113032,.26,.53);
  const dots=standard(0xffd79e,.87,.225);
  const housing=new T.Group();cradle.add(housing);
  shadow(cradle,7.65,3.38,.2,-.015,-.03,.96);
  for(const x of [-1.84,0,1.84])shadow(cradle,3.72,2.74,x,-.01,.02,.85);
  for(const x of [-2.35,2.35])for(const z of [-.66,.66]){
    add(housing,cylinder(.164,.1),dark,x,.066,z);
    add(housing,cylinder(.154,.047),brass,x,.098,z);
  }
  add(housing,rounded(5.84,1.95,.22,.16,.061),dark,0,.105);
  add(housing,rounded(5.88,1.99,.22,.02,.025),brass,0,.236);
  add(housing,rounded(5.76,1.86,.21,.075,.048),dark,0,.26);
  add(housing,rounded(5.37,1.64,.14,.027,.012),brass,0,.372);
  add(housing,rounded(5.285,1.556,.12,.018,.015),leather,0,.396);
  // The front engraving is on a separate recessed strip, below the rolling shadows.
  const placard=texture(768,86,(c,w,h)=>{
    c.fillStyle="#201d17";c.fillRect(0,0,w,h);
    c.lineWidth=4;c.strokeStyle="#be995e";c.strokeRect(4,4,w-8,h-8);
    c.fillStyle="#f9dba4";c.font="bold 53px Georgia";c.textBaseline="middle";c.textAlign="center";
    c.fillText("N A S S A U    •    V I I",w/2,46);
  });
  add(housing,new T.PlaneGeometry(1.78,.18),standard(0xffffff,.23,.36,{map:placard}),0,.211,1.043);
  for(const x of [-2.41,2.41])for(const z of [-.67,.67]){
    for(const [r,h,y,mat] of [[.188,.09,.443,brass],[.147,.12,.506,dark],[.14,.035,.578,dots],
      [.092,2.38,1.768,brass],[.115,.057,2.936,dark],[.102,.061,2.993,brass]]){
      add(housing,cylinder(r,h),mat,x,y,z);
    }
    add(housing,new T.SphereGeometry(.108,24,16),brass,x,AXLE,z);
    add(housing,new T.SphereGeometry(.065,20,14),dark,x,AXLE,z+.061*Math.sign(z));
    add(housing,new T.SphereGeometry(.037,20,14),dots,x,AXLE,z+.104*Math.sign(z));
  }
  for(const z of [-.67,.67]){
    rod(housing,brass,.068,[-2.41,AXLE,z],[2.41,AXLE,z]);
    rod(housing,dots,.012,[-2.37,AXLE+.060,z],[2.37,AXLE+.060,z]);
  }
  const bobs=[],shadows=[];
  const orb=new T.SphereGeometry(R,64,40);
  for(let i=0;i<5;i++) {
    const x=baseX(i), pivot=new T.Group();
    pivot.position.set(x,AXLE,0);
    cradle.add(pivot);bobs.push(pivot);
    shadows.push(shadow(cradle,1.35,1.27,x,.431,.03,.9));
    add(pivot,orb,chrome,0,-L,0);
    add(pivot,cylinder(.061,.084),brass,0,-L+R,0);
    add(pivot,new T.TorusGeometry(.044,.015,8,24),brass,0,-L+R+.06,0);
    for(const z of [-.67,.67]){
      add(housing,cylinder(.099,.099),dark,x,AXLE,z).rotation.z=PI/2;
      add(housing,cylinder(.101,.031),dots,x,AXLE,z).rotation.z=PI/2;
      rod(pivot,cord,.009,[0,-.035,z],[0,-L+R+.064,0]);
    }
  }
  const disc=new T.Group();
  coin.add(disc);
  add(disc,cylinder(.976,.143,128),copper).rotation.x=PI/2;
  // A single instanced draw for 144 individual ridges cut into the rim.
  const milled=new T.InstancedMesh(new T.BoxGeometry(.023,.036,.102),brass,144);
  const tmp=new T.Object3D();
  for(let i=0;i<144;i++){
    const a=i*TAU/144;
    tmp.rotation.z=a;tmp.position.set(.975*Math.cos(a),.975*Math.sin(a),0);
    tmp.updateMatrix();milled.setMatrixAt(i,tmp.matrix);
  }
  disc.add(milled);
  const faces=prints.map(pic=>{
    const t=new T.CanvasTexture(pic);
    t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());t.colorSpace=T.SRGBColorSpace;return t;
  });
  faces.forEach((map,i)=>{
    const sign=i===1?-1:1;
    const face=standard(0xffffff,.53,.34,{map,bumpMap:map,bumpScale:.018,envMapIntensity:1.12});
    add(disc,new T.CircleGeometry(.95,128),face,0,0,.078*sign).rotation.x=i*PI;
    for(const [size,wire,mat] of [[.953,.036,brass],[.891,.009,dots],[.686,.012,copper],[.671,.005,dots]]) {
      add(disc,new T.TorusGeometry(size,wire,8,128),mat,0,0,sign*.076);
    }
  });
  const pool=shadow(coin,3.5,3.36,.08,0,0,1);
  let lit,views=[],disposed=false;
  const lost=e=>{e.preventDefault();if(!disposed)onLoss();};
  canvas.addEventListener("webglcontextlost",lost);
  function draw(index){
    const v=views[index];
    renderer.setViewport(v.x,v.y,v.w,v.h);
    renderer.setScissor(v.x,v.y,v.w,v.h);
    renderer.clearDepth();
    renderer.render(models[index],cams[index]);
  }
  return {
    resize(width,height,rects){
      renderer.setSize(width,height,false);
      views=rects.map(({x,y,w,h})=>({x,y:height-y-h,w,h}));
      cams[1].top=3.58*(views[1].h/views[1].w-.5);
      cams[1].updateProjectionMatrix();
    },
    paint(machine,token,warm) {
      if(disposed||!views.length||context.isContextLost())return;
      if(lit!==warm){
        lit=warm;
        lamps.forEach(l=>{l.intensity=lit?3.35:.25;});
        models.forEach(s=>{s.environmentIntensity=lit?1.22:.52;});
        chrome.envMapIntensity=lit?2.2:1.1;
      }
      machine.balls.forEach(({a,x},i)=>{
        bobs[i].rotation.z=a;
        shadows[i].position.x=x+L*Math.sin(a);
        shadows[i].material.opacity=.92/(1+8*(1-Math.cos(a)));
      });
      // Disc plane is XY, with local Z through the faces. Its lowest point
      // remains on the felt as it leans, even when stopped edge-on.
      const pitch=token.pitch-PI/2;
      disc.rotation.set(pitch,token.lean,token.azimuth,"XYZ");
      const up=Math.abs(Math.sin(pitch)*Math.cos(token.lean));
      const contact=Math.sqrt(Math.max(0,1-up*up))+.098*up;
      disc.position.set(0,Math.max(contact,.098+2.47*token.height),0);
      pool.material.opacity=.96-.72*token.height;
      pool.scale.setScalar(1+.25*token.height);
      renderer.setScissorTest(false);
      renderer.clear(true,true,true);
      renderer.setScissorTest(true);
      draw(0);draw(1);
    },
    destroy(){
      if(disposed)return;
      disposed=true;
      canvas.removeEventListener("webglcontextlost",lost);
      const resources=new Set([env,shade,placard,...faces]);
      for(const scene of models)scene.traverse(child=>{
        if(child.geometry)resources.add(child.geometry);
        if(child.material)resources.add(child.material);
        if(child.isInstancedMesh)child.dispose();
      });
      resources.forEach(resource=>resource.dispose());
      renderer.dispose();
      renderer.forceContextLoss();
    }
  };
}

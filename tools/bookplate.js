/* Original-print inspection. A single height-field draw; paper and foil share UVs. */
(() => {
  "use strict";
  const root = new URL(".", document.currentScript.src);
  const url = path => new URL(path, root).href;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const books = [
    { id: "abyss", title: "百亿深渊", city: "TOKYO", count: 24, unit: "集", prefix: "", contents: "bookshelf.html" },
    { id: "homeplate", title: "本垒失守", city: "LOS ANGELES", count: 8, unit: "章", prefix: "mizuhara/", contents: "mizuhara/index.html" }
  ];

  // The cover image stays original. Illustration gets the depth tilt, while
  // the title and small type bands stay on their printed plane so fine strokes
  // never shear or turn into a doubled ghost during inspection.
  const vertex = `#version 300 es
  precision highp float;
  uniform sampler2D relief;
  uniform vec2 pose;
  out vec2 uv;
  out float z;
  float printedBand(vec2 p, vec4 r) {
    vec2 lo=smoothstep(r.xy,r.xy+vec2(.014),p);
    vec2 hi=1.-smoothstep(r.zw-vec2(.014),r.zw,p);
    return lo.x*lo.y*hi.x*hi.y;
  }
  void main() {
    int id=gl_VertexID;
    uv=vec2(float(id%129)/128.,float(id/129)/160.);
    float rim=min(min(uv.x,1.-uv.x),min(uv.y,1.-uv.y));
    float fixedTop=smoothstep(.01,.08,uv.y-.046);
    float figure=1.-smoothstep(.60,.655,uv.y);
    float locked=max(max(printedBand(uv,vec4(.03,.02,.36,.09)),printedBand(uv,vec4(.59,.02,.97,.19))),
                     max(printedBand(uv,vec4(.18,.65,.84,.72)),max(printedBand(uv,vec4(.08,.71,.93,.87)),
                     printedBand(uv,vec4(.08,.87,.93,.985)))));
    float ink=smoothstep(.0,.055,rim)*fixedTop*figure*(1.-locked);
    // A filtered reference plane prevents thin objects tearing at depth discontinuities.
    z=textureLod(relief,uv,4.4).r;
    vec2 offset=(z-.40)*ink*pose*vec2(.018,.014);
    vec2 p=uv+offset;
    gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);
  }`;
  const fragment = `#version 300 es
  precision highp float;
  uniform sampler2D printTex;
  uniform vec2 pose;
  uniform float edition;
  in vec2 uv;
  in float z;
  out vec4 color;
  void main() {
    vec3 ink=texture(printTex,uv).rgb;
    float lum=dot(ink,vec3(.25,.64,.11));
    float tilt=min(1.,length(pose));
    vec2 p=uv-.5;
    // Reflected studio strip, directional varnish and a fine embossed line screen.
    float lane=p.x*.84+p.y*.47-.57*pose.x-.31*pose.y;
    float strip=exp2(-lane*lane*48.);
    float tight=exp2(-lane*lane*700.);
    vec2 d=p*vec2(.9,1.15)-.48*pose;
    float lamp=exp2(-dot(d,d)*14.);
    float ridges=sin(6.2831853*(150.*p.x+103.*p.y+1.8*sin(p.y*10.)));
    float grad=length(vec2(dFdx(lum),dFdy(lum)))*9.;
    float metallic=clamp(.15+.6*lum+grad*.65+abs(ink.r-ink.b)*.35,.0,1.);
    vec3 prism=.52+.48*cos(vec3(.15,2.25,4.35)+
       (uv.x*2.1+uv.y*2.65+pose.x*.84-pose.y*.48+z*.47)*6.2831853);
    vec3 gold=mix(vec3(1.,.79,.47),vec3(.68,.87,1.),edition);
    vec3 film=mix(gold,prism,.64)*(.28+.045*ridges);
    vec3 spec=(film*strip+gold*(.16*tight+.18*lamp))*metallic;
    float shade=clamp(.035*dot(p,pose),-.025,.025);
    color=vec4(ink*(1.+shade)+(1.-ink*.68)*spec*smoothstep(0.,.7,tilt),1.);
  }`;

  function reliefRenderer(canvas, artwork, depth, volume) {
    const gl = canvas.getContext("webgl2",{alpha:false,depth:false,stencil:false,antialias:false,preserveDrawingBuffer:false});
    if (!gl) return null;
    let program;
    const textures = [];
    function release() {
      textures.forEach(tex=>gl.deleteTexture(tex));
      if (program) gl.deleteProgram(program);
      gl.deleteBuffer(indices);
    }
    const indices = gl.createBuffer();
    try {
      program = gl.createProgram();
      for (const [kind,code] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader,code);
        gl.compileShader(shader);
        gl.attachShader(program,shader);
        gl.deleteShader(shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      const cells = new Uint16Array(128*160*6);
      for (let y=0,i=0; y<160; y++) for (let x=0; x<128; x++) {
        const v=y*129+x;
        cells[i++]=v; cells[i++]=v+129; cells[i++]=v+1;
        cells[i++]=v+1; cells[i++]=v+129; cells[i++]=v+130;
      }
      gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,cells,gl.STATIC_DRAW);
      for (const [unit,source,name] of [[0,artwork,"printTex"],[1,depth,"relief"]]) {
        const tex = gl.createTexture();
        textures.push(tex);
        gl.activeTexture(gl.TEXTURE0+unit);
        gl.bindTexture(gl.TEXTURE_2D,tex);
        gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.uniform1i(gl.getUniformLocation(program,name),unit);
      }
      const target=gl.getUniformLocation(program,"pose");
      gl.uniform1f(gl.getUniformLocation(program,"edition"),volume-1);
      const maxSize=Math.min(3840,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE));
      return {
        resize(w,h,zoom) {
          const scale=Math.min(maxSize/h, Math.max(1,devicePixelRatio)*zoom);
          const width=Math.round(w*scale), height=Math.round(h*scale);
          if (canvas.width===width && canvas.height===height) return;
          canvas.width=width;
          canvas.height=height;
          gl.viewport(0,0,width,height);
        },
        draw(x,y) {
          gl.uniform2f(target,x,y);
          gl.drawElements(gl.TRIANGLES,cells.length,gl.UNSIGNED_SHORT,0);
        },
        release
      };
    } catch (error) {
      release();
      console.warn("Cover depth unavailable",error);
      return null;
    }
  }

  const style=document.createElement("link");
  style.rel="stylesheet";
  style.href=url("bookplate.css");
  const sheetReady=new Promise(resolve=>{
    style.onload=()=>resolve(true);
    style.onerror=()=>resolve(false);
  });
  document.head.append(style);

  function medallion(second) {
    const paths=[];
    for (let row=0;row<4;row++) {
      let path="";
      for(let i=0;i<=720;i++) {
        const t=i*Math.PI/360;
        const r=71+row*5+(8-row)*Math.cos((second?16:24)*t+row*.92);
        path+=(i?"L":"M")+(100+r*Math.cos(t)).toFixed(2)+" "+(100+r*Math.sin(t)).toFixed(2);
      }
      paths.push('<path d="'+path+'Z"/>');
    }
    const ticks=Array.from({length:72},(_,i)=>'<path transform="rotate('+i*5+' 100 100)" d="M100 3v'+(i%6===0?7:3)+'"/>').join("");
    return '<svg class="bp-seal" viewBox="0 0 200 200" fill="none" stroke="currentColor" stroke-width=".65" aria-hidden="true">'+
      paths.join("")+ticks+'<circle cx="100" cy="100" r="98"/><circle cx="100" cy="100" r="62"/>'+
      '<circle cx="100" cy="100" r="58" stroke-dasharray=".7 1.8"/></svg>';
  }

  let active=null;
  async function open(volume, opener) {
    if (active || document.querySelector("dialog[open]") || document.body.classList.contains("is-unbinding")) return;
    const book=books[volume-1];
    if (!book) return;
    const original=url("assets/book_cover_"+book.id+".png");
    const modal=document.createElement("dialog");
    active=modal;
    if (!await sheetReady) {
      active=null;
      location.assign(original);
      return;
    }
    if (!opener.isConnected || opener.hidden || document.querySelector("dialog[open]")) {
      active=null;
      return;
    }
    const pinKey="dr-cover-pin-b"+volume;
    const autoKey=(volume===2?"b2-":"")+"mag-last-read-v2";
    const current=document.body.dataset.epKey;
    function valid(key) {
      try {
        const pos=JSON.parse(localStorage.getItem(key));
        const n=/^ep(\d\d)$/.exec(pos?.epKey);
        if(n && +n[1]>0 && +n[1]<=book.count && Number.isFinite(pos.pct) && pos.pct>=0 && pos.pct<=100) return pos;
      } catch (_) {}
    }
    let pin=valid(pinKey), saved=pin||valid(autoKey);
    modal.id="bookplate";
    modal.setAttribute("aria-label",book.title+" · 封面书签");
    modal.dataset.edition=book.id;
    modal.innerHTML=`
      <header class="bp-mast"><span>EX LIBRIS　/　0${volume}</span><span class="bp-name">${book.title}　·　封面书签</span>
        <button class="bp-close" aria-label="收起书签" autofocus>×</button></header>
      <div class="bp-field">
        <div class="bp-size"><div class="bp-lift">
          <div class="bp-slab" tabindex="0" role="group" aria-label="拖动倾斜，双击放大，方向键转动，空格翻面">
            <div class="bp-front">
              <div class="bp-ink"><img alt="《${book.title}》原封面" draggable="false"><canvas aria-hidden="true"></canvas></div>
            </div>
            <div class="bp-back" aria-hidden="true">
              <div class="bp-sign">天价赌局</div><div class="bp-serial">PRIVATE ARCHIVE　·　VOL. 0${volume}</div>
              <div class="bp-center">${medallion(volume===2)}<span></span></div>
              <strong>${book.title}</strong>
              <div class="bp-place"></div>
              <div class="bp-city">${book.city}</div>
            </div>
          </div>
        </div></div>
      </div>
      <footer class="bp-controls">
        <div class="bp-tip" role="status"></div>
        <div class="bp-tools">
          <button class="bp-flip">翻到背面</button>
          <button class="bp-zoom" aria-pressed="false">放大</button>
          <button class="bp-flat" aria-pressed="false">原图</button>
          <button class="bp-pin" ${current?"":"hidden"}>夹在此页</button>
          <a class="bp-go"></a>
        </div>
      </footer>`;
    const pick=sel=>modal.querySelector(".bp-"+sel);
    const field=pick("field"), slab=pick("slab"), lift=pick("lift"), face=pick("front");
    const back=pick("back"), ink=pick("ink"), photo=ink.querySelector("img");
    const canvas=ink.querySelector("canvas"), tip=pick("tip"), go=pick("go");
    const zoomButton=pick("zoom"), flatButton=pick("flat"), flipButton=pick("flip");
    const simplified=navigator.connection?.saveData || navigator.deviceMemory<=2;
    let reversed=false, flat=!!simplified, zoom=1, panX=0, panY=0, x=0, y=0, tx=0,ty=0;
    let vx=0,vy=0,raf=0,last=0,renderer=null,loading=false,bounds,fw,fh,cw,ch,autoUntil=0;
    const pointers=new Map();
    const hint=()=>tip.textContent=zoom>1?"拖动查看细节 · 双击还原":
      reversed?"书签保存在这台设备上":flat?"原封面 · 双击放大":"轻移或拖动看反光 · 双击放大";
    function updatePlace() {
      const number=saved?Number(saved.epKey.slice(2)):0;
      pick("center").querySelector("span").textContent=number?String(number).padStart(2,"0"):volume===1?"I":"II";
      pick("place").textContent=saved?(pin?"书签":"上次读到")+"　·　第 "+number+" "+book.unit+"　"+Math.round(saved.pct)+"%":
        "全 "+book.count+" "+book.unit;
      go.textContent=pin?"回到书签":saved?"继续阅读":"翻开阅读";
      go.href=url(saved ? book.prefix+saved.epKey+".html"+(pin?"?bookmark=1":"?resume=1") : book.contents);
    }
    updatePlace();
    pick("pin").onclick=()=>{
      if (!current || !window.DeepReadJourney) return;
      const point=window.DeepReadJourney.place();
      point.epKey=current;
      point.pct=clamp(Math.round(point.y/Math.max(1,point.range)*100),0,100);
      try { localStorage.setItem(pinKey,JSON.stringify(point)); }
      catch (_) { tip.textContent="浏览器暂时不能保存书签";return; }
      saved=pin=point;
      updatePlace();
      if (!reversed) flip();
      tip.textContent="已夹在第 "+Number(current.slice(2))+" "+book.unit+" · "+point.pct+"%";
    };
    go.addEventListener("click",event=>{
      if (event.ctrlKey||event.metaKey||event.altKey||event.shiftKey) return;
      if (pin && current===pin.epKey && window.DeepReadJourney) {
        event.preventDefault();
        close();
        document.getElementById("bookmarksClose")?.click();
        window.DeepReadJourney.restore(pin);
      } else if (opener.closest(".title-choices") && !pin) {
        event.preventDefault();
        close();
        document.getElementById("shelfAction").click();
      }
    });

    // Track the untransformed print bounds. There are no layout reads in the paint loop.
    function measure() {
      bounds=pick("size").getBoundingClientRect();
      fw=field.clientWidth;fh=field.clientHeight;
      cw=ink.clientWidth;ch=ink.clientHeight;
      if (!cw || !ch) return;
      renderer?.resize(cw,ch,zoom);
      paint();
    }
    function paint() {
      panX=clamp(panX,-Math.max(0,(bounds.width*zoom-fw)/2),Math.max(0,(bounds.width*zoom-fw)/2));
      panY=clamp(panY,-Math.max(0,(bounds.height*zoom-fh)/2),Math.max(0,(bounds.height*zoom-fh)/2));
      lift.style.transform="translate3d("+panX+"px,"+panY+"px,0) scale("+zoom+")";
      const rx=reduce.matches?0:-y*11, ry=reduce.matches?0:x*15;
      lift.style.setProperty("--pitch",rx+"deg");
      lift.style.setProperty("--yaw",ry+"deg");
      if (!flat&&!reversed&&zoom===1) {
        if (renderer) renderer.draw(x,y);
        else {
          ink.style.setProperty("--shine-x",50+41*x+"%");
          ink.style.setProperty("--shine-y",50+41*y+"%");
          ink.style.setProperty("--shine-k",String(Math.min(1,Math.hypot(x,y))));
        }
      }
    }
    async function enhance() {
      if (renderer||loading||flat||!modal.open) return;
      loading=true;
      const depth=new Image();
      depth.src=url("assets/study/"+book.id+".depth.webp");
      try {
        await Promise.all([depth.decode(),photo.decode()]);
        if (!modal.open || flat) return;
        renderer=reliefRenderer(canvas,photo,depth,volume);
        if (renderer) {
          measure();
          ink.classList.add("bp-ready");
          if (!reduce.matches && !pointers.size && !tx && !ty && zoom===1 && !reversed) {
            autoUntil=performance.now()+1950;wake();
          }
        }
      } catch (_) { /* A local file or unavailable GL keeps the original print and varnish. */ }
      finally { loading=false; }
    }
    function frame(now) {
      raf=0;
      if (!modal.open||document.hidden) return;
      const dt=Math.min(.05,(now-last)/1000 || .016);
      last=now;
      if (autoUntil) {
        const t=clamp(1-(autoUntil-now)/1950,0,1);
        tx=Math.sin(2*Math.PI*t)*Math.sin(Math.PI*t)*.58;
        ty=-Math.sin(Math.PI*t)*.16;
        if (t===1) autoUntil=tx=ty=0;
      }
      const w=21, decay=Math.exp(-w*dt);
      const dx=x-tx, dy=y-ty, ax=vx+w*dx, ay=vy+w*dy;
      x=tx+(dx+ax*dt)*decay; y=ty+(dy+ay*dt)*decay;
      vx=(vx-w*ax*dt)*decay;vy=(vy-w*ay*dt)*decay;
      const settled=!autoUntil && Math.abs(vx)+Math.abs(vy)+Math.abs(x-tx)+Math.abs(y-ty)<.003;
      if(settled){x=tx;y=ty;vx=vy=0;}
      paint();
      if(!settled) raf=requestAnimationFrame(frame);
    }
    function wake() {
      if (raf||document.hidden||!modal.open) return;
      if (reduce.matches) { x=tx;y=ty;paint();return; }
      last=performance.now();raf=requestAnimationFrame(frame);
    }
    function rest() {
      autoUntil=tx=ty=x=y=vx=vy=0;
      cancelAnimationFrame(raf);raf=0;
    }
    function aim(px,py) {
      if (flat||zoom>1) return;
      autoUntil=0;
      tx=clamp(2*(px-bounds.left)/bounds.width-1,-1,1);
      ty=clamp(2*(py-bounds.top)/bounds.height-1,-1,1);
      wake();
    }
    function center() {autoUntil=tx=ty=0;wake();}
    function showZoom(level) {
      rest();zoom=clamp(level,1,3.2);
      if (zoom<1.035) zoom=1;
      modal.classList.toggle("bp-zoomed",zoom>1);
      zoomButton.setAttribute("aria-pressed",String(zoom>1));
      zoomButton.textContent=zoom>1?"还原":"放大";
      // The original bitmap is the sharpest version for reading under the loupe.
      if (zoom===1) { panX=panY=0;measure(); }
      else paint();
      hint();
    }
    function magnify() {showZoom(zoom===1?2.15:1);}
    function flip() {
      reversed=!reversed;
      showZoom(1);
      modal.classList.toggle("bp-reverse",reversed);
      face.setAttribute("aria-hidden",String(reversed));
      back.setAttribute("aria-hidden",String(!reversed));
      flipButton.textContent=reversed?"翻到正面":"翻到背面";
      flatButton.disabled=reversed;
      hint();
    }
    function setFlat() {
      rest();
      modal.classList.toggle("bp-original",flat);
      flatButton.setAttribute("aria-pressed",String(flat));
      flatButton.textContent=flat?"立体":"原图";
      if (!flat) enhance();
      paint();hint();
    }
    function close() { if (modal.open) modal.close(); }
    function suspend() {
      rest();pointers.clear();
      if (modal.open&&!document.hidden) {measure();enhance();}
    }
    canvas.addEventListener("webglcontextlost",e=>{e.preventDefault();renderer=null;ink.classList.remove("bp-ready");});
    canvas.addEventListener("webglcontextrestored",enhance);
    photo.onerror=()=>{tip.textContent="封面暂未加载，点此重试";tip.onclick=()=>{photo.src=original;enhance();};};
    photo.onload=()=>{tip.onclick=null;hint();};
    photo.src=original;
    pick("close").onclick=close;
    flipButton.onclick=flip;
    zoomButton.onclick=magnify;
    flatButton.onclick=()=>{flat=!flat;setFlat();};
    let pinch=0, startZoom=1, previousTap;
    const separation=()=>{
      const [a,b]=pointers.values();
      return Math.max(1,Math.hypot(a.x-b.x,a.y-b.y));
    };
    slab.onpointerdown=e=>{
      if(e.button!==0) return;
      slab.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY,start:performance.now(),travel:0});
      if(pointers.size===2){pinch=separation();startZoom=zoom;previousTap=null;}
      else aim(e.clientX,e.clientY);
    };
    slab.onpointermove=e=>{
      const p=pointers.get(e.pointerId);
      if(p) {
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        p.travel+=Math.hypot(dx,dy);p.x=e.clientX;p.y=e.clientY;
        if (pointers.size===2) {showZoom(startZoom*separation()/pinch);return;}
        if(zoom>1) {panX+=dx;panY+=dy;paint();return;}
      }
      if(p||e.pointerType==="mouse") aim(e.clientX,e.clientY);
    };
    slab.onpointerleave=()=>{if(!pointers.size)center();};
    function end(e) {
      const p=pointers.get(e.pointerId);
      if(!p) return;
      if(e.type==="pointerup" && p.travel<7 && !pinch && performance.now()-p.start<300) {
        if(previousTap && p.start-previousTap.start<350 && Math.hypot(p.x-previousTap.x,p.y-previousTap.y)<36) {
          magnify();previousTap=null;
        } else previousTap=p;
      }
      pointers.delete(e.pointerId);
      if(!pointers.size) {pinch=0;center();}
    }
    slab.onpointerup=slab.onpointercancel=slab.onlostpointercapture=end;
    field.addEventListener("click",e=>{if(e.target===field && zoom===1) close();});
    field.addEventListener("wheel",e=>{
      e.preventDefault();
      showZoom(zoom*Math.exp(-e.deltaY*.002));
    },{passive:false});
    modal.onkeydown=e=>{
      e.stopPropagation();
      if (e.key==="Escape" && zoom>1) {e.preventDefault();showZoom(1);return;}
      if(e.key===" " && e.target===slab){e.preventDefault();flip();return;}
      if(e.key==="+"||e.key==="="||e.key==="-"){e.preventDefault();showZoom(zoom+(e.key==="-"?-.4:.4));return;}
      const delta=({ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]})[e.key];
      if(!delta) return;
      e.preventDefault();
      if(zoom>1){panX-=delta[0]*42;panY-=delta[1]*42;paint();}
      else if(!flat){autoUntil=0;tx=clamp(tx+delta[0]*.35,-1,1);ty=clamp(ty+delta[1]*.35,-1,1);wake();}
    };
    modal.oncancel=()=>{ /* Native Escape closes this layer only. */ };
    modal.onclose=()=>{
      rest();
      resize.disconnect();
      document.removeEventListener("visibilitychange",suspend);
      reduce.removeEventListener("change",suspend);
      window.removeEventListener("pagehide",close);
      renderer?.release();
      canvas.width=canvas.height=1;
      modal.remove();
      active=null;
      document.dispatchEvent(new CustomEvent("study-gallery",{detail:false}));
      if(opener.isConnected) opener.focus({preventScroll:true});
    };
    const resize=new ResizeObserver(measure);
    document.body.append(modal);
    modal.showModal();
    document.dispatchEvent(new CustomEvent("study-gallery",{detail:true}));
    document.addEventListener("visibilitychange",suspend);
    window.addEventListener("pagehide",close);
    reduce.addEventListener("change",suspend);
    resize.observe(field);
    measure();
    setFlat();
  }
  window.Bookplate={open};
  const trigger=document.querySelector(".title-choices #inspectCover");
  trigger?.addEventListener("click",()=>open(Number(trigger.dataset.volume),trigger));
})();

/* Two curved sheets share one depth buffer. Keep the 2D backing as the table
 * shadow, and let it take over the whole hand on browsers without WebGL 2. */
(() => {
  "use strict";
  const vert=`#version 300 es
  precision highp float;
  layout(location=0) in vec3 projected;
  layout(location=1) in vec3 printData;
  out vec2 uv;
  out float bend;
  void main() {
    vec2 p=projected.xy/vec2(480.,350.);
    float w=projected.z;
    // Projection depth runs from 35 to 1400. Perspective-correct UVs are
    // important at the narrow, almost edge-on band just before the reveal.
    gl_Position=vec4((p.x-1.)*w,(1.-p.y)*w,(1435.*w-98000.)/1365.,w);
    uv=printData.xy/vec2(600.,840.);
    bend=printData.z;
  }`;
  const frag=`#version 300 es
  precision highp float;
  uniform sampler2D frontPrint,backPrint;
  uniform float lift,sheet,dim;
  in vec2 uv;
  in float bend;
  out vec4 result;
  void main() {
    vec2 mm=uv*vec2(300.,420.);
    vec2 border=abs(mm-vec2(150.,210.))-vec2(134.,194.);
    float rim=16.-(length(max(border,0.))+min(max(border.x,border.y),0.));
    if(rim<0.)discard;
    vec4 face=texture(frontPrint,uv),back=texture(backPrint,uv);
    vec4 paper=gl_FrontFacing?back:face;
    if(paper.a<.09)discard;
    vec3 light=mix(vec3(1.,.856,.60),vec3(.62,.80,1.),dim);
    float slope=abs(sin(bend));
    float reflected=exp2(-pow(abs(bend-.74-.14*uv.x),2.)*23.);
    vec3 color=paper.rgb;
    if (gl_FrontFacing) {
      float foil=smoothstep(.04,.45,paper.r-paper.b+.18*paper.r);
      float gloss=lift*(.055*slope+reflected*(.104+.24*foil));
      color*=1.-dim*.23-(1.-sheet)*.21*(1.-smoothstep(.785,.819,uv.x));
      color+=light*gloss;
    } else {
      float cavity=smoothstep(75.,176.,mm.y);
      float shadow=sheet*.30*smoothstep(47.,64.,mm.x)*lift;
      float ambient=clamp(.53+.56*lift-.08*dim,.44,1.);
      color*=ambient*(1.-.92*cavity)*(1.-shadow);
      color+=light*(.055*reflected+.045*slope)*(1.-cavity);
      color*=mix(vec3(1.,.989,.96),vec3(.885,.94,1.),dim);
    }
    float edge=1.-smoothstep(.28,1.28,rim);
    color=mix(color,mix(vec3(.84,.71,.52),vec3(1.,.96,.83),slope),edge*(.48+.46*lift));
    result=vec4(color,1.);
  }`;

  function create(shadow,onLost) {
    const surface=document.createElement("canvas");
    const gl=surface.getContext("webgl2",{antialias:true,depth:true,alpha:true,stencil:false,
      preserveDrawingBuffer:true,powerPreference:"high-performance"});
    if(!gl)return null;
    const program=gl.createProgram();
    try {
      for(const [type,source] of [[gl.VERTEX_SHADER,vert],[gl.FRAGMENT_SHADER,frag]]) {
        const s=gl.createShader(type);
        gl.shaderSource(s,source);gl.compileShader(s);gl.attachShader(program,s);gl.deleteShader(s);
      }
      gl.linkProgram(program);
      if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
    } catch(error) {
      gl.deleteProgram(program);gl.getExtension("WEBGL_lose_context")?.loseContext();
      console.warn("Squeeze shader unavailable",error);return null;
    }
    gl.useProgram(program);
    const cols=18,rows=64;
    const vertices=new Float32Array((cols+1)*(rows+1)*6);
    const indices=new Uint16Array(cols*rows*6);
    for(let x=0,k=0;x<cols;x++)for(let y=0;y<rows;y++){
      const a=x*(rows+1)+y,b=a+rows+1;
      indices[k++]=a;indices[k++]=b;indices[k++]=b+1;
      indices[k++]=a;indices[k++]=b+1;indices[k++]=a+1;
    }
    const ib=gl.createBuffer();
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,ib);
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,indices,gl.STATIC_DRAW);
    const vb=gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER,vb);
    gl.bufferData(gl.ARRAY_BUFFER,vertices.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<2;i++) {
      gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,3,gl.FLOAT,false,24,12*i);
    }
    gl.enable(gl.DEPTH_TEST);
    gl.depthFunc(gl.LEQUAL);
    gl.clearColor(0,0,0,0);
    const anisotropy=gl.getExtension("EXT_texture_filter_anisotropic");
    const maxAniso=anisotropy?Math.min(8,gl.getParameter(anisotropy.MAX_TEXTURE_MAX_ANISOTROPY_EXT)):1;
    const names=["lift","sheet","dim","frontPrint","backPrint"];
    const u=Object.fromEntries(names.map(key=>[key,gl.getUniformLocation(program,key)]));
    gl.uniform1i(u.backPrint,0);
    const tex=[],sources=[];
    function upload(unit,source) {
      if(sources[unit]===source)return;
      gl.activeTexture(gl.TEXTURE0+unit);
      gl.bindTexture(gl.TEXTURE_2D,tex[unit] ||= gl.createTexture());
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      if(anisotropy)gl.texParameterf(gl.TEXTURE_2D,anisotropy.TEXTURE_MAX_ANISOTROPY_EXT,maxAniso);
      gl.generateMipmap(gl.TEXTURE_2D);
      sources[unit]=source;
    }
    function draw(grid,top) {
      let i=0;
      for(const column of grid)for(const p of column) {
        vertices[i++]=p.sx;vertices[i++]=p.sy;vertices[i++]=p.depth;
        vertices[i++]=p.u2x;vertices[i++]=p.v2x;vertices[i++]=p.alpha;
      }
      gl.bufferSubData(gl.ARRAY_BUFFER,0,vertices);
      gl.uniform1i(u.frontPrint,top?1:2);
      gl.uniform1f(u.sheet,top?1:0);
      gl.drawElements(gl.TRIANGLES,indices.length,gl.UNSIGNED_SHORT,0);
    }
    function size() {
      const screen=Math.min(.94*innerWidth,innerHeight<=480?360:Math.max(600,innerHeight*.55));
      const width=Math.round(Math.min(1920,Math.max(960,screen*devicePixelRatio*1.35)));
      if(surface.width!==width) {
        surface.width=width;surface.height=Math.round(width*700/960);
        gl.viewport(0,0,width,surface.height);
      }
    }
    surface.setAttribute("aria-hidden","true");
    surface.dataset.renderer="webgl2";
    shadow.id="squeezeShadows";surface.id="squeezeLens";shadow.after(surface);
    surface.addEventListener("webglcontextlost",()=>{
      surface.remove();shadow.id="squeezeLens";onLost();
    },{once:true});
    return {
      cols,rows,
      paint(round,back,grids,lift,dim){
        size();
        gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
        upload(0,back);upload(1,round[0].image);upload(2,round[1].image);
        gl.uniform1f(u.lift,lift);gl.uniform1f(u.dim,dim?1:0);
        draw(grids[1],false);draw(grids[0],true);
      },
      park(){
        for(const t of tex)gl.deleteTexture(t);
        tex.length=sources.length=0;
        surface.width=surface.height=1;
      }
    };
  }
  window.StudySqueeze={create};
})();

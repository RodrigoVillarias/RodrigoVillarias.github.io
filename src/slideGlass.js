const vertex = `#version 300 es
out vec2 uv;
void main(){
  vec2 p = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
  uv = vec2(p.x, 1.0-p.y);
  gl_Position = vec4(p*2.0-1.0, 0.0, 1.0);
}`;

const fragment = `#version 300 es
precision highp float;
in vec2 uv;
uniform vec2 crop;
uniform vec2 edgeWidth;
uniform sampler2D sharp;
uniform sampler2D soft;
out vec4 pixel;
void main(){
  vec2 sampleAt = (uv-0.5)*crop+0.5;
  vec2 edge = smoothstep(vec2(0.0), edgeWidth, min(uv, 1.0-uv));
  vec4 frosted = texture(soft, sampleAt);
  frosted.a *= 0.75;
  pixel = mix(frosted, texture(sharp, sampleAt), edge.x*edge.y);
}`;

function resize(source, width, height, blur=0) {
  const canvas=document.createElement('canvas');
  canvas.width=width; canvas.height=height;
  const ctx=canvas.getContext('2d');
  ctx.imageSmoothingQuality='high';
  if(blur) {
    // Mirror edges so the blur never samples transparent black.
    ctx.filter=`blur(${blur}px)`;
    const pad=document.createElement('canvas');
    pad.width=width*3; pad.height=height*3;
    const paint=pad.getContext('2d');
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) {
      paint.setTransform(i===1?1:-1,0,0,j===1?1:-1,(i===2?3:1)*width,(j===2?3:1)*height);
      paint.drawImage(source,0,0,width,height);
    }
    ctx.drawImage(pad,-width,-height);
  } else ctx.drawImage(source,0,0,width,height);
  return canvas;
}

function createRenderer(){
  const surface=document.createElement('canvas');
  const gl=surface.getContext('webgl2',{premultipliedAlpha:false,depth:false,antialias:false});
  if(!gl) return null;
  const program=gl.createProgram();
  for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]) {
    const shader=gl.createShader(type);
    gl.shaderSource(shader,source); gl.compileShader(shader);
    gl.attachShader(program,shader); gl.deleteShader(shader);
  }
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const crop=gl.getUniformLocation(program,'crop');
  const units=['sharp','soft'].map((name,index)=>{
    gl.activeTexture(gl.TEXTURE0+index);
    gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
    gl.uniform1i(gl.getUniformLocation(program,name),index);
    for(const axis of [gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D,axis,gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
    return gl.TEXTURE0+index;
  });
  return (image,output)=>{
    if(gl.isContextLost()) return false;
    const w=image.naturalWidth,h=image.naturalHeight;
    const texture=(size,blur)=>{
      const scale=Math.min(1,size/Math.max(w,h));
      return resize(image,Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)),blur);
    };
    const ratio=output.clientWidth/output.clientHeight;
    if(!Number.isFinite(ratio) || ratio<=0) return false;
    const width=Math.min(1024,Math.ceil(output.clientWidth*Math.max(2,devicePixelRatio)));
    const height=Math.round(width/ratio);
    if(surface.width!==width) surface.width=width;
    if(surface.height!==height) surface.height=height;
    gl.viewport(0,0,width,height);
    gl.uniform2f(gl.getUniformLocation(program,'edgeWidth'),20/output.clientWidth,20/output.clientHeight);
    gl.uniform2f(crop,Math.min(1,ratio*h/w),Math.min(1,w/h/ratio));
    [texture(1024,0),texture(64,16)].forEach((source,index)=>{
      gl.activeTexture(units[index]);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,source);
    });
    gl.drawArrays(gl.TRIANGLES,0,3);
    if(gl.isContextLost() || gl.getError()!==gl.NO_ERROR) return false;
    output.width=width; output.height=height;
    output.getContext('2d').drawImage(surface,0,0);
    return true;
  };
}

// Rasterize once per loaded photo. Scrolling only moves the finished layers.
let render;
export function paintGlass(event){
  const image=event.currentTarget, output=image.nextElementSibling;
  if(!output || !image.naturalWidth) return;
  if(render===undefined) render=createRenderer();
  if(render?.(image,output)) output.dataset.ready='';
}

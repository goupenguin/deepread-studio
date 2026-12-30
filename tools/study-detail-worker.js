// Dedicated worker. The original plate remains visible during reconstruction.
self.onmessage = ({data:{photo,ratio,key}}) => {
  const w=photo.width, h=photo.height;
  const input=new OffscreenCanvas(w,h);
  const ctx=input.getContext("2d",{willReadFrequently:true});
  ctx.drawImage(photo,0,0);
  photo.close();
  const frame=ctx.getImageData(0,0,w,h);
  const data=frame.data, copy=data.slice(), stride=w*4;
  for (let y=1;y<h-1;y++) {
    for (let i=y*stride+4;i<(y+1)*stride-4;i+=4) {
      const g=i+1;
      const high=copy[g]-(copy[g-4]+copy[g+4]+copy[g-stride]+copy[g+stride])*.25;
      if (Math.abs(high)<2) continue;
      const gain=Math.max(-10,Math.min(10,high*.48));
      data[i]+=gain;
      data[g]+=gain;
      data[i+2]+=gain;
    }
  }
  ctx.putImageData(frame,0,0);
  const output=new OffscreenCanvas(Math.round(w*ratio),Math.round(h*ratio));
  const out=output.getContext("2d",{alpha:false});
  out.imageSmoothingQuality="high";
  out.drawImage(input,0,0,output.width,output.height);
  const result=output.transferToImageBitmap();
  self.postMessage(key===undefined ? result : {key,bitmap:result},[result]);
};

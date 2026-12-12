import { spriteMetrics } from './metrics.js';

export function commonScale(sprites, maxHeight) {
  const largest = Math.max(...sprites.map(sprite => sprite.heightCm));
  let scale = maxHeight / largest;
  for (const sprite of sprites) {
    const metric = spriteMetrics[sprite.key];
    if (!metric || !sprite.availableWidth) continue;
    const [left,top,right,bottom]=metric.bounds;
    scale=Math.min(scale,sprite.availableWidth/((right-left)/(bottom-top)*sprite.heightCm));
  }
  return scale;
}

export function spriteLayout(key, heightCm, pixelsPerCm, mirrored=false) {
  const metric=spriteMetrics[key];
  if(!metric)return null;
  const [left,top,right,bottom]=metric.bounds;
  const visibleHeight=heightCm*pixelsPerCm;
  const ratio=visibleHeight/(bottom-top);
  const center=mirrored?metric.width-(left+right)/2:(left+right)/2;
  return {width:metric.width*ratio,height:metric.height*ratio,left:-center*ratio,
    bottom:-(metric.height-bottom)*ratio,visibleHeight};
}

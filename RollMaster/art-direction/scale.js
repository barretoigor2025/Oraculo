import { spriteMetrics } from './metrics.js';

// The canonical physical measurement can be a height (default) or a width.
// A single pixel-per-centimeter scale is shared across every combatant.
function physicalSize(key,heightCm){
  const metric=spriteMetrics[key];
  if(!metric)return {height:heightCm,width:0};
  const [left,top,right,bottom]=metric.bounds;
  const aspect=(right-left)/(bottom-top);
  const artHeight=metric.referenceHeightPx?heightCm*(bottom-top)/metric.referenceHeightPx:heightCm*(metric.poseHeightRatio||1);
  const width=metric.physicalWidthCm || artHeight*aspect;
  return {width,height:metric.physicalWidthCm?width/aspect:artHeight};
}
export function commonScale(sprites,maxHeight){
  const largest=Math.max(...sprites.map(s=>physicalSize(s.key,s.heightCm).height));
  let scale=maxHeight/largest;
  for(const s of sprites){
    const size=physicalSize(s.key,s.heightCm);
    if(size.width&&s.availableWidth)scale=Math.min(scale,s.availableWidth/size.width);
  }
  return scale;
}
export function spriteLayout(key,heightCm,pixelsPerCm,mirrored=false){
  const metric=spriteMetrics[key];
  if(!metric)return null;
  const [left,top,right,bottom]=metric.bounds;
  const size=physicalSize(key,heightCm);
  const visibleHeight=size.height*pixelsPerCm;
  const ratio=visibleHeight/(bottom-top);
  const center=mirrored?metric.width-(left+right)/2:(left+right)/2;
  return {width:metric.width*ratio,height:metric.height*ratio,left:-center*ratio,
    bottom:-(metric.height-bottom)*ratio,visibleHeight,visibleWidth:size.width*pixelsPerCm};
}

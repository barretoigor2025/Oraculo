// Mhoried-inspired red icosahedron, same bounce/settle timing as the original.
// Project its actual 20 triangular faces into canvas, without a CDN/WebGL dependency.
// Randomness is only visual: the authoritative die is supplied by the engine.
const phi=(1+Math.sqrt(5))/2;
const vertices=[[-1,phi,0],[1,phi,0],[-1,-phi,0],[1,-phi,0],[0,-1,phi],[0,1,phi],[0,-1,-phi],[0,1,-phi],[phi,0,-1],[phi,0,1],[-phi,0,-1],[-phi,0,1]].map(v=>v.map(x=>x/Math.hypot(...v)));
const faces=[[0,11,5],[0,5,1],[0,1,7],[0,7,10],[0,10,11],[1,5,9],[5,11,4],[11,10,2],[10,7,6],[7,1,8],[3,9,4],[3,4,2],[3,2,6],[3,6,8],[3,8,9],[4,9,5],[2,4,11],[6,2,10],[8,6,7],[9,8,1]];
const bounce=t=>t<1/2.75?7.5625*t*t:t<2/2.75?7.5625*(t-1.5/2.75)**2+.75:t<2.5/2.75?7.5625*(t-2.25/2.75)**2+.9375:7.5625*(t-2.625/2.75)**2+.984375;
function rotate([x,y,z],a,b,c){
 const cy=Math.cos(a),sy=Math.sin(a);[y,z]=[y*cy-z*sy,y*sy+z*cy];
 const cb=Math.cos(b),sb=Math.sin(b);[x,z]=[x*cb+z*sb,-x*sb+z*cb];
 const cc=Math.cos(c),sc=Math.sin(c);return [x*cc-y*sc,x*sc+y*cc,z];
}
function drawFrame(context,w,h,t){
   const fp=Math.min(t/1.05,1),settle=t<1.78?t:1.78+.5*(1-(1-(t-1.78)/.5)**3)/3;
   const cx=w/2+Math.sin(t*3)*w*.13*(1-t/2.28),cy=40+(h/2-40)*bounce(fp),r=Math.min(w,h)*.31;
   const points=vertices.map(v=>rotate(v,settle*13+.45,settle*10+.7,settle*6+.1));
   const project=([x,y,z])=>[cx+x*r*(3/(3-z)),cy-y*r*(3/(3-z))];
   context.clearRect(0,0,w,h);
   context.fillStyle='rgba(0,0,0,.28)';context.beginPath();context.ellipse(w/2,h*.84,r*.8,r*.13,0,0,Math.PI*2);context.fill();
   for(const {face} of faces.map(face=>({face,z:face.reduce((n,i)=>n+points[i][2],0)})).sort((a,b)=>a.z-b.z)){
    const [A,B,C]=face.map(i=>points[i]);const U=B.map((n,i)=>n-A[i]),V=C.map((n,i)=>n-A[i]),N=[U[1]*V[2]-U[2]*V[1],U[2]*V[0]-U[0]*V[2],U[0]*V[1]-U[1]*V[0]];
    if(N[2]<=0)continue;
    const light=Math.max(0,(N[0]*-.4+N[1]*.65+N[2]*.7)/Math.hypot(...N)),value=Math.round(96+139*light);
    context.beginPath();face.map(i=>project(points[i])).forEach(([x,y],i)=>i?context.lineTo(x,y):context.moveTo(x,y));context.closePath();
    context.fillStyle='rgb('+value+','+Math.round(value*.15)+','+Math.round(value*.07)+')';context.fill();context.strokeStyle='rgba(255,235,208,.47)';context.lineWidth=1.3;context.stroke();
   }
}
export function settledD20(canvas){const context=canvas?.getContext?.('2d');if(context)drawFrame(context,canvas.width,canvas.height,2.28);}
export function animateD20(canvas){
 const context=canvas?.getContext?.('2d');
 if(!context||typeof requestAnimationFrame!=='function'||globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches)return Promise.resolve();
 const w=canvas.width,h=canvas.height;
 return new Promise(resolve=>{
  let start=0;
  const paint=ts=>{
   if(!start)start=ts;
   const t=Math.min(2.28,(ts-start)/1000);drawFrame(context,w,h,t);
   if(t<2.28&&canvas.isConnected!==false)requestAnimationFrame(paint);else resolve();
  };
  requestAnimationFrame(paint);
 });
}

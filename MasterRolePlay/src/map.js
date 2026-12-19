import {campaign} from './campaign.js';
// Cartografia procedural original, sem mapas de jogos existentes.
export function drawMap(canvas){
 if(!canvas)return;const w=960,h=560;canvas.width=w;canvas.height=h;const c=canvas.getContext('2d');
 const sea=c.createLinearGradient(0,0,w,h);sea.addColorStop(0,'#243d40');sea.addColorStop(1,'#101f29');c.fillStyle=sea;c.fillRect(0,0,w,h);
 let seed=287;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let i=0;i<1000;i++){const x=rand()*w,y=rand()*h;c.strokeStyle='rgba(180,198,171,'+(rand()*.1)+')';c.beginPath();c.moveTo(x,y);c.lineTo(x+8+rand()*18,y-2);c.stroke();}
 const island=(points)=>{c.beginPath();points.forEach(([x,y],i)=>i?c.lineTo(x*w,y*h):c.moveTo(x*w,y*h));c.closePath();c.shadowColor='#06090a';c.shadowBlur=18;c.strokeStyle='#b7b487';c.lineWidth=5;c.stroke();c.shadowBlur=0;const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,'#596849');g.addColorStop(.5,'#7e8153');g.addColorStop(1,'#a09565');c.fillStyle=g;c.fill();c.save();c.clip();
 for(let j=0;j<260;j++){let x=rand()*w,y=rand()*h;c.fillStyle='rgba(32,51,35,'+(rand()*.24)+')';c.beginPath();c.ellipse(x,y,4+rand()*20,3+rand()*9,rand()*3,0,Math.PI*2);c.fill();}
 for(let j=0;j<17;j++){let x=rand()*w,y=rand()*h;c.strokeStyle='#d8c68a30';c.lineWidth=1;c.beginPath();c.ellipse(x,y,25+rand()*80,12+rand()*40,rand()*3,0,Math.PI*2);c.stroke();}
 c.restore();c.strokeStyle='#263e32';c.lineWidth=1.7;c.stroke();};
 island([[.05,.47],[.10,.22],[.15,.16],[.19,.06],[.29,.10],[.36,.23],[.33,.34],[.40,.42],[.36,.57],[.29,.64],[.30,.75],[.22,.84],[.12,.78],[.08,.64]]);
 island([[.33,.38],[.41,.24],[.46,.17],[.55,.09],[.65,.08],[.72,.18],[.68,.30],[.61,.34],[.56,.46],[.60,.55],[.55,.72],[.48,.78],[.38,.71],[.41,.58],[.35,.52]]);
 island([[.63,.38],[.71,.26],[.78,.31],[.82,.40],[.90,.42],[.94,.59],[.90,.66],[.95,.79],[.97,.91],[.88,.96],[.79,.85],[.75,.69],[.63,.72],[.59,.58]]);
 c.strokeStyle='#d7c79270';c.lineWidth=2;c.setLineDash([5,6]);for(const [id,l] of Object.entries(campaign.locations)){for(const r of l.routes){if(id>r)continue;const d=campaign.locations[r];c.beginPath();c.moveTo(l.x*w/100,l.y*h/100);c.lineTo(d.x*w/100,d.y*h/100);c.stroke();}}c.setLineDash([]);
 c.fillStyle='#e0ce9d80';c.font='italic 20px Georgia';c.fillText('MAR DAS HORAS',40,530);c.textAlign='center';c.font='14px Georgia';c.fillText('N',w-45,40);c.strokeStyle='#dabd7d';c.beginPath();c.moveTo(w-45,46);c.lineTo(w-45,84);c.moveTo(w-63,65);c.lineTo(w-27,65);c.stroke();c.fillStyle='#dabd7d';c.beginPath();c.moveTo(w-45,46);c.lineTo(w-51,62);c.lineTo(w-39,62);c.fill();
}

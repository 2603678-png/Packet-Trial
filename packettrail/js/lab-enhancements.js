(function(){
const el=(t,c,h)=>{const e=document.createElement(t);if(c)e.className=c;if(h!=null)e.innerHTML=h;return e};
// continue mission
const cont=el('button','pt-cont');$('dash').before(cont);
function next(){const b=document.querySelector('#pt-missions .pt-m:not(.done)');cont.innerHTML=b?'▶ Continue mission: '+b.querySelector('b').textContent.replace(/^\d\.\s*/,''):'🏆 All missions complete. Open the simulator';cont.onclick=()=>b?b.click():show('sim')}
// simulator steps
const st=el('div','pt-steps',['1. Write a message','2. Choose options','3. Send and watch'].map((t,i)=>`<button type="button" data-s="${i}">${t}</button>`).join(''));
document.querySelector('#sim .simgrid').before(st);
st.onclick=e=>{const b=e.target.closest('button');if(!b)return;const t=$(['msg','proto','send'][b.dataset.s]);t.scrollIntoView({block:'center',behavior:'smooth'});t.focus()};
let touched=false;['proto','topo','atk'].forEach(i=>$(i).addEventListener('change',()=>touched=true));
// full screen map
const card=$('map').parentElement,fb=el('button',null,'⛶ Full screen');fb.type='button';fb.style.float='right';card.prepend(fb);
const full=v=>{card.classList.toggle('pt-full',v);fb.textContent=v?'✕ Close full screen':'⛶ Full screen'};
fb.onclick=()=>full(!card.classList.contains('pt-full'));
// smooth packet
const mid=k=>{const g=document.querySelector(`#map [data-k="${k}"]`);if(!g)return null;const r=g.getBoundingClientRect();return{left:r.x+r.width/2+'px',top:r.y+r.height/2+'px'}};
function fly(){const t=T[topo()];let path=t.path;if(fw().blocked)path=path.slice(0,path.indexOf('router')+1);const f=path.map(mid).filter(Boolean);if(f.length<2)return;const d=el('div','pt-pk');document.body.append(d);d.animate(f,{duration:1600,easing:'ease-in-out'}).onfinish=()=>d.remove()}
// info panel
const info=el('aside');info.id='pt-info';info.hidden=true;document.body.append(info);
const ROLE={you:['Sends your message. It wraps data in TCP, IP and Ethernet headers.','IP 192.168.1.10'],B:['Another computer on the same network.'],C:['Another computer on the same network.'],sw:['Reads the destination MAC and forwards out of the right port.','Layer 2'],sw1:['Forwards frames by MAC address.','Layer 2'],sw2:['Forwards frames by MAC address.','Layer 2'],bus:['One shared cable that every device hears.','Layer 1'],router:['Moves packets between networks, lowers TTL and applies firewall rules.','Layer 3'],inet:['Many routers between you and the server.','Layer 3'],server:['Receives the request and replies.','IP 203.0.113.50'],atk:['Copies or forges traffic. Use it as a capture point to study the evidence.','Simulated']};
$('map').addEventListener('click',e=>{const g=e.target.closest('[data-k]');if(!g)return;const k=g.dataset.k,n=(LBL[k]||k).replace(/^\S+\s/,''),r=ROLE[k]||[''];
 info.innerHTML=`<button type="button">✕ Close</button><h3>${LBL[k]||k}</h3><p>${r[0]}</p><p class="mu">${r[1]||''}</p><p>Packets seen here: <b>${PT.n(k==='router'?'Router + Firewall':n)}</b></p>`;info.hidden=false;info.firstChild.onclick=()=>info.hidden=true});
document.addEventListener('keydown',e=>{if(e.key==='Escape'){info.hidden=true;full(false)}});
// lab: drag from toolbar, live cable
$('lbtb').addEventListener('pointerdown',e=>{const b=e.target.closest('[data-a]');if(!b)return;const sx=e.clientX,sy=e.clientY,gh=el('div','pt-pk');gh.style.cssText='width:auto;height:auto;margin:0;padding:6px 10px;color:#04101c;display:none';gh.textContent=b.textContent;document.body.append(gh);
 const mv=v=>{if(Math.hypot(v.clientX-sx,v.clientY-sy)>8)gh.style.display='block';gh.style.left=v.clientX+'px';gh.style.top=v.clientY+'px'};
 const up=v=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up);removeEventListener('pointercancel',up);const moved=gh.style.display!=='none';gh.remove();const r=$('lbsv').getBoundingClientRect();
  if(v.type!=='pointerup'||!moved||v.clientX<r.left||v.clientX>r.right||v.clientY<r.top||v.clientY>r.bottom)return;
  b.click();const all=()=>document.querySelectorAll('#lbsv [data-id]'),n=all()[all().length-1],q=n.getBoundingClientRect(),x=q.x+q.width/2,y=q.y+q.height/2;
  n.dispatchEvent(new PointerEvent('pointerdown',{bubbles:true,clientX:x,clientY:y}));dispatchEvent(new PointerEvent('pointermove',{clientX:v.clientX,clientY:v.clientY}));dispatchEvent(new PointerEvent('pointerup'))};
 addEventListener('pointermove',mv);addEventListener('pointerup',up);addEventListener('pointercancel',up)});
const NS='http://www.w3.org/2000/svg',wire=document.createElementNS(NS,'svg'),ln=document.createElementNS(NS,'line');wire.id='pt-wire';ln.setAttribute('stroke','#2dd4bf');ln.setAttribute('stroke-width','3');ln.setAttribute('stroke-dasharray','7 5');ln.style.display='none';wire.append(ln);document.body.append(wire);
let cab=false,from=null;const set=(a,v)=>Object.entries(a).forEach(([k,i])=>v.setAttribute(k,i));const stop=()=>{from=null;ln.style.display='none'};
$('lbtb').addEventListener('click',e=>{const b=e.target.closest('button');if(!b)return;cab=b.dataset.t==='cab';stop()},true);
$('lbsv').addEventListener('pointerdown',e=>{const g=e.target.closest('[data-id]');if(!cab||!g)return;if(from)return stop();const r=g.getBoundingClientRect();from=g.dataset.id;set({x1:r.x+r.width/2,y1:r.y+r.height/2,x2:e.clientX,y2:e.clientY},ln);ln.style.display=''},true);
addEventListener('pointermove',e=>{if(from)set({x2:e.clientX,y2:e.clientY},ln)});addEventListener('scroll',stop,true);
// state watcher
let last=0;setInterval(()=>{if($('app').hidden){info.hidden=true;return}next();const i=S.sent?2:($('msg').value||touched)?1:0;[...st.children].forEach((b,j)=>b.classList.toggle('on',i===j));
 if($('sim').hidden){full(false);info.hidden=true;stop();last=0;return}if($('lab').hidden)stop();if(S.sent&&S.step===5&&last!==5)fly();last=S.sent?S.step:0},250);
// cyber cursor
if(matchMedia('(pointer:coarse)').matches)return;
let on=store.get('cur',!matchMedia('(prefers-reduced-motion:reduce)').matches);
const cv=el('canvas');cv.id='pt-cur';document.body.append(cv);const g=cv.getContext('2d');
const size=()=>{const d=devicePixelRatio||1;cv.width=innerWidth*d;cv.height=innerHeight*d;g.setTransform(d,0,0,d,0,0)};size();addEventListener('resize',size);
const tg=el('button');tg.type='button';const lab=()=>tg.textContent=on?'✨ Cursor ON':'✨ Cursor OFF';lab();tg.onclick=()=>{on=!on;store.set('cur',on);lab();parts=[];waves=[]};$('th').before(tg);
let mx=-99,my=-99,x=-99,y=-99,hot=false,h=0,parts=[],waves=[];
const HOT='button,a,input,select,summary,.card,.fcd,[data-k],[data-id],tr[data-n]';
addEventListener('pointermove',e=>{if(e.pointerType==='touch')return;mx=e.clientX;my=e.clientY;hot=!!(e.target.closest&&e.target.closest(HOT));if(on)parts.push({x:mx,y:my,a:1,c:parts.length%2?'#2dd4bf':'#818cf8'});if(parts.length>60)parts.shift()},true);
addEventListener('pointerdown',e=>{if(on&&e.pointerType!=='touch')waves.push({x:e.clientX,y:e.clientY,t:0})},true);
document.addEventListener('mouseleave',()=>{mx=my=-99});
(function draw(){requestAnimationFrame(draw);g.clearRect(0,0,innerWidth,innerHeight);if(!on)return;x+=(mx-x)*.25;y+=(my-y)*.25;h+=((hot?1:0)-h)*.18;
 let px=x,py=y;for(let i=parts.length-1;i>=0;i--){const p=parts[i];p.x+=(px-p.x)*.12;p.y+=(py-p.y)*.12;px=p.x;py=p.y;p.a-=.035;if(p.a<=0){parts.splice(i,1);continue}g.globalAlpha=p.a*.5;g.fillStyle=getComputedStyle(document.documentElement).getPropertyValue(p.c==='#2dd4bf'?'--p':'--s');g.beginPath();g.arc(p.x,p.y,7*p.a,0,7);g.fill()}
 g.globalAlpha=.9;g.lineWidth=1.8;g.strokeStyle=getComputedStyle(cv).getPropertyValue(h>.5?'--s':'--p');const r=9+h*11*(1+Math.sin(Date.now()/180)*.08);g.beginPath();
 if(h>.5){for(let i=0;i<=6;i++){const a=i*Math.PI/3+Date.now()/900;g[i?'lineTo':'moveTo'](x+r*Math.cos(a),y+r*Math.sin(a))}g.moveTo(x-6,y);g.lineTo(x+6,y);g.moveTo(x,y-6);g.lineTo(x,y+6)}else g.arc(x,y,r,0,7);g.stroke();
 waves=waves.filter(w=>w.t<1);waves.forEach(w=>{w.t+=.045;g.globalAlpha=1-w.t;g.strokeStyle=getComputedStyle(cv).getPropertyValue('--p');g.beginPath();g.arc(w.x,w.y,6+w.t*30,0,7);g.stroke()});g.globalAlpha=1})();
})();

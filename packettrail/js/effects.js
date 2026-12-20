(function(){
document.documentElement.dataset.theme='dark';
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
// sound
let ctx=null,on=store.get('snd',true);
function tone(f,t,d,type,v,end){const o=ctx.createOscillator(),g=ctx.createGain(),s=ctx.currentTime+t;o.type=type||'sine';o.frequency.setValueAtTime(f,s);if(end)o.frequency.exponentialRampToValueAtTime(end,s+d);g.gain.setValueAtTime(v||.07,s);g.gain.exponentialRampToValueAtTime(.0001,s+d);o.connect(g);g.connect(ctx.destination);o.start(s);o.stop(s+d)}
const SFX={click:()=>tone(1400,0,.04,'square',.025),hop:()=>tone(420,0,.18,'sawtooth',.04,1500),ping:()=>{tone(784,0,.18);tone(1175,.12,.3)},block:()=>tone(140,0,.4,'sine',.25,45),alert:()=>[0,.22,.44].forEach(t=>tone(620,t,.16,'square',.035,430)),win:()=>[523,659,784,1047,1319].forEach((f,i)=>tone(f,i*.08,.25,'triangle',.08))};
const sfx=n=>{if(on&&ctx)try{SFX[n]()}catch(e){}};
const wake=()=>{try{if(!ctx)ctx=new(window.AudioContext||window.webkitAudioContext)();if(ctx.state==='suspended')ctx.resume()}catch(e){}};
['pointerdown','keydown'].forEach(e=>document.addEventListener(e,wake,true));
const mk=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;return e};
const sb=mk('button');sb.id='pt-snd';const lab=()=>sb.textContent=on?'🔊 Sound ON':'🔇 Sound OFF';lab();sb.onclick=()=>{on=!on;store.set('snd',on);lab();sfx('click')};$('th').before(sb);
document.addEventListener('click',e=>{if(e.target.closest('button'))sfx('click')});
// effects
const edge=mk('div');edge.id='pt-edge';document.body.append(edge);
function shield(){edge.className='';void edge.offsetWidth;edge.className='shield'}
function ring(el,c){if(!el)return;const r=el.getBoundingClientRect(),d=mk('div','pt-fx pt-ring');d.style.cssText=`left:${r.x+r.width/2}px;top:${r.y+r.height/2}px;color:${c}`;document.body.append(d);setTimeout(()=>d.remove(),900)}
function burst(){if(calm)return;const c=mk('canvas','pt-fx');c.width=innerWidth;c.height=innerHeight;c.style.cssText='left:0;top:0';document.body.append(c);const g=c.getContext('2d'),P=Array.from({length:130},(_,i)=>({x:c.width/2,y:c.height/3,u:Math.random()*14-7,v:Math.random()*-10-2,c:['#2dd4bf','#60a5fa','#fbbf24','#818cf8','#34d399'][i%5]}));let n=0;(function f(){g.clearRect(0,0,c.width,c.height);P.forEach(p=>{p.x+=p.u;p.y+=p.v;p.v+=.28;g.fillStyle=p.c;g.fillRect(p.x,p.y,7,4)});++n<90?requestAnimationFrame(f):c.remove()})()}
const xp=t=>{const d=mk('div','pt-fx pt-xp',t);document.body.append(d);setTimeout(()=>d.remove(),1400)};
// missions
const M=[['The encrypted whisper','Send an HTTPS message on Star and step it to delivery.',20],['Firewall defender','Add a rule blocking port 80, send HTTP, step to the router.',20],['Catch the hacker','Run ARP spoofing or MITM, send, click the Attacker node, then open its suspicious packet in the Analyzer.',30],['Network architect','In the Lab, ping 10.0.0.10 from 192.168.1.10.',25],['CLI master','Select the Lab router and type: show ip route',15]];
const done=i=>acct&&(prog.missions||[]).includes(i);
function win(i){if(!acct||done(i))return;prog.missions=(prog.missions||[]).concat(i);prog.bonus=(prog.bonus||0)+M[i][2];saveP();dash();paint();sfx('win');burst();toast('🎯 Mission complete: '+M[i][0]+' (+'+M[i][2]+' XP)')}
function set(id,v){$(id).value=v;$(id).dispatchEvent(new Event('change',{bubbles:true}))}
function launch(i){if(i<3){show('sim');set('topo','star');set('proto',i===1?'http':'https');set('atk',i===2?'arp':'none')}else{show('lab');if(!document.querySelector('#lbsv [data-id]'))$('lbex').click()}toast(M[i][1])}
const box=mk('div','card');box.id='pt-missions';$('cases').before(box);
const quick=['sim','lab'].map(id=>{const q=mk('div','pt-quick');$(id).prepend(q);return[id,q]});
function paint(){const n=M.filter((m,i)=>done(i)).length;
 box.innerHTML=`<h3>🎯 Guided cyber missions: ${n} of 5 complete</h3><div class="pt-bar"><i style="width:${n*20}%"></i></div><div class="pt-ms">${M.map((m,i)=>`<button class="pt-m ${done(i)?'done':''}" data-m="${i}"><b>${done(i)?'✅':i+1+'.'} ${m[0]}</b> · +${m[2]} XP<small>${m[1]}</small></button>`).join('')}</div>`;
 quick.forEach(([id,q])=>q.innerHTML='<b>🎯 Missions</b>'+M.map((m,i)=>(id==='sim')===(i<3)?`<button data-m="${i}" class="${done(i)?'done':''}" title="${m[1]}">${done(i)?'✅ ':''}${m[0]}</button>`:'').join(''))}
document.addEventListener('click',e=>{const b=e.target.closest('[data-m]');if(b)launch(+b.dataset.m);
 const tr=e.target.closest('#ana tr[data-n]');if(tr&&tr.classList.contains('suspicious')&&PT.cp()==='Attacker'&&['arp','mitm'].includes(atk()))win(2);
 const n=e.target.closest('#map [data-k="atk"]');if(n){ring(n,'#f87171');toast(PT.cp()==='Attacker'?'Sniffer attached. Open the Analyzer and click the suspicious packet.':'Sniffer removed.')}},true);
window.PTX={ping(d,ip,r){setTimeout(()=>{sfx(r.ok?'ping':'block');if(d)ring(document.querySelector(`#lbsv [data-id="${d.id}"]`),r.ok?'#34d399':'#f87171');if(r.ok&&d&&d.ip==='192.168.1.10'&&ip==='10.0.0.10')win(3)},300)},route:()=>setTimeout(()=>win(4),100)};
// alert banner
const al=mk('div');al.id='pt-alert';al.hidden=true;$('sim').prepend(al);
$('atk').addEventListener('change',()=>{if(atk()!=='none')sfx('alert')});
$('send').addEventListener('click',()=>{sfx(atk()!=='none'?'alert':'hop')});
// watcher: reacts to state without touching simulator logic
let last='',who=null,p0=0,r0='',q0=0,qd=false,side=false;
setInterval(()=>{
 if(acct){if(who!==acct.key){who=acct.key;p0=pts();r0=rk();paint();dash()}
  const p=pts(),r=rk();if(p>p0){xp('+'+(p-p0)+' XP');if(r!==r0){burst();sfx('win');toast('⬆ Rank up: '+r)}}p0=p;r0=r;
  if($('side').children.length&&!$('side').querySelector('.pt-logo'))$('side').insertAdjacentHTML('afterbegin',document.querySelector('.brand .pt-logo').outerHTML.replace(/ptl2/g,'ptl3'))}else who=null;
 const blocked=S.sent&&fw().blocked&&S.step>=6,a=acct&&!$('sim').hidden&&atk()!=='none'&&S.sent;
 al.hidden=!a;al.textContent=a?'⚠ Attack active: '+AT[atk()][0]+(blocked?' · firewall blocked the packet':''):'';
 if(a&&!blocked)edge.className='atk';else if(edge.className==='atk')edge.className='';
 const key=S.sent?S.step+'|'+blocked:'';
 if(key&&key!==last&&!$('sim').hidden){const t=T[topo()],k=S.step<5?'you':blocked?'router':S.step>5?'server':t.path[Math.floor(t.path.length/2)];
  if(blocked){sfx('block');shield();ring(document.querySelector('#map [data-k="router"]'),'#f87171');if(a)burst()}
  else if(S.step>0){sfx(S.step>=9?'ping':'hop');ring(document.querySelector(`#map [data-k="${k}"]`),'#2dd4bf')}
  if(S.step>=9&&!fw().blocked&&S.https&&topo()==='star')win(0);
  if(blocked&&!S.https&&fw().rule&&fw().rule.t==='port'&&+fw().rule.v===80)win(1)}
 last=key;
 if(Q.s>q0){sfx('win');burst()}q0=Q.s;
},200);
// landing page
const cta=mk('div','pt-cta','<button type="button" class="pt-go">🚀 Launch live demo (1-click guest)</button><button type="button" class="pt-mini">📦 Send a test packet</button><span class="pt-line"><i class="pt-dot"></i></span>');
document.querySelector('#gate .desc').after(cta);
cta.querySelector('.pt-go').onclick=()=>{$('guest').click();sfx('win')};
cta.querySelector('.pt-mini').onclick=()=>{wake();sfx('hop');const d=cta.querySelector('.pt-dot');d.animate([{left:'0%'},{left:'calc(100% - 13px)'}],{duration:800,fill:'forwards'}).onfinish=()=>{sfx('ping');ring(d,'#34d399')}};
document.querySelectorAll('.fcd').forEach(c=>{c.onpointermove=e=>{if(calm)return;const r=c.getBoundingClientRect();c.style.transform=`perspective(500px) rotateY(${((e.clientX-r.x)/r.width-.5)*12}deg) rotateX(${-((e.clientY-r.y)/r.height-.5)*12}deg)`};c.onpointerleave=()=>c.style.transform=''});
[['send','Send the message'],['th','Switch light or dark'],['lbex','Load the example network'],['lbping','Send a ping']].forEach(([i,t])=>$(i)&&($(i).title=t));
})();

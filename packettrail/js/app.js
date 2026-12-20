const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SRC='192.168.1.10',DST='203.0.113.50',SM='aa:bb:cc:00:00:01',DM='aa:bb:cc:00:00:fe',SP=49500;
let S={sent:false,msg:'',https:false,step:0,hs:0},rules=[];
const hx=b=>b.toString(16).padStart(2,'0');
function data(){const b=[...new TextEncoder().encode(S.msg)];return S.https?b.map((x,i)=>(x^0x5a^(i*7))&255):b}
const port=()=>S.https?443:80;
function fw(){for(const r of rules){if(r.t==='port'&&+r.v===port()||r.t==='ip'&&r.v===SRC)return{blocked:r.a==='block',rule:r}}return{blocked:false,rule:null}}

// ---------- topologies ----------
const T={
star:{n:{you:[50,130],B:[150,40],C:[150,220],sw:[250,130],router:[380,130],inet:[480,130],server:[590,130],atk:[250,235]},
 l:[['you','sw'],['B','sw'],['C','sw'],['sw','router'],['router','inet'],['inet','server'],['atk','sw']],path:['you','sw','router','inet','server'],
 note:'Star: every PC connects to a central switch. Advantage: easy to manage, a broken cable affects one device. Disadvantage: the switch is a single point of failure.',
 hop:'The switch sends the frame only to the router, so PC B and PC C do not receive it.',
 pos:'The attacker is plugged into the switch and cannot see other devices’ frames without a trick such as port mirroring or ARP spoofing.'},
bus:{n:{you:[110,130],B:[110,40],C:[110,220],bus:[230,130],router:[350,130],inet:[460,130],server:[590,130],atk:[300,235]},
 l:[['you','bus'],['B','bus'],['C','bus'],['bus','router'],['router','inet'],['inet','server'],['atk','bus']],path:['you','bus','router','inet','server'],
 note:'Bus: all devices share one cable. Advantage: cheap and simple. Disadvantage: frames collide often and one break can bring the whole network down.',
 hop:'Every device hears the frame; only the router accepts it.',
 pos:'The attacker is on the shared cable and hears every frame.'},
ring:{n:{you:[60,130],B:[170,40],C:[170,220],router:[300,130],inet:[450,130],server:[590,130],atk:[270,40]},
 l:[['you','B'],['B','router'],['router','C'],['C','you'],['router','inet'],['inet','server'],['atk','B']],path:['you','B','router','inet','server'],
 note:'Ring: each device connects to two neighbours in a circle. Advantage: predictable, every device helps pass data on. Disadvantage: one break can stop the ring unless it is a dual ring.',
 hop:'PC B repeats the frame on its way round to the router.',
 pos:'The attacker sits on the ring and sees frames passing through that point.'}};
const LBL={you:'Your PC',B:'PC B',C:'PC C',sw:'Switch',bus:'Bus',router:'Router',inet:'Internet',server:'Server',atk:'Attacker'};
const topo=()=>$('topo').value,atk=()=>$('atk').value;

function drawMap(){
 const t=T[topo()],st=S.step,on=new Set(!S.sent?[]:st<5?['you']:st===5?t.path.concat(atk()==='eaves'?['atk']:[]):st===6?['router']:['server']);
 const blk=S.sent&&fw().blocked&&st>=6;let s='<svg viewBox="0 0 640 270" role="img" aria-label="Network map">';
 if(topo()==='bus')s+='<line x1="230" y1="40" x2="230" y2="220" stroke="var(--mu)" stroke-width="6"/>';
 t.l.forEach(([a,b])=>{if(b==='atk'||a==='atk'){if(atk()==='none')return}const [x1,y1]=t.n[a],[x2,y2]=t.n[b];s+=`<line class="lk ${on.has(a)&&on.has(b)?'on':''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`});
 for(const k in t.n){if(k==='atk'&&atk()==='none')continue;const [x,y]=t.n[k];s+=`<rect class="n ${k==='atk'?'atk':''} ${on.has(k)?'on':''} ${blk&&k==='router'?'blk':''}" x="${x-36}" y="${y-17}" width="72" height="34" rx="8"/><text x="${x}" y="${y+4}">${LBL[k]}</text>`}
 $('map').innerHTML=s+'</svg>';$('tnote').textContent=t.note}

// ---------- journey ----------
function caps(){const f=fw(),h=S.https;return[
 h?'Application: the message is created, then encrypted first (illustration only).':'Application: the message is created as plain text.',
 `Transport (TCP): adds source port ${SP} and destination port ${port()}.`,
 `Network (IP): adds the sender ${SRC} and receiver ${DST} addresses.`,
 `Data link (Ethernet): adds MAC addresses for the next hop. The data is now a ${14+20+20+data().length}-byte frame.`,
 'Bits: the frame is just numbers. The table below shows the first 6 data bytes.',
 'Transit: '+T[topo()].hop+' Then it crosses the router and the internet.',
 f.blocked?`BLOCKED at the router by rule “${f.rule.a} ${f.rule.t==='port'?'destination port':'source IP'} ${f.rule.v}”. The journey ends here.`:'Receiver: the Ethernet header is removed.',
 'Receiver: the IP header is removed.','Receiver: the TCP header is removed.','Delivery: the application receives the message.']}
function stackHTML(){const st=S.step,d=data(),dt=S.https?d.slice(0,10).map(hx).join(' ')+'…':esc(S.msg);
 const fl=[[0,0,0],[0,0,1],[0,1,1],[1,1,1],[1,1,1],[1,1,1],[0,1,1],[0,0,1],[0,0,0],[0,0,0]][st];
 let h=`<div class="L app"><b>Application ${S.https?'(encrypted)':''}</b>${dt}</div>`;
 if(fl[2])h=`<div class="L tcp"><b>TCP header</b>${SP} → ${port()} · flags${h}</div>`;
 if(fl[1])h=`<div class="L ip"><b>IP header</b>${SRC} → ${DST}${h}</div>`;
 if(fl[0])h=`<div class="L eth"><b>Ethernet header</b>${SM} → ${DM}${h}</div>`;return h}
function bytesHTML(){const d=data().slice(0,6);let r=d.map(b=>`<tr><td>${S.https?'■':esc(String.fromCharCode(b)===' '?'(space)':String.fromCharCode(b))}</td><td>${b}</td><td>${hx(b)}</td><td>${b.toString(2).padStart(8,'0')}</td></tr>`).join('');
 return`<div class="scroll"><table><tr><th>Char</th><th>Dec</th><th>Hex</th><th>Binary</th></tr>${r}</table></div><p class="mu">Frame size = 14 + 20 + 20 + ${data().length} data bytes = <b>${54+data().length} bytes</b>.</p>`}
function drawJ(){const j=$('journey');if(!S.sent){j.innerHTML='<h3>Journey</h3><p class="mu">Type a message, choose options and press Send.</p>';return}
 const max=fw().blocked?6:9;if(S.step>max)S.step=max;
 j.innerHTML=`<h3>Journey · step ${S.step+1} of 10</h3><div class="bar"><button id="bk" ${S.step===0?'disabled':''}>◀ Back</button><button class="p" id="nx" ${S.step>=max?'disabled':''}>Next ▶</button></div>
 <p class="cap">${esc(caps()[S.step])}</p>${stackHTML()}${S.step>=4&&S.step<=5?bytesHTML():''}`;
 $('bk').onclick=()=>{S.step--;render()};$('nx').onclick=()=>{S.step++;render()}}

// ---------- attacks ----------
function drawAtk(){const a=atk(),el=$('atkp');if(a==='none'||!S.sent||S.step<5){el.innerHTML='';return}
 const d=data(),pl=esc(S.msg),sc=d.slice(0,16).map(hx).join(' ');
 const P={eaves:['All layers (captured on the link)',`The attacker copies frames. ${T[topo()].pos}`,'Use HTTPS (TLS encryption).'],
 spoof:['Network (IP)',`The attacker forges the source address (for example 10.0.0.5 instead of ${SRC}) so the server believes the packet came from a trusted PC.`,'Ingress filtering on routers, firewall rules, and never trusting an IP address alone.'],
 syn:['Transport (TCP)','The attacker sends thousands of connection requests and never completes them. The server’s connection table fills and real users are refused. See the handshake card: the last ACK never arrives.','Rate limiting, SYN cookies, firewall, load balancer.']}[a];
 let x=`<div class="card" style="border-color:var(--bad)"><h3>Attack: ${{eaves:'Eavesdropping',spoof:'IP spoofing',syn:'SYN flood'}[a]}</h3><p><b>Layer:</b> ${P[0]}<br><b>What happens:</b> ${P[1]}<br><b>Defence:</b> ${P[2]}</p>`;
 if(a==='eaves')x+=`<div class="grid2"><div><b>HTTP: attacker reads</b><pre>${S.https?'(this message was sent with HTTPS)':pl}</pre></div><div><b>HTTPS: attacker sees</b><pre>${S.https?sc:'(send with HTTPS to compare)'}</pre></div></div>`;
 el.innerHTML=x+'</div>'}

// ---------- handshake ----------
function drawHS(){const f=atk()==='syn',st=[['Client → Server','SYN (seq=1000)'],['Server → Client','SYN-ACK (seq=5000, ack=1001)'],['Client → Server',f?'ACK never arrives: half-open connection, table fills':'ACK (ack=5001) – connection open']];
 $('hs').innerHTML=st.slice(0,S.hs).map((s,i)=>`<p style="margin:4px 0" class="${i===2&&f?'err':''}">${i+1}. <b>${s[0]}:</b> ${s[1]}</p>`).join('')||'<p class="mu">Press the button to play the handshake.</p>';$('hsn').disabled=S.hs>=3}

// ---------- firewall ----------
function drawFW(){$('fl').innerHTML=rules.length?rules.map((r,i)=>`<div>${i+1}. ${r.a} ${r.t==='port'?'destination port':'source IP'} <b>${esc(r.v)}</b> <button data-d="${i}">✕</button></div>`).join(''):'<p class="mu">No rules. Default action: allow.</p>';
 document.querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{rules.splice(+b.dataset.d,1);render()});
 const f=fw();$('fr').innerHTML=`<p><b>Packet (${S.https?'HTTPS':'HTTP'}, src ${SRC}, dst port ${port()}):</b> <span class="${f.blocked?'err':'okc'}">${f.blocked?'BLOCKED':'ALLOWED'}</span>${f.rule?' by the first matching rule':' by the default action'}.</p>`}
function addRule(){const t=$('ft').value,v=$('fv').value.trim(),e=$('ferr');
 const ok=t==='port'?/^\d+$/.test(v)&&+v>=1&&+v<=65535:/^(\d{1,3}\.){3}\d{1,3}$/.test(v)&&v.split('.').every(o=>+o<=255);
 if(!ok){e.textContent=t==='port'?'Invalid port: enter a whole number from 1 to 65535.':'Invalid IP: use four numbers from 0 to 255, like 192.168.1.10.';return}
 e.textContent='';rules.push({a:$('fa').value,t,v:t==='port'?String(+v):v});$('fv').value='';render()}

// ---------- quiz ----------
const QZ=[['Which layer adds MAC addresses?',['Application','Network','Data link','Transport'],2,'Ethernet (data link) adds source and destination MAC addresses.'],
['Which address identifies the next device on the local link?',['IP address','MAC address','Port number'],1,'MAC addresses work on the local link; IP addresses work across networks.'],
['Which device forwards packets between networks using IP addresses?',['Switch','Router','Hub'],1,'A router forwards by IP; a switch forwards frames by MAC.'],
['What is the default port for HTTPS?',['80','443','25'],1,'HTTP uses 80 and HTTPS uses 443.'],
['What does a SYN flood fill up?',['The server’s connection table','The router’s cable','The browser cache'],0,'Half-open connections fill the TCP connection table.'],
['In a bus topology…',['Only the router hears the frame','Every device hears the frame','The frame goes to a switch'],1,'All devices share one cable, so all of them hear the frame.']];
let Q={i:0,s:0,a:null};
function drawQ(){const q=$('quiz');if(!q)return;if(Q.i>=QZ.length){q.innerHTML=`<p><b>Final score: ${Q.s}/${QZ.length}</b></p><button class="p" id="qr">Try again</button>`;$('qr').onclick=()=>{Q={i:0,s:0,a:null};drawQ()};return}
 const z=QZ[Q.i];q.innerHTML=`<p class="mu">Question ${Q.i+1}/${QZ.length}</p><p><b>${z[0]}</b></p>`+z[1].map((o,j)=>`<button class="opt ${Q.a!=null?j===z[2]?'good':j===Q.a?'bad':'':''}" data-o="${j}" ${Q.a!=null?'disabled':''}>${o}</button>`).join('')+(Q.a!=null?`<p>${Q.a===z[2]?'✅ Correct.':'❌ Not quite.'} ${z[3]}</p><button class="p" id="qn">${Q.i===QZ.length-1?'See score':'Next'}</button>`:'');
 q.querySelectorAll('[data-o]').forEach(b=>b.onclick=()=>{Q.a=+b.dataset.o;if(Q.a===z[2])Q.s++;drawQ()});
 if(Q.a!=null)$('qn').onclick=()=>{Q.i++;Q.a=null;drawQ()}}

// ---------- wiring ----------
function render(){drawMap();drawJ();drawAtk();$('hsc').hidden=$('fwc').hidden=!S.sent;drawHS();drawFW()}
$('send').onclick=()=>{S={sent:true,msg:$('msg').value.trim()||'Hello server',https:$('proto').value==='https',step:0,hs:0};render()};
$('topo').onchange=$('atk').onchange=render;
$('hsn').onclick=()=>{S.hs++;drawHS()};$('hsr').onclick=()=>{S.hs=0;drawHS()};
$('fadd').onclick=addRule;
drawQ();


// ===== v2: more topologies, attacks, hop-by-hop trace, animation =====
Object.assign(LBL,{you:'💻 Your PC',B:'💻 PC B',C:'💻 PC C',sw:'🔀 Switch',sw1:'🔀 Switch 1',sw2:'🔀 Switch 2',bus:'🔌 Bus',router:'📡 Router',inet:'🌐 Internet',server:'🖥 Server',atk:'😈 Attacker'});
T.mesh={n:{you:[60,130],B:[170,40],C:[170,220],router:[320,130],inet:[460,130],server:[590,130],atk:[300,235]},
 l:[['you','B'],['you','C'],['B','C'],['you','router'],['B','router'],['C','router'],['router','inet'],['inet','server'],['atk','C']],path:['you','router','inet','server'],
 note:'Mesh: every device links to the others. Advantage: many routes, so one break rarely stops traffic. Disadvantage: many cables and high cost.',
 hop:'The frame takes the direct link from your PC to the router. If it broke, it could go via PC B or PC C.',
 pos:'The attacker taps one link, so it sees only the traffic on that link.'};
T.tree={n:{you:[60,40],B:[60,120],C:[60,220],sw1:[190,80],sw2:[190,220],router:[330,130],inet:[470,130],server:[590,130],atk:[190,150]},
 l:[['you','sw1'],['B','sw1'],['C','sw2'],['sw1','router'],['sw2','router'],['router','inet'],['inet','server'],['atk','sw1']],path:['you','sw1','router','inet','server'],
 note:'Tree: switches form levels under a root router. Advantage: scales well and groups devices. Disadvantage: if a higher switch fails, everything below it loses connection.',
 hop:'Switch 1 forwards the frame up to the router. PC B and the other branch do not receive it.',
 pos:'The attacker is plugged into an upper switch and sees only that branch’s traffic, unless it uses ARP spoofing.'};
[['mesh','Mesh'],['tree','Tree']].forEach(([v,t])=>$('topo').add(new Option(t,v)));
[['arp','ARP spoofing'],['mitm','Man-in-the-middle'],['dns','DNS poisoning'],['port','Port scan']].forEach(([v,t])=>$('atk').add(new Option(t,v)));
QZ.push(['Which attack forges ARP replies to impersonate the router?',['SYN flood','ARP spoofing','Port scan'],1,'ARP spoofing targets the data link layer.'],['What does a port scan look for?',['Open services on a server','Weak Wi-Fi passwords','Broken cables'],0,'It finds open ports before an attack.'],['In a tree topology, what happens if a top switch fails?',['Nothing','Devices below it lose connection','Only the server is affected'],1,'Everything under that switch is cut off.'],['What does DNS poisoning do?',['Encrypts traffic','Points a real name to a fake IP','Fills the connection table'],1,'A fake answer sends users to the attacker’s server.']);

function drawMap(){
 const t=T[topo()],st=S.step,a=atk()!=='none';
 const on=new Set(!S.sent?[]:st<5?['you']:st===5?t.path.concat(a?['atk']:[]):st===6?['router']:['server']);
 const blk=S.sent&&fw().blocked&&st>=6,rx=t.n.router[0]+48;
 let s='<svg viewBox="0 0 640 270" role="img" aria-label="Network map">';
 s+=`<rect x="6" y="6" width="${rx-6}" height="236" rx="12" fill="var(--code)" opacity=".6"/><rect x="${rx+4}" y="6" width="${630-rx}" height="236" rx="12" fill="var(--code)" opacity=".3"/><text x="${rx/2}" y="260">Local network 192.168.1.0/24</text><text x="${(rx+634)/2}" y="260">Internet</text>`;
 if(topo()==='bus')s+='<line x1="230" y1="40" x2="230" y2="220" stroke="var(--mu)" stroke-width="6"/>';
 t.l.forEach(([p,q])=>{if((p==='atk'||q==='atk')&&!a)return;const [x1,y1]=t.n[p],[x2,y2]=t.n[q];s+=`<line class="lk ${on.has(p)&&on.has(q)?'on':''}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`});
 for(const k in t.n){if(k==='atk'&&!a)continue;const [x,y]=t.n[k];s+=`<rect class="n ${k==='atk'?'atk':''} ${on.has(k)?'on':''} ${blk&&k==='router'?'blk':''}" x="${x-42}" y="${y-17}" width="84" height="34" rx="8"/><text x="${x}" y="${y+4}">${LBL[k]}</text>`}
 if(blk){const [x,y]=t.n.router;s+=`<text x="${x}" y="${y-26}" style="fill:var(--bad);font-weight:700">🚫 blocked</text>`}
 if(S.sent&&st===5){const d='M'+t.path.map(k=>t.n[k].join(',')).join(' L');s+=`<g><rect x="-17" y="-9" width="34" height="18" rx="5" fill="var(--ac)"/><text y="4" style="fill:#fff;font-size:10px">frame</text><animateMotion dur="${t.path.length*1.1}s" repeatCount="indefinite" path="${d}"/></g>`}
 $('map').innerHTML=s+'</svg>';$('tnote').textContent=t.note}

const SWT='Switch: reads the destination MAC and forwards only out the right port.';
const HOP=k=>({you:'Builds the frame and sends it out (TTL 64).',sw:SWT,sw1:SWT,bus:'Shared cable: every device hears the frame; only the router accepts it.',B:'PC B: repeats the frame onward round the ring.',router:'Router: removes the old MAC, checks the firewall, lowers TTL (64→63) and picks the next hop.',inet:'Internet: several routers forward by IP address, each lowering TTL.',server:'Server: accepts the packet on port '+port()+' and passes it up the stack.'})[k]||'';
const TTL={you:64,sw:64,sw1:64,bus:64,B:64,router:63,inet:60,server:60};
function traceHTML(){const p=T[topo()].path,b=fw().blocked&&S.step>=6;let dead=false;
 const rows=p.map((k,i)=>{let a=HOP(k),c='';if(dead){a='Not reached.';c='mu'}else if(k==='router'&&b){a='🚫 Blocked by the firewall rule.';c='err';dead=true}return`<tr class="${c}"><td>${i+1}</td><td>${LBL[k]}</td><td>${TTL[k]}</td><td>${a}</td></tr>`}).join('');
 return`<h3 style="margin-top:12px">Hop-by-hop trace</h3><div class="scroll"><table><tr><th>#</th><th>Device</th><th>TTL</th><th>What it does</th></tr>${rows}</table></div>`}
function sizeBar(){const n=data().length;return`<div class="sz"><span style="flex:14;background:var(--eth)">Eth 14</span><span style="flex:20;background:var(--ip)">IP 20</span><span style="flex:20;background:var(--tcp)">TCP 20</span><span style="flex:${Math.max(n,6)};background:var(--app)">Data ${n}</span></div>`}

let timer=null;
const COL=['var(--app)','var(--tcp)','var(--ip)','var(--eth)','var(--code)','var(--code)','var(--eth)','var(--ip)','var(--tcp)','var(--app)'];
function play(){if(timer){clearInterval(timer);timer=null;return render()}
 if(S.step>=(fw().blocked?6:9))S.step=0;
 timer=setInterval(()=>{if(S.step>=(fw().blocked?6:9)){clearInterval(timer);timer=null;return render()}S.step++;render()},1800);render()}
$('send').addEventListener('click',()=>{clearInterval(timer);timer=null});
function drawJ(){const j=$('journey');if(!S.sent){j.innerHTML='<h3>Journey</h3><p class="mu">Type a message, choose options and press Send.</p>';return}
 const max=fw().blocked?6:9;if(S.step>max)S.step=max;const L=['App','TCP','IP','Eth','Bits','Transit','−Eth','−IP','−TCP','Done'];
 j.innerHTML=`<div class="jhead"><h3>Journey · step ${S.step+1} of 10</h3><div class="tl">${L.map((l,i)=>`<button data-s="${i}" class="${i===S.step?'cur':''}" style="background:${COL[i]}" ${i>max?'disabled':''}>${i+1}<small>${l}</small></button>`).join('')}</div>
 <div class="bar"><button id="bk" ${S.step===0?'disabled':''}>◀ Back</button><button class="p" id="nx" ${S.step>=max?'disabled':''}>Next ▶</button><button id="pl">${timer?'⏸ Pause':'▶ Auto-play'}</button></div></div>
 <p class="cap">${esc(caps()[S.step])}</p>${stackHTML()}${S.step>=3&&S.step<=5?sizeBar():''}${S.step>=4&&S.step<=5?bytesHTML():''}${S.step>=5?traceHTML():''}`;
 $('bk').onclick=()=>{S.step--;render()};$('nx').onclick=()=>{S.step++;render()};$('pl').onclick=play;
 j.querySelectorAll('[data-s]').forEach(b=>b.onclick=()=>{S.step=+b.dataset.s;render()})}

const AT={
eaves:['Eavesdropping','All layers (captured on the link)','','Use HTTPS (TLS encryption).',['You','Attacker (copies)','Server']],
spoof:['IP spoofing','Network (IP)','The attacker forges the source address so the server believes the packet came from a trusted PC.','Ingress filtering on routers, firewall rules, and never trusting an IP address alone.',['Attacker (fake IP)','Router','Server trusts it']],
syn:['SYN flood','Transport (TCP)','The attacker sends thousands of SYN requests and never sends the final ACK. The server’s connection table fills and real users are refused. See the handshake card.','Rate limiting, SYN cookies, firewall, load balancer.',['Attacker (SYN ×1000)','Server table full','Real user refused']],
arp:['ARP spoofing','Data link (Ethernet)','The attacker sends forged ARP replies claiming “I am the router”, so frames meant for the router reach the attacker first. This is the trick that defeats a switch.','Dynamic ARP inspection, static ARP entries, port security.',['You','Attacker (fake router MAC)','Real router']],
mitm:['Man-in-the-middle','Network and application','The attacker sits between sender and receiver, reading and changing messages. Over HTTP the change goes unnoticed; over HTTPS tampering is detected.','HTTPS with valid certificates, never ignore certificate warnings, VPN on untrusted networks.',['You','Attacker (alters)','Server']],
dns:['DNS poisoning','Application (DNS)','The attacker plants a fake DNS answer so a real name points to the attacker’s server and the user lands on a fake site.','DNSSEC, trusted resolvers, HTTPS certificate checks.',['You ask DNS','Fake answer','Fake server']],
port:['Port scan','Transport (TCP/UDP)','The attacker probes ports on the server to find open services before attacking them.','Close unused ports, intrusion detection, rate limiting.',['Attacker','Probes ports','Server']]};
function drawAtk(){const a=atk(),el=$('atkp');if(a==='none'||!S.sent||S.step<5){el.innerHTML='';return}
 const P=AT[a],pl=esc(S.msg),sc=data().slice(0,16).map(hx).join(' '),t=T[topo()];
 const E={eaves:`<div class="grid2"><div><b>HTTP: attacker reads</b><pre>${S.https?'(this message used HTTPS)':pl}</pre></div><div><b>HTTPS: attacker sees</b><pre>${S.https?sc:'(send with HTTPS to compare)'}</pre></div></div>`,
 mitm:`<div class="grid2"><div><b>Sent</b><pre>${pl}</pre></div><div><b>Received</b><pre class="${S.https?'okc':'err'}">${S.https?'Tampering detected: integrity check fails, data rejected.':pl+' [ALTERED BY ATTACKER]'}</pre></div></div>`,
 dns:`<pre>example.com → ${DST} (real)\nexample.com → 198.51.100.66 (poisoned: attacker’s server)</pre>`,
 arp:`<pre>ARP table on your PC\n192.168.1.1 is at ${DM} (real router)\n192.168.1.1 is at aa:bb:cc:00:00:99 (forged by attacker)</pre>`,
 spoof:`<pre>Real source:   ${SRC}\nForged source: 10.0.0.5 (trusted PC)</pre>`,
 syn:`<div style="height:12px;background:var(--code);border-radius:6px;overflow:hidden"><i style="display:block;width:94%;height:100%;background:var(--bad)"></i></div><p class="mu">Half-open connections: 960 of 1024 slots used.</p>`,
 port:`<div class="scroll"><table><tr><th>Port</th><th>State</th></tr>${[[22,'closed'],[80,'open'],[443,'open'],[3389,'closed']].map(r=>`<tr><td>${r[0]}</td><td class="${r[1]==='open'?'err':'okc'}">${r[1]}</td></tr>`).join('')}</table></div>`}[a];
 el.innerHTML=`<div class="card" style="border-color:var(--bad)"><h3>⚠ Attack: ${P[0]} <span class="chip">${P[1]}</span></h3><div class="flow">${P[4].map(s=>`<span class="${/ttacker|ake/.test(s)?'x':''}">${s}</span>`).join('<i>➜</i>')}</div><p><b>What happens:</b> ${P[2]||'The attacker copies frames passing its position.'}<br><b>Attacker position:</b> ${t.pos}<br><b>Defence:</b> ${P[3]}</p>${E}</div>`}
drawQ();render();

// ================= site shell =================
const store={get(k,d){try{const v=localStorage.getItem('pt_'+k);return v?JSON.parse(v):d}catch(e){return d}},set(k,v){try{localStorage.setItem('pt_'+k,JSON.stringify(v))}catch(e){}}};
const NAV=[['home','🏠','Dashboard'],['sim','📡','Simulator'],['learn','📚','Learn'],['report','🛡','Threat report']];
const RK=[[0,'Rookie'],[25,'Packet Rider'],[60,'Network Scout'],[110,'Trace Analyst'],[160,'Cyber Guardian']];
const LS=[['Layers and encapsulation','Data is wrapped in headers as it moves down the stack: Application, Transport (TCP), Network (IP) and Data link (Ethernet). The receiver unwraps them in reverse order.'],
['IP, MAC and ports','IP addresses identify the destination across networks. MAC addresses identify the next device on the local link. Ports pick the application: 80 for HTTP and 443 for HTTPS.'],
['Hub, switch and router','A hub repeats a frame to every port. A switch learns MAC addresses and forwards only to the right port. A router forwards packets between networks by IP address and lowers the TTL.'],
['Topologies','Star, bus, ring, mesh and tree differ in cost, collisions and what happens when something fails. What an attacker can see also depends on the topology.'],
['Firewalls','A firewall checks rules from top to bottom. The first match decides; if nothing matches, the default action applies. Here rules match destination port and source IP.'],
['HTTPS and attacks','HTTPS encrypts data so a copied frame is unreadable. ARP spoofing hits the data link layer, IP spoofing the network layer, SYN floods and port scans the transport layer, and DNS poisoning the application layer.']];
let acct=null,prog=null;
const pts=()=>basePts()+(prog.bonus||0),basePts=()=>Math.min(prog.sent,5)*4+prog.topos.length*8+prog.attacks.length*10+Math.round(prog.best*.3)+prog.lessons.length*5;
const rk=()=>RK.filter(r=>pts()>=r[0]).pop()[1];
const saveP=()=>store.set('p_'+acct.key,prog);
function toast(t){const e=$('toast');e.textContent=t;e.hidden=false;clearTimeout(e._t);e._t=setTimeout(()=>e.hidden=true,2800)}
async function hash(s){try{const b=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(s));return[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,'0')).join('')}catch(e){return btoa(s)}}
function enter(a){acct=a;store.set('sess',a);prog=Object.assign({sent:0,topos:[],attacks:[],best:0,lessons:[]},store.get('p_'+a.key,{}));
 $('gate').classList.add('out');setTimeout(()=>{if(acct)$('gate').hidden=true},500);$('app').hidden=false;document.body.classList.remove('locked');$('who').textContent=a.name;$('hi').textContent='Welcome, '+a.name;show('home')}
$('out').onclick=()=>{store.set('sess',null);acct=null;$('app').hidden=true;$('gate').hidden=false;setTimeout(()=>$('gate').classList.remove('out'),20);document.body.classList.add('locked')};
function show(id){['home','sim','learn','report'].forEach(s=>$(s).hidden=s!==id);
 $('side').innerHTML=NAV.map(n=>`<button aria-current="${n[0]===id}" onclick="show('${n[0]}')">${n[1]} ${n[2]}</button>`).join('');
 if(id==='home')dash();if(id==='learn')drawLearn();if(id==='report')drawReport();window.scrollTo(0,0)}
function dash(){const p=pts(),pct=Math.min(100,Math.round(p/190*100));$('tot').textContent=p;$('rank').textContent=rk();
 $('dash').innerHTML=`<div class="dash"><div class="pnl"><h3>Your progress</h3><svg class="gauge" viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" fill="none" stroke="var(--bd)" stroke-width="10"/><circle cx="60" cy="60" r="52" fill="none" stroke="var(--ac)" stroke-width="10" stroke-linecap="round" stroke-dasharray="326.7" stroke-dashoffset="${326.7*(1-pct/100)}" transform="rotate(-90 60 60)" style="transition:stroke-dashoffset .6s"/><text x="60" y="68" text-anchor="middle" class="gn">${pct}%</text></svg><p class="rk">Rank: <b>${rk()}</b></p></div>
 <div class="pnl"><h3>Stats</h3><div class="stats"><div><b>${prog.sent}</b><small>messages sent</small></div><div><b>${prog.topos.length}/5</b><small>topologies traced</small></div><div><b>${prog.attacks.length}/7</b><small>attacks studied</small></div><div><b>${prog.best}%</b><small>best quiz score</small></div><div><b>${prog.lessons.length}/6</b><small>lessons read</small></div><div><b>${p}</b><small>points</small></div></div></div></div>`;
 $('cases').innerHTML=[['sim','📡','Packet journey simulator','Trace a message, switch topologies, add attackers and firewall rules',prog.sent+' sent'],['learn','📚','Learn the basics','Six short lessons on layers, addresses, devices and defences',prog.lessons.length+'/6'],['quiz','📝','Quick quiz','Ten questions on layers, topologies and attacks',prog.best+'%'],['report','🛡','Threat report','Every attack with its layer and defence',prog.attacks.length+'/7']].map(c=>`<button class="card fcard" onclick="${c[0]==='quiz'?"show('learn');$('quiz').scrollIntoView()":`show('${c[0]}')`}"><span class="st">${c[4]}</span><strong>${c[1]} ${c[2]}</strong><small>${c[3]}</small></button>`).join('')}
function drawLearn(){$('learn').innerHTML='<h2>Learn the basics</h2><p class="mu">Read each lesson, then mark it as read.</p>'+LS.map((l,i)=>{const d=prog.lessons.includes(i);return`<details class="card"><summary>${i+1}. ${l[0]} ${d?'✅':''}</summary><p>${l[1]}</p><button data-l="${i}" ${d?'disabled':''}>${d?'Read':'Mark as read'}</button></details>`}).join('')+'<div class="card" id="quizc"><h3>📝 Quick quiz</h3><p class="mu">Test what you learned: layers, devices, topologies and attacks.</p><div id="quiz"></div></div>';drawQ();
 $('learn').querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{prog.lessons.push(+b.dataset.l);saveP();toast('+5 points');drawLearn();dash()})}
function drawReport(){const ks=Object.keys(AT),txt=()=>`PacketTrail report for ${acct.name}\nRank: ${rk()} (${pts()} points)\nMessages sent: ${prog.sent}\nTopologies traced: ${prog.topos.join(', ')||'none'}\nAttacks studied: ${prog.attacks.map(k=>AT[k][0]).join(', ')||'none'}\nBest quiz score: ${prog.best}%`;
 $('report').innerHTML=`<h2>Threat report</h2><p class="mu">Run an attack in the simulator and reach step 6 to add it here.</p><div class="scroll card"><table><tr><th>Attack</th><th>Layer</th><th>Defence</th><th>Status</th></tr>${ks.map(k=>`<tr><td>${AT[k][0]}</td><td>${AT[k][1]}</td><td>${AT[k][3]}</td><td class="${prog.attacks.includes(k)?'okc':'mu'}">${prog.attacks.includes(k)?'✔ studied':'<button data-k="'+k+'">Try it</button>'}</td></tr>`).join('')}</table></div><button class="p" id="cpr">Copy text report</button>`;
 $('report').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{$('atk').value=b.dataset.k;show('sim');render();toast('Press Send, then go to step 6')});
 $('cpr').onclick=async()=>{try{await navigator.clipboard.writeText(txt());toast('Report copied')}catch(e){toast('Copy failed')}}}
// progress tracking (document listeners run after the simulator’s own handlers)
function track(){if(!acct)return;let ch=0;
 if(S.sent&&S.step>=5){if(!prog.topos.includes(topo())){prog.topos.push(topo());ch=1}
  const a=atk();if(a!=='none'&&!prog.attacks.includes(a)){prog.attacks.push(a);ch=1;toast('Attack studied: '+AT[a][0]+' (+10)')}}
 if(Q.i>=QZ.length){const p=Math.round(Q.s/QZ.length*100);if(p>prog.best){prog.best=p;ch=1}}
 if(ch){saveP();dash()}}
document.addEventListener('click',track);document.addEventListener('change',track);
$('send').addEventListener('click',()=>{if(acct){prog.sent++;saveP();dash()}});
$('th').onclick=()=>{const r=document.documentElement;r.dataset.theme=r.dataset.theme==='dark'?'light':'dark'};
// auth
const tab=up=>{$('fin').hidden=up;$('fup').hidden=!up;$('tin').setAttribute('aria-selected',!up);$('tup').setAttribute('aria-selected',up);$('ht').textContent=up?'Create your account':'Welcome back';$('hs').textContent=up?'Takes ten seconds.':'Sign in with your email.';$('err').textContent=''};
$('tin').onclick=()=>tab(false);$('tup').onclick=()=>tab(true);
const okMail=e=>/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e);
$('fup').onsubmit=async e=>{e.preventDefault();const n=$('un').value.trim(),m=$('ue').value.trim().toLowerCase(),p=$('upw').value,u=store.get('users',{});
 if(n.length<2)return $('err').textContent='Enter your name.';if(!okMail(m))return $('err').textContent='Enter a valid email address.';if(p.length<6)return $('err').textContent='Password needs at least 6 characters.';if(u[m])return $('err').textContent='That email already has an account. Sign in instead.';
 u[m]={name:n,h:await hash(p)};store.set('users',u);enter({name:n,key:m})};
$('fin').onsubmit=async e=>{e.preventDefault();const m=$('ie').value.trim().toLowerCase(),u=store.get('users',{});
 if(!u[m]||u[m].h!==await hash($('ip').value))return $('err').textContent='Wrong email or password.';enter({name:u[m].name,key:m})};
$('guest').onclick=()=>enter({name:'Guest',key:'guest'});
// cover animation
const TY=['Trace a message layer by layer.','Watch frames cross star, bus, ring, mesh and tree networks.','Block packets with firewall rules.','Defend against seven real attacks.'];
let ti=0,tc=0,td=0;(function ty(){const w=TY[ti];tc+=td?-1:1;$('typ').textContent=w.slice(0,tc);let d=60;if(!td&&tc===w.length){td=1;d=1400}else if(td&&tc===0){td=0;ti=(ti+1)%TY.length;d=300}setTimeout(ty,d)})();
const FE=[['o','OK','192.168.1.10 → 203.0.113.50 TCP 443 · 66 B'],['o','OK','Switch learned aa:bb:cc:00:00:01 on port 1'],['w','WARN','Half-open connections: 960/1024'],['b','BLOCK','Port 80 dropped at router'],['o','OK','TTL 64 → 63 at router'],['w','WARN','Forged ARP reply from aa:bb:cc:00:00:99'],['o','OK','TLS data delivered to server'],['b','BLOCK','Spoofed source 10.0.0.5 rejected']];
let fi=0;setInterval(()=>{const f=$('feed');if(!f)return;const e=FE[fi++%FE.length],d=document.createElement('div');d.className=e[0];d.textContent='['+e[1]+'] '+e[2];f.appendChild(d);while(f.children.length>6)f.removeChild(f.firstChild)},1300);
const sess=store.get('sess',null);if(sess)enter(sess);

// ===== neon live-topology + trace dashboard =====
(function(){
const C1='#2dd4bf',C2='#818cf8',CR='#f87171';
const ICON={
 pc:c=>`<rect x="-11" y="-11" width="22" height="15" rx="2" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M-6 9h12M0 4v5" stroke="${c}" stroke-width="1.8"/>`,
 server:c=>[-12,-3,6].map(y=>`<rect x="-10" y="${y}" width="20" height="7" rx="1.5" fill="none" stroke="${c}" stroke-width="1.6"/><circle cx="6" cy="${y+3.5}" r="1" fill="${c}"/>`).join(''),
 sw:c=>`<rect x="-13" y="-6" width="26" height="12" rx="2" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M-8 -2h2M-3 -2h2M2 -2h2M7 -2h2" stroke="${c}" stroke-width="2"/>`,
 router:c=>`<rect x="-12" y="-1" width="24" height="9" rx="2" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M-6 -5a8 8 0 0 1 12 0M-3 -8.500a12 12 0 0 1 6 0" fill="none" stroke="${c}" stroke-width="1.5"/>`,
 fw:c=>`<rect x="-12" y="-10" width="24" height="20" rx="2" fill="none" stroke="${c}" stroke-width="1.7"/><path d="M-12 -3h24M-12 4h24M-4 -10v7M4 -3v7M-4 4v6" stroke="${c}" stroke-width="1.4"/>`,
 inet:c=>`<circle r="11" fill="none" stroke="${c}" stroke-width="1.7"/><ellipse rx="5" ry="11" fill="none" stroke="${c}" stroke-width="1.3"/><path d="M-11 0h22" stroke="${c}" stroke-width="1.3"/>`,
 atk:c=>`<path d="M0 -11L11 9H-11Z" fill="none" stroke="${c}" stroke-width="1.8"/><path d="M0 -3v6M0 6.500v.1" stroke="${c}" stroke-width="2"/>`};
const kind=k=>({you:'pc',B:'pc',C:'pc',sw:'sw',sw1:'sw',sw2:'sw',bus:'sw',router:'router',inet:'inet',server:'server',atk:'atk'})[k];
const NM={you:'Your PC',B:'PC B',C:'PC C',sw:'Switch',sw1:'Switch 1',sw2:'Switch 2',bus:'Bus',router:'Router + Firewall',inet:'Internet',server:'Server',atk:'Attacker'};
const col=k=>k==='atk'?CR:['router','sw','sw1','sw2','bus'].includes(k)?C2:C1;
window.PTI=ICON;const blockedNow=()=>S.sent&&fw().blocked&&S.step>=6;

const capMark=k=>window.PT&&PT.cp()===NM[k]?`<rect x="-36" y="-34" width="72" height="84" rx="12" fill="none" stroke="#f87171" stroke-width="1.6" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" values="0;18" dur="1s" repeatCount="indefinite"/></rect><text y="-39" text-anchor="middle" style="fill:#f87171;font-size:10px;font-weight:700">● REC ${PT.n(NM[k])}</text>`:'';
drawMap=function(){
 const t=T[topo()],st=S.step,a=atk()!=='none',p=t.path,blk=blockedNow();
 const act=new Set,pl=new Set;p.forEach((k,i)=>{if(i)pl.add(p[i-1]+'>'+k)});
 const run=S.sent&&st===5;
 let s=`<svg viewBox="0 0 640 275" role="img" aria-label="Live network topology"><defs><filter id="gw" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="3.2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter><radialGradient id="pf"><stop offset="0" stop-color="#2dd4bf" stop-opacity=".35"/><stop offset="1" stop-color="#2dd4bf" stop-opacity="0"/></radialGradient></defs>`;
 if(topo()==='bus')s+='<line x1="230" y1="40" x2="230" y2="220" stroke="#818cf8" stroke-opacity=".5" stroke-width="5" filter="url(#gw)"/>';
 t.l.forEach(([x,y],i)=>{
  if((x==='atk'||y==='atk')&&!a)return;
  const A=t.n[x],B=t.n[y],onp=pl.has(x+'>'+y)||pl.has(y+'>'+x),isA=x==='atk'||y==='atk';
  const dead=blk&&onp&&p.indexOf(y)>p.indexOf('router')&&p.indexOf(x)>=p.indexOf('router');
  const lit=run&&onp||(S.sent&&st>5&&onp&&!dead&&!blk),c=isA?CR:(i%2?C2:C1),d=`M${A[0]},${A[1]} L${B[0]},${B[1]}`;
  s+=`<path d="${d}" stroke="${dead?'#555':c}" stroke-opacity="${lit?.95:.35}" stroke-width="${lit?2.6:1.5}" fill="none" ${lit?'filter="url(#gw)"':''} ${isA?'stroke-dasharray="4 4"':''}/>`;
  const n=lit?3:1,dur=lit?1.1:3+i*.3;
  if(!dead)for(let q=0;q<n;q++)s+=`<circle r="${lit?3:2}" fill="${c}" opacity="${lit?1:.55}" filter="url(#gw)"><animateMotion dur="${dur}s" begin="${-q*dur/n}s" repeatCount="indefinite" path="${d}"/></circle>`;
  if(isA&&S.sent&&st>=5)s+=`<circle r="3.5" fill="${CR}" filter="url(#gw)"><animateMotion dur="1.4s" repeatCount="indefinite" path="M${B[0]},${B[1]} L${A[0]},${A[1]}"/></circle>`;
 });
 for(const k in t.n){
  if(k==='atk'&&!a)continue;const[x,y]=t.n[k];
  const here=S.sent&&(st<5?k==='you':st===5?p.includes(k):st===6?k==='router':k==='server');
  const bad=blk&&k==='router',c=bad||k==='atk'?CR:col(k),isFw=k==='router';
  s+=`<g data-k="${k}" style="cursor:pointer" transform="translate(${x},${y})">${capMark(k)}<ellipse cy="14" rx="30" ry="9" fill="url(#pf)" ${bad||k==='atk'?'style="filter:hue-rotate(150deg)"':''}/><ellipse cy="14" rx="26" ry="7" fill="none" stroke="${c}" stroke-opacity="${here?1:.55}" stroke-width="1.6" filter="url(#gw)">${here?'<animate attributeName="rx" values="26;31;26" dur="1.4s" repeatCount="indefinite"/>':''}</ellipse><g filter="url(#gw)" transform="translate(0,-6)">${ICON[isFw?'fw':kind(k)](c)}</g><text y="34" text-anchor="middle">${NM[k]}</text>${bad?`<text y="-26" style="fill:${CR};font-weight:700">BLOCKED</text>`:''}</g>`;
 }
 if(run){const d='M'+p.map(k=>t.n[k].join(',')).join(' L');s+=`<g filter="url(#gw)"><rect x="-17" y="-9" width="34" height="18" rx="5" fill="${C1}"/><text y="4" text-anchor="middle" style="fill:#04101c;font-size:10px;font-weight:700">frame</text><animateMotion dur="${p.length*1.1}s" repeatCount="indefinite" path="${d}"/></g>`}
 $('map').innerHTML=s+'</svg><div class="legend"><span><b style="background:'+C1+'"></b>host / data</span><span><b style="background:'+C2+'"></b>switch / router / firewall</span><span><b style="background:'+CR+'"></b>attacker / blocked</span><span>click a device to capture on it</span></div>';
 $('tnote').textContent=t.note;
};

function ring(v,c){const r=24,L=2*Math.PI*r;return`<svg viewBox="0 0 62 62"><circle cx="31" cy="31" r="${r}" fill="none" stroke="#ffffff1a" stroke-width="6"/><circle cx="31" cy="31" r="${r}" fill="none" stroke="${c}" stroke-width="6" stroke-linecap="round" stroke-dasharray="${L}" stroke-dashoffset="${L*(1-v/100)}" transform="rotate(-90 31 31)" style="filter:drop-shadow(0 0 4px ${c})"/><text x="31" y="37">${v}</text></svg>`}
function drawNV(){
 const nv=$('nv');if(!nv)return;
 if(!S.sent){nv.innerHTML='';return}
 const t=T[topo()],p=t.path,a=atk()!=='none',blk=blockedNow(),st=S.step;
 const reach=blk?p.indexOf('router')+1:st<5?1:st===5?p.length:st===6?p.indexOf('router')+1:p.length;
 const rows=p.map((k,i)=>{const done=i<reach,bad=blk&&k==='router';
  return`<div class="inc ${bad?'r':k==='router'||k.startsWith('sw')||k==='bus'?'p':''} ${done?'':'m'}"><span class="d">${bad?'✕':done?'✓':i+1}</span><div>${NM[k]}<small>${bad?'Dropped by firewall rule':done?'Forwarded':'Waiting'}</small></div><span class="t">TTL ${TTL[k]}</span></div>`}).join('');
 let sec=62+(S.https?18:0)+Math.min(rules.length,3)*5-(a?(S.https&&atk()==='eaves'?3:16):0)+(blk?10:0);sec=Math.max(8,Math.min(99,sec));
 const cl=sec>=75?'':sec>=50?'lo':'vlo',pts=[0,1,2,3,4,5,6].map(i=>{const v=sec-14+Math.sin(i*1.7+sec)*6+i*2.2;return`${i*30},${50-Math.max(4,Math.min(46,v*.46))}`}).join(' ');
 const crit=(a&&!S.https?1:0)+(blk?1:0),high=a?1:0,med=(S.https?0:1)+(rules.length?0:1),mx=Math.max(crit,high,med,1),n=data().length;
 const bars=[['Eth',14,'#818cf8'],['IP',20,'#ff9f43'],['TCP',20,C1],['Data',n,'#34d399']],bm=Math.max(...bars.map(b=>b[1]));
 const enc=S.https?100:0,fwv=blk?100:rules.length?Math.min(100,rules.length*35):0;
 nv.innerHTML=`<div class="gl2"><h4>Trace log · ${p.length} hops</h4>${rows}${a?`<div class="inc r"><span class="d">!</span><div>${AT[atk()][0]}<small>${AT[atk()][1]}</small></div></div>`:''}</div>
 <div class="gl2"><h4>Security posture</h4><div class="big">Overall: <b class="${cl}">${sec}% secure</b></div><svg viewBox="0 0 180 54" style="width:100%;margin-top:6px"><defs><linearGradient id="sg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="${C1}" stop-opacity=".4"/><stop offset="1" stop-color="${C1}" stop-opacity="0"/></linearGradient></defs><polygon points="0,54 ${pts} 180,54" fill="url(#sg)"/><polyline points="${pts}" fill="none" stroke="${C2}" stroke-width="2" style="filter:drop-shadow(0 0 3px ${C2})"/></svg><small style="color:#a3b1c6;font-size:11px">${S.https?'HTTPS on':'HTTP: readable on the wire'} · ${rules.length} firewall rule${rules.length===1?'':'s'}</small></div>
 <div class="gl2"><h4>Alert overview</h4><div class="al"><div><b style="color:#f87171">${crit}</b><small>Critical</small></div><div><b style="color:#ff9f6b">${high}</b><small>High</small></div><div><b style="color:#f5d76e">${med}</b><small>Medium</small></div></div><svg viewBox="0 0 180 56" style="width:100%">${bars.map((b,i)=>`<rect x="${8+i*44}" y="${46-b[1]/bm*38}" width="30" height="${b[1]/bm*38}" rx="5" fill="${b[2]}" opacity=".85" style="filter:drop-shadow(0 0 3px ${b[2]})"/><text x="${23+i*44}" y="55" text-anchor="middle" style="font-size:8px;fill:#a3b1c6">${b[0]} ${b[1]}</text>`).join('')}</svg></div>
 <div class="gl2"><h4>Path health</h4><div class="rings"><div>${ring(Math.round(reach/p.length*100),C1)}Delivered</div><div>${ring(enc,C2)}Encrypted</div><div>${ring(fwv,'#34d399')}Firewall</div></div></div>`}

const _r=render;render=function(){_r();drawNV()};
const mp=$('map').parentElement;mp.classList.add('neo');mp.querySelector('h3').innerHTML='Live network topology <span class="live"><i></i>Real-time trace</span>';
const nvEl=document.createElement('div');nvEl.id='nv';$('journey').after(nvEl);
render();
})();

// ===== Packet Tracer style lab =====
(function(){
const NAVL=['lab','🧪','Packet Tracer lab'];NAV.splice(2,0,NAVL);
const _show=show;show=function(id){$('lab').hidden=id!=='lab';_show(id);if(id==='lab')lbDraw()};
const IC={pc:'pc',sw:'sw',router:'router',server:'server'},NAME={pc:'PC',sw:'Switch',router:'Router',server:'Server'},EM={pc:'💻',sw:'🔀',router:'📡',server:'🖥'};
let L={d:[],l:[],tool:'sel',sel:null,from:null,ev:[],seq:[],step:0,sim:false,cnt:{pc:0,sw:0,router:0,server:0},drag:null},tm=null;
const ok=s=>/^(\d{1,3}\.){3}\d{1,3}$/.test(s)&&s.split('.').every(o=>+o<=255),N=s=>s.split('.').reduce((a,o)=>a*256+ +o,0),NET=(i,m)=>(N(i)&N(m))>>>0;
const dev=id=>L.d.find(x=>x.id===id),isSw=d=>d.type==='sw';
const ifs=d=>(d.type==='router'?[[d.ip,d.mask],[d.ip2,d.mask2]]:[[d.ip,d.mask]]).filter(i=>i[0]&&i[1]&&ok(i[0])&&ok(i[1]));
const pre=m=>N(m).toString(2).replace(/0/g,'').length;
function add(type,x,y,o){const id='d'+Date.now()+Math.random().toString(36).slice(2,5),n=++L.cnt[type],i=L.d.length;
 const d=Object.assign({id,type,name:NAME[type]+n,x:x??80+(i%6)*100,y:y??70+Math.floor(i/6)*100,ip:'',mask:'255.255.255.0',gw:'',ip2:'',mask2:'255.255.255.0'},o);L.d.push(d);return d}
const link=(a,b)=>{if(a!==b&&!L.l.some(k=>k.includes(a)&&k.includes(b)))L.l.push([a,b])};
function example(){L.d=[];L.l=[];L.cnt={pc:0,sw:0,router:0,server:0};
 const p1=add('pc',70,70,{ip:'192.168.1.10',gw:'192.168.1.1'}),p2=add('pc',70,250,{ip:'192.168.1.11',gw:'192.168.1.1'}),s1=add('sw',190,160),r=add('router',320,160,{ip:'192.168.1.1',ip2:'10.0.0.1'}),s2=add('sw',450,160),sv=add('server',570,70,{ip:'10.0.0.10',gw:'10.0.0.1'}),p3=add('pc',570,250,{ip:'10.0.0.11',gw:'10.0.0.1'});
 [[p1,s1],[p2,s1],[s1,r],[r,s2],[s2,sv],[s2,p3]].forEach(([a,b])=>link(a.id,b.id));L.sel=null;L.ev=[];L.seq=[];L.step=0}
// ---- engine ----
function l2(from){const prev={},seen=new Set([from]),q=[from];while(q.length){const c=q.shift();L.l.forEach(k=>{if(!k.includes(c))return;const x=k[0]===c?k[1]:k[0];if(seen.has(x))return;seen.add(x);prev[x]=c;if(isSw(dev(x)))q.push(x)})}return{seen,prev}}
const chain=(prev,to,from)=>{const p=[to];while(p[0]!==from&&prev[p[0]])p.unshift(prev[p[0]]);return p};
const ownerOf=ip=>L.d.find(d=>!isSw(d)&&ifs(d).some(i=>i[0]===ip));
function route(sid,ip){const s=dev(sid),t=ownerOf(ip);
 if(!ifs(s).length)return{ok:false,hops:[sid],why:'Source has no valid IP address.'};
 if(!t)return{ok:false,hops:[sid],why:'Destination host unreachable (no device owns '+ip+').'};
 const same=ifs(s).find(i=>NET(i[0],i[1])===NET(ip,i[1]));
 if(same){const r=l2(sid);if(!r.seen.has(t.id))return{ok:false,hops:[sid],why:'Request timed out: no cable path to the destination.'};return{ok:true,hops:chain(r.prev,t.id,sid)}}
 if(s.type==='router')return{ok:false,hops:[sid],why:'No route to network (router has no matching interface).'};
 const rs=l2(sid),gw=L.d.find(d=>d.type==='router'&&rs.seen.has(d.id)&&ifs(d).some(i=>i[0]===s.gw&&NET(i[0],i[1])===NET(s.ip,s.mask)));
 if(!gw)return{ok:false,hops:[sid],why:'Default gateway '+(s.gw||'(not set)')+' is not reachable.'};
 const a=chain(rs.prev,gw.id,sid),ri=ifs(gw).find(i=>NET(i[0],i[1])===NET(ip,i[1]));
 if(!ri)return{ok:false,hops:a,why:gw.name+': no route to '+ip+' (destination host unreachable).'};
 const r2=l2(gw.id);if(!r2.seen.has(t.id))return{ok:false,hops:a,why:gw.name+': request timed out, no cable path to '+t.name+'.'};
 return{ok:true,hops:a.concat(chain(r2.prev,t.id,gw.id).slice(1))}}
function run(sid,ip){const r=route(sid,ip),h=r.hops,seq=r.ok?h.concat(h.slice(0,-1).reverse()):h.slice(),ev=[];let ttl=r.ok?128:128;
 for(let i=1;i<seq.length;i++){const back=i>=h.length,d=dev(seq[i]);let inf=back?'ICMP Echo reply':'ICMP Echo request';if(d.type==='router')inf+=' · TTL '+(--ttl);ev.push({last:dev(seq[i-1]).name,at:d.name,type:'ICMP',info:inf,bad:0})}
 ev.push(r.ok?{last:dev(seq[seq.length-1]).name,at:dev(sid).name,type:'ICMP',info:'Ping successful',bad:0,good:1}:{last:'—',at:dev(h[h.length-1]).name,type:'ICMP',info:'Dropped: '+r.why,bad:1});
 L.ev=ev;L.seq=seq;L.step=0;L.res=r;window.PTX&&PTX.ping(dev(sid),ip,r);if(window.PT){const s0=dev(sid),sip=(ifs(s0).find(i=>NET(i[0],i[1])===NET(ip,i[1]))||ifs(s0)[0]||[''])[0];PT.lab({ip,sip,seq:seq.map(dev),h:h.length,ok:r.ok,why:r.why})}clearInterval(tm);tm=null;
 if(!L.sim){tm=setInterval(()=>{if(L.step>=L.ev.length){clearInterval(tm);tm=null;return}L.step++;lbDraw()},650)}
 lbDraw();return r}
// ---- drawing ----
const T0=(d)=>d.type==='sw'||ifs(d).length;
function lbDraw(){const sv=$('lbsv');if(!sv||$('lab').hidden)return;
 let s='<defs><filter id="gw2" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs><path d="M0 0" />';
 for(let x=0;x<=640;x+=40)s+=`<path d="M${x} 0V340" stroke="#60a5fa" stroke-opacity=".07"/>`;for(let y=0;y<=340;y+=40)s+=`<path d="M0 ${y}H640" stroke="#60a5fa" stroke-opacity=".07"/>`;
 const cur=L.sim||tm||L.ev.length?L.seq[Math.min(L.step,L.seq.length-1)]:null;
 L.l.forEach((k,i)=>{const a=dev(k[0]),b=dev(k[1]),g=T0(a)&&T0(b),hot=cur&&L.step>0&&L.step<=L.seq.length-1&&((L.seq[L.step-1]===a.id&&L.seq[L.step]===b.id)||(L.seq[L.step-1]===b.id&&L.seq[L.step]===a.id));
  s+=`<line x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="${hot?'#fff':'#2dd4bf'}" stroke-opacity="${hot?1:.55}" stroke-width="${hot?3:2}" ${hot?'filter="url(#gw2)"':''}/><line data-l="${i}" x1="${a.x}" y1="${a.y}" x2="${b.x}" y2="${b.y}" stroke="transparent" stroke-width="12"/><circle cx="${a.x+(b.x-a.x)*.5}" cy="${a.y+(b.y-a.y)*.5}" r="4" fill="${g?'#34d399':'#fbbf24'}" filter="url(#gw2)"/>`});
 L.d.forEach(d=>{const c=d.type==='router'||isSw(d)?'#818cf8':'#2dd4bf',sel=L.sel===d.id,fr=L.from===d.id,ring=fr?'#fbbf24':sel?'#fff':c;
  s+=`<g data-id="${d.id}" transform="translate(${d.x},${d.y})" style="cursor:${L.tool==='sel'?'move':'pointer'}">${window.PT&&PT.cp()===d.name?'<rect x="-36" y="-34" width="72" height="92" rx="12" fill="none" stroke="#f87171" stroke-width="1.6" stroke-dasharray="5 4"><animate attributeName="stroke-dashoffset" values="0;18" dur="1s" repeatCount="indefinite"/></rect><text y="-39" text-anchor="middle" style="fill:#f87171;font-size:10px;font-weight:700">● REC '+PT.n(d.name)+'</text>':''}<ellipse cy="16" rx="30" ry="9" fill="none" stroke="${ring}" stroke-opacity="${sel||fr?1:.55}" stroke-width="1.8" filter="url(#gw2)"/><rect x="-26" y="-22" width="52" height="46" fill="transparent"/><g filter="url(#gw2)" transform="translate(0,-4) scale(1.4)">${PTI[IC[d.type]](c)}</g><text y="38" text-anchor="middle" style="fill:#dce6ff;font-size:11px">${esc(d.name)}</text>${d.ip?`<text y="49" text-anchor="middle" style="fill:#a3b1c6;font-size:9px">${esc(d.ip)}</text>`:''}</g>`});
 const done=L.ev.length&&L.step>=L.ev.length,bad=done&&L.ev[L.ev.length-1].bad;
 if(cur&&L.ev.length){const d=dev(cur);s+=`<g transform="translate(${d.x},${d.y-34})" filter="url(#gw2)"><rect x="-13" y="-8" width="26" height="16" rx="3" fill="${bad?'#f87171':'#34d399'}"/><path d="M-13 -8L0 2L13 -8" fill="none" stroke="#04101c" stroke-width="1.5"/></g>`}
 sv.innerHTML=s;
 $('lbmode').textContent=L.sim?'Simulation':'Realtime';
 const sub=[['sel','👆 Select'],['cab','🔗 Cable'],['cap','🔎 Capture'],['del','🗑 Delete']];
 $('lbhint').textContent=L.tool==='cap'?'Capture: click a device to start a virtual capture on it (click again to stop). Then send a ping.':L.tool==='cab'?'Cable: click two devices to connect them (amber dot = not configured, green = ready).':L.tool==='del'?'Delete: click a device or a cable.':'Drag devices to move them. Click one to configure it and open its console.';
 const names=$('lbsrc'),opt=L.d.filter(d=>!isSw(d)).map(d=>`<option value="${d.id}">${esc(d.name)}</option>`).join(''),op2=L.d.filter(d=>!isSw(d)).flatMap(d=>ifs(d).map(i=>`<option value="${i[0]}">${esc(d.name)} (${i[0]})</option>`)).join('');
 if(names._h!==opt){const v=names.value;names.innerHTML=opt;names.value=v;names._h=opt}if($('lbdst')._h!==op2){const v=$('lbdst').value;$('lbdst').innerHTML=op2;$('lbdst').value=v;$('lbdst')._h=op2}
 document.querySelectorAll('#lbtb [data-t]').forEach(b=>b.className=b.dataset.t===L.tool?'p':'');
 $('lbev').innerHTML='<tr><th>Time</th><th>Last device</th><th>At device</th><th>Type</th><th>Info</th></tr>'+(L.ev.slice(0,L.step).map((e,i)=>`<tr class="${e.bad?'err':e.good?'okc':''}"><td>0.${String(i*3+1).padStart(3,'0')}</td><td>${esc(e.last)}</td><td>${esc(e.at)}</td><td>${e.type}</td><td>${esc(e.info)}</td></tr>`).join('')||'<tr><td colspan="5" class="mu">No events yet. Send a ping.</td></tr>');
 const r=done&&L.res;$('lbres').innerHTML=r?(r.ok?'<span class="okc">✔ Successful: reply received across '+(r.hops.length-1)+' hops.</span>':'<span class="err">✕ Failed: '+esc(r.why)+'</span>'):'';
 $('lbnext').disabled=!L.sim||!L.ev.length||L.step>=L.ev.length;}
// ---- config panel ----
function cfg(){const d=dev(L.sel),c=$('lbcfg');if(!d){c.innerHTML='Select a device on the canvas.';return}
 const f=(k,l,v)=>`<label>${l}<input data-k="${k}" value="${esc(v)}"></label>`;
 c.innerHTML=`<div class="row">${f('name','Name',d.name)}</div>`+(isSw(d)?'<p class="mu">A switch needs no IP: it forwards frames by MAC address.</p>':d.type==='router'?`<div class="row">${f('ip','Gi0/0 IP',d.ip)}${f('mask','Mask',d.mask)}</div><div class="row">${f('ip2','Gi0/1 IP',d.ip2)}${f('mask2','Mask',d.mask2)}</div>`:`<div class="row">${f('ip','IP address',d.ip)}${f('mask','Mask',d.mask)}${f('gw','Default gateway',d.gw)}</div>`)+'<p class="err" id="lberr" style="margin:6px 0"></p>';
 c.querySelectorAll('input').forEach(i=>i.onchange=()=>{const k=i.dataset.k,v=i.value.trim();if(k!=='name'&&v&&!ok(v)){$('lberr').textContent='Invalid address: use four numbers 0 to 255.';return}$('lberr').textContent='';d[k]=k==='name'?(v||d.name):v;lbDraw()})}
// ---- interaction ----
const pos=e=>{const sv=$('lbsv'),p=sv.createSVGPoint();p.x=e.clientX;p.y=e.clientY;return p.matrixTransform(sv.getScreenCTM().inverse())};
$('lbsv').addEventListener('pointerdown',e=>{const g=e.target.closest('[data-id]'),ln=e.target.closest('[data-l]');
 if(L.tool==='del'){if(g){const id=g.dataset.id;L.d=L.d.filter(d=>d.id!==id);L.l=L.l.filter(k=>!k.includes(id));if(L.sel===id)L.sel=null}else if(ln)L.l.splice(+ln.dataset.l,1);cfg();lbDraw();return}
 if(L.tool==='cap'){if(g){const n=dev(g.dataset.id).name;PT.setCp(PT.cp()===n?'all':n)}return}
 if(!g)return;const id=g.dataset.id;
 if(L.tool==='cab'){if(!L.from)L.from=id;else{link(L.from,id);L.from=null}lbDraw();return}
 L.sel=id;const p=pos(e),d=dev(id);L.drag={id,dx:d.x-p.x,dy:d.y-p.y};cfg();lbDraw()});
window.addEventListener('pointermove',e=>{if(!L.drag)return;const p=pos(e),d=dev(L.drag.id);d.x=Math.max(30,Math.min(610,p.x+L.drag.dx));d.y=Math.max(30,Math.min(300,p.y+L.drag.dy));lbDraw()});
window.addEventListener('pointerup',()=>L.drag=null);
// toolbar
$('lbtb').innerHTML=['pc','sw','router','server'].map(t=>`<button data-a="${t}">${EM[t]} ${NAME[t]}</button>`).join('')+'<span class="mu">|</span>'+[['sel','👆 Select'],['cab','🔗 Cable'],['cap','🔎 Capture'],['del','🗑 Delete']].map(t=>`<button data-t="${t[0]}">${t[1]}</button>`).join('')+'<span class="mu">|</span><button id="lbm">⏱ Simulation mode</button><button id="lbex">📂 Example</button><button id="lbclr">Clear</button>';
$('lbtb').onclick=e=>{const b=e.target.closest('button');if(!b)return;
 if(b.dataset.a){add(b.dataset.a);L.tool='sel'}else if(b.dataset.t){L.tool=b.dataset.t;L.from=null}
 else if(b.id==='lbm'){L.sim=!L.sim;b.textContent=L.sim?'▶ Realtime mode':'⏱ Simulation mode';clearInterval(tm);tm=null;if(L.ev.length)L.step=L.sim?0:L.ev.length}
 else if(b.id==='lbex'){example();cfg()}else if(b.id==='lbclr'){L.d=[];L.l=[];L.ev=[];L.seq=[];L.sel=null;L.cnt={pc:0,sw:0,router:0,server:0};cfg()}
 lbDraw()};
$('lbping').onclick=()=>{const s=$('lbsrc').value,i=$('lbdst').value;if(!s||!i){$('lbres').innerHTML='<span class="err">Add devices and give them IP addresses first.</span>';return}run(s,i)};
$('lbnext').onclick=()=>{if(L.step<L.ev.length)L.step++;lbDraw()};
$('lbrst').onclick=()=>{clearInterval(tm);tm=null;L.ev=[];L.seq=[];L.step=0;lbDraw()};
// ---- CLI ----
const out=t=>{const o=$('lbout');o.textContent+='\n'+t;o.scrollTop=o.scrollHeight};
$('lbcmd').onkeydown=e=>{if(e.key!=='Enter')return;const v=e.target.value.trim();e.target.value='';if(!v)return;const d=dev(L.sel);out((d?d.name:'?')+'> '+v);if(!d)return out('Select a device first.');
 const [c,...a]=v.split(/\s+/),w=c.toLowerCase();
 if(w==='help')out('ping <ip> · ipconfig · show ip interface brief · show ip route · hostname <name> · clear');
 else if(w==='clear')$('lbout').textContent='';
 else if(w==='hostname'&&a[0]){d.name=a[0];cfg();lbDraw()}
 else if(w==='ipconfig'&&d.type!=='sw'&&d.type!=='router')out(d.ip?`IPv4 Address: ${d.ip}\nSubnet Mask : ${d.mask}\nGateway     : ${d.gw||'0.0.0.0'}`:'No IP address configured.');
 else if(w==='show'&&a.join(' ')==='ip interface brief')out(d.type==='router'?[[d.ip,d.mask,'Gi0/0'],[d.ip2,d.mask2,'Gi0/1']].map(i=>`${i[2]}  ${i[0]||'unassigned'}  ${i[0]?'up':'down'}`).join('\n'):'Only routers support this command.');
 else if(w==='show'&&a.join(' ')==='ip route')(d.type==='router'&&window.PTX&&PTX.route()),out(d.type==='router'?(ifs(d).map(i=>`C  ${[0,1,2,3].map(b=>(NET(i[0],i[1])>>>(24-8*b))&255).join('.')}/${pre(i[1])} is directly connected`).join('\n')||'No routes.'):'Only routers support this command.');
 else if(w==='ping'&&a[0]){if(!ok(a[0]))return out('Invalid address.');if(d.type==='sw')return out('A switch cannot ping here: give it a PC or router.');const r=run(d.id,a[0]);out(r.ok?`Pinging ${a[0]} with 32 bytes of data:\n`+[1,2,3,4].map(()=>`Reply from ${a[0]}: bytes=32 time<1ms TTL=${128-(r.hops.filter(x=>dev(x).type==='router').length)}`).join('\n')+'\nPing statistics: sent 4, received 4, lost 0 (0% loss)':`Pinging ${a[0]}:\n${r.why}\nPing statistics: sent 4, received 0, lost 4 (100% loss)`)}
 else out('Unknown command. Type help.')};
window.LBD=lbDraw;example();cfg();
})();

// ===== live monitor + packet analyzer =====
(function(){
NAV.splice(3,0,['mon','📊','Virtual traffic monitoring'],['ana','🔍','Virtual packet analyzer']);
const _s=show;show=function(id){$('mon').hidden=id!=='mon';$('ana').hidden=id!=='ana';_s(id);if(id==='mon')mDraw();if(id==='ana')aDraw()};
const R=a=>a[Math.floor(Math.random()*a.length)],I=(a,b)=>a+Math.floor(Math.random()*(b-a+1)),hx=n=>n.toString(16).padStart(2,'0');
const LAN=['10.0.0.5','10.0.0.12','10.0.0.20','10.0.0.31'],SRV=['10.0.0.10','10.0.0.11'],EXT=['93.184.216.34','142.250.80.46','151.101.1.69','8.8.8.8'],BAD=['203.0.113.66','198.51.100.23','185.220.101.9'];
const mac=()=>[0,1,2,3,4,5].map(()=>hx(I(0,255))).join(':');
const P={n:0,list:[],tot:0,inb:0,outb:0,pin:0,pout:0,blk:0,sus:0,bw:Array.from({length:60},()=>[0,0,0]),proto:{},bad:{},paused:0,sel:null,tick:[0,0,0]};
const BLOCKED_PORTS=[23,445,3389];
function gen(){const r=Math.random();let p;
 if(r<.08){const s=R(BAD);p={src:s,dst:R(SRV),proto:'TCP',sp:I(40000,65000),dp:I(1,1024),flags:'SYN',size:60,info:'Port scan probe',sus:1}}
 else if(r<.12){const s=R(BAD);p={src:s,dst:SRV[0],proto:'HTTP',sp:I(40000,65000),dp:80,flags:'PSH,ACK',size:I(300,500),info:"GET /login?user=admin' OR '1'='1 HTTP/1.1",sus:1}}
 else if(r<.15){p={src:R(BAD),dst:R(SRV),proto:'TCP',sp:I(40000,65000),dp:R(BLOCKED_PORTS),flags:'SYN',size:60,info:'Connection attempt to restricted service'}}
 else if(r<.45){p={src:R(LAN),dst:R(EXT),proto:'HTTPS',sp:I(40000,65000),dp:443,flags:R(['ACK','PSH,ACK']),size:I(66,1500),info:'TLS Application Data'}}
 else if(r<.6){p={src:R(LAN),dst:R(EXT),proto:'HTTP',sp:I(40000,65000),dp:80,flags:'PSH,ACK',size:I(120,900),info:R(['GET /index.html HTTP/1.1','GET /style.css HTTP/1.1','POST /api/form HTTP/1.1'])}}
 else if(r<.75){p={src:R(LAN),dst:'8.8.8.8',proto:'DNS',sp:I(40000,65000),dp:53,flags:'',size:I(70,110),info:'Standard query A '+R(['example.com','cdn.site.net','mail.corp.org'])}}
 else if(r<.85){p={src:R(LAN),dst:R(SRV),proto:'ICMP',sp:0,dp:0,flags:'',size:74,info:'Echo (ping) request'}}
 else if(r<.93){p={src:R(EXT),dst:R(LAN),proto:'TCP',sp:443,dp:I(40000,65000),flags:R(['ACK','FIN,ACK','PSH,ACK']),size:I(66,1500),info:'Response data'}}
 else p={src:R(LAN),dst:R(SRV),proto:'UDP',sp:I(40000,65000),dp:R([5353,123,161]),flags:'',size:I(60,200),info:'UDP datagram'};
 p.no=++P.n;p.time=(P.n*0.137).toFixed(3);p.ttl=R([64,64,128,52,117]);p.smac=mac();p.dmac=mac();p.seq=I(1,4e9);p.ack=p.flags.includes('ACK')?I(1,4e9):0;p.win=R([8192,29200,64240]);p.id=I(1,65535);
 const blocked=BLOCKED_PORTS.includes(p.dp)&&BAD.includes(p.src);p.status=blocked?'blocked':p.sus?'suspicious':'allowed';
 p.dir=LAN.includes(p.src)||SRV.includes(p.src)?'out':'in';return p}
P.max=400;P.demo=true;P.file=false;P.fname='';P.cp='all';P.rec=true;P.pts={};
const PRIV=ip=>/^(10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.)/.test(ip);
const ptsOf=p=>{const a=[];if(!PRIV(p.src)||!PRIV(p.dst))a.push('Internet link');if(SRV.includes(p.src)||SRV.includes(p.dst))a.push('Server NIC');a.push('LAN gateway');return a};
function add(p){if(!p.no)p.no=++P.n;(p.pts=p.pts||ptsOf(p)).forEach(n=>P.pts[n]=(P.pts[n]||0)+1);if(p.time==null)p.time=(p.no*0.137).toFixed(3);if(P.rec)P.list.push(p);P.tot++;P.proto[p.proto]=(P.proto[p.proto]||0)+1;
 if(p.dir==='in'){P.pin++;P.inb+=p.size;P.tick[0]+=p.size}else{P.pout++;P.outb+=p.size;P.tick[1]+=p.size}
 if(p.status==='blocked'){P.blk++;P.tick[2]+=p.size}
 if(p.status!=='allowed'){if(p.status==='suspicious')P.sus++;P.bad[p.src]=(P.bad[p.src]||0)+1}
 if(P.list.length>P.max)P.list.splice(0,P.list.length-P.max)}
function step(){if(P.file)return;if(P.demo)for(let k=I(2,6);k>0;k--)add(gen());P.bw.push(P.tick);P.bw.shift();P.tick=[0,0,0];
 if(!$('mon').hidden)mDraw();if(!$('ana').hidden)aDraw()}
const srcLabel=()=>(P.demo?'Traffic: demo + simulator + lab':'Traffic: simulator + lab only')+' · Capture point: '+(P.cp==='all'?'all':P.cp)+(P.rec?' (recording)':' (stopped)');
// ---- lab feed ----
const macOf=d=>{let h=7;for(const c of d.id)h=(h*31+c.charCodeAt(0))>>>0;return '02:'+[0,1,2,3,4].map(i=>hx((h>>>(i*5))&255)).join(':')};
let lseq=0;
window.PT={cp:()=>P.cp,n:k=>P.pts[k]||0,setCp(n){P.cp=n;P.sel=null;if(!$('ana').hidden)aDraw();if(!$('mon').hidden)mDraw();render();if(window.LBD)LBD()},lab(o){if(P.file)return;const t=o.seq,h=o.h;let ttl=128;lseq++;
 for(let i=1;i<t.length;i++){const back=i>=h;if(t[i].type==='router')ttl--;
  add({pts:[t[i-1].name,t[i].name],src:back?o.ip:o.sip,dst:back?o.sip:o.ip,proto:'ICMP',sp:0,dp:0,flags:'',size:74,ttl,smac:macOf(t[i-1]),dmac:macOf(t[i]),seq:0,ack:0,win:0,id:lseq*7+i,status:'allowed',dir:back?'in':'out',lab:1,info:(back?'Echo (ping) reply':'Echo (ping) request')+' seq='+lseq+' ttl='+ttl})}
 if(!o.ok)add({pts:[t[t.length-1].name],src:o.sip||'0.0.0.0',dst:o.sip||'0.0.0.0',proto:'ICMP',sp:0,dp:0,flags:'',size:70,ttl:64,smac:macOf(t[t.length-1]),dmac:macOf(t[0]),seq:0,ack:0,win:0,id:lseq,status:'blocked',dir:'in',lab:1,info:'Destination unreachable: '+o.why});
 if(!$('mon').hidden)mDraw();if(!$('ana').hidden)aDraw()}};
$('ademo').onchange=e=>{P.demo=e.target.checked;if(P.demo&&P.file){P.file=false;P.max=400;P.fname=''}aDraw();if(!$('mon').hidden)mDraw()};
setInterval(step,1000);for(let i=0;i<12;i++)step();
// ---- monitor ----
const kb=b=>b>1e6?(b/1e6).toFixed(2)+' MB':b>1e3?(b/1e3).toFixed(1)+' KB':b+' B';
function mDraw(){mcpDraw();xUpd();$('msrc').textContent=srcLabel()+'. The Virtual packet analyzer shows the same packets.';$('mwin').textContent=P.file?'capture timeline':'last 60 s';const rate=(P.bw[59][0]+P.bw[59][1]),bad=P.blk+P.sus,pct=P.tot?bad/P.tot*100:0,h=Math.max(0,Math.round(100-pct*4)),hc=h>=80?'#34d399':h>=55?'#fbbf24':'#f87171',hl=h>=80?'Good':h>=55?'Warning':'Critical';
 const k=(l,v,c,s)=>`<div class="gl2"><h4>${l}</h4><div style="font-size:24px;font-weight:700;color:${c||'#e6edf7'}">${v}</div><small style="color:#a3b1c6">${s||''}</small></div>`;
 $('mkp').innerHTML=k('Packets captured',P.tot.toLocaleString(),'#2dd4bf','live counter')+k('Incoming',P.pin.toLocaleString(),'#2dd4bf',kb(P.inb))+k('Outgoing',P.pout.toLocaleString(),'#818cf8',kb(P.outb))+k('Throughput',kb(rate)+'/s','#e6edf7','now')+k('Blocked',P.blk,'#f87171','by firewall')+k('Suspicious',P.sus,'#fbbf24','flagged by IDS')+k('Network health',h+'%',hc,hl);
 const mx=Math.max(1500,...P.bw.map(b=>Math.max(b[0],b[1],b[2]))),X=i=>10+i*10.5,Y=v=>155-v/mx*140,pl=j=>P.bw.map((b,i)=>X(i)+','+Y(b[j])).join(' ');
 let s='';for(let i=0;i<=3;i++)s+=`<line x1="10" x2="630" y1="${15+i*46.7}" y2="${15+i*46.7}" stroke="#60a5fa" stroke-opacity=".12"/><text x="12" y="${12+i*46.7}" style="fill:#a3b1c6;font-size:9px">${kb(Math.round(mx*(1-i/3)))}</text>`;
 s+=[[0,'#2dd4bf'],[1,'#818cf8'],[2,'#f87171']].map(([j,c])=>`<polyline points="${pl(j)}" fill="none" stroke="${c}" stroke-width="2" style="filter:drop-shadow(0 0 3px ${c})"/>`).join('');$('mbw').innerHTML=s;
 const pr=Object.entries(P.proto).sort((a,b)=>b[1]-a[1]),pm=pr[0]?pr[0][1]:1;
 $('mpr').innerHTML=pr.map(([n,c])=>`<div class="mrow"><span>${n}</span><i><b style="width:${c/pm*100}%"></b></i><em>${c}</em></div>`).join('');
 const tp=Object.entries(P.bad).sort((a,b)=>b[1]-a[1]).slice(0,5);$('mtop').innerHTML=tp.map(([ip,c])=>`<div class="mrow"><span>${ip}</span><i><b style="width:${c/tp[0][1]*100}%;background:#f87171"></b></i><em>${c}</em></div>`).join('')||'<span class="mu">None yet.</span>'}
// ---- analyzer ----
const esc2=s=>String(s).replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
function aDraw(){$('asrc').textContent=srcLabel();capOpts();xUpd();const fp=$('afp').value,fs=$('afs').value,ft=$('aft').value.trim();
 const f=P.list.filter(p=>(P.cp==='all'||(p.pts||[]).includes(P.cp))&&(!fp||p.proto===fp)&&(!fs||p.status===fs)&&(!ft||p.src.includes(ft)||p.dst.includes(ft)||String(p.sp)===ft||String(p.dp)===ft));
 $('acnt').textContent=f.length+' of '+P.list.length+' packets';
 $('atb').innerHTML='<tr><th>No.</th><th>Time</th><th>Source</th><th>Destination</th><th>Proto</th><th>Port</th><th>Size</th><th>Flags</th><th>Status</th><th>Info</th></tr>'+f.slice(-60).reverse().map(p=>`<tr data-n="${p.no}" class="pk ${p.status} ${P.sel===p.no?'sel':''}"><td>${p.lab?'🧪 ':''}${p.no}</td><td>${p.time}</td><td>${p.src}</td><td>${p.dst}</td><td>${p.proto}</td><td>${p.sp||'-'} → ${p.dp||'-'}</td><td>${p.size}</td><td>${p.flags||'-'}</td><td>${p.status}</td><td>${esc2(p.info).slice(0,48)}</td></tr>`).join('')}
function detail(n){const p=P.list.find(x=>x.no===n);if(!p){$('adt').innerHTML='<span class="mu">That packet has scrolled out of the buffer.</span>';return}
 const fl=['URG','ACK','PSH','RST','SYN','FIN'],tcp=['TCP','HTTP','HTTPS'].includes(p.proto),udp=['UDP','DNS'].includes(p.proto);
 const hex=p.raw&&p.raw.length?Array.from(p.raw.slice(0,64)):Array.from(esc2(p.info).replace(/&lt;/g,'<')).slice(0,48).map(c=>c.charCodeAt(0)),rows=[];for(let i=0;i<hex.length;i+=16){const c=hex.slice(i,i+16);rows.push(`${i.toString(16).padStart(4,'0')}  ${c.map(hx).join(' ').padEnd(47)}  ${esc2(c.map(x=>x>31&&x<127?String.fromCharCode(x):'.').join(''))}`)}
 const L=(t,b)=>`<details open><summary>${t}</summary><div class="lay">${b}</div></details>`;
 $('adt').innerHTML=`<p class="mu">Status: <b class="st-${p.status}">${p.status}</b> · direction: ${p.dir==='in'?'incoming':'outgoing'}</p>`+L(`Frame ${p.no}: ${p.size} bytes on wire`,`Arrival time: ${p.time} s`)+L('Ethernet II',`Src: ${p.smac}<br>Dst: ${p.dmac}<br>Type: ${p.arp?'ARP (0x0806)':'IPv4 (0x0800)'}`)+(p.arp?'':L('Internet Protocol v4',`Version: 4 · Header length: 20 bytes<br>Identification: 0x${p.id.toString(16)}<br>Time to live: ${p.ttl}<br>Protocol: ${tcp?'TCP (6)':udp?'UDP (17)':'ICMP (1)'}<br>Source: ${p.src}<br>Destination: ${p.dst}`))+(tcp?L('Transmission Control Protocol',`Src port: ${p.sp} · Dst port: ${p.dp}<br>Seq: ${p.seq} · Ack: ${p.ack}<br>Flags: ${fl.map(x=>p.flags.includes(x)?'<b>'+x+'</b>':'<span class="mu">'+x+'</span>').join(' ')}<br>Window: ${p.win}`):udp?L('User Datagram Protocol',`Src port: ${p.sp} · Dst port: ${p.dp}<br>Length: ${p.size-34}`):L(p.proto,esc2(p.info)))+L('Payload',`${esc2(p.info)}<pre>${rows.join('\n')}</pre>`)}
$('atb').onclick=e=>{const r=e.target.closest('tr[data-n]');if(!r)return;P.sel=+r.dataset.n;detail(P.sel);aDraw()};
function capOpts(){const h='<option value="all">All capture points</option>'+Object.keys(P.pts).sort().map(n=>`<option value="${esc2(n)}">${esc2(n)}</option>`).join(''),e=$('acp');if(e._h!==h){e.innerHTML=h;e._h=h}e.value=P.cp}
function mcpDraw(){const el=$('mcp');if(!el)return;const f=P.cp==='all'?P.list:P.list.filter(p=>(p.pts||[]).includes(P.cp)),c=k=>f.filter(p=>p.status===k).length,by=f.reduce((a,p)=>a+p.size,0),b=(l,v,cl)=>`<div class="gl2"><h4>${l}</h4><b style="font-size:20px;color:${cl||'inherit'}">${v}</b></div>`;
 el.innerHTML=`<div class="mgrid" style="grid-template-columns:repeat(2,1fr);margin:0 0 8px">${b('Packets',f.length)}${b('Data',kb(by))}${b('Blocked',c('blocked'),'#f87171')}${b('Suspicious',c('suspicious'),'#fbbf24')}</div><p class="mu">Point: <b>${P.cp==='all'?'All':esc2(P.cp)}</b> · ${P.rec?'<span class="st-allowed">● recording</span>':'■ stopped'}<br>Choose where to capture: the menu in Virtual packet analyzer, a device on the Simulator map, or 🔎 Capture in the Lab.</p>`}
$('acp').onchange=e=>PT.setCp(e.target.value);
const SN={you:'Your PC',B:'PC B',C:'PC C',sw:'Switch',sw1:'Switch 1',sw2:'Switch 2',bus:'Bus',router:'Router + Firewall',inet:'Internet',server:'Server',atk:'Attacker'};
$('map').addEventListener('click',e=>{const g=e.target.closest('[data-k]');if(g){const n=SN[g.dataset.k];PT.setCp(P.cp===n?'all':n)}});
$('send').addEventListener('click',()=>{if(!S.sent)return;const t=T[topo()],p=t.path,https=$('proto').value==='https',nm=k=>SN[k]||k,sip='192.168.1.10',dip='93.184.216.34',port=https?443:80,sp=I(40000,60000),sq=I(1000,9e8),all=p.map(nm),by=Uint8Array.from(data());let ttl=64;
 const mk=o=>Object.assign({src:sip,dst:dip,proto:https?'HTTPS':'HTTP',sp,dp:port,flags:'',size:60,ttl:64,smac:mac(),dmac:mac(),seq:sq,ack:0,win:64240,id:I(1,65535),status:'allowed',dir:'out',sim:1,info:'',pts:all},o);
 add(mk({flags:'SYN',info:'TCP handshake: SYN'}));add(mk({src:dip,dst:sip,sp:port,dp:sp,flags:'SYN,ACK',ack:sq+1,dir:'in',info:'TCP handshake: SYN, ACK'}));add(mk({flags:'ACK',ack:2,info:'TCP handshake: ACK'}));
 const ri=p.indexOf('router'),blk=fw().blocked&&ri>=0,last=blk?ri:p.length-1;
 for(let i=1;i<=last;i++){if(p[i]==='router')ttl--;add(mk({flags:'PSH,ACK',size:by.length+54,ttl,raw:by,pts:[nm(p[i-1]),nm(p[i])],info:https?'TLS Application Data (encrypted)':'POST /message HTTP/1.1 · "'+S.msg+'"'}))}
 if(blk)add(mk({status:'blocked',flags:'RST',info:'Dropped by firewall rule',pts:[nm('router')],dir:'in',src:dip,dst:sip,sp:port,dp:sp}));
 const a=atk();if(a==='eaves')add(mk({status:'suspicious',raw:by,size:by.length+54,pts:['Attacker'],info:https?'Eavesdropper copied ciphertext (unreadable)':'Eavesdropper copied readable data: "'+S.msg+'"'}));
 if(a==='spoof')add(mk({src:'203.0.113.66',status:'suspicious',flags:'SYN',pts:['Attacker',nm('router')],info:'Spoofed source address (claims to be '+sip+')'}));
 if(a==='syn')for(let i=0;i<12;i++)add(mk({src:'203.0.113.66',sp:I(1024,65000),status:'suspicious',flags:'SYN',pts:['Attacker',nm('router'),nm('server')],info:'SYN flood (no ACK follows)'}));
 if(a==='arp'||a==='mitm')add(mk({status:'suspicious',raw:by,size:by.length+54,pts:['Attacker',nm('router')],info:a==='arp'?'Forged ARP reply: attacker claims to be the router':'Man-in-the-middle relayed this frame'}));
 render();if(!$('ana').hidden)aDraw()});

// ---- explainer: how capture + monitoring work ----
function xHTML(k){const B=(x,y,w,h,c,t1,t2,d)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="${c}22" stroke="${c}" stroke-width="1.6" ${d?'stroke-dasharray="5 4"':''}/><text x="${x+w/2}" y="${y+22}" text-anchor="middle" style="font-size:12px;font-weight:700">${t1}</text><text x="${x+w/2}" y="${y+40}" text-anchor="middle" style="font-size:10px;opacity:.8">${t2}</text>`;
 const dot=(p,c,d,b)=>`<circle r="3.5" fill="${c}"><animateMotion dur="${d}s" begin="${b}s" repeatCount="indefinite" path="${p}"/></circle>`;
 const go=(id,t)=>`<button class="gob" onclick="show('${id}')">${t}</button>`;
 return `<details class="card xex" open><summary><b>💡 How virtual capture &amp; live monitoring work</b></summary>
 <svg viewBox="0 0 640 190" style="margin-top:8px"><path d="M120 95H175M295 95H345M435 80L490 50M435 110L490 140" stroke="#a3b1c6" stroke-width="1.5" fill="none"/>
 ${B(10,55,110,80,'#2dd4bf','1. Traffic','PC · Server · Internet')}${B(175,45,120,100,'#f87171','2. Capture point','a device you watch',1)}
 <text x="235" y="118" text-anchor="middle" style="font-size:11px;fill:#f87171;font-weight:700">● REC <tspan class="xcp"></tspan></text>
 ${B(345,60,90,70,'#818cf8','3. Buffer','<tspan class="xbuf">0</tspan> packets')}${B(490,20,145,60,'#2dd4bf','4a. Analyzer','one packet, every header')}${B(490,110,145,60,'#34d399','4b. Monitor','totals, graphs, health')}
 ${dot('M120 95H175','#2dd4bf',1.6,0)}${dot('M120 95H175','#2dd4bf',1.6,.8)}${dot('M295 95H345','#f87171',1.6,.4)}${dot('M435 80L490 50','#818cf8',1.6,.2)}${dot('M435 110L490 140','#818cf8',1.6,1)}
 <text x="10" y="178" style="font-size:11px">Total seen: <tspan class="xpk" style="font-weight:700">0</tspan> packets</text></svg>
 <ol><li><b>Traffic</b> is created by the Simulator, the Lab and the demo generator. Nothing leaves your browser.</li>
 <li><b>Capture point</b> is where you place the sniffer. Only packets passing that device are recorded, like Wireshark on one interface. Click a device on the Simulator map or use 🔎 Capture in the Lab.</li>
 <li>Recorded packets wait in the <b>buffer</b> (last 400). <b>■ Stop capture</b> freezes it so you can study it.</li>
 <li>The <b>Analyzer</b> is the microscope (one packet at a time). The <b>Monitor</b> is the dashboard (counts and trends).</li></ol>
 <p class="mu"><b>Why both?</b> The Monitor tells you <i>something is wrong</i> (blocked or suspicious count rises). The Analyzer tells you <i>what</i>: filter Suspicious and you may see one IP sending SYN to many ports, which is a port scan.</p>
 <div class="bar">${go('sim','1 · Generate traffic')}${go('ana','2 · Inspect packets')}${go('mon','3 · Watch trends')}${k==='ana'?'<button class="gob" id="xsus">Try: show suspicious only</button>':''}</div></details>`}
function xUpd(){document.querySelectorAll('.xpk').forEach(e=>e.textContent=P.tot);document.querySelectorAll('.xbuf').forEach(e=>e.textContent=P.list.length);document.querySelectorAll('.xcp').forEach(e=>e.textContent=P.cp==='all'?'all points':P.cp)}
$('xmon').innerHTML=xHTML('mon');$('xana').innerHTML=xHTML('ana');
$('xsus').onclick=()=>{$('afs').value='suspicious';aDraw()};
['afp','afs','aft'].forEach(i=>$(i).oninput=aDraw);
$('aps').onclick=()=>{P.rec=!P.rec;$('aps').textContent=P.rec?'■ Stop capture':'▶ Start capture';aDraw();if(!$('mon').hidden)mDraw()};
$('acl').onclick=()=>{P.list=[];P.sel=null;$('adt').innerHTML='Click a packet in the list.';aDraw()};
})();

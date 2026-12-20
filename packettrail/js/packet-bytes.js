(()=>{const i=document.getElementById('xi'),o=document.getElementById('xo'),n=document.getElementById('xn');
const w=x=>[x>>8&255,x&255];
const sum=a=>{let s=0;for(let k=0;k<a.length;k+=2)s+=a[k]*256+(a[k+1]||0);while(s>65535)s=(s&65535)+(s>>>16);return ~s&65535};
function draw(){const d=[...new TextEncoder().encode(i.value)],src=[192,168,1,10],dst=[93,184,216,34];
const eth=[0,26,43,60,77,94,0,17,34,51,68,85,8,0];
const ip=[69,0,...w(40+d.length),0,1,64,0,64,6,0,0,...src,...dst];ip.splice(10,2,...w(sum(ip)));
const tcp=[...w(49152),...w(80),0,0,0,1,0,0,0,1,80,24,...w(64240),0,0,0,0];
tcp.splice(16,2,...w(sum([...src,...dst,0,6,...w(20+d.length),...tcp,...d])));
o.textContent='';
[['Ethernet header: MAC addresses for the next hop',eth,'#818cf8'],['IP header: source and destination addresses, TTL and checksum',ip,'#fbbf24'],['TCP header: port numbers, sequence number and checksum',tcp,'#60a5fa'],['Your message, encoded as UTF-8',d,'#2dd4bf']].forEach(([t,a,c])=>a.forEach(b=>{const e=document.createElement('button');e.type='button';e.textContent=b.toString(16).padStart(2,'0');e.style.cssText=`width:auto;padding:3px 6px;font:inherit;border:0;border-bottom:3px solid ${c};border-radius:4px;background:#0f1216;color:#e6edf7`;e.onclick=()=>n.textContent=`${t}. This byte is ${b} in decimal.`;o.append(e)}));}
i.oninput=draw;draw()})();

// A small private line between the phone page and the glasses page.
// Each message is encrypted in the browser with a key made from the pairing
// code, then passed on by two free public MQTT relays. The relays see only
// scrambled bytes, and they are asked to keep nothing (QoS 0, not retained).
export const RELAYS=['wss://mqtt.eclipseprojects.io:443/mqtt','wss://broker.emqx.io:8084/mqtt'];
const LETTERS='ABCDEFGHJKLMNPQRSTUVWXYZ23456789',enc=new TextEncoder(),dec=new TextDecoder();
export const newCode=()=>[...crypto.getRandomValues(new Uint8Array(10))].map(b=>LETTERS[b&31]).join('');
export const cleanCode=t=>[...String(t||'').toUpperCase()].filter(c=>LETTERS.includes(c)).join('').slice(0,10);
export const showCode=c=>c.slice(0,5)+' '+c.slice(5);

const str=s=>{const b=enc.encode(s);return[b.length>>8,b.length&255,...b]};
const packet=(head,body)=>{const n=[];let l=body.length;do{let d=l%128;l=l>>7;n.push(l?d|128:d)}while(l);const out=new Uint8Array(1+n.length+body.length);out[0]=head;out.set(n,1);out.set(body,1+n.length);return out};

function relay(url,topic,onBytes,onUp){
 let ws,ping,wait=1000,closed=false,up=false;
 const set=v=>{if(v!==up){up=v;onUp()}};
 const dial=()=>{
  let buf=new Uint8Array(0);
  try{ws=new WebSocket(url,'mqtt')}catch(e){return}
  const me=ws;ws.binaryType='arraybuffer';
  const slow=setTimeout(()=>{if(!up)me.close()},12000);
  ws.onopen=()=>me.send(packet(0x10,[...str('MQTT'),4,2,0,60,...str('c'+Math.random().toString(36).slice(2,14))]));
  ws.onmessage=e=>{
   const d=new Uint8Array(e.data),j=new Uint8Array(buf.length+d.length);j.set(buf);j.set(d,buf.length);buf=j;
   for(;;){
    let i=1,len=0,mul=1,b;
    do{if(i>=buf.length)return;b=buf[i++];len+=(b&127)*mul;mul*=128}while(b&128&&i<5);
    if(buf.length<i+len)return;
    const type=buf[0]>>4,body=buf.slice(i,i+len);buf=buf.slice(i+len);
    if(type===2){if(body[1])return me.close();me.send(packet(0x82,[0,1,...str(topic),0]))}
    if(type===9){set(true);wait=1000;clearTimeout(slow);clearInterval(ping);ping=setInterval(()=>{if(me.readyState===1)me.send(new Uint8Array([0xc0,0]))},25000)}
    if(type===3){const t=(body[0]<<8)+body[1];onBytes(body.slice(2+t))}
   }
  };
  ws.onclose=()=>{clearTimeout(slow);if(me!==ws)return;clearInterval(ping);set(false);if(!closed)setTimeout(dial,wait),wait=Math.min(wait*2,20000)};
 };
 dial();
 return{send:b=>{if(up&&ws.readyState===1)ws.send(packet(0x30,[...str(topic),...b]))},up:()=>up,redial:()=>{if(!up&&!closed&&ws.readyState>1){wait=1000;dial()}},close:()=>{closed=true;clearInterval(ping);ws&&ws.close()}};
}

// onMessage gets each new message from the other side. onState gets true or false.
export async function connect(code,onMessage,onState=()=>{}){
 const base=await crypto.subtle.importKey('raw',enc.encode(code),'PBKDF2',false,['deriveBits']);
 const bits=new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode('glasses-cues-1'),iterations:200000},base,384));
 const key=await crypto.subtle.importKey('raw',bits.slice(0,32),'AES-GCM',false,['encrypt','decrypt']);
 const topic='cues/'+[...bits.slice(32)].map(b=>b.toString(16).padStart(2,'0')).join('');
 const me=Math.random().toString(36).slice(2,8),seen=new Set();
 const take=async b=>{try{
   const m=JSON.parse(dec.decode(await crypto.subtle.decrypt({name:'AES-GCM',iv:b.slice(0,12)},key,b.slice(12))));
   if(m.me===me||seen.has(m.id))return;seen.add(m.id);if(seen.size>500)seen.delete(seen.values().next().value);onMessage(m);
  }catch(e){}};
 const state=()=>onState(lines.some(l=>l.up()));
 const lines=RELAYS.map(u=>relay(u,topic,take,()=>state()));
 return{
  async send(m){const iv=crypto.getRandomValues(new Uint8Array(12));const c=new Uint8Array(await crypto.subtle.encrypt({name:'AES-GCM',iv},key,enc.encode(JSON.stringify({...m,me,id:me+Math.random().toString(36).slice(2,10)}))));const b=new Uint8Array(12+c.length);b.set(iv);b.set(c,12);lines.forEach(l=>l.send(b))},
  redial(){lines.forEach(l=>l.redial())},close(){lines.forEach(l=>l.close())}};
}

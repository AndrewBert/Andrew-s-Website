// Speech to text on this device. The model is Moonshine (Useful Sensors), and
// Silero finds where speech starts and stops. Sound never leaves this worker.
import * as ort from 'onnxruntime-web/wasm';
ort.env.wasm.numThreads=1;
ort.env.wasm.wasmPaths='https://cdn.jsdelivr.net/npm/onnxruntime-web@'+ORT_VERSION+'/dist/';
const HUB='https://huggingface.co/onnx-community/',MOON=HUB+'moonshine-base-ONNX/resolve/main/';
const RATE=16000,PRE=14,QUIET=16,LONG=RATE*9,LAYERS=8,HEADS=8,DIM=52,START=1,END=2;
const T=(type,data,dims)=>new ort.Tensor(type,data,dims);
let vad,enc,dec,vocab,state,frames=[],pre=[],quiet=0,talking=false,chain=Promise.resolve(),job=0,done=0;
const fresh=()=>{state=T('float32',new Float32Array(256),[2,1,128]);frames=[];pre=[];quiet=0;talking=false};

// Downloads a file once and keeps it in the browser's cache.
async function file(url){
 let box=null;try{box=await caches.open('side-note-model-1');const hit=await box.match(url);if(hit)return await hit.arrayBuffer()}catch(e){}
 const r=await fetch(url);if(!r.ok)throw Error('Download failed ('+r.status+')');
 const parts=[],rd=r.body.getReader();for(let x;!(x=await rd.read()).done;){parts.push(x.value);done+=x.value.length;postMessage({t:'load',done})}
 const b=new Blob(parts);try{await box?.put(url,new Response(b))}catch(e){}
 return b.arrayBuffer();
}
const open=async url=>ort.InferenceSession.create(new Uint8Array(await file(url)),{executionProviders:['wasm']});
async function load(){
 fresh(); // one after the other, so the memory peak stays low
 vad=await open(HUB+'silero-vad/resolve/main/onnx/model.onnx');
 const v=JSON.parse(new TextDecoder().decode(await file(MOON+'tokenizer.json'))).model.vocab;vocab=[];for(const k in v)vocab[v[k]]=k;
 enc=await open(MOON+'onnx/encoder_model_quantized.onnx');
 dec=await open(MOON+'onnx/decoder_model_merged_quantized.onnx');
 await write(new Float32Array(RATE),2);
 postMessage({t:'ready'});
}
function words(ids){
 const out=[],utf=new TextEncoder();
 for(const i of ids){const w=vocab[i];if(w==null||i<3)continue;const b=/^<0x([0-9A-F]{2})>$/.exec(w);if(b)out.push(parseInt(b[1],16));else out.push(...utf.encode(w.replace(/\u2581/g,' ')))}
 return new TextDecoder().decode(new Uint8Array(out)).trim();
}
async function write(sound,most){
 const hidden=(await enc.run({input_values:T('float32',sound,[1,sound.length])})).last_hidden_state,ids=[],past={};
 for(let l=0;l<LAYERS;l++)for(const s of['decoder','encoder'])for(const k of['key','value'])past[`past_key_values.${l}.${s}.${k}`]=T('float32',new Float32Array(0),[1,HEADS,0,DIM]);
 let next=START;
 for(let n=0;n<most;n++){
  const o=await dec.run({input_ids:T('int64',[BigInt(next)],[1,1]),encoder_hidden_states:hidden,use_cache_branch:T('bool',[n>0],[1]),...past});
  for(const k in o)if(k!=='logits'&&(n===0||k.includes('.decoder.')))past[k.replace('present','past_key_values')]=o[k];
  const p=o.logits.data;next=0;for(let i=1;i<p.length;i++)if(p[i]>p[next])next=i;
  if(next===END)break;ids.push(next);
  const e=ids.slice(-4).join();if(ids.length>11&&e===ids.slice(-8,-4).join()&&e===ids.slice(-12,-8).join()){ids.length-=8;break} // stuck on a phrase
 }
 return words(ids);
}
async function flush(){
 const f=frames;frames=[];quiet=0;talking=false;
 if(f.length<PRE+4)return;
 const a=new Float32Array(f.length*512);f.forEach((x,i)=>a.set(x,i*512));
 let peak=0;for(const x of a)peak=Math.max(peak,Math.abs(x));
 if(peak>0){const g=Math.min(12,.7/peak);for(let i=0;i<a.length;i++)a[i]*=g} // a far voice is quiet, so bring it up
 const t0=performance.now(),sec=a.length/RATE,text=await write(a,Math.ceil(sec*7)+6);
 if(/[a-z0-9]/i.test(text))postMessage({t:'text',text,sec,ms:performance.now()-t0});
}
async function hear(x){
 const o=await vad.run({input:T('float32',x,[1,512]),sr:T('int64',[BigInt(RATE)],[]),state});state=o.stateN;
 const p=o.output.data[0];
 if(!talking){if(p>.35){talking=true;frames=[...pre,x];pre=[]}else{pre.push(x);if(pre.length>PRE)pre.shift()}return}
 frames.push(x);quiet=p<.25?quiet+1:0;
 if(quiet>=QUIET||frames.length*512>=LONG)await flush();
}
const oops=x=>postMessage({t:'error',text:String(x&&x.message||x)});
onmessage=e=>{
 const m=e.data;
 if(m.t==='load')load().catch(oops);
 else if(m.t==='stop'){job++;chain=chain.then(fresh)}
 else{const j=job;chain=chain.then(()=>j===job?hear(m):0).catch(oops)}
};

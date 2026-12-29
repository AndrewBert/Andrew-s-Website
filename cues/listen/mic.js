// Takes the microphone at any rate and hands on 16 kHz mono, 512 samples a time.
registerProcessor('mic',class extends AudioWorkletProcessor{
 constructor(){super();this.step=sampleRate/16000;this.pos=0;this.sum=0;this.n=0;this.out=new Float32Array(512);this.i=0}
 process([input]){
  const c=input[0];if(!c)return true;
  for(let k=0;k<c.length;k++){
   this.sum+=c[k];this.n++;this.pos++;
   if(this.pos>=this.step){this.pos-=this.step;this.out[this.i++]=this.sum/this.n;this.sum=0;this.n=0;
    if(this.i===512){this.port.postMessage(this.out,[this.out.buffer]);this.out=new Float32Array(512);this.i=0}}
  }
  return true;
 }});

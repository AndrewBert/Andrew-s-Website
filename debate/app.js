{
const VIDEO='H8citI3uIXg',$=i=>document.getElementById(i),au=$('au'),stage=$('stage'),cap=$('cap'),msg=$('msg');
const ICON={play:'<svg viewBox="0 0 24 24"><path d="M6 4l15 8-15 8z"/></svg>',pause:'<svg viewBox="0 0 24 24"><path d="M6 4h4.500v16H6zM13.5 4H18v16h-4.500z"/></svg>',again:'<svg viewBox="0 0 24 24"><path d="M12 5V1L6 6l6 5V7a5.5 5.5 0 1 1-5.5 5.500H4A8 8 0 1 0 12 5z"/></svg>'};
let steps=[],i=-1,on=false,started=false,done=false,yt=null,ready=false,state=-1,scene='',inClip=false,clipAt=0,asked=0,stuck=0,ours=0,lock=null,blobs={};
const log=self.__log=[];
const mmss=t=>Math.floor(t/60)+':'+String(Math.floor(t%60)).padStart(2,'0');
const say=(m,html='')=>{msg.hidden=!m;if(m)msg.innerHTML=`<span>${m}</span>${html}`};

/* ---- panel ---- */
function show(name,n){
 if(scene!==name){scene=name;stage.innerHTML=`<div class="sc">${SC[name]}</div>`;stage.scrollTop=0;fit();stage.offsetWidth}
 for(const e of stage.querySelectorAll('[data-g]')){const w=+e.dataset.g===n||(n>+e.dataset.g&&!e.parentNode.querySelector(`[data-g="${n}"]`));if(w!==e.classList.contains('on')){e.classList.toggle('on',w);fit()}}
 for(const e of stage.querySelectorAll('[data-s]')){const w=+e.dataset.s<=n;e.classList.toggle('on',w)}
}
// shrink a part a little when the phone is short, so nothing needs scrolling
function fit(){const c=stage.firstElementChild;if(!c)return;let z=1;c.style.zoom=1;for(let k=0;k<12&&stage.scrollHeight>stage.clientHeight+1&&z>.66;k++){z-=.03;c.style.zoom=z}}
addEventListener('resize',()=>fit());
function clipPanel(s){scene='';stage.innerHTML=`<div class="sc"><h2>${s.label}</h2>${who(s.who)}<div class="cp"><i></i></div></div>`;cap.innerHTML=`<span class="dim">Real clip, from ${mmss(s.a)} in the video</span>`;fit()}
// one or two short lines of speech at a time
const BITS={};
function bits(x){return BITS[x]||=(x.match(/[^.?!]+[.?!]+/g)||[x]).flatMap(s=>{if(s.length<=78)return[s];const w=s.trim().split(' '),n=Math.ceil(s.length/70),o=[];let l='';for(const y of w){if(l&&(l.length+y.length>s.length/n+4||(/,$/.test(l)&&l.length>s.length/n*.7))){o.push(l);l=''}l+=(l?' ':'')+y}o.push(l);return o})}
function sentence(c,t){const parts=bits(c[3]),L=c[3].length;let at=c[0];for(const p of parts){const d=(c[1]-c[0])*p.length/L;if(t<at+d||p===parts.at(-1))return p.trim();at+=d}}
function buttons(){const b=$('play');b.innerHTML=done?ICON.again:on?ICON.pause:ICON.play;b.setAttribute('aria-label',done?'Play again':on?'Pause':'Play')}
function track(p){[...$('track').children].forEach((b,k)=>b.querySelector('b').style.width=(k<i?100:k===i?p*100:0)+'%')}

/* ---- running a part ---- */
const cur=()=>steps[i];
const ytDo=f=>{try{return f()}catch(e){}};
function nextClip(from){for(let k=from;k<steps.length;k++)if(steps[k].clip)return steps[k]}
function go(n,at){
 i=n;asked=stuck=0;say('');
 if(i>=steps.length)return finish();
 done=false;const s=cur();log.push([Math.round(performance.now()),s.say||s.clip]);
 if(s.clip){au.pause();inClip=true;clipAt=at??s.a;clipPanel(s);if(on)startClip()}
 else{inClip=false;pauseYT();const c=nextClip(i+1);if(c&&ready&&state!==5&&state!==-1)ytDo(()=>yt.seekTo(c.a,true));
  show(...SHOW[s.cues[0][2]]);cap.textContent=sentence(s.cues[0],0);au.src=blobs[s.say]||`voice/${s.say}.mp3`;au.currentTime=0;if(on)speak()}
 track(0);buttons();
}
function speak(){const p=au.play();p&&p.catch(e=>{if(e.name!=='AbortError'){log.push(['audio',e.name]);pause();say('Tap play to go on.')}})}
function pauseYT(){ours=performance.now();if(ready&&(state===1||state===3))ytDo(()=>yt.pauseVideo())}
function startClip(){asked=performance.now();if(!ready)return;ours=asked;const t=ytDo(()=>yt.getCurrentTime())||0;if(Math.abs(t-clipAt)>.35)ytDo(()=>yt.seekTo(clipAt,true));ytDo(()=>{yt.unMute();yt.playVideo()})}
function play(){
 if(!started){started=true;au.src='voice/hush.mp3';speak();}
 if(done||i<0){on=true;awake();return go(0)}
 on=true;awake();say('');cur().clip?startClip():speak();buttons();
}
function pause(){on=false;au.pause();if(inClip){clipAt=Math.max(cur().a,ytDo(()=>yt.getCurrentTime())||cur().a);if(clipAt>=cur().b)clipAt=cur().a}pauseYT();buttons();try{lock&&lock.release()}catch(e){}lock=null}
function finish(){i=steps.length;on=false;done=true;inClip=false;au.pause();pauseYT();
 stage.innerHTML=`<div class="sc"><h2>Your part</h2><p class="q">1. Does a human life count fully before it has ever had a mind?</p><p class="q">2. If not fully, what is enough to outweigh it?</p><button class="big" id="again">Play again</button><details><summary>Where the facts come from</summary><ul><li><a href="https://www.youtube.com/watch?v=${VIDEO}" target="_blank" rel="noopener">The full video, on Hayden Rhodea's channel</a></li><li><a href="https://law.justia.com/codes/california/code-pen/part-1/title-8/chapter-1/section-187" target="_blank" rel="noopener">California Penal Code 187</a></li><li><a href="https://www.rcog.org.uk/guidance/browse-all-guidance/other-guidelines-and-reports/fetal-awareness-updated-review-of-research-and-recommendations-for-practice/" target="_blank" rel="noopener">Royal College of Obstetricians, fetal awareness review</a></li><li><a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC10072285/" target="_blank" rel="noopener">A 2023 review that argues for earlier than 24 weeks</a></li></ul><p class="dim">An AI wrote and voiced this. The clips play from YouTube.</p></details></div>`;
 scene='';cap.textContent='';fit();$('again').onclick=play;[...$('track').querySelectorAll('b')].forEach(b=>b.style.width='100%');buttons()}
async function awake(){try{lock=await navigator.wakeLock.request('screen')}catch(e){}}

/* ---- the clock ---- */
function tick(){
 if(!steps.length||i<0||i>=steps.length)return;const s=cur();
 if(s.say){const t=au.currentTime;let c=s.cues[0];for(const x of s.cues)if(t>=x[0]-.05)c=x;show(...SHOW[c[2]]);const w=sentence(c,t);if(cap.textContent!==w)cap.textContent=w;track(Math.min(1,t/s.dur));if(state===1&&performance.now()-ours>600)pauseYT();return}
 if(!on)return;
 const t=ytDo(()=>yt.getCurrentTime())||0,inside=t>=s.a-1.5&&t<s.b+3;
 if(state===1&&inside){stuck=0;if(!msg.hidden)say('');clipAt=t;const p=Math.max(0,Math.min(1,(t-s.a)/(s.b-s.a)));const b=stage.querySelector('.cp i');if(b)b.style.width=p*100+'%';track(p);if(t>=s.b-.06){pauseYT();go(i+1)}return}
 if(state===1&&!inside&&performance.now()-asked>1500&&t>0){asked=performance.now();ytDo(()=>yt.seekTo(clipAt,true));return}
 const w=performance.now()-asked;
 if(w>5000&&!stuck){stuck=1;say(ready?'The clip has not started. Tap the video once and it carries on from there.':'Still loading YouTube.','<button id="skip">Skip this clip</button>');$('skip').onclick=()=>go(i+1)}
}
setInterval(tick,60);
au.addEventListener('ended',()=>{if(on&&cur()&&cur().say&&!/hush/.test(au.src))go(i+1)});
au.addEventListener('error',()=>{if(on&&cur()&&cur().say)say('The voice did not load. Check your connection.','<button id="skip">Try again</button>'),$('skip').onclick=()=>go(i)});

/* ---- YouTube ---- */
self.onYouTubeIframeAPIReady=()=>{const c=nextClip(0);yt=self.__player=new YT.Player('yt',{width:'100%',height:'100%',videoId:VIDEO,playerVars:{playsinline:1,rel:0,start:Math.floor(c.a),cc_load_policy:1,origin:location.origin},events:{
 onReady(){ready=true;ytDo(()=>yt.setVolume(100));$('go')&&($('go').disabled=false,$('go').textContent='Start');if(on&&inClip)startClip()},
 onStateChange(e){state=e.data;log.push([Math.round(performance.now()),'yt',state]);
  if(state===2&&on&&inClip&&performance.now()-ours>900){pause()}                       // paused with YouTube's own button
  if(state===1&&!on&&inClip&&started&&performance.now()-ours>900){on=true;say('');buttons()}   // and played again
  if(state===0&&on&&inClip)go(i+1)},
 onError(e){log.push(['yterr',e.data]);const s=cur()&&cur().clip?cur():c;say('YouTube would not play the clip here (code '+e.data+').',`<a href="https://youtu.be/${VIDEO}?t=${Math.floor(s.a)}" target="_blank" rel="noopener">Open it on YouTube at ${mmss(s.a)}</a><button id="skip">Go on without the clips</button>`);stuck=1;$('skip').onclick=()=>{say('');if(i>=0)go(i+1);else{on=true;play()}}}}})};

/* ---- start ---- */
$('play').onclick=()=>on?pause():play();
$('next').onclick=()=>{if(i>=0&&i<steps.length)go(i+1);else if(i<0)play()};
$('back').onclick=()=>{if(i<0)return;if(done){on=true;return go(steps.length-1)}const s=cur(),t=s.say?au.currentTime:clipAt-s.a;go(t>2.5||i===0?i:i-1)};
addEventListener('keydown',e=>{if(e.target.closest('button,a,summary')&&e.key!=='ArrowRight'&&e.key!=='ArrowLeft')return;if(e.key===' '){e.preventDefault();$('play').click()}if(e.key==='ArrowRight')$('next').click();if(e.key==='ArrowLeft')$('back').click()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&on&&inClip)pause();if(!document.hidden&&on&&!lock)awake()});
fetch('steps.json').then(r=>r.json()).then(s=>{steps=s;const total=s.reduce((a,x)=>a+(x.dur||x.b-x.a),0);
 $('track').innerHTML=s.map((x,k)=>`<button class="${x.clip?'c':''}" style="flex-grow:${Math.max(4,x.dur||x.b-x.a).toFixed(1)}" aria-label="Part ${k+1}${x.clip?', real clip':''}"><i><b></b></i></button>`).join('');
 [...$('track').children].forEach((b,k)=>b.onclick=()=>{if(!started){started=true;au.src='voice/hush.mp3';speak()}on=true;awake();go(k)});
 stage.innerHTML=`<div class="sc"><h1>What are they really fighting about?</h1><p>The Hayden and Parker debate in ${Math.round(total/60)} minutes, with the real clips. It plays by itself.</p><button class="big" id="go">Start</button></div>`;
 $('go').onclick=play;
 const t=document.createElement('script');t.src='https://www.youtube.com/iframe_api';t.onerror=()=>{say('YouTube did not load. The clips will be skipped.')};document.head.append(t);
 for(const x of s)if(x.say)fetch(`voice/${x.say}.mp3`).then(r=>r.ok?r.blob():Promise.reject()).then(b=>blobs[x.say]=URL.createObjectURL(b)).catch(()=>{});
});
buttons();
}

// Turns what was said into short cues. No AI service and no key: it spots
// questions and names with patterns, then looks them up in Wikipedia and
// Wikidata. Only the looked-up words leave the phone, never the sound.
const WIKI='https://en.wikipedia.org/w/api.php?format=json&formatversion=2&origin=*&action=query&redirects=1&generator=search&prop=extracts%7Cdescription%7Cpageprops&exintro=1&explaintext=1&exlimit=max&ppprop=wikibase_item%7Cdisambiguation';
const DATA='https://www.wikidata.org/w/api.php?format=json&formatversion=2&origin=*&action=wbgetentities&languages=en%7Cmul&props=claims%7Clabels&ids=';
const E='([^?.!]+)';
// [pattern, Wikidata property list, word added to the search]
const FACTS=[
 [`who(?:'s| is| was)?(?: it that)? (?:directed|the director of) ${E}`,['P57'],'film'],
 [`who(?:'s| is| was)? (?:wrote|the author of) ${E}`,['P50','P58','P86'],''],
 [`who(?:'s| is| was)? (?:founded|started|created|the founder of|invented) ${E}`,['P112','P170','P61','P178'],''],
 [`who(?:'s| is| was)? (?:sings|sang|recorded) ${E}`,['P175'],'song'],
 [`who(?:'s| is)(?: the)?(?: current)? (?:ceo|head) of ${E}`,['P169'],'company'],
 [`who(?:'s| is)(?: the)?(?: current)? (?:president|king|queen|emperor) of ${E}`,['P35','P6'],''],
 [`who(?:'s| is)(?: the)?(?: current)? (?:prime minister|chancellor|premier|governor|mayor) of ${E}`,['P6'],''],
 [`who(?:'s| is)(?: the)?(?: current)? (president)`,['P35'],'',"United States"],
 [`what(?:'s| is)(?: the)? capital(?: city)? of ${E}`,['P36'],''],
 [`what(?:'s| is)(?: the)? currency (?:of|in) ${E}`,['P38'],''],
 [`(?:what(?:'s| is)(?: the)? population of|how many people(?: live| are)? in) ${E}`,['P1082'],''],
 [`how (?:tall|high) (?:is|was|are) ${E}`,['P2048','P2044'],''],
 [`how long (?:is|was) ${E}`,['P2047','P2043'],''],
 [`how old (?:is|was) ${E}`,['P569','P571'],'','',1],
 [`when was ${E} born`,['P569'],''],
 [`when did ${E} die`,['P570'],''],
 [`when did ${E} (?:come out|release|air)`,['P577','P580'],''],
 [`when was ${E} (?:released|published)`,['P577'],''],
 [`when was ${E} (?:founded|built|created|started|invented)`,['P571','P575'],''],
 [`where (?:is|was) ${E} from`,['P19','P495'],''],
].map(([p,...r])=>[new RegExp('\\b'+p,'i'),...r]);
const ABOUT=/\b(?:who|what)(?:'s| is| are| was| were| the heck is)(?: an?| the)? ([^?.!]+)/i;
const SMALL=new Set("i you he she it we they me him her them us this that these those there here what who when where why how up down going happening new wrong right next left good bad best worst time name point plan deal problem matter thing things stuff yours mine your my his their our its one your name for so like today tonight tomorrow about with wrong".split(' '));
const TAIL=/[\s,]*(?:right now|these days|again|anyway|though|by the way|nowadays|currently|exactly|now|do you know|you know|like|actually|today|then)$/i;
const LEAD=/^(?:the (?:movie|film|show|book|song|band|game|company)|this|that|a|an|the)\s+/i;
const STOPNAMES=/^(?:Mr|Mrs|Ms|Dr|God|Jesus|Monday|Tuesday|Wednesday|Thursday|Friday|Saturday|Sunday|January|February|March|April|May|June|July|August|September|October|November|December|Christmas|New Year|Good (?:Morning|Night|Evening)|Merry|Happy|Thank|OK|Okay|Yeah|Yes|No|Oh|I|Mom|Dad)\b/;

const tidy=x=>{x=x.trim().replace(/[’]/g,"'").replace(/[,;:]+$/,'');for(let y;(y=x.replace(TAIL,''))!==x&&y;)x=y;return x.trim()};
export const sentences=t=>(t.replace(/[’]/g,"'").match(/[^.?!]+[.?!]*/g)||[]).map(s=>s.trim()).filter(Boolean);

const asked=(s,i)=>{const t=s.slice(i).replace(/[.?!]*$/,'?');return t[0].toUpperCase()+t.slice(1)};

// Returns what to look up: {kind:'fact'|'about'|'name', x, props, hint, ask}
export function spot(text){
 const out=[];
 for(const s of sentences(text)){
  let hit=null;
  for(const[re,props,hint,fixed,age]of FACTS){
   const m=s.match(re);if(!m)continue;
   const x=fixed||tidy(m[1]).replace(LEAD,'');
   if(!x||x.split(' ').length>8||SMALL.has(x.toLowerCase())||/^(you|he|she|it|they|we|i|your|my|his|her|their)\b/i.test(x))break;
   hit={kind:'fact',x,props,hint,age:!!age,ask:asked(s,m.index)};break;
  }
  if(!hit){
   const m=s.match(ABOUT),x=m&&tidy(m[1]);
   if(x&&x.split(' ').length<=5&&!SMALL.has(x.split(' ')[0].toLowerCase())&&!/\b(you|your|we|he|she|they|i|my|it|that|this|going|gonna|doing)\b/i.test(x))hit={kind:'about',x:x.replace(LEAD,''),ask:asked(s,m.index)};
  }
  if(hit){out.push(hit);continue}
  // Names in passing: two or more capitalized words, or one after "movie", "band" and so on.
  const names=[...s.matchAll(/\b[A-Z][a-zA-Z'-]+(?:(?: of| the| de| van| von)? [A-Z][a-zA-Z'-]+)+/g)].map(m=>m.index===0?m[0].replace(/^(?:And|But|So|The|Did|Have|Is|Was|Do|Does|When|What|Who|Where|Why|How|Then|Hey|Well|Like|If|My|Our|Your|Yeah|Oh)\s+/,''):m[0]);
  const one=s.match(/\b(movie|film|show|series|book|band|singer|game|company|city|country|called)(?: called)? ([A-Z][a-zA-Z'-]+(?: [A-Z][a-zA-Z'-]+)*)/);
  const say=one&&one[2],sort=one&&{movie:'film',show:'series',called:''}[one[1]]||one&&one[1]!=='called'&&one[1]||'';
  if(say)names.unshift(say);
  for(const n of new Set(names))if(!STOPNAMES.test(n)&&n.length>3&&(n.includes(' ')||n===say)&&!out.some(o=>o.x===n)&&!names.some(o=>o!==n&&o.includes(n)))out.push({kind:'name',x:n,sort:n===say?sort:''});
 }
 return out;
}

const get=async(f,u)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),7000);try{const r=await f(u,{signal:c.signal});if(!r.ok)throw Error(r.status);return await r.json()}finally{clearTimeout(t)}};
const short=(t,n=130)=>{t=String(t||'').replace(/\s*\([^()]*\)/g,'').replace(/\s+/g,' ').trim();if(t.length<=n)return t;const c=t.slice(0,n);return c.slice(0,c.lastIndexOf(' ')).replace(/[,;:]$/,'')+'…'};
const pages=async(f,q,n)=>((await get(f,WIKI+`&gsrlimit=${n}&exsentences=2&gsrsearch=`+encodeURIComponent(q))).query?.pages||[]).filter(p=>!(p.pageprops&&'disambiguation'in p.pageprops)).sort((a,b)=>a.index-b.index);

const year=t=>{const m=/^([+-])0*(\d+)-(\d\d)-(\d\d)/.exec(t.time);if(!m)return'';const y=(+m[2])+(m[1]==='-'?' BC':'');if(t.precision<11)return y;return new Date(Date.UTC(2000,m[3]-1,+m[4])).toLocaleDateString('en-US',{month:'long',day:'numeric',timeZone:'UTC'})+', '+y};
const age=(t,end)=>{const m=/^\+0*(\d+)-(\d\d)-(\d\d)/.exec(t.time);if(!m)return'';const e=end||new Date();let a=e.getUTCFullYear()-m[1];if(t.precision>=11&&(e.getUTCMonth()+1<+m[2]||e.getUTCMonth()+1===+m[2]&&e.getUTCDate()<+m[3]))a--;return a};
const UNIT={Q11573:1,Q174728:.01,Q828224:1000,Q3710:.3048,Q218593:.0254,Q253276:1609.344};
const big=n=>n>=1e9?(n/1e9).toFixed(2).replace(/\.?0+$/,'')+' billion':n>=1e6?(n/1e6).toFixed(1).replace(/\.0$/,'')+' million':Math.round(n).toLocaleString('en-US');
function amount(p,v){
 const n=+v.amount,u=String(v.unit).split('/').pop();
 if(p==='P1082')return big(n)+' people';
 if(p==='P2047'){const min=u==='Q7727'?n:u==='Q11574'?n/60:u==='Q25235'?n*60:0;return min?(min>=60?Math.floor(min/60)+' h ':'')+Math.round(min%60)+' min':''}
 const m=n*(UNIT[u]||0);if(!m)return'';
 const ft=m/.3048;if(p==='P2043'&&m>3000)return big(m/1609.344)+' miles';
 if(ft<12){const i=Math.round(ft*12);return Math.floor(i/12)+' ft '+i%12+' in'}
 return Math.round(ft).toLocaleString('en-US')+' ft';
}
const live=c=>{let a=(c||[]).filter(x=>x.rank!=='deprecated'&&x.mainsnak?.datavalue);const top=a.filter(x=>x.rank==='preferred');if(top.length)a=top;const now=a.filter(x=>!x.qualifiers?.P582);return now.length?now:a};

// Looks one thing up. Returns {k, q, a, d} or null.
export async function answer(it,f=fetch){
 if(it.kind==='fact'){
  const ps=await pages(f,(it.x+' '+it.hint).trim(),6),ids=ps.map(p=>p.pageprops?.wikibase_item).filter(Boolean);
  if(ids.length){
   const ents=(await get(f,DATA+ids.join('%7C'))).entities||{};
   for(const p of ps){
    const e=ents[p.pageprops?.wikibase_item];if(!e?.claims)continue;
    const prop=it.props.find(q=>live(e.claims[q]).length);if(!prop)continue;
    const cl=live(e.claims[prop]),v=cl.map(c=>c.mainsnak.datavalue);let a='';
    if(v[0].type==='wikibase-entityid'){
     const w=[...new Set((prop==='P35'||prop==='P6'||prop==='P169'?v.slice(-1):v.slice(0,3)).map(x=>x.value.id))];
     const l=(await get(f,DATA.replace('claims%7C','')+w.join('%7C'))).entities||{};
     a=w.map(i=>(l[i]?.labels?.en||l[i]?.labels?.mul)?.value).filter(Boolean).join(', ');
    }else if(v[0].type==='time'){
     const died=live(e.claims.P570)[0]?.mainsnak.datavalue.value;
     a=it.age?(died&&prop==='P569'?`Died ${year(died)}, at ${age(v[0].value,new Date(died.time.slice(1).replace(/-00/g,'-01')))}`:`${age(v[0].value)}${prop==='P569'?' years old':' years'}`):year(v[0].value);
    }else if(v[0].type==='quantity')a=amount(prop,(prop==='P1082'?v[v.length-1]:v[0]).value);
    if(a)return{k:'answer',q:it.ask,a:short(a,80),d:short(p.title+(p.description?', '+p.description:''),70)};
   }
  }
 }
 const found=(await pages(f,(it.x+' '+(it.sort||'')).trim(),4)),fits=p=>!it.sort||(p.title+' '+(p.description||'')).toLowerCase().includes(it.sort);
 const p=[...found.filter(fits),...found.filter(p=>!fits(p))].find(p=>{ // the title has to be about the words that were said
  const t=p.title.toLowerCase(),w=it.x.toLowerCase().replace(/'s\b/g,'').split(/\s+/).filter(x=>x.length>2);
  return w.length&&(it.kind==='name'?w.every(x=>t.includes(x)):w.some(x=>t.includes(x)));
 });
 if(!p||!p.extract)return null;
 return{k:it.kind==='name'?'name':'answer',q:it.kind==='name'?'':it.ask,a:p.title.replace(/\s*\([^()]*\)$/,''),d:short(p.description&&p.description.length>24?p.description:p.extract)};
}

// Takes each piece of speech, and calls show() with one cue at a time.
export function engine(show,f=(...a)=>fetch(...a),now=()=>Date.now()){
 let tail='',tailAt=0,busy=false,lastName=-1e9;const line=[],done=new Map();
 async function run(){
  if(busy)return;busy=true;
  while(line.length){
   const i=Math.max(0,line.findIndex(x=>x.kind!=='name')),it=line.splice(i,1)[0];
   if(it.kind==='name'&&now()-lastName<9000)continue;
   try{const c=await answer(it,f);if(c){if(it.kind==='name')lastName=now();show(c)}}catch(e){done.delete(it.key);show({k:'fail'})}
  }
  busy=false;
 }
 return{hear(text){
   const joined=tail&&now()-tailAt<6000?tail+' '+text:text;
   const s=sentences(joined),end=s[s.length-1]||'';tail=/[.?!]$/.test(end)?'':end.slice(-160);tailAt=now();
   for(const it of spot(joined)){it.key=(it.kind==='name'?'':(it.props||'about')+':')+it.x.toLowerCase();if(now()-(done.get(it.key)??-1e9)<120000)continue;done.set(it.key,now());line.push(it);if(line.length>4)line.shift()}
   return run();
  },clear(){tail='';line.length=0;done.clear()}};
}

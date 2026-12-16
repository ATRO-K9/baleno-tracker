import { unpack, deal, verdict, worthIn, costOf3Years, firstOffer, readBudget, pick, moneyBuys, daysOnSale, leaseShare, leaseLimit, leaseOf, readMonthly, filterCars, whyNone, rank } from './advice.js';
import { seatsOf } from './seats.js';
const $=id=>document.getElementById(id), DAY=864e5;
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const rs=n=>n?'Rs '+Math.round(n).toLocaleString('en'):'No price';
const date=t=>new Date(t).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'Asia/Colombo'});
const time=t=>new Date(t).toLocaleString('en-GB',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit',timeZone:'Asia/Colombo'});
const ago=t=>{const m=Math.max(0,Math.round((Date.now()-new Date(t))/6e4)),f=(n,w)=>`${n} ${w}${n===1?'':'s'} ago`;return m<1?'just now':m<60?f(m,'minute'):m<1440?f(Math.floor(m/60),'hour'):f(Math.floor(m/1440),'day')};
const avg=a=>a.reduce((x,y)=>x+y,0)/a.length;
const about=(n,step=1e4)=>n?rs(Math.round(n/step)*step):n===0?'Rs 0':'No price';
const getJson=async f=>{const r=await fetch('data/'+f+'?t='+Date.now());if(!r.ok)throw new Error(r.status);return r.json()};
const num=n=>n.toLocaleString('en'), kms=n=>n==null?'km not given':num(n)+' km', pct=x=>(x*100).toFixed(1).replace('.0','')+'%';
const store=(k,d)=>{try{return JSON.parse(localStorage[k])??d}catch{return d}}, keep=(k,v)=>localStorage[k]=JSON.stringify(v);
let models=[],info=new Map(),cars=[],byId=new Map(),meta,data,tab='sale',shown=60,rows=25,keepRows=20,stamp='';
// A model's photos, shop names and price history are in its own file, loaded when needed.
const files=new Map();
const modelFile=m=>{const k=m.key+m.t;if(!files.has(k)){const p=getJson('m/'+m.key+'.json');p.catch(()=>files.delete(k));files.set(k,p)}return files.get(k)};
const photo=(c,alt)=>c?.photo?`<img loading="lazy" alt="${esc(alt)}" src="https://i.ikman-st.com/${encodeURIComponent(c.slug)}/${encodeURIComponent(c.photo)}/620/466/fitted.jpg">`:'<div class="noimg"></div>';
const adUrl=c=>'https://ikman.lk/en/ad/'+encodeURIComponent(c.slug);
const carUrl=(key,id)=>`#${esc(key)}/${esc(id)}`;

// ---- My trackers and Compare
let mine=store('mine',['suzuki-baleno']);if(!Array.isArray(mine))mine=['suzuki-baleno'];
let cmp=store('cmp',[]);if(!Array.isArray(cmp))cmp=[];
const follows=k=>mine.includes(k), comparing=id=>cmp.some(c=>c.id===id);
function toggle(k){mine=follows(k)?mine.filter(x=>x!==k):[...mine,k];keep('mine',mine)}
function toggleCmp(key,id){
  if(!comparing(id)&&cmp.length===3){$('tray').firstChild.textContent='You can compare 3 cars. Remove one first.';return}
  cmp=comparing(id)?cmp.filter(c=>c.id!==id):[...cmp,{key,id}];keep('cmp',cmp);tray();
  document.querySelectorAll('[data-cmp]').forEach(b=>{const on=comparing(b.dataset.id);b.textContent=on?'Added':'Compare';b.className=on?'on':''});
}
const cmpBtn=(key,id)=>`<button data-cmp="${esc(key)}" data-id="${esc(id)}" class="${comparing(id)?'on':''}">${comparing(id)?'Added':'Compare'}</button>`;
function tray(){$('tray').hidden=!cmp.length||location.hash==='#compare';$('tray').innerHTML=`<span role="status">${cmp.length} of 3 cars chosen</span><a class="btn" href="#compare">${cmp.length>1?'Compare now':'Open'}</a>`}

// ---- Advice in words
const keepWord=l=>l==null?['Resale not clear','mid']:l<=.035?['Keeps its value very well','']:l<=.06?['Keeps its value well','']:l<=.09?['Average resale','mid']:['Loses value fast','low'];
const keepTag=l=>{const [w,c]=keepWord(l);return `<span class="keep ${c}">${w}</span>`};
function priceTag(f){
  const v=f&&verdict(f);
  return {below:'<span class="tag">Good price</span>',fair:'<span class="tag new">Fair price</span>',above:'<span class="tag up">Above fair price</span>',suspicious:'<span class="tag up">Very low, find out why</span>'}[v]||'';
}
function verdictLine(f){
  const v=f&&verdict(f),d=f?.fair&&rs(Math.abs(f.fair-f.price));
  return {below:`Good price. ${d} below similar cars.`,fair:'Fair price. Close to similar cars.',above:`${d} above similar cars.`,suspicious:`${d} below similar cars. Find out why before you go.`}[v]||'';
}
function meter(c){
  const x=Math.max(2,Math.min(98,50+(c.price/c.fair-1)/.4*100));
  return `<div class="meter"><div>Fair price about <strong>${rs(c.fair)}</strong></div><div class="track" role="img" aria-label="Asking price is ${Math.round(Math.abs(deal(c))*100)}% ${deal(c)>=0?'below':'above'} the fair price"><i></i><b style="left:${x}%"></b></div><div class="ends"><span>Cheap</span><span>Fair</span><span>Expensive</span></div></div>`;
}
function reasons(c){
  const out=[],days=daysOnSale(c);
  out.push([deal(c)>=.05?rs(c.fair-c.price)+' below fair price':'Close to the fair price']);
  if(c.loss!=null)out.push([keepWord(c.loss)[0],c.loss>.09]);
  if(c.kmTypical&&c.km<c.kmTypical*.8)out.push(['Lower km than usual']);
  if(c.dropped)out.push([`Seller dropped ${rs(c.dropped)}`]);
  if(c.kmTypical&&c.km>c.kmTypical*1.25)out.push(['Higher km than usual',1]);
  if(want.seats&&c.seats)out.push(want.seats===7&&c.seats.min<7?['Some have 5 seats, so check',1]:[want.seats===5?`${c.seats.text} seats, good width for 5`:`Usually ${c.seats.text} seats`]);
  if(days>=45)out.push([`On sale for ${days} days, ask why`,1]);
  if(leasing()&&today-c.year>10)out.push(['Over 10 years old. Some lenders say no',1]);
  if(leasing()&&newUsed(c))out.push(['Ask when it was first registered',1]);
  return `<ul class="why">${out.map(([t,q])=>`<li class="${q?'ask-why':''}">${t}</li>`).join('')}</ul>`;
}

// ---- Home
const SHAPES={'':'M4 20h5m12 0h22m12 0h5v-6l-9-3-9-7H22l-9 7-9 3v6','Hatchback':'M5 20h4m12 0h22m12 0h3v-7l-5-9H27l-11 8-11 3v5','Saloon':'M3 20h6m12 0h22m12 0h6v-6l-11-2-9-7H25l-9 7-13 2v6','SUV / 4x4':'M4 20h5m12 0h22m12 0h5V11l-4-8H22l-7 8-11 2v7','MPV':'M4 20h5m12 0h22m12 0h5V5l-3-3H20l-9 10-7 2v6','Station wagon':'M3 20h6m12 0h22m12 0h6V9l-4-5H25l-9 7-13 2v7'};
const shape=b=>`<svg viewBox="0 0 64 28" aria-hidden="true"><path d="${SHAPES[b]}"/><circle cx="15" cy="21" r="5"/><circle cx="49" cy="21" r="5"/></svg>`;
const want={mode:'cash',budget:75e5,body:'',km:0,town:'',condition:'',seats:0,brand:'',model:'',...store('want',{})};
want.lease={down:3e6,monthly:1e5,years:5,rate:15,...want.lease};
// A nearly new used car may be registered for under a year, and then only 40% can be leased.
const newUsed=c=>c.condition==='Used'&&c.year>=today-2;
const leasing=()=>want.mode==='lease', today=new Date().getFullYear();
const perMonth=c=>leasing()?`<p class="permonth">About ${about(leaseOf(c,want.lease).month,100)} a month for ${want.lease.years} years</p>`:'';
function reach(){
  const l=want.lease,used=leaseLimit(l,.6),other=leaseLimit(l,.4);
  $('reach').innerHTML=l.down&&l.monthly?`<p>You can look at used cars up to</p><strong>${about(used.price)}</strong><p>Reconditioned and brand new cars: up to ${about(other.price)}.</p><p class="soft">${used.by==='down'?'Your down payment sets this limit. By Central Bank rules, a lease covers up to 60% of a used car and 40% of an unregistered one.':'Your monthly amount sets this limit. A longer lease or a bigger down payment lets you go higher.'}</p>`:'<p>Type your down payment and what you can pay each month.</p>';
}
let pickTurn=0,allRows=24,matches=[];
const pickCard=c=>{const url=carUrl(c.key,c.id);return `<article class="car"><a class="pic" href="${url}" tabindex="-1"><span data-photo="${esc(c.id)}"><span class="noimg"></span></span>${priceTag(c)}</a><div class="body"><a class="name" href="${url}">${esc(c.title)}</a><div class="price">${rs(c.price)}</div>${perMonth(c)}<p class="soft">${kms(c.km)}, ${esc(c.town)}${c.condition&&c.condition!=='Used'?', '+esc(c.condition.toLowerCase()):''}</p>${c.fair?reasons(c):''}<div class="acts"><a class="btn" href="${url}">See this car</a>${cmpBtn(c.key,c.id)}</div></div></article>`};
// Photos are in each model's own file, so the cards show first and the photos follow.
function addPhotos(box,list){
  for(const c of list)modelFile(info.get(c.key)).then(d=>{const x=d.cars.find(x=>x.id===c.id),el=box.querySelector(`[data-photo="${CSS.escape(c.id)}"]`);if(x&&el)el.outerHTML=photo(x,c.title)}).catch(()=>{});
}
const LABEL={seats:()=>`${want.seats} people`,body:()=>want.body,km:()=>`up to ${num(want.km)} km`,town:()=>want.town,condition:()=>want.condition};
function tellNone(f){
  const {cheapest:c,relax}=whyNone(cars,f),what=want.model?info.get(want.model).name:want.brand||'car',acts=[];
  let msg='';
  if(c){
    if(leasing()){
      const o=leaseOf(c,want.lease);
      msg=`The cheapest one that fits your other choices is ${rs(c.price)}. To lease it you need about ${about(Math.max(o.minDown,want.lease.down))} down and ${about(leaseOf(c,{...want.lease,down:Math.max(o.minDown,want.lease.down)}).month,100)} a month for ${want.lease.years} years.`;
    }else{msg=`The cheapest one that fits your other choices is ${rs(c.price)}. That is ${rs(c.price-want.budget)} more than your budget.`;acts.push(`<button data-fix="budget" data-v="${c.price}">Use ${rs(c.price)}</button>`)}
    acts.unshift(`<a class="btn primary" href="${carUrl(c.key,c.id)}">See that car</a>`);
  }else if(want.model&&want.seats){const s=seatsOf(want.model,today);msg=s?`This model usually has ${s.text} seats.`:'We do not know how many seats this model has.'}
  for(const r of relax.slice(0,3))acts.push(`<button data-fix="${r.what}">Without "${esc(LABEL[r.what]())}" (${num(r.n)} car${r.n>1?'s':''})</button>`);
  if(!msg)msg=relax.length?'One of your choices is stopping it. Try without it:':'Your choices together are too narrow. Try removing a few.';
  if(!c&&!relax.length)acts.push('<button data-fix="all">Clear my choices</button>');
  $('tell').innerHTML=`<h2>No ${esc(what)} fits what you want right now</h2><p>${msg}</p><div class="acts">${acts.join('')}</div>`;
}
function drawAll(){
  const by={best:null,cheap:(a,b)=>a.price-b.price,new:(a,b)=>b.posted.localeCompare(a.posted),km:(a,b)=>(a.km??1e15)-(b.km??1e15)}[$('allsort').value];
  const list=(by?[...matches].sort(by):matches).slice(0,allRows);
  $('all').innerHTML=list.map(pickCard).join('');addPhotos($('all'),list);
  $('moreall').hidden=matches.length<=allRows;
}
function advise(){
  if(want.model&&!info.has(want.model))want.model='';
  keep('want',want);
  $('lakhs').textContent=want.budget?`${num(Math.round(want.budget/1e4)/10)} lakhs`:'';
  $('quick').innerHTML=[30,50,75,100,150,250].map(l=>`<button data-l="${l}" aria-pressed="${want.budget===l*1e5}">${l} lakhs</button>`).join('');
  const bodies=['Hatchback','Saloon','SUV / 4x4','MPV','Station wagon'].filter(b=>cars.some(c=>c.body===b));
  $('bodies').innerHTML=[['','Any'],...bodies.map(b=>[b,b])].map(([v,l])=>`<button data-body="${esc(v)}" aria-pressed="${v===want.body}">${shape(v)}${esc(l)}</button>`).join('');
  $('seats').innerHTML=[[0,'Any'],[4,'4 people'],[5,'5 people, comfortable'],[7,'7 people']].map(([v,l])=>`<button data-seats="${v}" aria-pressed="${v===want.seats}">${l}</button>`).join('');
  fill('fbrand','Any brand',[...new Set(models.filter(m=>m.n).map(m=>m.brand))].sort().map(x=>[x,x]));$('fbrand').value=want.brand;
  fill('fmodel',want.brand?'Any model':'Choose a brand first',models.filter(m=>m.brand===want.brand&&m.n).sort((a,b)=>b.n-a.n).map(m=>[m.key,`${m.model} (${m.n})`]));$('fmodel').value=want.model;$('fmodel').disabled=!want.brand;
  for(const b of $('mode').children)b.setAttribute('aria-pressed',b.dataset.mode===want.mode);
  $('cashbox').hidden=leasing();$('leasebox').hidden=!leasing();if(leasing())reach();
  const ready=leasing()?want.lease.down&&want.lease.monthly:want.budget;
  let f={...want,lease:leasing()?want.lease:null},found=ready?filterCars(cars,f):[],other=false;
  $('tell').hidden=!ready||!!found.length;
  if(ready&&!found.length){
    tellNone(f);
    if(want.brand){f={...f,brand:'',model:''};found=filterCars(cars,f);other=true}
  }
  const best=pick(found,f),ids=new Set(best.map(c=>c.id));
  $('pickbox').hidden=!best.length;$('pickhead').textContent=other?'Other cars that fit you':best.length===1?'Our pick for you':`Our ${best.length} best picks for you`;
  $('picks').innerHTML=best.map(pickCard).join('');addPhotos($('picks'),best);
  matches=rank(found.filter(c=>!ids.has(c.id)));allRows=24;
  $('allbox').hidden=!matches.length;$('allhead').textContent=best.length?`${num(matches.length)} more car${matches.length>1?'s':''} that fit${matches.length>1?'':'s'}`:`${num(matches.length)} car${matches.length>1?'s':''} that fit${matches.length>1?'':'s'}`;
  drawAll();
  const buys=ready?moneyBuys(found,f).slice(0,8):[];
  $('buys').innerHTML=buys.length?`<table><tr><th>Car</th><th>Usual year</th><th class="wide">Usual km</th><th>Resale</th><th class="wide">For sale</th></tr>${buys.map(b=>`<tr><td><a href="#${esc(b.key)}">${esc(b.name)}</a></td><td>${b.year||'-'}</td><td class="wide">${b.km==null?'-':num(Math.round(b.km/1e3)*1e3)}</td><td>${keepTag(b.loss)}</td><td class="wide">${b.n}</td></tr>`).join('')}</table>`:'<p class="empty">Not many cars near this price. Try another amount or fewer choices.</p>';
}
function keeps(){
  const all=[...info.values()].filter(m=>m.loss!=null&&m.n>=20).sort((a,b)=>a.loss-b.loss);
  $('keeps').innerHTML=`<table><tr><th>Car</th><th class="wide">Resale</th><th>Loses a year</th><th class="wide">Average price</th><th>Rs 10M after 3 years</th></tr>${all.slice(0,keepRows).map(m=>`<tr><td><a href="#${esc(m.key)}">${esc(m.name)}</a></td><td class="wide">${keepTag(m.loss)}</td><td>${pct(m.loss)}</td><td class="wide">${about(m.avg)}</td><td>${(10*(1-m.loss)**3).toFixed(1)}M</td></tr>`).join('')}</table>`;
  $('morekeeps').hidden=all.length<=keepRows;
}
function home(){
  const my=mine.map(k=>info.get(k)).filter(Boolean);
  $('mine').innerHTML=my.length?my.map(m=>`<a class="follow" href="#${esc(m.key)}"><b>${esc(m.name)}</b><div class="price">${about(m.avg)}</div><div class="soft">average of ${m.n} for sale</div><div class="soft">Cheapest ${rs(m.min)}</div>${m.drops?`<span class="tag">${m.drops} price drop${m.drops>1?'s':''} this week</span>`:''}</a>`).join(''):'<p class="empty">Nothing here yet. Open <a href="#all-cars">All cars</a> and press Follow on a car you like.</p>';
  const q=$('q').value.trim().toLowerCase(),b=$('brand').value;
  const hit=models.filter(m=>(!b||m.brand===b)&&m.name.toLowerCase().includes(q)).sort((x,y)=>y.n-x.n);
  $('models').innerHTML=hit.length?`<table><tr><th>Car</th><th>For sale</th><th>Average</th><th class="wide">Cheapest</th><th class="wide">Resale</th><th></th></tr>${hit.slice(0,rows).map(m=>`<tr><td><a href="#${esc(m.key)}">${esc(m.name)}</a></td><td>${m.n}</td><td>${m.avg?about(m.avg):'-'}</td><td class="wide">${m.min?rs(m.min):'-'}</td><td class="wide">${keepTag(m.loss)}</td><td><button data-follow="${esc(m.key)}" class="${follows(m.key)?'on':''}" aria-label="${follows(m.key)?'Stop following':'Follow'} ${esc(m.name)}">${follows(m.key)?'Following':'Follow'}</button></td></tr>`).join('')}</table>`:'<p class="empty">No car matches that search.</p>';
  $('moremodels').hidden=hit.length<=rows;
}

// ---- One model
const now=c=>c.prices.at(-1)?.p, change=c=>c.prices.length>1?now(c)-c.prices.at(-2).p:0, total=c=>c.prices.length>1?now(c)-c.prices[0].p:0;
const live=()=>data.cars.filter(c=>!c.removed);
function tag(c){
  if(c.removed) return `<span class="tag new">Removed, last seen ${date(c.lastSeen)}</span>`;
  if(c.odd) return '<span class="tag new">Price looks wrong</span>';
  return priceTag(byId.get(c.id));
}
function history(c){
  return `<ol class="moves">${c.prices.map((q,i)=>`<li><span class="soft">${date(q.t)}</span><span>${rs(q.p)}</span><span>${i?move(q.p-c.prices[i-1].p):'First seen'}</span></li>`).reverse().join('')}</ol>`;
}
function spark(c){
  if(c.prices.length<2)return '';
  const p=c.prices,t0=+new Date(p[0].t),t1=+new Date(c.lastSeen||meta.t),ps=p.map(x=>x.p),lo=Math.min(...ps),hi=Math.max(...ps);
  const x=t=>3+(new Date(t)-t0)/((t1-t0)||1)*194,y=v=>4+(hi-v)/(hi-lo||1)*28;
  let d=`M3 ${y(p[0].p)}`;for(const q of p.slice(1))d+=`H${x(q.t)}V${y(q.p)}`;
  return `<svg class="spark" viewBox="0 0 200 36" preserveAspectRatio="none" aria-hidden="true"><path d="${d}H197" fill="none" stroke="var(--blue)" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg><p>${move(now(c)-p[0].p)} since ${date(p[0].t)}</p>`;
}
function card(c){
  const url=carUrl(meta.key,c.id);
  return `<article class="car ${c.removed?'gone':''}"><a class="pic" href="${url}" tabindex="-1">${photo(c,c.title)}${tag(c)}</a><div class="body"><a class="name" href="${url}">${esc(c.title)}</a><div class="price">${rs(now(c))}</div><p class="soft">${kms(c.km)}, ${esc(c.town)}</p>${spark(c)}<div class="acts"><a class="btn" href="${url}">See this car</a>${c.removed||c.odd?'':cmpBtn(meta.key,c.id)}</div></div></article>`;
}
const groups={sale:()=>live(),changes:()=>data.cars.filter(c=>c.prices.length>1),removed:()=>data.cars.filter(c=>c.removed)};
function list(){
  $('tabs').innerHTML=[['sale','For sale'],['changes','Price changes'],['removed','Removed']].map(([k,n])=>`<button role="tab" data-tab="${k}" aria-selected="${k===tab}">${n} (${groups[k]().length})</button>`).join('');
  const f={y:$('year').value,m:+$('max').value,k:+$('km').value,t:$('town').value};
  const cost=c=>c.odd?1e14:now(c)||1e15;
  // Suspiciously cheap cars go last when sorting by value, not first.
  const value=c=>{const x=byId.get(c.id),d=x&&deal(x);return d==null?-2:verdict(x)==='suspicious'?-1.5:d};
  const sorts={deal:(a,b)=>value(b)-value(a),cheap:(a,b)=>cost(a)-cost(b),new:(a,b)=>b.posted.localeCompare(a.posted),drop:(a,b)=>total(a)-total(b),km:(a,b)=>(a.km??1e15)-(b.km??1e15)};
  const hit=groups[tab]().filter(c=>(!f.y||c.year==f.y)&&(!f.m||now(c)<=f.m)&&(!f.k||(c.km!=null&&c.km<=f.k))&&(!f.t||c.town===f.t)).sort(sorts[$('sort').value]);
  const none=groups[tab]().length?'No cars match these filters.':tab==='sale'?'None for sale right now.':tab==='changes'?`No price changes seen since tracking started on ${date(meta.since)}.`:'No ads have been removed since tracking started.';
  $('list').innerHTML=hit.length?hit.slice(0,shown).map(card).join(''):`<p class="empty" style="grid-column:1/-1">${none}</p>`;
  $('morecars').hidden=hit.length<=shown;
}
function fill(id,first,vals){const v=$(id).value;$(id).innerHTML=`<option value="">${first}</option>`+vals.map(([a,b])=>`<option value="${esc(a)}">${esc(b)}</option>`).join('');$(id).value=v;if($(id).selectedIndex<0)$(id).value=''}
// Price line for a model or one car. pts: [{t,p,note}]. The price stays the same until
// a check finds a change, so the line moves in steps.
function lineChart(box,pts,label,dots){
  if(pts.length<2){box.innerHTML='<p class="empty">The line appears after the second check.</p>';return}
  const W=box.clientWidth,H=220,L=62,R=14,T=14,B=28,v=pts.map(p=>p.p),min=Math.min(...v),max=Math.max(...v),flat=min===max;
  const step=flat?Math.max(5e4,10**Math.floor(Math.log10(min))/10):[25e3,5e4,1e5,2e5,5e5,1e6,2e6,5e6,1e7,2e7].find(s=>(max-min+s)/s<=4)||5e7;
  // With no change yet, keep the line in the middle.
  const lo=flat?min-step:Math.floor(min/step)*step,hi=flat?max+step:Math.ceil(max/step)*step;
  const t0=+new Date(pts[0].t),t1=+new Date(pts.at(-1).t),x=t=>L+(new Date(t)-t0)/((t1-t0)||1)*(W-L-R),y=n=>T+(hi-n)/(hi-lo)*(H-T-B);
  let g='';for(let n=lo;n<=hi+1;n+=step)g+=`<line x1="${L}" x2="${W-R}" y1="${y(n)}" y2="${y(n)}" stroke="var(--line)"/><text x="0" y="${y(n)+4}">${+(n/1e6).toFixed(2)}M</text>`;
  const lab=t1-t0<2*DAY?time:date;
  let d=`M${x(pts[0].t)} ${y(pts[0].p)}`;for(const p of pts.slice(1))d+=`H${x(p.t)}V${y(p.p)}`;
  box.innerHTML=`<svg height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}, now ${rs(v.at(-1))}">${g}<text x="${L}" y="${H-4}">${lab(t0)}</text><text x="${W-R}" y="${H-4}" text-anchor="end">${lab(t1)}</text><path d="${d}" fill="none" stroke="var(--blue)" stroke-width="2.5" stroke-linejoin="round"/>${dots?pts.slice(0,-1).map(p=>`<circle r="4" cx="${x(p.t)}" cy="${y(p.p)}" fill="var(--blue)" stroke="var(--soft-bg)" stroke-width="2"/>`).join(''):''}<line class="cross" y1="${T}" y2="${H-B}" stroke="var(--soft)" visibility="hidden"/><circle class="dot" r="6" fill="var(--blue)" stroke="var(--soft-bg)" stroke-width="2" cx="${x(t1)}" cy="${y(v.at(-1))}"/></svg><div class="tip" hidden></div>`;
  const svg=box.firstChild,tip=box.lastChild,dot=svg.querySelector('.dot'),c=svg.querySelector('.cross');
  const at=p=>{dot.setAttribute('cx',x(p.t));dot.setAttribute('cy',y(p.p))};
  svg.onpointermove=e=>{const px=e.clientX-svg.getBoundingClientRect().left;const p=pts.reduce((a,b)=>Math.abs(x(b.t)-px)<Math.abs(x(a.t)-px)?b:a);at(p);c.setAttribute('x1',x(p.t));c.setAttribute('x2',x(p.t));c.setAttribute('visibility','visible');tip.hidden=false;tip.innerHTML=`<b>${rs(p.p)}</b><br>${time(p.t)}${p.note?', '+p.note:''}`;tip.style.left=Math.max(0,Math.min(x(p.t)+10,W-tip.offsetWidth))+'px'};
  svg.onpointerleave=()=>{at(pts.at(-1));c.setAttribute('visibility','hidden');tip.hidden=true};
}
function chart(){
  const rows=data.checks.filter(c=>c.avg);
  if(rows.length&&data.checks.at(-1).avg&&meta.t>rows.at(-1).t)rows.push({...rows.at(-1),t:meta.t});
  $('table').innerHTML='<table><tr><th>Check</th><th>Cars</th><th>Average</th><th>Cheapest</th></tr>'+rows.slice(-48).reverse().map(c=>`<tr><td>${time(c.t)}</td><td>${c.n}</td><td>${rs(c.avg)}</td><td>${rs(c.min)}</td></tr>`).join('')+'</table>';
  lineChart($('chart'),rows.map(c=>({t:c.t,p:c.avg,note:c.n+' cars'})),'Average asking price over time');
  const first=rows[0]?.avg,diff=first?rows.at(-1).avg-first:0;
  $('trend').innerHTML=first?`${move(diff)} since tracking started on ${date(meta.since)}`:'';
}
// "Up Rs 100,000" or "Down Rs 100,000" in words with an arrow, never by colour alone.
function move(d){return Math.abs(d)<5e3?'<b class="mv">No change</b>':d>0?`<b class="mv up">&#9650; Up ${rs(d)}</b>`:`<b class="mv down">&#9660; Down ${rs(-d)}</b>`}
function carChart(c){
  const p=c.prices;if(!p.length)return;
  const end=c.lastSeen||meta.t,pts=p.map(q=>({t:q.t,p:q.p}));if(end>pts.at(-1).t)pts.push({t:end,p:pts.at(-1).p});
  lineChart($('carchart'),pts,'Asking price over time',true);
}
function resalePanel(){
  const y=(meta.years||[]).slice(0,16),top=Math.max(...y.map(x=>x[1]));
  $('resale').hidden=!y.length;
  $('resale').innerHTML=`<summary>Prices by model year and resale</summary><p class="lead" style="margin:6px 0 14px">${meta.loss==null?'The prices by year do not show a clear pattern, so we cannot give a yearly number for this car.':`Loses about <strong>${pct(meta.loss)}</strong> a year. A car worth ${about(meta.avg)} today may sell for about ${rs(Math.round(meta.avg*(1-meta.loss)**3/1e4)*1e4)} in 3 years, if the market stays the same.`} The bars show the middle asking price for each model year.</p>${y.map(([a,p,n])=>`<div class="yr"><span>${a}</span><i style="width:${p/top*100}%"></i><span>${rs(p)} <small class="soft">${n} car${n>1?'s':''}</small></span></div>`).join('')}`;
}
function model(){
  $('stats').innerHTML=[['Cars for sale now',meta.n,'main'],['Average price',about(meta.avg)],['Cheapest',rs(meta.min)],['Loses a year',meta.loss==null?'Not clear':pct(meta.loss)],['Price drops, last 7 days',meta.drops]].map(([a,b,c])=>`<div class="${c||''}"><dt>${a}</dt><dd>${b}</dd></div>`).join('');
  const u=a=>[...new Set(a)].filter(Boolean).sort();
  fill('year','Any year',u(data.cars.map(c=>c.year)).reverse().map(y=>[y,y]));
  fill('town','Any town',u(data.cars.map(c=>c.town)).map(t=>[t,t]));
  const all=data.cars.filter(c=>!c.odd).map(now).filter(Boolean),opts=[];
  if(all.length){const lo=Math.min(...all),hi=Math.max(...all),s=[5e4,1e5,2e5,5e5,1e6,2e6,5e6,1e7,2e7,5e7].find(s=>(hi-lo)/s<=12)||1e8;for(let n=Math.ceil(lo/s)*s;n<=Math.ceil(hi/s)*s;n+=s)opts.push([n,'Up to '+rs(n)])}
  fill('max','Any price',opts);
  chart();resalePanel();list();
}

// ---- One car
function one(id){
  const c=data.cars.find(x=>x.id===id),f=byId.get(id);
  if(!c){$('one').innerHTML='<p class="empty">This car is no longer in our list.</p>';return}
  const days=daysOnSale(c),sale=!c.removed;
  const facts=[['Year',c.year||'-'],['Km',kms(c.km)+(f?.kmTypical?` (usual ${num(f.kmTypical)})`:'')],['Seats',seatsOf(meta.key,c.year)?'Usually '+seatsOf(meta.key,c.year).text:'Not known, check'],['Type',c.body],['Condition',c.condition],['Town',c.town],['Seller',c.shop],['On sale for',sale?`${days} day${days===1?'':'s'}`:'Removed']].filter(x=>x[1]);
  const ask=[];
  if(f&&verdict(f)==='suspicious')ask.push('The price is far below similar cars. Ask if it is the full price or only a down payment, and if the car had an accident.');
  if(c.condition==='Import')ask.push('This may be a pre-order. Ask if the car is in Sri Lanka now, and the final price with taxes.');
  if(c.condition==='Reconditioned')ask.push('Ask for the original auction sheet and check its number and km.');
  if(days>=45&&sale)ask.push(`It has been on sale for ${days} days. Ask why it has not sold.`);
  if(f?.kmTypical&&c.km<f.kmTypical*.6)ask.push('The km is much lower than usual. Ask for service records that prove it.');
  ask.push('Match the chassis and engine numbers with the registration book (CR).','Ask if there is a lease or loan on the car, and how many owners it had.','See the service records and check when the next big service is due.','Start the engine cold, then drive it. Listen for noise and watch for smoke.','Pay a mechanic you trust to inspect it before you pay any advance.');
  const near=f?cars.filter(x=>x.key===meta.key&&x.id!==id&&['below','fair'].includes(verdict(x))&&Math.abs(x.year-c.year)<=2).sort((a,b)=>Math.abs(a.price-f.price)-Math.abs(b.price-f.price)).slice(0,5):[];
  const y3=f?costOf3Years(f,f.loss):null;
  $('one').innerHTML=`<div class="two"><div class="shot">${photo(c,c.title)}</div><div class="buy"><div class="bigprice">${rs(now(c))}</div>${c.removed||c.odd?tag(c):`<p class="verdict">${verdictLine(f)}</p>`}${f?.fair?meter(f):'<p class="soft" style="margin:10px 0">Not enough similar cars to work out a fair price.</p>'}<dl class="facts" style="margin:18px 0">${facts.map(([a,b])=>`<dt>${a}</dt><dd>${esc(b)}</dd>`).join('')}</dl><div class="acts"><a class="btn primary" href="${adUrl(c)}" target="_blank" rel="noopener">Open on ikman</a>${sale&&!c.odd?cmpBtn(meta.key,id):''}</div></div></div>
  <div class="panel" style="margin-bottom:20px"><h2>Price history</h2><p class="lead">${c.prices.length>1?`${move(total(c))} since we first saw this car on ${date(c.prices[0].t)}`:`No price change since we first saw this car on ${date(c.prices[0]?.t||meta.since)}`}</p><div class="chart" id="carchart"></div>${c.prices.length>1?history(c):''}</div>
  ${sale&&!c.odd&&now(c)?'<div class="panel" id="lease" style="margin-bottom:20px"></div>':''}
  <div class="two"><div class="panel"><h2>If you sell it later</h2>${y3!=null?`<dl class="facts"><dt>You pay</dt><dd>${rs(f.price)}</dd>${[1,2,3].map(n=>`<dt>May sell for after ${n} year${n>1?'s':''}</dt><dd>${rs(Math.min(f.price,worthIn(f,f.loss,n)))}</dd>`).join('')}<dt>Likely loss in 3 years</dt><dd>${y3>0?rs(y3):'Very little'}</dd></dl><p class="soft" style="margin-top:12px;font-size:13px">An estimate from what older ${esc(meta.name)} cars ask today. It does not include repairs or lease interest, and the market can change.</p>`:'<p class="soft">There is no clear resale pattern for this car, so we do not want to guess.</p>'}</div>
  <div class="panel"><h2>Talking about the price</h2>${f?.fair&&sale?`<p>A first offer you can try: <strong>${rs(firstOffer(f))}</strong></p><p class="soft" style="margin-top:8px">This is 5% under the ${f.price<f.fair?'asking':'fair'} price, a simple starting point. Lower it if the inspection finds problems.</p>`:'<p class="soft">We need a fair price before we can suggest an offer.</p>'}</div></div>
  <div class="panel" style="margin-bottom:32px"><h2 style="margin-bottom:16px">Before you buy</h2><ul class="checks">${ask.map(t=>`<li><label><input type="checkbox">${t}</label></li>`).join('')}</ul></div>
  ${near.length?`<div class="blockhead" style="margin-top:56px"><h2>Similar cars at a good or fair price</h2></div><div class="models"><table><tr><th>Car</th><th class="wide">Km</th><th>Price</th><th class="wide">Fair price</th><th></th></tr>${near.map(x=>`<tr><td><a href="${carUrl(x.key,x.id)}">${esc(x.title)}</a></td><td class="wide">${kms(x.km)}</td><td>${rs(x.price)}</td><td class="wide">${rs(x.fair)}</td><td>${cmpBtn(x.key,x.id)}</td></tr>`).join('')}</table></div>`:''}`;
}

// Lease sums for one car. Works for any car, also when the visitor chose to pay in full.
function leaseBox(c,price){
  const x={price,condition:c.condition},l={...want.lease,down:Math.min(price,Math.ceil(Math.max(want.lease.down,price*(1-leaseShare(x)))/1e4)*1e4)};
  $('lease').innerHTML=`<h2>Lease this car</h2><div class="leasegrid"><div class="fields"><div><label for="cdown">Down payment (Rs)</label><input id="cdown" inputmode="numeric" autocomplete="off" value="${num(l.down)}"></div><div><label for="cyears">Lease time</label><select id="cyears">${[1,2,3,4,5,6,7].map(y=>`<option value="${y}" ${y===l.years?'selected':''}>${y} year${y>1?'s':''}</option>`).join('')}</select></div><div><label for="crate">Interest, % a year</label><input id="crate" inputmode="decimal" autocomplete="off" value="${l.rate}"></div></div><div id="leaseout" aria-live="polite"></div></div><p class="soft" style="margin-top:16px;font-size:14px">In December 2026 we saw bank rates of about 13.5% to 16%, and up to 20% at a finance company. Ask for your own rate. Insurance, fees and valuation are extra.</p>`;
  const show=()=>{
    const o=leaseOf(x,l);
    $('leaseout').innerHTML=`<p class="soft">Each month</p><div class="bigmonth">${about(o.month,100)}</div><dl class="facts"><dt>Lease amount</dt><dd>${rs(o.loan)||'Rs 0'}</dd><dt>Total interest</dt><dd>${about(o.interest,1e3)}</dd><dt>You pay in total</dt><dd>${about(price+o.interest,1e3)}</dd></dl>${o.allowed?'':`<p class="notice">The down payment is too low. By Central Bank rules you need about ${about(o.minDown)} or more for this car.</p>`}${newUsed(c)?`<p class="notice">Ask when this car was first registered. If it is less than a year ago, only 40% can be leased, so you need about ${about(price*.6)} down.</p>`:''}${today-c.year>10?'<p class="notice">This car is over 10 years old. Some lenders do not lease cars this old, so ask first.</p>':''}`;
  };
  $('cdown').oninput=()=>{l.down=readBudget($('cdown').value)||0;show()};$('cdown').onchange=()=>{$('cdown').value=num(l.down)};
  $('cyears').onchange=()=>{l.years=+$('cyears').value;show()};
  $('crate').oninput=()=>{l.rate=readRate($('crate').value);show()};
  show();
}
const readRate=t=>Math.min(60,Math.max(0,parseFloat(t)||0));

// ---- Compare
async function compare(){
  const got=(await Promise.all(cmp.map(async({key,id})=>{const m=info.get(key);if(!m)return null;const c=(await modelFile(m)).cars.find(x=>x.id===id);return c&&{c,f:byId.get(id)||{price:now(c),year:c.year},m,id}}))).filter(Boolean);
  if(!got.length)return '<p class="empty">No cars chosen yet. Press Compare on two or three cars you like.</p>';
  const row=(name,val,show,best)=>{const v=got.map(val),ok=v.filter(x=>x!=null),b=best&&ok.length>1&&new Set(ok).size>1?best(...ok):null;return `<tr><th scope="row">${name}</th>${v.map(x=>`<td><span class="${x!=null&&x===b?'best':''}">${x==null?'Not known':show(x)}</span></td>`).join('')}</tr>`},lo=Math.min,hi=Math.max;
  return `<div class="cmpwrap"><table class="cmp"><tr><td></td>${got.map(({c,m,id})=>`<td>${photo(c,c.title)}<p style="margin:8px 0"><a class="name" href="${carUrl(m.key,id)}">${esc(c.title)}</a></p><button data-remove="${esc(id)}">Remove</button></td>`).join('')}</tr>
  ${row('Asking price',g=>g.f.price,rs,lo)}${leasing()?row(`Lease a month, ${want.lease.years} years`,g=>{const o=leaseOf({...g.f,condition:g.c.condition},want.lease);return o.allowed?Math.round(o.month/100)*100:null},rs,lo).replaceAll('Not known','Down payment too low'):''}${row('Fair price',g=>g.f.fair||null,rs)}${row('Against fair price',g=>g.f.fair?Math.round(deal(g.f)*100):null,d=>d===0?'Same':`${Math.abs(d)}% ${d>0?'below':'above'}${d>15?' (find out why)':''}`)}${row('Model loses a year',g=>g.f.loss??null,pct,lo)}${row('May sell for in 3 years',g=>g.f.loss==null||!g.f.fair?null:Math.min(g.f.price,worthIn(g.f,g.f.loss,3)),rs)}${row('Likely loss in 3 years',g=>costOf3Years(g.f,g.f.loss),x=>x>0?rs(x):'Very little',lo)}${row('Year',g=>g.c.year,String,hi)}${row('Km',g=>g.c.km,kms,lo)}${row('On sale for',g=>g.c.removed?null:daysOnSale(g.c),d=>d+' days')}${row('Usual seats',g=>seatsOf(g.m.key,g.c.year)?.text||null,String)}${row('Type',g=>g.c.body||null,esc)}${row('Condition',g=>g.c.condition||null,esc)}${row('Town',g=>g.c.town||null,esc)}</table></div>`;
}

// ---- Pages
const PAGES=['home','keepview','mineview','carsview','car','one','compare'];
const VIEWS={'resale-value':['keepview','Cars that keep their value','Buy one of these and you lose less when you sell. Worked out from what older years ask today.'],'my-cars':['mineview','My cars','The cars you follow, with the latest prices.'],'all-cars':['carsview','All cars','Choose a car to see every one for sale, and its prices.']};
function head(page,title,sub){
  const t=meta?meta.t:stamp,every=meta?meta.every:1,count=num(models.reduce((a,m)=>a+m.n,0));
  $('title').textContent=title;document.title=page==='home'?'Car Price Tracker':title+' | Car Price Tracker';
  $('last').textContent=sub||(page==='car'?`${num(meta.n)} for sale, average ${about(meta.avg)}. Checked ${ago(t)}.`:page==='one'?`Checked ${ago(t)}.`:'');
  $('homelast').textContent=`We compared ${count} cars on ikman.lk, ${ago(t)}.`;
  $('late').hidden=Date.now()-new Date(t)<every*3*36e5;
  $('late').textContent=`The check is late. These prices are from ${time(t)}.`;
  for(const p of PAGES)$(p).hidden=p!==page;
  $('pagehead').hidden=page==='home';
  $('back').hidden=!['car','one','compare'].includes(page);$('back').href=page==='one'?'#'+meta.key:page==='car'?'#all-cars':'#';$('back').textContent=page==='one'?'All '+meta.name+' cars':page==='car'?'All cars':'Find a car';
  for(const a of $('nav').children)a.dataset.nav===page?a.setAttribute('aria-current','page'):a.removeAttribute('aria-current');
  $('followbtn').hidden=page!=='car';
  if(meta){const f=follows(meta.key);$('followbtn').textContent=f?'Following':'Follow';$('followbtn').className=f?'on':'primary'}
  tray();
}
async function refresh(){
  const ix=(await getJson('index.json')).models,s=ix.reduce((a,m)=>m.t>a?m.t:a,'');
  if(s===stamp)return false;
  const d=await getJson('finder.json'),extra=new Map(d.models.map(m=>[m.key,m]));
  models=ix.map(m=>({...m,loss:null,years:[],...extra.get(m.key),name:m.brand+' '+m.model}));
  info=new Map(models.map(m=>[m.key,m]));cars=unpack(d);byId=new Map(cars.map(c=>[c.id,c]));stamp=s;return true;
}
let turn=0;
async function load(move){
  const my=++turn;
  try{
    const fresh=stamp&&move?false:await refresh();
    if(my!==turn||(!fresh&&!move))return;
    const [key,id]=decodeURIComponent(location.hash.slice(1)).split('/'),m=info.get(key);
    if(key==='compare'){const html=await compare();if(my!==turn)return;meta=data=null;$('compare').innerHTML=html;head('compare','Compare cars')}
    else if(m){
      const d=await modelFile(m);if(my!==turn)return;
      const other=meta?.key!==m.key;meta=m;data=d;
      if(other){tab='sale';shown=60;for(const i of['year','max','km','town'])$(i).value=''}
      if(id){const c=d.cars.find(x=>x.id===id);one(id);head('one',c?.title||m.name);if(c)carChart(c);if($('lease'))leaseBox(c,now(c))}else{head('car',m.name);model()}
    }else{
      const v=VIEWS[key]||['home',''];meta=data=null;head(...v);
      fill('brand','All brands',[...new Set(models.map(m=>m.brand))].sort().map(x=>[x,x]));
      fill('ftown','Any town',[...new Set(cars.map(c=>c.town))].filter(Boolean).sort().map(x=>[x,x]));
      if(document.activeElement!==$('budget'))$('budget').value=want.budget?num(want.budget):'';
      $('ldown').value=want.lease.down?num(want.lease.down):'';$('lmonth').value=want.lease.monthly?num(want.lease.monthly):'';$('lyears').value=want.lease.years;$('lrate').value=want.lease.rate;$('fkm').value=want.km||'';$('ftown').value=want.town;$('fcond').value=want.condition;if(want.km||want.town||want.condition)$('filters').open=true;
      if(v[0]==='home')advise();keeps();home();
    }
    if(move)scrollTo(0,0);
  }catch(e){console.error(e);if(my===turn){$('late').hidden=false;$('late').textContent='Could not load the prices. Please refresh the page.';if(!stamp)$('last').textContent=''}}
}

// ---- Buttons
let typing;
$('budget').oninput=()=>{want.budget=readBudget($('budget').value);clearTimeout(typing);typing=setTimeout(advise,250)};
$('budget').onchange=()=>{if(want.budget)$('budget').value=num(want.budget)};
const soon=()=>{clearTimeout(typing);typing=setTimeout(advise,250)};
$('seats').onclick=e=>{const b=e.target.closest('[data-seats]');if(b){want.seats=+b.dataset.seats;advise();$('seats').querySelector(`[data-seats="${want.seats}"]`).focus()}};
$('fbrand').onchange=()=>{want.brand=$('fbrand').value;want.model='';advise()};$('fmodel').onchange=()=>{want.model=$('fmodel').value;advise()};
$('allsort').onchange=()=>{allRows=24;drawAll()};$('moreall').onclick=()=>{allRows+=24;drawAll()};
$('tell').onclick=e=>{const b=e.target.closest('[data-fix]');if(!b)return;const k=b.dataset.fix,clear={seats:0,body:'',km:0,town:'',condition:''};
  if(k==='budget'){want.budget=+b.dataset.v;$('budget').value=num(want.budget)}else if(k==='all')Object.assign(want,clear);else want[k]=clear[k];
  $('fkm').value=want.km||'';$('ftown').value=want.town;$('fcond').value=want.condition;advise()};
$('mode').onclick=e=>{const b=e.target.closest('[data-mode]');if(b){want.mode=b.dataset.mode;advise()}};
$('ldown').oninput=()=>{want.lease.down=readBudget($('ldown').value);soon()};$('ldown').onchange=()=>{if(want.lease.down)$('ldown').value=num(want.lease.down)};
$('lmonth').oninput=()=>{want.lease.monthly=readMonthly($('lmonth').value);soon()};$('lmonth').onchange=()=>{if(want.lease.monthly)$('lmonth').value=num(want.lease.monthly)};
$('lyears').onchange=()=>{want.lease.years=+$('lyears').value;advise()};$('lrate').oninput=()=>{want.lease.rate=readRate($('lrate').value);soon()};
$('quick').onclick=e=>{const b=e.target.closest('[data-l]');if(b){want.budget=b.dataset.l*1e5;$('budget').value=num(want.budget);advise();$('quick').querySelector(`[data-l="${b.dataset.l}"]`).focus()}};
$('bodies').onclick=e=>{const b=e.target.closest('[data-body]');if(b){want.body=b.dataset.body;advise();[...$('bodies').children].find(x=>x.dataset.body===want.body)?.focus()}};
$('fkm').onchange=()=>{want.km=+$('fkm').value;advise()};$('ftown').onchange=()=>{want.town=$('ftown').value;advise()};$('fcond').onchange=()=>{want.condition=$('fcond').value;advise()};
$('morekeeps').onclick=()=>{keepRows+=20;keeps()};
document.addEventListener('click',e=>{const b=e.target.closest('[data-cmp]');if(b)toggleCmp(b.dataset.cmp,b.dataset.id);const r=e.target.closest('[data-remove]');if(r){cmp=cmp.filter(c=>c.id!==r.dataset.remove);keep('cmp',cmp);load(true)}});
$('tabs').onclick=e=>{const b=e.target.closest('[data-tab]');if(b){tab=b.dataset.tab;shown=60;list();$('tabs').querySelector(`[data-tab=${tab}]`).focus()}};
for(const id of['year','max','km','town','sort'])$(id).onchange=()=>{shown=60;list()};
$('morecars').onclick=()=>{shown+=60;list()};
$('moremodels').onclick=()=>{rows+=50;home()};
$('q').oninput=$('brand').onchange=()=>{rows=25;home()};
$('models').onclick=e=>{const b=e.target.closest('[data-follow]');if(b){const k=b.dataset.follow;toggle(k);home();$('models').querySelector(`[data-follow="${k}"]`)?.focus()}};
$('followbtn').onclick=()=>{toggle(meta.key);head('car',meta.name)};
const label=()=>$('theme').textContent=document.documentElement.dataset.theme==='dark'?'Use light colours':'Use dark colours';
$('theme').onclick=()=>{const r=document.documentElement;localStorage.look=r.dataset.theme=r.dataset.theme==='dark'?'light':'dark';label()};label();
let w=innerWidth;addEventListener('resize',()=>{if(!data||innerWidth===w)return;w=innerWidth;if(!$('car').hidden)chart();else if(!$('one').hidden){const c=data.cars.find(x=>x.id===decodeURIComponent(location.hash).split('/')[1]);if(c)carChart(c)}});
addEventListener('hashchange',()=>load(true));
load();setInterval(()=>load(),3e5);

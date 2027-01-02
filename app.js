/* Friday doubles page. engine.js decides courts and ratings, store.js keeps the data, art.js and people.js draw the people,
   and this file is the screens. Each screen is a title, one thing in the middle and, if there is something to do, one gold button. */
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),E=FD,ls=STORE.ls;
const WEB=/github\.io$/.test(location.hostname)||location.hostname==="localhost",LINK=WEB?location.origin+location.pathname:"https://claude.ai/artifact/NSBRL4hte2TZxa13XZCGcm";
const PIN="4444",TABS=["play","courts","ranks","officer","screen"];   // the PIN keeps people out of the officer screen by accident. It isn't real security.
let D={players:{},nights:{},events:{}},me=ls.get("fd-me"),tab="play",rank="rating",picking=null,view=null,store=null,ready=false,S=null,N=null,SE=null,draft=null,busy=false,late=null,allLog=false,typed="",unlocked=false,board=null,sec=null,quiet="",hold=null,called=null,alive=false,again=false,joined=0,added=null;
let seen=[];try{seen=JSON.parse(ls.get("fd-seen"))||[]}catch{}
const saw=id=>{seen=[id,...seen.filter(x=>x!==id)].slice(0,12);ls.set("fd-seen",JSON.stringify(seen))};

/* ---- small helpers ---- */
const openNight=()=>STORE.open(D.nights),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function act(f,msg){try{await f();if(msg)toast(msg);return true}catch(e){toast(e&&(e.code==="invalid_argument"||/permission/i.test(e.message||""))?store.kind==="firebase"?"Another phone already did that.":"This phone can watch but not change anything.":"That didn't save. Check your signal and try again.");return false}}
const ev=o=>store.put("nights/"+N.id+"/events/"+rid(),{...o,t:store.stamp?store.stamp():Math.max(store.now(),(S?S.lastT:0)+1)});
let tt;function toast(m){const t=$("toast");t.textContent=m;t.hidden=true;t.offsetWidth;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)}
function note(m,q){if(q){quiet=m;return}$("net").hidden=!m;$("net").textContent=m||"";if(tab==="screen")draw()}
function ask(h,m,yes,f,no,g){$("ah").textContent=h;$("am").textContent=m;$("ayes").textContent=yes;$("ano").textContent=no||"Cancel";$("ayes").onclick=()=>{$("ask").close();f()};$("ano").onclick=()=>{$("ask").close();g&&g()};$("ask").showModal()}
const nm=p=>D.players[p]?D.players[p].name:"Someone",look=p=>{const x=D.players[p]||{};return x.look||(x.sample&&p!=="s01"?p:ART.BLANK)},   // no look yet: plain gray. The pretend club comes dressed
  sgn=x=>(Math.round(x)>0?"+":Math.round(x)<0?"\u2212":"")+Math.abs(Math.round(x));
const cur=s=>s.games.findIndex(g=>g.sa==null),nice=d=>{const[y,m,x]=d.split("-").map(Number);return new Date(y,m-1,x).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})};
const today=()=>{const x=new Date();return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const by=(a,b)=>nm(a)<nm(b)?-1:1,here=()=>S?Object.keys(S.here):[],playing=()=>S?Object.values(S.courts).filter(Boolean):[],left=s=>s.games.filter(g=>g.sa==null).length;
const first=p=>nm(p).split(" ")[0],and=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" and "+l[l.length-1],pair=t=>and(t.map(p=>esc(first(p))));
const setOf=p=>p&&playing().find(s=>s.players.includes(p)),told=(p,st=S)=>{for(const c in st.next)if(st.next[c].includes(p))return+c;return 0},restOf=p=>{const s=p&&S&&told(p)&&S.sets[S.lastSet[p]];return s&&s.done&&s.players.includes(p)?s:null};   // told: the court someone has been sent to but isn't playing on yet
const nth=n=>n+(["th","st","nd","rd"][n%10<4&&(n%100<11||n%100>13)?n%10:0]),html=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};
const face=p=>`<img src="${ART.face(look(p))}" alt="">`,who=(p,m)=>`<canvas class="pp" data-c="${look(p)}" data-m="${m||"idle"}"></canvas>`,you=p=>p===me?"You":esc(nm(p)),rOf=p=>S?S.r[p]:SE.base[p].r,nOf=p=>S?S.n[p]:SE.base[p].g,upOf=p=>E.improved(SE.hist[p],rOf(p),!!S);
const ARW={up:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M4 0h2v1h1v1h1v1h1v1h1v2H7v4H3V6H0V4h1V3h1V2h1V1h1z"/></svg>',down:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M4 10h2V9h1V8h1V7h1V6h1V4H7V0H3v4H0v2h1v1h1v1h1v1h1z"/></svg>',stay:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M1 2h8v2H1zM1 6h8v2H1z"/></svg>',line:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M2 1h2v8H2zM6 1h2v8H6z"/></svg>'};

/* ---- drawing the screens ---- */
// the bar at the top: a big line, a small line, and at most one button on the right
function title(a,b,c){html($("t1"),a);html($("t2"),b||"");const k=$("corner");k.hidden=!c;if(!c)return;k.className=c==="me"?"side pic":"side";html(k,c==="me"?`<img src="${ART.face(look(me))}" alt="">`:c);c==="me"?k.setAttribute("aria-label",nm(me)+", your options"):k.removeAttribute("aria-label");k.dataset.act=c==="me"?"me":c==="Officers"?"officer":"back"}
function foot(h){$("foot").hidden=!h;html($("foot"),h||"")}
const main=h=>html($("view"),h),solo=p=>`<div class="solo">${who(p)}</div>`;
function draw(){
  const old=S;SE=E.season(D.players,D.nights);N=openNight();
  S=N?E.replay(N,SE.base,Object.entries(D.events[N.id]||{}).map(([id,e])=>({id,...e}))):null;
  late=null;if(N&&store&&store.now()-N.t>432e5){late={N,S};N=S=null}      // nobody ended the last night. It's over anyway, and it gets saved when the next one opens
  if(ready&&me&&!D.players[me]&&Object.keys(D.players).length&&Date.now()-joined>2e4)me=null;   // a name added a moment ago may still be on its way
  if(!ready)return;
  $("screen").hidden=tab!=="screen";if(tab==="screen"){vScreen();return}
  if(old&&S&&S.last&&!old.last&&old.started&&setOf(me))toast("Last round. Finish the games on this court.");
  const any=Object.keys(D.players).length,pick=tab==="play"&&any&&(!me||picking),add=tab==="officer"&&unlocked&&sec==="add",sign=tab==="officer"&&unlocked&&sec==="sign";
  document.querySelectorAll("nav [data-tab]").forEach(b=>b.dataset.tab===tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  $("pick").hidden=!pick;$("s-add").hidden=!add;$("s-sign").hidden=!sign;$("view").hidden=pick||add||sign;
  // the wait is over. Movers get the directions put back up, and people who stayed get a buzz, so nobody has to watch for it
  const hand=old&&S&&me&&S.moved.length>old.moved.length&&S.moved[S.moved.length-1].who.includes(me);      // an officer just moved me
  if(hand){const c=setOf(me),n=told(me);board=called=null;if(tab!=="officer")toast(`An officer moved you. ${c&&!c.filler?`You're on court ${c.court} now.`:n?`You're on court ${n} next.`:"You're in line."}`);navigator.vibrate&&navigator.vibrate([120,80,120])}
  const sent=!hand&&old&&S&&me&&told(me,old),spot=sent&&setOf(me),now=spot&&!spot.filler&&spot,last=now&&old.sets[old.lastSet[me]],was=last&&last.players.includes(me)?last:null;
  if(spot&&spot.filler&&!old.sets[spot.id]&&!board)toast("One more game here while you wait.");
  if(now&&!was&&!board){toast(`Time to play. You're on court ${now.court}.`);navigator.vibrate&&navigator.vibrate([120,80,120])}
  if(was&&!board&&!now.players.every(p=>was.players.includes(p))){
    if(now.court===was.court)toast("New players are here. Go ahead and start.");
    else if(tab==="play")board=called=was.id;else toast(`Time to move. You're on court ${now.court}.`);
    navigator.vibrate&&navigator.vibrate([120,80,120])}
  // a court that just finished puts its directions up for everyone who was on it
  if(S&&me&&tab==="play"&&!board){const s=restOf(me)||(setOf(me)&&cur(setOf(me))===0?S.sets[prevOf(me)]:null)||(S.queue.includes(me)&&!setOf(me)?S.sets[S.lastSet[me]]:null);if(s&&s.done&&s.players.includes(me)&&!seen.includes(s.id)&&store.now()-s.t<6e5)board=s.id}
  if(tab==="courts"&&view&&!(S&&S.courts[view]))view=null;
  const s=tab==="courts"?view&&S.courts[view]:tab==="play"&&!pick&&S?setOf(me):null;
  const nn=!!(s&&draft&&draft.win&&draft.s===s.id);document.querySelector("nav").hidden=nn;$("foot").classList.toggle("last",nn);
  if(pick)vPick();else if(tab==="ranks")vRanks();else if(tab==="officer")vOfficer();else if(s)vCourt(s);else if(tab==="courts")vCourts();else vWait(any);
  vBoard();PEOPLE.scan();
}
function prevOf(p){let b=null;for(const id in S.sets){const s=S.sets[id];if(s.done&&!s.filler&&s.players.includes(p)&&(!b||s.t>=S.sets[b].t))b=id}return b}
const lineUp=()=>S.queue.filter(p=>!told(p));
const courts=l=>`court${l.length>1?"s":""} ${and([...l].sort((a,b)=>a-b).map(String))}`,waits=l=>l&&l.length?`${courts(l)} finish${l.length>1?"":"es"}`:"the next court gets ready";
const goes=x=>!x?"Hang tight":x.to==="up"?`Move up to court ${x.court}`:x.to==="down"?`Move down to court ${x.court}`:x.to==="stay"?`Stay on court ${x.court}`:"You're next";

// my court, or someone else's: tap the half that won, then the other team's points
function vCourt(s){
  const i=cur(s),g=s.games[i],flip=g.a.includes(me),far=flip?"b":"a",near=flip?"a":"b",k=E.keyOf(g),back=tab==="courts"?"Back":"me";
  if(draft&&draft.win&&!draft.sent&&draft.s===s.id&&draft.g<i){const x=s.games[draft.g];toast(`Someone already entered that one, ${Math.max(x.sa,x.sb)} to ${Math.min(x.sa,x.sb)}.`)}      // my teammate was quicker
  if(draft&&draft.win&&draft.s===s.id&&draft.g===i&&draft.k!==k)toast("The teams on this court just changed.");
  if(!draft||draft.s!==s.id||draft.g!==i||draft.k!==k)draft={s:s.id,g:i,k,win:null,pts:null};const d=draft;
  if(!d.win){
    const then=s.filler&&restOf(me)&&s.players.includes(me)?E.directions(S,restOf(me)).list.find(x=>x.p===me):null;
    title(`Court ${s.court}`,`${S.last?"Last round. ":""}${g.extra?then&&then.court!==s.court?`Extra game, then ${goes(then).toLowerCase()}`:`Extra game while ${waits(s.filler?S.wait[s.court]:0)}`:`Game ${i+1} of ${s.games.filter(x=>!x.extra).length}`}${g.sit?`. ${g.sit===me?"You sit":esc(first(g.sit))+" sits"} this one`:""}`,back);
    const half=t=>`<button class="half" data-half="${t}" aria-label="${g[t].map(nm).join(" and ")} won">${g[t].map(p=>`<span class="one">${who(p)}<b class="${p===me?"you":""}" style="font-weight:400">${you(p)}</b></span>`).join("")}</button>`;
    main(`<div class="court">${half(far)}<i class="net"></i>${half(near)}</div><p class="tip">Tap the team that won</p>`);foot("");return}
  const lose=g[d.win==="a"?"b":"a"];title(`${pair(g[d.win])} won`,"","Back");
  main(`<div class="won">${g[d.win].map(p=>who(p,"win")).join("")}</div><p class="q">How many points did ${pair(lose)} get?</p><div class="pad">${[1,2,3,4,5,6,7,8,9,10,0].map(n=>`<button id="p${n}" data-pts="${n}" aria-pressed="${d.pts===n}">${n}</button>`).join("")}</div>`);
  foot(`<button class="go" id="save" data-save ${d.pts==null?"disabled":""}>${d.pts==null?"Pick their points":`Save 11 to ${d.pts}`}</button>`);
}
const tally=()=>{const l=S?S.log.filter(g=>g.d[me]!=null):[],w=l.filter(g=>g.d[me]>0).length;return l.length?[w,l.length-w]:null};
// anything that isn't a game: checking in, waiting, resting
function vWait(any){
  if(!any&&store.kind==="firebase"){title("Nobody's here yet","");main('<p class="small">Be the first one in. Add yourself and build your player.</p>');foot('<button class="go" data-new>Add yourself</button>');return}
  if(!any){title("Nobody's here yet","");main('<p class="small">Add yourself, or try it with made-up players first.</p>');foot(busy?"":'<button class="go" data-o="sample">Try a pretend night</button><button class="txt" data-new>Add the first real player</button>');return}
  main(solo(me));
  if(!N){const l=SE.closed[SE.closed.length-1],f=l&&l.date===today()&&l.final[me],h=SE.hist[me],d=f?Math.round(f.r)-Math.round(h[h.length-2]):0;
    title(f?"That's it for tonight":"No games tonight",f?d?`Your rating went ${d>0?"up":"down"} ${Math.abs(d)}, to ${Math.round(f.r)}.`:`Your rating stayed at ${Math.round(f.r)}.`:"Your court shows up here on Friday.","me");foot(store.kind!=="firebase"&&Object.values(D.players).some(x=>x.sample)?`<button class="go" data-o="sample" ${busy?"disabled":""}>Start a pretend night</button>`:"");return}
  if(S.last&&!setOf(me)){const w=tally();title(S.here[me]?"You're done for tonight":"It's the last round",w?`You won ${w[0]} and lost ${w[1]}.`:S.here[me]?"The last games are finishing up.":"No new games tonight.","me");foot("");return}
  if(!S.here[me]){title("Ready to play?",`${here().length} here so far`,"me");foot(`<button class="go" data-in="${esc(me)}">I'm here</button>`);return}
  foot("");if(!S.started){title("You're in","Games start soon. Your court will show up here.","me");return}
  const st=restOf(me);if(st){const d=E.directions(S,st),x=d.list.find(z=>z.p===me),on=S.courts[x.court];title(goes(x),x.to==="stay"?d.wait.length?`New people come when ${waits(d.wait)}.`:"New people are on their way.":on&&!on.filler?`Wait for court ${x.court} to finish.`:"Go on over. More people are coming.","me");foot(`<button class="alt" data-board="${st.id}">See where everyone goes</button>`);return}
  const to=told(me);if(to){const c=S.courts[to],w=S.wait[to]||[];title(`You're on court ${to} next`,c&&!c.filler?`Wait for court ${to} to finish.`:w.length?`Wait for ${courts(w)} to finish.`:"Go on over. More people are coming.","me");return}
  const q=lineUp(),i=q.indexOf(me),soon=playing().sort((a,b)=>left(a)-left(b))[0];title(i===0?"You're next":`You're ${nth(i+1)} in line`,soon?`Court ${soon.court} should open first.`:`Waiting for ${Math.max(1,4-q.length)} more.`,"me");
}
function vCourts(){
  title("All courts",!N?"No games tonight":!S.started?"Games haven't started yet":S.last?"It's the last round":lineUp().length?`${lineUp().length} waiting in line`:"Tap one to open it","Officers");foot("");
  const man=q=>{const k=nm(q).length;return`<span class="p"><img src="${ART.face(look(q))}" alt=""><b${q===me?' class="you"':""}${k>10?` style="font-size:${Math.max(.66,10.2/k).toFixed(2)}em"`:""}>${esc(nm(q))}</b></span>`};
  main(`<div class="tiles">${[1,2,3,4,5,6].map(c=>{const p=S&&S.courts[c],r=!p&&S&&S.next[c],g=p&&p.games[cur(p)],t=p?[g.a,g.b]:r?[r.filter((_,i)=>i%2===0),r.filter((_,i)=>i%2)]:null,mine=t&&(p?p.players:r).includes(me)&&S.here[me];
    return`<button class="tile${mine?" mine":""}${p?"":" off"}${S&&!t&&!S.open.includes(c)?" none":""}" data-court="${c}" ${t?"":"disabled"}><h2>${c}</h2>${t?`<div><p>${p?`${g.extra?"Extra game":`Game ${cur(p)+1} of ${p.games.filter(x=>!x.extra).length}`}${g.sit?`, ${g.sit===me?"you sit":esc(first(g.sit))+" sits"}`:""}`:"Starting soon"}</p><div class="duo"><div>${t[0].map(man).join("")}</div><i></i><div>${t[1].map(man).join("")}</div></div></div>`:`<span>${S&&S.open.includes(c)?S.last?"Done":"Open":"Not in use"}</span>`}</button>`}).join("")}</div>`);
}

/* ---- the big screen: a laptop or tablet by the courts. It only shows things, so nobody has to touch it ---- */
function vScreen(){
  const qr=`<div class="qr">${$(WEB?"qr-web":"qr-claude").outerHTML.replace(/ (id|hidden)="[^"]*"/g,"")}</div>`,net=$("net").textContent,on=N&&S.started;
  const head=(a,b,c)=>`<header><h1>${a}</h1><p>${esc(net||b||"")}</p>${c?`<span>Scan to join</span>${qr}`:""}<button class="side" data-tab="courts">Close</button></header>`;
  const man=p=>{const k=nm(p).length;return`<span class="p"><img src="${ART.face(look(p))}" alt=""><b${k>9?` style="font-size:${Math.max(.6,8.9/k).toFixed(2)}em"`:""}>${esc(nm(p))}</b></span>`},list=(l,f)=>`<ol style="--l:${l.length>20?3:l.length>10?2:1}">${l.slice(0,36).map(p=>`<li><img src="${ART.face(look(p))}" alt=""><b>${esc(nm(p))}</b>${f?`<i>${f(p)}</i>`:""}</li>`).join("")}</ol>`;
  let h;
  if(on){
    const cs=[...new Set([...S.open,...playing().map(s=>s.court)])].sort((a,b)=>a-b),q=S.last?[]:lineUp();
    const card=c=>{const s=S.courts[c],nx=(S.next[c]||[]).filter(p=>!s||!s.players.includes(p)).map(p=>esc(nm(p)));
      if(!s)return`<section class="${nx.length?"":"off"}"><h2>${c}</h2><p>${nx.length?"Starting soon":S.last?"Done":"Open"}</p>${nx.length?`<div class="soon">${S.next[c].map(man).join("")}</div>`:""}</section>`;
      const i=cur(s),g=s.games[i];return`<section><h2>${c}</h2><p>${g.extra?"Extra game":`Game ${i+1} of ${s.games.filter(x=>!x.extra).length}`}${g.sit?`, ${esc(first(g.sit))} sits`:""}</p><div class="vs"><div>${g.a.map(man).join("")}</div><i></i><div>${g.b.map(man).join("")}</div></div>${nx.length?`<footer>Next: ${nx.join(", ")}</footer>`:""}</section>`};
    const n=cs.length,w=innerWidth/innerHeight,cols=w<.7?1:w<1.1?2:n>4?3:n>1?2:1,spare=n%cols&&!S.last;      // an empty spot in the grid is a good place for the code
    h=head(S.last?"Last round":"Now playing",`${here().length} here`,!spare&&!S.last&&cols>1)+`<main class="grid" style="--c:${cols};--r:${Math.ceil(n/cols)}">${cs.map(card).join("")}${spare?`<section class="join">${qr}<p>Scan to join</p></section>`:""}</main>`+(q.length?`<div class="line"><b>In line</b> ${q.slice(0,12).map(p=>esc(nm(p))).join(", ")}${q.length>12?` and ${q.length-12} more`:""}</div>`:"")}
  else if(N)h=head("Check in",`${here().length} here so far`)+`<main class="two"><div class="scan">${qr}<h2>Scan, then tap your name</h2></div>${list(here().sort(by))}</main>`;
  else{const l=SE.closed[SE.closed.length-1],now=l&&l.date===today(),g=now?climbs().g:null,top=now?Object.keys(g).filter(p=>D.players[p]&&g[p]>0).sort((a,b)=>g[b]-g[a]):Object.keys(D.players).filter(p=>nOf(p)>=E.MIN_GAMES).sort((a,b)=>rOf(b)-rOf(a));
    h=head(now?"That's it for tonight":"Friday doubles",now?"Biggest climbs":top.length?"Standings":"No games right now")+`<main class="${top.length?"two":"one"}"><div class="scan">${qr}<h2>${now?"Scan for the full standings":"Scan to add yourself"}</h2></div>${top.length?list(top.slice(0,10),p=>now?sgn(g[p]):Math.round(rOf(p))):""}</main>`}
  html($("screen"),h);
}
let lock=null;function awake(){if(tab==="screen"&&!document.hidden){if(navigator.wakeLock&&(!lock||lock.released))navigator.wakeLock.request("screen").then(l=>{lock=l},()=>{})}else if(lock&&tab!=="screen"){lock.release();lock=null}}   // don't let it go dark
document.addEventListener("visibilitychange",awake);addEventListener("resize",()=>{if(tab==="screen")draw()});

/* ---- where everyone goes next ---- */
function vBoard(){
  const b=$("board"),s=board&&S&&S.sets[board];if(!s||!s.done){if(board!==hold)board=null;b.hidden=true;return}
  const d=E.directions(S,s),G=new Map();["up","stay","down","line","done"].forEach(k=>d.list.forEach(x=>{if(x.to!==k)return;const id=k+(x.court||"");G.has(id)||G.set(id,[]);G.get(id).push(x)}));
  const groups=[...G.values()],all=groups.length===1&&groups[0][0].to==="stay",over=groups.some(g=>g[0].to==="done");
  const text=x=>x.to==="line"?"Next in line":x.to==="done"?"All done for tonight":all?`All stay on court ${x.court}`:goes(x);
  // some can walk over right away, some have to wait for the court next door
  const W=d.wait,free=groups.map(g=>g[0]).filter(x=>/up|down/.test(x.to)&&!W.includes(x.court)).map(x=>x.court),rest=d.extra?`play one more game here while ${courts(W)} finish${W.length>1?"":"es"}.`:`wait for ${courts(W)} to finish.`;
  const say=over?"That was the last round.":all?playing().length>1?"New partners. Go ahead and start.":"No other court is playing, so switch partners and keep going.":called===s.id||!W.length?"Head over now.":free.length?`Moving to ${courts(free)}? Go now. Everyone else, ${rest}`:rest[0].toUpperCase()+rest.slice(1);
  html(b,`<header class="bar"><div><h1>${called===s.id?"Time to move":`Court ${s.court} is done`}</h1><p>${say}</p></div>${s.players.includes(me)&&!called?`<button class="side" data-fix="${s.id}:${s.games.length-1}">Fix score</button>`:""}</header><main><section class="g${groups.length}">${groups.map(g=>`<div class="mv ${g[0].to}"><h2>${ARW[g[0].to]||ARW.line}${text(g[0])}</h2><div class="who n${g.length}">${g.map(x=>`<span class="one"><canvas class="pp" data-c="${look(x.p)}" data-m="still"></canvas><span class="${x.p===me?"you":""}">${you(x.p)}</span><small>${x.pts} points</small></span>`).join("")}</div></div>`).join("")}</section></main><footer><button class="go" data-ok>Got it</button>${d.again?`<button class="txt" data-solo="${s.court}">Don't wait, play again</button>`:""}</footer>`);if(b.hidden)$("toast").hidden=true;b.hidden=false;
}
function closeBoard(){saw(board);board=hold=null;if(restOf(me))life(3500);view=null;draw()}

/* ---- lists ---- */
function vPick(){
  const o=picking==="other";title(o?"Who else is here?":"Find your name","",picking?"Back":"");
  const q=$("find").value.trim().toLowerCase(),l=Object.keys(D.players).filter(p=>nm(p).toLowerCase().includes(q)).sort(by);
  html($("names"),l.map(p=>`<button class="li" data-name="${esc(p)}"><b>${esc(nm(p))}</b>${S&&S.here[p]?"<span>Here</span>":""}</button>`).join("")||'<p class="small">Nobody by that name.</p>');$("pnote").textContent=quiet;foot(`<button class="alt" data-new>${o?"Add someone new":"I'm not on the list"}</button>`);
}
function vRanks(){
  const all=Object.keys(D.players),l=all.filter(p=>nOf(p)>=E.MIN_GAMES),val=rank==="rating"?rOf:upOf;l.sort((a,b)=>val(b)-val(a));const at=me?l.indexOf(me):-1;title("Standings",at>=0?`You're ${nth(at+1)} of ${l.length}`:"");foot("");
  main(`<div class="seg" role="group" aria-label="Rank by"><button data-rank="rating" aria-pressed="${rank==="rating"}">Rating</button><button data-rank="up" aria-pressed="${rank==="up"}">Most improved</button></div><div class="list">${l.map((p,i)=>`<div class="li${p===me?" me":""}"><i>${i+1}</i>${face(p)}<b>${esc(nm(p))}</b><span class="num">${rank==="rating"?Math.round(val(p)):sgn(val(p))}</span></div>`).join("")}</div><p class="small">${rank==="rating"?"Beating a stronger team, or winning by more, moves you up faster.":`Points gained or lost over the last ${E.WINDOW} Fridays.`} You show up after ${E.MIN_GAMES} games.</p>`);
}

/* ---- officers: a short menu, one job per page ---- */
// how far everyone's rating has moved tonight, or on the last finished night
function climbs(){
  const last=SE.closed[SE.closed.length-1],g={};let when,n;
  if(N&&S.log.length){when=N.date;n=S.log.length;S.log.forEach(x=>{for(const p in x.d)g[p]=(g[p]||0)+x.d[p]})}
  else if(!N&&last){when=last.date;n=last.games;for(const p in last.final){const h=SE.hist[p];if(h)g[p]=h[h.length-1]-h[h.length-2]}}
  return{g,when,n};
}
function posts(){
  const o={};if(N&&!S.started)o.open=`Friday doubles check-in is open. ${here().length?here().length+" here already. ":""}Scan the sign at the courts or tap this:\n${LINK}`;
  const{g,when,n}=climbs();
  const ps=Object.keys(g).filter(p=>D.players[p]);if(ps.length>3){const up=ps.sort((a,b)=>g[b]-g[a]).slice(0,3),top=Object.keys(D.players).filter(p=>nOf(p)>=E.MIN_GAMES).sort((a,b)=>rOf(b)-rOf(a)).slice(0,3);
    o.recap=`${nice(when)}: ${ps.length} players, ${n} games.\n\nBiggest climbs\n${up.map(p=>`${nm(p)} ${sgn(g[p])}`).join("\n")}\n\nTop of the standings\n${top.map((p,i)=>`${i+1}. ${nm(p)} ${Math.round(rOf(p))}`).join("\n")}\n\nFull list: ${LINK}`}
  return o;
}
/* ---- an officer moving people by hand. Nothing changes for anyone until it's saved ---- */
let ops=[],held=null;                                    // the moves so far, and whoever was tapped
function vMove(){
  if(DRAG.busy())return;
  let L=E.arrange(S,ops);if(ops.length&&!L.who.length)ops=[];                  // everyone's back where they started
  const bad=Object.keys(L.bad)[0],need=bad&&4-L.bad[bad]-(L.on[bad]?0:(S.wait[bad]||[]).length);
  title("Move people",held?`Tap who ${esc(first(held))} swaps with`:"Hold and drag to swap people","Back");
  const chip=(p,x)=>p?`<button class="man${p===held?" held":""}${L.who.includes(p)?" new":""}" data-man="${esc(p)}" aria-pressed="${p===held}"><img src="${ART.face(look(p))}" alt=""><b${nm(p).length>(x?8:11)?` style="font-size:${Math.max(.68,(x?8.4:11.4)/nm(p).length).toFixed(2)}em"`:""}>${esc(nm(p))}</b>${x?`<small>${x}</small>`:""}</button>`:'<span class="man none">Open spot</span>';
  const block=(k,name,label,body,play)=>`<section class="mc${play?" play":""}" data-spot="${k}"><h2>${name}</h2><div><p>${label}</p>${body}</div></section>`,men=l=>l&&l.length?`<div class="men">${l.map(p=>chip(p)).join("")}</div>`:"";
  const cs=[...new Set([...S.open,...Object.keys(L.on).map(Number)])].sort((a,b)=>a-b).filter(c=>L.on[c]||!S.last);
  main(`<div class="mcs">${cs.map(c=>{const o=L.on[c],nx=L.next[c];
    if(!o){const w=S.wait[c]||[];return block("#"+c,c,nx&&nx.length?w.length?`Next up. Waiting for ${courts(w)}`:"Starting soon":"Open. Needs four people",men(nx))}
    const s=S.courts[c],g=s.games[cur(s)];
    return block("#"+c,c,g.extra?"Extra game":`Game ${cur(s)+1} of ${s.games.filter(x=>!x.extra).length}`,`<div class="men">${[0,2,1,3].map(i=>chip(o[i])).join("")}${o[4]?chip(o[4],L.was[c].length>4?"sits":"fifth"):""}</div>${nx&&nx.length?`<p class="nx">Next on this court</p>${men(nx)}`:""}`,true)}).join("")}${block("#line","","In line",men(L.line)||'<p class="dim">Nobody</p>')}</div>`);
  foot(ops.length?`<button class="go" data-mvsave ${L.ok&&!busy?"":"disabled"}>${bad?`Court ${bad} needs ${need} more`:"Save"}</button><button class="txt" data-mvundo>Undo</button>`:"");
}
function moveTo(a,b){                                     // b is a person, a court like #3, or #line
  held=null;if(a&&b&&a!==b&&S){const at=x=>JSON.stringify([x.on,x.next,x.line]),op=a+":"+b;
    if(at(E.arrange(S,[...ops,op]))!==at(E.arrange(S,ops)))ops.push(op);else if(/^#\d/.test(b))toast(`Court ${b.slice(1)} is full. Drop them on someone to swap.`)}
  draw();
}
async function saveMoves(){
  const mv=ops,n=S.moved.length;busy=true;draw();const ok=await act(()=>ev({ty:"go",mv}));busy=false;
  if(ok){ops=[];held=null;toast(S&&S.moved.length>n?"Saved. Their phones show it now.":"The courts changed while you were moving people. Take another look.")}draw();
}
const SEC={courts:"Courts",move:"Move people",extra:"Extra players",scores:"Scores",here:"Who's here",add:"Add members",posts:"GroupMe posts",sign:"Court sign",test:"Testing"};
function vOfficer(){
  const dis=busy?"disabled":"";
  if(!unlocked){title("Officers","Enter the PIN","Back");main(`<div class="dots">${[0,1,2,3].map(i=>`<i class="${i<typed.length?"on":""}"></i>`).join("")}</div><div class="pad">${[1,2,3,4,5,6,7,8,9,"",0,"\u2190"].map(k=>k===""?"<span></span>":`<button data-key="${k}" ${k==="\u2190"?'aria-label="Delete"':""}>${k==="\u2190"?"Undo":k}</button>`).join("")}</div>`);foot("");return}
  if(!sec||!N&&["courts","extra","scores","here"].includes(sec)||sec==="move"&&!(S&&S.started)){sec=null;ops=[];held=null;const v={courts:N?S.open.join(" "):"",move:"",extra:N?S.uneven==="five"?"Play as a fifth":"Wait in line":"",scores:N?S.log.length:"",here:N?here().length:""};
    title(N?"Tonight":"Officers",N?S.started?"Games are on":`${here().length} checked in`:nice(today()),"Back");
    const row=k=>`<button class="li" data-sec="${k}"><b>${SEC[k]}</b><span>${v[k]??""}</span></button>`;
    main(`<div class="list">${N?Object.keys(v).filter(k=>k!=="move"||S.started).map(row).join(""):""}${N&&S.started?`<button class="li" data-o="last"><b>Last round</b><span>${S.last?"On":""}</span></button><button class="li" data-o="end"><b>End the night</b></button>`:late?`<button class="li" data-o="end"><b>End last time</b><span>${esc(nice(late.N.date).replace(/^\w+, /,""))}</span></button>`:""}${Object.keys(SEC).filter(k=>!(k in v)).map(k=>(k==="test"?'<button class="li" data-tab="screen"><b>Big screen</b></button>':"")+row(k)).join("")}</div>`);
    foot(!N?'<button class="go" data-o="open">Open check-in</button>':S.started?"":`<button class="go" data-o="start" ${here().length<4?"disabled":""}>${here().length<4?"Need at least 4 people":"Start the games"}</button>`);return}
  if(sec==="move"){vMove();return}
  title(SEC[sec],"","Back");foot("");
  if(sec==="courts")main(`<p class="small">Tap to give a court up or take it back. Games in progress finish first.</p><div class="six">${[1,2,3,4,5,6].map(k=>`<button data-ct="${k}" aria-pressed="${S.open.includes(k)}" aria-label="Court ${k}">${k}</button>`).join("")}</div>`);
  else if(sec==="extra")main(`<p class="small">Only four play at once. What should extra people do?</p><button class="op" data-u="five" aria-pressed="${S.uneven==="five"}"><b>Join a court as a fifth</b><span class="dim">They play five games and take turns sitting.</span></button><button class="op" data-u="wait" aria-pressed="${S.uneven==="wait"}"><b>Wait in line</b><span class="dim">They get the next open court.</span></button>`);
  else if(sec==="scores"){const l=[...S.log].reverse();main(`<p class="small">${l.length?"Tap a score to fix it.":"No scores yet."}</p><div>${l.map(scoreRow).join("")}</div>`)}
  else if(sec==="here"){main(`<p class="small">Tap someone who left. The next person in line takes their spot.</p><div class="list">${here().sort(by).map(p=>`<button class="li" data-out="${esc(p)}"><b>${esc(nm(p))}</b></button>`).join("")}</div>`);foot('<button class="alt" data-pick="other">Check someone in</button>')}
  else if(sec==="add"){const l=parseNames();$("addn").textContent=l.length?l.slice(0,5).map(x=>x.name).join(", ")+(l.length>5?` and ${l.length-5} more`:""):"";foot(`<button class="go" data-addall ${!l.length||busy?"disabled":""}>${l.length?`Add ${l.length} ${l.length>1?"people":"person"}`:"Paste some names"}</button>`)}
  else if(sec==="posts"){const o=posts(),m=(k,t)=>o[k]?`<div class="msg">${esc(o[k])}</div><button class="alt" data-copy="${k}">Copy ${t}</button>`:"";main((m("open","check-in post")+m("recap","recap")||'<p class="small">The recap shows up once games have been played.</p>'))}
  else if(sec==="test")main(`<p class="small">${store.kind==="local"?"This phone has its own practice copy. Nothing you do here shows on other phones.":"Changes show on every phone that has this open."}</p><div class="gap">${N&&S.started?`<button class="alt" data-o="auto" ${dis}>Score every court</button>`:""}${N&&!S.started?`<button class="alt" data-o="fillin" ${dis}>Check in 20 people</button>`:""}<button class="alt" data-o="sample" ${dis}>Load the pretend club</button><button class="alt" data-o="wipe" ${dis}>${store.kind==="firebase"?"Clear the pretend club":"Clear everything"}</button></div>`);
}
const scoreRow=g=>{const A=g.sa>g.sb,w=A?g.a:g.b,o=A?g.b:g.a;return`<button class="sc" data-fix="${g.set}:${g.i}" aria-label="Fix this score"><span>${w.map(p=>esc(nm(p))).join("<br>")}</span><b>${Math.max(g.sa,g.sb)}\u2013${Math.min(g.sa,g.sb)}</b><span>${o.map(p=>esc(nm(p))).join("<br>")}</span></button>`};
// takes a plain list of names, or rows copied from the form's answers sheet (then the skill level comes along too)
const SKILL={beginner:"new",intermediate:"some",advanced:"lots"};
function parseNames(){
  const have=new Set(Object.values(D.players).map(p=>p.name.toLowerCase())),full=new Set,mine=new Set,out=[],cap=t=>t[0].toUpperCase()+t.slice(1),text=$("paste").value,sheet=text.includes("\t");
  text.split(/[\n;]+/).forEach(row=>{
    if(sheet&&!row.includes("\t")||/^timestamp\t/i.test(row))return;
    const lv=(row.match(/\b(beginner|intermediate|advanced)\b/i)||[""])[0].toLowerCase(),name=x=>/\p{L}/u.test(x)&&!/[\d@]/.test(x)&&!SKILL[x.trim().toLowerCase()];
    (sheet?[row.split("\t").find(name)||""]:row.split(",").filter(x=>!SKILL[x.trim().toLowerCase()])).forEach(s=>{
      const w=s.replace(/\b(jr|sr|ii|iii|iv)\b\.?\s*$/i,"").replace(/[^\p{L}\p{N}' .-]/gu," ").trim().split(/\s+/).filter(Boolean),key=w.join(" ").toLowerCase();if(!w.length||full.has(key))return;full.add(key);
      const z=w.length>1?w[w.length-1].replace(/[^\p{L}\p{N}]/gu,""):"",short=n=>(cap(w[0]).slice(0,16)+(z?" "+cap(z.slice(0,n).toLowerCase())+".":""));let n=1,nm=short(1);
      if(have.has(nm.toLowerCase()))return;while(mine.has(nm.toLowerCase())&&n<z.length)nm=short(++n);      // two people who shorten to the same thing both get in
      if(mine.has(nm.toLowerCase()))return;mine.add(nm.toLowerCase());out.push({name:nm,...(lv?{level:SKILL[lv]}:{})})})});return out;
}

/* ---- actions ---- */
async function commit(d){
  const a=d.win==="a"?11:d.pts,b=d.win==="a"?d.pts:11,set=S&&S.sets[d.s];
  if(!d.fix&&(!set||set.done||cur(set)!==d.g||E.keyOf(set.games[d.g])!==d.k)){draft=null;toast("Someone already entered that one.");draw();return false}
  if(!d.fix&&!set.filler&&d.g===set.games.length-1)hold=board=d.s;                     // the board opens as soon as the result is in
  if(!await act(()=>ev({ty:d.fix?"fix":"score",s:d.s,g:d.g,k:d.k,a,b}))){hold=board=null;return false}
  if(d.fix)toast("Fixed. Ratings are updated.");return true;
}
async function saveScore(sure){
  const d=draft,x=d&&S&&S.sets[d.s];if(!x||d.pts==null)return;
  // two people often reach for their phones at once. The second one would be scoring the next game, so check when it's far too soon
  const ago=Math.round((store.now()-x.t)/1e3);if(sure!==1&&ago<60&&!N.id.startsWith("sample")){ask("Already finished this game?",d.g?`The last score on this court was saved ${ago<5?"just now":ago+" seconds ago"}.`:"This court only just started.","Yes, save it",()=>saveScore(1),"No, go back",()=>{draft=null;redraw()});return}
  d.sent=true;$("save").disabled=true;if(!await commit(d)){d.sent=false;if($("save"))$("save").disabled=false;return}if(draft===d)draft=null;if(!S||!S.sets[d.s]){hold=null;draw();return}
  const set=S.sets[d.s],more=set.games[d.g+1],g=set.games[d.g],mine=g.d&&g.d[me];if(!set.done)hold=board=null;
  draw();life(900);if(more||set.filler)toast(more&&more.extra&&!g.extra?"The next court isn't ready to swap yet, so you get an extra game.":mine!=null?`Saved. Your rating ${mine>=0?"goes up":"drops"} ${Math.abs(Math.round(mine))}.`:"Saved.")
}
// On the pretend night the other courts keep playing by themselves, so one person can try the whole thing out.
function life(wait){
  if(!N||!N.id.startsWith("sample")||store.kind==="firebase")return;if(alive){again=true;return}alive=true;again=false;
  // every other court plays a game while we play ours, and two if it's falling behind
  const m=S&&setOf(me),ours=m?m.filler?0:left(m):0,l=playing().filter(s=>!s.players.includes(me)&&s.court!==view).flatMap(s=>m&&!s.filler&&left(s)>ours+1?[s.id,s.id]:[s.id]),soonest=q=>q.sort((a,b)=>left(a)-left(b))[0];
  setTimeout(function next(){
    let s=null;const rest=S&&!setOf(me)&&!board&&S.here[me]&&S.started;
    if(rest){const on=c=>S.courts[c],old=restOf(me),real=playing().filter(s=>!s.filler);s=soonest((old&&S.wait[old.court]||[]).map(on).filter(Boolean))||on(told(me))||soonest(real)||soonest(playing())}        // I'm waiting, so finish the courts I'm waiting on
    while(S&&!s&&l.length){const x=S.sets[l.shift()];if(x&&!x.done)s=x}
    if(!s){alive=false;if(again)life(300);return}
    const g=cur(s),[a,b]=E.guess(S.r,s.games[g],Math.random);ev({ty:"score",s:s.id,g,k:E.keyOf(s.games[g]),a,b}).then(()=>setTimeout(next,200+Math.random()*250),()=>alive=false)},wait);
}
let fx=null;
function openFix(s,g){const x=S.sets[s].games[g];fx={fix:true,s,g,k:E.keyOf(x),a:x.a,b:x.b,win:x.sa>x.sb?"a":"b",pts:Math.min(x.sa,x.sb)};drawFix();$("fixd").showModal()}
function drawFix(){html($("fixd"),`<h2 id="fh">Who won?</h2><div class="pair">${["a","b"].map(t=>`<button data-fw="${t}" aria-pressed="${fx.win===t}">${pair(fx[t])}</button>`).join("")}</div><h3 style="margin-bottom:8px">The other team's points</h3><div class="pad">${[0,1,2,3,4,5,6,7,8,9,10].map(n=>`<button data-fp="${n}" aria-pressed="${fx.pts===n}">${n}</button>`).join("")}</div><button class="go" data-fsave>Save 11 to ${fx.pts}</button><button class="txt" data-close>Cancel</button>`)}
async function checkIn(p,other){
  const rec=D.players[p]||{},made=/^c:/.test(rec.look||"")||ls.get("fd-dressed")===p,was=!other&&me!==p&&S&&S.here[me]&&ls.get("fd-in")===N.id+":"+me?me:null;
  if(!other&&D.players[p]&&!rec.level&&!nOf(p)&&!(S&&S.here[p])){askLevel(p);return}      // names pasted in by an officer. It has to be known before they're in, because it decides their first court
  if(N&&!S.here[p]){const n=N.id;if(!await act(()=>ev({ty:"in",p}),nm(p)+" is checked in"))return;if(!other)ls.set("fd-in",n+":"+p)}
  if(!other){me=p;ls.set("fd-me",p);picking=null}$("find").value="";$("find").blur();draw();if(!made)other?ask(`Make a player for ${nm(p)}?`,"They can change it later from their own phone.","Open the closet",()=>closet(p,true)):closet(p,true);
  if(was&&S&&S.here[was])ask(`Is ${first(was)} here too?`,"This phone checked them in.",`No, take ${first(was)} off`,()=>act(()=>ev({ty:"out",p:was}),nm(was)+" is off the list"),"Yes, they're here");   // someone tapped the wrong name first
}
function askLevel(p){html($("me"),`<h2 id="mh">How much have you played?</h2><p class="dim">It helps pick your first court.</p><div class="gap">${[["new","Brand new"],["some","Some"],["lots","A lot"]].map(x=>`<button class="alt" data-lv="${x[0]}:${esc(p)}">${x[1]}</button>`).join("")}</div>`);$("me").showModal()}
// everyone builds their own player. The first time you tap your name, the closet opens by itself
function closet(p,fresh){
  const rec=()=>D.players[p]||(added&&added.id===p?added.rec:null);if(!rec())return;if(p===me)ls.set("fd-dressed",p);
  CLOSET.open({code:look(p),name:rec().name,mine:p===me,fresh,leave:go=>ask("Leave without saving?","Your changes won't be kept.","Leave",go),save:code=>act(()=>store.put("players/"+p,{...rec(),look:code}))});
}
function openMe(){
  if(!D.players[me])return;const w=tally(),fixable=myGames().length,mates=myMates();
  html($("me"),`<div class="id"><canvas class="pp" data-c="${look(me)}"></canvas><div><h2 id="mh">${esc(nm(me))}</h2><strong>${Math.round(rOf(me))}</strong><span class="dim">${w?`${w[0]} won, ${w[1]} lost tonight`:"Your rating"}</span></div></div><div class="gap"><button class="go" data-look>Change my player</button>${fixable?'<button class="alt" data-fixes>Fix a score</button>':""}${mates.length?'<button class="alt" data-gone>Someone left</button>':N&&!(S&&S.last)?'<button class="alt" data-pick="other">Check in someone else</button>':""}${S&&S.here[me]?`<button class="alt" data-out="${esc(me)}">I'm leaving</button>`:""}<button class="alt" data-pick="me">I'm not ${esc(first(me))}</button><button class="txt" data-close>Close</button></div>`);if(!$("me").open)$("me").showModal();PEOPLE.scan();
}
// anyone can take someone off their own court, so nobody has to go find an officer
const myMates=()=>{const s=S&&me&&(setOf(me)||restOf(me));return s?s.players.filter(p=>p!==me&&S.here[p]):[]};
function openGone(){html($("me"),`<h2 id="mh">Who left?</h2><div class="gap">${myMates().map(p=>`<button class="alt" data-out="${esc(p)}">${esc(nm(p))}</button>`).join("")}<button class="txt" data-close>Cancel</button></div>`);$("me").showModal()}
// the games this phone can fix: the court I'm on, and the one I just left
const myGames=()=>S&&me?Object.values(S.sets).flatMap(s=>s.games.filter(g=>g.sa!=null&&(s.players.includes(me)||g.d[me]!=null))).sort((a,b)=>b.t-a.t).slice(0,5):[];
function openFixes(){html($("me"),`<h2 id="mh">Which game?</h2>${myGames().map(scoreRow).join("")}<button class="txt" data-close>Cancel</button>`);$("me").showModal()}
async function tool(f,msg){busy=true;toast("One second\u2026");draw();await act(f,msg);busy=false;draw()}
function finish(x){const f={},pl={};x.S.log.forEach(g=>Object.keys(g.d).forEach(p=>pl[p]=1));for(const p in pl)f[p]={r:Math.round(x.S.r[p]*10)/10,g:x.S.n[p]};const{id,...n}=x.N;return Object.keys(f).length?store.put("nights/"+id,{...n,final:f,games:x.S.log.length}):store.del("nights/"+id)}
const O={
  open:()=>act(async()=>{if(late)await finish(late);const day="n"+today().replace(/-/g,"");let id=day,i=0;while(D.nights[id])id=day+"abcdefghijkl"[i++];   // named by the date, so two officers tapping at once open the same night
    await store.put("nights/"+id,{date:today(),t:store.now(),courts:[1,2,3,4,5],uneven:"five",v:4})},"Check-in is open"),
  start:()=>act(()=>ev({ty:"start"}),"Games on!"),
  last:()=>S.last?ask("Keep playing?","Open courts fill up again and people get sent to new games.","Keep playing",()=>act(()=>ev({ty:"courts",on:S.open,last:false}),"Back on")):ask("Call the last round?","Everyone finishes the games on their court. Nobody gets sent to a new one.","Last round",()=>act(()=>ev({ty:"courts",on:S.open,last:true}),"Last round is on")),
  end:()=>ask("End the night?",N?"Scores lock and ratings carry to next Friday. Games in progress won't count.":"Scores lock and ratings carry over.","End the night",()=>act(()=>finish(N?{N,S}:late),"Night saved")),
  auto:()=>tool(async()=>{const todo=playing().map(s=>{const i=cur(s);return[s,i,E.guess(S.r,s.games[i],Math.random)]});for(const[s,i,[a,b]]of todo){await ev({ty:"score",s:s.id,g:i,k:E.keyOf(s.games[i]),a,b})}},"Every court scored"),
  fillin:()=>tool(async()=>{for(const p of Object.keys(D.players).filter(p=>!S.here[p]&&p!==me).slice(0,20))await ev({ty:"in",p})},"Checked in"),
  sample:()=>{const fb=store.kind==="firebase";if(fb&&N&&!N.id.startsWith("sample")){toast("End tonight first.");return}const f=()=>tool(async()=>{const x=sampleClub(Date.now()),had=D.players;for(const p in x.players)if(had[p]&&had[p].look)x.players[p].look=had[p].look;await store.clear();await store.load(x)},"Tap a name to begin");fb||Object.keys(D.players).length&&store.kind!=="local"?ask("Load the pretend club?",fb?"Everyone who opens the site will see 24 made-up players and a night in progress. Clear them when you're done testing.":"This replaces everything here with 24 made-up players and a night in progress. Characters people built are kept.","Load it",f):f()},
  wipe:()=>store.kind==="firebase"?ask("Clear the pretend club?","The made-up players and their games are deleted. Real people and real nights stay.","Clear them",()=>tool(()=>store.clear(),"Cleared")):ask("Clear everything?","Every player, night and score is deleted. This can't be undone.","Clear everything",()=>tool(()=>store.clear(),"Cleared"))
};
const go=t=>{tab=t;picking=null;view=null;draft=null;sec=null;$("main").scrollTop=0;history.replaceState(null,"","#"+t);draw();awake()};
const redraw=()=>{$("main").scrollTop=0;draw()};
document.addEventListener("click",e=>{
  if(e.target.nodeName==="DIALOG"){e.target.close();return}
  const b=e.target.closest("button");if(!b&&held&&sec==="move"&&tab==="officer"){const z=e.target.closest("[data-spot]");if(z)moveTo(held,z.dataset.spot);return}
  if(!b||b.disabled||b.closest("#closet"))return;const d=b.dataset,has=k=>k in d;
  if(b.closest("#me")||has("close"))b.closest("dialog").close();
  if(has("man")){if(held&&held!==d.man)moveTo(held,d.man);else{held=held?null:d.man;draw()}}
  else if(has("mvsave"))saveMoves();
  else if(has("mvundo")){ops.pop();held=null;draw()}
  else if(has("look"))closet(me);
  else if(has("fixes"))openFixes();
  else if(has("gone"))openGone();
  else if(d.lv){const[lv,p]=d.lv.split(":");act(()=>store.put("players/"+p,{...D.players[p],level:lv})).then(ok=>ok&&checkIn(p))}
  else if(d.tab)go(d.tab);
  else if(b.id==="corner"){const k=d.act;if(k==="me")openMe();else if(k==="officer")go("officer");else if(picking){picking=null;redraw()}else if(draft&&draft.win){draft.win=null;draft.pts=null;redraw()}else if(tab==="officer"){if(sec==="move"&&ops.length)ask("Leave without saving?","Nobody has been moved yet.","Leave",()=>{sec=null;redraw()},"Keep going");else if(sec){sec=null;redraw()}else go("courts")}else{view=null;draft=null;redraw()}}
  else if(d.court){const c=+d.court;if(S.courts[c]){view=c;draft=null}else{const n=(S.next[c]||[]).map(p=>S.sets[S.lastSet[p]]).filter(Boolean);if(n.length)board=(n.find(x=>x.court===c)||n[0]).id}redraw()}
  else if(d.half){if(!draft)return;draft.win=d.half;draft.pts=null;redraw()}
  else if(d.board){board=d.board;draw()}
  else if(has("ok"))closeBoard();
  else if(d.solo){const c=+d.solo;saw(board);board=hold=null;act(()=>ev({ty:"go",c}),"Same group, new games")}
  else if(d.rank){rank=d.rank;draw()}
  else if(d.name)checkIn(d.name,picking==="other");
  else if(d.in)checkIn(d.in);
  else if(d.pick){tab="play";picking=d.pick;$("find").value="";redraw()}
  else if(d.out){const p=d.out;ask(p===me?"Leaving for the night?":nm(p)+" left?",S.last?"Finished games still count.":"The next person in line takes the spot. Finished games still count.","Yes",()=>act(()=>ev({ty:"out",p}),nm(p)+" is checked out"))}
  else if(d.fix){const[s,g]=d.fix.split(":");openFix(s,+g)}
  else if(d.fw){fx.win=d.fw;drawFix()}
  else if(d.fp){fx.pts=+d.fp;drawFix()}
  else if(has("fsave")){b.disabled=true;commit(fx).then(ok=>{if(ok){$("fixd").close();draw()}else b.disabled=false})}
  else if(d.pts){draft.pts=+d.pts;draw()}
  else if(has("save"))saveScore();
  else if(d.sec){sec=d.sec;redraw()}
  else if(d.u)act(()=>ev({ty:"uneven",v:d.u}));
  else if(d.ct){const k=+d.ct,on=S.open.includes(k)?S.open.filter(c=>c!==k):[...S.open,k].sort();on.length?act(()=>ev({ty:"courts",on,last:S.last})):toast("Keep at least one court.")}
  else if(d.key){if(d.key==="\u2190")typed=typed.slice(0,-1);else typed+=d.key;if(typed.length===4){if(typed===PIN)unlocked=true;else toast("That's not the PIN.");typed=""}draw()}
  else if(d.copy){const t=posts()[d.copy];navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>toast("Copied. Paste it in GroupMe."),()=>toast("Couldn't copy. Press and hold the text instead."))}
  else if(has("addall")){const l=parseNames();tool(async()=>{for(const x of l)await store.put("players/p"+rid(),x);$("paste").value=""},l.length+" added to the list")}
  else if(d.o)O[d.o]();
  else if(has("new"))$("newp").showModal();
});
addEventListener("keydown",e=>{if(tab==="officer"&&!unlocked&&/^(\d|Backspace)$/.test(e.key)&&!document.querySelector("dialog[open]")){const k=e.key==="Backspace"?"\u2190":e.key;document.querySelector(`[data-key="${k}"]`).click()}});
$("ncancel").onclick=()=>$("newp").close();$("find").oninput=vPick;$("paste").oninput=vOfficer;
$("find").onkeydown=e=>{if(e.key==="Enter")e.target.blur()};
addEventListener("keydown",e=>{if(e.key==="Tab")document.body.classList.add("kb")},true);addEventListener("pointerdown",()=>document.body.classList.remove("kb"),true);   // focus boxes are for keyboards, not thumbs
document.addEventListener("focusout",()=>setTimeout(()=>scrollTo(0,0),60));   // iPhones can leave the page pushed up after the keyboard closes
$("nform").onsubmit=async e=>{e.preventDefault();const f=$("nfirst").value.trim(),l=$("nlast").value.trim(),other=picking==="other";if(!f||!l)return;
  const full=n=>f[0].toUpperCase()+f.slice(1)+" "+l[0].toUpperCase()+l.slice(1,n).toLowerCase()+".",same=n=>Object.keys(D.players).find(p=>nm(p).toLowerCase()===n.toLowerCase());
  let name=full(1);if(same(name)&&l.length>1)name=full(3);const twin=same(name);
  if(twin){ask(`${nm(twin)} is already on the list`,"Is that the same person?","Yes, same person",()=>{$("newp").close();$("nform").reset();checkIn(twin,other)},"No, someone else",()=>{$("nlast").focus();$("nlast").select();toast("Use the first two or three letters of the last name.")});return}
  const id="p"+rid(),rec={name,level:document.querySelector("[name=lv]:checked").value};joined=Date.now();added={id,rec};if(!await act(()=>store.put("players/"+id,rec)))return;$("newp").close();$("nform").reset();checkIn(id,other)};
function route(){const h=location.hash.slice(1);if(TABS.includes(h)&&h!==tab)go(h);else draw()}
addEventListener("hashchange",route);DRAG.on($("main"),moveTo);
let hid=0;document.addEventListener("visibilitychange",()=>{if(document.hidden)hid=Date.now();else if(hid&&Date.now()-hid>36e5&&store&&store.kind==="firebase")location.reload()});   // a tab left open since last week starts fresh, so every phone runs the same version

/* ---- start ---- */
if(WEB){$("qr-claude").setAttribute("hidden","");$("qr-web").removeAttribute("hidden");$("signp").textContent="Print it and tape it up by the courts. Anyone can scan it, no sign-in needed."}
function boot(keep){
  if(keep&&keep.tab){tab=keep.tab;rank=keep.rank||rank}
  STORE.pick({note,data(x){D=x;if(!store)return;if(!ready){ready=true;route()}else draw()}}).then(s=>{
    store=s;if(s.kind==="local"){note("Practice copy. Only this phone sees it.",true);if(s.empty())s.load(sampleClub(Date.now()))}})}
window.claude?.hot?.snapshot?.(()=>({tab,rank}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}

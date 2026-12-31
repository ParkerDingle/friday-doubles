/* Friday doubles page. engine.js decides courts and ratings, store.js keeps the data, scene.js draws the world,
   and this file is the buttons, lists and words. */
{
const $=i=>document.getElementById(i),esc=s=>String(s).replace(/[&<>"']/g,c=>"&#"+c.charCodeAt(0)+";"),E=FD,ls=STORE.ls;
const WEB=/github\.io$/.test(location.hostname)||location.hostname==="localhost",LINK=WEB?location.origin+location.pathname:"https://claude.ai/artifact/NSBRL4hte2TZxa13XZCGcm";
const PIN="4444",TABS=["play","courts","ranks","officer"];   // the PIN keeps people out of the officer screen by accident. It isn't real security.
let D={players:{},nights:{},events:{}},me=ls.get("fd-me"),tab="play",rank="rating",picking=null,view=null,store=null,ready=false,S=null,N=null,SE=null,draft=null,busy=false,allLog=false,typed="",unlocked=false,board=null,travel=0,hold=null,called=null,alive=false,joined=0,added=null;
let seen=[];try{seen=JSON.parse(ls.get("fd-seen"))||[]}catch{}
const saw=id=>{seen=[id,...seen.filter(x=>x!==id)].slice(0,12);ls.set("fd-seen",JSON.stringify(seen))};

/* ---- small helpers ---- */
const openNight=()=>STORE.open(D.nights),rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
async function act(f,msg){try{await f();if(msg)toast(msg);return true}catch(e){toast(e&&(e.code==="invalid_argument"||/permission/i.test(e.message||""))?"This phone can watch but not change anything.":"That didn't save. Check your signal and try again.");return false}}
const ev=o=>store.put("nights/"+N.id+"/events/"+rid(),{...o,t:Math.max(store.now(),(S?S.lastT:0)+1)});
let tt;function toast(m){const t=$("toast");t.textContent=m;t.hidden=true;t.offsetWidth;t.hidden=false;clearTimeout(tt);tt=setTimeout(()=>t.hidden=true,3200)}
function note(m,quiet){$("net").classList.toggle("quiet",!!quiet);$("net").hidden=!m;$("net").textContent=m||""}
function ask(h,m,yes,f){$("ah").textContent=h;$("am").textContent=m;$("ayes").textContent=yes;$("ayes").onclick=()=>{$("ask").close();f()};$("ask").showModal()}
const nm=p=>D.players[p]?D.players[p].name:"Someone",look=p=>{const x=D.players[p]||{};return x.look||(x.sample&&p!=="s01"?p:ART.BLANK)},   // no look yet: plain gray. The pretend club comes dressed
  sgn=x=>(Math.round(x)>0?"+":Math.round(x)<0?"\u2212":"")+Math.abs(Math.round(x));
const cur=s=>s.games.findIndex(g=>g.sa==null),nice=d=>{const[y,m,x]=d.split("-").map(Number);return new Date(y,m-1,x).toLocaleDateString("en-US",{weekday:"long",month:"long",day:"numeric"})};
const today=()=>{const x=new Date();return x.getFullYear()+"-"+String(x.getMonth()+1).padStart(2,"0")+"-"+String(x.getDate()).padStart(2,"0")};
const by=(a,b)=>nm(a)<nm(b)?-1:1,here=()=>S?Object.keys(S.here):[],playing=()=>S?Object.values(S.courts).filter(Boolean):[],left=s=>s.games.filter(g=>g.sa==null).length;
const first=p=>nm(p).split(" ")[0],and=l=>l.length<2?l.join(""):l.slice(0,-1).join(", ")+" and "+l[l.length-1],pair=t=>and(t.map(p=>esc(first(p))));
const setOf=p=>p&&playing().find(s=>s.players.includes(p)),restOf=p=>p&&S&&S.queue.includes(p)?S.off.find(s=>S.mate[s.id]&&S.lastSet[p]===s.id):null;
const nth=n=>n+(["th","st","nd","rd"][n%10<4&&(n%100<11||n%100>13)?n%10:0]),html=(el,h)=>{if(el._h!==h){el._h=h;el.innerHTML=h}};
const face=p=>`<img class="p" src="${ART.face(look(p))}" alt="" width="54" height="54">`,rOf=p=>S?S.r[p]:SE.base[p].r,nOf=p=>S?S.n[p]:SE.base[p].g,upOf=p=>E.improved(SE.hist[p],rOf(p),!!S);
const ARW={up:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M4 0h2v1h1v1h1v1h1v1h1v2H7v4H3V6H0V4h1V3h1V2h1V1h1z"/></svg>',down:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M4 10h2V9h1V8h1V7h1V6h1V4H7V0H3v4H0v2h1v1h1v1h1v1h1z"/></svg>',stay:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M1 2h8v2H1zM1 6h8v2H1z"/></svg>',line:'<svg viewBox="0 0 10 10" shape-rendering="crispEdges" fill="currentColor"><path d="M2 1h2v8H2zM6 1h2v8H6z"/></svg>'};

/* ---- drawing everything ---- */
function title(a,b,c){html($("t1"),a);html($("t2"),b||"");const k=$("corner");k.hidden=!c;if(c==="me"){html(k,`<img class="p" src="${ART.face(look(me))}" alt="">`);k.setAttribute("aria-label",nm(me)+", your options")}else if(c==="lock"){html(k,'<svg viewBox="0 0 12 12" shape-rendering="crispEdges" fill="currentColor"><path d="M3 5V2h1V1h4v1h1v3h1v6H2V5zm2 0h2V3H5zm0 2v2h2V7z"/></svg>');k.setAttribute("aria-label","Officers")}else if(c){html(k,`<span>${c}</span>`);k.removeAttribute("aria-label")}k.dataset.act=c==="me"||c==="lock"?c:"back"}
function draw(){
  const f=document.activeElement&&document.activeElement.id,old=S;
  SE=E.season(D.players,D.nights);N=openNight();
  S=N?E.replay(N,SE.base,Object.entries(D.events[N.id]||{}).map(([id,e])=>({id,...e}))):null;
  if(ready&&me&&!D.players[me]&&Object.keys(D.players).length&&Date.now()-joined>2e4)me=null;   // a name added a moment ago may still be on its way
  if(!ready)return;
  const any=Object.keys(D.players).length,pick=tab==="play"&&any&&(!me||picking),floor=!pick&&(tab==="play"||tab==="courts");
  document.querySelectorAll("nav [data-tab]").forEach(b=>b.dataset.tab===tab?b.setAttribute("aria-current","page"):b.removeAttribute("aria-current"));
  $("pick").hidden=!pick;$("ranks").hidden=tab!=="ranks";$("officer").hidden=tab!=="officer";$("panel").hidden=!floor;$("hits").hidden=!floor;
  // the court this group was waiting for is done: put the board back up so nobody has to watch for it
  const w=old&&S&&me&&old.queue.includes(me)&&old.off.find(s=>old.mate[s.id]&&old.lastSet[me]===s.id);
  if(w&&!board&&setOf(me)&&S.sets[w.id].next[me]===setOf(me).court){if(tab==="play"){board=called=w.id;navigator.vibrate&&navigator.vibrate([120,80,120])}else toast(`Time to move. You're on court ${setOf(me).court}.`)}
  // a court that just finished puts its board up for everyone who was on it
  if(S&&me&&tab==="play"&&!board){const s=restOf(me)||(setOf(me)&&cur(setOf(me))===0?S.sets[prevOf(me)]:null)||(S.queue.includes(me)&&!setOf(me)?S.sets[S.lastSet[me]]:null);if(s&&s.done&&!seen.includes(s.id)&&store.now()-s.t<6e5)board=s.id}
  if(pick)vPick();else if(tab==="ranks")vRanks();else if(tab==="officer")vOfficer();else vFloor(any);
  vBoard();
  if(f&&document.activeElement===document.body&&$(f))$(f).focus({preventScroll:true});
}
function prevOf(p){let b=null;for(const id in S.sets){const s=S.sets[id];if(s.done&&s.players.includes(p)&&(!b||s.t>=S.sets[b].t))b=id}return b}
const HEAD=()=>innerWidth>=760?190:150;
function headScene(){document.body.classList.remove("onmap");SCENE.court({head:HEAD(),room:0,look,name:nm,me})}
const lineUp=(s=S)=>s.queue.filter(p=>!s.off.some(o=>s.mate[o.id]&&s.lastSet[p]===o.id));
function mapOf(s){
  const courts=[];for(let c=1;c<=E.MAXC;c++){const p=s&&s.courts[c],r=s&&s.off.find(z=>s.mate[z.id]&&z.court===c),x=p||r,g=x?(p?x.games[x.games.findIndex(q=>q.sa==null)]:x.games[x.games.length-1]):null,flip=g&&g.a.includes(me),ok=q=>q&&s.here[q]?q:null;
    courts.push({state:p?"play":r?"rest":s&&s.open.includes(c)?"open":"closed",top:g?(flip?g.b:g.a).map(ok):[],bot:g?(flip?g.a:g.b).map(ok):[],side:g?ok(p?g.sit:x.players.find(q=>!g.a.includes(q)&&!g.b.includes(q))):null})}
  return{courts,line:s&&s.started?lineUp(s):[],look,name:first2,me};
}
const first2=p=>nm(p);
function showMap(state,snap){document.body.classList.add("onmap");SCENE.maps({...mapOf(state),snap})}
function labels(){                                            // court numbers over the map, and a button on each court
  const H=$("hits").children;$("hits").hidden=false;H[0].hidden=H[1].hidden=true;
  for(let c=1;c<=E.MAXC;c++){const b=H[1+c],n=H[7+c],p=S&&S.courts[c],r=S&&S.off.find(z=>S.mate[z.id]&&z.court===c);b.hidden=n.hidden=false;b.disabled=!(p||r)||!!travel;b.dataset.court=c;b.setAttribute("aria-label",p?`Court ${c}, game ${cur(p)+1} of ${p.games.length}`:r?`Court ${c}, see who moves`:`Court ${c}`);const g=!travel&&p&&p.games[cur(p)];html(n,`${c}<small>${travel?"":p?`Game ${cur(p)+1}/${p.games.length}`:r?"Moving soon":!S?"":S.open.includes(c)?"Open":"Closed"}</small>${g&&g.sit?`<em>${esc(first(g.sit))}</em>`:""}`)}
}
function vFloor(any){
  const H=$("hits").children;for(let i=0;i<H.length;i++)H[i].hidden=false;
  if(tab==="courts"&&view&&!(S&&S.courts[view]))view=null;
  if(tab==="courts"&&!view||travel){
    if(!travel)title(!N?"No games tonight":!S.started?`${here().length} here so far`:`${here().length} here${lineUp().length?`, ${lineUp().length} in line`:""}`,!N?"An officer opens check-in.":!S.started?"Games haven't started.":"Tap a court to enter its score.","lock");
    showMap(S);html($("panel"),"");labels();
    return;
  }
  document.body.classList.remove("onmap");for(let i=2;i<14;i++)H[i].hidden=true;
  const s=tab==="courts"?S.courts[view]:setOf(me),R=s?248:176,base={room:R,look,name:nm,me};let p="",half=false;
  if(s){
    const i=cur(s),g=s.games[i],flip=g.a.includes(me),far=flip?"b":"a",near=flip?"a":"b",k=E.keyOf(g);
    if(!draft||draft.s!==s.id||draft.g!==i||draft.k!==k)draft={s:s.id,g:i,k,win:null,pts:null};
    title(`Court ${s.court}`,`Game ${i+1} of ${s.games.length}${g.sit?`<br>${g.sit===me?"You sit":esc(first(g.sit))+" sits"}`:""}`,tab==="courts"?"Back":"me");
    SCENE.court({...base,far:g[far],near:g[near],side:g.sit,won:draft.win?(draft.win===far?"far":"near"):null,ask:!draft.win});half=true;
    [[H[0],far,"far"],[H[1],near,"near"]].forEach(([b,t,c])=>{b.disabled=false;b.dataset.half=t;b.className=c;b.setAttribute("aria-label",`${g[t].map(nm).join(" and ")} won`)});
    p=panelFor(s,g,far,near);
  }else{
    const st=restOf(me);
    if(!any){title("Nobody's here yet","");SCENE.court(base);p=busy?"":`<div><button class="b1" data-o="sample">Try it with a pretend club</button><button class="b3" data-new style="width:100%;text-align:center;margin-top:6px">Add the first real player</button></div>`}
    else if(!N){title("No games tonight","",  "me");SCENE.court({...base,extra:[me]});p=`<div><h2 class="dim" style="font-size:20px;margin-bottom:14px">Your court shows up here once an officer opens check-in.</h2>${Object.values(D.players).some(x=>x.sample)?`<button class="b1" data-o="sample" ${busy?"disabled":""}>Start a pretend night</button>`:""}</div>`}
    else if(!S.here[me]){title("Ready to play?",`${here().length} here so far`,"me");SCENE.court({...base,extra:[me]});p=`<div><button class="b1" data-in="${esc(me)}" style="min-height:80px;font-size:32px">I'm here</button></div>`}
    else if(!S.started){title("You're in",`${here().length} here so far`,"me");SCENE.court({...base,extra:[me,...here().filter(x=>x!==me)]});p=`<div><h2 class="dim" style="font-size:21px">Hang out. An officer starts the games and this screen gives you a court.</h2></div>`}
    else if(st){const d=E.directions(S,st),x=d.list.find(z=>z.p===me),g=st.games[st.games.length-1],flip=g.a.includes(me);title(goes(x),"","me");SCENE.court({...base,rest:true,far:(flip?g.b:g.a).filter(q=>S.here[q]),near:(flip?g.a:g.b).filter(q=>S.here[q])});p=`<div><h2 class="dim" style="font-size:20px;margin-bottom:12px">Grab some water. Court ${d.with} is on its last game.</h2><button class="b1" data-board="${st.id}">See where everyone goes</button></div>`}
    else{const q=S.queue.filter(x=>!restOf(x)),i=q.indexOf(me),soon=playing().sort((a,b)=>left(a)-left(b))[0];title(i===0?"You're next":`You're ${nth(i+1)} in line`,"","me");SCENE.court({...base,extra:[me]});p=`<div><h2 class="dim" style="font-size:21px">${soon?`Court ${soon.court} should open first. It has ${left(soon)} game${left(soon)>1?"s":""} left.`:`Waiting for ${Math.max(1,4-q.length)} more people.`}</h2></div>`}
  }
  H[0].hidden=H[1].hidden=!half;html($("panel"),p);
}
const goes=x=>!x?"Hang tight":x.to==="up"?`Move up to court ${x.court}`:x.to==="down"?`Move down to court ${x.court}`:x.to==="stay"?`Stay on court ${x.court}`:"Take a break";
function games(s){return`<div class="gm">${s.games.map((g,i)=>g.sa!=null?`<button data-fix="${s.id}:${i}" aria-label="Game ${i+1}, ${g.sa} to ${g.sb}. Tap to fix.">${g.sa}\u2013${g.sb}</button>`:`<span class="${i===cur(s)?"now":"nx"}">${i===cur(s)?"Now":"Game "+(i+1)}</span>`).join("")}</div>`}
function panelFor(s,g,far,near){
  const d=draft,T=t=>`<button class="tm" id="tm-${t}" data-half="${t}" style="--n:${g[t].map(first).join(" and ").length}"><span class="f">${g[t].map(p=>`<img class="p" src="${ART.face(look(p))}" alt="">`).join("")}</span><span>${pair(g[t])}</span></button>`;
  if(!d.win)return`<div><h2>Who won?</h2><div class="tms">${T(far)}${T(near)}</div>${games(s)}</div>`;
  const lose=g[d.win==="a"?"b":"a"];
  if(d.pts==null)return`<div><h2 style="--n:${lose.map(first).join(" and ").length+16}">What did ${pair(lose)} score?</h2><div class="keys">${Array.from({length:11},(_,n)=>`<button class="key" id="p${n}" data-pts="${n}">${n}</button>`).join("")}<button class="key bk" data-undo>Back</button></div></div>`;
  return`<div><div class="big"><b>11</b><i></i><span>${d.pts}</span></div><button class="b1" id="save" data-save style="--n:${g[d.win].map(first).join(" and ").length+14}">${pair(g[d.win])} won. Save it</button><button class="b3" data-undo style="width:100%;text-align:center">Start over</button></div>`;
}

/* ---- the big board ---- */
function vBoard(){
  const b=$("board"),s=board&&S&&S.sets[board];if(!s||!s.done){if(board!==hold)board=null;b.hidden=true;return}
  const d=E.directions(S,s),G={up:[],stay:[],down:[],line:[]};d.list.forEach(x=>G[x.to]&&G[x.to].push(x));
  const every=d.list.filter(x=>x.to!=="gone"),one=["up","stay","down","line"].filter(k=>G[k].length).length===1,same=every.length&&every.every(x=>x.to==="stay"),mine=s.players.includes(me);
  const head=k=>{const c=G[k][0].court;return k==="up"?`Move up to court ${c}`:k==="down"?`Move down to court ${c}`:k==="line"?"Sit out, you're next":same?`All stay on court ${c}`:`Stay on court ${c}`};
  html(b,`<div><h1>${called===s.id?"Time to move":`Court ${s.court} is done`}</h1><p class="sub dim">${d.with?`Court ${d.with} is still finishing. Move when its last game ends.`:same?"New partners, same court. Go ahead and start.":"Your courts are open. Head over now."}</p></div>${["up","stay","down","line"].filter(k=>G[k].length).map(k=>`<section class="mv ${k}${one?" one":""}"><header>${ARW[k]}<span>${head(k)}</span></header><div class="who">${G[k].map(x=>`<div class="${x.p===me?"you":""}"><img class="p" src="${ART.whole(look(x.p),k==="up"?"c":"f")}" alt="">${esc(nm(x.p))}<small>${x.pts} points</small></div>`).join("")}</div></section>`).join("")}<div><button class="b1" data-ok>Got it</button>${d.with?`<button class="b3" data-solo="${s.court}" style="width:100%;text-align:center">Don't wait, play this group again</button>`:""}</div>`);if(b.hidden)$("toast").hidden=true;b.hidden=false;
}
function closeBoard(){
  const s=S.sets[board],d=E.directions(S,s);saw(board);board=hold=null;if(d.with)life(3500,d.with);const x=d.list.find(z=>z.p===me);view=null;
  if(d.with||!x||tab!=="play"){draw();return}
  // watch the walk: everyone starts where they were, then heads to the new court
  if(x.court&&x.court!==s.court&&!matchMedia("(prefers-reduced-motion:reduce)").matches){
    title(goes(x),"","me");$("board").hidden=true;$("panel").hidden=true;const before={...S,courts:{...S.courts}};
    for(const c in before.courts){const z=before.courts[c];if(z&&cur(z)===0){before.courts[c]=null}}
    const back={};Object.values(S.sets).forEach(z=>{if(z.done&&(!back[z.court]||z.t>=back[z.court].t))back[z.court]=z});
    for(const c in back)if(!before.courts[c])before.courts[c]={...back[c],games:back[c].games.map((g,i,l)=>i===l.length-1?{...g,sa:null}:g)};
    travel=1;labels();showMap(before,true);setTimeout(()=>showMap(S),350);setTimeout(()=>{travel=0;$("panel").hidden=false;draw()},2700);return}
  draw();
}

/* ---- lists ---- */
function vPick(){
  const o=picking==="other";headScene();title(o?"Who else is here?":"Find your name",o?"For anyone without a phone":N?"Tap it to check in":"No games running yet");$("pickx").hidden=!picking;
  const q=$("find").value.trim().toLowerCase(),l=Object.keys(D.players).filter(p=>nm(p).toLowerCase().includes(q)).sort(by);
  html($("names"),l.map(p=>`<button data-name="${esc(p)}" class="${S&&S.here[p]?"in":""}">${face(p)}<span>${esc(nm(p))}${S&&S.here[p]?"<small>Checked in</small>":""}</span></button>`).join("")||`<p class="dim" style="grid-column:1/-1;padding:14px 0">Nobody by that name. Tap "I'm new here" to add yourself.</p>`);
}
function line(p){const v=[...SE.hist[p],...(S?[S.r[p]]:[])].slice(-(E.WINDOW+1)),lo=Math.min(...v),hi=Math.max(...v),sp=Math.max(hi-lo,50),w=54/v.length;return`<svg viewBox="0 0 54 24" fill="currentColor" aria-hidden="true">${v.map((y,i)=>{const h=4+Math.round((y-lo)/sp*18);return`<rect x="${Math.round(i*w)}" y="${24-h}" width="${Math.round(w)-3}" height="${h}"/>`}).join("")}</svg>`}
const rows={};
function vRanks(){
  const all=Object.keys(D.players),l=all.filter(p=>nOf(p)>=E.MIN_GAMES),rest=all.filter(p=>nOf(p)<E.MIN_GAMES).sort(by),val=rank==="rating"?rOf:upOf;l.sort((a,b)=>val(b)-val(a));
  const at=me?l.indexOf(me):-1;headScene();title("Standings",at>=0?`You're ${nth(at+1)} of ${l.length}`:"");
  document.querySelectorAll("[data-rank]").forEach(b=>b.setAttribute("aria-pressed",b.dataset.rank===rank));
  $("rnote").textContent=!l.length?`Names show up after ${E.MIN_GAMES} games.`:rank==="rating"?"Beat a stronger team or win by more to climb faster. The bars are your last few Fridays.":`Rating gained or lost over the last ${E.WINDOW} Fridays.`;$("lad").style.height=l.length*64+"px";
  l.forEach((p,i)=>{let e=rows[p];if(!e){e=rows[p]=document.createElement("div");e.style.transform=`translateY(${i*64}px)`;$("lad").append(e)}e.className="rw"+(p===me?" me":"")+(i===0?" t1":"");html(e,`<span>${i+1}</span>${face(p)}<b>${esc(nm(p))}</b>${line(p)}<span>${rank==="rating"?Math.round(val(p)):sgn(val(p))}</span>`);e.style.transform=`translateY(${i*64}px)`});
  for(const p in rows)if(!l.includes(p)){rows[p].remove();delete rows[p]}
  $("rrest").textContent=rest.length?`Under ${E.MIN_GAMES} games: ${rest.map(nm).join(", ")}.`:"";
}

/* ---- officers ---- */
function posts(){
  const o={};if(N&&!S.started)o.open=`Friday doubles check-in is open. ${here().length?here().length+" here already. ":""}Scan the sign at the courts or tap this:\n${LINK}`;
  const last=SE.closed[SE.closed.length-1];let g={},when,n;
  if(N&&S.log.length){when=N.date;n=S.log.length;S.log.forEach(x=>{for(const p in x.d)g[p]=(g[p]||0)+x.d[p]})}
  else if(!N&&last){when=last.date;n=last.games;for(const p in last.final){const h=SE.hist[p];if(h)g[p]=h[h.length-1]-h[h.length-2]}}
  const ps=Object.keys(g).filter(p=>D.players[p]);if(ps.length>3){const up=ps.sort((a,b)=>g[b]-g[a]).slice(0,3),top=Object.keys(D.players).filter(p=>nOf(p)>=E.MIN_GAMES).sort((a,b)=>rOf(b)-rOf(a)).slice(0,3);
    o.recap=`${nice(when)}: ${ps.length} players, ${n} games.\n\nBiggest climbs\n${up.map(p=>`${nm(p)} ${sgn(g[p])}`).join("\n")}\n\nTop of the standings\n${top.map((p,i)=>`${i+1}. ${nm(p)} ${Math.round(rOf(p))}`).join("\n")}\n\nFull list: ${LINK}`}
  return o;
}
function logList(){const l=[...S.log].reverse();return`<div class="lg">${l.slice(0,allLog?1e3:5).map(g=>{const A=g.sa>g.sb,w=A?g.a:g.b,o=A?g.b:g.a;return`<button data-fix="${g.set}:${g.i}" aria-label="Fix this score"><span>${w.map(p=>esc(nm(p))).join("<br>")}</span><b>${Math.max(g.sa,g.sb)}\u2013${Math.min(g.sa,g.sb)}</b><span class="dim">${o.map(p=>esc(nm(p))).join("<br>")}</span></button>`}).join("")}</div>${l.length>5&&!allLog?`<button class="b3" data-more>Show all ${l.length}</button>`:""}`}
function vOfficer(){
  headScene();$("pin").hidden=unlocked;$("desk").hidden=!unlocked;
  if(!unlocked){title("Officers","Enter the PIN","Back");html($("dots"),[0,1,2,3].map(i=>`<i class="${i<typed.length?"on":""}"></i>`).join(""));html($("keys"),[1,2,3,4,5,6,7,8,9,"",0,"\u2190"].map(k=>k===""?"<span></span>":`<button class="key${k==="\u2190"?" bk":""}" data-key="${k}" ${k==="\u2190"?'aria-label="Delete"':""}>${k==="\u2190"?"Undo":k}</button>`).join(""));return}
  const dis=busy?"disabled":"";title(!N?"Start a night":S.started?"Tonight":"Checking in",N?`${here().length} here`:esc(nice(today())),"Back");let x="";
  if(!N)x=`<div class="bx"><h2>Open check-in</h2><p>Then anyone who scans the code can tap their name.</p><button class="b1" data-o="open">Open check-in</button></div>`;
  else{x=S.started?"":`<div class="bx"><h2>${here().length} checked in</h2><p>${here().length<4?"You need at least four to start.":"The first groups are more even if you wait until most people are in."}</p><button class="b1" data-o="start" ${here().length<4?"disabled":""}>Start the games</button></div>`;
    x+=`<div class="bx"><h2>Which courts are ours?</h2><p>Tap to give one up or take it back. Games in progress finish first.</p><div class="six">${[1,2,3,4,5,6].map(k=>`<button id="ct${k}" data-ct="${k}" aria-pressed="${S.open.includes(k)}" aria-label="Court ${k}">${k}</button>`).join("")}</div></div>
    <div class="bx"><h2>Extra players</h2><p>Only four play at once. Choose what happens with the extras.</p><div class="op"><button id="u1" data-u="five" aria-pressed="${S.uneven==="five"}"><b>Fifth person on a court</b><span>They play five games and take turns sitting.</span></button><button id="u2" data-u="wait" aria-pressed="${S.uneven==="wait"}"><b>Wait in line</b><span>For the next open court.</span></button></div></div>
    ${S.log.length?`<div class="bx"><h2>Scores</h2><p>Tap one to fix it.</p>${logList()}</div>`:""}
    <div class="bx"><h2>Who's here</h2><p>Tap someone who left. The next person in line takes their spot.</p><div class="names" style="margin:0 0 6px">${here().sort(by).map(p=>`<button data-out="${esc(p)}" style="background:#0e1744">${face(p)}<span>${esc(nm(p))}</span></button>`).join("")}</div><button class="b3" data-pick="other">Check someone in</button></div>
    <div class="bx"><h2>End the night</h2><p>Locks the scores and carries ratings to next Friday.</p><button class="b2" data-o="end">End the night</button></div>`}
  html($("d1"),x);
  const o=posts(),m=(k,t)=>o[k]?`<div class="msg" id="m-${k}">${esc(o[k])}</div><button class="b2" data-copy="${k}">Copy ${t}</button>`:"";
  html($("d2"),`<h2>Posts for GroupMe</h2><p>Written as the night goes on. Copy and paste for now.</p>${m("open","check-in post")}${m("recap","recap")||(o.open?"":'<p class="dim">The recap appears once games have been played.</p>')}`);
  html($("d3"),`<h2>Testing</h2><p>${store.kind==="local"?"This phone has its own practice copy. Nothing you do here shows on other phones.":"Changes show on every phone that has this open."}</p><div class="row">${N&&S.started?`<button class="b2" data-o="auto" ${dis}>Score every court</button>`:""}${N&&!S.started?`<button class="b2" data-o="fillin" ${dis}>Check in 20 people</button>`:""}<button class="b2" data-o="sample" ${dis}>Load pretend club</button><button class="b2" data-o="wipe" ${dis}>Clear everything</button></div>`);
}
function parseNames(){
  const have=new Set(Object.values(D.players).map(p=>p.name.toLowerCase())),out=[];
  $("paste").value.split(/[\n,;]+/).forEach(s=>{const w=s.replace(/[^\p{L}\p{N}' .-]/gu," ").trim().split(/\s+/).filter(Boolean);if(!w.length)return;const cap=t=>t[0].toUpperCase()+t.slice(1),n=(cap(w[0])+(w.length>1?" "+w[w.length-1][0].toUpperCase()+".":"")).slice(0,20);if(!have.has(n.toLowerCase())){have.add(n.toLowerCase());out.push(n)}});return out;
}
function vPaste(){const l=parseNames();$("addall").disabled=!l.length||busy;$("addall").textContent=l.length?`Add ${l.length} name${l.length>1?"s":""}`:"Add names";$("addn").textContent=l.length?l.slice(0,4).join(", ")+(l.length>4?` and ${l.length-4} more`:""):""}


/* ---- actions ---- */
async function commit(d){
  const a=d.win==="a"?11:d.pts,b=d.win==="a"?d.pts:11,set=S.sets[d.s];
  if(!d.fix&&(!set||set.done||cur(set)!==d.g||E.keyOf(set.games[d.g])!==d.k)){draft=null;toast("Someone already entered that one.");draw();return false}
  if(!d.fix&&d.g===set.games.length-1)hold=board=d.s;                     // the board opens as soon as the result is in
  if(!await act(()=>ev({ty:d.fix?"fix":"score",s:d.s,g:d.g,k:d.k,a,b}))){hold=board=null;return false}
  if(d.fix)toast("Fixed. Ratings are updated.");return true;
}
async function saveScore(){
  const d=draft;$("save").disabled=true;const last=d.g===S.sets[d.s].games.length-1;if(!await commit(d)){if($("save"))$("save").disabled=false;return}draft=null;
  const g=S.log.find(x=>x.set===d.s&&x.i===d.g),mine=g&&g.d[me];
  draw();life(1500);if(!last){toast(mine!=null?`Saved. Your rating ${mine>=0?"goes up":"drops"} ${Math.abs(Math.round(mine))}.`:"Saved.")}
}
// On the pretend night the other courts keep playing by themselves, so one person can try the whole thing out.
// One of them keeps pace with our court, so finishing usually leads to a move.
let must=0;
function life(wait,sure){
  if(sure)must=sure;if(alive||!N||!N.id.startsWith("sample")||store.kind==="firebase")return;alive=true;
  const l=playing().filter(s=>!s.players.includes(me)&&s.court!==view&&Math.random()<.85).map(s=>s.id);
  setTimeout(function next(){
    const m=S&&setOf(me),near=m&&playing().filter(x=>x!==m&&x.court!==view&&x.players.length>3&&!Object.values(S.mate).includes(x.id)).sort((a,b)=>left(a)-left(b))[0];let s=null;
    if(S&&must){const x=S.courts[must];must=0;if(x&&!x.players.includes(me))s=x}
    if(!s&&near&&left(near)>left(m))s=near;
    while(S&&!s&&l.length){const x=S.sets[l.shift()];if(x&&!x.done&&!(x===near&&left(x)<2))s=x}
    if(!s){alive=false;return}
    const g=cur(s),[a,b]=E.guess(S.r,s.games[g],Math.random);ev({ty:"score",s:s.id,g,k:E.keyOf(s.games[g]),a,b}).then(()=>setTimeout(next,400+Math.random()*500),()=>alive=false)},wait);
}
let fx=null;
function openFix(s,g){const x=S.sets[s].games[g];fx={fix:true,s,g,k:E.keyOf(x),a:x.a,b:x.b,win:x.sa>x.sb?"a":"b",pts:Math.min(x.sa,x.sb)};drawFix();$("fixd").showModal()}
function drawFix(){html($("fixd"),`<h2 id="fh">Fix this score</h2><p class="dim" style="margin:4px 0 12px">Tap who won, then the other team's points.</p><div class="tms">${["a","b"].map(t=>`<button class="tm" id="fx${t}" style="--n:${fx[t].map(first).join(" and ").length}" data-fw="${t}" aria-pressed="${fx.win===t}"><span class="f">${fx[t].map(p=>`<img class="p" src="${ART.face(look(p))}" alt="">`).join("")}</span><span>${pair(fx[t])}</span></button>`).join("")}</div><div class="keys" style="margin:12px 0">${Array.from({length:11},(_,n)=>`<button class="key" id="fp${n}" data-fp="${n}" aria-pressed="${fx.pts===n}">${n}</button>`).join("")}</div><button class="b1" id="fsave" data-fsave>Save 11\u2013${fx.pts}</button><button class="b3" data-close style="width:100%;text-align:center;margin-top:4px">Cancel</button>`)}
async function checkIn(p,other){
  const made=/^c:/.test((D.players[p]||{}).look||"")||ls.get("fd-dressed")===p;
  if(N&&!S.here[p]&&!await act(()=>ev({ty:"in",p}),nm(p)+" is checked in"))return;
  if(!other){me=p;ls.set("fd-me",p);picking=null}$("find").value="";$("find").blur();draw();if(!made)other?ask(`Make a player for ${nm(p)}?`,"They can change it later from their own phone.","Open the closet",()=>closet(p,true)):closet(p,true);
}
// everyone builds their own player. The first time you tap your name, the closet opens by itself
function closet(p,fresh){
  const rec=()=>D.players[p]||(added&&added.id===p?added.rec:null);if(!rec())return;if(p===me)ls.set("fd-dressed",p);
  CLOSET.open({code:look(p),name:rec().name,fresh,leave:go=>ask("Leave without saving?","Your changes won't be kept.","Leave",go),save:code=>act(()=>store.put("players/"+p,{...rec(),look:code}))});
}
function openMe(){
  if(!D.players[me])return;
  const my=S?S.log.filter(g=>g.d[me]!=null):[],w=my.filter(g=>g.d[me]>0).length,ch=my.reduce((s,g)=>s+g.d[me],0);
  html($("me"),`<div class="mee"><img class="p" src="${ART.whole(look(me),"f")}" alt="Your character"><div><h2 id="mh">${esc(nm(me))}</h2><div class="r">${Math.round(rOf(me))}</div><p class="dim">${my.length?`${w} won, ${my.length-w} lost tonight. ${sgn(ch)} so far.`:`Rating after ${nOf(me)} game${nOf(me)===1?"":"s"}.`}</p></div></div><div class="acts"><button class="b1" data-look>Open my closet</button>${N?`<button class="b2" data-pick="other">Check in someone else</button>`:""}${S&&S.here[me]?`<button class="b2" data-out="${esc(me)}">I'm leaving for the night</button>`:""}<button class="b2" data-pick="me">I'm not ${esc(nm(me))}</button><button class="b3" data-close style="text-align:center">Close</button></div>`);if(!$("me").open)$("me").showModal();
}
async function tool(f,msg){busy=true;toast("One second\u2026");draw();await act(f,msg);busy=false;draw()}
const O={
  open:()=>act(()=>store.put("nights/n"+rid(),{date:today(),t:store.now(),courts:[1,2,3,4,5],uneven:"five",v:2}),"Check-in is open"),
  start:()=>act(()=>ev({ty:"start"}),"Games on!"),
  end:()=>ask("End the night?","Scores lock and ratings carry to next Friday. Games in progress won't count.","End the night",()=>act(()=>{const f={},pl={};S.log.forEach(g=>Object.keys(g.d).forEach(p=>pl[p]=1));for(const p in pl)f[p]={r:Math.round(S.r[p]*10)/10,g:S.n[p]};const{id,...n}=N;if(!Object.keys(f).length)return store.del("nights/"+id);return store.put("nights/"+id,{...n,final:f,games:S.log.length})},"Night saved")),
  auto:()=>tool(async()=>{const todo=playing().map(s=>{const i=cur(s);return[s,i,E.guess(S.r,s.games[i],Math.random)]});for(const[s,i,[a,b]]of todo){await ev({ty:"score",s:s.id,g:i,k:E.keyOf(s.games[i]),a,b})}},"Every court scored"),
  fillin:()=>tool(async()=>{for(const p of Object.keys(D.players).filter(p=>!S.here[p]&&p!==me).slice(0,20))await ev({ty:"in",p})},"Checked in"),
  sample:()=>{const f=()=>tool(async()=>{await store.clear();await store.load(sampleClub(Date.now()))},"Tap a name to begin");Object.keys(D.players).length&&store.kind!=="local"?ask("Load the pretend club?","This replaces everything here with 24 made-up players and a night in progress.","Load it",f):f()},
  wipe:()=>ask("Clear everything?","Every player, night and score is deleted. This can't be undone.","Clear everything",()=>tool(()=>store.clear(),"Cleared"))
};
const go=t=>{tab=t;picking=null;view=null;draft=null;travel=0;$("panel").hidden=false;history.replaceState(null,"","#"+t);draw()};
document.addEventListener("click",e=>{
  if(e.target.nodeName==="DIALOG"){e.target.close();return}
  const b=e.target.closest("button");if(!b||b.disabled)return;const d=b.dataset,has=k=>k in d;
  if(b.closest("#closet"))return;
  if(has("look")){$("me").close();closet(me);return}
  if(b.closest("#me")||has("close"))b.closest("dialog").close();
  if(d.tab){if(d.tab===tab&&tab==="courts"){view=null;draft=null;draw()}else go(d.tab)}
  else if(b.id==="corner"){const k=d.act;if(k==="me")openMe();else if(k==="lock")go("officer");else if(tab==="officer")go("courts");else{view=null;draft=null;draw()}}
  else if(d.court){const c=+d.court;if(S.courts[c]){view=c;draft=null}else{const r=S.off.find(z=>S.mate[z.id]&&z.court===c);if(r)board=r.id}draw()}
  else if(d.half){if(!draft)return;const again=draft.win===d.half;draft.win=d.half;draft.pts=again?draft.pts:null;draw();if(!again)SCENE.party($("hits").children[0].dataset.half===d.half?"far":"near")}
  else if(d.board){board=d.board;draw()}
  else if(has("ok"))closeBoard();
  else if(d.solo){const c=+d.solo;saw(board);board=hold=null;act(()=>ev({ty:"go",c}),"Same group, new games")}
  else if(d.rank){rank=d.rank;draw()}
  else if(d.name)checkIn(d.name,picking==="other");
  else if(d.in)checkIn(d.in);
  else if(d.pick){tab="play";picking=d.pick;$("find").value="";draw()}
  else if(d.out){const p=d.out;ask(p===me?"Leaving for the night?":nm(p)+" left?","The next person in line takes the spot. Finished games still count.","Yes",()=>act(()=>ev({ty:"out",p}),nm(p)+" is checked out"))}
  else if(d.fix){const[s,g]=d.fix.split(":");openFix(s,+g)}
  else if(d.fw){fx.win=d.fw;drawFix();$("fx"+d.fw).focus()}
  else if(d.fp){fx.pts=+d.fp;drawFix();$("fp"+d.fp).focus()}
  else if(has("fsave")){b.disabled=true;commit(fx).then(ok=>{if(ok){$("fixd").close();draw()}else b.disabled=false})}
  else if(has("more")){allLog=true;draw()}
  else if(has("undo")){draft.win=null;draft.pts=null;draw()}
  else if(d.pts){draft.pts=+d.pts;draw();const v=$("save");v&&v.focus({preventScroll:true})}
  else if(has("save"))saveScore();
  else if(d.u)act(()=>ev({ty:"uneven",v:d.u}));
  else if(d.ct){const k=+d.ct,on=S.open.includes(k)?S.open.filter(c=>c!==k):[...S.open,k].sort();on.length?act(()=>ev({ty:"courts",on})):toast("Keep at least one court.")}
  else if(d.key){if(d.key==="\u2190")typed=typed.slice(0,-1);else typed+=d.key;if(typed.length===4){if(typed===PIN)unlocked=true;else toast("That's not the PIN.");typed=""}draw()}
  else if(d.copy){const t=posts()[d.copy];navigator.clipboard&&navigator.clipboard.writeText(t).then(()=>toast("Copied. Paste it in GroupMe."),()=>toast("Couldn't copy. Press and hold the text instead."))}
  else if(d.o)O[d.o]();
  else if(has("new")||b.id==="newbtn")$("newp").showModal();
});
addEventListener("keydown",e=>{if(tab==="officer"&&!unlocked&&/^(\d|Backspace)$/.test(e.key)&&!document.querySelector("dialog[open]")){const k=e.key==="Backspace"?"\u2190":e.key;document.querySelector(`[data-key="${k}"]`).click()}});
$("ano").onclick=()=>$("ask").close();$("ncancel").onclick=()=>$("newp").close();$("pickx").onclick=()=>{picking=null;draw()};$("find").oninput=vPick;$("paste").oninput=vPaste;
$("addall").onclick=()=>{const l=parseNames();tool(async()=>{for(const name of l)await store.put("players/p"+rid(),{name,level:"some"});$("paste").value="";vPaste()},l.length+" added to the list")};
$("nform").onsubmit=async e=>{e.preventDefault();const f=$("nfirst").value.trim(),l=$("nlast").value.trim().toUpperCase();if(!f)return;const name=f[0].toUpperCase()+f.slice(1)+" "+l+".";
  if(Object.values(D.players).some(p=>p.name.toLowerCase()===name.toLowerCase())){toast(name+" is already on the list. Use more of your first name.");return}
  const id="p"+rid();rec={name,level:document.querySelector("[name=lv]:checked").value};joined=Date.now();added={id,rec};if(!await act(()=>store.put("players/"+id,rec)))return;$("newp").close();$("nform").reset();checkIn(id,picking==="other")};
function route(){const h=location.hash.slice(1);if(TABS.includes(h)&&h!==tab)go(h);else draw()}
addEventListener("hashchange",route);let rz=0;const again=()=>{clearTimeout(rz);rz=setTimeout(()=>ready&&!(document.activeElement&&/INPUT|TEXTAREA/.test(document.activeElement.nodeName))&&draw(),120)};addEventListener("resize",again);addEventListener("orientationchange",again);

/* ---- start ---- */
for(let i=0;i<12;i++){const n=document.createElement(i<6?"button":"div");if(i>5)n.className="n";n.hidden=true;$("hits").append(n)}
if(WEB){$("qr-claude").setAttribute("hidden","");$("qr-web").removeAttribute("hidden");$("signp").textContent="Print it and tape it up by the courts. Anyone can scan it, no sign-in needed."}
function boot(keep){
  if(keep&&keep.tab){tab=keep.tab;rank=keep.rank||rank}document.body.classList.remove("onmap");SCENE.court({head:HEAD(),room:0,look,name:nm,me});
  STORE.pick({note,data(x){D=x;if(!store)return;if(!ready){ready=true;route()}else draw()}}).then(s=>{
    store=s;if(s.kind==="local"){note("Practice copy, this phone only",true);if(s.empty())s.load(sampleClub(Date.now()))}})}
window.claude?.hot?.snapshot?.(()=>({tab,rank}));
window.claude?.hot?.ready?window.claude.hot.ready(boot):boot(window.claude?.hot?.data);
}

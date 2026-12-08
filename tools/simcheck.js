// Checks the day-simulation sections and prints the totals the page will show.
// node tools/simcheck.js index.html   (works on a fragment file too)
const fs=require("fs");
const html=fs.readFileSync(process.argv[2],"utf8");
const KINDS=["sleep","feed","awake","cry","care","pre"];
let errors=0;
const err=(id,msg)=>{ console.log("  ERROR "+id+": "+msg); errors++; };
const hm=m=>Math.floor(m/60)+"h"+String(m%60).padStart(2,"0");

// same rules as simStats() in index.html
function stats(ev){
  const s={feed:0,w:0,p:0,sleep:0,cry:0,long:0,awake:0}; let run=0, fedTo=-99;
  for(const e of ev){ const m=e.b-e.a;
    if(e.k==="sleep"){ s.sleep+=m; run+=m; s.long=Math.max(s.long,run); } else run=0;
    if(e.k==="cry") s.cry+=m;
    if(e.k==="awake") s.awake+=m;
    if(e.k==="feed"){ if(e.a-fedTo>=30) s.feed++; fedTo=e.b; }
    if(e.d.includes("w")) s.w++; if(e.d.includes("p")) s.p++;
  }
  return s;
}

const secs=[...html.matchAll(/<section class="day sim" id="([sw]\d+)" data-age="(\d+)" hidden>([\s\S]*?)<\/section>/g)];
const opened=(html.match(/<section class="day sim"/g)||[]).length;
if(opened!==secs.length) err("file", opened+" sim sections opened but only "+secs.length+" match '<section class=\"day sim\" id=\"sN|wN\" data-age=\"N\" hidden>'");
for(const [,id,age,body] of secs){
  const want = id[0]==="s" ? +id.slice(1) : 7*+id.slice(1);
  if(+age!==want) err(id,"data-age should be "+want);
  const lis=(body.match(/<li data-t=/g)||[]).length;
  const raw=[...body.matchAll(/<li data-t="(\d\d):(\d\d)" data-k="(\w+)"(?: data-d="(w|p|wp)")?>/g)];
  if(raw.length!==lis) err(id,(lis-raw.length)+" <li> don't match <li data-t=\"HH:MM\" data-k=\"kind\"[ data-d=\"w|p|wp\"]>");
  const ev=raw.map((m,i)=>({a:+m[1]*60+ +m[2],k:m[3],d:m[4]||""}));
  ev.forEach((e,i)=>{ e.b= i+1<ev.length ? ev[i+1].a : 1440;
    if(!KINDS.includes(e.k)) err(id,"unknown kind "+e.k);
    if(e.b<=e.a) err(id,"times not increasing at "+hm(e.a)); });
  if(!ev.length || ev[0].a!==0) err(id,"first row must be 00:00");
  for(const need of ['class="eyebrow"','<h2>','class="lead"','<div class="sim-sum"></div>','<ol class="tl">','class="refs"'])
    if(!body.includes(need)) err(id,"missing "+need);
  const s=stats(ev);
  console.log(id.padEnd(4)+" rows "+String(ev.length).padStart(2)+" | feeds "+String(s.feed).padStart(2)+" | wet "+s.w+" poop "+s.p+
    " | sleep "+hm(s.sleep)+" longest "+hm(s.long)+" | awake "+hm(s.awake)+" | cry "+hm(s.cry)+
    " | changes "+(body.match(/class="box key change"/g)||[]).length+" | src "+(body.match(/class="src/g)||[]).length);
}
console.log("sections:", secs.length, "errors:", errors);
process.exitCode = errors ? 1 : 0;

const SAMPLES=[
  {
    "name": "Tiger",
    "src": "assets/tiger.jpg",
    "face": {
      "cx": 0.344,
      "cy": 0.374,
      "rx": 0.122,
      "ry": 0.173
    }
  },
  {
    "name": "Koala",
    "src": "assets/koala.jpg",
    "face": {
      "cx": 0.396,
      "cy": 0.224,
      "rx": 0.182,
      "ry": 0.195
    }
  }
];
const $=id=>document.getElementById(id);
let animals=[],order=[],idx=0,revealed=false,cur=null,donor=null,hyb=null;

function samp(d,w,h,x,y,r){
  x=Math.round(x);y=Math.round(y);let sr=0,sg=0,sb=0,n=0;
  for(let j=y-r;j<=y+r;j++)for(let i=x-r;i<=x+r;i++){
    if(i<0||j<0||i>=w||j>=h)continue;
    const p=(j*w+i)*4;sr+=d[p];sg+=d[p+1];sb+=d[p+2];n++;
  }
  return n?[sr/n,sg/n,sb/n]:null;
}
function graft(body,face){
  const bw=body.img.width,bh=body.img.height,fw=face.img.width,fh=face.img.height;
  const bf={cx:body.face.cx*bw,cy:body.face.cy*bh,rx:body.face.rx*bw,ry:body.face.ry*bh};
  const ff={cx:face.face.cx*fw,cy:face.face.cy*fh,rx:face.face.rx*fw,ry:face.face.ry*fh};
  const pad=1.08,W=Math.round(bf.rx*2*pad),H=Math.round(bf.ry*2*pad);
  const c=document.createElement("canvas");c.width=bw;c.height=bh;
  const x=c.getContext("2d");x.drawImage(body.img,0,0);
  const f=document.createElement("canvas");f.width=W;f.height=H;
  const fx=f.getContext("2d");
  fx.drawImage(face.img,ff.cx-ff.rx,ff.cy-ff.ry,ff.rx*2,ff.ry*2,0,0,W,H);
  try{
    const fd=fx.getImageData(0,0,W,H),bd=x.getImageData(0,0,bw,bh),N=48,raw=[];
    for(let i=0;i<N;i++){
      const t=i*2*Math.PI/N,co=Math.cos(t),si=Math.sin(t);
      const dp=samp(fd.data,W,H,W/2+W/2*.88*co,H/2+H/2*.88*si,3);
      const bp=samp(bd.data,bw,bh,bf.cx+bf.rx*pad*1.06*co,bf.cy+bf.ry*pad*1.06*si,4);
      if(!dp||!bp){raw.push([0,0,0]);continue}
      const dr=[bp[0]-dp[0],bp[1]-dp[1],bp[2]-dp[2]].map(v=>Math.max(-40,Math.min(40,v))),l=(dr[0]+dr[1]+dr[2])/3;
      raw.push(dr.map(v=>l+(v-l)*.35));
    }
    const sm=raw.map((_,i)=>[0,1,2].map(c=>{let s=0;for(let j=-2;j<=2;j++)s+=raw[(i+j+N)%N][c];return s/5}));
    const dd=fd.data;
    for(let py=0;py<H;py++)for(let px=0;px<W;px++){
      const dx=(px-W/2)/(W/2),dy=(py-H/2)/(H/2),r=Math.sqrt(dx*dx+dy*dy);
      let w=Math.min(1,Math.max(0,(r-.3)/.7));w=.25+.75*(w*w*(3-2*w));
      let a=Math.atan2(dy,dx);if(a<0)a+=2*Math.PI;
      const fa=a/(2*Math.PI)*N,i0=Math.floor(fa)%N,i1=(i0+1)%N,u=fa-Math.floor(fa),p=(py*W+px)*4;
      for(let c=0;c<3;c++){const v=dd[p+c]+(sm[i0][c]*(1-u)+sm[i1][c]*u)*w;dd[p+c]=v<0?0:v>255?255:v}
    }
    fx.putImageData(fd,0,0);
  }catch(e){}
  fx.globalCompositeOperation="destination-in";
  fx.translate(W/2,H/2);fx.scale(W/2,H/2);
  const g=fx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,"#000");g.addColorStop(.76,"#000");g.addColorStop(.82,"rgba(0,0,0,.84)");g.addColorStop(.88,"rgba(0,0,0,.5)");g.addColorStop(.94,"rgba(0,0,0,.16)");g.addColorStop(1,"rgba(0,0,0,0)");
  fx.fillStyle=g;fx.fillRect(-1,-1,2,2);
  x.drawImage(f,bf.cx-W/2,bf.cy-H/2);
  return c;
}

function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a}
function niceName(f){return f.replace(/\.[^.]+$/,"").replace(/[_-]+/g," ").replace(/\s+/g," ").trim().replace(/\b\w/g,c=>c.toUpperCase())}

function addImage(src,name,face){
  return new Promise(res=>{
    const im=new Image();
    im.onload=()=>{
      const k=Math.min(1,900/im.width),c=document.createElement("canvas");
      c.width=Math.round(im.width*k);c.height=Math.round(im.height*k);
      c.getContext("2d").drawImage(im,0,0,c.width,c.height);
      animals.push({name,img:c,face:face||{cx:.5,cy:.3,rx:.15,ry:.15}});res();
    };
    im.onerror=res;im.src=src;
  });
}

function ellipse(ctx,f,W,H,pad){ctx.beginPath();ctx.ellipse(f.cx*W,f.cy*H,f.rx*W*pad,f.ry*H*pad,0,0,Math.PI*2)}

function drawEdit(a,cv){
  const W=cv.width,H=cv.height,x=cv.getContext("2d");
  x.drawImage(a.img,0,0);
  ellipse(x,a.face,W,H,1);x.fillStyle="rgba(239,145,64,.25)";x.fill();
  x.lineWidth=Math.max(3,W/200);x.strokeStyle="#ef9140";x.stroke();
}

function renderList(){
  const L=$("list");L.innerHTML="";
  animals.forEach((a,i)=>{
    const d=document.createElement("div");d.className="item";
    const lb=document.createElement("label");lb.textContent="✏️ Animal name (shown as the quiz answer)";lb.style.cssText="display:block;font-weight:700;font-size:.9rem;margin-bottom:6px";
    const t=document.createElement("input");t.type="text";t.value=a.name;t.placeholder="Type the animal name";t.oninput=()=>{a.name=t.value};
    const cv=document.createElement("canvas");cv.className="edit";cv.width=a.img.width;cv.height=a.img.height;
    const p=document.createElement("p");p.className="hint";p.textContent="Drag over the animal’s face to mark it.";
    const rm=document.createElement("button");rm.textContent="Remove";rm.onclick=()=>{animals.splice(i,1);renderList()};
    let sx=0,sy=0,drag=false;
    const pt=e=>{const r=cv.getBoundingClientRect();return[Math.min(1,Math.max(0,(e.clientX-r.left)/r.width)),Math.min(1,Math.max(0,(e.clientY-r.top)/r.height))]};
    cv.onpointerdown=e=>{drag=true;cv.setPointerCapture(e.pointerId);[sx,sy]=pt(e)};
    cv.onpointermove=e=>{if(!drag)return;const[x,y]=pt(e);
      a.face={cx:(sx+x)/2,cy:(sy+y)/2,rx:Math.max(.02,Math.abs(x-sx)/2),ry:Math.max(.02,Math.abs(y-sy)/2)};drawEdit(a,cv)};
    cv.onpointerup=()=>{drag=false};
    d.append(lb,t,cv,p,rm);L.appendChild(d);drawEdit(a,cv);
  });
  const ok=animals.length>=2;
  $("startBtn").disabled=!ok;
  $("setupHint").textContent=ok?animals.length+" animals ready.":"Add at least two animals.";
}

$("files").onchange=async e=>{
  for(const f of e.target.files){
    const src=await new Promise(r=>{const fr=new FileReader();fr.onload=()=>r(fr.result);fr.readAsDataURL(f)});
    await addImage(src,niceName(f.name));
  }
  e.target.value="";renderList();
};
$("sampleBtn").onclick=async()=>{
  animals=[];
  for(const s of SAMPLES)await addImage(s.src,s.name,s.face);
  renderList();
};

function cleanNames(){
  const seen={};
  animals.forEach((a,i)=>{
    let n=(a.name||"").trim()||"Animal "+(i+1);
    seen[n]=(seen[n]||0)+1;a.name=seen[n]>1?n+" "+seen[n]:n;
  });
}

function draw(){
  const cv=$("cv"),W=hyb.width,H=hyb.height,f=cur.face;
  cv.width=W;cv.height=H;const x=cv.getContext("2d");
  if(!revealed){
    x.drawImage(cur.img,0,0);
    const top=f.cy<.5,fe=H*.08;
    const sp=top?Math.max(H*.5,(f.cy+f.ry*1.3)*H):Math.min(H*.5,(f.cy-f.ry*1.3)*H);
    const g=x.createLinearGradient(0,top?sp-fe:sp+fe,0,top?sp+fe:sp-fe);
    g.addColorStop(0,"#3b2a78");g.addColorStop(1,"rgba(59,42,120,0)");
    x.fillStyle=g;
    if(top)x.fillRect(0,0,W,sp+fe);else x.fillRect(0,sp-fe,W,H-(sp-fe));
    x.fillStyle="#fff";x.font="bold "+Math.round(Math.max(f.ry*H*1.3,H*.18))+"px Fredoka,system-ui,sans-serif";
    x.textAlign="center";x.textBaseline="middle";x.fillText("?",f.cx*W,f.cy*H);
    return;
  }
  x.drawImage(hyb,0,0);
}

function startGame(){
  sfx("start");cleanNames();order=shuffle(animals.map((_,i)=>i));idx=0;
  $("setup").classList.add("hide");$("game").classList.remove("hide");
  $("qt").textContent=order.length;
  nextQ();
}

function nextQ(){
  if(idx>=order.length){
    $("cv").getContext("2d").clearRect(0,0,$("cv").width,$("cv").height);
    $("cv").width=600;$("cv").height=200;
    $("question").textContent="🎉 Round complete!";setBar(order.length);popEl($("question"));confetti();
    $("status").textContent="You went through "+order.length+" animals.";
    $("showBtn").disabled=true;$("nextBtn").textContent="Play again";$("nextBtn").disabled=false;
    idx=-1;return;
  }
  if(idx===-1){startGame();$("nextBtn").textContent="Next →";return}
  cur=animals[order[idx++]];donor=shuffle(animals.filter(a=>a!==cur))[0];hyb=graft(cur,donor);revealed=false;
  $("qn").textContent=idx;$("question").textContent="What animal is this?";$("status").textContent="";
  setBar(idx-1);popEl($("question"));
  $("showBtn").disabled=false;$("nextBtn").disabled=true;
  $("nextBtn").textContent=idx===order.length?"Finish":"Next →";
  draw();
}

$("showBtn").onclick=()=>{
  if(revealed)return;revealed=true;
  $("status").textContent="It’s "+donor.name+" 🎉";popEl($("status"));setBar(idx);confetti();sfx("reveal");
  draw();$("showBtn").disabled=true;$("nextBtn").disabled=false;
};
$("nextBtn").onclick=()=>{if(idx>=order.length)sfx("win");else if(idx!==-1)sfx("next");nextQ()};
$("startBtn").onclick=startGame;
$("editBtn").onclick=()=>{$("game").classList.add("hide");$("setup").classList.remove("hide");idx=0;$("nextBtn").textContent="Next →";renderList()};

function setBar(done){$("barFill").style.width=(done/order.length*100)+"%"}
function popEl(el){el.classList.remove("pop");void el.offsetWidth;el.classList.add("pop")}
function confetti(){
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  const c=$("fx"),x=c.getContext("2d");c.width=innerWidth;c.height=innerHeight;
  const cols=["#ff4d6d","#ffd23f","#3ddc97","#4cc9f0","#b388ff","#ff9f1c"];
  const P=Array.from({length:90},()=>({x:innerWidth/2+(Math.random()-.5)*120,y:innerHeight*.45,vx:(Math.random()-.5)*14,vy:-Math.random()*14-4,s:6+Math.random()*7,r:Math.random()*6,vr:(Math.random()-.5)*.4,c:cols[Math.floor(Math.random()*cols.length)]}));
  let t=0;
  (function f(){
    x.clearRect(0,0,c.width,c.height);t++;
    P.forEach(p=>{p.vy+=.45;p.x+=p.vx;p.y+=p.vy;p.r+=p.vr;x.save();x.translate(p.x,p.y);x.rotate(p.r);x.fillStyle=p.c;x.fillRect(-p.s/2,-p.s/3,p.s,p.s*.66);x.restore()});
    if(t<110)requestAnimationFrame(f);else x.clearRect(0,0,c.width,c.height);
  })();
}

/* ---------- Sound (generated in the browser, no audio files needed) ---------- */
let ac=null,musicGain=null,sfxGain=null,musicOn=true,sfxOn=true,musicTimer=null,nextT=0,stepI=0;
const mtof=m=>440*Math.pow(2,(m-69)/12);
const MEL=[72,0,76,79,0,76,74,0,77,81,0,77,72,76,79,84,83,0,79,76,0,74,72,0,67,71,74,0,72,0,0,0];
const BASS=[48,48,53,53,55,55,48,48];
function audio(){
  if(!ac){
    const C=window.AudioContext||window.webkitAudioContext;if(!C)return null;
    ac=new C();
    musicGain=ac.createGain();musicGain.gain.value=.5;musicGain.connect(ac.destination);
    sfxGain=ac.createGain();sfxGain.gain.value=1;sfxGain.connect(ac.destination);
  }
  if(ac.state==="suspended")ac.resume();
  return ac;
}
function note(f,t,d,type,v,dest,f2){
  const o=ac.createOscillator(),g=ac.createGain();
  o.type=type;o.frequency.setValueAtTime(f,t);
  if(f2)o.frequency.exponentialRampToValueAtTime(f2,t+d);
  g.gain.setValueAtTime(.0001,t);
  g.gain.linearRampToValueAtTime(v,t+.01);
  g.gain.exponentialRampToValueAtTime(.0001,t+d);
  o.connect(g);g.connect(dest);o.start(t);o.stop(t+d+.05);
}
function playStep(i,t){
  const m=MEL[i%MEL.length];
  if(m)note(mtof(m),t,.2,"triangle",.09,musicGain);
  if(i%2===0)note(mtof(BASS[(i>>1)%BASS.length]),t,.3,"square",.04,musicGain);
}
function startMusic(){
  const a=audio();if(!a||!musicOn||musicTimer)return;
  nextT=a.currentTime+.05;
  musicTimer=setInterval(()=>{while(nextT<a.currentTime+.3){playStep(stepI++,nextT);nextT+=60/140/2}},100);
}
function stopMusic(){clearInterval(musicTimer);musicTimer=null}
function sfx(name){
  if(!sfxOn)return;
  const a=audio();if(!a)return;
  const t=a.currentTime+.01;
  if(name==="click")note(660,t,.08,"square",.12,sfxGain,990);
  else if(name==="start")[60,64,67,72,76].forEach((m,i)=>note(mtof(m),t+i*.07,.18,"square",.12,sfxGain));
  else if(name==="next")note(300,t,.22,"sawtooth",.1,sfxGain,900);
  else if(name==="reveal")[67,72,76,79,84].forEach((m,i)=>note(mtof(m),t+i*.09,.3,"triangle",.2,sfxGain));
  else if(name==="win")[72,72,72,76,79,76,79,84].forEach((m,i)=>note(mtof(m),t+i*.12,.28,"square",.12,sfxGain));
}
document.addEventListener("click",e=>{
  if(!e.target.closest("#musicBtn,#sfxBtn")){audio();startMusic()}
  if(e.target.closest("button")&&!e.target.closest("#musicBtn"))sfx("click");
});
$("musicBtn").onclick=()=>{musicOn=!musicOn;$("musicBtn").textContent=musicOn?"🎵":"🔕";if(musicOn){audio();startMusic()}else stopMusic()};
$("sfxBtn").onclick=()=>{sfxOn=!sfxOn;$("sfxBtn").textContent=sfxOn?"🔊":"🔇"};
document.addEventListener("visibilitychange",()=>{if(!ac)return;if(document.hidden)ac.suspend();else ac.resume()});

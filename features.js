(()=>{
const el=(h)=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
document.head.append(el(`<style>
::highlight(grammar){text-decoration:underline wavy #dc2626;text-underline-offset:3px}
.fx{position:fixed;z-index:9999;background:#fff;color:#111827;border:1px solid #d1d5db;border-radius:12px;box-shadow:0 8px 24px #0003;padding:10px;font:13px system-ui}
.fx button{border:1px solid #d1d5db;border-radius:8px;padding:4px 10px;margin:4px 4px 0 0;background:#f3f4f6;color:#111827;cursor:pointer}
.fx input{width:56px;border:1px solid #d1d5db;border-radius:8px;padding:3px 6px;background:#fff;color:#111827}
@media print{.fx{display:none}}</style>`));

/* writing session timer */
const T=el(`<div class="fx" style="right:56px;bottom:48px"><button data-a="open">⏱ <b>Session</b></button>
<div hidden><div style="margin-top:6px">Minutes <input type="number" min="0" max="600" value="25"> <small>0 = stopwatch</small></div>
<button data-a="go">Start</button><button data-a="reset">Reset</button></div></div>`);
document.body.append(T);
const inp=T.querySelector('input'),go=T.querySelector('[data-a=go]'),label=T.querySelector('b'),panel=T.querySelector('[data-a=open]+div');
let tick=null,done=0,since=0;
const fmt=s=>String(Math.floor(s/60)).padStart(2,'0')+':'+String(s%60).padStart(2,'0');
const elapsed=()=>done+(tick?(Date.now()-since)/1000:0);
function stop(){done=elapsed();clearInterval(tick);tick=null;go.textContent='Resume'}
function reset(){stop();done=0;go.textContent='Start';label.textContent='Session'}
function show(){
  const goal=(+inp.value||0)*60,e=elapsed();
  if(goal&&e>=goal){reset();finish();return}
  label.textContent=fmt(goal?Math.ceil(goal-e):Math.floor(e));
}
function start(){since=Date.now();tick=setInterval(show,250);go.textContent='Pause';show()}
function chime(){try{const a=new AudioContext(),o=a.createOscillator(),g=a.createGain();o.connect(g);g.connect(a.destination);o.frequency.value=660;g.gain.setValueAtTime(.2,a.currentTime);g.gain.exponentialRampToValueAtTime(.001,a.currentTime+1.5);o.start();o.stop(a.currentTime+1.5)}catch(e){}}
function finish(){
  chime();
  const c=el(`<div class="fx" style="left:50%;top:30%;transform:translateX(-50%);width:280px;text-align:center"><h3 style="font-size:17px;margin:4px">Session complete 🎉</h3>
  <p>Take a break: stretch, drink some water or go for a short walk.</p><button data-m="5">5-min break</button><button>Close</button></div>`);
  c.onclick=ev=>{const b=ev.target.closest('button');if(!b)return;if(b.dataset.m){reset();inp.value=b.dataset.m;start()}c.remove()};
  document.body.append(c);
}
T.onclick=ev=>{const a=ev.target.closest('button')?.dataset.a;
  if(a==='open')panel.hidden=!panel.hidden;
  if(a==='go'){if(tick)stop();else start()}
  if(a==='reset')reset();};

/* offline grammar check */
if(!window.Highlight||!CSS.highlights)return;
const eds=['rich-editor','screenplay-editor'].map(i=>document.getElementById(i)).filter(Boolean);
const worker=new Worker('grammar-worker.js',{type:'module'});
let seq=0,timer,blocks=[],marks=[],pop;
const closePop=()=>{pop?.remove();pop=null};
function collect(){
  const map=new Map();
  for(const ed of eds){
    const w=document.createTreeWalker(ed,NodeFilter.SHOW_TEXT);
    for(let n;(n=w.nextNode());){
      const b=n.parentElement.closest('p,h1,h2,h3,h4,li,blockquote,div')||ed;
      if(!map.has(b))map.set(b,{nodes:[],text:''});
      const x=map.get(b);x.nodes.push([n,x.text.length]);x.text+=n.data;
    }
  }
  return [...map.values()].filter(x=>x.text.trim());
}
function check(){blocks=collect();worker.postMessage({id:++seq,texts:blocks.map(b=>b.text.replace(/\u00a0/g,' '))})}
function point(b,i){for(let k=b.nodes.length-1;k>=0;k--){const[n,at]=b.nodes[k];if(i>=at)return[n,Math.min(i-at,n.length)]}}
worker.onmessage=({data})=>{
  if(data.id!==seq)return;
  marks=[];
  data.out.forEach((lints,i)=>{
    const b=blocks[i],chars=Array.from(b.text),idx=n=>chars.slice(0,n).join('').length;
    for(const l of lints){try{
      const r=new Range();r.setStart(...point(b,idx(l.s)));r.setEnd(...point(b,idx(l.e)));
      marks.push({r,m:l.m,f:l.f});
    }catch(e){}}
  });
  CSS.highlights.set('grammar',new Highlight(...marks.map(x=>x.r)));
  eds.forEach(e=>e.spellcheck=false);
};
const later=()=>{closePop();clearTimeout(timer);timer=setTimeout(check,600)};
eds.forEach(ed=>{
  new MutationObserver(later).observe(ed,{childList:true,subtree:true,characterData:true});
  ed.addEventListener('click',ev=>{
    closePop();
    const hit=marks.find(x=>[...x.r.getClientRects()].some(q=>ev.clientX>=q.left&&ev.clientX<=q.right&&ev.clientY>=q.top&&ev.clientY<=q.bottom));
    if(!hit)return;
    pop=el(`<div class="fx" style="max-width:260px"><div></div></div>`);
    pop.firstChild.textContent=hit.m;
    for(const f of hit.f){
      const btn=document.createElement('button');
      btn.textContent=f.k===1?'Remove':(f.k===2?'Add “':'“')+f.t+'”';
      btn.onclick=()=>{
        const r=hit.r.cloneRange();if(f.k===2)r.collapse(false);
        ed.focus();const s=getSelection();s.removeAllRanges();s.addRange(r);
        if(f.k===1)document.execCommand('delete');else document.execCommand('insertText',false,f.t);
        closePop();
      };
      pop.append(btn);
    }
    pop.style.left=Math.min(ev.clientX,innerWidth-280)+'px';pop.style.top=Math.min(ev.clientY+16,innerHeight-160)+'px';
    document.body.append(pop);
  });
});
addEventListener('scroll',closePop,true);
check();
})();

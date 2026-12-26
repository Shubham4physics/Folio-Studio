(()=>{
const $=(q,r=document)=>r.querySelector(q);
document.head.insertAdjacentHTML('beforeend',`<style>
#lib{position:fixed;inset:0;z-index:10000;display:flex;flex-direction:column;background:var(--bg);color:var(--fg);font:14px system-ui;--bg:#fff;--fg:#1f2937}
#lib[hidden]{display:none}#lib[data-t=sepia]{--bg:#f4ecd8;--fg:#433422}#lib[data-t=dark]{--bg:#111318;--fg:#d6d8de}
#lib header{display:flex;flex-wrap:wrap;gap:6px;padding:8px;border-bottom:1px solid #8884}
#lib button,#lib select,#libopen{border:1px solid #8886;border-radius:8px;padding:5px 10px;background:var(--bg,#fff);color:var(--fg,#111);cursor:pointer}
#libdoc{flex:1;overflow:auto;outline:none;padding:32px max(16px,calc(50% - 360px));font:var(--fs,19px)/1.7 Georgia,serif}
#libdoc img,#libdoc canvas{max-width:100%;height:auto}#libdoc h1,#libdoc h2,#libdoc h3{font-weight:700;margin:1em 0 .4em}#libdoc p{margin:.6em 0}
#libdoc table td{border:1px solid #8886;padding:4px}#libdoc .now{background:#facc1555}
#libopen{position:fixed;left:50%;bottom:6px;transform:translateX(-50%);z-index:9999;background:#fff;color:#111}</style>`);
document.body.insertAdjacentHTML('beforeend',`<button id="libopen">📚 Library</button><div id="lib" hidden><header>
<button data-a="close">← Writing</button><button data-a="pick">Open file</button><select id="libsaved"><option value="">Saved…</option></select>
<button data-a="edit">✏️ Edit</button><button data-a="img">🖼 Image</button><button data-a="save">Save</button><button data-a="down">Download</button>
<select id="libtheme"><option value="">Light</option><option value="sepia">Sepia</option><option value="dark">Dark</option></select>
<button data-a="small">A−</button><button data-a="big">A+</button>
<button data-a="play">▶ Listen</button><button data-a="stop">⏹</button><select id="libvoice"></select><select id="librate"><option>0.8</option><option selected>1</option><option>1.25</option><option>1.5</option></select>
</header><div id="libdoc"><p>Drop a file here: PDF, Word (.docx), PowerPoint (.pptx), EPUB, text, Markdown, HTML or an image.</p></div>
<input type="file" id="libfile" hidden><input type="file" id="libimg" accept="image/*" hidden></div>`);
const lib=$('#lib'),doc=$('#libdoc');let name='Untitled',size=19;
const load=src=>new Promise((ok,no)=>{if($(`script[src="${src}"]`))return ok();const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=no;document.head.append(s)});
const esc=t=>t.replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
const dataURL=b=>new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(b)});
const paras=t=>t.split(/\n\s*\n/).map(p=>`<p>${esc(p)}</p>`).join('');
async function clean(html){await load('purify.min.js');
  const box=DOMPurify.sanitize(html,{FORBID_TAGS:['style','form','input','button','video','audio','source'],FORBID_ATTR:['style','srcset','background','poster'],RETURN_DOM:true});
  box.querySelectorAll('img,image').forEach(i=>{if(!/^data:/.test(i.getAttribute('src')||''))i.remove()});return box.innerHTML}
const mime=p=>'image/'+p.split('.').pop().toLowerCase().replace('jpg','jpeg').replace('svg','svg+xml');
const xml=async(z,p)=>new DOMParser().parseFromString(await z.file(p).async('string'),'application/xml');
const join=(base,rel)=>decodeURIComponent(new URL(rel,'http://x/'+base).pathname.slice(1));
async function pptx(z){
  const slides=Object.keys(z.files).filter(p=>/^ppt\/slides\/slide\d+\.xml$/.test(p)).sort((a,b)=>a.match(/\d+/)-b.match(/\d+/));
  let out='';
  for(const [n,p] of slides.entries()){
    out+=`<h2>Slide ${n+1}</h2>`;
    for(const para of (await xml(z,p)).getElementsByTagName('a:p')){const t=[...para.getElementsByTagName('a:t')].map(x=>x.textContent).join('');if(t)out+=`<p>${esc(t)}</p>`}
    const rel=p.replace('slides/','slides/_rels/')+'.rels';
    if(z.file(rel))for(const r of (await xml(z,rel)).getElementsByTagName('Relationship')){
      const t=join(p,r.getAttribute('Target'));
      if(/\.(png|jpe?g|gif|svg)$/i.test(t)&&z.file(t))out+=`<img src="data:${mime(t)};base64,${await z.file(t).async('base64')}">`}
  }
  return out;
}
async function epub(z){
  const opf=(await xml(z,'META-INF/container.xml')).getElementsByTagName('rootfile')[0].getAttribute('full-path'),d=await xml(z,opf);
  const items={};for(const i of d.getElementsByTagName('item'))items[i.id]=i.getAttribute('href');
  let out='';
  for(const r of d.getElementsByTagName('itemref')){
    const p=join(opf,items[r.getAttribute('idref')]),h=new DOMParser().parseFromString(await z.file(p).async('string'),'text/html');
    for(const i of h.querySelectorAll('img')){const t=join(p,i.getAttribute('src'));if(z.file(t))i.setAttribute('src',`data:${mime(t)};base64,${await z.file(t).async('base64')}`)}
    out+=h.body.innerHTML;
  }
  return out;
}
async function pdf(f){
  const lib_=await import('./pdf.min.mjs');lib_.GlobalWorkerOptions.workerSrc='pdf.worker.min.mjs';
  const d=await lib_.getDocument({data:await f.arrayBuffer(),isEvalSupported:false}).promise;let out='';
  for(let n=1;n<=d.numPages;n++){
    doc.textContent=`Reading page ${n} of ${d.numPages}…`;
    const c=await (await d.getPage(n)).getTextContent();
    const t=c.items.map(i=>(i.str||'')+(i.hasEOL?'\n':'')).join('');
    out+=`<h3>Page ${n}</h3>`+(t.trim()?`<p>${esc(t)}</p>`:'<p>(No selectable text on this page.)</p>');
  }
  return out;
}
async function open(f){
  if(!f)return;stop();edit(false);const ext=f.name.split('.').pop().toLowerCase();doc.textContent='Opening…';
  try{
    let h;
    if(ext==='pdf')h=await pdf(f);
    else if(ext==='docx'){await load('mammoth.browser.min.js');h=(await mammoth.convertToHtml({arrayBuffer:await f.arrayBuffer()})).value}
    else if(ext==='pptx'||ext==='epub'){await load('jszip.min.js');h=await (ext==='pptx'?pptx:epub)(await JSZip.loadAsync(f))}
    else if(/^image\//.test(f.type))h=`<img src="${await dataURL(f)}">`;
    else if(ext==='md'){await load('marked.js');h=marked.parse(await f.text())}
    else if(ext==='html'||ext==='htm')h=await f.text();
    else if(['txt','csv','json','log'].includes(ext))h=paras(await f.text());
    else throw new Error('This format isn’t supported. Try saving it as PDF, DOCX or PPTX.');
    doc.innerHTML=await clean(h);name=f.name.replace(/\.[^.]+$/,'');doc.scrollTop=0;
  }catch(e){doc.textContent='Could not open this file. '+e.message}
}
/* saved library (IndexedDB) */
const db=new Promise((ok,no)=>{const r=indexedDB.open('folio-library',1);r.onupgradeneeded=()=>r.result.createObjectStore('d');r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(mode,fn)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('d',mode),r=fn(t.objectStore('d'));t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error)})};
async function list(){const k=await tx('readonly',s=>s.getAllKeys());$('#libsaved').innerHTML='<option value="">Saved…</option>'+k.map(x=>`<option>${esc(x)}</option>`).join('')}
function edit(on){doc.contentEditable=on;$('[data-a=edit]',lib).textContent=on?'✓ Done':'✏️ Edit'}
/* audio */
const synth=window.speechSynthesis;
function voices(){if(!synth)return;const old=$('#libvoice').value;
  $('#libvoice').innerHTML=synth.getVoices().filter(v=>v.lang.startsWith('en')||v.lang.startsWith('hi')).map(v=>{
    const g=/female|samantha|veena|karen|moira|tessa|zira|heera|lekha/i.test(v.name)?'♀ ':/\bmale|daniel|rishi|alex|david|ravi|fred/i.test(v.name)?'♂ ':'';
    return `<option value="${esc(v.name)}">${g}${esc(v.name)} (${v.lang})</option>`}).join('');
  if(old)$('#libvoice').value=old}
voices();if(synth)synth.onvoiceschanged=voices;
let run=0;
function stop(){run++;synth?.cancel();doc.querySelector('.now')?.classList.remove('now')}
function play(){
  stop();const id=run;
  let blocks=[...doc.querySelectorAll('p,h1,h2,h3,h4,li,td,pre')];if(!blocks.length)blocks=[doc];
  const sel=getSelection().anchorNode;let i=Math.max(0,blocks.findIndex(b=>sel&&b.contains(sel)));
  const next=()=>{
    doc.querySelector('.now')?.classList.remove('now');
    const b=blocks[i++];if(!b||id!==run)return;
    const parts=b.textContent.match(/[^.!?।]{1,200}([.!?।]+|\s|$)/g)||[];
    b.classList.add('now');b.scrollIntoView({block:'center',behavior:'smooth'});
    let k=0;const say=()=>{if(id!==run)return;if(k>=parts.length)return next();
      const u=new SpeechSynthesisUtterance(parts[k++]);u.voice=synth.getVoices().find(v=>v.name===$('#libvoice').value)||null;
      u.rate=+$('#librate').value;u.onend=say;synth.speak(u)};say();
  };next();
}
$('#libopen').onclick=()=>{lib.hidden=false;list()};
lib.addEventListener('click',async e=>{
  const a=e.target.closest('button')?.dataset.a;if(!a)return;
  if(a==='close'){stop();lib.hidden=true}
  if(a==='pick')$('#libfile').click();
  if(a==='edit')edit(doc.contentEditable!=='true');
  if(a==='img'){edit(true);$('#libimg').click()}
  if(a==='save'){const n=prompt('Save as',name);if(!n)return;name=n;try{await tx('readwrite',s=>s.put(doc.innerHTML,n));await list()}catch(x){alert('Could not save.')}}
  if(a==='down'){const l=document.createElement('a');l.href=URL.createObjectURL(new Blob(['<meta charset="utf-8">'+doc.innerHTML],{type:'text/html'}));l.download=name+'.html';l.click()}
  if(a==='small'||a==='big'){size=Math.min(34,Math.max(13,size+(a==='big'?2:-2)));doc.style.setProperty('--fs',size+'px')}
  if(a==='play')play();if(a==='stop')stop();
});
$('#libfile').onchange=e=>{open(e.target.files[0]);e.target.value=''};
$('#libimg').onchange=async e=>{const f=e.target.files[0];if(f){const i=new Image();i.src=await dataURL(f);doc.append(i)}e.target.value=''};
$('#libsaved').onchange=async e=>{const n=e.target.value;if(!n)return;stop();name=n;doc.innerHTML=await clean(await tx('readonly',s=>s.get(n)))};
$('#libtheme').onchange=e=>lib.dataset.t=e.target.value;
lib.ondragover=e=>e.preventDefault();lib.ondrop=e=>{e.preventDefault();open(e.dataTransfer.files[0])};
})();

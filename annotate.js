(()=>{
const lib=document.getElementById('lib'),doc=document.getElementById('libdoc'),head=lib.querySelector('header'),NS='http://www.w3.org/2000/svg';
document.head.insertAdjacentHTML('beforeend',`<style>#libdoc{position:relative}#libdoc h1{font-size:1.8em}#libdoc h2{font-size:1.45em}#libdoc h3{font-size:1.2em}
#libdoc ul{list-style:disc;padding-left:1.4em}#libdoc ol{list-style:decimal;padding-left:1.4em}#libdoc a{text-decoration:underline}
#libdoc svg.annot{position:absolute;top:0;left:max(16px,calc(50% - 360px));width:min(720px,calc(100% - 32px));overflow:visible;pointer-events:none}
#libdoc.draw svg.annot{pointer-events:all;touch-action:none;cursor:crosshair}#libdoc.draw{user-select:none;-webkit-user-select:none}
#libed,#liban{display:flex;flex-wrap:wrap;gap:6px;padding:6px 8px;border-bottom:1px solid #8884}#libed[hidden],#liban[hidden]{display:none}#liban .on{outline:2px solid #2563eb}</style>`);
const bar=(id,h)=>{head.insertAdjacentHTML('afterend',`<div id="${id}" hidden>${h}</div>`);return lib.querySelector('#'+id)};
const b=(k,t)=>`<button data-k="${k}">${t}</button>`;
const an=bar('liban',b('pen','🖊 Pen')+b('hi','🖍 Highlighter')+b('erase','Eraser')+b('line','Line')+b('arrow','Arrow')+b('rect','Box')+b('oval','Oval')+b('note','Note')+
`<input type="color" value="#dc2626"><input type="range" min="1" max="14" value="3">`+b('finger','Pen only: off')+b('undo','Undo')+b('redo','Redo')+b('wipe','Clear all'));
const ed=bar('libed',b('bold','<b>B</b>')+b('italic','<i>I</i>')+b('underline','<u>U</u>')+b('strikeThrough','<s>S</s>')+b('h1','H1')+b('h2','H2')+b('p','Text')+
b('insertUnorderedList','• List')+b('insertOrderedList','1. List')+b('justifyLeft','Left')+b('justifyCenter','Centre')+b('mark','Highlight')+`<input type="color" value="#2563eb" title="Text colour">`+
b('table','Table')+b('link','Link')+b('insertHorizontalRule','Divider')+b('smaller','Image −')+b('bigger','Image +')+b('del','Remove image')+b('undo','Undo')+b('redo','Redo'));
head.querySelector('[data-a=edit]').insertAdjacentHTML('afterend','<button id="libanb">✍️ Annotate</button>');
let tool=null,cur,start,penOnly=false,redo=[],img,lastY;
const layer=()=>{let s=doc.querySelector('svg.annot');if(!s){s=document.createElementNS(NS,'svg');s.setAttribute('class','annot');s.setAttribute('contenteditable','false');doc.append(s)}
  s.setAttribute('height',0);s.setAttribute('height',doc.scrollHeight);return s};
const mode=t=>{tool=t;doc.classList.toggle('draw',!!t);if(t){doc.contentEditable=false;head.querySelector('[data-a=edit]').textContent='✏️ Edit';ed.hidden=true;layer()}
  an.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x.dataset.k===t))};
lib.querySelector('#libanb').onclick=()=>{an.hidden=!an.hidden;mode(an.hidden?null:'pen')};
lib.querySelector('[data-a=close]').addEventListener('click',()=>{an.hidden=true;mode(null)});
new MutationObserver(()=>{const on=doc.contentEditable==='true';ed.hidden=!on;if(on&&tool){an.hidden=true;mode(null)}}).observe(doc,{attributes:true,attributeFilter:['contenteditable']});
new MutationObserver(()=>{if(tool&&!doc.querySelector('svg.annot'))layer()}).observe(doc,{childList:true});
an.onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;const s=layer();
  if(k==='finger'){penOnly=!penOnly;e.target.textContent='Pen only: '+(penOnly?'on':'off')}
  else if(k==='undo'){if(s.lastChild){redo.push(s.lastChild);s.lastChild.remove()}}
  else if(k==='redo'){const n=redo.pop();if(n)s.append(n)}
  else if(k==='wipe'){if(confirm('Clear all annotations?'))s.replaceChildren()}
  else mode(k)};
const set=(n,a)=>{for(const k in a)n.setAttribute(k,a[k])};
const pos=e=>{const r=doc.querySelector('svg.annot').getBoundingClientRect();return[+(e.clientX-r.left).toFixed(1),+(e.clientY-r.top).toFixed(1)]};
function shape(p){const[x,y]=start,[u,v]=p;
  if(tool==='line')return`M${x} ${y}L${u} ${v}`;
  if(tool==='arrow'){const a=Math.atan2(v-y,u-x),h=d=>`${u-14*Math.cos(a+d)} ${v-14*Math.sin(a+d)}`;return`M${x} ${y}L${u} ${v}M${h(.5)}L${u} ${v}L${h(-.5)}`}
  if(tool==='rect')return`M${x} ${y}H${u}V${v}H${x}Z`;
  const rx=Math.abs(u-x)/2,ry=Math.abs(v-y)/2,cy=(y+v)/2,l=Math.min(x,u);return`M${l} ${cy}a${rx} ${ry} 0 1 0 ${rx*2} 0a${rx} ${ry} 0 1 0 ${-rx*2} 0`}
doc.addEventListener('pointerdown',e=>{
  if(!tool)return;
  if(penOnly&&e.pointerType==='touch'){lastY=e.clientY;return}
  e.preventDefault();const s=layer(),p=pos(e),color=an.querySelector('[type=color]').value;let w=+an.querySelector('[type=range]').value;
  if(tool==='erase'){cur='erase';return}
  if(tool==='note'){const t=prompt('Note');if(t){const n=document.createElementNS(NS,'text');set(n,{x:p[0],y:p[1],fill:color,'font-size':16,'font-family':lib.querySelector('#libfont')?.value||'system-ui'});n.textContent=t;s.append(n)}return}
  if(e.pointerType==='pen'&&e.pressure&&tool==='pen')w*=.5+e.pressure;
  start=p;cur=document.createElementNS(NS,'path');
  set(cur,{d:`M${p}L${p}`,fill:'none',stroke:color,'stroke-width':tool==='hi'?w*5:w,'stroke-linecap':'round','stroke-linejoin':'round','stroke-opacity':tool==='hi'?.35:1});
  s.append(cur);redo=[];
});
doc.addEventListener('pointermove',e=>{
  if(!tool)return;
  if(penOnly&&e.pointerType==='touch'){if(lastY!=null){doc.scrollTop+=lastY-e.clientY;lastY=e.clientY}return}
  if(!cur)return;
  if(cur==='erase'){const t=document.elementFromPoint(e.clientX,e.clientY);if(t?.closest('svg.annot')&&t.tagName!=='svg')t.remove();return}
  const p=pos(e);cur.setAttribute('d',tool==='pen'||tool==='hi'?cur.getAttribute('d')+'L'+p:shape(p));
});
['pointerup','pointercancel'].forEach(n=>addEventListener(n,()=>{cur=null;lastY=null}));
/* editing */
doc.addEventListener('click',e=>{if(e.target.tagName==='IMG')img=e.target});
ed.onmousedown=e=>{if(e.target.closest('button'))e.preventDefault()};
ed.onclick=e=>{const k=e.target.closest('button')?.dataset.k;if(!k)return;const run=(c,v)=>document.execCommand(c,false,v);
  if(['h1','h2','p'].includes(k))run('formatBlock',k);
  else if(k==='mark'){const t=getSelection().toString(),d=document.createElement('div');d.textContent=t;if(t)run('insertHTML',`<mark>${d.innerHTML}</mark>`)}
  else if(k==='table')run('insertHTML','<table><tbody>'+'<tr><td>&nbsp;</td><td>&nbsp;</td><td>&nbsp;</td></tr>'.repeat(3)+'</tbody></table><p><br></p>');
  else if(k==='link'){const u=prompt('Web address','https://');if(u&&/^https?:\/\//.test(u))run('createLink',u)}
  else if(k==='smaller'||k==='bigger'){if(img?.isConnected)img.setAttribute('width',Math.round(Math.max(40,img.width*(k==='bigger'?1.25:.8))))}
  else if(k==='del'){img?.remove()}
  else run(k)};
ed.querySelector('[type=color]').oninput=e=>{document.execCommand('styleWithCSS',false,false);document.execCommand('foreColor',false,e.target.value)};
})();

/* font styles: reading, selected text while editing, and typed notes */
(()=>{
const lib=document.getElementById('lib'),doc=document.getElementById('libdoc'),sel=document.createElement('select');
sel.id='libfont';sel.title='Font';
sel.innerHTML='<option value="">Font: default</option>'+['Times New Roman','Georgia','Garamond','Palatino','Arial','Verdana','Trebuchet MS','Courier New','Comic Sans MS','cursive'].map(f=>`<option>${f}</option>`).join('');
lib.querySelector('#libtheme').after(sel);
let range=null;
document.addEventListener('selectionchange',()=>{const s=getSelection();if(s.rangeCount&&doc.contains(s.anchorNode))range=s.getRangeAt(0).cloneRange()});
sel.onchange=()=>{
  if(doc.contentEditable==='true'&&range&&!range.collapsed){const s=getSelection();doc.focus();s.removeAllRanges();s.addRange(range);document.execCommand('styleWithCSS',false,false);document.execCommand('fontName',false,sel.value||'Georgia')}
  else doc.style.fontFamily=sel.value;
};
})();

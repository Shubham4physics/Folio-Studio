(()=>{
const lib=document.getElementById('lib'),doc=document.getElementById('libdoc'),btn=lib.querySelector('[data-a=down]');
document.head.insertAdjacentHTML('beforeend',`<style>@media print{
body.libprint>*:not(#lib){display:none!important}body.libprint,html:has(body.libprint){height:auto!important;overflow:visible!important;background:#fff!important}
body.libprint #lib{position:static!important;display:block!important;background:#fff!important;color:#000!important}
body.libprint #lib header{display:none!important}body.libprint #libdoc{overflow:visible!important;padding:0!important}}</style>`);
const sel=document.createElement('select');
sel.innerHTML='<option value="">Export…</option><option value="pdf">PDF</option><option value="docx">Word (.docx)</option><option value="epub">EPUB</option><option value="html">HTML</option>';
btn.after(sel);btn.hidden=true;
const x=t=>t.replace(/[\x00-\x08\x0b\x0c\x0e-\x1f]/g,'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const load=()=>window.JSZip?Promise.resolve():new Promise((ok,no)=>{const s=document.createElement('script');s.src='jszip.min.js';s.onload=ok;s.onerror=no;document.head.append(s)});
const save=(blob,n)=>{const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download=n;a.click()};
async function png(img){try{await img.decode();const c=document.createElement('canvas'),k=Math.min(1,1600/(img.naturalWidth||600));
  c.width=(img.naturalWidth||600)*k;c.height=(img.naturalHeight||400)*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);
  return{data:c.toDataURL('image/png').split(',')[1],w:c.width,h:c.height}}catch(e){return null}}
const BLOCK=/^(P|H[1-6]|LI|DIV|TR|UL|OL|TABLE|TBODY|THEAD|BLOCKQUOTE|PRE|SECTION|ARTICLE)$/;
async function docx(name){
  const z=new JSZip(),body=[],rels=[];let runs='',style='',n=0;
  const flush=()=>{if(runs)body.push(`<w:p>${style?`<w:pPr><w:pStyle w:val="${style}"/></w:pPr>`:''}${runs}</w:p>`);runs=''};
  async function walk(el,f){
    for(const c of el.childNodes){
      if(c.nodeType===3){if(c.data.trim()||runs)runs+=`<w:r><w:rPr>${f.b?'<w:b/>':''}${f.i?'<w:i/>':''}${f.u?'<w:u w:val="single"/>':''}</w:rPr><w:t xml:space="preserve">${x(c.data.replace(/\s*\n\s*/g,' '))}</w:t></w:r>`;continue}
      if(c.nodeType!==1||c.tagName.toLowerCase()==='svg')continue;
      const t=c.tagName;
      if(t==='BR'){runs+='<w:r><w:br/></w:r>';continue}
      if(t==='IMG'){const i=await png(c);if(!i)continue;n++;z.file(`word/media/i${n}.png`,i.data,{base64:true});
        rels.push(`<Relationship Id="img${n}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/image" Target="media/i${n}.png"/>`);
        const cx=Math.min(i.w*9525,5700000)|0,cy=cx*i.h/i.w|0;
        runs+=`<w:r><w:drawing><wp:inline><wp:extent cx="${cx}" cy="${cy}"/><wp:docPr id="${n}" name="i${n}"/><a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/picture"><pic:pic><pic:nvPicPr><pic:cNvPr id="${n}" name="i${n}"/><pic:cNvPicPr/></pic:nvPicPr><pic:blipFill><a:blip r:embed="img${n}"/><a:stretch><a:fillRect/></a:stretch></pic:blipFill><pic:spPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="${cx}" cy="${cy}"/></a:xfrm><a:prstGeom prst="rect"/></pic:spPr></pic:pic></a:graphicData></a:graphic></wp:inline></w:drawing></w:r>`;continue}
      const block=BLOCK.test(t);
      if(block){flush();style=/^H[1-3]$/.test(t)?'Heading'+t[1]:'';if(t==='LI')runs='<w:r><w:t xml:space="preserve">• </w:t></w:r>'}
      await walk(c,{b:f.b||/^(B|STRONG)$/.test(t),i:f.i||/^(I|EM)$/.test(t),u:f.u||t==='U'});
      if(block){flush();style=''}
      if(t==='TD'||t==='TH')runs+='<w:r><w:tab/></w:r>';
    }
  }
  await walk(doc,{});flush();
  const W='http://schemas.openxmlformats.org/',ns=`xmlns:w="${W}wordprocessingml/2006/main" xmlns:r="${W}officeDocument/2006/relationships" xmlns:wp="${W}drawingml/2006/wordprocessingDrawing" xmlns:a="${W}drawingml/2006/main" xmlns:pic="${W}drawingml/2006/picture"`;
  const rel=r=>`<?xml version="1.0" encoding="UTF-8"?><Relationships xmlns="${W}package/2006/relationships">${r}</Relationships>`;
  const type='application/vnd.openxmlformats-officedocument.wordprocessingml.';
  z.file('[Content_Types].xml',`<?xml version="1.0" encoding="UTF-8"?><Types xmlns="${W}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="png" ContentType="image/png"/><Override PartName="/word/document.xml" ContentType="${type}document.main+xml"/><Override PartName="/word/styles.xml" ContentType="${type}styles+xml"/></Types>`);
  z.file('_rels/.rels',rel(`<Relationship Id="d" Type="${W}officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/>`));
  z.file('word/_rels/document.xml.rels',rel(`<Relationship Id="s" Type="${W}officeDocument/2006/relationships/styles" Target="styles.xml"/>`+rels.join('')));
  z.file('word/styles.xml',`<w:styles ${ns}>${[1,2,3].map(i=>`<w:style w:type="paragraph" w:styleId="Heading${i}"><w:name w:val="heading ${i}"/><w:pPr><w:outlineLvl w:val="${i-1}"/></w:pPr><w:rPr><w:b/><w:sz w:val="${40-i*4}"/></w:rPr></w:style>`).join('')}</w:styles>`);
  z.file('word/document.xml',`<w:document ${ns}><w:body>${body.join('')||'<w:p/>'}</w:body></w:document>`);
  save(await z.generateAsync({type:'blob',mimeType:type+'document'}),name+'.docx');
}
async function epub(name){
  const z=new JSZip(),copy=doc.cloneNode(true),src=doc.querySelectorAll('img'),items=[];copy.querySelectorAll('svg.annot').forEach(a=>a.remove());let n=0;
  z.file('mimetype','application/epub+zip',{compression:'STORE'});
  for(const [k,img] of copy.querySelectorAll('img').entries()){const i=await png(src[k]);if(!i){img.remove();continue}
    n++;z.file(`OEBPS/i${n}.png`,i.data,{base64:true});items.push(`<item id="i${n}" href="i${n}.png" media-type="image/png"/>`);img.setAttribute('src',`i${n}.png`);img.setAttribute('alt','')}
  const s=new XMLSerializer(),inner=[...copy.childNodes].map(c=>s.serializeToString(c)).join('');
  const page=b=>`<?xml version="1.0" encoding="UTF-8"?><html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>${x(name)}</title></head><body>${b}</body></html>`;
  z.file('META-INF/container.xml','<?xml version="1.0"?><container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="OEBPS/book.opf" media-type="application/oebps-package+xml"/></rootfiles></container>');
  z.file('OEBPS/c.xhtml',page(inner));
  z.file('OEBPS/nav.xhtml',page(`<nav epub:type="toc"><ol><li><a href="c.xhtml">${x(name)}</a></li></ol></nav>`));
  z.file('OEBPS/book.opf',`<?xml version="1.0" encoding="UTF-8"?><package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${crypto.randomUUID()}</dc:identifier><dc:title>${x(name)}</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">${new Date().toISOString().slice(0,19)}Z</meta></metadata><manifest><item id="c" href="c.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>${items.join('')}</manifest><spine><itemref idref="c"/></spine></package>`);
  save(await z.generateAsync({type:'blob',mimeType:'application/epub+zip'}),name+'.epub');
}
sel.onchange=async()=>{
  const f=sel.value;sel.value='';if(!f)return;
  if(f==='html'){btn.click();return}
  const name=(prompt('File name','My document')||'').trim();if(!name)return;
  if(f==='pdf'){const t=document.title;document.title=name;document.body.classList.add('libprint');
    addEventListener('afterprint',()=>{document.body.classList.remove('libprint');document.title=t},{once:true});window.print();return}
  try{await load();await(f==='docx'?docx:epub)(name)}catch(e){alert('Export failed: '+e.message)}
};
})();

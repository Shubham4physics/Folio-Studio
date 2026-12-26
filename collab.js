(()=>{
const lib=document.getElementById('lib'),doc=document.getElementById('libdoc');
document.head.insertAdjacentHTML('beforeend',`<style>#tgbtn{position:fixed;right:8px;top:50%;z-index:10002}#tg{position:fixed;right:8px;top:8px;bottom:8px;width:min(330px,calc(100vw - 16px));z-index:10003;display:flex;flex-direction:column;gap:6px;padding:10px;overflow:auto;background:#fff;color:#111;border:1px solid #bbb;border-radius:12px;box-shadow:0 8px 30px #0004;font:13px system-ui}
#tg[hidden],#tg [hidden]{display:none}#tg button,#tgbtn{border:1px solid #bbb;border-radius:8px;padding:5px 9px;background:#f3f4f6;color:#111;cursor:pointer}#tg input,#tg select{border:1px solid #bbb;border-radius:8px;padding:5px;background:#fff;color:#111}#tgmsgs{flex:1;min-height:140px;overflow:auto;border:1px solid #ddd;border-radius:8px;padding:6px}#lib.viewing [data-a=edit],#lib.viewing [data-a=img],#lib.viewing #libanb{opacity:.3;pointer-events:none}</style>`);
document.body.insertAdjacentHTML('beforeend',`<button id="tgbtn">👥</button><div id="tg" hidden>
<div><b>Together</b> <button data-x="close">✕</button> <button data-x="in">Sign in with Google</button> <button data-x="out" hidden>Sign out</button></div>
<small>Members see each other’s email, messages and shared text. Data is stored in Google Firebase. The owner can delete a group.</small>
<div id="tghome" hidden><select id="tgrooms"></select><hr><input id="tgname" placeholder="New chat or group name"><br><input id="tgmails" placeholder="Invite Gmail addresses, comma separated" style="width:100%"><br>
<select id="tgrole"><option value="editor">Can edit and draw</option><option value="reader">Read, listen and chat</option></select> <button data-x="new">Create / invite</button></div>
<div id="tgroom" hidden><div id="tginfo"></div><button data-x="share">Share open document</button> <button data-x="view">Open shared</button> <button data-x="pen">Take the pen</button> <button data-x="listen">▶ Listen together</button> <button data-x="hush">⏹</button> <button data-x="leave">Leave / delete</button></div>
<div id="tgmsgs" hidden></div><div id="tgsend" hidden><input id="tgtext" maxlength="2000" placeholder="Message" style="width:75%"> <button data-x="send">Send</button></div></div>`);
const $=i=>document.getElementById(i),box=$('tg');
const load=s=>new Promise((ok,no)=>{if(document.querySelector(`script[src="${s}"]`))return ok();const e=document.createElement('script');e.src=s;e.onload=ok;e.onerror=no;document.head.append(e)});
let db,auth,me,room,data,live=false,offs=[],roomsOff,timer,last='',heard=0;
async function init(){
  if(db)return;
  for(const f of ['firebase-app-compat.js','firebase-auth-compat.js','firebase-firestore-compat.js','purify.min.js'])await load(f);
  firebase.initializeApp({apiKey:"AIzaSyActIAUJRLtILxgf8dEJ89A_D1D8rURjAc",authDomain:"folio-studio-555.firebaseapp.com",projectId:"folio-studio-555",storageBucket:"folio-studio-555.firebasestorage.app",messagingSenderId:"870189553445",appId:"1:870189553445:web:f5895c037142d506712ccc"});
  auth=firebase.auth();db=firebase.firestore();
  auth.onAuthStateChanged(u=>{
    me=u?.email?.toLowerCase();leaveView();roomsOff?.();
    $('tghome').hidden=!me;box.querySelector('[data-x=in]').hidden=!!me;box.querySelector('[data-x=out]').hidden=!me;
    if(me)roomsOff=db.collection('rooms').where('members','array-contains',me).onSnapshot(q=>{
      const s=$('tgrooms');s.replaceChildren(new Option('Choose a chat or group…',''));q.forEach(d=>s.add(new Option(d.data().name,d.id)));s.value=room?.id||'';},fail);
  });
}
const fail=e=>alert('Together: '+e.message);
const clean=h=>{const b=DOMPurify.sanitize(h,{FORBID_TAGS:['style','form','input','button','video','audio','source'],FORBID_ATTR:['style','srcset','background','poster'],RETURN_DOM:true});b.querySelectorAll('img,image').forEach(i=>{if(!/^data:/.test(i.getAttribute('src')||''))i.remove()});return b.innerHTML};
const fits=h=>{if(new Blob([h]).size<900000)return true;alert('Too large to share (limit about 900 KB). Remove some images.');return false};
function leaveView(){live=false;lib.classList.remove('viewing');clearTimeout(timer)}
function lock(){const mine=data?.holder===me;lib.classList.toggle('viewing',live&&!mine);if(live&&!mine&&doc.contentEditable==='true')lib.querySelector('[data-a=edit]').click()}
function show(){
  if(!live||!data||data.holder===me)return lock();
  if(data.html!==last){last=data.html;doc.innerHTML=clean(data.html||'<p>Nothing shared yet.</p>')}lock();
}
function enter(id){
  offs.forEach(f=>f());offs=[];leaveView();room=id?db.collection('rooms').doc(id):null;data=null;last='';
  ['tgroom','tgmsgs','tgsend'].forEach(i=>$(i).hidden=!id);$('tgmsgs').replaceChildren();if(!id)return;
  heard=Date.now();
  offs.push(room.onSnapshot(d=>{data=d.data();if(!data)return enter('');
    $('tginfo').textContent=`Members: ${data.members.join(', ')}. Pen: ${data.holder||'free'}`;
    box.querySelector('[data-x=pen]').textContent=data.holder===me?'Release pen':'Take the pen';
    show();
    const l=data.listen;if(l&&l.at>heard){heard=l.at;lib.querySelector('[data-a=stop]').click();
      if(l.on&&live){const el=doc.querySelectorAll('p,h1,h2,h3,h4,li,td,pre')[l.i];if(el){getSelection().selectAllChildren(el);getSelection().collapseToStart()}lib.querySelector('[data-a=play]').click()}}
  },fail));
  offs.push(room.collection('messages').orderBy('at').limitToLast(100).onSnapshot(q=>{
    const m=$('tgmsgs');m.replaceChildren(...q.docs.map(d=>{const x=d.data(),p=document.createElement('div');p.textContent=`${x.from.split('@')[0]}: ${x.text}`;return p}));m.scrollTop=m.scrollHeight},fail));
}
function openView(){live=true;last='';lib.hidden=false;show()}
new MutationObserver(()=>{if(!live||data?.holder!==me)return;clearTimeout(timer);timer=setTimeout(()=>{const h=doc.innerHTML;if(h!==data.html&&fits(h))room.update({html:h}).catch(fail)},1200)}).observe(doc,{childList:true,subtree:true,characterData:true,attributes:true});
/* opening another file ends the live view so it is never pushed by accident */
['change','drop'].forEach(n=>lib.addEventListener(n,e=>{if(n==='drop'||['libfile','libsaved'].includes(e.target.id))leaveView()},true));
$('tgbtn').onclick=async()=>{box.hidden=!box.hidden;try{await init()}catch(e){alert('Connect to the internet to use Together.')}};
$('tgrooms').onchange=e=>enter(e.target.value);
$('tgtext').onkeydown=e=>{if(e.key==='Enter')box.querySelector('[data-x=send]').click()};
box.onclick=async e=>{
  const x=e.target.dataset.x;if(!x)return;
  try{
    if(x==='close')box.hidden=true;
    else if(x==='in'){await init();await auth.signInWithPopup(new firebase.auth.GoogleAuthProvider())}
    else if(x==='out'){enter('');await auth.signOut()}
    else if(x==='new'){
      const name=$('tgname').value.trim(),mails=$('tgmails').value.toLowerCase().split(/[,\s]+/).filter(m=>m.includes('@')),ed=$('tgrole').value==='editor';
      const F=firebase.firestore.FieldValue;
      if(room&&!name&&mails.length){if(data.owner!==me)return alert('Only the owner can invite.');await room.update({members:F.arrayUnion(...mails),...(ed?{editors:F.arrayUnion(...mails)}:{})})}
      else{if(!name)return alert('Enter a name.');const r=await db.collection('rooms').add({name,owner:me,members:[...new Set([me,...mails])],editors:[...new Set([me,...(ed?mails:[])])],holder:'',html:''});enter(r.id)}
      $('tgname').value=$('tgmails').value='';
    }
    else if(x==='send'){const t=$('tgtext').value.trim();if(!t)return;$('tgtext').value='';await room.collection('messages').add({from:me,text:t,at:Date.now()})}
    else if(x==='share'){
      if(!data.editors.includes(me))return alert('You have read-only access.');
      if(data.holder&&data.holder!==me)return alert('Someone else has the pen.');
      const h=lib.hidden?document.getElementById('rich-editor').innerHTML:doc.innerHTML;
      if(!fits(h)||!confirm('Replace the shared document with the one you have open?'))return;
      await room.update({holder:me});await room.update({html:h});doc.innerHTML=clean(h);openView();
    }
    else if(x==='view')openView();
    else if(x==='pen'){
      if(data.holder===me){clearTimeout(timer);await room.update({html:live?doc.innerHTML:data.html,holder:''})}
      else{if(!data.editors.includes(me))return alert('You have read-only access.');
        if(data.holder&&data.owner!==me)return alert('Wait until '+data.holder+' releases the pen.');
        last='';if(!live){live=true;doc.innerHTML=clean(data.html);lib.hidden=false}await room.update({holder:me})}
    }
    else if(x==='listen'||x==='hush'){
      if(x==='listen')openView();
      const all=[...doc.querySelectorAll('p,h1,h2,h3,h4,li,td,pre')],s=getSelection().anchorNode;
      await room.update({listen:{on:x==='listen',i:Math.max(0,all.findIndex(b=>s&&b.contains(s))),at:Date.now()}});
    }
    else if(x==='leave'){
      const own=data.owner===me,r=room;if(!confirm(own?'Delete this group and its messages for everyone?':'Leave this group?'))return;enter('');
      if(own){const q=await r.collection('messages').get();for(const d of q.docs)await d.ref.delete();await r.delete()}
      else{const F=firebase.firestore.FieldValue;await r.update({members:F.arrayRemove(me),editors:F.arrayRemove(me)})}
    }
  }catch(err){fail(err)}
};
})();

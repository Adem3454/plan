const COARSE=matchMedia("(pointer:coarse)").matches;
/* Planlar: paylaşım, roller, alt görevler, kişilere sürükle-bırak */
const COL=['#ff375f','#ff9f0a','#30d158','#0a84ff','#bf5af2','#64d2ff'];
const TPL={'Boş':[],'Hackathon':['Fikir ve kapsam','Tasarım','Frontend','Backend','Sunum'],'Etkinlik':['Mekân','Davetiye','Yemek','Müzik','Bütçe'],'İş projesi':['Hedefleri yaz','Plan çıkar','İlk taslak','Gözden geçir','Teslim']};
const J=k=>JSON.parse(localStorage.getItem(k)||'[]');
let PJ=J('pj'),TK=J('tk'),SB=J('sb'),MB=J('mb'),P='cal',V2='pano',ET=null,rt=null,GO=null,PAL=[],IMP=[],COM=[],DOC=[],ACT=[],POL=[],VOT=[],NOT=[],TPLS=[],ARC=false;
const cacheP=()=>[['pj',PJ],['tk',TK],['sb',SB],['mb',MB]].forEach(([k,v])=>localStorage.setItem(k,JSON.stringify(v)));
const ME=()=>(user.email||'').toLowerCase(),roleOf=p=>(MB.find(m=>m.project_id==p.id&&m.email==ME())||{}).role,own=p=>p.user_id==user.id||roleOf(p)=='editor',mem=p=>MB.filter(m=>m.project_id==p.id),cur=()=>PJ.find(x=>x.id==P);
const nm=(p,e)=>{const m=mem(p).find(x=>x.email==e);return m?m.name:e},can=(t,p)=>own(p)||(t.assignee==ME()&&roleOf(p)!='viewer'),err=r=>r.error&&alert(r.error.message);
const prog=t=>{const s=SB.filter(x=>x.task_id==t.id);return s.length?s.filter(x=>x.done).length/s.length:t.status=='done'?1:0};
const avg=a=>a.length?a.reduce((s,t)=>s+prog(t),0)/a.length:0;

async function loadProj(){const r=await Promise.all(['projects','tasks','subtasks','project_members','comments','docs','activity','polls','votes','notes','templates'].map(t=>sb.from(t).select('*')));
 if(r.some(x=>x.error))return console.warn(r.find(x=>x.error).error.message);
 [PJ,TK,SB,MB,COM,DOC,ACT,POL,VOT,NOT,TPLS]=r.map(x=>x.data);COM.sort((a,b)=>(a.created_at||'')<(b.created_at||'')?-1:1);PJ.sort((a,b)=>a.created_at<b.created_at?-1:1);cacheP();if(GO&&PJ.find(x=>x.id==GO)){P=GO;GO=null}render();
 if(!rt)rt=sb.channel('pj').on('postgres_changes',{event:'*',schema:'public'},()=>{clearTimeout(rt.t);rt.t=setTimeout(loadProj,500)}).subscribe()}
const _load=load;load=async function(){await _load();await loadProj()};
const _z=zoom,_s=shift;zoom=d=>P=='cal'&&_z(d);shift=n=>P=='cal'&&_s(n);
const _render=render;
render=function(d){if(SH)return shareRender();if(!LOADED&&P=='cal'&&user&&!plans.length){$('#app').innerHTML='<div class="sk h"></div><div class="sk"></div><div class="sk"></div><div class="sk"></div>';return}const p=cur();theme();applyLook();nowBar();tabsOn();if(d){$('#app').classList.add('enter');setTimeout(()=>$('#app').classList.remove('enter'),700)}{const rk=P=='cal'&&(V.l=='week'||V.l=='day'||V.l=='month'||V.l=='year');$('#dock').style.display=rk?'flex':'none';$('#pl').style.display=rk?'none':''}$('#q').placeholder=P=='cal'?'Ne planlıyorsun?':'Görev ekle';
 if(P!='cal'&&P!='my'&&P!='ag'&&!p)P='cal';drawSide();$('#bar').style.display=((p&&!own(p))||P=='my')?'none':'';
 if(P=='cal'){_render(d);afterCal();return}
 if(P=='my'){myRender();return}
 if(P=='ag'){agRender();return}
 try{planRender(p)}catch(er){$('#app').innerHTML='<p class="hint">Plan açılamadı: '+esc(er.message)+'</p>';console.error(er)}if(d)$('#app').animate([{opacity:0,transform:'translateY(14px) scale(.97)'},{opacity:1,transform:'none'}],{duration:480,easing:'cubic-bezier(.32,.72,0,1)'})};

function drawSide(){$('#side').innerHTML=`<h2>Planlar</h2><button class="si" data-pa="ck">⌕ Ara · Ctrl+K</button><button class="si${P=='cal'?' on':''}" data-pg="cal"><i style="background:var(--ac)"></i>Takvim</button><button class="si${P=='my'?' on':''}" data-pg="my"><i style="background:var(--ok)"></i>Benim görevlerim</button>${PJ.map(p=>`<button class="si${P==p.id?' on':''}" data-pg="${p.id}"><i style="background:${p.color}"></i><span>${esc(p.name)}${own(p)?'':'<small> · paylaşılan</small>'}</span></button>`).join('')}<button class="si" data-pa="np" style="color:var(--ac)">+ Yeni plan</button>`}
const card=(t,p)=>{const sc=SB.filter(s=>s.task_id==t.id),dn=sc.filter(s=>s.done).length;
 return `<div class="tk${t.status=='done'?' done':''}" data-t="${t.id}"><span class="ck"${can(t,p)?` data-tk="${t.id}"`:''}></span><div class="tt">${esc(t.title)}<small>${[V2=='pano'&&t.assignee?esc(nm(p,t.assignee)):'',sc.length?dn+'/'+sc.length+' alt görev':'',t.due?fmtD(t.due):'',t.repeat?'↻':'',blk(t)?'🔒 '+esc(blk(t).title)+' bekleniyor':''].filter(Boolean).join(' · ')}</small></div></div>`};
function planRender(p){const ts=TK.filter(t=>t.project_id==p.id).sort((a,b)=>a.pos-b.pos),pc=Math.round(avg(ts)*100),dn=ts.filter(t=>t.status=='done').length;
 const cols=V2=='kisi'?[['','Atanmamış'],...mem(p).map(m=>[m.email,m.name])]:[['todo','Yapılacak'],['doing','Sürüyor'],['done','Bitti']];
 $('#app').innerHTML=`<nav><span><button class="mb" data-pa="menu">☰</button></span><span><button data-pa="pset">${own(p)?'Kişiler ⋯':'Kişiler'}</button></span></nav><div class="ph" style="--c:${p.color}"><div><h1>${esc(p.name)}</h1><small>${dn}/${ts.length} görev tamam · %${pc} · ${mem(p).length} kişi${left(p)}${own(p)?'':' · sadece kendi görevlerini düzenleyebilirsin'}</small></div><span class="rg" style="--p:${pc}"><b>${pc}%</b></span></div><div class="seg"><button data-vw="pano" class="${V2=='pano'?'on':''}">Pano</button><button data-vw="kisi" class="${V2=='kisi'?'on':''}">Kişiler</button></div><div class="cols">${cols.map(([c,n])=>{const a=ts.filter(t=>V2=='kisi'?(c===''?!mem(p).some(m=>m.email==t.assignee):t.assignee==c):t.status==c),k=V2=='kisi'&&a.length;
  return `<div class="col"><h3>${V2=='kisi'&&c!==''?`<span class="rg" style="--p:${a.length?Math.round(avg(a)*100):0}"><b>${esc(n[0].toLocaleUpperCase(TR))}</b></span>`:''}<span class="nm">${esc(n)}</span><small>${V2=='kisi'&&a.length?a.filter(t=>t.status=='done').length+'/'+a.length:a.length}</small></h3><div class="list" data-c="${esc(c)}">${a.map(t=>card(t,p)).join('')}</div></div>`}).join('')}</div>`;
 }
function dropped(e){const c=e.to.dataset.c,t=TK.find(x=>x.id==e.item.dataset.t),ch=new Set();
 if(V2=='kisi')t.assignee=c||null;else t.status=c;
 for(const l of new Set([e.to,e.from]))[...l.children].forEach((el,i)=>{const x=TK.find(y=>y.id==el.dataset.t);if(x){x.pos=i;ch.add(x)}});
 cacheP();setTimeout(render,0);sb.from('tasks').upsert([...ch]).then(err)}
function sync(tid){const t=TK.find(x=>x.id==tid),ss=SB.filter(s=>s.task_id==tid);if(!ss.length)return;const n=ss.filter(x=>x.done).length,st=n==ss.length?'done':n?'doing':'todo';
 if(st!=t.status){t.status=st;sb.from('tasks').update({status:st}).eq('id',tid).then(err)}}
function togT(id){const t=TK.find(x=>x.id==id);if(SB.some(s=>s.task_id==id))return editT(id);if(t.status!='done'&&blk(t))return alert('Önce "'+blk(t).title+'" bitmeli.');t.status=t.status=='done'?'todo':'done';cacheP();render();sb.from('tasks').update({status:t.status}).eq('id',id).then(err)}
function addTask(v){v=v.trim();const p=cur();if(!v||!own(p))return;const m=v.match(/^@(\S+)\s+(.+)/);let a=null;
 if(m){const f=mem(p).find(x=>(x.name+' '+x.email).toLocaleLowerCase(TR).startsWith(m[1].toLocaleLowerCase(TR)));if(f){a=f.email;v=m[2]}}
 const t={id:crypto.randomUUID(),project_id:P,title:v,status:'todo',assignee:a,pos:9999,user_id:user.id};TK.push(t);cacheP();render();sb.from('tasks').insert(t).then(err)}
const sub=(id,fn)=>{fn();sync(SB.find(s=>s.id==id)?.task_id||ET);cacheP();editT(ET);render()};
function editT(id){ET=id;const t=TK.find(x=>x.id==id),p=PJ.find(x=>x.id==t.project_id),o=own(p),c=can(t,p),ss=SB.filter(s=>s.task_id==id).sort((a,b)=>a.pos-b.pos);
 sheet(`<div class="card">${o?`<input id="tt" value="${esc(t.title)}">`:`<div class="row">${esc(t.title)}</div>`}</div>${o?`<div class="card"><div class="lbl2">Atanan</div><select id="ta"><option value="">Atanmamış</option>${mem(p).map(m=>`<option value="${esc(m.email)}"${m.email==t.assignee?' selected':''}>${esc(m.name)}</option>`).join('')}</select></div>`:`<p class="hint">Atanan: ${esc(t.assignee?nm(p,t.assignee):'—')}${c?'':' · sadece görebilirsin'}</p>`}${o?`<div class="card"><div class="lbl2">Bitiş tarihi</div><input id="td" type="date" value="${t.due||''}"></div>`:t.due?`<p class="hint">Bitiş: ${fmtD(t.due)}</p>`:''}${o?`<div class="card"><div class="lbl2">Önce bitmesi gereken görev</div><select id="tb"><option value="">Beklediği görev yok</option>${TK.filter(x=>x.project_id==t.project_id&&x.id!=t.id).map(x=>`<option value="${x.id}"${x.id==t.blocked_by?' selected':''}>Bekler: ${esc(x.title)}</option>`).join('')}</select><div class="lbl2">Tekrar</div><select id="tr">${[['','Tekrarlamaz'],['daily','Her gün'],['weekly','Her hafta'],['monthly','Her ay']].map(([k,n])=>`<option value="${k}"${(t.repeat||'')==k?' selected':''}>${n}</option>`).join('')}</select></div>`:''}<h2>Alt görevler</h2><div class="card">${ss.map(s=>`<div class="p${s.done?' done':''}"><span class="ck"${c?` data-sk="${s.id}"`:''}></span><div class="tt">${esc(s.title)}</div>${c?`<button data-pa="ds" data-i="${s.id}">✕</button>`:''}</div>`).join('')||'<div class="row"><small>Henüz yok</small></div>'}${c?'<input id="ns" placeholder="Alt görev ekle, Enter" enterkeyhint="done">':''}</div><h2>Yorumlar</h2><div class="card">${COM.filter(x=>x.task_id==id).map(x=>`<div class="p"><div class="tt"><small>${esc(x.author)}</small>${esc(x.body)}</div></div>`).join('')}<input id="nc" placeholder="Yorum yaz, @ad ile etiketle, Enter" enterkeyhint="send"></div><h2>Belgeler</h2>${docsHtml(t.project_id,id)}${o?`<div class="seg">${[['todo','Yapılacak'],['doing','Sürüyor'],['done','Bitti']].map(([k,n])=>`<button data-s="${k}" class="${t.status==k?'on':''}">${n}</button>`).join('')}</div><div class="card"><button class="row red" data-pa="dt" data-i="${id}">Görevi sil</button></div><button class="big" data-pa="st" data-i="${id}">Kaydet</button>`:''}`)}
function newPlan(){sheet(`<div class="card"><input id="pn" placeholder="Plan adı"></div><div class="seg">${[...Object.keys(TPL),...TPLS.filter(t=>t.kind!='routine').map(t=>t.name)].map((k,i)=>`<button data-tp="${k}" class="${i?'':'on'}">${k}</button>`).join('')}</div><button class="big" data-pa="mk">Oluştur</button>`)}
function kisiler(){const p=cur(),o=p.user_id==user.id;sheet(`${MSG?`<p class="hint">${esc(MSG)}</p>`:''}<h2>Kişiler</h2><div class="card">${mem(p).map(m=>`<div class="p"><div class="tt">${esc(m.name)}<small>${esc(m.email.endsWith('@bekliyor.local')?'davet bekliyor':m.email)}${m.role=='owner'?' · yönetici':m.role=='editor'?' · düzenleyen':m.role=='viewer'?' · izleyen':''}</small></div>${o&&m.role!='owner'?`<button data-pa="rl" data-i="${m.id}">Rol</button><button data-pa="rm" data-i="${m.id}">✕</button>`:''}</div>`).join('')}</div><div class="card"><button class="row" data-pa="pdf">Özet yazdır / PDF olarak kaydet</button></div><h2>Plan belgeleri</h2>${docsHtml(p.id,null)}${o?`<h2>Kişi ekle</h2><div class="card"><input id="in" placeholder="Kullanıcı adı yaz (ör. yun) ya da e-posta" autocomplete="off"><div id="sg"></div></div><button class="big" data-pa="am">E-postayla ekle</button><h2>Teslim tarihi</h2><div class="card"><input id="pd" type="date" value="${p.due||''}"></div><button class="big" data-pa="sd">Tarihi kaydet</button><div class="card" style="margin-top:16px"><button class="row" data-pa="imp">Yapıştırarak içe aktar (Gemini vb.)</button></div><div class="card"><button class="row" data-pa="ts">Şablon olarak kaydet</button><button class="row" data-pa="ar">${p.archived?'Arşivden çıkar':'Planı arşivle'}</button><button class="row red" data-pa="dp">Planı sil</button></div>`:''}`)}
async function pact(a,i){const p=cur();
 if(a=='menu')document.body.classList.add('sd');
 else if(a=='np'){document.body.classList.remove('sd');newPlan()}
 else if(a=='mk'){const name=$('#pn').value.trim();if(!name)return;const id=crypto.randomUUID(),pr={id,name,color:COL[PJ.length%COL.length],user_id:user.id,created_at:new Date().toISOString()};
  const ts=tplList($('[data-tp].on').dataset.tp).map((title,n)=>({id:crypto.randomUUID(),project_id:id,title,status:'todo',assignee:null,pos:n,user_id:user.id}));
  PJ.push(pr);TK.push(...ts);MB.push({id:crypto.randomUUID(),project_id:id,email:ME(),name:ME().split('@')[0],role:'owner'});cacheP();P=id;V2='pano';close();render(1);
  const r=await sb.from('projects').insert({id,name,color:pr.color});if(r.error)return alert(r.error.message);if(ts.length)err(await sb.from('tasks').insert(ts.map(({user_id,...t})=>t)));loadProj()}
 else if(a=='pset')kisiler();
 else if(a=='am'){const e=$('#ie').value.trim().toLowerCase();if(!e)return;const m={id:crypto.randomUUID(),project_id:P,email:e,name:$('#in').value.trim()||e.split('@')[0],role:'member'};MB.push(m);cacheP();kisiler();render();sb.from('project_members').insert({id:m.id,project_id:P,email:m.email,name:m.name}).then(err)}
 else if(a=='rm'){MB=MB.filter(m=>m.id!=i);cacheP();kisiler();render();sb.from('project_members').delete().eq('id',i).then(err)}
 else if(a=='dp'){if(!confirm('Plan ve görevleri silinsin mi?'))return;const id=P;PJ=PJ.filter(x=>x.id!=id);TK=TK.filter(t=>t.project_id!=id);P='cal';cacheP();close();render(1);sb.from('projects').delete().eq('id',id).then(err)}
 else if(a=='st'){const t=TK.find(x=>x.id==i);t.title=$('#tt').value.trim()||t.title;t.assignee=$('#ta').value||null;t.status=$('[data-s].on').dataset.s;t.due=$('#td').value||null;t.blocked_by=$('#tb').value||null;t.repeat=$('#tr').value||null;cacheP();close();render();sb.from('tasks').update({title:t.title,assignee:t.assignee,status:t.status,due:t.due,due_notified:false,blocked_by:t.blocked_by,repeat:t.repeat}).eq('id',i).then(err)}
 else if(a=='dt'){TK=TK.filter(x=>x.id!=i);cacheP();close();render();sb.from('tasks').delete().eq('id',i).then(err)}
 else if(a=='ds')sub(i,()=>{SB=SB.filter(s=>s.id!=i);sb.from('subtasks').delete().eq('id',i).then(err)})}
const togS=id=>{const s=SB.find(x=>x.id==id);sub(id,()=>{s.done=!s.done;sb.from('subtasks').update({done:s.done}).eq('id',id).then(err)})};
document.addEventListener('keydown',e=>{if(e.key!='Enter'||e.target.id!='ns')return;const v=e.target.value.trim();if(!v)return;
 const s={id:crypto.randomUUID(),task_id:ET,project_id:TK.find(x=>x.id==ET).project_id,title:v,done:false,pos:SB.length};sub(s.id,()=>{SB.push(s);sb.from('subtasks').insert(s).then(err)})});
document.addEventListener('click',e=>{const t=e.target;let x;
 if(document.body.classList.contains('sd')&&!t.closest('#side')){document.body.classList.remove('sd');return}
 if(x=t.closest('[data-tp],[data-s]')){const k=x.hasAttribute('data-tp')?'[data-tp]':'[data-s]';return document.querySelectorAll(k).forEach(b=>b.classList.toggle('on',b===x))}
 if(x=t.closest('[data-sk]'))return togS(x.dataset.sk);
 if(x=t.closest('[data-tk]'))return togT(x.dataset.tk);
 if(x=t.closest('[data-pa]'))return pact(x.dataset.pa,x.dataset.i);
 if(x=t.closest('[data-pg]')){P=x.dataset.pg;document.body.classList.remove('sd');return render(1)}
 if(x=t.closest('[data-vw]')){V2=x.dataset.vw;return render()}
 if((x=t.closest('[data-t]'))&&Date.now()-LD>300){try{editT(x.dataset.t)}catch(er){alert('Görev açılamadı: '+er.message)}}});
$('#qf').onsubmit=e=>{e.preventDefault();const v=$('#q').value;$('#q').value='';P=='cal'?quick(v):addTask(v)};

/* ---- davet bağlantısı, içe aktarma, arama, teslim tarihi ---- */
const left=p=>{if(!p.due)return'';const ms=new Date(p.due+'T23:59')-new Date();if(ms<0)return' · süre doldu';return` · teslime ${Math.floor(ms/864e5)} gün ${Math.floor(ms%864e5/36e5)} sa`};
const INV=new URLSearchParams(location.search).get('davet');if(INV){localStorage.setItem('inv',INV);history.replaceState(null,'',location.pathname)}
const _ld=load;load=async function(){const iv=localStorage.getItem('inv');if(iv&&user){localStorage.removeItem('inv');const r=await sb.rpc('accept_invite',{mid:iv});r.error?alert(r.error.message):GO=r.data}await _ld()};
const _lg=login;login=function(){if(SH)return shareRender();_lg();$('#pw').insertAdjacentHTML('afterend','<input id="usr" placeholder="Kullanıcı adı (sadece hesap oluştururken)" autocapitalize="none" autocomplete="off">');if(localStorage.getItem('inv'))$('#app').insertAdjacentHTML('afterbegin','<p class="hint" style="margin-top:12vh">Daveti kabul etmek için giriş yap veya hesap oluştur. Plan hesabına otomatik eklenir.</p>')};
function share(id){const p=cur(),u=`${location.origin}${location.pathname}?davet=${id}`,x={title:'Plan daveti',text:`"${p.name}" planına davet edildin. Bağlantıyı aç, giriş yap veya hesap oluştur:`,url:u};
 navigator.share?navigator.share(x).catch(()=>{}):navigator.clipboard.writeText(u).then(()=>alert('Davet bağlantısı kopyalandı:\n'+u))}
function parseAI(tx,p){const ms=mem(p),out=[],cl=s=>s.replace(/\*\*|__|`/g,'').trim(),lc=s=>s.toLocaleLowerCase(TR);
 const find=s=>{s=lc(cl(s)).replace(/[:：#]+$/,'').trim();return ms.find(m=>{const n=lc(m.name);return s==n||s.startsWith(n+' ')||s.startsWith(n+'(')||s.startsWith(n+':')})};
 let who=null,last=null,ind=0;
 for(const raw of tx.split('\n')){if(!raw.trim())continue;
  if(raw.trim()[0]=='|'){const cs=raw.split('|').map(cl).filter(Boolean);if(/^[-: ]+$/.test(cs[0]))continue;const f=cs.map(find).find(Boolean),t=cs.find(c=>!find(c));if(f&&t&&!/^(görev|kişi|sorumlu)/i.test(t))out.push({title:t,assignee:f.email,subs:[]});continue}
  const m=raw.match(/^(\s*)([-*•]|\d+[.)])\s+(.*)$/);
  if(!m){const f=find(raw.replace(/^[#\s]+/,''));if(f){who=f.email;last=null}else if(/^\s*(#|\*\*)/.test(raw)){who=null;last=null}continue}
  const sp=m[1].replace(/\t/g,'  ').length,t=cl(m[3]);
  if(last&&sp>ind){last.subs.push(t.replace(/^\[[ xX]\]\s*/,''));continue}
  const hf=find(t);if(hf&&sp==0&&t.length<=hf.name.length+2){who=hf.email;last=null;continue}
  let a=who,title=t,x;
  if((x=t.match(/^([^:]{1,25}):\s+(.+)$/))&&find(x[1])){a=find(x[1]).email;title=x[2]}
  else if((x=t.match(/^(.+?)\s*[—–(]\s*([^—–()]+?)\)?\s*$/))&&find(x[2])){a=find(x[2]).email;title=x[1]}
  last={title,assignee:a,subs:[]};ind=sp;out.push(last)}
 return out}
function impSheet(){sheet(`<p class="hint">Gemini'a şunu yaz: "Görev dağılımını şu biçimde ver: ## Kişi adı, altında '- görev', onun altında girintili '  - alt görev'". Çıkan metni buraya yapıştır. Kişi adları plandaki adlarla aynı olmalı.</p><div class="card"><textarea id="ai" placeholder="Yapıştır…"></textarea></div><button class="big" data-pa="ip">Önizle</button>`)}
function impPrev(){const p=cur(),n=IMP.reduce((s,t)=>s+t.subs.length,0),un=IMP.filter(t=>!t.assignee).length;
 sheet(`<h2>${IMP.length} görev, ${n} alt görev${un?' · '+un+' atanmamış':''}</h2><div class="card">${IMP.slice(0,12).map(t=>`<div class="p"><div class="tt">${esc(t.title)}<small>${esc(t.assignee?nm(p,t.assignee):'Atanmamış')}${t.subs.length?' · '+t.subs.length+' alt görev':''}</small></div></div>`).join('')||'<div class="row"><small>Görev bulunamadı. Kişi adlarının plandakilerle aynı olduğunu kontrol et.</small></div>'}</div>${IMP.length?'<button class="big" data-pa="ii">İçe aktar</button>':''}<button class="ctr" data-pa="imp">Geri</button>`)}
async function doImp(){const p=cur();let pos=TK.filter(t=>t.project_id==p.id).length;const ts=[],ss=[];
 for(const x of IMP){const id=crypto.randomUUID();ts.push({id,project_id:p.id,title:x.title,status:'todo',assignee:x.assignee,pos:pos++});x.subs.forEach((t,k)=>ss.push({id:crypto.randomUUID(),task_id:id,project_id:p.id,title:t,done:false,pos:k}))}
 TK.push(...ts.map(t=>({...t,user_id:user.id})));SB.push(...ss);cacheP();close();render();
 err(await sb.from('tasks').insert(ts));if(ss.length)err(await sb.from('subtasks').insert(ss))}
function palette(){document.body.classList.remove('sd');sheet(`<div class="card"><input id="ck" placeholder="Plan veya görev ara…" autocomplete="off"></div><div class="card" id="cr"></div>`);$('#ck').focus();pal('')}
function pal(q){q=q.toLocaleLowerCase(TR);PAL=[{t:'Takvim',s:'Sayfa',g:'cal'},...PJ.map(p=>({t:p.name,s:'Plan',g:p.id})),...TK.map(t=>({t:t.title,s:(PJ.find(p=>p.id==t.project_id)||{}).name,g:t.project_id,k:t.id}))].filter(x=>x.t.toLocaleLowerCase(TR).includes(q)).slice(0,8);
 $('#cr').innerHTML=PAL.map((x,i)=>`<button class="row" data-pk="${i}">${esc(x.t)} <small>${esc(x.s||'')}</small></button>`).join('')||'<div class="row"><small>Sonuç yok</small></div>'}
const goPK=i=>{const x=PAL[i];if(!x)return;P=x.g;close();render(1);if(x.k)setTimeout(()=>editT(x.k),350)};
document.addEventListener('input',e=>{if(e.target.id=='ck')pal(e.target.value)});
document.addEventListener('keydown',e=>{if((e.ctrlKey||e.metaKey)&&e.key.toLowerCase()=='k'&&user){e.preventDefault();palette()}else if(e.key=='Enter'&&e.target.id=='ck')goPK(0)});
document.addEventListener('click',e=>{const x=e.target.closest('[data-pk]');if(x)goPK(+x.dataset.pk)});
const _pa=pact;
pact=async function(a,i){const p=cur();
 if(a=='am_old'){const id=crypto.randomUUID(),n=$('#in').value.trim(),e=$('#ie').value.trim().toLowerCase()||`davet-${id}@bekliyor.local`;if(!n&&e.endsWith('@bekliyor.local'))return alert('Ad veya e-posta yaz.');
  MB.push({id,project_id:P,email:e,name:n||e.split('@')[0],role:'member'});cacheP();share(id);sb.from('project_members').insert({id,project_id:P,email:e,name:n||e.split('@')[0]}).then(r=>{err(r);kisiler();render()})}
 else if(a=='am')addFromInput()
 else if(a=='lk')share(i)
 else if(a=='sd'){p.due=$('#pd').value||null;cacheP();close();render();sb.from('projects').update({due:p.due}).eq('id',p.id).then(err)}
 else if(a=='imp')impSheet()
 else if(a=='ip'){IMP=parseAI($('#ai').value,p);impPrev()}
 else if(a=='ii')await doImp()
 else if(a=='ck')palette()
 else return _pa(a,i)};

/* ---- kişi ekleme: otomatik tamamlama, bağlantısız ---- */
let SU=[],sut=null,MSG='';
async function addMem(e,n){const p=cur();if(mem(p).some(m=>m.email==e))return alert('Bu kişi zaten planda.');
 const m={id:crypto.randomUUID(),project_id:p.id,email:e,name:n};MB.push({...m,role:'member'});cacheP();render();
 const r=await sb.from('project_members').insert(m);
 if(r.error){MB=MB.filter(x=>x.id!=m.id);cacheP();render();return alert(r.error.message)}
 const f=await sb.rpc('find_users',{q:e});
 MSG=f.data&&f.data.some(u=>u.email==e)?`${n} eklendi, plan hesabında göründü.`:`${n} eklendi. Bu e-postayla henüz hesap yok, hesap açınca plan kendiliğinden gelir.`;
 kisiler();MSG='';render()}
function addFromInput(){const raw=$('#in').value.trim().toLowerCase();if(!raw.includes('@'))return alert('Listeden bir kişi seç ya da tam e-posta yaz.');addMem(raw,raw.split('@')[0])}
document.addEventListener('input',e=>{if(e.target.id!='in')return;clearTimeout(sut);const q=e.target.value.trim();
 if(q.length<2){$('#sg').innerHTML='';return}
 sut=setTimeout(async()=>{const r=await sb.rpc('find_users',{q});SU=(r.data||[]).filter(u=>!mem(cur()).some(m=>m.email==u.email));
  $('#sg').innerHTML=SU.map((u,i)=>`<button class="row" data-su="${i}">${esc(u.name)} <small>${esc(u.email)}</small></button>`).join('')||'<div class="row"><small>Kayıtlı kullanıcı bulunamadı. Tam e-posta yazıp Ekle\'ye basabilirsin.</small></div>'},250)});
document.addEventListener('click',e=>{const x=e.target.closest('[data-su]');if(x)addMem(SU[+x.dataset.su].email,SU[+x.dataset.su].name)});

/* ---- kullanıcı adı: kayıtta seçilir, ayarlardan değişir ---- */
const _act=act;
act=async function(a,i){
 if(a=='set'){const r=await sb.rpc('my_username');
  sheet(`<p class="hint">${esc(user.email)}</p><h2>Kullanıcı adı</h2><div class="card"><input id="un" value="${esc(r.data||'')}" placeholder="kullanıcı adı" autocapitalize="none" autocomplete="off"></div><button class="big" data-a="un">Kaydet</button><div class="card" style="margin-top:16px"><button class="row" data-pa="look">Görünüm</button><button class="row" data-pa="gift">Zaman hediye et</button><button class="row" data-pa="room">Birlikte odaklan</button><button class="row" data-pa="tpl">Şablonlarım ve paylaşım</button><button class="row" data-pa="nfs">Bildirim ayarları</button><button class="row" data-pa="icsin">Takvimden içe aktar (.ics)</button><button class="row" data-pa="shr">Paylaş ve abone ol</button><button class="row" data-pa="rt">Rutin günler</button><button class="row" data-pa="bulk">Toplu ekle</button><button class="row" data-pa="trs">Silinenler</button><button class="row" data-pa="khp">Kısayollar</button><button class="row" data-pa="ics">Takvime aktar (.ics)</button><button class="row" data-a="push">Bildirimleri aç</button><button class="row red" data-a="logout">Çıkış yap</button></div>`)}
 else if(a=='un'){const r=await sb.rpc('set_username',{u:$('#un').value.trim()});if(r.error)alert(r.error.message);else{close();alert('Kullanıcı adın kaydedildi.')}}
 else if(a=='up'){const u=($('#usr')?.value||'').trim().toLowerCase();if(!/^[a-z0-9_.]{3,20}$/.test(u))return alert('Kullanıcı adı 3-20 karakter olmalı: harf, rakam, _ ve .');
  const f=await sb.rpc('username_free',{u});if(!f.data)return alert('Bu kullanıcı adı alınmış, başka bir tane dene.');
  const {data,error}=await sb.auth.signUp({email:$('#em').value.trim(),password:$('#pw').value,options:{data:{username:u}}});
  if(error)alert(error.message);else if(data.session)location.reload();else alert('E-postandaki bağlantıyla hesabı onayla, sonra giriş yap.')}
 else return _act(a,i)};

/* ---- benim görevlerim, bitiş tarihi, yorumlar, belgeler ---- */
const fmtD=d=>{const x=dt(d);return x.getDate()+' '+AY[x.getMonth()].slice(0,3)};
const myRow=x=>{const pr=PJ.find(p=>p.id==x.project_id)||{};return `<div class="p" data-t="${x.id}"><span class="ck" data-tk="${x.id}"></span><div class="tt">${esc(x.title)}<small>${esc(pr.name||'')}${x.due?' · '+fmtD(x.due):''}</small></div></div>`};
function myRender(){const t=TODAY(),wk=ymd(add(new Date(),7)),mine=TK.filter(x=>x.assignee==ME()&&x.status!='done');
 const g=[['Gecikenler',x=>x.due&&x.due<t],['Bugün',x=>x.due==t],['Bu hafta',x=>x.due>t&&x.due<=wk],['Sonra',x=>!x.due||x.due>wk]];
 $('#app').innerHTML=`<nav><span><button class="mb" data-pa="menu">☰</button></span><span></span></nav><h1>Benim görevlerim<small>${mine.length} açık görev</small></h1>`+g.map(([n,f])=>{const a=mine.filter(f).sort((x,y)=>(x.due||'9').localeCompare(y.due||'9'));return a.length?`<h2>${n}</h2><div class="card">${a.map(myRow).join('')}</div>`:''}).join('')+(mine.length?'':'<p class="hint">Sana atanmış açık görev yok.</p>')}
const _vd=vDay;vDay=function(){const ds=ymd(V.d),a=TK.filter(t=>t.due==ds&&t.status!='done'&&(t.assignee==ME()||(!t.assignee&&PJ.some(p=>p.id==t.project_id&&own(p)))));
 return _vd()+(a.length?`<h2>Planlardan</h2><div class="card">${a.map(myRow).join('')}</div>`:'')};
const docsHtml=(pid,tid)=>`<div class="card">${DOC.filter(d=>d.project_id==pid&&(d.task_id||null)==(tid||null)).map(d=>`<div class="p"><div class="tt" data-dl="${d.id}">📎 ${esc(d.name)}</div><button data-dd="${d.id}">✕</button></div>`).join('')}<label class="row" style="color:var(--ac);cursor:pointer">+ Dosya ekle<input type="file" id="fu" data-pid="${pid}" data-tid="${tid||''}" hidden></label></div>`;
document.addEventListener('change',async e=>{const f=e.target.files&&e.target.files[0];if(e.target.id!='fu'||!f)return;const pid=e.target.dataset.pid,tid=e.target.dataset.tid||null,path=`${pid}/${crypto.randomUUID()}-${f.name.replace(/[^\w.\-]/g,'_')}`;
 const u=await sb.storage.from('docs').upload(path,f);if(u.error)return alert(u.error.message);
 const d={id:crypto.randomUUID(),project_id:pid,task_id:tid,name:f.name,path,size:f.size};DOC.push(d);const r=await sb.from('docs').insert(d);if(r.error)alert(r.error.message);tid?editT(tid):kisiler()});
document.addEventListener('click',async e=>{let x;
 if(x=e.target.closest('[data-dl]')){const d=DOC.find(y=>y.id==x.dataset.dl),w=window.open('','_blank'),r=await sb.storage.from('docs').createSignedUrl(d.path,300);if(r.error){w&&w.close();alert(r.error.message)}else if(w)w.location=r.data.signedUrl;else location.href=r.data.signedUrl}
 else if(x=e.target.closest('[data-dd]')){const d=DOC.find(y=>y.id==x.dataset.dd);if(!confirm('Belge silinsin mi?'))return;DOC=DOC.filter(y=>y.id!=d.id);sb.storage.from('docs').remove([d.path]);sb.from('docs').delete().eq('id',d.id).then(err);d.task_id?editT(d.task_id):kisiler()}});
document.addEventListener('keydown',e=>{if(e.key!='Enter'||e.target.id!='nc')return;const v=e.target.value.trim();if(!v)return;const t=TK.find(x=>x.id==ET),me=(MB.find(m=>m.project_id==t.project_id&&m.email==ME())||{}).name||ME().split('@')[0];
 const c={id:crypto.randomUUID(),task_id:ET,project_id:t.project_id,author:me,body:v};COM.push(c);editT(ET);sb.from('comments').insert(c).then(err)});

/* ---- roller, akış, notlar, oylama, dengeleyici, arşiv, .ics, ses ---- */
const myName=pid=>(MB.find(m=>m.project_id==pid&&m.email==ME())||{}).name||ME().split('@')[0];
const _ds=drawSide;drawSide=function(){_ds();document.querySelectorAll('#side [data-pg]').forEach(b=>{const p=PJ.find(x=>x.id==b.dataset.pg);if(p&&p.archived)b.remove()});
 const a=PJ.filter(p=>p.archived);if(a.length)document.querySelector('#side [data-pa=np]').insertAdjacentHTML('beforebegin',`<button class="si" data-pa="arc" style="color:var(--l2)">Arşiv (${a.length}) ${ARC?'▾':'▸'}</button>`+(ARC?a.map(p=>`<button class="si${P==p.id?' on':''}" data-pg="${p.id}"><i style="background:${p.color}"></i><span>${esc(p.name)}</span></button>`).join(''):''))};
const dstr=s=>new Date(s).toLocaleString('tr',{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const akisH=p=>`<div class="card">${ACT.filter(a=>a.project_id==p.id).sort((a,b)=>b.id-a.id).slice(0,40).map(a=>`<div class="p"><div class="tt"><b>${esc(a.actor)}</b> ${esc(a.text)}<small>${dstr(a.created_at)}</small></div></div>`).join('')||'<div class="row"><small>Henüz hareket yok</small></div>'}</div>`;
const notH=p=>{const t=TODAY(),me=NOT.find(n=>n.project_id==p.id&&n.user_id==user.id&&n.day==t)||{},all=NOT.filter(n=>n.project_id==p.id).sort((a,b)=>a.day<b.day?1:-1).slice(0,30);
 return `<h2>Bugünkü notun</h2><div class="card"><input id="n1" placeholder="Ne yaptım" value="${esc(me.did||'')}"><input id="n2" placeholder="Ne yapacağım" value="${esc(me.will||'')}"><input id="n3" placeholder="Neye takıldım" value="${esc(me.block||'')}"></div><button class="big" data-pa="nsv">Kaydet</button><h2>Ekip notları</h2><div class="card">${all.map(n=>`<div class="p"><div class="tt"><b>${esc(n.author)}</b> · ${fmtD(n.day)}<small>${[n.did&&'Yaptı: '+esc(n.did),n.will&&'Yapacak: '+esc(n.will),n.block&&'Takıldı: '+esc(n.block)].filter(Boolean).join(' · ')}</small></div></div>`).join('')||'<div class="row"><small>Henüz not yok</small></div>'}</div>`};
const oyH=p=>`<div class="card">${POL.filter(q=>q.project_id==p.id).map(q=>{const v=VOT.filter(x=>x.poll_id==q.id),my=v.find(x=>x.user_id==user.id);return `<div class="row"><b>${esc(q.question)}</b></div>${q.options.map((o,i)=>{const n=v.filter(x=>x.opt==i).length;return `<button class="row${my&&my.opt==i?' on':''}" data-vt="${q.id}:${i}">${esc(o)} <small>${n} oy${v.length?' · %'+Math.round(n/v.length*100):''}</small></button>`}).join('')}`}).join('')||'<div class="row"><small>Henüz oylama yok</small></div>'}</div>${own(p)?'<button class="big" data-pa="np2">Yeni oylama</button>':''}`;
function balHtml(p){const ms=mem(p).map(m=>[m,TK.filter(t=>t.project_id==p.id&&t.assignee==m.email&&t.status!='done').length]).sort((a,b)=>b[1]-a[1]);if(ms.length<2)return'';
 const hi=ms[0],lo=ms[ms.length-1];if(hi[1]-lo[1]<3)return'';
 return `<div class="card"><div class="p"><div class="tt">⚖️ ${esc(hi[0].name)}'de ${hi[1]} açık görev var, ${esc(lo[0].name)}'de ${lo[1]}<small>Bir görevi dengelemek ister misin?</small></div>${own(p)?`<button data-pa="bal" data-i="${hi[0].email}|${lo[0].email}">Dengele</button>`:''}</div></div>`}
const _pr=planRender;planRender=function(p){_pr(p);const sg=$('.seg');
 sg.insertAdjacentHTML('beforeend',[['akis','Akış'],['not','Notlar'],['oy','Oylar']].map(([k,n])=>`<button data-vw="${k}">${n}</button>`).join(''));
 sg.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.vw==V2));
 if(V2=='kisi')$('.cols').insertAdjacentHTML('beforebegin',balHtml(p));
 const x={akis:akisH,not:notH,oy:oyH}[V2];if(x)$('.cols').outerHTML=x(p)};
function ics(){const L=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Plan//TR'],d8=s=>s.replace(/-/g,''),st='DTSTAMP:'+new Date().toISOString().replace(/[-:.]/g,'').slice(0,15)+'Z';
 plans.filter(p=>!p.done).forEach(p=>L.push('BEGIN:VEVENT','UID:'+p.id,st,p.time?`DTSTART:${d8(p.day)}T${p.time.replace(':','')}00`:`DTSTART;VALUE=DATE:${d8(p.day)}`,'SUMMARY:'+p.title,'END:VEVENT'));
 TK.filter(t=>t.due&&t.assignee==ME()&&t.status!='done').forEach(t=>L.push('BEGIN:VEVENT','UID:'+t.id,st,`DTSTART;VALUE=DATE:${d8(t.due)}`,'SUMMARY:'+t.title,'END:VEVENT'));
 L.push('END:VCALENDAR');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([L.join('\r\n')],{type:'text/calendar'}));a.download='plan.ics';a.click()}
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
if(SR)$('#qf').insertAdjacentHTML('afterbegin','<button type="button" id="mic" aria-label="Sesle ekle">🎤</button>');
document.addEventListener('click',e=>{
 if(e.target.closest('#mic')){const R=new SR();R.lang='tr-TR';R.onresult=ev=>{$('#q').value=ev.results[0][0].transcript;$('#q').focus()};R.start();return}
 const x=e.target.closest('[data-vt]');if(!x)return;const [id,o]=x.dataset.vt.split(':');
 VOT=VOT.filter(v=>!(v.poll_id==id&&v.user_id==user.id));VOT.push({poll_id:id,user_id:user.id,opt:+o});render();
 sb.from('votes').upsert({poll_id:id,opt:+o,user_id:user.id},{onConflict:'poll_id,user_id'}).then(err)});
const _pb=pact;
pact=async function(a,i){const p=cur();
 if(a=='rl'){const m=MB.find(x=>x.id==i);m.role=m.role=='member'?'editor':m.role=='editor'?'viewer':'member';cacheP();kisiler();render();sb.from('project_members').update({role:m.role}).eq('id',i).then(err)}
 else if(a=='ar'){p.archived=!p.archived;cacheP();close();P='cal';render(1);sb.from('projects').update({archived:p.archived}).eq('id',p.id).then(err)}
 else if(a=='arc'){ARC=!ARC;drawSide()}
 else if(a=='bal'){const [x,y]=i.split('|'),t=TK.filter(k=>k.project_id==P&&k.assignee==x&&k.status!='done').sort((m,n)=>n.pos-m.pos)[0];if(t){t.assignee=y;cacheP();render();sb.from('tasks').update({assignee:y}).eq('id',t.id).then(err)}}
 else if(a=='nsv'){const t=TODAY(),r={project_id:P,user_id:user.id,author:myName(P),day:t,did:$('#n1').value.trim(),will:$('#n2').value.trim(),block:$('#n3').value.trim()};
  NOT=NOT.filter(n=>!(n.project_id==P&&n.user_id==user.id&&n.day==t));NOT.push(r);render();sb.from('notes').upsert(r,{onConflict:'project_id,user_id,day'}).then(err)}
 else if(a=='np2')sheet('<div class="card"><input id="pq" placeholder="Soru"><textarea id="po" placeholder="Seçenekler, her satıra bir tane"></textarea></div><button class="big" data-pa="mkp">Oluştur</button>')
 else if(a=='mkp'){const q=$('#pq').value.trim(),o=$('#po').value.split('\n').map(s=>s.trim()).filter(Boolean);if(!q||o.length<2)return alert('Soru ve en az 2 seçenek yaz.');
  const r={id:crypto.randomUUID(),project_id:P,question:q,options:o};POL.push(r);close();render();sb.from('polls').insert(r).then(err)}
 else if(a=='ics')ics()
 else return _pb(a,i)};

/* ---- bağımlılık, tekrar, şablon, PDF özeti ---- */
const blk=t=>{const b=t.blocked_by&&TK.find(x=>x.id==t.blocked_by);return b&&b.status!='done'?b:null};
const tplList=n=>TPL[n]||(TPLS.find(t=>t.name==n)||{tasks:[]}).tasks;
function pdf(){const p=cur(),ts=TK.filter(t=>t.project_id==p.id),pc=Math.round(avg(ts)*100),ms=mem(p);
 const body=[...ms.map(m=>[m.name,m.email]),['Atanmamış','']].map(([n,e])=>{const a=ts.filter(t=>e?t.assignee==e:!ms.some(m=>m.email==t.assignee));if(!a.length)return'';
  return `<h2>${esc(n)} <small>${a.filter(t=>t.status=='done').length}/${a.length}</small></h2><ul>${a.map(t=>`<li>${t.status=='done'?'☑':'☐'} ${esc(t.title)}${t.due?' <i>('+fmtD(t.due)+')</i>':''}${SB.filter(s=>s.task_id==t.id).map(s=>`<div class="s">${s.done?'☑':'☐'} ${esc(s.title)}</div>`).join('')}</li>`).join('')}</ul>`}).join('');
 const w=window.open('','_blank');if(!w)return alert('Açılır pencereye izin ver.');
 w.document.write(`<html><head><meta charset="utf-8"><title>${esc(p.name)}</title><style>body{font:14px -apple-system,Segoe UI,sans-serif;max-width:720px;margin:24px auto;padding:0 16px}h1{margin:0}h2{font-size:16px;border-bottom:1px solid #ccc;padding-bottom:4px;margin-top:20px}small{color:#666;font-weight:400}ul{list-style:none;padding:0}li{margin:6px 0}.s{margin-left:22px;color:#444}</style></head><body><h1>${esc(p.name)}</h1><p>${new Date().toLocaleDateString('tr')} · %${pc} tamamlandı · ${ts.filter(t=>t.status=='done').length}/${ts.length} görev${left(p)}</p>${body}</body></html>`);
 w.document.close();w.focus();setTimeout(()=>w.print(),300)}
const _pc=pact;
pact=async function(a,i){const p=cur();
 if(a=='pdf')pdf();
 else if(a=='ts'){const n=prompt('Şablon adı?',p.name);if(!n)return;const r={id:crypto.randomUUID(),name:n.trim(),tasks:TK.filter(t=>t.project_id==p.id).sort((x,y)=>x.pos-y.pos).map(t=>t.title)};TPLS.push(r);sb.from('templates').insert(r).then(x=>{err(x);if(!x.error)alert('Şablon kaydedildi, yeni plan açarken görünecek.')})}
 else return _pc(a,i)};

/* ---- hafta sayfası, bugün şeritleri, blok rafı ---- */
let WSL=null,WK='',LD=0;
const by=(a,b)=>((a.pos||0)-(b.pos||0))||(a.time||'99').localeCompare(b.time||'99');
const stOf=p=>p.status||(p.done?'done':'todo');
const sp=p=>(p.spent||0)+(stOf(p)=='doing'&&p.started_at?Math.round((Date.now()-new Date(p.started_at))/6e4):0);
function setStatus(p,s){if(s=='done'&&!p.done)snd('done');if(stOf(p)=='doing'&&p.started_at){p.spent=(p.spent||0)+Math.round((Date.now()-new Date(p.started_at))/6e4);p.started_at=null}
 if(s=='doing')p.started_at=new Date().toISOString();p.status=s;p.done=s=='done'}
const _sv=save;save=async function(p){pushUndo();if(!p.kind)p.kind=p.time?'plan':'task';hashArea(p);if(p.done&&p.status!='done')setStatus(p,'done');else if(!p.done&&p.status=='done')p.status='todo';spawn(p);return _sv(p)};
const pc=p=>{const s=stOf(p),m=sp(p);return `<div class="pc${p.done?' done':''}${p.kind=='note'?' nt':''}" data-id="${p.id}" style="--ac2:${AC[p.area]||'transparent'};--cv:${p.cover||'transparent'}"${p.cover?' data-cv="1"':''}>${p.area?`<span class="ab">${p.area[0]}</span>`:''}${p.kind=='note'?'<span>📝</span>':`<span class="dt ${s}" data-st="${p.id}"></span>`}<div class="tt">${esc(p.title)}<small>${[p.time,p.est?'~'+p.est+' dk':'',p.who?'👤 '+esc(p.who):'',p.goal_id?'🎯 '+esc((plans.find(g=>g.id==p.goal_id)||{}).title||''):'',m?m+' dk':'',(p.kind=='list'||p.kind=='goal')?lp(p):'',p.kind=='note'&&p.body?esc(p.body.slice(0,40)):''].filter(Boolean).join(' · ')}</small></div>${p.icon?`<span class="stk">${p.icon}</span>`:''}${p.day?'':`<button class="nx" data-bf="${p.id}" aria-label="Boşluk bul">⌖</button>`}<button class="nx" data-nx="${p.id}" aria-label="Yarına at">→</button></div>`};
const dueBand=()=>{const ds=ymd(V.d),a=TK.filter(t=>t.due==ds&&t.status!='done'&&(t.assignee==ME()||(!t.assignee&&PJ.some(p=>p.id==t.project_id&&own(p)))));return a.length?`<h2>Planlardan</h2><div class="card">${a.map(myRow).join('')}</div>`:''};
vWeek=function(){const s=mon(V.d),e=add(s,6),t=TODAY(),sh=d=>AY[d.getMonth()].slice(0,3);if(WK!=ymd(s)){WK=ymd(s);WSL=null}
 let h=`<h1>${s.getDate()} ${sh(s)} – ${e.getDate()} ${sh(e)}</h1><div class="wk7">`,mins=0;
 for(let i=0;i<7;i++){const d=add(s,i),ds=ymd(d),a=plans.filter(p=>p.day===ds&&isCard(p)&&fltOk(p)).sort(by),w=ld(ds);a.forEach(p=>mins+=sp(p));
  h+=`<div class="wc${ds===t?' t':''}"><div class="wh" data-g="day:${ds}"><b>${GS[d.getDay()]}</b> ${d.getDate()}</div><div class="m${w>=7?' hot':''}"><i style="width:${Math.min(100,w*12.5)}%"></i></div><div class="wl" data-d="${ds}">${a.map(pc).join('')}</div></div>`}
 return h+`</div><h2>Havuz · tarihsiz işler <span class="chip" data-pa="deck">Ayıkla</span></h2><div class="wl pool" data-d="">${plans.filter(p=>!p.day&&!p.done).sort(by).map(pc).join('')}</div>`+(mins?`<p class="hint">Bu hafta ${Math.floor(mins/60)} sa ${mins%60} dk odaklandın.</p>`:'')};
vDay=function(){const ds=ymd(V.d),t=TODAY(),a=plans.filter(p=>p.day===ds&&isCard(p)&&fltOk(p)).sort(by),tm=a.filter(p=>p.time&&p.kind!='note');
 let h=`<h1>${V.d.getDate()} ${AY[V.d.getMonth()]}<small>${GN[V.d.getDay()]}</small></h1>`;
 if(tm.length)h+=`<div class="strip">${tm.map(p=>`<span class="chip${p.done?' done':''}" data-id="${p.id}">${p.time} ${esc(p.title)}</span>`).join('')}</div>`;
 h+=`<!--L--><div class="lanes">${[['todo','Yapılacak'],['doing','Yapılıyor'],['done','Yapıldı']].map(([s,n])=>{const l=a.filter(p=>stOf(p)==s);return `<div class="ln-w st-${s}"><h3>${n}<small>${s=='doing'?l.length+'/3':l.length}</small></h3><div class="ln" data-s="${s}">${l.map(pc).join('')}</div></div>`}).join('')}</div><!--/L-->`;
 const rest=a.filter(p=>!p.done).length;if(rest&&ds>=t)h+=`<button class="big" data-pa="roll" data-i="${ds}">Kalanları yarına kaydır (${rest})</button>`;
 if(ds===t){const s=plans.filter(p=>p.day&&p.day<t&&!p.done&&isCard(p));if(s.length)h+=`<h2>Kayanlar</h2><div class="card slid">${s.map(row).join('')}</div>`}
 return h+dueBand()+(a.length?'':'<p class="hint">☕ Bugün bomboş, ne güzel. İstersen raftan bir taş sürükle.</p>')};
function dropPlan(e,mode){const id=e.item.dataset.id;if(!id)return;pushUndo();LM=id;const p=plans.find(x=>x.id==id),ch=new Set([p]);
 if(mode=='w'){const od=p.day;p.day=e.to.dataset.d||null;if(od&&p.day&&p.day>od&&!p.done)p.moved=(p.moved||0)+1}
 else if(mode=='b'){p.band=e.to.dataset.b||null;if(p.time&&bandOf(p)!=(p.band||''))p.time=null}
 else if(mode=='t'){p.time=e.to.dataset.h+':00';if(p.kind=='task')p.kind='plan'}
 else{const s=e.to.dataset.s;if(s=='doing'&&plans.filter(x=>x.day==p.day&&x.status=='doing'&&x.id!=p.id).length>=3&&!confirm('Yapılıyor şeridinde 3 iş var. Yine de eklensin mi?')){setTimeout(render,0);return}setStatus(p,s)}
 for(const l of new Set([e.to,e.from]))[...l.children].forEach((el,i)=>{const x=plans.find(y=>y.id==el.dataset.id);if(x){x.pos=i;ch.add(x)}});
 ch.forEach(x=>{x.remind_at=remind(x);x.notified=false});cache();setTimeout(render,0);sb.from('plans').upsert([...ch]).then(r=>r.error&&offq([...ch],r.error))}
function tileAdd(e){const k=e.item.dataset.tile;if(!k)return;e.item.remove();newItem(k,e.to.dataset.d!==undefined?e.to.dataset.d:ymd(V.d),e.to.dataset.s||'todo')}
function newItem(k,d,s){sheet(`<h2>${{plan:'Yeni plan',task:'Yeni görev',note:'Yeni not'}[k]}</h2><div class="card"><input id="ni" placeholder="Başlık">${k=='plan'||k=='remind'?'<input id="nt" type="time">'+rmSel({}):''}${k=='plan'||k=='task'?rpSel({}):''}${k=='plan'||k=='task'||k=='list'?areaSel()+iconSel({})+estSel({})+goalSel({})+coverSel({}):''}${k=='note'?'<textarea id="nb" placeholder="Yaz…"></textarea>':''}<input id="nd" type="date" value="${d||''}">${qdChips('#nd')}</div><button class="big" data-pa="nk" data-i="${k}|${s}">Ekle</button>`);$('#ni').focus()}
function roll(ds){pushUndo();const nx=ymd(add(dt(ds),1)),a=plans.filter(p=>p.day==ds&&!p.done&&isCard(p));a.forEach(p=>{if(stOf(p)=='doing')setStatus(p,'todo');p.moved=(p.moved||0)+1;p.day=nx;p.remind_at=remind(p);p.notified=false});cache();render();sb.from('plans').upsert(a).then(r=>r.error&&offq(a,r.error))}
function cyc(id){pushUndo();LM=id;const p=plans.find(x=>x.id==id),s={todo:'doing',doing:'done',done:'todo'}[stOf(p)];
 if(s=='doing'&&plans.filter(x=>x.day==p.day&&x.status=='doing'&&x.id!=p.id).length>=3&&!confirm('Yapılıyor şeridinde 3 iş var. Yine de eklensin mi?'))return;setStatus(p,s);save(p)}
function nxt(id){pushUndo();const p=plans.find(x=>x.id==id);p.day=ymd(add(dt(p.day||TODAY()),1));p.moved=(p.moved||0)+1;if(stOf(p)=='doing')setStatus(p,'todo');save(p)}
function afterCal(){badge();polish();addCols();const w=$('.wk7');if(w){const t=$('.wc.t');w.scrollLeft=WSL!=null?WSL:t?t.offsetLeft-(w.clientWidth-t.clientWidth)/2:0}
 }
$('#bar').insertAdjacentHTML('afterbegin','<div id="dock"><button class="tile" data-tile="plan">🕒<small>Plan</small></button><button class="tile" data-tile="task">☑️<small>Görev</small></button><button class="tile" data-tile="note">📝<small>Not</small></button><button class="tile" data-tile="list">📋<small>Liste</small></button><button class="tile" data-tile="goal">🎯<small>Hedef</small></button><button class="tile" data-tile="season">🌤️<small>Dönem</small></button><button class="tile" data-tile="habit">🔁<small>Alışkanlık</small></button><button class="tile" data-tile="remind">🔔<small>Hatırlat</small></button><button class="tile" data-tile="bday">🎂<small>Doğum günü</small></button><button class="tile" data-tile="anniv">💞<small>Yıldönümü</small></button></div>');

document.addEventListener('scroll',e=>{if(e.target.classList&&e.target.classList.contains('wk7'))WSL=e.target.scrollLeft},true);
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-st]')){e.stopImmediatePropagation();cyc(x.dataset.st)}
 else if(x=t.closest('[data-nx]')){e.stopImmediatePropagation();snoozeSheet(x.dataset.nx)}
 else if(x=t.closest('[data-tile]')){if(Date.now()-LD>300)newItem(x.dataset.tile,V.l=='day'?ymd(V.d):TODAY(),'todo')}},true);
const _pn=pact;
pact=async function(a,i){
 if(a=='nk'){const [k,s]=i.split('|'),r={id:crypto.randomUUID(),title:$('#ni').value.trim(),day:$('#nd').value||null,time:k=='plan'||k=='remind'?($('#nt').value||null):null,weight:1,done:s=='done',status:s,kind:k,body:k=='note'?($('#nb').value.trim()||null):null,pos:9999};if(!r.title)return;close();save(r)}
 else if(a=='roll'){roll(i);close()}
 else return _pn(a,i)};

/* ---- tek ekle paleti, liste, hedef, dönem ---- */
const isCard=p=>!['season','goal','habit','bday','anniv'].includes(p.kind);
const ICON={plan:'🕒',task:'☑️',list:'📋',note:'📝',goal:'🎯',season:'🌤️'},NAME={plan:'Plan',task:'Görev',list:'Liste',note:'Not',goal:'Hedef',season:'Dönem'};
const ORDER={year:['season','goal','plan','task','list','note'],month:['goal','plan','season','task','list','note'],week:['task','plan','list','goal','note','season'],day:['plan','task','note','list','goal','season']};
let LID=null;
const lp=p=>{const l=(p.body||'').split('\n').filter(Boolean);return l.length?l.filter(x=>x[1]=='x').length+'/'+l.length:''};
function addPal(){document.body.classList.remove('sd');sheet(`<div class="card"><input id="pi" placeholder="Ne planlıyorsun?" enterkeyhint="done" autocomplete="off"></div><div id="pv2"></div><div class="grid">${ORDER[V.l].map(k=>`<button class="tl" data-tp2="${k}">${ico(KI[k],26)}<small>${NAME[k]}</small></button>`).join('')}</div>`);$('#pi').focus()}
function newItem(k,d,s,t=''){const N={plan:'Yeni plan',task:'Yeni görev',list:'Yeni liste',note:'Yeni not',goal:'Yeni hedef',season:'Yeni dönem',habit:'Yeni alışkanlık',remind:'Yeni hatırlatma',bday:'Yeni doğum günü',anniv:'Yeni yıldönümü'};
 sheet(`<h2>${N[k]}</h2><div class="card"><input id="ni" placeholder="Başlık" value="${esc(t)}">${k=='plan'||k=='remind'?'<input id="nt" type="time">'+rmSel({}):''}${k=='plan'||k=='task'?rpSel({}):''}${k=='plan'||k=='task'||k=='list'?areaSel()+iconSel({})+estSel({})+goalSel({})+coverSel({}):''}${k=='goal'?`<select id="ns"><option value="week">Haftalık hedef</option><option value="month"${V.l=='month'?' selected':''}>Aylık hedef</option><option value="year"${V.l=='year'?' selected':''}>Yıllık hedef</option></select>`:''}${k=='season'?`<select id="nc">${COL.map((c,i)=>`<option value="${c}">Renk ${i+1}</option>`).join('')}</select>`:''}${k=='note'?'<textarea id="nb" placeholder="Yaz…"></textarea>':''}${k=='list'||k=='goal'?`<textarea id="nb" placeholder="${k=='goal'?'Adımlar, her satıra bir tane':'Maddeler, her satıra bir tane'}"></textarea>`:''}<input id="nd" type="date" value="${d||''}">${qdChips('#nd')}${k=='season'?`<input id="ne" type="date" value="${ymd(add(dt(d||TODAY()),6))}">`:''}</div><button class="big" data-pa="nk" data-i="${k}|${s}">Ekle</button>`);$('#ni').focus()}
function listSheet(id){LID=id;const p=plans.find(x=>x.id==id);
 if(['season','bday','anniv'].includes(p.kind))return sheet(`<h2>${esc(p.title)}</h2><p class="hint">${p.kind=='season'?fmtD(p.day)+' – '+fmtD(p.end_day||p.day):fmtD(p.day)+' · her yıl'}</p><div class="card"><button class="row red" data-pa="pdl" data-i="${id}">Sil</button></div>`);
 const ls=(p.body||'').split('\n').filter(Boolean);
 sheet(`<h2>${esc(p.title)}</h2><div class="card">${ls.map((l,i)=>`<div class="p${l[1]=='x'?' done':''}"><span class="ck" data-li="${id}:${i}"></span><div class="tt">${esc(l.slice(4))}</div><button data-ld="${id}:${i}">✕</button></div>`).join('')}<input id="nl" placeholder="${p.kind=='goal'?'Adım':'Madde'} ekle, Enter"></div>${p.kind=='goal'?linkedHtml(p):''}<div class="card"><button class="row red" data-pa="pdl" data-i="${id}">Sil</button></div>`)}
function lineOp(ref,op){const [id,i]=ref.split(':'),p=plans.find(x=>x.id==id),l=(p.body||'').split('\n').filter(Boolean);
 if(op=='t')l[i]=(l[i][1]=='x'?'[ ] ':'[x] ')+l[i].slice(4);else l.splice(+i,1);p.body=l.join('\n')||null;save(p);listSheet(id)}
const sInRange=(a,b)=>plans.filter(p=>p.kind=='season'&&p.day<=b&&(p.end_day||p.day)>=a);
const sChips=(a,b)=>{const s=sInRange(a,b);return s.length?`<div class="strip">${s.map(p=>`<span class="chip" style="background:${p.color||'#0a84ff'}30;color:${p.color||'#0a84ff'}" data-id="${p.id}">${esc(p.title)} · ${fmtD(p.day)}–${fmtD(p.end_day||p.day)}</span>`).join('')}</div>`:''};
const sameP=(d,ds,sc)=>sc=='year'?d.slice(0,4)==ds.slice(0,4):sc=='month'?d.slice(0,7)==ds.slice(0,7):ymd(mon(dt(d)))==ymd(mon(dt(ds)));
const gBand=(sc,ds)=>{const a=plans.filter(p=>p.kind=='goal'&&p.day&&(p.props||{}).scope==sc&&sameP(p.day,ds,sc));
 return a.length?`<h2>Hedefler</h2><div class="card">${a.map(g=>{const {n,t,s,k}=gp(g),q=t?Math.round(n/t*100):0;return `<div class="p" data-id="${g.id}"><span class="rg" style="--p:${q}"><b>${q}</b></span><div class="tt">${esc(g.title)}<small>${n}/${t} · ${s} adım, ${k} plan</small></div></div>`}).join('')}</div>`:''};
const _vy=vYear,_vm=vMonth,_vw=vWeek,_vdy=vDay;
vYear=function(){const y=V.d.getFullYear();const h=_vy().replace(/(<i class="dot[^"]*" style="[^"]*)(" data-g="day:(\d{4}-\d{2}-\d{2})")/g,(m,a,b,d)=>{const s=sInRange(d,d)[0];return a+(s?`;box-shadow:0 0 0 2px ${s.color||'#0a84ff'}`:'')+b});
 return h.replace('</h1>','</h1>'+sChips(y+'-01-01',y+'-12-31')+gBand('year',ymd(V.d)))};
vMonth=function(){const y=V.d.getFullYear(),m=V.d.getMonth(),a=`${y}-${p2(m+1)}-01`,b=`${y}-${p2(m+1)}-${p2(new Date(y,m+1,0).getDate())}`;return _vm().replace('</h1>','</h1>'+sChips(a,b)+gBand('month',a))};
vWeek=function(){const s=mon(V.d);return _vw().replace('</h1>','</h1>'+sChips(ymd(s),ymd(add(s,6)))+gBand('week',ymd(s)))};
vDay=function(){const ds=ymd(V.d);return _vdy().replace('</h1>','</h1>'+sChips(ds,ds))};
$('#qf').insertAdjacentHTML('afterbegin','<button type="button" id="pl" aria-label="Ekle paleti">⊞</button>');
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-li]')){e.stopImmediatePropagation();lineOp(x.dataset.li,'t')}
 else if(x=t.closest('[data-ld]')){e.stopImmediatePropagation();lineOp(x.dataset.ld,'d')}
 else if((x=t.closest('[data-id]'))&&Date.now()-LD>300&&!SELM){const p=plans.find(y=>y.id==x.dataset.id);if(p&&['list','goal','season','bday','anniv'].includes(p.kind)){e.stopImmediatePropagation();listSheet(p.id)}}
 else if(x=t.closest('[data-tp2]')){const k=x.dataset.tp2,v=$('#pi')?$('#pi').value:'';close();newItem(k,ymd(V.d),'todo',v)}
 else if(t.closest('#pl'))addPal()},true);
document.addEventListener('keydown',e=>{const tg=document.activeElement.tagName;
 if(e.key=='/'&&user&&P=='cal'&&!/INPUT|TEXTAREA|SELECT/.test(tg)){e.preventDefault();addPal()}
 else if(e.key=='Enter'&&e.target.id=='pi'&&e.target.value.trim()){quick(e.target.value);close()}
 else if(e.key=='Enter'&&e.target.id=='nl'&&e.target.value.trim()){const p=plans.find(x=>x.id==LID);p.body=((p.body||'')+'\n[ ] '+e.target.value.trim()).trim();save(p);listSheet(LID)}});
const _pq=pact;
pact=async function(a,i){
 if(a=='nk'){const [k,s]=i.split('|'),b=($('#nb')?$('#nb').value:'').trim(),r={id:crypto.randomUUID(),title:$('#ni').value.trim(),day:$('#nd').value||null,time:k=='plan'||k=='remind'?($('#nt').value||null):null,weight:1,done:false,status:s,kind:k,pos:9999,remind_min:k=='remind'?0:$('#erm')?+$('#erm').value:null,repeat:$('#erp')?($('#erp').value||null):null,area:$('#na')?($('#na').value||null):null,icon:$('#eic')?($('#eic').value||null):null,est:$('#ees')?(+$('#ees').value||null):null,goal_id:$('#egl')?($('#egl').value||null):null,cover:$('#ecv')?($('#ecv').value||null):null,
   body:k=='note'?(b||null):(k=='list'||k=='goal')?(b.split('\n').map(x=>x.trim()).filter(Boolean).map(x=>'[ ] '+x).join('\n')||null):null};
  if(k=='goal')r.props={scope:$('#ns').value};if(k=='habit')r.props={log:[]};if(k=='season'){r.end_day=$('#ne').value||r.day;r.color=$('#nc').value}
  if(!r.title)return;close();save(r)}
 else if(a=='pdl'){softDel(i);close()}
 else return _pq(a,i)};

/* ---- takvim için kendi sürükle-bırak (Sortable yerine) ---- */
let DG=null;
const zone=(x,y)=>{const el=document.elementFromPoint(x,y),c=el&&el.closest('.wc,.ln-w,.col');return c?c.querySelector('.wl,.ln,.list'):el&&el.closest('.pool,.hr,.c,.dot')};
function dgStart(c,x,y){const r=c.getBoundingClientRect(),g=c.cloneNode(true);g.style.cssText=`position:fixed;left:${r.left}px;top:${r.top}px;width:${r.width}px;margin:0;pointer-events:none;z-index:9999;opacity:.92;box-shadow:0 8px 24px rgba(0,0,0,.35)`;
 document.body.appendChild(g);DG.g=g;DG.ox=x-r.left;DG.oy=y-r.top;DG.on=true;if(!DG.tile)c.classList.add('gh');document.body.classList.add('dragging')}
function dgMove(x,y){DG.g.style.left=x-DG.ox+'px';DG.g.style.top=y-DG.oy+'px';
 document.querySelectorAll('.over').forEach(e=>e.classList.remove('over'));const z=zone(x,y);if(z)z.classList.add('over');
 const w=document.querySelector('.wk7,.lanes,.cols');if(w){const b=w.getBoundingClientRect();if(x>b.right-40)w.scrollLeft+=14;else if(x<b.left+40)w.scrollLeft-=14}
 if(y<80)scrollBy(0,-12);else if(y>innerHeight-110)scrollBy(0,12)}
function dgEnd(x,y,cancel){DG.g.remove();document.body.classList.remove('dragging');document.querySelectorAll('.over').forEach(e=>e.classList.remove('over'));
 const c=DG.c,tile=DG.tile,z=!cancel&&zone(x,y);c.classList.remove('gh');DG=null;if(!z)return;
 if(tile)return newItem(tile,z.dataset.g?z.dataset.g.split(':')[1]:z.dataset.d!==undefined?z.dataset.d:ymd(V.d),z.dataset.s||'todo');
 const from=c.parentElement,nx=[...z.children].filter(k=>k!==c&&k.classList.contains(c.classList.contains('tk')?'tk':'pc')).find(k=>{const r=k.getBoundingClientRect();return y<r.top+r.height/2});
 nx?z.insertBefore(c,nx):z.appendChild(c);c.classList.contains('tk')?dropped({item:c,to:z,from}):dropPlan({item:c,to:z,from},z.dataset.h!==undefined?'t':z.dataset.b!==undefined?'b':z.classList.contains('ln')?'s':'w')}
document.addEventListener('pointerdown',e=>{if(SELM||(e.pointerType=='mouse'&&e.button!==0))return;const c=e.target.closest('.pc,.tile[data-tile],.tk');if(!c||e.target.closest('[data-st],[data-nx],[data-tk]')||(c.classList.contains('tk')&&!own(cur())))return;
 DG={c,tile:c.dataset.tile||null,x:e.clientX,y:e.clientY,on:false,touch:e.pointerType!='mouse',id:e.pointerId};
 if(DG.touch)DG.t=setTimeout(()=>{if(DG&&!DG.on)dgStart(c,DG.x,DG.y)},180)});
document.addEventListener('pointermove',e=>{if(!DG||e.pointerId!==DG.id)return;
 if(!DG.on){if(Math.hypot(e.clientX-DG.x,e.clientY-DG.y)<=(DG.touch?10:5))return;if(DG.touch){const dx=e.clientX-DG.x,dy=e.clientY-DG.y;clearTimeout(DG.t);if(DG.c.classList.contains('pc')&&Math.abs(dx)>Math.abs(dy)*1.4){DG.sw=true;DG.on=true;swStart()}else{DG=null;return}}else dgStart(DG.c,DG.x,DG.y)}
 if(DG.sw){swMove(e.clientX-DG.x);return}
 dgMove(e.clientX,e.clientY)});
document.addEventListener('pointerup',e=>{if(!DG||e.pointerId!==DG.id)return;clearTimeout(DG.t);if(DG.on){LD=Date.now();if(DG.sw)swEnd(e.clientX-DG.x);else if(DG.touch&&DG.c.classList.contains('pc')&&Math.hypot(e.clientX-DG.x,e.clientY-DG.y)<8){const id=DG.c.dataset.id;dgEnd(0,0,true);ctxMenu(id,e.clientX,e.clientY)}else dgEnd(e.clientX,e.clientY,false)}else DG=null});
document.addEventListener('pointercancel',()=>{if(DG&&DG.on)DG.sw?swEnd(0,true):dgEnd(0,0,true);else DG=null});
document.addEventListener('touchmove',e=>{if(DG&&DG.on)e.preventDefault()},{passive:false});

/* ===== büyük paket: geri al, çöp, çevrimdışı, tekrar, bantlar, çizelge, özetler, paylaşım... ===== */
const MC=['#4a78e8','#a259e6','#27a36f','#d9528f','#2e9e4f','#e8832a','#e0603a','#c98a00','#c2570c','#7a5af8','#2f7de1','#5c6bc0'],MEM=['❄️','💜','🌱','🌸','🌷','☀️','🏖️','🌻','🍂','🎃','🍁','⛄'];
const AREAS=['İş','Okul','Kişisel','Spor','Sosyal','Ev'],RM=[[15,'15 dk önce'],[5,'5 dk önce'],[60,'1 saat önce'],[1440,'1 gün önce'],[0,'Tam zamanında'],[-1,'Hatırlatma yok']],RP=[['','Tekrarlamaz'],['daily','Her gün'],['weekdays','Hafta içi her gün'],['weekly','Her hafta'],['monthly','Her ay']];
const rmSel=p=>`<select id="erm">${RM.map(([v,n])=>`<option value="${v}"${(p.remind_min==null?15:p.remind_min)==v?' selected':''}>${n}</option>`).join('')}</select>`;
const rpSel=p=>`<select id="erp">${RP.map(([v,n])=>`<option value="${v}"${(p.repeat||'')==v?' selected':''}>${n}</option>`).join('')}</select>`;
const areaSel=()=>'<select id="na"><option value="">Alan: yok</option>'+AREAS.map(a=>`<option>${a}</option>`).join('')+'</select>';
let TRASH=[],UND=[],UT=0,DM='serit',YM='load',WX=JSON.parse(localStorage.getItem('wx')||'null'),SU2=0;
const SH=new URLSearchParams(location.search).get('paylas');
function theme(){document.documentElement.style.setProperty('--ac',MC[(P=='cal'?V.d:new Date()).getMonth()])}
function toast(m,fn){let t=$('#toast');if(!t){document.body.insertAdjacentHTML('beforeend','<div id="toast"></div>');t=$('#toast')}t.innerHTML=`<button>${m}</button>`;t.firstChild.onclick=()=>{t.style.display='none';fn&&fn()};t.style.display='block';clearTimeout(t.t);t.t=setTimeout(()=>t.style.display='none',5000)}
function pushUndo(){if(Date.now()-UT<400)return;UT=Date.now();UND.push(JSON.stringify(plans));if(UND.length>10)UND.shift();toast('↶ Geri al',undo)}
function undo(){const s=UND.pop();if(!s)return;const old=JSON.parse(s),cur=new Map(plans.map(p=>[p.id,p])),back=old.filter(o=>JSON.stringify(cur.get(o.id))!=JSON.stringify(o)),gone=plans.filter(p=>!old.some(o=>o.id==p.id));
 plans=old;TRASH=TRASH.filter(t=>!old.some(o=>o.id==t.id));cache();render();if(back.length)sb.from('plans').upsert(back).then(r=>r.error&&offq(back,r.error));if(gone.length)sb.from('plans').delete().in('id',gone.map(g=>g.id))}
function softDel(id){pushUndo();const x=plans.find(p=>p.id==id);if(!x)return;x.deleted_at=new Date().toISOString();TRASH.push(x);plans=plans.filter(p=>p.id!=id);cache();render();sb.from('plans').update({deleted_at:x.deleted_at}).eq('id',id).then(r=>r.error&&alert(r.error.message))}
function trashSheet(){sheet(`<h2>Silinenler (30 gün saklanır)</h2><div class="card">${TRASH.map(p=>`<div class="p"><div class="tt">${esc(p.title)}<small>${p.day?fmtD(p.day):'Havuz'}</small></div><button data-rs="${p.id}">Geri getir</button></div>`).join('')||'<div class="row"><small>Boş</small></div>'}</div>`)}
const OQ=()=>JSON.parse(localStorage.getItem('oq')||'[]');
function offq(a,e){if(!navigator.onLine||/fetch|network|load failed/i.test(e.message)){localStorage.setItem('oq',JSON.stringify(OQ().filter(x=>!a.some(y=>y.id==x.id)).concat(a)));toast('Çevrimdışı: bağlanınca gönderilecek')}else alert(e.message)}
async function flushQ(){const q=OQ();if(!q.length||!navigator.onLine)return;const r=await sb.from('plans').upsert(q);if(!r.error)localStorage.removeItem('oq')}
addEventListener('online',flushQ);
const _l2=load;load=async function(){await flushQ();if(window.flushOff)await window.flushOff();await _l2();wxLoad();sb.from('plans').delete().lt('deleted_at',new Date(Date.now()-30*864e5).toISOString()).then(()=>{})};
function hashArea(p){const w=(p.title||'').match(/(^|\s)@([\wğüşöçıİĞÜŞÖÇ]+)/);if(w&&!p.who){p.who=w[2];p.title=p.title.replace(w[0],'').trim()}const m=(p.title||'').match(/(^|\s)#([\wğüşöçıİĞÜŞÖÇ]+)/);if(m&&!p.area){p.area=m[2];p.title=p.title.replace(m[0],'').trim()}}
function spawn(p){if(!p.repeat||!p.done||!p.day)return;const d=dt(p.day);if(p.repeat=='daily')d.setDate(d.getDate()+1);else if(p.repeat=='weekly')d.setDate(d.getDate()+7);else if(p.repeat=='monthly')d.setMonth(d.getMonth()+1);else{do d.setDate(d.getDate()+1);while([0,6].includes(d.getDay()))}
 const n={...p,id:crypto.randomUUID(),day:ymd(d),done:false,status:'todo',started_at:null,spent:0,moved:0};delete n.created_at;p.repeat=null;n.remind_at=remind(n);n.notified=false;plans.push(n);sb.from('plans').insert(n).then(r=>r.error&&offq([n],r.error))}
const bandOf=p=>p.time?(p.time<'12'?'sabah':p.time<'18'?'ogle':'aksam'):(p.band||'');
const bandsHtml=a=>`<div class="lanes">${[['','Gün boyu'],['sabah','Sabah'],['ogle','Öğleden sonra'],['aksam','Akşam']].map(([b,n])=>{const l=a.filter(p=>bandOf(p)==b).sort(by);return `<div class="ln-w"><h3>${n}<small>${l.length}</small></h3><div class="ln" data-b="${b}">${l.map(pc).join('')}</div></div>`}).join('')}</div>`;
const hoursHtml=a=>`<div class="ln-w" style="flex:none;width:auto;margin-bottom:10px"><h3>Zamansız</h3><div class="ln" data-b="">${a.filter(p=>!p.time).sort(by).map(pc).join('')}</div></div><div class="hours">${Array.from({length:24},(_,i)=>p2(i)).filter(h=>+h>=6||a.some(p=>p.time&&p.time.slice(0,2)==h)).map(h=>`<div class="hr${nightH(h)?' night':''}" data-h="${h}"><span class="hl">${h}:00</span>${nowLine(h)}${a.filter(p=>p.time&&p.time.slice(0,2)==h).sort(by).map(pc).join('')}</div>`).join('')}</div>`;
const warn=a=>{const w=[],t=a.filter(p=>p.time&&p.kind!='note'&&!p.done).sort((x,y)=>x.time.localeCompare(y.time)),m=s=>+s.slice(0,2)*60+ +s.slice(3);
 for(let i=1;i<t.length;i++)if(m(t[i].time)-m(t[i-1].time)<30)w.push(`${t[i-1].time} ${esc(t[i-1].title)} ve ${t[i].time} ${esc(t[i].title)} çakışıyor`);
 for(const [k,n] of [['sabah','Sabah'],['ogle','Öğleden sonra'],['aksam','Akşam']]){const l=a.filter(p=>!p.done&&bandOf(p)==k);if(l.length>=5||l.reduce((s,p)=>s+(p.weight||1)+1,0)>=10)w.push(`${n} çok dolu (${l.length} iş)`)}
 return w.length?`<div class="card warn">${w.map(x=>`<div class="p"><div class="tt">⚠️ ${x}</div></div>`).join('')}</div>`:''};
const radar=ds=>plans.filter(p=>p.day===ds&&!p.done&&(p.moved||0)>=3&&isCard(p)).map(p=>`<div class="card"><div class="p"><div class="tt">🔁 "${esc(p.title)}" ${p.moved} kez ertelendi<small>Bölelim mi, bırakalım mı?</small></div><button data-rd="${p.id}|split">Böl</button><button data-rd="${p.id}|drop">Bırak</button><button data-rd="${p.id}|keep">Tut</button></div></div>`).join('');
const HOL=(()=>{const o={},mv={2026:[['2026-03-20',3,'Ramazan Bayramı'],['2026-05-27',4,'Kurban Bayramı']],2027:[['2027-03-09',3,'Ramazan Bayramı'],['2027-05-16',4,'Kurban Bayramı']]};
 for(const y of [2026,2027]){[['01-01','Yılbaşı'],['04-23','Ulusal Egemenlik ve Çocuk Bayramı'],['05-01','Emek ve Dayanışma Günü'],['05-19',"Atatürk'ü Anma, Gençlik ve Spor Bayramı"],['07-15','Demokrasi ve Milli Birlik Günü'],['08-30','Zafer Bayramı'],['10-29','Cumhuriyet Bayramı']].forEach(([d,n])=>o[y+'-'+d]=n);o[y+'-10-28']='Cumhuriyet Bayramı arifesi (yarım gün)';
  mv[y].forEach(([s,k,n])=>{o[ymd(add(dt(s),-1))]=n+' arifesi (yarım gün)';for(let i=0;i<k;i++)o[ymd(add(dt(s),i))]=n})}return o})();
const hChips=(a,b)=>{const g={};Object.keys(HOL).filter(d=>d>=a&&d<=b).sort().forEach(d=>{const n=HOL[d];(g[n]=g[n]||{s:d,e:d}).e=d});const k=Object.keys(g);return k.length?`<div class="strip">${k.map(n=>`<span class="chip hol">${esc(n)} · ${fmtD(g[n].s)}${g[n].e>g[n].s?'–'+fmtD(g[n].e):''}</span>`).join('')}</div>`:''};
async function wxLoad(){try{if(WX&&Date.now()-WX.t<36e5&&WX[TODAY()]&&WX[TODAY()].sr)return;const r=await(await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${CFG.lat||41.01}&longitude=${CFG.lon||28.97}&daily=weathercode,temperature_2m_max,temperature_2m_min,precipitation_probability_max,sunrise,sunset&timezone=auto&forecast_days=10`)).json(),d=r.daily,o={t:Date.now()};
 d.time.forEach((x,i)=>{const c=d.weathercode[i];o[x]={i:c==0?'☀️':c<4?'⛅':c<50?'🌫️':c<70?'🌧️':c<80?'❄️':c<85?'🌦️':'⛈️',hi:Math.round(d.temperature_2m_max[i]),lo:Math.round(d.temperature_2m_min[i]),p:d.precipitation_probability_max[i],sr:d.sunrise[i].slice(11,16),ss:d.sunset[i].slice(11,16)}});WX=o;localStorage.setItem('wx',JSON.stringify(o));render()}catch(e){}}
const wxChip=ds=>{const w=WX&&WX[ds];return w?` · ${w.i} ${w.hi}°/${w.lo}° · yağış %${w.p}${w.sr?' · ☀ '+w.sr+'–'+w.ss:''}`:''};
const _vd3=vDay,_vy3=vYear,_vm3=vMonth,_vw3=vWeek;
vDay=function(){const ds=ymd(V.d),a=plans.filter(p=>p.day===ds&&isCard(p)),dn=a.filter(p=>p.done).length,q=a.length?Math.round(dn/a.length*100):0;let h=_vd3();
 if(DM=='bant')h=h.replace(/<!--L-->[\s\S]*<!--\/L-->/,bandsHtml(a));else if(DM=='saat')h=h.replace(/<!--L-->[\s\S]*<!--\/L-->/,hoursHtml(a));else if(DM=='halka')h=h.replace(/<!--L-->[\s\S]*<!--\/L-->/,ringHtml(a));
 return h.replace('</h1>',`</h1><div class="dayhead"><span class="rg${q==100&&a.length?' cele':''}" style="--p:${q}"><b>${q}%</b></span><div class="tt">${dn}/${a.length} tamam<small>${HOL[ds]?esc(HOL[ds])+wxChip(ds):wxChip(ds).slice(3)}</small></div></div><div class="strip">${[['serit','Şeritler'],['bant','Bantlar'],['saat','Çizelge'],['halka','Halka']].map(([k,n])=>`<span class="chip${DM==k?' on':''}" data-dm="${k}">${n}</span>`).join('')}<span class="chip" data-pa="rt">Rutin ekle</span><span class="chip" data-pa="room">Birlikte odaklan</span><span class="chip" data-pa="gift">Zaman hediye et</span></div>${warn(a)}${radar(ds)}`)};
vYear=function(){let h=_vy3();if(YM=='garden')h=garden(h);if(YM=='focus')h=h.replace(/style="--a:[^";]*([^"]*)" data-g="day:(\d{4}-\d{2}-\d{2})"/g,(m,r,d)=>`style="--a:${Math.min(1,plans.filter(p=>p.day===d).reduce((s,p)=>s+sp(p),0)/120)}${r}" data-g="day:${d}"`);const y=V.d.getFullYear();
 return h.replace('<h1>','<h1 class="hb">').replace('</h1>','</h1>'+hChips(y+'-01-01',y+'-12-31')+`<div class="strip">${[['load','Yoğunluk'],['focus','Odak süresi'],['garden','Bahçe']].map(([k,n])=>`<span class="chip${YM==k?' on':''}" data-ym="${k}">${n}</span>`).join('')}<span class="chip" data-pa="sy">Yıl özeti</span><span class="chip" data-lv="1">Hayat haritası</span><span class="chip" data-pa="wr">Yıl Wrapped</span></div>`)};
vMonth=function(){const y=V.d.getFullYear(),m=V.d.getMonth();return _vm3().replace('<h1>','<h1 class="hb">'+MEM[m]+' ').replace('</h1>','</h1>'+hChips(`${y}-${p2(m+1)}-01`,`${y}-${p2(m+1)}-31`)+'<div class="strip"><span class="chip" data-pa="sm">Ay özeti</span></div>')};
vWeek=function(){const s=mon(V.d),n=new Date(),sun=n.getDay()==0&&n.getHours()>=18&&localStorage.getItem('rvw')!=ymd(mon(n));
 return _vw3().replace('<h1>','<h1 class="hb">').replace('</h1>','</h1>'+hChips(ymd(s),ymd(add(s,6)))+`<div class="strip"><span class="chip${sun?' on':''}" data-pa="rv">${sun?'Pazar akşamı: haftanı değerlendir':'Haftalık değerlendirme'}</span><span class="chip" data-pa="sw">Hafta özeti</span></div>`+capChip(s)+fltChips())};
function badge(){const n=plans.filter(p=>p.day===TODAY()&&!p.done&&isCard(p)).length;if(navigator.setAppBadge)(n?navigator.setAppBadge(n):navigator.clearAppBadge()).catch(()=>{})}
function summary(a,b,title){const ps=plans.filter(p=>p.day&&p.day>=a&&p.day<=b&&isCard(p)),dn=ps.filter(p=>p.done),min=ps.reduce((s,p)=>s+sp(p),0),moved=ps.filter(p=>(p.moved||0)>0).length,days={},ar={};
 dn.forEach(p=>{days[p.day]=(days[p.day]||0)+1;const k=p.area||'Diğer';ar[k]=(ar[k]||0)+1});const best=Object.entries(days).sort((x,y)=>y[1]-x[1])[0],ks=Object.keys(ar),tot=dn.length||1;let c=0;
 const grad=ks.map((k,i)=>{const s=c;c+=ar[k]/tot*100;return `${COL[i%COL.length]} ${s}% ${c}%`}).join(',');
 sheet(`<h2>${title}</h2><div class="card"><div class="p"><div class="tt">Tamamlanan<small>${dn.length}/${ps.length} iş</small></div></div><div class="p"><div class="tt">Odaklanma<small>${Math.floor(min/60)} sa ${min%60} dk</small></div></div>${estTxt(dn)}${bestHours(dn)}${best?`<div class="p"><div class="tt">En verimli gün<small>${fmtD(best[0])} · ${best[1]} iş</small></div></div>`:''}<div class="p"><div class="tt">Ertelenen<small>${moved} iş en az bir kez kaydı</small></div></div></div>${ks.length?`<h2>Hayat dengesi (alan etiketi için #iş, #spor yaz)</h2><div class="card"><div class="p"><span class="donut" style="background:conic-gradient(${grad})"></span><div class="tt">${ks.map((k,i)=>`<small><i class="sw" style="background:${COL[i%COL.length]}"></i>${esc(k)} · %${Math.round(ar[k]/tot*100)}</small>`).join('')}</div></div></div>`:''}`)}
function review(){const s=mon(V.d),a=ymd(s),b=ymd(add(s,6)),u=plans.filter(p=>p.day&&p.day>=a&&p.day<=b&&!p.done&&isCard(p));localStorage.setItem('rvw',a);
 sheet(`<h2>Haftalık değerlendirme</h2><p class="hint">Bitmeyen ${u.length} iş var. Her biri için karar ver.</p><div class="card">${u.map(p=>`<div class="p"><div class="tt">${esc(p.title)}<small>${fmtD(p.day)}</small></div><button data-rv="${p.id}|next">Yeni hafta</button><button data-rv="${p.id}|pool">Havuz</button><button data-rv="${p.id}|done">Bitti</button></div>`).join('')||'<div class="row"><small>Hepsi tamam</small></div>'}</div>${u.length?'<button class="big" data-pa="rva">Hepsini yeni haftaya geçir</button>':''}<div class="card" style="margin-top:12px"><button class="row" data-pa="sw">Hafta özetini gör</button></div>`)}
function rtSheet(){const r=TPLS.filter(t=>t.kind=='routine');sheet(`<h2>Rutin günler</h2><div class="card">${r.map(t=>`<div class="p"><div class="tt">${esc(t.name)}<small>${t.tasks.length} iş</small></div><button data-ra="${t.id}">Bu güne ekle</button></div>`).join('')||'<div class="row"><small>Henüz rutin yok</small></div>'}</div><div class="card"><button class="row" data-pa="rsv">Bu günü rutin olarak kaydet</button></div>`)}
function bulk(){sheet(`<h2>Toplu ekle</h2><p class="hint">Her satır bir iş. Satırlara tarih ve saat de yazabilirsin.</p><div class="card"><textarea id="bk" placeholder="Listeyi yapıştır…"></textarea><input id="bd" type="date" value="${ymd(V.d)}"></div><button class="big" data-pa="bkk">Ekle</button>`)}
function bfSheet(id){const p=plans.find(x=>x.id==id),c=[];for(let i=0;i<10;i++){const ds=ymd(add(new Date(),i));if(HOL[ds]&&!HOL[ds].includes('yarım'))continue;c.push([ds,ld(ds)+(dt(ds).getDay()%6==0?3:0)])}
 c.sort((x,y)=>x[1]-y[1]);sheet(`<h2>${esc(p.title)} için boşluk bul</h2><div class="card">${c.slice(0,3).map(([ds,l])=>`<div class="p"><div class="tt">${fmtD(ds)} ${GN[dt(ds).getDay()]}<small>${l<=2?'Çok rahat':l<=5?'Uygun':'Biraz dolu'} · yük ${l}</small></div><button data-bm="${id}|${ds}">Buraya koy</button></div>`).join('')}</div>`)}
async function myToken(){let r=await sb.from('shares').select('token').maybeSingle();if(!r.data)r=await sb.from('shares').insert({}).select('token').single();return r.data&&r.data.token}
async function shareSheet(){const t=await myToken(),u=`${location.origin}${location.pathname}?paylas=${t}`,w=`webcal://${new URL(CFG.url).host}/functions/v1/ics?t=${t}`;
 sheet(`<h2>Paylaş ve abone ol</h2><p class="hint">Bağlantıya sahip herkes önümüzdeki 3 haftalık planlarını sadece görebilir.</p><div class="card"><button class="row" data-cp="${esc(u)}">Salt okunur bağlantıyı kopyala</button><button class="row" data-cp="${esc(w)}">Takvim abonelik bağlantısını kopyala</button><button class="row red" data-pa="shx">Bağlantıları kapat ve yenile</button></div><p class="hint">Aboneliği takvim uygulamanda "Abone takvim ekle" (Google Takvim'de "URL'den") kısmına yapıştır.</p>`)}
async function shareRender(){const r=await sb.rpc('shared_view',{tok:SH}),by={};(r.data||[]).forEach(x=>(by[x.day]=by[x.day]||[]).push(x));$('#bar').style.display='none';
 $('#app').innerHTML=`<h1>Paylaşılan takvim</h1><p class="hint">Salt okunur</p>`+(Object.keys(by).sort().map(d=>`<h2>${fmtD(d)} ${GN[dt(d).getDay()]}</h2><div class="card">${by[d].map(x=>`<div class="p${x.done?' done':''}"><div class="tt">${esc(x.title)}${x.tm?`<small>${x.tm}</small>`:''}</div></div>`).join('')}</div>`).join('')||'<p class="hint">Plan yok</p>')}
const helpSheet=()=>sheet('<h2>Kısayollar</h2><div class="card"><div class="row">/ ya da N · yeni ekle</div><div class="row">T · bugün</div><div class="row">Y · yıl, A · ay, H · hafta, G · gün</div><div class="row">← → · önceki ve sonraki</div><div class="row">Ctrl+Z · geri al</div><div class="row">Ctrl+K · ara</div></div>');
document.addEventListener('keydown',e=>{if(/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName)||!user)return;const k=e.key.toLowerCase();
 if((e.ctrlKey||e.metaKey)&&k=='z'){e.preventDefault();undo();return}
 if(P!='cal'||e.ctrlKey||e.metaKey||e.altKey)return;const L2={l:'life',y:'year',a:'month',h:'week',g:'day'};
 if(L2[k]){V.l=L2[k];render(1)}else if(k=='t'){V.d=new Date();render()}else if(k=='n'){addPal()}else if(e.key=='?'){helpSheet()}});
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-dm]')){e.stopImmediatePropagation();DM=x.dataset.dm;render()}
 else if(x=t.closest('[data-ym]')){e.stopImmediatePropagation();YM=x.dataset.ym;render()}
 else if(x=t.closest('[data-cp]')){e.stopImmediatePropagation();navigator.clipboard.writeText(x.dataset.cp).then(()=>toast('Kopyalandı'))}
 else if(x=t.closest('[data-bf]')){e.stopImmediatePropagation();bfSheet(x.dataset.bf)}
 else if(x=t.closest('[data-bm]')){e.stopImmediatePropagation();const [id,d]=x.dataset.bm.split('|'),p=plans.find(y=>y.id==id);p.day=d;save(p);close()}
 else if(x=t.closest('[data-rs]')){e.stopImmediatePropagation();const p=TRASH.find(y=>y.id==x.dataset.rs);TRASH=TRASH.filter(y=>y!==p);p.deleted_at=null;plans.push(p);cache();render();sb.from('plans').update({deleted_at:null}).eq('id',p.id).then(()=>{});trashSheet()}
 else if(x=t.closest('[data-rd]')){e.stopImmediatePropagation();const [id,a]=x.dataset.rd.split('|'),p=plans.find(y=>y.id==id);if(a=='drop')softDel(id);else{p.moved=0;if(a=='split'){p.kind='list';save(p);listSheet(id)}else save(p)}}
 else if(x=t.closest('[data-rv]')){e.stopImmediatePropagation();const [id,a]=x.dataset.rv.split('|'),p=plans.find(y=>y.id==id);pushUndo();if(a=='next')p.day=ymd(add(dt(p.day),7));else if(a=='pool')p.day=null;else setStatus(p,'done');save(p);review()}
 else if(x=t.closest('[data-ra]')){e.stopImmediatePropagation();const r=TPLS.find(y=>y.id==x.dataset.ra),ds=ymd(V.d);pushUndo();
  const rows=r.tasks.map(l=>{const m=l.match(/^(\d{1,2}:\d{2})\s+(.*)$/);return {id:crypto.randomUUID(),title:m?m[2]:l,day:ds,time:m?m[1]:null,weight:1,done:false,status:'todo',kind:m?'plan':'task',pos:9999}});
  rows.forEach(r=>{r.remind_at=remind(r);r.notified=false});plans.push(...rows);cache();close();render();sb.from('plans').insert(rows).then(r=>r.error&&offq(rows,r.error))}},true);
const _p5=pact;
pact=async function(a,i){
 if(a=='rt')rtSheet();
 else if(a=='rsv'){const n=prompt('Rutin adı?','Rutinim');if(!n)return;const ds=ymd(V.d),r={id:crypto.randomUUID(),name:n.trim(),kind:'routine',tasks:plans.filter(p=>p.day===ds&&isCard(p)).sort(by).map(p=>(p.time?p.time+' ':'')+p.title)};TPLS.push(r);sb.from('templates').insert(r).then(x=>{err(x);rtSheet()})}
 else if(a=='bulk')bulk();
 else if(a=='bkk'){const base=$('#bd').value||null,rows=$('#bk').value.split('\n').map(l=>l.replace(/^\s*([-*•]|\d+[.)]|\[[ xX]\])\s*/,'').trim()).filter(Boolean).map(l=>{const r=parse(l),dated=/bugün|yarın|öbür|ertesi|\d{1,2}\s*(ocak|şubat|mart|nisan|mayıs|haziran|temmuz|ağustos|eylül|ekim|kasım|aralık)|pazartesi|salı|çarşamba|perşembe|cuma|pazar/i.test(l);return {id:crypto.randomUUID(),title:r.title,day:dated?r.d:base,time:r.tm,weight:1,done:false,status:'todo',kind:r.tm?'plan':'task',pos:9999}});
  if(!rows.length)return;pushUndo();rows.forEach(r=>{r.remind_at=remind(r);r.notified=false});plans.push(...rows);cache();close();render();sb.from('plans').insert(rows).then(r=>r.error&&offq(rows,r.error))}
 else if(a=='sw'){const s=mon(V.d);summary(ymd(s),ymd(add(s,6)),'Hafta özeti')}
 else if(a=='sm'){const y=V.d.getFullYear(),m=V.d.getMonth();summary(`${y}-${p2(m+1)}-01`,`${y}-${p2(m+1)}-31`,AY[m]+' özeti')}
 else if(a=='rv')review()
 else if(a=='rva'){const s=mon(V.d),a1=ymd(s),b1=ymd(add(s,6));pushUndo();const u=plans.filter(p=>p.day&&p.day>=a1&&p.day<=b1&&!p.done&&isCard(p));u.forEach(p=>{p.day=ymd(add(dt(p.day),7));p.moved=(p.moved||0)+1;p.remind_at=remind(p);p.notified=false});cache();close();render();sb.from('plans').upsert(u).then(r=>r.error&&offq(u,r.error))}
 else if(a=='shr')shareSheet()
 else if(a=='shx'){await sb.from('shares').delete().eq('user_id',user.id);shareSheet()}
 else if(a=='trs')trashSheet()
 else if(a=='khp')helpSheet()
 else return _p5(a,i)};

/* ===== canlılık paketi: alt sekmeler, hero, renkler, hareket, ton, kişiselleştirme ===== */
const AC={'İş':'#2f7de1','Okul':'#e8832a','Kişisel':'#d9528f','Spor':'#27a36f','Sosyal':'#a259e6','Ev':'#c98a00'},ICONS=['🦷','🏋️','📚','💼','🛒','🎂','✈️','💊','🧹','🍽️','☎️','🎯','🐶','☕','🎮','🎬','🛍️','🧘','🚗','🌴','💡','✏️','🎁','🧺','🍳','🏃','💻','🎵'];
const PACKS={'Ay renkleri':'','Okyanus':'#0a7fa8','Orman':'#2e8b57','Gün batımı':'#e0603a','Gece':'#7a5af8'};
const iconSel=p=>`<select id="eic"><option value="">Simge yok</option>${ICONS.map(i=>`<option${p.icon==i?' selected':''}>${i}</option>`).join('')}</select>`;
let LP=0,LM=null;
theme=function(){document.documentElement.style.setProperty('--ac',PACKS[localStorage.getItem('pack')||'']||MC[(P=='cal'?V.d:new Date()).getMonth()])};
function applyLook(){const h=new Date().getHours(),B=document.body.classList;B.toggle('snow',[11,0,1].includes(new Date().getMonth())&&localStorage.getItem('snow')!='0');B.toggle('cb',localStorage.getItem('cb')=='1');B.toggle('nobar',localStorage.getItem('addbar')!='1');B.toggle('rich',localStorage.getItem('rich')=='1');document.documentElement.style.setProperty('--fm',localStorage.getItem('fm')||1);document.body.classList.toggle('dense',localStorage.getItem('dense')=='1');document.body.classList.toggle('eve',localStorage.getItem('eve')!='0'&&(h>=19||h<6))}
function nowBar(){const p=plans.find(x=>stOf(x)=='doing'),n=$('#nowbar');if(!n)return;n.style.display=p?'block':'none';if(p)n.innerHTML=`<button class="pill" data-nw="${p.id}">▶ Şimdi: ${esc(p.title)} · ${sp(p)} dk</button>`}
function tabsOn(){document.querySelectorAll('#tabs [data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab==(P=='cal'?V.l:P=='ag'?'ag':'plan')))}
$('#bar').insertAdjacentHTML('afterbegin','<div id="nowbar"></div>');
$('#bar').insertAdjacentHTML('beforeend','<nav id="tabs">'+[['day','Bugün','🌤️'],['ag','Gündem','📋'],['week','Hafta','🗓️'],['month','Ay','📅'],['year','Yıl','🧭'],['plan','Planlar','📁']].map(([k,n,i])=>`<button data-tab="${k}"><b>${i}</b>${n}</button>`).join('')+'</nav>');
const streak=()=>{const s=new Set(plans.filter(p=>p.done&&p.day).map(p=>p.day));let d=new Date(),n=0;if(!s.has(ymd(d)))d=add(d,-1);while(s.has(ymd(d))){n++;d=add(d,-1)}return n};
function hero(ds,a){const tp=a.find(p=>p.top&&!p.done),isT=ds===TODAY(),hr=new Date().getHours(),dn=a.filter(p=>p.done).length,rest=a.length-dn,q=a.length?Math.round(dn/a.length*100):0,dd=dt(ds),np=plans.find(x=>stOf(x)=='doing'),hol=HOL[ds],st=streak();
 const gr=hr<6?'İyi geceler':hr<12?'Günaydın':hr<18?'İyi günler':'İyi akşamlar',sub=!a.length?'bugün boş':rest?`${rest} iş seni bekliyor`:`hepsi tamam, ${dn} iş bitirdin`;
 return `<div class="hero${isT?' '+sky():''}"><div class="hr1"><div><div class="hs">${isT?gr+', '+sub:GN[dd.getDay()]}</div><div class="hd">${dd.getDate()} ${AY[dd.getMonth()]}</div><div class="hs">${isT?GN[dd.getDay()]:''}${wxChip(ds)}${hol?' · '+(hol.includes('Bayram')&&!hol.includes('arife')?'🎉 ':'')+esc(hol):''}${st>=2&&isT?' · 🔥 '+st+' gün üst üste':''}</div></div><span class="rg" data-p="${q}" style="--p:${q}"><b>${q}%</b></span></div>${np?`<div class="pill2" data-fm="${np.id}">▶ Şimdi: ${esc(np.title)} · ${sp(np)} dk · odak moduna geç</div>`:''}${isT&&(hr>=18||(a.length&&!rest))?'<button class="hbtn" data-pa="clo">Günü kapat</button>':''}${isT&&rest&&hr<18?(tp?`<div class="pill2">★ İlk iş: ${esc(tp.title)}</div>`:'<button class="hbtn" data-pa="top">İlk işini seç</button><button class="hbtn" data-pa="sug">Bugünü öner</button>'):''}</div>`}
const _vd4=vDay;vDay=function(){const ds=ymd(V.d),a=plans.filter(p=>p.day===ds&&isCard(p));return _vd4().replace(/<h1>[\s\S]*?<\/h1>/,hero(ds,a)+hbits(ds)+fltChips()).replace(/<div class="dayhead">[\s\S]*?<\/div><\/div>/,'')};
function polish(){document.querySelectorAll('.hero .rg').forEach(el=>{const to=+el.dataset.p,from=LP;LP=to;if(to==from)return;let t0;const f=ts=>{t0=t0||ts;const k=Math.min(1,(ts-t0)/700),v=Math.round(from+(to-from)*(1-Math.pow(1-k,3)));el.style.setProperty('--p',v);el.firstChild.textContent=v+'%';if(k<1)requestAnimationFrame(f)};requestAnimationFrame(f);if(to==100&&from<100)burst()});
 if(LM){const e=document.querySelector(`.pc[data-id="${LM}"]`);if(e)e.classList.add('settle');LM=null}}
function burst(){snd('chime');for(let i=0;i<18;i++){const s=document.createElement('span');s.textContent=['🎉','✨','🎊'][i%3];s.className='cf';s.style.cssText=`left:${Math.random()*100}vw;animation-delay:${Math.random()*.4}s`;document.body.appendChild(s);setTimeout(()=>s.remove(),2300)}}
function closeDay(){const ds=TODAY(),a=plans.filter(p=>p.day===ds&&isCard(p)),dn=a.filter(p=>p.done),min=a.reduce((s,p)=>s+sp(p),0),tm=plans.filter(p=>p.day===ymd(add(new Date(),1))&&isCard(p)).sort(by)[0],rest=a.length-dn.length;
 sheet(`<h2>Günü kapat</h2><div class="card"><div class="p"><div class="tt">Bugün ${dn.length} iş tamamladın<small>${dn.slice(0,5).map(p=>esc(p.title)).join(', ')}</small></div></div><div class="p"><div class="tt">Odaklanma<small>${Math.floor(min/60)} sa ${min%60} dk</small></div></div><div class="p"><div class="tt">Yarının ilk işi<small>${tm?esc(tm.title):'Henüz plan yok'}</small></div></div></div>${rest?`<button class="big" data-pa="roll" data-i="${ds}">Kalan ${rest} işi yarına kaydır</button>`:''}`)}
function lookSheet(){const pk=localStorage.getItem('pack')||'Ay renkleri',dn=localStorage.getItem('dense')=='1',ev=localStorage.getItem('eve')!='0';
 sheet(`<h2>Görünüm</h2><h2>Tema</h2><div class="strip">${Object.keys(PACKS).map(k=>`<span class="chip${pk==k?' on':''}" data-pk2="${k}">${k}</span>`).join('')}</div><h2>Kart yoğunluğu</h2><div class="strip"><span class="chip${dn?'':' on'}" data-dn="0">Rahat</span><span class="chip${dn?' on':''}" data-dn="1">Sıkı</span></div><h2>Akşam teması</h2><div class="strip"><span class="chip${ev?' on':''}" data-ev="1">Otomatik</span><span class="chip${ev?'':' on'}" data-ev="0">Kapalı</span></div><h2>Yazı boyutu</h2><div class="strip">${[['0.9','Küçük'],['1','Normal'],['1.15','Büyük'],['1.3','Çok büyük']].map(([k,n])=>`<span class="chip${(localStorage.getItem('fm')||'1')==k?' on':''}" data-fs="${k}">${n}</span>`).join('')}</div><h2>Renk körlüğü uyumu</h2><div class="strip"><span class="chip${localStorage.getItem('cb')=='1'?' on':''}" data-cb="1">Açık</span><span class="chip${localStorage.getItem('cb')=='1'?'':' on'}" data-cb="0">Kapalı</span></div><h2>Kış kar taneleri</h2><div class="strip"><span class="chip${localStorage.getItem('snow')!='0'?' on':''}" data-sn="1">Açık</span><span class="chip${localStorage.getItem('snow')=='0'?' on':''}" data-sn="0">Kapalı</span></div><h2>Hafta görünümü</h2><div class="strip"><span class="chip${localStorage.getItem('rich')=='1'?'':' on'}" data-rc="0">Sade</span><span class="chip${localStorage.getItem('rich')=='1'?' on':''}" data-rc="1">Zengin</span></div><h2>Plan detayı (geniş ekran)</h2><div class="strip"><span class="chip${localStorage.getItem('insp')=='1'?'':' on'}" data-ip="0">Açılan sayfa</span><span class="chip${localStorage.getItem('insp')=='1'?' on':''}" data-ip="1">Sağ panel</span></div><h2>Ekleme</h2><div class="strip"><span class="chip${localStorage.getItem('addbar')=='1'?'':' on'}" data-ab="0">+ düğmesi</span><span class="chip${localStorage.getItem('addbar')=='1'?' on':''}" data-ab="1">Çubuk</span></div><h2>Küçük sesler</h2><div class="strip"><span class="chip${localStorage.getItem('snd')=='1'?' on':''}" data-sd="1">Açık</span><span class="chip${localStorage.getItem('snd')=='1'?'':' on'}" data-sd="0">Kapalı</span></div><h2>Planlama</h2><div class="card"><button class="row" data-pa="cap">Haftalık kapasite: ${localStorage.getItem('cap')||30} saat</button></div>`)}
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-tab]')){e.stopImmediatePropagation();const k=x.dataset.tab;if(k=='plan'){document.body.classList.add('sd');return}if(k=='ag'){P='ag';render(1);return}P='cal';if(k=='day')V={l:'day',d:new Date()};else V.l=k;render(1)}
 else if(x=t.closest('[data-nw]')){e.stopImmediatePropagation();const p=plans.find(y=>y.id==x.dataset.nw);P='cal';V={l:'day',d:dt(p.day||TODAY())};render(1)}
 else if(x=t.closest('[data-pk2]')){e.stopImmediatePropagation();localStorage.setItem('pack',x.dataset.pk2);theme();lookSheet()}
 else if(x=t.closest('[data-dn]')){e.stopImmediatePropagation();localStorage.setItem('dense',x.dataset.dn);applyLook();lookSheet()}
 else if(x=t.closest('[data-ev]')){e.stopImmediatePropagation();localStorage.setItem('eve',x.dataset.ev);applyLook();lookSheet()}},true);
const _p6=pact;
pact=async function(a,i){if(a=='clo')closeDay();else if(a=='look')lookSheet();else return _p6(a,i)};

/* ===== bildirim, süzgeç, seçim, erişilebilirlik, alışkanlık, odak, ics ===== */
const IC={ag:'<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',day:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5L19 19M5 19l1.5-1.5M17.5 6.5L19 5"/>',week:'<rect x="3" y="4" width="4" height="16" rx="1"/><rect x="10" y="4" width="4" height="16" rx="1"/><rect x="17" y="4" width="4" height="16" rx="1"/>',month:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',year:[6,12,18].flatMap(y=>[6,12,18].map(x=>`<circle cx="${x}" cy="${y}" r="1.5"/>`)).join(''),plan:'<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>'};
document.querySelectorAll('#tabs [data-tab] b').forEach(b=>b.innerHTML=`<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${IC[b.parentElement.dataset.tab]}</svg>`);
ICON.habit='🔁';NAME.habit='Alışkanlık';ICON.remind='🔔';NAME.remind='Hatırlatma';ORDER.day.push('habit','remind');ORDER.week.push('habit','remind');ORDER.month.push('habit','remind');ORDER.year.push('habit','remind');
let FLT=localStorage.getItem('flt')||'',SELM=false,FID=null,FT=null,WL=null,PF={quiet_start:23,quiet_end:7,morning:true,evening:true,weekly:true};const SEL=new Set();
const fltOk=p=>!HID.has(p.area||'')&&(!FLT||(FLT=='open'?!p.done:p.area==FLT));
const fltChips=()=>`<div class="strip">${[['','Tümü'],['open','Bitmeyenler'],...AREAS.map(a=>[a,a])].map(([k,n])=>`<span class="chip${FLT==k?' on':''}" data-fl="${k}">${n}</span>`).join('')}<span class="chip${SELM?' on':''}" data-sm="1">Seç</span><span class="chip${HID.size?' on':''}" data-pa="lay">Katmanlar${HID.size?' ('+HID.size+' gizli)':''}</span></div>`;
const estSel=p=>`<select id="ees">${[[0,'Süre tahmini yok'],[15,'~15 dk'],[30,'~30 dk'],[45,'~45 dk'],[60,'~1 saat'],[90,'~1,5 saat'],[120,'~2 saat'],[180,'~3 saat']].map(([v,n])=>`<option value="${v}"${(p.est||0)==v?' selected':''}>${n}</option>`).join('')}</select>`;
const hstreak=(L,ds)=>{const s=new Set(L);let d=dt(ds),n=0;if(!s.has(ds))d=add(d,-1);while(s.has(ymd(d))){n++;d=add(d,-1)}return n};
const hbits=ds=>{const h=plans.filter(p=>p.kind=='habit'&&p.day<=ds);return h.length?`<div class="strip">${h.map(p=>{const L=(p.props||{}).log||[],on=L.includes(ds);return `<span class="chip${on?' on':''}" data-hb="${p.id}">${on?'✓':'○'} ${p.icon||''}${esc(p.title)} · 🔥${hstreak(L,ds)}</span>`}).join('')}</div>`:''};
const capChip=s=>{const a=ymd(s),b=ymd(add(s,6)),m=plans.filter(p=>p.day&&p.day>=a&&p.day<=b&&isCard(p)&&!p.done).reduce((x,p)=>x+(p.est||30),0),cap=+(localStorage.getItem('cap')||30)*60,ly=plans.filter(p=>p.done&&p.day&&p.day>=ymd(add(s,-364))&&p.day<=ymd(add(s,-358))).length;
 return `<div class="strip"><span class="chip${m>cap?' on':''}" data-pa="cap">Planlanan ${Math.floor(m/60)} sa ${m%60} dk / kapasite ${cap/60} sa${m>cap?' · taşıyor, bir işi havuza al':''}</span>${ly?`<span class="chip">Geçen yıl bu hafta ${ly} iş bitirmiştin</span>`:''}</div>`};
const estTxt=d=>{const x=d.filter(p=>p.est&&p.spent),e=x.reduce((s,p)=>s+p.est,0),g=x.reduce((s,p)=>s+p.spent,0);return x.length?`<div class="p"><div class="tt">Tahmin ve gerçek süre<small>Tahmin ${e} dk, gerçek ${g} dk${g>e*1.2?' · işler tahminden uzun sürüyor':g<e*.8?' · tahminlerin geniş':''}</small></div></div>`:''};
const bestHours=d=>{const h=Array(24).fill(0);d.filter(p=>p.time).forEach(p=>h[+p.time.slice(0,2)]++);let b=0,bi=-1;for(let i=0;i<23;i++)if(h[i]+h[i+1]>b){b=h[i]+h[i+1];bi=i}return b>=3?`<div class="p"><div class="tt">En verimli saatlerin<small>${p2(bi)}:00–${p2(bi+2)}:00 arası en çok işi bitiriyorsun</small></div></div>`:''};
function topSheet(){const a=plans.filter(p=>p.day===TODAY()&&!p.done&&isCard(p));sheet(`<h2>Bugünün ilk işi hangisi?</h2><div class="card">${a.map(p=>`<div class="p"><div class="tt">${esc(p.title)}</div><button data-top="${p.id}">★ Seç</button></div>`).join('')||'<div class="row"><small>Bugün için açık iş yok</small></div>'}</div>`)}
function sugSheet(){const t=TODAY(),c=[...plans.filter(p=>p.day&&p.day<t&&!p.done&&isCard(p)),...plans.filter(p=>!p.day&&!p.done&&isCard(p))].sort((a,b)=>(b.moved||0)-(a.moved||0)).slice(0,3);
 sheet(`<h2>Bugün için öneri</h2><p class="hint">Gecikenler ve havuzdan, en çok kayanlar önce.</p><div class="card">${c.map(p=>`<div class="p"><div class="tt">${esc(p.title)}<small>${p.day?fmtD(p.day)+' · '+(p.moved||0)+' kez kaydı':'Havuz'}</small></div><button data-bm="${p.id}|${t}">Bugüne al</button></div>`).join('')||'<div class="row"><small>Önerilecek iş yok</small></div>'}</div>`)}
pal=function(q){q=q.toLocaleLowerCase(TR);PAL=[{t:'Takvim',s:'Sayfa',g:'cal'},...PJ.map(p=>({t:p.name,s:'Plan',g:p.id})),...TK.map(t=>({t:t.title,s:(PJ.find(p=>p.id==t.project_id)||{}).name,g:t.project_id,k:t.id})),...plans.filter(p=>isCard(p)).map(p=>({t:p.title,s:(p.who?'@'+p.who+' · ':'')+(p.day?fmtD(p.day):'Havuz'),g:'cal',d:p.day,w:p.who||'',pid:p.id}))].filter(x=>x.t.toLocaleLowerCase(TR).includes(q)||(x.w||'').toLocaleLowerCase(TR).includes(q)).slice(0,8);
 $('#cr').innerHTML=PAL.map((x,i)=>`<button class="row" data-pk="${i}">${esc(x.t)} <small>${esc(x.s||'')}</small></button>`).join('')||'<div class="row"><small>Sonuç yok</small></div>'};
function selBar(){let b=$('#selbar');if(!b){$('#bar').insertAdjacentHTML('afterbegin','<div id="selbar"></div>');b=$('#selbar')}b.style.display=SELM?'flex':'none';const hh=SELM?`<span>${SEL.size} seçili</span>${[['tm','Yarına'],['pl','Havuz'],['dn','Bitti'],['dl','Sil'],['x','Kapat']].map(([k,n])=>`<button data-sa="${k}">${n}</button>`).join('')}`:'';if(b.dataset.h!==hh){b.dataset.h=hh;b.innerHTML=hh}}
function selAct(k){const a=plans.filter(p=>SEL.has(p.id));if(k=='x'){SELM=false;SEL.clear();render();return}pushUndo();
 if(k=='dl')a.forEach(p=>softDel(p.id));else{a.forEach(p=>{if(k=='tm'){p.day=ymd(add(dt(p.day||TODAY()),1));p.moved=(p.moved||0)+1}else if(k=='pl')p.day=null;else setStatus(p,'done');p.remind_at=remind(p);p.notified=false});cache();sb.from('plans').upsert(a).then(r=>r.error&&offq(a,r.error))}
 SEL.clear();SELM=false;render()}
function aria(){const L={out:'Geri',prev:'Önceki',next:'Sonraki',today:'Bugün',set:'Ayarlar'};document.querySelectorAll('button[data-a]').forEach(b=>{const l=L[b.dataset.a];if(l)b.setAttribute('aria-label',l)});
 document.querySelectorAll('[data-pa=menu]').forEach(b=>b.setAttribute('aria-label','Plan listesi'));
 document.querySelectorAll('.pc').forEach(c=>{c.setAttribute('role','button');c.tabIndex=0;const t=c.querySelector('.tt');c.setAttribute('aria-label',t?t.textContent:'')});
 document.querySelectorAll('.dt').forEach(d=>{d.setAttribute('role','button');d.tabIndex=0;d.setAttribute('aria-label','Durumu değiştir')});
 document.querySelectorAll('.chip[data-dm],.chip[data-fl],.chip[data-sm],.chip[data-hb],.chip[data-pa],.tile').forEach(t=>{t.setAttribute('role','button');t.tabIndex=0});
 document.querySelectorAll('.tile').forEach(t=>t.setAttribute('aria-label',t.textContent+' ekle'));$('#q').setAttribute('aria-label','Hızlı ekle');
 const s=$('#sh>div');if(s){s.setAttribute('role','dialog');s.setAttribute('aria-modal','true')}}
let at;new MutationObserver(()=>{cancelAnimationFrame(at);at=requestAnimationFrame(()=>{aria();document.querySelectorAll('.pc').forEach(e=>e.classList.toggle('sel',SEL.has(e.dataset.id)));selBar();tit();polishIcons()})}).observe(document.body,{childList:true,subtree:true});
document.addEventListener('keydown',e=>{if((e.key=='Enter'||e.key==' ')&&e.target.matches&&e.target.matches('.pc,.dt,.chip,.tile')){e.preventDefault();e.target.click()}});
function focusMode(id){const p=plans.find(x=>x.id==id);if(!p)return;FID=id;if(navigator.wakeLock)navigator.wakeLock.request('screen').then(l=>WL=l).catch(()=>{});
 document.body.insertAdjacentHTML('beforeend',`<div id="focus"><div class="fc"><small>Odak modu</small><h1>${esc(p.title)}</h1><div id="ftm" class="ftm"></div><div class="strip" style="justify-content:center"><button class="big" data-fo="done" style="width:auto;padding:12px 28px">Bitir</button><button class="big" data-fo="x" style="width:auto;padding:12px 28px;background:#555">Kapat</button></div></div></div>`);
 const tick=()=>{const s=Math.max(0,Math.round((Date.now()-new Date(p.started_at||Date.now()))/1e3))+(p.spent||0)*60;$('#ftm').textContent=p2(Math.floor(s/3600))+':'+p2(Math.floor(s%3600/60))+':'+p2(s%60)};tick();FT=setInterval(tick,1e3)}
function endFocus(){clearInterval(FT);const f=$('#focus');if(f)f.remove();if(WL){WL.release();WL=null}}
async function notifSheet(skip){if(!skip){const r=await sb.from('prefs').select('*').maybeSingle();if(r.data)PF=r.data}const hs=[...Array(24).keys()];
 sheet(`<h2>Bildirim ayarları</h2><h2>Sessiz saatler</h2><div class="card"><select id="qs">${hs.map(h=>`<option value="${h}"${PF.quiet_start==h?' selected':''}>Başlangıç ${p2(h)}:00</option>`).join('')}</select><select id="qe">${hs.map(h=>`<option value="${h}"${PF.quiet_end==h?' selected':''}>Bitiş ${p2(h)}:00</option>`).join('')}</select></div><div class="strip">${[['morning','Sabah özeti'],['evening','Akşam kapanışı'],['weekly','Pazar değerlendirmesi']].map(([k,n])=>`<span class="chip${PF[k]?' on':''}" data-pf="${k}">${n}</span>`).join('')}</div><p class="hint">Sessiz saatte gelmesi gerekenler sabah gönderilir.</p>`)}
const savePF=()=>sb.from('prefs').upsert({user_id:user.id,quiet_start:+PF.quiet_start,quiet_end:+PF.quiet_end,morning:PF.morning,evening:PF.evening,weekly:PF.weekly}).then(err);
document.addEventListener('change',e=>{if(e.target.id=='qs'||e.target.id=='qe'){PF[e.target.id=='qs'?'quiet_start':'quiet_end']=+e.target.value;savePF()}});
document.body.insertAdjacentHTML('beforeend','<input type="file" id="icsf" accept=".ics,text/calendar" hidden>');
$('#icsf').onchange=async e=>{const f=e.target.files[0];if(!f)return;const tx=(await f.text()).replace(/\r?\n[ \t]/g,''),rows=[];
 for(const b of tx.split('BEGIN:VEVENT').slice(1)){const s=(b.match(/SUMMARY[^:]*:(.*)/)||[])[1],d=b.match(/DTSTART[^:]*:(\d{8})(T(\d{2})(\d{2})\d{2}(Z)?)?/);if(!s||!d)continue;let day=`${d[1].slice(0,4)}-${d[1].slice(4,6)}-${d[1].slice(6,8)}`,tm=d[2]?`${d[3]}:${d[4]}`:null;
  if(d[5]){const u=new Date(Date.UTC(+d[1].slice(0,4),+d[1].slice(4,6)-1,+d[1].slice(6,8),+d[3],+d[4]));day=ymd(u);tm=p2(u.getHours())+':'+p2(u.getMinutes())}
  rows.push({id:crypto.randomUUID(),title:s.trim().replace(/\\,/g,','),day,time:tm,weight:1,done:false,status:'todo',kind:tm?'plan':'task',pos:9999})}
 e.target.value='';if(!rows.length)return alert('Takvim dosyasında etkinlik bulunamadı.');pushUndo();rows.forEach(r=>{r.remind_at=remind(r);r.notified=false});plans.push(...rows);cache();close();render();sb.from('plans').insert(rows).then(r=>r.error&&offq(rows,r.error));toast(rows.length+' etkinlik eklendi')};
function handleAct(){const q=new URLSearchParams(location.search);let h=false;
 if(q.get('tamamla')){const p=plans.find(x=>x.id==q.get('tamamla'));if(p){setStatus(p,'done');save(p);toast('Tamamlandı')}h=true}
 if(q.get('ertele')){const p=plans.find(x=>x.id==q.get('ertele'));if(p){const t=new Date(Date.now()+36e5);p.day=ymd(t);p.time=p2(t.getHours())+':'+p2(t.getMinutes());save(p);toast('1 saat ertelendi')}h=true}
 if(q.get('ac')=='roll'){roll(TODAY());h=true}if(q.get('ac')=='rv'){V={l:'week',d:new Date()};render();review();h=true}
 if(h)history.replaceState(null,'',location.pathname)}
const _l3=load;load=async function(){await _l3();handleAct()};
document.addEventListener('click',e=>{const t=e.target;let x;
 if(SELM&&(x=t.closest('.pc'))&&!t.closest('[data-st],[data-nx]')){e.stopImmediatePropagation();const id=x.dataset.id;SEL.has(id)?SEL.delete(id):SEL.add(id);x.classList.toggle('sel');selBar();return}
 if(x=t.closest('[data-fl]')){e.stopImmediatePropagation();FLT=x.dataset.fl;localStorage.setItem('flt',FLT);render()}
 else if(x=t.closest('[data-sm]')){e.stopImmediatePropagation();SELM=!SELM;SEL.clear();render()}
 else if(x=t.closest('[data-sa]')){e.stopImmediatePropagation();selAct(x.dataset.sa)}
 else if(x=t.closest('[data-hb]')){e.stopImmediatePropagation();const p=plans.find(y=>y.id==x.dataset.hb),ds=ymd(V.d),L=(p.props||{}).log||[];p.props={...p.props,log:L.includes(ds)?L.filter(d=>d!=ds):[...L,ds]};save(p)}
 else if(x=t.closest('[data-top]')){e.stopImmediatePropagation();const id=x.dataset.top,ch=plans.filter(p=>p.day===TODAY()&&p.top&&p.id!=id);ch.forEach(p=>p.top=false);const p=plans.find(y=>y.id==id);p.top=true;cache();close();render();sb.from('plans').upsert([p,...ch]).then(r=>r.error&&offq([p,...ch],r.error))}
 else if(x=t.closest('[data-fm]')){e.stopImmediatePropagation();focusMode(x.dataset.fm)}
 else if(x=t.closest('[data-fo]')){e.stopImmediatePropagation();const p=plans.find(y=>y.id==FID);if(x.dataset.fo=='done'&&p){setStatus(p,'done');save(p)}endFocus()}
 else if(x=t.closest('[data-pf]')){e.stopImmediatePropagation();PF[x.dataset.pf]=!PF[x.dataset.pf];savePF();notifSheet(true)}
 else if(x=t.closest('[data-fs]')){e.stopImmediatePropagation();localStorage.setItem('fm',x.dataset.fs);applyLook();lookSheet()}
 else if(x=t.closest('[data-cb]')){e.stopImmediatePropagation();localStorage.setItem('cb',x.dataset.cb);applyLook();lookSheet()}
 else if(x=t.closest('[data-sn]')){e.stopImmediatePropagation();localStorage.setItem('snow',x.dataset.sn);applyLook();lookSheet()}},true);
const _p7=pact;
pact=async function(a,i){
 if(a=='nfs')notifSheet();else if(a=='icsin')$('#icsf').click();else if(a=='top')topSheet();else if(a=='sug')sugSheet();
 else if(a=='cap'){const v=prompt('Haftalık kapasite (saat)?',localStorage.getItem('cap')||30);if(v&&+v>0){localStorage.setItem('cap',+v);render()}}
 else if(a=='sy'){const y=V.d.getFullYear();summary(y+'-01-01',y+'-12-31',y+' yıl özeti')}
 else return _p7(a,i)};

/* ===== genel çevrimdışı, doğum günleri, katmanlar, hedefe bağlı planlar, paylaşım ===== */
addEventListener('offq',()=>toast('Çevrimdışı: değişiklik bağlanınca gönderilecek'));
addEventListener('offdone',e=>{toast(e.detail.ok+' değişiklik gönderildi'+(e.detail.bad?', '+e.detail.bad+' gönderilemedi':''));load()});
ICON.bday='🎂';NAME.bday='Doğum günü';ICON.anniv='💞';NAME.anniv='Yıldönümü';['day','week','month','year'].forEach(k=>ORDER[k].push('bday','anniv'));
const annual=(a,b)=>{const out=[];plans.filter(p=>(p.kind=='bday'||p.kind=='anniv')&&p.day).forEach(p=>{for(let y=+a.slice(0,4);y<=+b.slice(0,4);y++){const ds=`${y}-${p.day.slice(5)}`;if(ds>=a&&ds<=b)out.push({p,ds,n:y-+p.day.slice(0,4)})}});return out.sort((x,y)=>x.ds<y.ds?-1:1)};
const aChips=(a,b)=>{const l=annual(a,b);return l.length?`<div class="strip">${l.map(({p,ds,n})=>`<span class="chip" style="background:#d9528f30;color:#d9528f" data-id="${p.id}">${p.kind=='bday'?'🎂':'💞'} ${esc(p.title)}${n>0&&!(p.props||{}).noyear?' · '+n+(p.kind=='bday'?' yaş':'. yıl'):''} · ${fmtD(ds)}</span>`).join('')}</div>`:''};
const _vy5=vYear,_vm5=vMonth,_vw5=vWeek,_vd5=vDay;
vYear=function(){const y=V.d.getFullYear();return _vy5().replace('</h1>','</h1>'+aChips(y+'-01-01',y+'-12-31'))};
vMonth=function(){const y=V.d.getFullYear(),m=V.d.getMonth();return _vm5().replace('</h1>','</h1>'+aChips(`${y}-${p2(m+1)}-01`,`${y}-${p2(m+1)}-31`))};
vWeek=function(){const s=mon(V.d);return _vw5().replace('</h1>','</h1>'+aChips(ymd(s),ymd(add(s,6)))+'<div class="strip"><span class="chip" data-pa="wcard">Haftayı kart olarak paylaş</span></div>')};
vDay=function(){const ds=ymd(V.d);return _vd5().replace('<div class="strip">',aChips(ds,ds)+'<div class="strip">')};
const HID=new Set(JSON.parse(localStorage.getItem('hid')||'[]'));
function laySheet(){sheet(`<h2>Katmanlar</h2><p class="hint">Gizlediğin alanların planları hafta ve bugün sayfalarında görünmez.</p><div class="strip">${[...AREAS,''].map(a=>`<span class="chip${HID.has(a)?'':' on'}" data-hy="${a}">${a||'Alansız'}</span>`).join('')}</div>`)}
const gp=g=>{const l=(g.body||'').split('\n').filter(Boolean),k=plans.filter(x=>x.goal_id==g.id&&isCard(x));return {n:l.filter(x=>x[1]=='x').length+k.filter(x=>x.done).length,t:l.length+k.length,s:l.length,k:k.length}};
const goalSel=p=>{const g=plans.filter(x=>x.kind=='goal');return g.length?`<select id="egl"><option value="">Hedefe bağlı değil</option>${g.map(x=>`<option value="${x.id}"${p.goal_id==x.id?' selected':''}>🎯 ${esc(x.title)}</option>`).join('')}</select>`:''};
const linkedHtml=g=>{const a=plans.filter(x=>x.goal_id==g.id&&isCard(x));return a.length?`<h2>Bağlı planlar</h2><div class="card">${a.map(x=>`<div class="p${x.done?' done':''}"><div class="tt">${esc(x.title)}<small>${x.day?fmtD(x.day):'Havuz'}</small></div></div>`).join('')}</div>`:''};
function weekCard(){const s=mon(V.d),e=add(s,6),c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),col=getComputedStyle(document.documentElement).getPropertyValue('--ac').trim()||'#2f7de1',ft=z=>z+'px -apple-system,Segoe UI,sans-serif';
 x.fillStyle='#f6f6f9';x.fillRect(0,0,1080,1350);x.fillStyle=col;x.fillRect(0,0,1080,230);x.fillStyle='#fff';x.font='600 '+ft(64);x.fillText(`${s.getDate()} ${AY[s.getMonth()]} haftası`,60,120);x.font=ft(34);x.fillText(`${s.getDate()} ${AY[s.getMonth()].slice(0,3)} – ${e.getDate()} ${AY[e.getMonth()].slice(0,3)}`,60,180);
 for(let i=0;i<7;i++){const d=add(s,i),a=plans.filter(p=>p.day===ymd(d)&&isCard(p)).sort(by).slice(0,4),y=260+i*148;x.fillStyle='#fff';x.fillRect(40,y,1000,132);x.fillStyle=col;x.font='600 '+ft(36);x.fillText(GS[d.getDay()]+' '+d.getDate(),64,y+52);
  x.fillStyle='#222';x.font=ft(30);const t=a.map(p=>(p.time?p.time+' ':'')+p.title).join('  ·  ')||'Boş gün';x.fillText(t.length>46?t.slice(0,45)+'…':t,64,y+100)}
 c.toBlob(b=>{const f=new File([b],'hafta.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f],title:'Haftam'}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='hafta.png';a.click()}})}
function tplSheet(){sheet(`<h2>Şablonlarım</h2><div class="card">${TPLS.map(t=>`<div class="p"><div class="tt">${esc(t.name)}<small>${t.kind=='routine'?'Rutin':'Plan şablonu'} · ${t.tasks.length} madde</small></div><button data-ts="${t.id}">Paylaş</button><button data-td="${t.id}">Sil</button></div>`).join('')||'<div class="row"><small>Henüz şablon yok</small></div>'}</div>`)}
const SBL=new URLSearchParams(location.search).get('sablon');if(SBL){localStorage.setItem('sbl',SBL);history.replaceState(null,'',location.pathname)}
let INC=null;
async function tplIncoming(){const id=localStorage.getItem('sbl');if(!id)return;localStorage.removeItem('sbl');const r=await sb.rpc('shared_template',{tid:id});if(!r.data||!r.data[0])return alert('Şablon bulunamadı.');INC=r.data[0];
 sheet(`<h2>Şablon: ${esc(INC.name)}</h2><div class="card">${INC.tasks.slice(0,10).map(x=>`<div class="p"><div class="tt">${esc(x)}</div></div>`).join('')}</div><button class="big" data-pa="tpa">Şablonlarıma ekle</button>`)}
const _l4=load;load=async function(){await _l4();tplIncoming()};
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-hy]')){e.stopImmediatePropagation();const a=x.dataset.hy;HID.has(a)?HID.delete(a):HID.add(a);localStorage.setItem('hid',JSON.stringify([...HID]));render();laySheet()}
 else if(x=t.closest('[data-ts]')){e.stopImmediatePropagation();const tp=TPLS.find(y=>y.id==x.dataset.ts),u=`${location.origin}${location.pathname}?sablon=${tp.id}`;navigator.share?navigator.share({title:tp.name,text:tp.name+' şablonu',url:u}).catch(()=>{}):navigator.clipboard.writeText(u).then(()=>toast('Bağlantı kopyalandı'))}
 else if(x=t.closest('[data-td]')){e.stopImmediatePropagation();const id=x.dataset.td;TPLS=TPLS.filter(y=>y.id!=id);sb.from('templates').delete().eq('id',id).then(err);tplSheet()}},true);
const _p8=pact;
pact=async function(a,i){
 if(a=='lay')laySheet();else if(a=='wcard')weekCard();else if(a=='tpl')tplSheet();
 else if(a=='tpa'&&INC){const n={id:crypto.randomUUID(),name:INC.name,tasks:INC.tasks,kind:INC.kind};TPLS.push(n);sb.from('templates').insert(n).then(err);close();toast('Şablon eklendi')}
 else return _p8(a,i)};

/* ===== kartı kaydırarak yarına at / tamamla ===== */
function swStart(){DG.c.style.transition='none'}
function swMove(dx){const c=DG.c,thr=Math.min(100,c.offsetWidth*.35);c.style.transform=`translateX(${dx}px)`;const k=dx>thr?'r':dx<-thr?'l':'';
 if(k!==(c.dataset.sw||'')){if(k){if(navigator.vibrate)navigator.vibrate(12);c.dataset.sw=k;c.dataset.lb=k=='r'?'Yarına →':(c.classList.contains('done')?'← Geri al':'← Tamamla')}else{delete c.dataset.sw;delete c.dataset.lb}}}
function swEnd(dx,cancel){const c=DG.c,id=c.dataset.id,k=c.dataset.sw;DG=null;
 const kill=ev=>{ev.stopImmediatePropagation();ev.preventDefault();removeEventListener('click',kill,true)};addEventListener('click',kill,true);setTimeout(()=>removeEventListener('click',kill,true),400);
 c.style.transition='transform .22s ease,opacity .22s';
 if(cancel||!k){c.style.transform='';delete c.dataset.sw;delete c.dataset.lb;return}
 localStorage.setItem('swh','1');c.style.transform=`translateX(${k=='r'?'110%':'-110%'})`;c.style.opacity='0';
 setTimeout(()=>{k=='r'?nxt(id):swDone(id)},180)}
function swDone(id){const p=plans.find(x=>x.id==id);if(!p)return;pushUndo();LM=id;setStatus(p,p.done?'todo':'done');save(p)}
const _vw6=vWeek,_vd6=vDay;
vWeek=function(){const s=mon(V.d);return _vw6().replace('<div class="wk7">',`${COARSE&&!localStorage.getItem('swh')?'<p class="hint">Kartı sağa kaydır: yarına at · sola kaydır: tamamla</p>':''}<div class="strip dp">${Array.from({length:7},(_,i)=>{const d=add(s,i);return `<span class="chip${ymd(d)===TODAY()?' on':''}" data-sc="${i}">${GS[d.getDay()]} ${d.getDate()}</span>`}).join('')}</div><div class="wk7">`)};
vDay=function(){const h=_vd6(),n=[...h.matchAll(/<div class="ln-w[^"]*"><h3>([^<]*)/g)].map(m=>m[1]);
 return n.length?h.replace('<div class="lanes">','<div class="strip dp">'+n.map((x,i)=>`<span class="chip" data-sc="${i}">${x}</span>`).join('')+'</div><div class="lanes">'):h};
document.addEventListener('click',e=>{const x=e.target.closest('[data-sc]');if(!x)return;e.stopImmediatePropagation();const w=document.querySelector('.wk7,.lanes'),k=w&&w.children[+x.dataset.sc];if(k)w.scrollTo({left:k.offsetLeft-(w.clientWidth-k.clientWidth)/2,behavior:'smooth'})},true);

/* ===== gündem, akıllı erteleme, haftanın önceliği + canlılık paketi 2 ===== */
let LOADED=false,AX,PY=null,PR=0;
const COVERS=[['','Kart rengi yok'],['#2f7de1','Mavi'],['#27a36f','Yeşil'],['#e8832a','Turuncu'],['#d9528f','Pembe'],['#a259e6','Mor'],['#c98a00','Altın']];
const coverSel=p=>`<select id="ecv">${COVERS.map(([v,n])=>`<option value="${v}"${(p.cover||'')==v?' selected':''}>${n}</option>`).join('')}</select>`;
function agRender(){const t=TODAY(),it=plans.filter(p=>p.day&&isCard(p)&&fltOk(p)),sec=[],over=it.filter(p=>p.day<t&&!p.done).sort(by);let n=over.length;
 if(over.length)sec.push(['Gecikenler',over.map(pc).join('')]);
 for(let i=0;i<14;i++){const ds=ymd(add(new Date(),i)),l=it.filter(p=>p.day===ds&&(i==0||!p.done)).sort(by),tk=TK.filter(x=>x.due==ds&&x.status!='done'&&x.assignee==ME()),
  ex=(HOL[ds]?`<span class="chip hol">${esc(HOL[ds])}</span>`:'')+annual(ds,ds).map(({p})=>`<span class="chip" style="background:#d9528f30;color:#d9528f">${p.kind=='bday'?'🎂':'💞'} ${esc(p.title)}</span>`).join('');n+=l.filter(p=>!p.done).length;
  if(l.length||tk.length||ex)sec.push([(i==0?'Bugün':i==1?'Yarın':GN[dt(ds).getDay()])+' · '+fmtD(ds),(ex?`<div class="strip">${ex}</div>`:'')+l.map(pc).join('')+tk.map(x=>`<div class="card">${myRow(x)}</div>`).join('')])}
 const later=it.filter(p=>!p.done&&p.day>=ymd(add(new Date(),14))&&p.day<=ymd(add(new Date(),90))).sort((a,b)=>a.day<b.day?-1:1),pool=plans.filter(p=>!p.day&&!p.done&&isCard(p)&&fltOk(p));
 if(later.length)sec.push(['Daha sonra',later.map(pc).join('')]);if(pool.length)sec.push(['Havuz',pool.map(pc).join('')]);
 $('#app').innerHTML=`<nav><span><button class="mb" data-pa="menu">☰</button></span><span></span></nav><h1 class="hb">Gündem<small>${n} açık iş yaklaşıyor</small></h1>${fltChips()}${sec.map(([h,b])=>`<h2>${h}</h2>${b}`).join('')||'<p class="hint">☕ Önünde hiçbir şey yok, ne güzel.</p>'}`}
const _ds2=drawSide;drawSide=function(){_ds2();const m=document.querySelector('#side [data-pg=my]');if(m)m.insertAdjacentHTML('beforebegin',`<button class="si${P=='ag'?' on':''}" data-pg="ag"><i style="background:var(--warn)"></i>Gündem</button>`)};
function snoozeSheet(id){const p=plans.find(x=>x.id==id),o=[];if(new Date().getHours()<18)o.push(['eve','Bu akşam 19:00']);o.push(['tom','Yarın'],['mor','Yarın sabah 09:00'],['we','Hafta sonu'],['nw','Gelecek Pazartesi'],['pool','Havuza']);
 sheet(`<h2>${esc(p.title)} ne zaman?</h2><div class="card">${o.map(([k,n])=>`<button class="row" data-sz="${id}|${k}">${n}</button>`).join('')}</div>`)}
function snooze(id,k){const p=plans.find(x=>x.id==id),t=new Date(),d=t.getDay(),to=n=>ymd(add(t,n));pushUndo();if(stOf(p)=='doing')setStatus(p,'todo');
 if(k=='eve'){p.day=ymd(t);p.time='19:00'}else if(k=='tom')p.day=to(1);else if(k=='mor'){p.day=to(1);p.time='09:00'}else if(k=='we')p.day=to((6-d+7)%7||7);else if(k=='nw')p.day=to((8-d)%7||7);else p.day=null;
 if(p.time&&p.kind=='task')p.kind='plan';if(k!='pool')p.moved=(p.moved||0)+1;close();save(p)}
const wprio=s=>{const a=ymd(s),b=ymd(add(s,6)),l=plans.filter(p=>p.wtop&&p.day&&p.day>=a&&p.day<=b&&isCard(p)),dn=l.filter(p=>p.done).length;
 return `<div class="card"><div class="p"><div class="tt"><b>Haftanın öncelikleri</b><small>${l.length?dn+'/'+l.length+' tamam':'Henüz seçmedin'}</small></div><button data-pa="wp">Seç</button></div>${l.map(p=>`<div class="p${p.done?' done':''}" data-id="${p.id}"><span class="dt ${stOf(p)}" data-st="${p.id}"></span><div class="tt">${esc(p.title)}<small>${fmtD(p.day)}</small></div></div>`).join('')}</div>`};
const _vw7=vWeek;vWeek=function(){const s=mon(V.d);return _vw7().replace('<div class="strip dp">',wprio(s)+'<div class="strip dp">')};
function wpSheet(){const a=ymd(mon(V.d)),b=ymd(add(mon(V.d),6)),l=plans.filter(p=>p.day&&p.day>=a&&p.day<=b&&isCard(p)&&!p.done);
 sheet(`<h2>Haftanın 3 önceliği</h2><p class="hint">En fazla 3 iş seç. Hafta sayfasının üstünde sabit durur.</p><div class="card">${l.map(p=>`<div class="p"><div class="tt">${esc(p.title)}<small>${fmtD(p.day)}</small></div><button data-wp="${p.id}">${p.wtop?'★ Seçili':'☆ Seç'}</button></div>`).join('')||'<div class="row"><small>Bu hafta açık iş yok</small></div>'}</div>`)}
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-sz]')){e.stopImmediatePropagation();const [id,k]=x.dataset.sz.split('|');snooze(id,k)}
 else if(x=t.closest('[data-wp]')){e.stopImmediatePropagation();const p=plans.find(y=>y.id==x.dataset.wp),a=ymd(mon(V.d)),b=ymd(add(mon(V.d),6));if(!p.wtop&&plans.filter(y=>y.wtop&&y.day>=a&&y.day<=b&&y.id!=p.id).length>=3)return alert('En fazla 3 öncelik seçebilirsin.');p.wtop=!p.wtop;save(p);wpSheet()}
 else if(x=t.closest('[data-sd]')){e.stopImmediatePropagation();localStorage.setItem('snd',x.dataset.sd);snd('done');lookSheet()}},true);
const _p9=pact;pact=async function(a,i){if(a=='wp')wpSheet();else return _p9(a,i)};
document.body.appendChild($('#tabs'));
function sky(){const h=new Date().getHours(),w=WX&&WX[TODAY()],rain=w&&['🌧️','⛈️','🌦️'].includes(w.i);return (h<6?'sk-gece':h<10?'sk-sabah':h<16?'sk-gun':h<20?'sk-aksam':'sk-gece')+(rain?' sk-rain':w&&w.i=='☀️'&&h>=6&&h<20?' sk-sun':'')}
const nowLine=h=>{const n=new Date();return ymd(V.d)===TODAY()&&+h==n.getHours()?`<i class="nowl" style="top:${n.getMinutes()/60*100}%"></i>`:''};
const garden=h=>h.replace(/<i class="dot([^"]*)" style="[^"]*" data-g="day:(\d{4}-\d{2}-\d{2})"><\/i>/g,(m,c,d)=>{const n=plans.filter(p=>p.day===d&&p.done&&isCard(p)).length;return `<i class="dot gd${c}" data-g="day:${d}">${n?['🌱','🌿','🌼','🌸'][Math.min(n,4)-1]:''}</i>`});
function snd(k){if(localStorage.getItem('snd')!='1')return;try{AX=AX||new (window.AudioContext||window.webkitAudioContext)();const n=AX.currentTime;(k=='chime'?[523,659,784]:[880]).forEach((f,i)=>{const o=AX.createOscillator(),g=AX.createGain(),s=n+i*.12;o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(.0001,s);g.gain.exponentialRampToValueAtTime(.12,s+.02);g.gain.exponentialRampToValueAtTime(.0001,s+.25);o.connect(g);g.connect(AX.destination);o.start(s);o.stop(s+.3)})}catch(e){}}
function tit(){const n=$('#app nav');if(!n||n.querySelector('.nt'))return;const h=$('#app .hd,#app h1');if(!h)return;const tx=h.firstChild&&h.firstChild.nodeType==3?h.firstChild.textContent:h.textContent;n.insertAdjacentHTML('beforeend',`<b class="nt">${esc(tx.trim().slice(0,28))}</b>`)}
addEventListener('scroll',()=>{const h=$('#app .hd,#app h1'),e=$('#app nav .nt');if(!h)return;if(e)e.style.opacity=h.getBoundingClientRect().bottom<56?1:0;h.style.transformOrigin='left center';h.style.transform=`scale(${1-Math.min(.14,Math.max(0,scrollY)/500)})`},{passive:true});
function ptr(d){let e=$('#ptr');if(!e){document.body.insertAdjacentHTML('beforeend','<div id="ptr"><span>↓</span></div>');e=$('#ptr')}e.style.transform=`translate(-50%,${d-60}px)`;e.style.opacity=d?Math.min(1,d/80):0;e.firstChild.textContent=d>80?'↑':'↓'}
async function refresh(){const e=$('#ptr');e.classList.add('spin');e.firstChild.textContent='⟳';e.style.transform='translate(-50%,24px)';e.style.opacity=1;try{if(window.flushOff)await window.flushOff();await load()}catch(x){}setTimeout(()=>{e.classList.remove('spin');ptr(0)},400)}
document.addEventListener('touchstart',e=>{PY=(scrollY<=0&&!DG&&e.touches.length==1)?e.touches[0].clientY:null;PR=0},{passive:true});
document.addEventListener('touchmove',e=>{if(PY==null||DG)return;const dy=e.touches[0].clientY-PY;if(dy>0&&scrollY<=0){PR=dy;ptr(Math.min(dy,110))}else if(dy<-5)PY=null},{passive:true});
document.addEventListener('touchend',()=>{if(PY!=null&&PR>80)refresh();else if(PY!=null)ptr(0);PY=null;PR=0});
const _l5=load;load=async function(){try{await _l5()}finally{LOADED=true;render()}};

/* ===== özgün paket: hayat haritası, gün halkası, ışık, odak odası, deste, wrapped, zaman hediyesi ===== */
ORDER.life=ORDER.year;
let BIRTH=localStorage.getItem('birth')||'',DECK=[],WR=null,CH=null,ROOM=localStorage.getItem('room')||'',UN='',GU=null,gsT=null;
function vLife(){if(!BIRTH)return `<h1 class="hb">Hayat haritası</h1><div class="card"><input id="bd2" type="date"></div><button class="big" data-pa="bset">Doğum tarihimi kaydet</button><p class="hint">Her nokta yaşadığın bir hafta. Doğum tarihin sadece senin hesabında saklanır.</p>`;
 const w0=mon(dt(BIRTH)),N=85*52,cur=Math.round((mon(new Date())-w0)/6048e5),ss=plans.filter(p=>p.kind=='season'&&p.day),dn={};plans.filter(p=>p.done&&p.day).forEach(p=>{const k=ymd(mon(dt(p.day)));dn[k]=(dn[k]||0)+1});let g='';
 for(let k=0;k<N;k++){const d=ymd(add(w0,k*7)),s=ss.find(x=>x.day<=d&&(x.end_day||x.day)>=d),n=dn[d]||0,past=k<cur;if(k%52==0)g+=`<span class="ly">${k%520==0?k/52:''}</span>`;
  g+=`<i class="lw${k==cur?' now':''}" data-g="week:${d}" style="${s?`background:${s.color||'#0a84ff'};opacity:${past?1:.4}`:past?`background:color-mix(in srgb,var(--ac) ${18+Math.min(n,6)*12}%,var(--sep));opacity:1`:''}"></i>`}
 return `<h1 class="hb">Hayat haritası<small>${cur} hafta yaşadın · %${Math.round(cur/N*100)}</small></h1><div class="strip">${ss.map(p=>`<span class="chip" style="background:${p.color||'#0a84ff'}30;color:${p.color||'#0a84ff'}" data-id="${p.id}">${esc(p.title)}</span>`).join('')}<span class="chip" data-tile="season">+ Dönem</span></div><div class="life">${g}</div>`}
function ringHtml(a){const R=96,cx=130,cy=130,pt=(h,r)=>{const t=h/24*Math.PI*2-Math.PI/2;return[cx+r*Math.cos(t),cy+r*Math.sin(t)]},ds=ymd(V.d),w=WX&&WX[ds],tm=s=>+s.slice(0,2)+ +s.slice(3)/60;
 const arc=(s,e,col,wd,id,r=R)=>{const[x1,y1]=pt(s,r),[x2,y2]=pt(e,r);return `<path ${id?`data-id="${id}"`:''} d="M${x1} ${y1} A${r} ${r} 0 ${(e-s)>12?1:0} 1 ${x2} ${y2}" fill="none" stroke="${col}" stroke-width="${wd}" stroke-linecap="round"/>`};
 let sv=`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="var(--sep)" stroke-width="20"/>`;if(w&&w.sr)sv+=arc(tm(w.sr),tm(w.ss),'#ffd36a88',6,'',R+16);
 const t=a.filter(p=>p.time&&p.kind!='note'),mins=t.reduce((s,p)=>s+(p.est||45),0);t.forEach(p=>sv+=arc(tm(p.time),Math.min(24,tm(p.time)+(p.est||45)/60),AC[p.area]||MC[V.d.getMonth()],20,p.id));
 [0,6,12,18].forEach(h=>{const[x,y]=pt(h,R+30);sv+=`<text x="${x}" y="${y+4}" text-anchor="middle" font-size="11" fill="var(--l2)">${h}</text>`});
 if(ds===TODAY()){const n=new Date(),h=n.getHours()+n.getMinutes()/60,[x1,y1]=pt(h,R-18),[x2,y2]=pt(h,R+18);sv+=`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--bad)" stroke-width="3" stroke-linecap="round"/>`}
 sv+=`<text x="${cx}" y="${cy}" text-anchor="middle" font-size="30" font-weight="600" fill="var(--l)">${Math.min(100,Math.round(mins/960*100))}%</text><text x="${cx}" y="${cy+20}" text-anchor="middle" font-size="12" fill="var(--l2)">günün dolu</text>`;
 const u=a.filter(p=>!p.time||p.kind=='note').sort(by);return `<div class="ringw"><svg viewBox="0 0 260 260" width="100%" style="max-width:320px" role="img" aria-label="Gün halkası">${sv}</svg></div>${u.length?`<h2>Zamansız işler</h2>${u.map(pc).join('')}`:''}`}
const nightH=h=>{const w=WX&&WX[ymd(V.d)];return !!(w&&w.sr&&(+h<+w.sr.slice(0,2)||+h>+w.ss.slice(0,2)))};
function deckOpen(){DECK=plans.filter(p=>!p.day&&!p.done&&isCard(p));if(!DECK.length)return toast('Havuz temiz ✨');deckShow()}
function deckShow(){const o=$('#deck');if(o)o.remove();const p=DECK[0];if(!p){toast('Havuz ayıklandı ✨');return}
 document.body.insertAdjacentHTML('beforeend',`<div id="deck"><div class="dk"><small>${DECK.length} iş kaldı</small><div class="dc" id="dc"><h1>${p.icon||''} ${esc(p.title)}</h1><small>${[p.est?'~'+p.est+' dk':'',p.area||''].filter(Boolean).join(' · ')}</small></div><div class="strip" style="justify-content:center"><button class="chip" data-dka="skip">← Sonra</button><button class="chip on" data-dka="go">↑ Başla</button><button class="chip" data-dka="today">Bugün →</button></div><button class="ctr" data-dka="close">Kapat</button></div></div>`);
 const c=$('#dc');let x0,y0,on=0;c.style.touchAction='none';c.onpointerdown=e=>{on=1;x0=e.clientX;y0=e.clientY;c.setPointerCapture(e.pointerId);c.style.transition='none'};
 c.onpointermove=e=>{if(on)c.style.transform=`translate(${e.clientX-x0}px,${e.clientY-y0}px) rotate(${(e.clientX-x0)/20}deg)`};
 c.onpointerup=e=>{if(!on)return;on=0;const dx=e.clientX-x0,dy=e.clientY-y0;c.style.transition='transform .2s';if(dx>90)dkAct('today');else if(dx<-90)dkAct('skip');else if(dy<-90)dkAct('go');else c.style.transform=''}}
function dkAct(a){const p=DECK[0];if(a=='close'){$('#deck').remove();return}if(a=='skip'){DECK.push(DECK.shift());return deckShow()}pushUndo();p.day=TODAY();if(a=='go')setStatus(p,'doing');DECK.shift();save(p);deckShow()}
function wrapped(y){y=String(y);const ps=plans.filter(p=>p.day&&p.day.startsWith(y)&&isCard(p)),dn=ps.filter(p=>p.done),min=ps.reduce((s,p)=>s+(p.spent||0),0),mo=Array(12).fill(0),ar={},days=new Set();
 dn.forEach(p=>{mo[+p.day.slice(5,7)-1]++;const k=p.area||'Diğer';ar[k]=(ar[k]||0)+1;days.add(p.day)});let best=0,cur=0;for(let d=dt(y+'-01-01');d.getFullYear()==+y;d=add(d,1)){days.has(ymd(d))?best=Math.max(best,++cur):cur=0}
 const bm=mo.indexOf(Math.max(...mo)),ba=Object.entries(ar).sort((a,b)=>b[1]-a[1])[0];
 WR={y,i:0,slides:[[y,'senin yılın','Birlikte bakalım'],[dn.length,'iş tamamladın',`${ps.length} planının %${Math.round(dn.length/(ps.length||1)*100)}'i`],[Math.round(min/60),'saat odaklandın','Yapılıyor sayacıyla'],dn.length?[AY[bm],'en verimli ayın',`${mo[bm]} iş bitirdin`]:null,ba?[ba[0],'en çok emek verdiğin alan',`${ba[1]} iş`]:null,[best,'gün üst üste','en uzun serin'],['🎉','Yeni yıla hazırsın','Paylaşmak için dokun']].filter(Boolean)};wrShow()}
function wrShow(){const o=$('#wr');if(o)o.remove();const s=WR.slides[WR.i],n=WR.slides.length;
 document.body.insertAdjacentHTML('beforeend',`<div id="wr" style="background:linear-gradient(160deg,${MC[(WR.i*3+2)%12]},#111)"><div class="wz-bar">${WR.slides.map((_,k)=>`<i class="${k<=WR.i?'on':''}"></i>`).join('')}</div><button class="wz-x" data-wn="x">✕</button><div class="wz-s"><div class="wz-k">${esc(String(s[0]))}</div><div class="wz-t">${esc(s[1])}</div><small>${esc(s[2]||'')}</small></div>${WR.i==n-1?'<button class="big wz-sh" data-wn="s">Paylaş</button>':''}<span class="wz-p" data-wn="p"></span><span class="wz-n" data-wn="n"></span></div>`)}
function wrShare(){const c=document.createElement('canvas');c.width=1080;c.height=1350;const x=c.getContext('2d'),g=x.createLinearGradient(0,0,0,1350);g.addColorStop(0,MC[5]);g.addColorStop(1,'#111');x.fillStyle=g;x.fillRect(0,0,1080,1350);x.fillStyle='#fff';x.font='700 120px system-ui,sans-serif';x.fillText(WR.y,70,200);
 WR.slides.slice(1,-1).forEach((s,i)=>{x.font='700 84px system-ui,sans-serif';x.fillText(String(s[0]),70,360+i*190);x.font='36px system-ui,sans-serif';x.fillText(s[1],70,410+i*190)});
 c.toBlob(b=>{const f=new File([b],'yil.png',{type:'image/png'});if(navigator.canShare&&navigator.canShare({files:[f]}))navigator.share({files:[f]}).catch(()=>{});else{const a=document.createElement('a');a.href=URL.createObjectURL(b);a.download='yil.png';a.click()}})}
async function myUN(){if(!UN){const r=await sb.rpc('my_username');UN=r.data||ME().split('@')[0]}return UN}
async function roomJoin(code){await myUN();if(CH)CH.unsubscribe();ROOM=code.toUpperCase();localStorage.setItem('room',ROOM);CH=sb.channel('room:'+ROOM,{config:{presence:{key:ME()}}});
 CH.on('presence',{event:'sync'},()=>{const h=$('#sh h2');if($('#sh').classList.contains('o')&&h&&h.textContent.startsWith('Oda '))roomSheet()}).on('broadcast',{event:'done'},({payload})=>toast(`${payload.name} ${payload.min} dk odaklandı 🎉`)).subscribe(async s=>{if(s==='SUBSCRIBED')await CH.track({name:UN,t:0})})}
function roomSheet(){if(!CH)return sheet(`<h2>Birlikte odaklan</h2><p class="hint">Bir oda aç, kodu arkadaşlarınla paylaş. Aynı anda çalışırken birbirinizi görürsünüz.</p><div class="card"><input id="rc" placeholder="Oda kodu" value="${esc(ROOM)}" autocapitalize="characters"></div><button class="big" data-pa="rj">Katıl</button><button class="ctr" data-pa="rn">Yeni oda aç</button>`);
 const st=CH.presenceState(),me=(st[ME()]||[])[0];sheet(`<h2>Oda ${esc(ROOM)}</h2><div class="card">${Object.values(st).map(v=>v[0]).map(x=>`<div class="p"><div class="tt">${esc(x.name)}<small>${x.t?esc(x.task||'Odakta')+' · '+Math.round((Date.now()-x.t)/6e4)+' dk':'Odada'}</small></div></div>`).join('')}</div>${me&&me.t?'<button class="big" data-pa="rf">Bitir</button>':'<button class="big" data-pa="rs">Odağa başla</button>'}<div class="card" style="margin-top:12px"><button class="row" data-cp="${esc(location.origin+location.pathname+'?oda='+ROOM)}">Oda bağlantısını kopyala</button><button class="row red" data-pa="rl">Odadan ayrıl</button></div>`)}
const ODA=new URLSearchParams(location.search).get('oda');if(ODA){localStorage.setItem('oda',ODA);history.replaceState(null,'',location.pathname)}
function giftSheet(){GU=null;sheet(`<h2>Zaman hediye et</h2><div class="card"><input id="gu" placeholder="Arkadaşının kullanıcı adı" autocomplete="off"><div id="gs"></div><input id="gd" type="date" value="${ymd(V.d)}"><input id="gt" type="time" value="18:00"><select id="gm"><option value="30">30 dk</option><option value="60" selected>1 saat</option><option value="90">1,5 saat</option><option value="120">2 saat</option></select><input id="gx" placeholder="Not (isteğe bağlı)"></div><button class="big" data-pa="gsend">Hediye et</button>`)}
async function giftIncoming(){const r=await sb.from('gifts').select('*').eq('status','pending').eq('to_email',ME());if(!r.data||!r.data.length)return;
 sheet(`<h2>Sana zaman hediye edildi 🎁</h2><div class="card">${r.data.map(g=>`<div class="p"><div class="tt">${esc(g.from_name)}<small>${fmtD(g.day)} ${g.time} · ${g.mins} dk${g.msg?' · '+esc(g.msg):''}</small></div><button data-ga="${g.id}|1">Kabul</button><button data-ga="${g.id}|0">Hayır</button></div>`).join('')}</div>`);window.GIFTS=r.data}
document.addEventListener('input',e=>{if(e.target.id!='gu')return;clearTimeout(gsT);const q=e.target.value.trim();if(q.length<2){$('#gs').innerHTML='';return}
 gsT=setTimeout(async()=>{const r=await sb.rpc('find_users',{q});$('#gs').innerHTML=(r.data||[]).map(u=>`<button class="row" data-gu="${esc(u.email)}|${esc(u.name)}">${esc(u.name)}</button>`).join('')||'<div class="row"><small>Kullanıcı bulunamadı</small></div>'},250)});
document.addEventListener('click',e=>{const t=e.target;let x;
 if(x=t.closest('[data-lv]')){e.stopImmediatePropagation();V.l='life';render(1)}
 else if(x=t.closest('[data-dka]')){e.stopImmediatePropagation();dkAct(x.dataset.dka)}
 else if(x=t.closest('[data-wn]')){e.stopImmediatePropagation();const k=x.dataset.wn;if(k=='x'){$('#wr').remove()}else if(k=='s')wrShare();else{WR.i=Math.max(0,Math.min(WR.slides.length-1,WR.i+(k=='n'?1:-1)));wrShow()}}
 else if(x=t.closest('[data-gu]')){e.stopImmediatePropagation();const [em,nm2]=x.dataset.gu.split('|');GU={email:em,name:nm2};$('#gu').value=nm2;$('#gs').innerHTML=''}
 else if(x=t.closest('[data-ga]')){e.stopImmediatePropagation();const [id,ok]=x.dataset.ga.split('|'),g=(window.GIFTS||[]).find(y=>y.id==id);sb.from('gifts').update({status:ok=='1'?'accepted':'declined'}).eq('id',id).then(err);
  if(ok=='1'&&g){const p={id:crypto.randomUUID(),title:`🎁 ${g.from_name} ile`,day:g.day,time:g.time,est:g.mins,weight:1,done:false,status:'todo',kind:'plan',pos:9999};save(p);toast('Takvimine eklendi')}close()}},true);
const _p10=pact;
pact=async function(a,i){
 if(a=='bset'){const v=$('#bd2').value;if(!v)return;BIRTH=v;localStorage.setItem('birth',v);sb.from('prefs').upsert({user_id:user.id,birth:v}).then(err);render()}
 else if(a=='deck')deckOpen();
 else if(a=='wr')wrapped(V.d.getFullYear());
 else if(a=='room')roomSheet();
 else if(a=='rn')roomJoin(Math.random().toString(36).slice(2,8)).then(roomSheet);
 else if(a=='rj'){const c=$('#rc').value.trim();if(c)roomJoin(c).then(roomSheet)}
 else if(a=='rs'){const d=plans.find(p=>stOf(p)=='doing');await CH.track({name:UN,task:d?d.title:'',t:Date.now()});roomSheet()}
 else if(a=='rf'){const me=(CH.presenceState()[ME()]||[])[0],min=me&&me.t?Math.round((Date.now()-me.t)/6e4):0;CH.send({type:'broadcast',event:'done',payload:{name:UN,min}});await CH.track({name:UN,t:0});roomSheet()}
 else if(a=='rl'){CH.unsubscribe();CH=null;ROOM='';localStorage.removeItem('room');roomSheet()}
 else if(a=='gift')giftSheet();
 else if(a=='gsend'){if(!GU)return alert('Listeden bir arkadaş seç.');await myUN();const d=$('#gd').value,tm=$('#gt').value,mins=+$('#gm').value,g={id:crypto.randomUUID(),from_name:UN,to_email:GU.email,to_name:GU.name,day:d,time:tm,mins,msg:$('#gx').value.trim()||null};
  const r=await sb.from('gifts').insert(g);if(r.error)return alert(r.error.message);save({id:crypto.randomUUID(),title:`🎁 ${GU.name} ile`,day:d,time:tm,est:mins,weight:1,done:false,status:'todo',kind:'plan',pos:9999});close();toast('Hediye gönderildi')}
 else return _p10(a,i)};
const _l6=load;load=async function(){await _l6();const r=await sb.from('prefs').select('birth').maybeSingle();if(r.data&&r.data.birth){BIRTH=r.data.birth;localStorage.setItem('birth',BIRTH)}
 const o=localStorage.getItem('oda');if(o){localStorage.removeItem('oda');await roomJoin(o);roomSheet()}else if(ROOM&&!CH)roomJoin(ROOM);giftIncoming()};
/* ===== anlama motoru: yazılan cümleden tarih, saat, alan, tür çıkarır (cihazda, kurallarla) ===== */
const NM={ı:'i',İ:'i',I:'i',ş:'s',Ş:'s',ğ:'g',Ğ:'g',ü:'u',Ü:'u',ö:'o',Ö:'o',ç:'c',Ç:'c'},NOR=s=>s.replace(/./g,c=>NM[c]||c.toLowerCase());
const WD=['pazar','pazartesi','sali','carsamba','persembe','cuma','cumartesi'],MN=['ocak','subat','mart','nisan','mayis','haziran','temmuz','agustos','eylul','ekim','kasim','aralik'];
const NUMW={bir:1,iki:2,uc:3,dort:4,bes:5,yarim:.5},STOP=new Set('bir ve ile icin de da mi mu ben bu su o ama gibi cok daha en her ne'.split(' '));
const LEXB={'İş':'toplanti rapor sunum mail eposta proje musteri teslim ofis deploy sprint brifing butce gorusme','Okul':'ders odev sinav vize final quiz okul tez makale lab kurs seminer','Kişisel':'dis doktor hekim ilac muayene saglik tahlil kontrol berber kuafor bakim meditasyon kitap randevu','Spor':'kosu spor antrenman salon fitness yuzme yuruyus bisiklet yoga pilates futbol basketbol tenis gym','Sosyal':'sinema bulusma kahve parti dugun konser tiyatro arkadas aile ziyaret piknik gezi tatil kutlama yemek','Ev':'market sut ekmek yumurta alisveris camasir temizlik bulasik fatura tamir tadilat mutfak bahce kira aidat'};
const LB=[];Object.entries(LEXB).forEach(([a,w])=>w.split(' ').forEach(s=>LB.push([s,a])));
let LEX=JSON.parse(localStorage.getItem('lex')||'{}');
const cap=s=>s?s[0].toLocaleUpperCase('tr')+s.slice(1):s,PLANW=/toplanti|randevu|bulusma|sinema|konser|\bmac\b|ucus|seyahat|dugun|parti|sinav|\bders\b|gorusme|muayene|rezervasyon/,EVEW=/sinema|yemek|konser|\bmac\b|parti|bulusma|tiyatro|dugun/;
function understand(text){let s=text.replace(/\s+/g,' ').trim(),n=NOR(s);const now=new Date(),td=ymd(now),o={reasons:[]};
 const cut=re=>{const m=re.exec(n);if(!m)return null;const i=m.index,l=m[0].length;s=s.slice(0,i)+' '.repeat(l)+s.slice(i+l);n=n.slice(0,i)+' '.repeat(l)+n.slice(i+l);return m};
 const nextWd=(w,k)=>{const t=WD.indexOf(w);if(k=='next')return ymd(add(mon(add(now,7)),(t+6)%7));let d=(t-now.getDay()+7)%7;return ymd(add(now,d||7))};
 let m,day,pool=false;
 if(m=cut(/#([a-z]+)/)){const a=AREAS.find(x=>NOR(x)==m[1]);if(a){o.area=a;o.explicit=true}}
 if(m=cut(/@([a-z0-9_.]+)/)){o.who=cap(m[1])}
 if(m=cut(/^not\s*[:\-]\s*/)){o.note=true}
 if(m=cut(/\bhatirlat\w*\b/)){o.remind=true}
 if(m=cut(/\bhafta ici(?: her gun)?\b/))o.repeat='weekdays';
 else if(m=cut(/\bher (gun|hafta|ay|pazartesi|sali|carsamba|persembe|cuma|cumartesi|pazar)\b/)){o.repeat=m[1]=='gun'?'daily':m[1]=='ay'?'monthly':'weekly';if(WD.includes(m[1]))o.wd=m[1]}
 if(m=cut(/\bher (sabah|aksam)\b/)){o.repeat='daily';o.part=m[1]}
 if(m=cut(/\bbu aksam\b/)){day=td;o.part='aksam'}
 else if(m=cut(/\bbugun\b/))day=td;
 else if(m=cut(/\byarin\b/))day=ymd(add(now,1));
 else if(m=cut(/\b(?:obur gun|ertesi gun)\b/))day=ymd(add(now,2));
 else if(m=cut(/\b(\d+|bir|iki|uc|dort|bes) gun sonra\b/))day=ymd(add(now,NUMW[m[1]]||+m[1]));
 else if(m=cut(/\bhafta sonu\b/))day=nextWd('cumartesi');
 else if(m=cut(/\b(haftaya |gelecek |onumuzdeki |bu )?(pazartesi|sali|carsamba|persembe|cumartesi|cuma|pazar)(?:[a-z']{0,3})\b/))day=nextWd(m[2],(m[1]||'').match(/haftaya|gelecek|onumuz/)?'next':'');
 else if(m=cut(/\b(?:haftaya|gelecek hafta|onumuzdeki hafta)\b/))day=ymd(add(now,7));
 else if(m=cut(/\b(\d{1,2})[./](\d{1,2})[./](\d{2,4})\b/)){const y=+m[3]<100?2000+ +m[3]:+m[3];day=ymd(new Date(y,+m[2]-1,+m[1]));o.yearGiven=true}
 else if(m=cut(/\b(\d{1,2})\s*(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:[a-z']{0,3})?(?:\s+(\d{4}))?\b/)){if(m[3])o.yearGiven=true;let y=+(m[3]||now.getFullYear()),d=new Date(y,MN.indexOf(m[2]),+m[1]);if(!m[3]&&d<add(now,-1))d.setFullYear(y+1);day=ymd(d)}
 else if(m=cut(/\bayin (\d{1,2})(?:[a-z']{0,3})\b/)){let d=new Date(now.getFullYear(),now.getMonth(),+m[1]);if(d<add(now,-1))d.setMonth(d.getMonth()+1);day=ymd(d)}
 else if(m=cut(/\b(bir ara|ileride|ilerde|havuza?)\b/))pool=true;
 const p2=x=>String(x).padStart(2,'0'),conv=(h,mi,p)=>{h=+h;if(p=='ogle'&&h<7)h+=12;else if(p=='aksam'&&h<12)h+=12;else if(p=='gece'&&h>=6&&h<12)h+=12;else if(p=='gece'&&h==12)h=0;return p2(h)+':'+p2(mi||0)};
 let tm=null,approx=false,bare=0;
 if(m=cut(/\b(\d{1,2}):(\d{2})\b/))tm=p2(+m[1])+':'+m[2];
 else if(m=cut(/\b([01]?\d|2[0-3])\.([0-5]\d)\b(?!\.\d)/))tm=p2(+m[1])+':'+m[2];
 else if(m=cut(/\b(sabah|ogleden sonra|ogle|aksam|gece)\s+(?:saat\s+)?(\d{1,2})(?:[:.](\d{2}))?(?:\s*'?(?:te|ta|de|da))?\b/))tm=conv(m[2],m[3],m[1].startsWith('ogle')?'ogle':m[1]);
 else if(m=cut(/\bsaat\s+(\d{1,2})(?:[:.](\d{2}))?\b/))tm=p2(+m[1])+':'+(m[2]||'00');
 else if(m=cut(/\b(\d{1,2})(?:[.](\d{2}))?\s*'?\s*(?:te|ta|de|da)\b/)){let h=+m[1];if(h<=23){if(h<=6){h+=12}else if(h<=11)bare=h;tm=p2(h)+':'+(m[2]||'00')}}
 if(m=cut(/\b(ogleden sonra|oglen|ogle|sabah|aksam|gece yarisi|gece)\b/)){if(!tm){const P={'ogleden sonra':'15:00',oglen:'12:00',ogle:'12:00',sabah:'09:00',aksam:'19:00','gece yarisi':'00:00',gece:'21:00'};tm=P[m[1]];approx=true}}
 if(!tm&&o.part){tm={sabah:'09:00',aksam:'19:00'}[o.part];approx=true}
 if(m=cut(/\b(?:yaklasik )?(\d+(?:[.,]\d+)?|yarim|bir|iki|uc|dort|bes)\s*(saat|dakika|dk|sa)\b/)){const v=NUMW[m[1]]||parseFloat(m[1].replace(',','.'));o.est=Math.round(/^s/.test(m[2])?v*60:v)}
 let pm=/(?:^|\s)([A-Za-zçğıöşüÇĞİÖŞÜ]{2,})\s+ile\b/.exec(s)||/\b([A-ZÇĞİÖŞÜ][a-zçğıöşü]+)'?(?:y?la|y?le)\b/.exec(s);
 const isKw=t=>Object.keys(LEX).some(k=>t.startsWith(k))||LB.some(([k])=>t.startsWith(k));
 if(!o.who&&pm){const w=NOR(pm[1]);if(!isKw(w)&&!STOP.has(w)&&!/^\d/.test(w)&&!PLANW.test(w))o.who=cap(pm[1])}
 s=s.replace(/\s+/g,' ').replace(/^[\s,.;:\-–]+|[\s,.;:\-–]+$/g,'');n=NOR(s);
 const parts=s.split(',').map(x=>x.trim()).filter(Boolean);
 if(parts.length>=2&&parts.every(x=>x.split(' ').length<=4)){let items=parts.slice(),verb='';const last=parts[parts.length-1].split(' ');if(last.length>1&&parts.slice(0,-1).every(x=>x.split(' ').length==1)){verb=last[last.length-1];items[items.length-1]=last.slice(0,-1).join(' ')}o.items=items.map(cap);o.verb=verb;o.listTitle=verb=='al'?'Alışveriş':'Liste';o.asList=true}
 o.title=cap(s);if(o.who)o.title=o.title.replace(new RegExp(o.who,'i'),o.who);
 const ag=o.explicit?{guess:[]}:areaGuess(n);if(!o.area&&ag.area&&ag.score>=.8){o.area=ag.area;o.reason=ag.why;o.areaU=ag.conf<.6||ag.score<1.5}o.guess=ag.guess||[];
 if(bare&&(o.area=='Sosyal'||EVEW.test(n))){tm=p2(bare+12)+tm.slice(2)}else if(bare){o.tmAlt=[p2(bare)+tm.slice(2),p2(bare+12)+tm.slice(2)];o.tmU=true}
 if(approx)o.tmU=true;o.time=tm;
 let kind='task';
 if(/dogum gun/.test(n))kind='bday';else if(/yildonum/.test(n))kind='anniv';else if(o.remind)kind='remind';else if(o.note)kind='note';else if(o.items)kind='list';else if(o.repeat=='daily'&&!tm)kind='habit';else if(tm||PLANW.test(n))kind='plan';
 o.kind=kind;
 if(pool)day=null;else if(day===undefined){if(o.wd)day=nextWd(o.wd);else if(kind=='bday'||kind=='anniv')day=td;else if(kind=='plan'&&tm)day=tm>hm()?td:ymd(add(now,1));else day=V.l=='day'?ymd(V.d):td}
 o.day=day;return o}

/* ---- önizleme çipleri, düzeltme ve kişisel öğrenme ---- */
const KN={plan:'Plan',task:'Görev',list:'Liste',note:'Not',habit:'Alışkanlık',remind:'Hatırlatma',bday:'Doğum günü',anniv:'Yıldönümü'},RPL={daily:'her gün',weekdays:'hafta içi',weekly:'her hafta',monthly:'her ay'};
let PVO={},PVM='',PVS='#q',PVR=null,lxT;
const dayLabel=d=>d===TODAY()?'Bugün':d===ymd(add(new Date(),1))?'Yarın':GS[dt(d).getDay()]+' '+fmtD(d);
function pvMerge(r,o){r=JSON.parse(JSON.stringify(r));const now=new Date();
 if(o.date!==undefined){const v=o.date;r.day=v=='t'?ymd(now):v=='y'?ymd(add(now,1)):v=='we'?ymd(add(now,(6-now.getDay()+7)%7||7)):v=='nw'?ymd(add(now,7)):null}
 if(o.time!==undefined){r.time=o.time=='none'?null:o.time;r.tmU=false;r.tmAlt=null}
 if(o.area!==undefined)r.area=o.area||null;
 if(o.kind){r.kind=o.kind;if(o.kind=='list'&&r.items)r.asList=true;if(o.kind=='task'&&r.items)r.asList=false}
 if(o.asList!==undefined&&r.items)r.asList=o.asList;return r}
function toRows(r){const b={weight:1,done:false,status:'todo',pos:9999,area:r.area||null,who:r.who||null,est:r.est||null,repeat:r.repeat||null},id=()=>crypto.randomUUID();
 if(r.items&&r.asList)return [{...b,id:id(),title:r.listTitle,day:r.day,time:null,kind:'list',body:r.items.map(x=>'[ ] '+x).join('\n')}];
 if(r.items)return r.items.map(x=>({...b,id:id(),title:cap(x+(r.verb?' '+r.verb:'')),day:r.day,time:null,kind:'task'}));
 const k=r.kind,row={...b,id:id(),title:r.title,day:r.day,time:r.time,kind:k};
 if(k=='habit'){row.props={log:[]};row.repeat=null;row.time=null}else if(k=='remind')row.remind_min=0;
 else if(k=='bday'||k=='anniv'){row.time=null;row.repeat=null;if(!r.yearGiven)row.props={noyear:true};if(!row.day)row.day=TODAY()}else if(k=='note')row.time=null;
 return [row]}
quick=function(txt){const parts=txt.split(/[;\n]+/).map(x=>x.trim()).filter(Boolean);if(!parts.length)return;const rows=[];
 parts.forEach(t=>rows.push(...toRows(pvMerge(understand(t),parts.length==1?PVO:{}))));PVO={};PVM='';pvDraw();
 const f=rows[0];if(f&&f.day){P='cal';V={l:'day',d:dt(f.day)}}rows.forEach(r=>save(r))};
function learn(title,area){NOR(title).split(/[^a-z0-9]+/).filter(x=>x.length>=4&&!STOP.has(x)).slice(0,3).forEach(x=>{const k=x.slice(0,6);if(area)LEX[k]=area;else delete LEX[k]});
 localStorage.setItem('lex',JSON.stringify(LEX));clearTimeout(lxT);lxT=setTimeout(()=>sb.from('prefs').upsert({user_id:user.id,lex:LEX}).then(()=>{}),800)}
function pvDraw(){const out=$(PVS=='#q'?'#pv':'#pv2');document.querySelectorAll('#pv,#pv2').forEach(e=>{if(e!==out)e.innerHTML=''});if(!out)return;
 const t=((($(PVS)||{}).value)||'').split(/[;\n]+/)[0].trim();if(!t||P!='cal'){out.innerHTML='';PVR=null;return}
 const r=PVR=pvMerge(understand(t),PVO),c=(k,l,x='')=>`<span class="pc2 ${x}" data-pc="${k}">${l}</span>`,opt=(k,l)=>`<span class="pc2 o" data-po="${k}">${l}</span>`;
 let h=`<div class="pvr">${c('date',r.day?dayLabel(r.day):'Havuz')}${c('time',r.time||'Saat?',r.time?(r.tmU?'u':''):'q')}${c('area',r.area?`<i style="background:${AC[r.area]||'#888'}"></i>${r.area}${r.areaU?'?':''}`:'Alan?',r.area?(r.areaU?'u':''):'q')}${c('kind',KN[r.kind])}${r.items?c('list',r.asList?`Liste · ${r.items.length} madde`:`${r.items.length} ayrı görev`):''}${r.est?c('x',r.est+' dk'):''}${r.who?c('x','@'+r.who):''}${r.repeat?c('x','↻ '+RPL[r.repeat]):''}</div>`;
 if(PVM=='date')h+=`<div class="pvr">${[['t','Bugün'],['y','Yarın'],['we','Hafta sonu'],['nw','Gelecek hafta'],['pool','Havuz']].map(([v,l])=>opt('date|'+v,l)).join('')}</div>`;
 else if(PVM=='time')h+=`<div class="pvr">${[...(r.tmAlt||[]),'09:00','10:00','12:00','14:00','16:00','19:00'].filter((v,i,a)=>a.indexOf(v)==i).map(v=>opt('time|'+v,v)).join('')}${opt('time|none','Saatsiz')}</div>`;
 else if(PVM=='area')h+=`<div class="pvr">${(r.guess||[]).map(a=>opt('area|'+a,'★ '+a)).join('')}${AREAS.map(a=>opt('area|'+a,a)).join('')}${opt('area|','Alansız')}</div>`;
 else if(PVM=='kind')h+=`<div class="pvr">${Object.keys(KN).map(k=>opt('kind|'+k,KN[k])).join('')}</div>`;
 if(r.reason&&!PVM)h+=`<small class="pvw">Neden: ${esc(r.reason)}. Çipe dokunup değiştirebilirsin.</small>`;
 out.innerHTML=h}
document.addEventListener('input',e=>{if(e.target.id=='q'||e.target.id=='pi'){PVS='#'+e.target.id;if(!e.target.value.trim()){PVO={};PVM=''}pvDraw()}});
document.addEventListener('click',e=>{let x;
 if(x=e.target.closest('[data-pc]')){e.stopImmediatePropagation();const k=x.dataset.pc;if(k=='x')return;if(k=='list')PVO.asList=!(PVR&&PVR.asList);else PVM=PVM==k?'':k;pvDraw()}
 else if(x=e.target.closest('[data-po]')){e.stopImmediatePropagation();const [k,v]=x.dataset.po.split('|');PVO[k]=v;if(k=='area'&&PVR)learn(PVR.title,v);PVM='';pvDraw()}},true);
$('#qf').insertAdjacentHTML('beforebegin','<div id="pv"></div>');
const _l7=load;load=async function(){await _l7();const r=await sb.from('prefs').select('lex').maybeSingle();if(r.data&&r.data.lex)LEX={...r.data.lex,...LEX}};

/* ===== kullanım kolaylığı: bağlam menüsü, + düğmesi, tarih çipleri, uyarılar, durum, menü, sadeleştirme ===== */
const VER='2026.12.07';
function toast(m,fn,k){let t=$('#toast');if(!t){document.body.insertAdjacentHTML('beforeend','<div id="toast"></div>');t=$('#toast')}m=String(m);t.innerHTML='<button></button>';t.firstChild.textContent=m;t.className=k||'';t.firstChild.onclick=()=>{t.style.display='none';fn&&fn()};t.style.display='block';clearTimeout(t.t);t.t=setTimeout(()=>t.style.display='none',Math.min(9000,3500+m.length*60))}
const FM=[[/invalid login/i,'E-posta ya da parola yanlış.'],[/already registered/i,'Bu e-posta zaten kayıtlı.'],[/not confirmed/i,'Önce e-postanı onaylaman gerekiyor.'],[/failed to fetch|network|load failed/i,'Bağlantı yok, biraz sonra tekrar dene.'],[/duplicate key/i,'Bu zaten var.'],[/row-level security|permission denied/i,'Buna iznin yok.'],[/at least 6/i,'Parola en az 6 karakter olmalı.'],[/rate limit/i,'Çok fazla deneme yaptın, biraz bekle.']];
window.alert=m=>{m=String(m);const f=FM.find(([r])=>r.test(m));toast(f?f[1]:m,null,'err')};
const SVs={n:0,last:0};
function stat(){let e=$('#stat');if(!e){document.body.insertAdjacentHTML('beforeend','<div id="stat"></div>');e=$('#stat')}const q=window.offCount?offCount():0,off=!navigator.onLine||q>0;let t='',k='';
 if(off){t='● Çevrimdışı'+(q?' · '+q+' bekliyor':'');k='off'}else if(SVs.n>0){t='⟳ Kaydediliyor…';k='sv'}else if(Date.now()-SVs.last<1600){t='✓ Kaydedildi';k='ok'}
 e.className=k;e.textContent=t;e.style.display=t?'block':'none'}
['wstart','wend','offq','offdone','online','offline'].forEach(n=>addEventListener(n,()=>{if(n=='wstart')SVs.n++;if(n=='wend'){SVs.n=Math.max(0,SVs.n-1);SVs.last=Date.now();setTimeout(stat,1700)}stat()}));stat();
const ctxClose=()=>{const c=$('#ctx');if(c)c.remove()};
function ctxMenu(id,x,y){ctxClose();const p=plans.find(q=>q.id==id);if(!p)return;if(navigator.vibrate)navigator.vibrate(10);
 document.body.insertAdjacentHTML('beforeend',`<div id="ctx" role="menu"><button data-cx="${id}|done">${ico(p.done?'repeat':'check',16)} ${p.done?'Geri al':'Tamamla'}</button><button data-cx="${id}|tom">${ico('arrow-right',16)} Yarına</button><button data-cx="${id}|snz">${ico('clock',16)} Ertele…</button><button data-cx="${id}|edit">${ico('edit',16)} Düzenle</button><button data-cx="${id}|del" class="red">${ico('trash',16)} Sil</button></div>`);
 const c=$('#ctx');c.style.left=Math.max(8,Math.min(x,innerWidth-c.offsetWidth-8))+'px';c.style.top=Math.max(8,Math.min(y,innerHeight-c.offsetHeight-8))+'px'}
document.addEventListener('contextmenu',e=>{const c=e.target.closest('.pc');if(!c)return;e.preventDefault();ctxMenu(c.dataset.id,e.clientX,e.clientY)});
document.addEventListener('pointerdown',e=>{if($('#ctx')&&!e.target.closest('#ctx')){ctxClose();const k=ev=>{ev.stopImmediatePropagation();ev.preventDefault()};addEventListener('click',k,{capture:true,once:true});setTimeout(()=>removeEventListener('click',k,true),400)}},true);
addEventListener('keydown',e=>{if(e.key=='Escape')ctxClose()});
const qdChips=t=>`<div class="strip" style="padding:6px 12px">${[['t','Bugün'],['y','Yarın'],['we','Hafta sonu'],['nw','Gelecek hafta'],['pool','Havuz']].map(([k,n])=>`<span class="chip" data-qd="${k}" data-qt="${t}">${n}</span>`).join('')}</div>`;
function fabAdd(){const p=cur();if(P!='cal'&&P!='ag'&&P!='my'&&p){if(!own(p))return toast('Bu plana görev ekleyemezsin');sheet(`<h2>Yeni görev</h2><div class="card"><input id="ti" placeholder="Görev ekle" enterkeyhint="done" autocomplete="off"></div><button class="big" data-pa="tk">Ekle</button>`);$('#ti').focus();return}addPal()}
$('#tabs').children[2].insertAdjacentHTML('afterend','<button id="fab" class="fab" aria-label="Ekle">+</button>');
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&e.target.id=='ti'&&e.target.value.trim()){addTask(e.target.value);close()}});
let TOOLS=localStorage.getItem('tools')=='1';
const collapse=(h,re)=>{const col=[];let first=false;h=h.replace(/<div class="strip">((?:(?!<\/div>)[\s\S])*?)<\/div>/g,(m,inner)=>{if(re.test(inner)){col.push(m);if(!first){first=true;return '<!--T-->'}return ''}return m});
 return h.replace('<!--T-->',`<div class="strip"><span class="chip${TOOLS?' on':''}" data-tools="1">Görünüm ve araçlar ${TOOLS?'▴':'▾'}</span></div>${TOOLS?col.join(''):''}`)};
const _vd8=vDay,_vw8=vWeek;vDay=function(){return collapse(_vd8(),/data-(dm|fl|sm)=/)};vWeek=function(){return collapse(_vw8(),/data-(fl|sm)=|data-pa="(wcard|sw|rv)"/)};
const _act2=act;
act=async function(a,i){if(a!='set')return _act2(a,i);const r=await sb.rpc('my_username'),row=(k,n)=>`<button class="row" data-${k.startsWith('a:')?'a':'pa'}="${k.replace('a:','')}">${n}</button>`;
 sheet(`<p class="hint">${esc(user.email)}</p><h2>Hesap</h2><div class="card"><input id="un" value="${esc(r.data||'')}" placeholder="kullanıcı adı" autocapitalize="none" autocomplete="off"><button class="row" data-a="un">Kullanıcı adını kaydet</button><button class="row red" data-a="logout">Çıkış yap</button></div><h2>Görünüm ve kullanım</h2><div class="card">${row('look','Görünüm')}${row('khp','Kısayollar')}${row('sg','Stil rehberi')}</div><h2>Bildirimler</h2><div class="card">${row('nfs','Bildirim ayarları')}${row('a:push','Bu cihazda bildirimleri aç')}</div><h2>Planlar ve veri</h2><div class="card">${row('areas','Alanlar ve sözlük')}${row('rt','Rutin günler')}${row('bulk','Toplu ekle')}${row('tpl','Şablonlarım ve paylaşım')}${row('trs','Silinenler')}${row('icsin','Takvimden içe aktar (.ics)')}${row('ics','Takvime aktar (.ics)')}</div><h2>Paylaşım</h2><div class="card">${row('shr','Paylaş ve abone ol')}${row('gift','Zaman hediye et')}${row('room','Birlikte odaklan')}</div><p class="hint">Sürüm ${VER}</p>`)};
document.addEventListener('click',e=>{const t=e.target;let x;
 if(t.closest('#fab')){e.stopImmediatePropagation();fabAdd()}
 else if(x=t.closest('[data-cx]')){e.stopImmediatePropagation();const [id,k]=x.dataset.cx.split('|');ctxClose();if(k=='done')swDone(id);else if(k=='tom')nxt(id);else if(k=='snz')snoozeSheet(id);else if(k=='edit')edit(id);else softDel(id)}
 else if(x=t.closest('[data-qd]')){e.stopImmediatePropagation();const inp=$(x.dataset.qt),v=x.dataset.qd,n=new Date();inp.value=v=='t'?ymd(n):v=='y'?ymd(add(n,1)):v=='we'?ymd(add(n,(6-n.getDay()+7)%7||7)):v=='nw'?ymd(add(n,7)):'';x.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===x))}
 else if(x=t.closest('[data-tools]')){e.stopImmediatePropagation();TOOLS=!TOOLS;localStorage.setItem('tools',TOOLS?'1':'0');render()}
 else if(x=t.closest('[data-ab]')){e.stopImmediatePropagation();localStorage.setItem('addbar',x.dataset.ab);applyLook();lookSheet()}
 else if(t.closest('#stat')){window.flushOff&&flushOff()}},true);
const _pa11=pact;pact=async function(a,i){if(a=='tk'){addTask($('#ti').value);close()}else return _pa11(a,i)};
applyLook();console.info('Plan sürüm',VER);

/* ===== akıllı anlama 2: düzenlenebilir alanlar, hazır paketler, geçmişten öğrenme, konuşma biçimleri ===== */
const AREAD0=[
['İş','#2f7de1','toplantı rapor sunum mail eposta müşteri teslim ofis sprint brifing bütçe görüşme teklif sözleşme mesai patron'],
['Okul','#e8832a','okul kayıt harç kulüp danışman staj başvuru mezuniyet transkript burs yurt kantin'],
['Ders','#f0b429','ders ödev sınav vize final quiz tez makale lab kurs seminer tekrar özet veri_yapıları algoritma işletim_sistemleri veritabanı ders_notu matematik fizik kimya istatistik lineer'],
['Proje','#6d4c41','proje bitirme prototip taslak mvp roadmap milestone'],
['Yazılım','#00acc1','kod yazılım bug commit leetcode deploy github react python javascript api sunucu debug refactor'],
['Dil','#ff7043','ingilizce almanca ispanyolca fransızca kelime gramer duolingo ielts toefl yds'],
['Sağlık','#e53935','diş doktor hekim ilaç muayene sağlık tahlil kontrol aşı psikolog diyet eczane hastane'],
['Spor','#27a36f','koşu spor antrenman salon fitness yüzme yürüyüş bisiklet yoga pilates futbol basketbol tenis gym'],
['Kişisel','#d9528f','berber kuaför bakım meditasyon kitap günlük hobi tırnak masaj dinlen'],
['Sosyal','#a259e6','sinema buluşma kahve parti düğün konser tiyatro arkadaş piknik gezi kutlama brunch'],
['Aile','#8bc34a','anne baba kardeş dede nine teyze hala dayı amca aile ziyaret'],
['Ev','#c98a00','market süt ekmek yumurta alışveriş çamaşır temizlik bulaşık tamir tadilat mutfak bahçe aidat'],
['Finans','#009688','fatura kira maaş vergi banka taksit kredi yatırım borç ödeme döviz'],
['Seyahat','#3949ab','bilet otel valiz pasaport vize rezervasyon tatil uçuş seyahat']];
let AREAD=JSON.parse(localStorage.getItem('areas')||'null')||AREAD0.map(([n,c,k])=>({n,c,k:k.split(' ').map(x=>x.replace(/_/g,' '))}));
function applyAreas(){AREAS.length=0;Object.keys(AC).forEach(k=>delete AC[k]);LB.length=0;AREAD.forEach(a=>{AREAS.push(a.n);AC[a.n]=a.c;a.k.forEach(k=>{const s=NOR(k.trim());if(s)LB.push([s,a.n])})})}
applyAreas();
const vstem=t=>t.replace(/(?:a|e)c(?:a|e)g(?:im|iz|in)?$|(?:i|u)c(?:a|e)(?:m|k|n)$|(?:a|e)c(?:a|e)(?:m|k)$|iyor(?:um|uz)?$|m[ae]k$|m[ae]li(?:yim)?$/,'');
const INTENT={bak:['Ders','Yazılım'],oku:['Ders','Dil','Kişisel'],calis:['Ders'],tekrar:['Ders','Dil'],coz:['Ders','Yazılım'],ode:['Finans'],al:['Ev'],getir:['Ev'],ara:['Sosyal','Aile']};
let NBK='',NB=null;const sk6=t=>t.slice(0,6);
function nbBuild(){const k=plans.length+':'+plans.filter(p=>p.area).length;if(k==NBK&&NB)return NB;NBK=k;const c={},tot={};
 plans.filter(p=>p.area&&p.title&&p.kind!='season').forEach(p=>NOR(p.title).split(/[^a-z0-9]+/).filter(t=>t.length>=3&&!STOP.has(t)).forEach(t=>{t=sk6(t);(c[t]=c[t]||{})[p.area]=(c[t][p.area]||0)+1;tot[p.area]=(tot[p.area]||0)+1}));return NB={c,tot}}
function nbScore(toks){const {c,tot}=nbBuild(),seen=toks.map(sk6).filter(t=>c[t]);if(!seen.length)return null;const sc={};Object.keys(tot).forEach(a=>{let s=0;seen.forEach(t=>s+=Math.log(((c[t][a]||0)+.1)/(tot[a]+1)));sc[a]=s});
 const m=Math.max(...Object.values(sc)),e=Object.entries(sc).map(([a,s])=>[a,Math.exp(s-m)]),z=e.reduce((s,x)=>s+x[1],0);return e.map(([a,p])=>[a,p/z]).sort((x,y)=>y[1]-x[1]).slice(0,2)}
function areaGuess(n){const toks=n.split(/[^a-z0-9]+/).filter(t=>t.length>=2&&!STOP.has(t)),vs={},why={},add=(a,w,t)=>{if(!AC[a])return;vs[a]=(vs[a]||0)+w;if(!why[a])why[a]=t};
 toks.forEach(t=>{const st=vstem(t),u=Object.keys(LEX).find(k=>t.startsWith(k));if(u)add(LEX[u],3,t);
  LB.forEach(([k,a])=>{if(!k.includes(' ')&&k.length>=3&&(t.startsWith(k)||st.startsWith(k)))add(a,1,t)});(INTENT[st]||[]).forEach(a=>add(a,.4,t))});
 LB.forEach(([k,a])=>{if(k.includes(' ')&&n.includes(k))add(a,2,k)});
 const nb=nbScore(toks);if(nb)nb.forEach(([a,p])=>add(a,p*2.2,'geçmişin'));
 const r=Object.entries(vs).sort((a,b)=>b[1]-a[1]);if(!r.length)return{guess:[]};const tot=r.reduce((s,x)=>s+x[1],0);
 return{area:r[0][0],score:r[0][1],conf:r[0][1]/tot,why:`"${why[r[0][0]]}" → ${r[0][0]}`,guess:r.slice(0,2).map(x=>x[0])}}

/* ---- alan düzenleyici ve sözlük ---- */
let AE=-1,ACOL='',arT;
const svAreas=()=>{localStorage.setItem('areas',JSON.stringify(AREAD));clearTimeout(arT);arT=setTimeout(()=>sb.from('prefs').upsert({user_id:user.id,areas:AREAD}).then(()=>{}),600)};
function areaSheet(){sheet(`<h2>Alanlar ve sözlük</h2><div class="card">${AREAD.map((a,i)=>`<div class="p" data-ae="${i}"><i class="sw" style="background:${a.c};width:14px;height:14px"></i><div class="tt">${esc(a.n)}<small>${a.k.length} anahtar kelime</small></div></div>`).join('')}</div><button class="big" data-pa="an">+ Yeni alan</button><h2>Öğrendiklerim</h2><div class="card">${Object.entries(LEX).map(([k,a])=>`<div class="p"><div class="tt">${esc(k)}<small>→ ${esc(a)}</small></div><button data-lx="${esc(k)}">✕</button></div>`).join('')||'<div class="row"><small>Henüz bir şey öğrenmedi. Alan çipini düzelttikçe burası dolar. Ayrıca kaydettiğin planlardan da otomatik öğrenir.</small></div>'}</div>`)}
function areaEdit(i){const a=i<0?{n:'',c:'#2f7de1',k:[]}:AREAD[i];AE=i;ACOL='';
 sheet(`<h2>${i<0?'Yeni alan':esc(a.n)}</h2><div class="card"><input id="an" value="${esc(a.n)}" placeholder="Alan adı"><textarea id="ak" placeholder="Anahtar kelimeler, virgülle: algoritma, veri yapıları, leetcode">${esc(a.k.join(', '))}</textarea></div><div class="strip">${['#2f7de1','#e8832a','#27a36f','#d9528f','#a259e6','#c98a00','#00acc1','#e53935','#3949ab','#009688','#8bc34a','#ff7043'].map(c=>`<span class="chip${a.c==c?' on':''}" style="background:${c};color:#fff" data-ac="${c}">●</span>`).join('')}</div><button class="big" data-pa="as">Kaydet</button>${i>=0?'<div class="card" style="margin-top:12px"><button class="row red" data-pa="ad">Alanı sil</button></div>':''}`)}
document.addEventListener('click',e=>{let x;
 if(x=e.target.closest('[data-ae]')){e.stopImmediatePropagation();areaEdit(+x.dataset.ae)}
 else if(x=e.target.closest('[data-ac]')){e.stopImmediatePropagation();ACOL=x.dataset.ac;x.parentElement.querySelectorAll('.chip').forEach(c=>c.classList.toggle('on',c===x))}
 else if(x=e.target.closest('[data-lx]')){e.stopImmediatePropagation();delete LEX[x.dataset.lx];localStorage.setItem('lex',JSON.stringify(LEX));sb.from('prefs').upsert({user_id:user.id,lex:LEX}).then(()=>{});areaSheet()}},true);
const _p12=pact;
pact=async function(a,i){
 if(a=='areas')areaSheet();else if(a=='an')areaEdit(-1);
 else if(a=='as'){const n=$('#an').value.trim();if(!n)return alert('Alan adı yaz.');if(AREAD.some((x,j)=>x.n==n&&j!=AE))return alert('Bu isimde bir alan var.');
  const kw=$('#ak').value.split(/[,\n]/).map(x=>x.trim()).filter(Boolean),col=ACOL||(AE>=0?AREAD[AE].c:'#2f7de1');
  if(AE>=0){const old=AREAD[AE].n;if(old!=n){plans.forEach(p=>{if(p.area==old)p.area=n});Object.keys(LEX).forEach(x=>{if(LEX[x]==old)LEX[x]=n});if(HID.has(old)){HID.delete(old);HID.add(n);localStorage.setItem('hid',JSON.stringify([...HID]))}sb.from('plans').update({area:n}).eq('area',old).then(()=>{})}AREAD[AE]={n,c:col,k:kw}}else AREAD.push({n,c:col,k:kw});
  ACOL='';applyAreas();svAreas();cache();render();areaSheet()}
 else if(a=='ad'){const old=AREAD[AE].n;if(!confirm('"'+old+'" alanı silinsin mi? Bu alandaki planlar alansız kalır.'))return;plans.forEach(p=>{if(p.area==old)p.area=null});sb.from('plans').update({area:null}).eq('area',old).then(()=>{});AREAD.splice(AE,1);applyAreas();svAreas();cache();render();areaSheet()}
 else return _p12(a,i)};
const _l8=load;load=async function(){await _l8();const r=await sb.from('prefs').select('areas').maybeSingle();if(r.data&&Array.isArray(r.data.areas)&&r.data.areas.length){AREAD=r.data.areas;localStorage.setItem('areas',JSON.stringify(AREAD));applyAreas();render()}};

/* ===== tasarım turu: simge seti, plan detayı, iOS tarzı sayfalar ===== */
const IP={clock:'<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',check:'<polyline points="20 6 9 17 4 12"/>',list:'<line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/>',note:'<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/>',target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',calendar:'<rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>',repeat:'<polyline points="17 1 21 5 17 9"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><polyline points="7 23 3 19 7 15"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/>',bell:'<path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 0 1-3.46 0"/>',gift:'<polyline points="20 12 20 22 4 22 4 12"/><rect x="2" y="7" width="20" height="5"/><line x1="12" y1="22" x2="12" y2="7"/><path d="M12 7H7.5a2.5 2.5 0 0 1 0-5C11 2 12 7 12 7z"/><path d="M12 7h4.5a2.5 2.5 0 0 0 0-5C13 2 12 7 12 7z"/>',heart:'<path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/>',plus:'<line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/>',more:'<circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/>',menu:'<line x1="3" y1="12" x2="21" y2="12"/><line x1="3" y1="6" x2="21" y2="6"/><line x1="3" y1="18" x2="21" y2="18"/>','chevron-left':'<polyline points="15 18 9 12 15 6"/>','chevron-right':'<polyline points="9 18 15 12 9 6"/>','chevron-down':'<polyline points="6 9 12 15 18 9"/>','chevron-up':'<polyline points="18 15 12 9 6 15"/>',trash:'<polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>',edit:'<path d="M17 3a2.828 2.828 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5L17 3z"/>','arrow-right':'<line x1="5" y1="12" x2="19" y2="12"/><polyline points="12 5 19 12 12 19"/>',tag:'<path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/><line x1="7" y1="7" x2="7.01" y2="7"/>',x:'<line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>',sun:'<circle cx="12" cy="12" r="5"/><line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/><line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>'};
function ico(n,s=20){return `<svg class="ic" viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IP[n]||''}</svg>`}
const KI={plan:'clock',task:'check',list:'list',note:'note',goal:'target',season:'sun',habit:'repeat',remind:'bell',bday:'gift',anniv:'heart'},SIC={'☰':'menu','⋯':'more','›':'chevron-right','✕':'x'};
function polishIcons(){document.querySelectorAll('button:not([data-si])').forEach(b=>{const t=b.textContent.trim();if(SIC[t]){b.dataset.si=1;b.innerHTML=ico(SIC[t],22)}else if(t=='‹'||/^‹ /.test(t)){b.dataset.si=1;b.innerHTML=ico('chevron-left',20)+(t.length>1?'<span>'+esc(t.slice(2))+'</span>':'')}else if(b.id=='fab'){b.dataset.si=1;b.innerHTML=ico('plus',28)}else if(b.classList.contains('nx')&&(t=='→'||t=='⌖')){b.dataset.si=1;b.innerHTML=ico(t=='→'?'arrow-right':'target',16)}})}
$('#dock').innerHTML=Object.keys(KI).map(k=>`<button class="tile" data-tile="${k}">${ico(KI[k],22)}<small>${NAME[k]}</small></button>`).join('');
let ED=null;
const RMS=[[-1,'Yok'],[0,'Tam zamanında'],[5,'5 dk önce'],[15,'15 dk önce'],[60,'1 saat önce'],[1440,'1 gün önce']];
const edch=(f,v,l,on)=>`<span class="chip${on?' on':''}" data-ed="set|${f}|${v}">${l}</span>`;
const goalChips=p=>{const g=plans.filter(x=>x.kind=='goal');return g.length?`<div class="lbl">Hedef</div><div class="strip">${edch('goal_id','none','Yok',!p.goal_id)}${g.map(x=>edch('goal_id',x.id,esc(x.title),p.goal_id==x.id)).join('')}</div>`:''};
function sheetUpdate(h){const d=$('#sh>div');if($('#sh').classList.contains('o')&&d&&d.querySelector('.ed'))d.innerHTML=h;else sheet(h)}
edit=function(id){const p=plans.find(x=>x.id==id);if(!p)return;ED={p:{...p},isNew:false,open:'',more:false};editRender()};
const _ni=newItem;newItem=function(k,d,s,t=''){if(!['plan','task','note'].includes(k))return _ni(k,d,s,t);ED={p:{id:crypto.randomUUID(),title:t,day:d||null,time:null,kind:k,status:s||'todo',weight:1,done:false,pos:9999},isNew:true,open:'',more:false};editRender()};
function editRender(){const p=ED.p,o=ED.open,row=(k,ic,l,v,body)=>`<div class="er"><div class="eh" data-ed="open|${k}">${ico(ic,18)}<span>${l}</span><b>${v}</b>${ico(o==k?'chevron-down':'chevron-right',14)}</div>${o==k?`<div class="eb">${body}</div>`:''}</div>`;
 const rmv=(RMS.find(x=>x[0]==(p.remind_min==null?15:p.remind_min))||[0,'15 dk önce'])[1],rpv=(RP.find(x=>x[0]==(p.repeat||''))||[0,'Yok'])[1];
 (WIDE()?insShow:sheetUpdate)(`<div class="ed"><input id="et" class="et" value="${esc(p.title)}" placeholder="Başlık"><div class="es">${KN[p.kind]||''}${p.area?' · '+esc(p.area):''}</div>
 ${['plan','task','note'].includes(p.kind)?`<div class="seg">${[['todo','Yapılacak'],['doing','Yapılıyor'],['done','Yapıldı']].map(([k,n])=>`<button data-ed="set|status|${k}" class="${stOf(p)==k?'on':''}">${n}</button>`).join('')}</div>`:''}
 <div class="eg">${p.kind=='habit'?'<div class="eh" style="cursor:default"><span>Her gün tekrarlanır, bugün sayfasında işaretlersin.</span></div>':''}${p.kind=='bday'||p.kind=='anniv'?'<div class="eh" style="cursor:default"><span>Her yıl tekrarlanır. Yılı da seçersen yaş hesaplanır.</span></div>':''}${p.kind=='habit'?'':row('date','calendar','Tarih',p.day?dayLabel(p.day):'Havuz',`<div class="strip">${[['t','Bugün'],['y','Yarın'],['we','Hafta sonu'],['nw','Gelecek hafta'],['pool','Havuz']].map(([v,n])=>edch('day',v,n,false)).join('')}</div><input id="edd" type="date" value="${p.day||''}">`)}
 ${['plan','task','remind'].includes(p.kind)?row('time','clock','Saat',p.time||'Yok',`<div class="strip">${['09:00','10:00','12:00','14:00','16:00','19:00'].map(v=>edch('time',v,v,p.time==v)).join('')}${edch('time','none','Saatsiz',!p.time)}</div><input id="edt" type="time" value="${p.time||''}">`):''}
 ${['plan','task'].includes(p.kind)?row('rem','bell','Hatırlatma',rmv,`<div class="strip">${RMS.map(([v,n])=>edch('remind_min',v,n,(p.remind_min==null?15:p.remind_min)==v)).join('')}</div>`):''}
 ${['plan','task'].includes(p.kind)?row('rep','repeat','Tekrar',rpv,`<div class="strip">${RP.map(([v,n])=>edch('repeat',v||'none',n,(p.repeat||'')==v)).join('')}</div>`):''}
 ${['plan','task','note','list','goal'].includes(p.kind)?row('area','tag','Alan',p.area?`<i class="dotc" style="background:${AC[p.area]||'#888'}"></i>${esc(p.area)}`:'Yok',`<div class="strip">${AREAS.map(a=>edch('area',a,a,p.area==a)).join('')}${edch('area','none','Alansız',!p.area)}</div>`):''}</div>
 ${editExtra(p)}
 <div class="eg"><div class="er"><div class="eh" data-ed="more|1">${ico(ED.more?'chevron-up':'chevron-down',18)}<span>Daha fazla</span><b>yük, süre, hedef, simge, kart rengi</b></div>${ED.more?`<div class="eb"><div class="lbl">Yük</div><div class="strip">${[[0,'Hafif'],[1,'Orta'],[2,'Ağır']].map(([v,n])=>edch('weight',v,n,(p.weight==null?1:p.weight)==v)).join('')}</div><div class="lbl">Süre tahmini</div><div class="strip">${[0,15,30,45,60,90,120,180].map(v=>edch('est',v,v?v+' dk':'Yok',(p.est||0)==v)).join('')}</div>${goalChips(p)}<div class="lbl">Simge</div><div class="strip">${['',...ICONS].map(v=>edch('icon',v||'none',v||'Yok',(p.icon||'')==v)).join('')}</div><div class="lbl">Kart rengi</div><div class="strip">${COVERS.map(([v,n])=>edch('cover',v||'none',n,(p.cover||'')==v)).join('')}</div></div>`:''}</div></div>
 <div class="ef">${ED.isNew?'<span></span>':'<button class="dl" data-ed="del">Sil</button>'}<button class="ok" data-ed="save">${ED.isNew?'Ekle':'Kaydet'}</button></div></div>`)}
document.addEventListener('click',e=>{const x=e.target.closest('[data-ed]');if(!x||!ED)return;e.stopImmediatePropagation();const [a,f,v]=x.dataset.ed.split('|'),p=ED.p,t=$('#et'),b=$('#ebd'),n=new Date();if(t)p.title=t.value;if(b)p.body=b.value;
 if(a=='open')ED.open=ED.open==f?'':f;else if(a=='more')ED.more=!ED.more;
 else if(a=='set'){if(f=='day')p.day=v=='t'?ymd(n):v=='y'?ymd(add(n,1)):v=='we'?ymd(add(n,(6-n.getDay()+7)%7||7)):v=='nw'?ymd(add(n,7)):null;
  else if(f=='time')p.time=v=='none'?null:v;else if(f=='status')setStatus(p,v);else if(f=='remind_min'||f=='weight'||f=='est')p[f]=+v;
  else if(f=='repeat')p.repeat=v=='none'?null:v;else if(f=='area')p.area=v=='none'?null:v;else if(f=='scope')p.props={...(p.props||{}),scope:v};else p[f]=v=='none'?null:v}
 else if(a=='del'){const id=p.id;ED=null;close();insClose();softDel(id);return}
 else if(a=='save'){p.title=(p.title||'').trim();if(!p.title)return toast('Başlık yaz');if(p.time&&p.kind=='task')p.kind='plan';if(p.kind=='bday'||p.kind=='anniv'){p.time=null;p.repeat=null;if(!p.day)p.day=TODAY();if(p.day.slice(0,4)==String(new Date().getFullYear()))p.props={noyear:true}}if(p.kind=='habit'){p.props=p.props||{log:[]};p.repeat=null;if(!p.day)p.day=TODAY()}if(p.kind=='remind')p.remind_min=0;if(['list','goal'].includes(p.kind)&&ED.isNew)p.body=(p.body||'').split('\n').map(x=>x.trim()).filter(Boolean).map(x=>'[ ] '+x).join('\n')||null;if(p.kind=='goal'){p.props={scope:'week',...(p.props||{})};if(!p.day)p.day=TODAY()}if(p.kind=='season'){if(!p.day)p.day=TODAY();p.end_day=p.end_day||p.day;p.color=p.color||COL[0]}ED=null;close();insClose();save(p);return}
 editRender()},true);
document.addEventListener('change',e=>{if(!ED)return;if(e.target.id=='edd'){ED.p.day=e.target.value||null;editRender()}else if(e.target.id=='edt'){ED.p.time=e.target.value||null;editRender()}});
document.addEventListener('keydown',e=>{if(e.key=='Enter'&&ED&&e.target.id=='et'){const s=document.querySelector('[data-ed="save"]');if(s)s.click()}});
(function(){let y0=null,el=null;document.addEventListener('pointerdown',e=>{const d=e.target.closest('#sh>div');if(!d||e.clientY-d.getBoundingClientRect().top>36)return;el=d;y0=e.clientY;d.style.transition='none'},true);
 document.addEventListener('pointermove',e=>{if(y0!=null)el.style.transform=`translate(-50%,${Math.max(0,e.clientY-y0)}px)`});
 const end=e=>{if(y0==null)return;const dy=e.clientY-y0;el.style.transition='transform .2s';if(dy>110){ED=null;close()}else el.style.transform='';y0=null;el=null};document.addEventListener('pointerup',end);document.addEventListener('pointercancel',end)})();
polishIcons();

/* ===== tasarım turu 2: hafta görünümü cilası, masaüstü paneli, ek türler ===== */
const GS=['Paz','Pzt','Sal','Çar','Per','Cum','Cmt'],WIDE=()=>matchMedia('(min-width:1100px)').matches&&localStorage.getItem('insp')=='1';
function addCols(){document.querySelectorAll('.wc').forEach(c=>{const wl=c.querySelector('.wl'),wh=c.querySelector('.wh');if(!wl)return;if(wh)wh.dataset.n=wl.querySelectorAll('.pc').length||'';
 if(!c.querySelector('.addc'))wl.insertAdjacentHTML('afterend',`<button class="addc" data-add="${wl.dataset.d}">${ico('plus',14)} Ekle</button>`)})}
function insShow(h){let e=$('#insp');if(!e){document.body.insertAdjacentHTML('beforeend','<aside id="insp"></aside>');e=$('#insp')}e.innerHTML='<button class="ix" data-ix="1" aria-label="Kapat">'+ico('x',18)+'</button>'+h;document.body.classList.add('ins')}
function insClose(){const e=$('#insp');if(e)e.remove();document.body.classList.remove('ins')}
document.addEventListener('click',e=>{let x;
 if(x=e.target.closest('[data-add]')){e.stopImmediatePropagation();newItem('task',x.dataset.add,'todo')}
 else if(e.target.closest('[data-ix]')){e.stopImmediatePropagation();ED=null;insClose()}},true);
addEventListener('keydown',e=>{if(e.key=='Escape'&&ED){ED=null;insClose()}});
const _ni2=newItem;newItem=function(k,d,s,t=''){if(['remind','habit','bday','anniv'].includes(k)){ED={p:{id:crypto.randomUUID(),title:t,day:d||TODAY(),time:null,kind:k,status:'todo',weight:1,done:false,pos:9999},isNew:true,open:'',more:false};if(k=='habit')ED.p.props={log:[]};editRender();return}return _ni2(k,d,s,t)};

/* ===== tasarım turu 3: seçenekli görünüm, kalan formlar, stil rehberi ===== */
const editExtra=p=>{const k=p.kind;let h='';
 if(['note','list','goal'].includes(k))h+=`<div class="eg"><textarea id="ebd" class="ebd" placeholder="${k=='note'?'Not':k=='goal'?'Adımlar, her satıra bir tane':'Maddeler, her satıra bir tane'}">${esc(p.body||'')}</textarea></div>`;
 if(k=='goal')h+=`<div class="eg"><div class="eb"><div class="lbl">Kapsam</div><div class="strip">${[['week','Haftalık'],['month','Aylık'],['year','Yıllık']].map(([v,n])=>edch('scope',v,n,((p.props||{}).scope||'week')==v)).join('')}</div></div></div>`;
 if(k=='season')h+=`<div class="eg"><div class="eb"><div class="lbl">Bitiş tarihi</div><input id="ede" type="date" value="${p.end_day||p.day||''}"><div class="lbl">Renk</div><div class="strip">${COL.map(c=>`<span class="chip${(p.color||COL[0])==c?' on':''}" style="background:${c};color:#fff" data-ed="set|color|${c}">●</span>`).join('')}</div></div></div>`;
 return h};
const _ni3=newItem;newItem=function(k,d,s,t=''){if(!['goal','list','season'].includes(k))return _ni3(k,d,s,t);
 const p={id:crypto.randomUUID(),title:t,day:d||TODAY(),time:null,kind:k,status:'todo',weight:1,done:false,pos:9999,body:''};
 if(k=='goal')p.props={scope:V.l=='year'?'year':V.l=='month'?'month':'week'};if(k=='season'){p.end_day=ymd(add(dt(p.day),6));p.color=COL[0]}if(k=='list')p.day=d||null;
 ED={p,isNew:true,open:'',more:false};editRender()};
document.addEventListener('change',e=>{if(ED&&e.target.id=='ede')ED.p.end_day=e.target.value||null});
function styleGuide(){const sw=['var(--ac)','var(--ok)','var(--warn)','var(--bad)','var(--l2)','var(--card)','var(--sep)'];
 sheet(`<h2>Stil rehberi</h2><div class="card"><div class="p"><div class="tt"><h1 style="margin:0">Büyük başlık 28</h1><small>Başlık 20 · Gövde 15 · İkincil 13 · Küçük 12</small></div></div></div>
 <h2>Renkler</h2><div class="strip">${sw.map(c=>`<span class="chip" style="background:${c};color:#fff">${c.replace('var(--','').replace(')','')}</span>`).join('')}</div>
 <h2>Alanlar</h2><div class="strip">${AREAS.map(a=>`<span class="chip" style="background:${AC[a]};color:#fff">${esc(a)}</span>`).join('')}</div>
 <h2>Çipler ve düğmeler</h2><div class="strip"><span class="chip">Normal</span><span class="chip on">Seçili</span><span class="chip hol">Tatil</span></div><button class="big" style="margin-top:10px">Birincil düğme</button><button class="ctr">İkincil düğme</button>
 <div class="seg"><button class="on">Yapılacak</button><button>Yapılıyor</button><button>Yapıldı</button></div>
 <h2>Kartlar</h2>${['İş','Spor','Sosyal'].map((a,i)=>`<div class="pc" style="--ac2:${AC[a]}"><span class="dt ${['todo','doing','done'][i]}"></span><div class="tt">Örnek kart ${i+1}<small>${a} · 19:30</small></div></div>`).join('')}
 <h2>Satırlar</h2><div class="card"><div class="p"><div class="tt">Satır<small>ikincil metin</small></div></div><div class="p"><div class="tt">Bir tane daha</div></div></div>
 <h2>Simgeler</h2><div class="strip" style="gap:14px">${Object.keys(IP).map(k=>`<span title="${k}">${ico(k,22)}</span>`).join('')}</div>`)}
const _p13=pact;pact=async function(a,i){if(a=='sg')styleGuide();else return _p13(a,i)};
document.addEventListener('click',e=>{let x;if(x=e.target.closest('[data-rc]')){e.stopImmediatePropagation();localStorage.setItem('rich',x.dataset.rc);applyLook();lookSheet()}
 else if(x=e.target.closest('[data-ip]')){e.stopImmediatePropagation();localStorage.setItem('insp',x.dataset.ip);lookSheet()}},true);
applyLook();

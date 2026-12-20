// Lógica do site. Cada tela é uma função que desenha HTML em #app.
const $=s=>document.querySelector(s), app=$('#app');
const fmt=d=>d?new Date(d).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'';
const esc=t=>(t||'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const STAT={a:'A fazer',f:'Fazendo',c:'Concluídas'};
let S={pag:'dashboard',disc:null,aba:'a',sub:'ativ'};

// Prazo: calcula dias restantes e a classe de cor
function prazo(a){
  if(!a.data||a.status==='c')return null;
  const fim=new Date(a.data+'T'+(a.hora||'23:59')),ms=fim-new Date(),dias=Math.ceil(ms/864e5);
  const hoje=fim.toDateString()===new Date().toDateString();
  if(ms<0)return{c:'u5',t:'⛔ ATRASADA',n:6,ms};
  if(hoje)return{c:'u4',t:'🚨 HOJE',n:5,ms};
  if(dias<=4)return{c:'u3',t:'🔥 '+dias+' dia(s)',n:4,ms};
  if(dias<=10)return{c:'u2',t:'⚠️ '+dias+' dias',n:3,ms};
  if(dias<=29)return{c:'u1',t:'⏳ '+dias+' dias',n:dias<=20?2:1,ms};
  return{c:'u0',t:'✅ '+dias+' dias',n:0,ms};
}
const alerta=a=>{const p=prazo(a);return p&&p.n>=2?p:null};

async function ir(p,extra={}){Object.assign(S,{pag:p},extra);
  document.querySelectorAll('#menu nav button').forEach(b=>b.classList.toggle('on',b.dataset.p===p));
  app.style.animation='none';app.offsetHeight;app.style.animation='';
  await ({dashboard,disciplinas,avisos,postits,backup,disciplina})[p]()}

async function dashboard(){
  const [d,a]=await Promise.all([DB.todos('disciplinas'),DB.todos('atividades')]);
  const c=s=>a.filter(x=>x.status===s).length, tot=a.length||1;
  const h=new Date().getHours(), sd=h<12?'Bom dia':h<18?'Boa tarde':'Boa noite';
  const prox=a.filter(x=>prazo(x)).sort((x,y)=>prazo(x).ms-prazo(y).ms).slice(0,5);
  app.innerHTML=`<h2>${sd}! 👋</h2><p class="mut" id="rel"></p>
  <div class="grid">
   <div class="card"><div class="num">${d.length}</div>Disciplinas</div>
   <div class="card"><div class="num">${c('a')}</div>A fazer</div>
   <div class="card"><div class="num">${c('f')}</div>Fazendo</div>
   <div class="card"><div class="num">${c('c')}</div>Concluídas</div></div>
  <div class="card"><b>Progresso geral: ${Math.round(c('c')/tot*100)}%</b><div class="bar"><i style="width:${c('c')/tot*100}%"></i></div></div>
  ${cal(a)}<h3>🔥 Mais urgentes</h3>${linhas(prox,d)||'<p class="mut">Nada com prazo.</p>'}`;
  const rel=()=>{const e=$('#rel');if(e)e.textContent=new Date().toLocaleString('pt-BR',{dateStyle:'full',timeStyle:'medium'})};
  rel();clearInterval(window._r);window._r=setInterval(rel,1000)}

function linhas(list,discs){return list.map(x=>{const p=prazo(x),d=discs.find(y=>y.id===x.disc);
  return `<div class="card row" style="cursor:pointer;border-left:6px solid ${d?.cor||'#999'}" onclick="ir('disciplina',{disc:'${x.disc}',aba:'${x.status}'})">
  <div><b>${esc(x.titulo)}</b><div class="mut">${esc(d?.nome)} · ${x.data.split('-').reverse().join('/')} ${x.hora||''} · ${STAT[x.status]}</div></div>
  <span class="badge ${p.c}" style="flex:0">${p.t}</span></div>`}).join('')}

async function disciplinas(){
  const d=await DB.todos('disciplinas');
  app.innerHTML=`<h2>📚 Disciplinas</h2><div class="card"><div class="row">
   <input id="dn" placeholder="Nome"><input id="dd" placeholder="Descrição"><input id="dc" type="color" value="#4f6df5" style="flex:0;width:60px">
   <button class="pri" id="dadd">Adicionar</button></div></div>
   ${d.map(x=>`<div class="card row" style="border-left:6px solid ${x.cor}"><div style="cursor:pointer" onclick="ir('disciplina',{disc:'${x.id}',aba:'a',sub:'ativ'})"><b>${esc(x.nome)}</b><div class="mut">${esc(x.descricao)}</div></div>
   <button onclick="edDisc('${x.id}')">✏️</button><button class="dang" onclick="delDisc('${x.id}')">🗑️</button></div>`).join('')}`;
  $('#dadd').onclick=async()=>{if(!$('#dn').value.trim())return;await DB.salvar('disciplinas',{nome:$('#dn').value,descricao:$('#dd').value,cor:$('#dc').value});disciplinas()}}
async function edDisc(id){const o=(await DB.todos('disciplinas')).find(x=>x.id===id);
  const n=prompt('Nome:',o.nome);if(n===null)return;const d=prompt('Descrição:',o.descricao);
  o.nome=n||o.nome;o.descricao=d??o.descricao;await DB.salvar('disciplinas',o);disciplinas()}
async function delDisc(id){if(!confirm('Excluir disciplina e tudo dentro dela?'))return;
  for(const s of['atividades','anotacoes','links','arquivos'])for(const o of await DB.todos(s))if(o.disc===id)await DB.apagar(s,o.id);
  await DB.apagar('disciplinas',id);disciplinas()}

async function disciplina(){
  const d=(await DB.todos('disciplinas')).find(x=>x.id===S.disc);if(!d)return ir('disciplinas');
  const at=(await DB.todos('atividades')).filter(x=>x.disc===d.id);
  const n=s=>at.filter(x=>x.status===s).length;
  app.innerHTML=`<button onclick="ir('disciplinas')">← Voltar</button><h2 style="color:${d.cor}">${esc(d.nome)}</h2>
  <div class="tabs">${['a','f','c'].map(s=>`<button class="${S.sub==='ativ'&&S.aba===s?'on':''}" onclick="S.sub='ativ';S.aba='${s}';disciplina()">${STAT[s]} (${n(s)})</button>`).join('')}
   <button class="${S.sub==='notas'?'on':''}" onclick="S.sub='notas';disciplina()">Anotações</button>
   <button class="${S.sub==='links'?'on':''}" onclick="S.sub='links';disciplina()">Links</button>
   <button class="${S.sub==='arq'?'on':''}" onclick="S.sub='arq';disciplina()">Arquivos</button></div><div id="sub"></div>`;
  ({ativ:()=>subAtiv(d,at),notas:()=>subNotas(d),links:()=>subLinks(d),arq:()=>subArq(d)})[S.sub]()}

function subAtiv(d,at){
  const lista=at.filter(x=>x.status===S.aba);
  $('#sub').innerHTML=`<button class="pri" onclick="formAtiv()">+ Nova atividade</button>
  ${lista.map(x=>{const p=prazo(x);return `<div class="card ${p?'b-'+p.c:''}" id="at${x.id}"><div class="row"><b>${esc(x.titulo)}</b>${p?`<span class="badge ${p.c}" style="flex:0">${p.t}</span>`:''}</div>
   <div class="mut">${esc(x.desc)}</div><div class="mut">Criada: ${fmt(x.criada)}${x.data?' · Entrega: '+x.data.split('-').reverse().join('/')+' '+(x.hora||''):''} · Prioridade: ${x.prio}${x.concl?' · Concluída em: '+fmt(x.concl):''}</div>
   <div class="notas"><b>📝 Anotações da atividade</b>${notasAt(x)}<div class="row"><input id="an${x.id}" placeholder="Nova anotação desta atividade" onkeydown="if(event.key==='Enter')addNA('${x.id}')"><button class="pri" onclick="addNA('${x.id}')">+ Anotar</button></div></div>${x.link?`<div>🔗 <a href="${esc(x.link)}" target="_blank">${esc(x.link)}</a></div>`:''}
   <div class="row" style="margin-top:6px"><select onchange="mudaSt('${x.id}',this.value)">${Object.entries(STAT).map(([k,v])=>`<option value="${k}" ${k===x.status?'selected':''}>${v}</option>`).join('')}</select>
   <button onclick="formAtiv('${x.id}')">✏️</button><button class="dang" onclick="delAtiv('${x.id}')">🗑️</button></div></div>`}).join('')||'<p class="mut">Nenhuma atividade aqui.</p>'}`;
  if(S.foco){const e=$('#at'+S.foco);e&&e.scrollIntoView();S.foco=null}}
async function formAtiv(id){
  const o=id?(await DB.todos('atividades')).find(x=>x.id===id):{};
  $('#sub').innerHTML=`<div class="card"><input id="t" placeholder="Título" value="${esc(o.titulo)}"><textarea id="ds" placeholder="Descrição">${esc(o.desc)}</textarea>
  <div class="row"><input id="dt" type="date" value="${o.data||''}"><input id="hr" type="time" value="${o.hora||''}">
  <select id="pr">${['Baixa','Média','Alta'].map(p=>`<option ${p===(o.prio||'Média')?'selected':''}>${p}</option>`).join('')}</select></div>
  <input id="lk" placeholder="Link relacionado" value="${esc(o.link)}">
  <button class="pri" id="sv">Salvar</button> <button onclick="disciplina()">Cancelar</button></div>`;
  $('#sv').onclick=async()=>{if(!$('#t').value.trim())return;
    await DB.salvar('atividades',{...o,disc:S.disc,titulo:$('#t').value,desc:$('#ds').value,data:$('#dt').value,hora:$('#hr').value,prio:$('#pr').value,link:$('#lk').value,status:o.status||'a',criada:o.criada||new Date().toISOString()});disciplina()}}
async function mudaSt(id,st){const o=(await DB.todos('atividades')).find(x=>x.id===id);
  o.status=st;o.concl=st==='c'?new Date().toISOString():null;await DB.salvar('atividades',o);S.aba=st;disciplina()}
async function delAtiv(id){if(confirm('Excluir atividade?')){await DB.apagar('atividades',id);disciplina()}}

async function subNotas(d){
  const l=(await DB.todos('anotacoes')).filter(x=>x.disc===d.id);
  const datas=x=>`<div class="mut">Criado em: ${fmt(x.criado)}${x.editado?'<br>Última alteração: '+fmt(x.editado):''}</div>`;
  $('#sub').innerHTML=`<div class="card"><input id="nt" placeholder="Título"><textarea id="nc" placeholder="Conteúdo"></textarea><button class="pri" id="na">Adicionar anotação</button></div>
  ${l.map(x=>`<div class="card"><b>${esc(x.titulo)}</b><p>${esc(x.conteudo)}</p>${datas(x)}
   <div class="row"><button onclick="edNota('${x.id}')">✏️</button><button class="dang" onclick="DB.apagar('anotacoes','${x.id}').then(disciplina)">🗑️</button></div>
   <h4>Comentários</h4>${(x.coments||[]).map((c,i)=>`<div class="card">${esc(c.t)}${datas(c)}<button onclick="edCom('${x.id}',${i})">✏️</button> <button class="dang" onclick="delCom('${x.id}',${i})">🗑️</button></div>`).join('')}
   <div class="row"><input id="cm${x.id}" placeholder="Novo comentário"><button onclick="addCom('${x.id}')">Enviar</button></div></div>`).join('')}`;
  $('#na').onclick=async()=>{if(!$('#nt').value.trim())return;await DB.salvar('anotacoes',{disc:d.id,titulo:$('#nt').value,conteudo:$('#nc').value,criado:new Date().toISOString()});disciplina()}}
const nota=async id=>(await DB.todos('anotacoes')).find(x=>x.id===id);
async function edNota(id){const o=await nota(id),t=prompt('Título:',o.titulo);if(t===null)return;const c=prompt('Conteúdo:',o.conteudo);
  if(c===null)return;o.titulo=t;o.conteudo=c;o.editado=new Date().toISOString();await DB.salvar('anotacoes',o);disciplina()}
async function addCom(id){const v=$('#cm'+id).value.trim();if(!v)return;const o=await nota(id);(o.coments=o.coments||[]).push({t:v,criado:new Date().toISOString()});await DB.salvar('anotacoes',o);disciplina()}
async function edCom(id,i){const o=await nota(id),t=prompt('Comentário:',o.coments[i].t);if(t===null)return;o.coments[i].t=t;o.coments[i].editado=new Date().toISOString();await DB.salvar('anotacoes',o);disciplina()}
async function delCom(id,i){const o=await nota(id);o.coments.splice(i,1);await DB.salvar('anotacoes',o);disciplina()}

async function subLinks(d){
  const l=(await DB.todos('links')).filter(x=>x.disc===d.id);
  $('#sub').innerHTML=`<div class="card"><input id="ln" placeholder="Nome"><input id="lu" placeholder="https://..."><input id="ld" placeholder="Descrição (opcional)"><button class="pri" id="la">Adicionar link</button></div>
  ${l.map(x=>`<div class="card"><b>${esc(x.nome)}</b><div class="mut">${esc(x.url)} · ${esc(x.desc)} · Adicionado: ${fmt(x.criado)}</div>
   <div class="row"><button onclick="window.open('${esc(x.url)}','_blank')">Abrir link</button><button onclick="navigator.clipboard.writeText('${esc(x.url)}');toast('Link copiado!')">Copiar link</button><button class="dang" onclick="DB.apagar('links','${x.id}').then(disciplina)">🗑️</button></div></div>`).join('')}`;
  $('#la').onclick=async()=>{if(!$('#lu').value.trim())return;await DB.salvar('links',{disc:d.id,nome:$('#ln').value||$('#lu').value,url:$('#lu').value,desc:$('#ld').value,criado:new Date().toISOString()});disciplina()}}

async function subArq(d){
  const l=(await DB.todos('arquivos')).filter(x=>x.disc===d.id);
  $('#sub').innerHTML=`<div class="card"><input id="af" type="file" multiple></div>
  ${l.map(x=>`<div class="card row"><div><b>${esc(x.nome)}</b><div class="mut">${Math.round(x.blob.size/1024)} KB · ${fmt(x.criado)}</div></div>
   <button onclick="baixa('${x.id}')">⬇️</button><button class="dang" onclick="DB.apagar('arquivos','${x.id}').then(disciplina)">🗑️</button></div>`).join('')}`;
  $('#af').onchange=async e=>{for(const f of e.target.files)await DB.salvar('arquivos',{disc:d.id,nome:f.name,blob:f,criado:new Date().toISOString()});disciplina()}}
async function baixa(id){const a=(await DB.todos('arquivos')).find(x=>x.id===id),l=document.createElement('a');l.href=URL.createObjectURL(a.blob);l.download=a.nome;l.click()}

async function avisos(){
  const [d,a]=await Promise.all([DB.todos('disciplinas'),DB.todos('atividades')]);
  const l=a.filter(alerta).sort((x,y)=>prazo(x).ms-prazo(y).ms);
  app.innerHTML=`<h2>🔔 Avisos de atividades</h2>${linhas(l,d)||'<p class="mut">Nenhuma atividade próxima do prazo.</p>'}`}

const CORES=['#fff176','#ff8a80','#80d8ff','#b9f6ca','#ffd180','#ea80fc'];
async function postits(){
  const l=(await DB.todos('postits')).sort((a,b)=>(b.fix?1:0)-(a.fix?1:0));
  app.innerHTML=`<h2>📝 Post-its</h2><div class="row" style="justify-content:flex-start">${CORES.map(c=>`<button style="background:${c};flex:0" onclick="novoPost('${c}')">+</button>`).join('')}</div><br>
  <div class="pos">${l.map(x=>`<div class="post" style="background:${x.cor}"><div class="row"><button onclick="fixa('${x.id}')">${x.fix?'📌':'📍'}</button><button class="dang" onclick="DB.apagar('postits','${x.id}').then(postits)">✖</button></div>
   <textarea onchange="salvaPost('${x.id}',this.value)">${esc(x.txt)}</textarea></div>`).join('')}</div>`}
const novoPost=async cor=>{await DB.salvar('postits',{cor,txt:'',fix:false});postits()};
const salvaPost=async(id,v)=>{const o=(await DB.todos('postits')).find(x=>x.id===id);o.txt=v;DB.salvar('postits',o)};
const fixa=async id=>{const o=(await DB.todos('postits')).find(x=>x.id===id);o.fix=!o.fix;await DB.salvar('postits',o);postits()};

function backup(){
  app.innerHTML=`<h2>💾 Backup</h2><div class="card"><p>Seus dados ficam salvos neste navegador (IndexedDB). Exporte um backup para guardar ou levar para outro computador.</p>
  <button class="pri" id="ex">Exportar backup</button></div><div class="card"><input type="file" id="im" accept=".json"><p class="mut">Importar substitui todos os dados atuais.</p></div>`;
  $('#ex').onclick=async()=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([await DB.exportar()],{type:'application/json'}));a.download='backup-organizador-'+new Date().toISOString().slice(0,10)+'.json';a.click()};
  $('#im').onchange=async e=>{if(e.target.files[0]&&confirm('Substituir todos os dados?')){await DB.importar(await e.target.files[0].text());toast('Backup importado!');ir('dashboard')}}}

function toast(t,cor,fn){const e=document.createElement('div');e.className='toast';e.textContent=t;if(cor)e.style.borderColor=cor;
  e.onclick=()=>{e.remove();fn&&fn()};$('#toasts').append(e);setTimeout(()=>e.remove(),9000)}
async function notificar(){ // aparece sempre que o site abre, enquanto a atividade estiver pendente e em alerta
  const [d,a]=await Promise.all([DB.todos('disciplinas'),DB.todos('atividades')]);
  a.filter(alerta).sort((x,y)=>prazo(x).ms-prazo(y).ms).slice(0,5).forEach(x=>toast(`${prazo(x).t}: ${x.titulo} (${d.find(y=>y.id===x.disc)?.nome||''})`,'#e74c3c',()=>{S.foco=x.id;ir('disciplina',{disc:x.disc,aba:x.status,sub:'ativ'})}))}

document.querySelectorAll('#menu nav button').forEach(b=>b.onclick=()=>ir(b.dataset.p));
$('#tema').onclick=()=>{const t=document.documentElement.dataset.t==='dark'?'':'dark';document.documentElement.dataset.t=t;localStorage.setItem('tema',t)};
document.documentElement.dataset.t=localStorage.getItem('tema')||'';
abrirDB().then(()=>{ir('dashboard');notificar()});

// Anotações por atividade (lista; atividades antigas com 'nota' única são convertidas)
const notasAt=x=>(x.notas||(x.nota?[{t:x.nota,criado:x.criada}]:[])).map((n,i)=>`<div class="nota"><div>${esc(n.t)}</div><div class="mut">Criado em: ${fmt(n.criado)}${n.editado?'<br>Última alteração: '+fmt(n.editado):''}</div><div class="row"><button onclick="edNA('${x.id}',${i})">✏️</button><button class="dang" onclick="delNA('${x.id}',${i})">🗑️</button></div></div>`).join('');
const atv=async id=>{const o=(await DB.todos('atividades')).find(x=>x.id===id);if(!o.notas){o.notas=o.nota?[{t:o.nota,criado:o.criada}]:[];delete o.nota}return o};
const salvaNA=async o=>{await DB.salvar('atividades',o);S.foco=o.id;disciplina()};
async function addNA(id){const v=$('#an'+id).value.trim();if(!v)return;const o=await atv(id);o.notas.push({t:v,criado:new Date().toISOString()});salvaNA(o)}
async function edNA(id,i){const o=await atv(id),t=prompt('Anotação:',o.notas[i].t);if(t===null)return;o.notas[i].t=t;o.notas[i].editado=new Date().toISOString();salvaNA(o)}
async function delNA(id,i){const o=await atv(id);o.notas.splice(i,1);salvaNA(o)}

// Calendário do mês no painel
function cal(a){const n=new Date(),y=n.getFullYear(),m=n.getMonth(),p=new Date(y,m,1).getDay(),t=new Date(y,m+1,0).getDate();
  const ds=a.filter(x=>x.data&&x.status!=='c').map(x=>x.data);
  let c=['D','S','T','Q','Q','S','S'].map(d=>`<b class="mut">${d}</b>`).join('')+'<i></i>'.repeat(p);
  for(let d=1;d<=t;d++){const k=`${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`,q=ds.filter(z=>z===k).length;
    c+=`<span class="dia ${d===n.getDate()?'hoje':''}">${d}${q?`<u>${q}</u>`:''}</span>`}
  return `<div class="card"><b>📅 ${n.toLocaleString('pt-BR',{month:'long',year:'numeric'})}</b><div class="cal">${c}</div></div>`}

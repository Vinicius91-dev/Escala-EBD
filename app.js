import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getAuth,signInWithEmailAndPassword,createUserWithEmailAndPassword,signOut,onAuthStateChanged} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {getFirestore,doc,getDoc,setDoc,deleteDoc,getDocs,collection,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";

import {$,esc,ico,aviso,confirma} from "./ui.js";
import {extra} from "./extras.js";
import {mais} from "./mais.js";
let anterior='home';
const app=$('#app');
const isAdm=()=>['admin','dono'].includes(eu.papel), dono=()=>eu.papel==='dono';
const voltar=`<div class="row"><button data-a="aba" data-v="back">${ico('arrow_back')}Voltar</button><button data-a="aba" data-v="home">${ico('home')}Início</button></div>`;
function menu(){
  const n=$('#nav'); n.hidden=false;
  n.innerHTML=[['home','home','Início'],['disp','calendar_month','Escala'],['cont','menu_book','Material'],['avisos','campaign','Avisos'],['config','settings','Ajustes']]
  .map(([k,i,t])=>`<button data-a="aba" data-v="${k}" class="${aba===k||(k==='disp'&&aba==='escala')?'on':''}">${ico(i)}${t}</button>`).join('');
}
if(firebaseConfig.apiKey==='COLE_AQUI'){app.textContent='Falta configurar o Firebase no arquivo config.js (veja o README).';throw 0}

const fb=initializeApp(firebaseConfig), auth=getAuth(fb), db=getFirestore(fb);
// segunda instância: o admin cadastra pessoas sem sair da própria conta
const auth2=getAuth(initializeApp(firebaseConfig,'cadastro'));
const email=l=>{l=l.trim().toLowerCase();return l.includes('@')?l:l+'@escola.app'};
const get=async(c,id)=>(await getDoc(doc(db,c,id))).data();
const all=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));

// trimestres e domingos
const agora=new Date();
const chave=n=>`${Math.floor(n/4)}-T${n%4+1}`;
const atual=agora.getFullYear()*4+Math.floor(agora.getMonth()/3);
function domingos(tri){
  const [a,t]=tri.split('-T').map(Number), r=[], d=new Date(a,(t-1)*3,1);
  d.setDate(1+(7-d.getDay())%7);
  while(d.getMonth()<t*3 && d.getFullYear()===a){
    r.push(`${a}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`);
    d.setDate(d.getDate()+7);
  }
  return r;
}
const br=d=>d.split('-').reverse().join('/');

let eu, tri=chave(atual+1), aba='disp', classes=[], users=[], disps=[], escala, minhas=new Set();

onAuthStateChanged(auth,async u=>{
  $('#sair').hidden=!u;
  if(!u){$('#nav').hidden=true;app.onclickExtra=app.onchangeExtra=null;return login()}
  try{
    eu=await get('users',u.uid);
    if(!eu?.ativo) throw 0;
    eu.uid=u.uid; aba='home'; await carregar();
  }catch{ aviso('Acesso não liberado ou sem internet. Fale com o administrador.'); signOut(auth) }
});
$('#sair').onclick=()=>signOut(auth);

function login(){
  app.innerHTML=`<div class="col card"><label>Usuário<input id="l" autocapitalize="none" autocomplete="username"></label>
  <label>Senha<input id="s" type="password" autocomplete="current-password"></label>
  <button class="p" data-a="entrar">Entrar</button><p id="erro" role="alert"></p></div>`;
}

async function carregar(){
  const adm=isAdm();
  classes=(await get('config','classes'))?.lista||[];
  disps=await all(query(collection(db,'disp'),where('tri','==',tri)));
  try{escala=await get('escalas',tri)}catch{escala=null} // professor não lê rascunho
  escala ||= {tri,aprovada:false,slots:{}};
  if(adm) users=await all(collection(db,'users'));
  minhas=new Set(disps.find(d=>d.uid===eu.uid)?.datas);
  tela();
}

function seletor(){
  const op=new Set([atual,atual+1,atual+2].map(chave).concat(tri));
  for(let i=1;i<=8;i++) op.add(chave(atual-i)); // histórico
  return `<label>Trimestre<select id="tri">${[...op].sort().map(k=>`<option ${k===tri?'selected':''} value="${k}">${k.replace('-T',' – trimestre ')}</option>`).join('')}</select></label>`;
}

function tela(){
  app.onclickExtra=app.onchangeExtra=null; menu();
  if(aba==='home'){
    const comum=[['disp','calendar_month','Escala'],['cont','menu_book','Material'],['avisos','campaign','Avisos'],['config','settings','Ajustes']];
    const itens=isAdm()?[...comum,['users','group','Usuários'],['per','date_range','Períodos'],['prod','inventory_2','Produtos'],['ped','receipt_long','Pedidos']]:comum;
    app.innerHTML=`<h2>Olá, ${esc(eu.nome)}</h2><div class="menu">${itens.map(([k,i,n])=>`<button data-a="aba" data-v="${k}">${ico(i)}${n}</button>`).join('')}<a class="btn" href="loja.html">${ico('storefront')}Loja</a></div>`;
    return;
  }
  if(['cont','per','prod','ped'].includes(aba)) return extra({db,app,adm:isAdm(),volta:voltar},aba).catch(e=>{console.error(e);app.innerHTML=voltar+'<p>Não foi possível abrir. Confira se as novas regras foram publicadas.</p>'});
  if(['avisos','config'].includes(aba)) return mais({db,app,auth,eu,adm:isAdm(),volta:voltar},aba).catch(e=>{console.error(e);app.innerHTML=voltar+'<p>Não foi possível abrir. Confira se as novas regras foram publicadas.</p>'});
  if(!isAdm()) return professor();
  app.innerHTML=voltar+(aba==='users'?cadastros():`<div class="row">${[['disp','Disponibilidade'],['escala','Escala montada']].map(([k,t])=>`<button data-a="aba" data-v="${k}" class="${aba===k?'on':''}">${t}</button>`).join('')}</div>`+seletor()+(aba==='disp'?calendario():grade()));
}

function professor(){
  if(!eu.classeId){app.innerHTML=voltar+'<p>Peça ao administrador para definir sua classe.</p>';return}
  const nome=classes.find(c=>c.id===eu.classeId)?.nome;
  app.innerHTML=voltar+`<p>Classe: <b>${esc(nome)}</b>. Toque nos domingos em que você pode e depois em <b>Concluído</b>. Em amarelo: outro professor da classe já marcou (você também pode marcar).</p>
  ${seletor()}<div class="datas">${domingos(tri).map(d=>{
    const o=disps.filter(x=>x.uid!==eu.uid&&x.classeId===eu.classeId&&x.datas.includes(d));
    const m=minhas.has(d);
    return `<button data-a="dia" data-v="${d}" aria-pressed="${m}" class="${m?'on':o.length?'outro':''}">${br(d)}<small>${m?'✔ Você marcou':'Tocar para marcar'}</small>${o.length?`<small>Também: ${o.map(x=>esc(x.nome)).join(', ')}</small>`:''}</button>`}).join('')}</div>
  <button class="p full" data-a="enviar">Concluído</button>
  ${escala.aprovada?`<h2>Escala aprovada</h2>${tabela()}`:''}`;
}

const noMes=(uid,d,cid)=>Object.entries(escala.slots).some(([k,v])=>{
  const [data,c]=k.split('|');
  return v.uid===uid && data.slice(0,7)===d.slice(0,7) && !(data===d&&c===cid);
});

function calendario(){
  return `<p>Quem está disponível em cada domingo. Gere a sugestão e revise na aba Escala.</p>
  <button class="p full" data-a="gerar">Gerar sugestão automática</button>`+domingos(tri).map(d=>`<div class="card"><b>${br(d)}</b>${classes.map(c=>`<div>${esc(c.nome)}: ${disps.filter(x=>x.classeId===c.id&&x.datas.includes(d)).map(x=>esc(x.nome)).join(', ')||'<i>ninguém</i>'}</div>`).join('')}</div>`).join('');
}

function tabela(){
  return `<div class="tab"><table><tr><th>Domingo</th>${classes.map(c=>`<th>${esc(c.nome)}</th>`).join('')}</tr>${domingos(tri).map(d=>`<tr><th>${br(d)}</th>${classes.map(c=>`<td>${esc(escala.slots[d+'|'+c.id]?.nome||'—')}</td>`).join('')}</tr>`).join('')}</table></div>`;
}

function grade(){
  const edit=domingos(tri).map(d=>`<div class="card"><b>${br(d)}</b>${classes.map(c=>{
    const k=d+'|'+c.id, sel=escala.slots[k];
    const ps=users.filter(u=>u.ativo&&u.classeId===c.id);
    if(sel&&!ps.some(u=>u.id===sel.uid)) ps.push({id:sel.uid,nome:sel.nome});
    return `<label>${esc(c.nome)}<select data-slot="${k}"><option value="">— vazio —</option>${ps.map(u=>`<option value="${u.id}" ${sel?.uid===u.id?'selected':''}>${esc(u.nome)}${disps.some(x=>x.uid===u.id&&x.datas.includes(d))?' ✔ disponível':''}</option>`).join('')}</select></label>`}).join('')}</div>`).join('');
  return `<h2>${escala.aprovada?'Escala aprovada':'Rascunho (aguarda aprovação)'}</h2>${tabela()}
  <div class="row"><button class="p" data-a="aprovar">Aprovar escala</button>
  ${escala.aprovada?'<button data-a="png">Exportar PNG</button><button data-a="jpeg">Exportar JPEG</button>':''}
  <button class="x" data-a="apagar">Apagar escala</button></div><h2>Editar</h2>${edit}`;
}

function cadastros(){
  return `<div class="card"><h2>Classes</h2>${classes.map(c=>`<div class="row"><span>${esc(c.nome)}</span><button class="x" data-a="delclasse" data-v="${c.id}">Apagar</button></div>`).join('')}
  <div class="row"><input id="nc" placeholder="Nome da classe"><button data-a="classe">Adicionar classe</button></div></div>
  <div class="card col"><h2>Cadastrar pessoa</h2><input id="n" placeholder="Nome"><input id="nl" placeholder="Usuário (ex: maria)" autocapitalize="none"><input id="ns" inputmode="numeric" placeholder="Senha com 6 números">
  <select id="ncl">${classes.map(c=>`<option value="${c.id}">${esc(c.nome)}</option>`).join('')}</select>${dono()?'<select id="np"><option value="prof">Professor</option><option value="admin">Administrador</option></select>':''}<button class="p" data-a="novo">Cadastrar</button></div>
  ${users.map(u=>{const pode=dono()||u.papel==='prof', eumesmo=u.id===eu.uid;return `<div class="card"><b>${esc(u.nome)}</b> (${esc(u.login)})<small>${{dono:'Proprietário',admin:'Administrador'}[u.papel]||'Professor'}</small>
  ${pode?`<label>Classe<select data-user="${u.id}"><option value="">— sem classe —</option>${classes.map(c=>`<option value="${c.id}" ${u.classeId===c.id?'selected':''}>${esc(c.nome)}</option>`).join('')}</select></label>
  ${dono()&&!eumesmo?`<label>Perfil<select data-papel="${u.id}">${[['prof','Professor'],['admin','Administrador'],['dono','Proprietário']].map(([k,n])=>`<option value="${k}" ${u.papel===k?'selected':''}>${n}</option>`).join('')}</select></label>`:''}
  <div class="row"><button data-a="editar" data-v="${u.id}">Editar nome</button>${eumesmo?'':`<button class="x" data-a="deluser" data-v="${u.id}">Apagar</button>`}</div>`:''}</div>`}).join('')}`;
}

const salvar=()=>setDoc(doc(db,'escalas',tri),escala);

function gerar(){
  const carga={}, vagas=[];
  Object.values(escala.slots).forEach(v=>carga[v.uid]=(carga[v.uid]||0)+1);
  const cand=(d,c)=>disps.filter(x=>x.classeId===c&&x.datas.includes(d)&&users.some(u=>u.id===x.uid&&u.ativo&&u.classeId===c));
  domingos(tri).forEach(d=>classes.forEach(c=>{if(!escala.slots[d+'|'+c.id])vagas.push([d,c.id])}));
  vagas.sort((a,b)=>cand(...a).length-cand(...b).length); // vagas difíceis primeiro
  for(const [d,c] of vagas){
    const p=cand(d,c).filter(x=>!noMes(x.uid,d,c)).sort((a,b)=>(carga[a.uid]||0)-(carga[b.uid]||0))[0];
    if(p){escala.slots[d+'|'+c]={uid:p.uid,nome:p.nome};carga[p.uid]=(carga[p.uid]||0)+1}
  }
  escala.aprovada=false;
}

function exportar(tipo){
  const L=[170,...classes.map(()=>240)], W=L.reduce((a,b)=>a+b), H=60, dias=domingos(tri);
  const cv=document.createElement('canvas'), x=cv.getContext('2d');
  cv.width=W; cv.height=H*(dias.length+2);
  x.fillStyle='#fff'; x.fillRect(0,0,W,cv.height);
  x.fillStyle='#14533c'; x.fillRect(0,0,W,H);
  x.font='bold 24px sans-serif'; x.textBaseline='middle'; x.fillStyle='#fff';
  x.fillText('Escala '+tri,12,H/2);
  [['Domingo',...classes.map(c=>c.nome)],...dias.map(d=>[br(d),...classes.map(c=>escala.slots[d+'|'+c.id]?.nome||'—')])]
  .forEach((linha,i)=>{let px=0;linha.forEach((t,j)=>{
    x.strokeStyle='#9bb0a5'; x.strokeRect(px,H*(i+1),L[j],H);
    x.fillStyle='#14201a'; x.font=(i&&j?'':'bold ')+'22px sans-serif';
    x.fillText(t,px+10,H*(i+1.5),L[j]-20); px+=L[j];
  })});
  const a=document.createElement('a');
  a.download=`escala-${tri}.${tipo}`; a.href=cv.toDataURL('image/'+tipo,.95); a.click();
}

const acoes={
  async entrar(){
    try{await signInWithEmailAndPassword(auth,email($('#l').value),$('#s').value)}
    catch(e){$('#erro').textContent='Não entrou. Código: '+e.code+' (usuário enviado: '+email($('#l').value)+')'}
  },
  aba(v){if(v==='back')v=anterior===aba?'home':anterior;anterior=aba;aba=v;tela()},
  dia(d){
    if(minhas.has(d)) minhas.delete(d);
    else{
      if([...minhas].some(m=>m.slice(0,7)===d.slice(0,7))) aviso('Atenção: 2º domingo no mesmo mês só com autorização do administrador.');
      minhas.add(d);
    }
    const y=scrollY; professor(); scrollTo(0,y);
  },
  async enviar(){
    await setDoc(doc(db,'disp',tri+'_'+eu.uid),{tri,uid:eu.uid,nome:eu.nome,classeId:eu.classeId,datas:[...minhas].sort()});
    await carregar(); aviso('Datas enviadas com sucesso!');
  },
  async gerar(){gerar();await salvar();aba='escala';tela();aviso('Sugestão gerada. Revise e aprove.')},
  async aprovar(){
    const n={};
    for(const [k,v] of Object.entries(escala.slots)){const m=v.uid+k.slice(0,7);n[m]=(n[m]||[]).concat(v.nome)}
    const rep=Object.values(n).filter(a=>a.length>1).map(a=>a[0]);
    if(rep.length&&!await confirma(`Com 2 ou mais domingos no mesmo mês: ${[...new Set(rep)].join(', ')}. Autorizar?`))return;
    escala.aprovada=true;await salvar();tela();aviso('Escala aprovada!');
  },
  async apagar(){if(await confirma('Apagar a escala deste trimestre?')){await deleteDoc(doc(db,'escalas',tri));await carregar()}},
  png(){exportar('png')}, jpeg(){exportar('jpeg')},
  async classe(){
    const nome=$('#nc').value.trim(); if(!nome)return;
    await setDoc(doc(db,'config','classes'),{lista:[...classes,{id:'c'+Date.now(),nome}]});await carregar();
  },
  async delclasse(id){
    if(!await confirma('Apagar esta classe? Ela também sai das escalas antigas na tela.'))return;
    await setDoc(doc(db,'config','classes'),{lista:classes.filter(c=>c.id!==id)});await carregar();
  },
  async novo(){
    const nome=$('#n').value.trim(), login=$('#nl').value.trim().toLowerCase(), senha=$('#ns').value, classeId=$('#ncl').value;
    if(!nome||!/^[a-z0-9._-]+$/.test(login)||!/^\d{6}$/.test(senha)||(!classeId&&($('#np')?.value||'prof')==='prof')) return aviso('Preencha tudo. Usuário sem espaços ou acentos; senha com 6 números.');
    try{
      const {user}=await createUserWithEmailAndPassword(auth2,email(login),senha);
      await setDoc(doc(db,'users',user.uid),{nome,login,classeId,papel:$('#np')?.value||'prof',ativo:true});
      await signOut(auth2);await carregar();aviso('Cadastrado!');
    }catch(e){aviso(e.code==='auth/email-already-in-use'?'Esse usuário já existe.':'Não foi possível cadastrar.')}
  },
  async editar(uid){
    const {id,...u}=users.find(x=>x.id===uid);
    const nome=prompt('Novo nome:',u.nome)?.trim(); if(!nome)return;
    await setDoc(doc(db,'users',id),{...u,nome});
    if(id===eu.uid) eu.nome=nome;
    await carregar();aviso('Nome alterado.');
  },
  async deluser(id){
    if(!await confirma('Apagar esta pessoa?'))return;
    await deleteDoc(doc(db,'users',id));
    await Promise.all((await all(query(collection(db,'disp'),where('uid','==',id)))).map(d=>deleteDoc(doc(db,'disp',d.id))));
    await carregar();
  }
};

document.onclick=async e=>{
  const x=e.target.closest('[data-x]');
  if(x){x.disabled=true;try{await app.onclickExtra?.(x)}catch(err){console.error(err);aviso('Não deu certo. Verifique a internet e as regras.')}x.disabled=false;return}
  const b=e.target.closest('[data-a]'); if(!b||b.disabled)return;
  b.disabled=true;
  try{await acoes[b.dataset.a](b.dataset.v)}catch(err){console.error(err);aviso('Não deu certo. Verifique a internet e tente de novo.')}
  b.disabled=false;
};
app.onchange=async e=>{
  const s=e.target;
  try{
    if(app.onchangeExtra) return await app.onchangeExtra(s);
    if(s.id==='tri'){tri=s.value;await carregar()}
    else if(s.dataset.slot){
      const k=s.dataset.slot,[d,c]=k.split('|'),u=users.find(u=>u.id===s.value);
      if(u&&noMes(u.id,d,c)&&!await confirma(u.nome+' já está escalado neste mês. Autorizar?'))return tela();
      if(u) escala.slots[k]={uid:u.id,nome:u.nome}; else delete escala.slots[k];
      escala.aprovada=false;const y=scrollY;await salvar();tela();scrollTo(0,y);
    }else if(s.dataset.papel){
      const {id,...u}=users.find(u=>u.id===s.dataset.papel);
      if(await confirma('Mudar o perfil de '+u.nome+'?')) await setDoc(doc(db,'users',id),{...u,papel:s.value});
      await carregar();
    }else if(s.dataset.user){
      const {id,...u}=users.find(u=>u.id===s.dataset.user);
      await setDoc(doc(db,'users',id),{...u,classeId:s.value});await carregar();aviso('Classe alterada.');
    }
  }catch(err){console.error(err);aviso('Não foi possível salvar.')}
};

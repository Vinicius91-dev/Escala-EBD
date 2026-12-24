import {initializeApp} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {getFirestore,collection,getDocs,addDoc,doc,onSnapshot} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {firebaseConfig} from "./config.js";
import {$,esc,aviso,link,confirma} from "./ui.js";
const db=getFirestore(initializeApp(firebaseConfig)), app=$('#app'), q=new URLSearchParams(location.search);
let prods=[];
const falha=()=>app.textContent='Não foi possível carregar. Verifique o link e a internet.';
if(q.get('pedido')) onSnapshot(doc(db,'pedidos',q.get('pedido')),s=>{
  const p=s.data(); if(!p) return falha();
  app.innerHTML=`<div class="card"><h2>Seu pedido</h2><p>${esc(p.produto)} (${p.periodo})</p><p>Situação: <b>${p.status}</b></p>${link(p.link,'Abrir material')}<p>Guarde o endereço desta página para acompanhar.</p></div>`;
},falha);
else try{
  prods=(await getDocs(collection(db,'produtos'))).docs.map(d=>({id:d.id,...d.data()})).filter(p=>p.ativo&&(!q.get('p')||p.periodo===q.get('p')));
  app.innerHTML=`<div class="col card"><label>Seu nome<input id="n" maxlength="60"></label><label>Telefone ou e-mail<input id="c" maxlength="60"></label></div>`+
  (prods.map(p=>`<div class="card"><h2>${esc(p.titulo)}</h2><p>${esc(p.descricao)}</p><p>${p.periodo}, <b>R$ ${Number(p.preco).toFixed(2)}</b></p><button class="p full" data-v="${p.id}">Fazer pedido</button></div>`).join('')||'<p>Nenhum produto neste período.</p>');
}catch{falha()}
app.onclick=async e=>{
  const b=e.target.closest('button[data-v]'); if(!b)return;
  const p=prods.find(x=>x.id===b.dataset.v), nome=$('#n').value.trim(), contato=$('#c').value.trim();
  if(!nome||!contato){scrollTo(0,0);return aviso('Escreva seu nome e um contato.')}
  if(!await confirma(`Pedir ${p.titulo} por R$ ${Number(p.preco).toFixed(2)}?`))return;
  b.disabled=true;
  try{const r=await addDoc(collection(db,'pedidos'),{produtoId:p.id,produto:p.titulo,periodo:p.periodo,preco:p.preco,nome,contato,status:'Novo',criado:Date.now()});location.search='?pedido='+r.id}
  catch{b.disabled=false;aviso('Pedido não enviado. Tente de novo.')}
};

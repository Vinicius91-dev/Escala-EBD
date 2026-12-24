import {doc,getDoc,setDoc,addDoc,updateDoc,deleteDoc,getDocs,collection,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {$,esc,ico,aviso,link,confirma} from "./ui.js";
const meses='Jan Fev Mar Abr Mai Jun Jul Ago Set Out Nov Dez'.split(' ');
const STATUS=['Novo','Recebido','Em processamento','Concluído','Cancelado'];
let db,app,adm,volta,dados=[],vis=[],ano=new Date().getFullYear()+1,edit=null;
const lista=async q=>(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()}));
const campo=(id,t,v='',tipo='text')=>`<label>${t}<input id="${id}" type="${tipo}" value="${esc(v)}"></label>`;

export async function extra(ctx,v){
  ({db,app,adm,volta}=ctx); edit=null;
  if(v==='cont'){
    vis=(await getDoc(doc(db,'config','visivel'))).data()?.meses||[];
    dados=adm?await lista(collection(db,'conteudos')):(await Promise.all(vis.map(m=>lista(query(collection(db,'conteudos'),where('mes','==',m)))))).flat();
    dados.sort((a,b)=>a.mes.localeCompare(b.mes));
  }
  if(v==='per') vis=(await getDoc(doc(db,'config','visivel'))).data()?.meses||[];
  if(v==='prod') dados=await lista(collection(db,'produtos'));
  if(v==='ped') dados=(await lista(collection(db,'pedidos'))).sort((a,b)=>b.criado-a.criado);
  desenha(v);
}

function desenha(v){
  const d=edit||{};
  let h='';
  if(v==='cont') h=(adm?`<div class="card"><h2>${edit?'Editar':'Novo'} material</h2>${campo('ct','Título',d.titulo)}${campo('cl','Link (https://)',d.link)}${campo('cm','Mês',d.mes,'month')}<button class="p" data-x="salvaC">Salvar</button></div>`:'')+
    (dados.map(c=>`<div class="card"><b>${esc(c.titulo)}</b><small>${c.mes.split('-').reverse().join('/')}</small><div class="row">${link(c.link,ico('menu_book')+'Abrir')}${adm?`<button data-x="editar" data-v="${c.id}">Editar</button><button class="x" data-x="apagaC" data-v="${c.id}">Apagar</button>`:''}</div></div>`).join('')||'<p>Nenhum material liberado.</p>');
  if(v==='per'){
    const atalhos=[...[0,1,2,3].map(i=>[`${i+1}º trimestre`,i*3,3]),['1º semestre',0,6],['2º semestre',6,6],['Ano todo',0,12],['Limpar',0,0]];
    h=`<div class="card"><h2>Meses visíveis aos professores</h2>${campo('ano','Ano',ano,'number')}<div class="row">${atalhos.map(([n,i,q])=>`<button data-x="atalho" data-v="${i},${q}">${n}</button>`).join('')}</div>
    ${meses.map((n,i)=>{const m=`${ano}-${String(i+1).padStart(2,'0')}`;return `<label><input type="checkbox" class="m" value="${m}" ${vis.includes(m)?'checked':''}>${n}</label>`}).join('')}<button class="p full" data-x="salvaP">Salvar períodos</button></div>`;
  }
  if(v==='prod'){
    const periodos=[...new Set(dados.map(p=>p.periodo))].sort();
    h=`<div class="card"><h2>${edit?'Editar':'Novo'} produto</h2>${campo('pt','Nome',d.titulo)}${campo('pd','Descrição',d.descricao)}${campo('pp','Preço (R$)',d.preco,'number')}
    <label>Trimestre<select id="pq">${[ano-1,ano,ano+1].flatMap(a=>[1,2,3,4].map(t=>`${a}-T${t}`)).map(k=>`<option ${(d.periodo||ano+'-T1')===k?'selected':''}>${k}</option>`).join('')}</select></label><button class="p" data-x="salvaPr">Salvar</button></div>
    <div class="card"><h2>Links públicos</h2>${periodos.map(p=>`<div class="row"><button data-x="copiar" data-v="${p}">${ico('link')}Copiar link ${p}</button></div>`).join('')||'Cadastre um produto.'}</div>`+
    dados.map(p=>`<div class="card"><b>${esc(p.titulo)}</b><small>${p.periodo}, R$ ${Number(p.preco).toFixed(2)}</small><div class="row"><button data-x="editar" data-v="${p.id}">Editar</button><button class="x" data-x="apagaPr" data-v="${p.id}">Apagar</button></div></div>`).join('');
  }
  if(v==='ped') h=`<div class="row"><button class="p" data-x="excel">${ico('table')}Excel</button><button class="p" data-x="pdf">${ico('picture_as_pdf')}PDF</button></div>
    <div class="tab"><table><tr><th>Data</th><th>Nome</th><th>Contato</th><th>Produto</th><th>Período</th><th>Status</th></tr>${dados.map(p=>`<tr><td>${new Date(p.criado).toLocaleDateString('pt-BR')}</td><td>${esc(p.nome)}</td><td>${esc(p.contato)}</td><td>${esc(p.produto)}</td><td>${p.periodo}</td><td>${p.status}</td></tr>`).join('')}</table></div>`+
    dados.map(p=>`<div class="card row"><b>${esc(p.nome)}: ${esc(p.produto)} (${p.periodo})</b><label>Status<select data-ped="${p.id}">${STATUS.map(s=>`<option ${s===p.status?'selected':''}>${s}</option>`).join('')}</select></label><button data-x="entrega" data-v="${p.id}">Enviar link de entrega</button></div>`).join('');
  app.innerHTML=volta+h;
  app.onclickExtra=async b=>{
    const x=b.dataset.x,val=b.dataset.v, recarrega=()=>extra({db,app,adm,volta},v);
    if(x==='editar'){edit=dados.find(i=>i.id===val);desenha(v);scrollTo(0,0)}
    if(x==='salvaC'){
      const o={titulo:$('#ct').value.trim(),link:$('#cl').value.trim(),mes:$('#cm').value};
      if(!o.titulo||!o.mes||!/^https:\/\//.test(o.link))return aviso('Preencha título, mês e um link https://');
      await (edit?setDoc(doc(db,'conteudos',edit.id),o):addDoc(collection(db,'conteudos'),o));await recarrega();aviso('Salvo!');
    }
    if(x==='salvaPr'){
      const o={titulo:$('#pt').value.trim(),descricao:$('#pd').value.trim(),preco:Number($('#pp').value),periodo:$('#pq').value,ativo:true};
      if(!o.titulo||!(o.preco>=0))return aviso('Informe nome e preço.');
      await (edit?setDoc(doc(db,'produtos',edit.id),o):addDoc(collection(db,'produtos'),o));await recarrega();aviso('Salvo!');
    }
    if((x==='apagaC'||x==='apagaPr')&&await confirma('Apagar este item?')){await deleteDoc(doc(db,x==='apagaC'?'conteudos':'produtos',val));await recarrega()}
    if(x==='copiar'){const u=new URL('loja.html?p='+val,location.href).href;try{await navigator.clipboard.writeText(u);aviso('Link copiado!')}catch{prompt('Copie o link:',u)}}
    if(x==='atalho'){const [i,q]=val.split(',').map(Number);document.querySelectorAll('.m').forEach((c,n)=>c.checked=n>=i&&n<i+q)}
    if(x==='salvaP'){
      const sel=[...document.querySelectorAll('.m:checked')].map(c=>c.value);
      vis=[...vis.filter(m=>!m.startsWith(ano+'-')),...sel];
      await setDoc(doc(db,'config','visivel'),{meses:vis});aviso('Períodos salvos!');
    }
    if(x==='entrega'){const u=prompt('Link do material (https://):');if(u&&/^https:\/\//.test(u)){await updateDoc(doc(db,'pedidos',val),{link:u});aviso('Link enviado ao pedido.')}}
    if(x==='pdf') print();
    if(x==='excel'){
      const X=await import('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/+esm'), wb=X.utils.book_new();
      X.utils.book_append_sheet(wb,X.utils.json_to_sheet(dados.map(p=>({Data:new Date(p.criado).toLocaleDateString('pt-BR'),Nome:p.nome,Contato:p.contato,Produto:p.produto,Período:p.periodo,Preço:p.preco,Status:p.status}))),'Pedidos');
      X.writeFile(wb,'pedidos.xlsx');
    }
  };
  app.onchangeExtra=async s=>{
    if(s.id==='ano'){ano=Number(s.value);desenha(v)}
    if(s.dataset.ped){
      if(!await confirma('Mudar o status para '+s.value+'?'))return desenha(v);
      await updateDoc(doc(db,'pedidos',s.dataset.ped),{status:s.value});await extra({db,app,adm,volta},v);aviso('Status atualizado.');
    }
  };
}

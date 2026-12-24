import {doc,setDoc,addDoc,updateDoc,getDocs,collection,query,where} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import {updatePassword,reauthenticateWithCredential,EmailAuthProvider} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {$,esc,aviso,confirma} from "./ui.js";
const PARA={todos:'Todos',prof:'Professores',admin:'Administradores'};
const EST={rascunho:'Rascunho',publicado:'Publicado',arquivado:'Arquivado'};
const op=(o,s)=>Object.entries(o).map(([k,n])=>`<option value="${k}" ${k===s?'selected':''}>${n}</option>`).join('');
const campo=(id,t,v='',tipo='text')=>`<label>${t}<input id="${id}" type="${tipo}" value="${esc(v)}"></label>`;

export async function mais(ctx,v){
  const {db,app,adm,volta,eu,auth}=ctx;
  app.onchangeExtra=null;
  if(v==='config'){
    app.innerHTML=volta+`<div class="card col"><h2>Meus dados</h2>${campo('cn','Nome',eu.nome)}${campo('cs','Sobrenome',eu.sobrenome||'')}<button class="p" data-x="dados">Salvar dados</button></div>
    <div class="card col"><h2>Trocar senha</h2>${campo('sa','Senha atual','','password')}${campo('sn','Senha nova (mínimo 6)','','password')}<button class="p" data-x="senha">Trocar senha</button></div>`;
    app.onclickExtra=async b=>{
      if(b.dataset.x==='dados'){
        const o={nome:$('#cn').value.trim(),sobrenome:$('#cs').value.trim()};
        if(!o.nome) return aviso('Escreva seu nome.');
        await updateDoc(doc(db,'users',eu.uid),o); Object.assign(eu,o); aviso('Dados salvos!');
      }else{
        const atual=$('#sa').value, nova=$('#sn').value;
        if(nova.length<6) return aviso('A senha nova precisa de 6 ou mais caracteres.');
        try{await reauthenticateWithCredential(auth.currentUser,EmailAuthProvider.credential(auth.currentUser.email,atual))}
        catch{return aviso('Senha atual incorreta.')}
        await updatePassword(auth.currentUser,nova); $('#sa').value=$('#sn').value=''; aviso('Senha trocada!');
      }
    };
    return;
  }
  const c=collection(db,'avisos');
  const q=adm?c:query(c,where('estado','==','publicado'),where('para','in',['todos','prof']));
  const todos=(await getDocs(q)).docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>b.quando-a.quando);
  const lista=adm?todos:todos.filter(a=>a.quando<=Date.now());
  let edit=null;
  const desenha=()=>{
    const d=edit||{};
    app.innerHTML=volta+(adm?`<div class="card col"><h2>${edit?'Editar':'Novo'} aviso</h2>${campo('at','Título',d.titulo)}<label>Texto<textarea id="ax" rows="4">${esc(d.texto)}</textarea></label>
    <label>Para<select id="ap">${op(PARA,d.para)}</select></label><label>Situação<select id="ae">${op(EST,d.estado)}</select></label>${campo('aq','Agendar para (vazio = agora)','','datetime-local')}<button class="p" data-x="salva">Salvar aviso</button></div>`:'')+
    (lista.map(a=>`<div class="card"><h2>${esc(a.titulo)}</h2><p style="white-space:pre-wrap">${esc(a.texto)}</p><small>${new Date(a.quando).toLocaleString('pt-BR')}${adm?`, ${EST[a.estado]}, ${PARA[a.para]}`:''}</small>${adm?`<div class="row"><button data-x="editar" data-v="${a.id}">Editar</button></div>`:''}</div>`).join('')||'<p>Nenhum aviso.</p>');
  };
  desenha();
  app.onclickExtra=async b=>{
    if(b.dataset.x==='editar'){edit=lista.find(a=>a.id===b.dataset.v);desenha();scrollTo(0,0);return}
    const quando=$('#aq').value?new Date($('#aq').value).getTime():(edit?.quando||Date.now());
    const o={titulo:$('#at').value.trim(),texto:$('#ax').value.trim(),para:$('#ap').value,estado:$('#ae').value,quando};
    if(!o.titulo||!o.texto) return aviso('Escreva o título e o texto.');
    if(o.estado==='publicado'&&!await confirma('Publicar este aviso?')) return;
    await (edit?setDoc(doc(db,'avisos',edit.id),o):addDoc(c,o));
    await mais(ctx,v); aviso('Aviso salvo!');
  };
}

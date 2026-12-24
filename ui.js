export const $=s=>document.querySelector(s);
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
export const ico=n=>`<span class="ms" aria-hidden="true">${n}</span>`;
export const aviso=t=>{const m=$('#msg');m.textContent=t;m.hidden=false;clearTimeout(aviso.t);aviso.t=setTimeout(()=>m.hidden=true,4500)};
export const link=(u,t)=>/^https:\/\//i.test(u||'')?`<a class="btn p" target="_blank" rel="noopener" href="${esc(u)}">${t}</a>`:'';
export const confirma=t=>new Promise(ok=>{
  const d=document.createElement('dialog');
  d.innerHTML=`<p>${esc(t)}</p><label><input type="checkbox">Sim, tenho certeza</label><div class="row"><button class="p" disabled>Confirmar</button><button>Cancelar</button></div>`;
  document.body.append(d);
  const [s,n]=d.querySelectorAll('button');
  d.querySelector('input').onchange=e=>s.disabled=!e.target.checked;
  const fim=v=>{d.remove();ok(v)};
  s.onclick=()=>fim(true); n.onclick=()=>fim(false); d.oncancel=()=>fim(false); d.showModal();
});

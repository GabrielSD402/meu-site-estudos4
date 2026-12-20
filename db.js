// Banco de dados local (IndexedDB). Guarda tudo em "stores".
const STORES=['disciplinas','atividades','anotacoes','links','postits','arquivos'];
let _db;
function abrirDB(){return new Promise((ok,err)=>{
  const r=indexedDB.open('organizador',1);
  r.onupgradeneeded=()=>STORES.forEach(s=>r.result.createObjectStore(s,{keyPath:'id'}));
  r.onsuccess=()=>{_db=r.result;ok()};r.onerror=()=>err(r.error)})}
const tx=(s,m='readonly')=>_db.transaction(s,m).objectStore(s);
const req=r=>new Promise((ok,err)=>{r.onsuccess=()=>ok(r.result);r.onerror=()=>err(r.error)});
const DB={
  todos:s=>req(tx(s).getAll()),
  salvar:(s,o)=>{o.id=o.id||crypto.randomUUID();return req(tx(s,'readwrite').put(o))},
  apagar:(s,id)=>req(tx(s,'readwrite').delete(id)),
  async exportar(){const d={};for(const s of STORES)d[s]=await DB.todos(s);
    for(const a of d.arquivos){a.dados=await new Promise(r=>{const f=new FileReader();f.onload=()=>r(f.result);f.readAsDataURL(a.blob)});delete a.blob}
    return JSON.stringify(d)},
  async importar(txt){const d=JSON.parse(txt);
    for(const s of STORES){await req(tx(s,'readwrite').clear());
      for(const o of d[s]||[]){if(s==='arquivos'){o.blob=await (await fetch(o.dados)).blob();delete o.dados}
        await req(tx(s,'readwrite').put(o))}}}
};

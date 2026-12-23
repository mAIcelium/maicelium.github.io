'use strict';
const $=s=>document.querySelector(s), $$=s=>Array.from(document.querySelectorAll(s));
const sections=$$('section'), words=$$('.words'), menu=$('#menu'), menuLinks=$$('#menu a');
const sound=$('#sound'), track=$('#ambience'), movie=$('video'), modal=$('#cinema');
const lang=$('#lang'), inspector=$('#inspector');
const reduce=matchMedia('(prefers-reduced-motion: reduce)');
let en=false, active=-1, position=0, step=0;
const cap=(x,a,b)=>Math.max(a,Math.min(x,b));
const rail=sections.map((s,i)=>{
 const link=document.createElement('a'); link.href='#'+s.id;
 link.append(document.createElement('span')); $('.rail').append(link);return link;
});
function labels(){
 rail.forEach((a,i)=>a.ariaLabel=a.firstChild.textContent=i===0?menuLinks[0].textContent:i===simIndex?menuLinks[2].textContent:sections[i].querySelector('h2').textContent);
 const last=active===simIndex;
 $('.hint').href='#'+sections[last?0:active+1].id;
 $('#hintText').textContent=last?(en?'Back to the start':'Volver al inicio'):active===0?(en?'Scroll to explore':'Desplázate para explorar'):(en?'Keep scrolling':'Seguir explorando');
 $('#soundText').textContent=track.paused?(en?'Enable sound':'Activar sonido'):(en?'Mute sound':'Silenciar');
 sound.setAttribute('aria-pressed',String(!track.paused));
}
const tr=(a,b)=>en?b:a;
const scenario=$('#scenario'), pins=$('#pins'), runBtn=$('#run'), skipBtn=$('#skip');
const labs={
 sql:{
 role:['PostgreSQL','PostgreSQL'],tools:['PostgreSQL','Grafana'],
 clue:['20 de 20 conexiones ocupadas. Los tiempos de espera coinciden con el nuevo código.','All 20 connections are busy. The waits coincide with the new code.'],
 cause:['La petición de tarifa por HTTP mantiene abierta la transacción SQL.','An HTTP quote request keeps the SQL transaction open.'],
 fix:['Consultar la tarifa antes de BEGIN y repetir la carga original.','Fetch the quote before BEGIN and replay the original load.'],
 result:['La latencia P95 baja de 2.400 a 135 ms y los errores HTTP 500 pasan del 12 % al 0 %.','P95 falls from 2,400 to 135 ms. HTTP 500 errors drop from 12% to 0%.'],
 checks:[['La latencia P95 pasa de 120 a 2.400 ms y el 12 % de las peticiones falla con HTTP 500.','P95 rises from 120 to 2,400 ms. 12% of requests fail with HTTP 500.'],['El último cambio incluye una consulta de tarifa de envío en la transacción.','The latest change adds a shipping quote lookup to the transaction.'],['Los pods están listos. CPU y memoria permanecen estables.','All pods are ready. CPU and memory are stable.']]
 },
 invoice:{
 role:['PostgreSQL','PostgreSQL'],tools:['PostgreSQL','Grafana'],
 clue:['GET /invoices agota las conexiones. Una consulta lee la tabla de facturas completa.','GET /invoices exhausts the pool. A query scans the entire invoices table.'],
 cause:['Falta un índice en invoices.customer_id. Cada búsqueda recorre toda la tabla.','An index on invoices.customer_id is missing. Each search scans the entire table.'],
 fix:['Crear el índice en un entorno aislado y repetir las consultas con la misma carga.','Build the index in a sandbox and replay the same queries under the same load.'],
 result:['Con el índice, el plan de ejecución evita el recorrido completo. La prueba libera las conexiones a tiempo.','With the index, the query plan avoids a full scan. The test releases connections in time.'],
 checks:[['La espera para obtener una conexión se dispara en la API de facturación.','Waiting times for billing connections spike.'],['El filtro de facturas por cliente se ejecuta en cada petición.','Each request filters invoices by customer.'],['La base de datos mantiene la misma capacidad.','Database capacity is unchanged.']]
 },
 redis:{
 role:['Caché','Cache'],tools:['Redis','Grafana'],
 clue:['El catálogo repite consultas idénticas. La tasa de aciertos de caché cae al 8 %.','The catalog repeats identical queries. Cache hits drop to 8%.'],
 cause:['El prefijo de lectura cambió a v2, pero el escritor sigue usando v1.','The reader now uses the v2 prefix, but the writer still uses v1.'],
 fix:['Usar el mismo prefijo en ambos servicios y repetir las consultas.','Use the same prefix in both services and replay the queries.'],
 result:['La tasa de aciertos de caché sube del 8 % al 94 %. La latencia P95 baja a 98 ms.','The cache hit rate rises from 8% to 94%. P95 latency drops to 98 ms.'],
 checks:[['El volumen de lecturas SQL se dispara con el mismo tráfico.','SQL reads spike at the same request rate.'],['El último cambio versiona el prefijo de las claves.','The latest change versions the key prefix.'],['Redis no ha expulsado claves por falta de memoria.','There were no Redis memory evictions.']]
 },
 cpu:{
 role:['Rendimiento','Performance'],tools:['Kubernetes','Prometheus'],
 clue:['La cola de trabajo crece. El contenedor agota su cuota de CPU en el 41 % de los periodos.','The queue grows. The container exhausts its CPU quota in 41% of periods.'],
 cause:['El worker está limitado a 250 millicores a pesar de disponer de capacidad en el nodo.','The worker is capped at 250 millicores despite spare capacity on the node.'],
 fix:['Probar una cuota de 750 millicores con el mismo lote de trabajos.','Test a quota of 750 millicores against the same batch of jobs.'],
 result:['Los periodos con CPU limitada bajan del 41 % al 3 %. El lote tarda 29 s en lugar de 81 s.','Throttled periods drop from 41% to 3%. The batch takes 29 s instead of 81 s.'],
 checks:[['El tiempo de proceso se triplica con la misma entrada.','Processing time triples with identical input.'],['El código del worker no ha cambiado.','Worker code is unchanged.'],['El último manifiesto reduce el límite de CPU del contenedor.','The latest manifest lowers the CPU limit of the container.']]
 }
};
const roles=[
 [['Observabilidad','Observability'],['Prometheus','Grafana'],['Relaciona la latencia y los errores con la hora del despliegue.','Match latency and errors against the release time.']],
 [['Código','Code'],['GitHub'],['Compara la versión actual con la última versión estable.','Compare the current release with the last stable version.']],
 [['Infraestructura','Infrastructure'],['Kubernetes'],['Comprueba la salud de los pods, el uso de recursos y los reinicios.','Check pod health, resource usage and restarts.']]
];
let phase=0,running=false,elapsed=0,stamp=0;
const clock=[0,2.4,5.6,9.3,12.6,16];
const langOf=pair=>pair[Number(en)];
const simIndex=sections.length-1,registry=$('#registry');
const profileNames={sql:labs.sql.role,redis:labs.redis.role,cpu:labs.cpu.role,validation:['Validación','Validation']};
const serviceNames={sql:['Pedidos','Orders'],invoice:['Facturación','Billing'],redis:['Catálogo','Catalog'],cpu:['Worker','Worker']};
const storageKey='maicelium.simulator.hyphae.v1';
const saved=new Map();
let remembered=true;
try{
 const fromStorage=JSON.parse(localStorage.getItem(storageKey)||'{}');
 for(const key of Object.keys(profileNames)){
  const item=fromStorage?.[key];
  if(item && Number.isSafeInteger(item.runs) && item.runs>0 && Object.hasOwn(labs,item.origin))
   saved.set(key,{runs:item.runs,origin:item.origin});
 }
}catch{remembered=false}
function saveRegistry(){
 try{localStorage.setItem(storageKey,JSON.stringify(Object.fromEntries(saved)));remembered=true}
 catch{remembered=false}
}
function saveProfile(id,origin){
 const prior=saved.get(id);
 saved.set(id,{runs:(prior?.runs||0)+1,origin:prior?.origin||origin});
}
function capabilities(){return [scenario.value==='invoice'?'sql':scenario.value,'validation']}
let reused=capabilities().map(k=>saved.has(k)),recorded=false;
function newRun(){
 reused=capabilities().map(k=>saved.has(k));
 recorded=false;
}
function finishRun(){
 if(recorded)return;
 for(const id of capabilities())saveProfile(id,scenario.value);
 recorded=true;
 saveRegistry();
}
function openRegistry(){
 $('#closeRegistry').ariaLabel=tr('Cerrar','Close');
 $('#clearRegistry').hidden=!saved.size;
 $('#regMessage').textContent=!saved.size?
  tr('Completa una simulación para registrar las Hyphae. El Core podrá reactivarlas en otros casos.','Finish a simulation to register Hyphae. The Core can then reactivate them for other cases.'):
  remembered?tr('El Core puede reactivar estas Hyphae en otras incidencias. La demo recuerda el registro en este navegador.','The Core can reactivate these Hyphae for other incidents. This demo remembers the registry in this browser.'):
  tr('Las Hyphae estarán disponibles mientras mantengas abierta esta página.','These Hyphae remain available while this page is open.');
 $('#shelf').replaceChildren(...Array.from(saved,([id,info])=>{
  const li=document.createElement('li'),img=document.createElement('img'),desc=document.createElement('div'),title=document.createElement('strong'),meta=document.createElement('span');
  img.alt='';img.src='icons/orb2.webp';
  title.textContent=langOf(profileNames[id]);
  const count=info.runs===1?tr('1 uso','1 use'):info.runs+tr(' usos',' uses');
  meta.textContent=tr('Origen · ','Origin · ')+langOf(serviceNames[info.origin])+'  /  '+count;
  desc.append(title,meta);li.append(img,desc);return li;
 }));
 registry.showModal();
}
$('#openRegistry').onclick=openRegistry;
$('#closeRegistry').onclick=()=>registry.close();
registry.onclose=()=>{stamp=performance.now();schedule()};
$('#clearRegistry').onclick=()=>{
 saved.clear();saveRegistry();registry.close();newRun();jump(0,false);
};
let enteredStory=0,alreadyTried=false;
function fromStory(play){
 // Continue from the guided orders case without counting it again.
 alreadyTried=true;
 let changed=false;
 for(const id of ['sql','validation'])if(!saved.has(id)){saveProfile(id,'sql');changed=true}
 if(changed)saveRegistry();
 scenario.value='invoice';newRun();jump(play?1:0,play);
}
$('#tryAgain').onclick=()=>fromStory(true);
function statusFor(id){
 if(id<3)return tr('Hypha activa','Active Hypha');
 if(active===6)return tr('En reposo · Disponible para la red','Idle · Available to the network');
 if(active===7)return tr('Hypha reactivada · Origen en pedidos','Reactivated Hypha · From orders');
 if(active===simIndex){
  if(phase===5)return tr('En reposo · Disponible para la red','Idle · Available to the network');
  if(reused[id-3])return tr('Hypha reactivada','Reactivated Hypha');
 }
 return tr('Hypha emergente','Emergent Hypha');
}

function record(id,lab){
 if(id<3)return [...roles[id],lab.checks[id]];
 if(id===3)return [lab.role,lab.tools,['Cruza las señales del Substrate con su telemetría para aislar la causa.','Match Substrate signals against telemetry to isolate the cause.'],lab.cause];
 return [['Validación','Validation'],['Sandbox'],lab.fix,lab.result];
}
function inspect(id,lab){
 const [title,tools,goal,detail]=record(id,lab);
 inspector.style.setProperty('--a',id<3?'#8bcbff':'#ffbf6a');
 $('#job').textContent=langOf(title);$('#goal').textContent=langOf(goal);
 $('#finding').textContent=langOf(detail);
 $('#status').textContent=statusFor(id);
 $('#connectors').replaceChildren(...tools.map(s=>{
  const wrap=document.createElement('span'),img=document.createElement('img');
  img.alt='';img.src='icons/'+(s==='Redis'?'postgresql':s.toLowerCase())+'.svg';
  wrap.append(img,s);return wrap;
 }));
 $('.dismiss').ariaLabel=tr('Cerrar','Close');
 inspector.showModal();
}
$('.dismiss').onclick=()=>inspector.close();
inspector.onclick=ev=>{if(ev.target===inspector){const r=inspector.getBoundingClientRect();if(ev.clientX<r.left||ev.clientX>r.right||ev.clientY<r.top||ev.clientY>r.bottom)inspector.close()}};
inspector.onclose=()=>{stamp=performance.now();schedule()};
function pin(id,x,y,lab){
 const b=document.createElement('button'),name=document.createElement('span');
 name.textContent=langOf(record(id,lab)[0]);
 b.className='node';b.style.left=x+'%';b.style.top=y+'%';
 b.style.setProperty('--node',id<3?'#9bd8ff':'#ffcb7c');
 b.append(name);b.onclick=()=>inspect(id,lab);
 b.ariaLabel=tr('Inspeccionar ','Inspect ')+name.textContent;pins.append(b);
}
const matrix=[[32,28],[68,28],[50,70],[33,60],[67,60]];
const map=document.createElement('canvas');map.width=1080;map.height=810;map.style.cssText='position:absolute;width:100%;height:100%;inset:0;pointer-events:none;mix-blend-mode:screen';
const pen=map.getContext('2d');
const sprites=Array.from({length:5},(_,i)=>{
 const img=new Image(),tile=document.createElement('canvas');
 img.onload=()=>{
  tile.width=tile.height=360;
  const g=tile.getContext('2d');
  g.drawImage(img,0,0);
  const mask=g.createRadialGradient(180,180,0,180,180,180);
  mask.addColorStop(0,'#000');mask.addColorStop(.57,'#000');mask.addColorStop(.8,'#0009');mask.addColorStop(1,'#0000');
  g.globalCompositeOperation='destination-in';g.fillStyle=mask;g.fillRect(0,0,360,360);
  tile.ready=true;schedule();
 };
 img.src='icons/orb'+i+'.webp';return tile;
});
function showNodes(){
 pins.replaceChildren();
 if(active===2){pin(0,29.65,33.15,labs.sql);pin(1,50,75.65,labs.sql);pin(2,70.35,33.15,labs.sql)}
 if(active===4)pin(3,50,50,labs.sql);
 if(active===5){pin(3,34.4,42.3,labs.sql);pin(4,64.9,56.2,labs.sql)}
 if(active===6){pin(3,34.03,38.33,labs.sql);pin(4,65.97,38.33,labs.sql)}
 if(active===7){pin(3,31.18,51.48,labs.invoice);pin(4,68.82,51.48,labs.invoice)}
 if(active===simIndex){
  pins.append(map);
  if(phase===1||phase===2)for(let i=0;i<3;i++)pin(i,...matrix[i],labs[scenario.value]);
  if(phase>=3)pin(3,...matrix[3],labs[scenario.value]);
  if(phase>=4)pin(4,...matrix[4],labs[scenario.value]);
 }
}
function stages(){
 const l=labs[scenario.value],count=reused.filter(Boolean).length;
 const kind=i=>reused[i]?tr('Hypha reactivada · ','Reactivated Hypha · '):tr('Nueva Hypha · ','New Hypha · ');
 const outcome=count===2?tr('2 reutilizadas · 0 nuevas','2 reused · 0 new'):count===1?tr('1 reutilizada · 1 nueva','1 reused · 1 new'):tr('2 nuevas · Ambas disponibles','2 new · Both available');
 const idle=count===2?tr('El Core ya tiene las dos Hyphae para esta alerta. Simúlala para verlas volver.','The Core has both Hyphae for this alert. Run it to see them return.'):
 count===1?tr('Una de las dos Hyphae ya está disponible. La red creará la que falta.','One of the two Hyphae is available. The network will create the other.'):
 tr('Activa una alerta para descubrir qué especialistas necesita la red.','Trigger an alert to see which specialists the network needs.');
 return [
 [tr('Core en espera','Core standing by'),idle],
 [tr('Investigación en paralelo','Parallel investigation'),tr('Tres Hyphae revisan métricas, código e infraestructura. Selecciona un nodo para inspeccionarlo.','Three Hyphae check metrics, code and infrastructure. Select a node to inspect it.')],
 [tr('Substrate · Evidencias','Substrate · Evidence'),langOf(l.clue)],
 [kind(0)+langOf(l.role),langOf(l.cause)],
 [kind(1)+tr('Validación','Validation'),langOf(l.fix)],
 [outcome,langOf(l.result)]
 ];
}
function simulate(){
 const data=stages();
 $('#stage').textContent=data[phase][0];$('#event').textContent=data[phase][1];
 $('#total').textContent=saved.size;
 const nextCase=scenario.value==='sql'?'invoice':'sql';
 runBtn.textContent=running?tr('Pausar','Pause'):phase===0?tr('Simular incidencia','Run simulation'):phase===5?tr('Probar ','Try ')+langOf(serviceNames[nextCase]).toLocaleLowerCase():tr('Continuar','Resume');
 skipBtn.textContent=phase===5?tr('Repetir','Replay'):tr('Ver resultado','See result');
 $('#progress').replaceChildren(...data.map(([label],i)=>{
  const b=document.createElement('button');b.title=label;b.ariaLabel=label;
  if(i<=phase)b.className='done';if(i===phase)b.setAttribute('aria-current','step');
  b.onclick=()=>jump(i,false);return b;
 }));
}
function jump(i,auto){
 phase=i;elapsed=clock[i];running=auto&&phase<5;stamp=performance.now();
 if(i===5)finishRun();
 simulate();showNodes();schedule();
}
scenario.onchange=()=>{newRun();jump(0,false)};
runBtn.onclick=()=>{
 if(phase===5){scenario.value=scenario.value==='sql'?'invoice':'sql';newRun();jump(1,true)}
 else if(phase===0){newRun();jump(1,true)}
 else{running=!running;stamp=performance.now();simulate();schedule()}
};
skipBtn.onclick=()=>{if(phase===5){newRun();jump(1,true)}else jump(5,false)};
function renderSimulation(now){
 if(running&&!inspector.open&&!registry.open){
  elapsed+=Math.max(0,Math.min(110,now-stamp))*.001;
  if(elapsed>=clock[phase+1])jump(phase+1,true);
 }
 stamp=now;
 pen.clearRect(0,0,1080,810);pen.globalCompositeOperation='lighter';
 const t=reduce.matches?0:now/1000;
 const age=reduce.matches||!running?2:elapsed-clock[phase];
 const P=matrix.map(([x,y])=>[x*10.8,y*8.1]),core=[540,357],mem=[540,555];
 function orb(id,[x,y],size,grow=1){
  const pic=sprites[id],r=size*(1+.038*Math.cos(t*2+id))*cap(grow,0,1);
  if(pic.ready&&r>0){pen.save();pen.translate(x,y);pen.rotate(.16*t*(id%2?1:-1));pen.drawImage(pic,-r,-r,r*2,r*2);pen.restore()}
 }
 function edge(a,b,color,amount=1){
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y,D=Math.max(1,Math.hypot(dx,dy));
  const A=cap(amount,0,1);
  for(let j=0;j<12;j++){
   pen.beginPath();
   for(let i=0;i<=42*A;i++){
    const u=i/42,h=Math.sin(Math.PI*u)*(28*Math.sin(t*.86+u*5+j*.43)+j*2);
    pen.lineTo(x+dx*u-h*dy/D,y+dy*u+h*dx/D);
   }
   pen.strokeStyle=color;pen.globalAlpha=.23;pen.lineWidth=1.45;pen.stroke();
  }
  let u=(t*.53)%1;u=Math.min(u,A);
  pen.globalAlpha=.97;pen.fillStyle=color;pen.beginPath();pen.arc(x+dx*u,y+dy*u,5,0,Math.PI*2);pen.fill();
  pen.globalAlpha=1
 }
 function resting(i){
  const [x,y]=P[i];
  pen.save();pen.strokeStyle='#ffcb74';pen.lineWidth=1.6;
  for(let k=0;k<2;k++){
   pen.globalAlpha=.6-k*.28;pen.beginPath();
   pen.arc(x,y,70+11*k+Math.sin(t*1.6+i)*3,0,Math.PI*2);pen.stroke();
  }
  pen.globalAlpha=.74;orb(2,P[i],86);pen.restore();
 }
 if(phase===0||phase===5){
  const done=phase===5;
  for(let i=3;i<5;i++)if(done||reused[i-3]){
   edge(core,P[i],'#daa557');resting(i);
  }
  orb(0,core,done||reused.some(Boolean)?158:226);
  if(done){edge(core,mem,'#bea6ff');orb(3,mem,107)}
  return;
 }
 if(phase<=2){
  for(let i=0;i<3;i++){const u=phase===1?age*2.7-i*.47:1.9;edge(core,P[i],'#64a4ff',u);orb(1,P[i],131,u-.47)}
  if(phase===2){edge(P[0],P[2],'#bb74ff');edge(P[1],P[2],'#bb74ff');orb(3,core,135)}
 }else{
  edge(core,P[3],'#ffb554');edge(core,mem,'#af71fc');orb(3,mem,93);
  orb(2,P[3],158,phase===3?(reused[0] ? .55 : 0)+age*1.35:1);edge(mem,P[3],'#b791ff');
  if(phase===3&&reused[1])resting(4);
  if(phase===4){edge(P[3],P[4],'#ffc46c',age*2);orb(2,P[4],148,(reused[1] ? .55 : 0)+age*1.48);edge(P[4],core,'#5fffd5')}
 }
 orb(0,core,109);
}
$('.pool').replaceChildren(...Array.from({length:20},()=>document.createElement('i')));

lang.onclick=()=>{
 en=!en;document.documentElement.lang=en?'en':'es';lang.textContent=en?'ES':'EN';
 lang.ariaLabel=en?'Cambiar a español':'Switch to English';
 $('#close').ariaLabel=en?'Close':'Cerrar';$('#hamb').ariaLabel=en?'Menu':'Menú';
 $('.rail').ariaLabel=en?'Sections':'Secciones';
 document.title=en?'mAIcelium · Emergent Hyphae':'mAIcelium · Hyphae emergentes';
 $$('[data-en]').forEach(node=>{node.dataset.es??=node.textContent;node.textContent=en?node.dataset.en:node.dataset.es});
 labels();simulate();showNodes();
};
function toggleMenu(show){
 menu.classList.toggle('open',show);
 $('#hamb').setAttribute('aria-expanded',String(show));
}
$('#hamb').onclick=()=>toggleMenu(!menu.classList.contains('open'));
document.addEventListener('click',ev=>{
 if(!ev.target.closest('#hamb'))toggleMenu(false);
 const a=ev.target.closest('a[href^="#"]');
 if(!a||ev.metaKey||ev.ctrlKey||ev.shiftKey)return;
 ev.preventDefault();go(sections.indexOf($(a.hash)));
});
function go(index){
 const dest=sections[cap(index,0,simIndex)];
 if(!dest)return;
 history.replaceState(null,'','#'+dest.id);
 dest.scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
}
document.addEventListener('keydown',e=>{
 if(e.key==='Escape')toggleMenu(false);
 if(modal.open||registry.open||inspector.open||e.target.matches('input,video,select')||e.ctrlKey||e.altKey||e.metaKey)return;
 const keys={ArrowDown:active+1,ArrowUp:active-1,PageDown:active+1,PageUp:active-1,Home:0,End:simIndex};
 if(Object.hasOwn(keys,e.key)){e.preventDefault();go(keys[e.key])}
});
track.onplay=track.onpause=labels;
sound.onclick=()=>track.paused?track.play().catch(labels):track.pause();
let resume=false;
$('#play').onclick=()=>{
 resume=!track.paused;track.pause();modal.showModal();movie.play().catch(()=>{});
};
modal.onclose=()=>{movie.pause();if(resume)track.play().catch(labels)};
modal.onclick=e=>{if(e.target===modal)modal.close()};
$('#close').onclick=()=>modal.close();

// An independent frame for each viewpoint lets the reader stop or reverse at any time.
const scene=$('#scene'),ctx=scene.getContext('2d',{alpha:false});
const frameMap=new Map(),fetching=new Set(),LOOP=24;
let want=0,painted=-1,dirty=true;
const stills=[0,24,48,72,96,120,144,168];
function queue(){
 const n=Math.round(want);
 let q=[n,Math.round(n/24)*24];
 if(!reduce.matches){
  // Fetch nearby views first. Keep keyframes ready for keyboard and header navigation.
  for(let i=1;i<=13;i++)q.push(n+i,n-i);
  q.push(...stills);
 }
 for(const i of q){
  if(fetching.size>=5)return;
  if(i<0||i>168||frameMap.has(i)||fetching.has(i))continue;
  const pic=new Image();fetching.add(i);
  pic.decoding='async';
  pic.onload=()=>{
   frameMap.set(i,pic);fetching.delete(i);dirty=true;
   if(frameMap.size>40)for(const key of frameMap.keys()){
    if(!stills.includes(key)&&Math.abs(key-want)>16)frameMap.delete(key);
   }
   queue();schedule();
  };
  pic.onerror=()=>{fetching.delete(i);frameMap.set(i,null);queue()};
  pic.src='scenes/'+i+'.webp';
 }
}
function drawScene(){
 let left=Math.floor(want),right=left+1;
 let img=frameMap.get(left),next=frameMap.get(right);
 if(!img){
  let dist=Infinity;
  for(const [id,p] of frameMap){
   if(p&&Math.abs(want-id)<dist){img=p;dist=Math.abs(want-id)}
  }
  next=null;
 }
 if(img){
  ctx.drawImage(img,0,0,1440,1080);
  if(next&&want!==left){ctx.globalAlpha=want-left;ctx.drawImage(next,0,0,1440,1080);ctx.globalAlpha=1}
  painted=want;dirty=false;
 }
}
const air=$('#dust'),brush=air.getContext('2d');
let w=0,h=0,viewH=0,driftX=0,driftY=0,mx=0,my=0,renderID=0,oldTime=-100,raw=0;
const spores=Array.from({length:224},()=>[Math.random(),Math.random(),Math.random(),Math.random()]);
function sparkle(t){
 brush.clearRect(0,0,w,h);
 brush.globalCompositeOperation='lighter';
 for(const [x,y,z,a] of spores){
  const px=(x*w+Math.sin(t*.21+y*25)*23+driftX*z*1.6+w)%w,py=((y+2-t*(.001+.009*z)-position*.094*z)%1+1)%1*h;
  const size=.47+z*z*1.56;
  brush.globalAlpha=(.2+.65*a)*(.58+.42*Math.cos(t*1.5+x*64))*(px<w*.46?.4:1);
  brush.fillStyle=a<.19?'#8ebeff':'#57ffde';
  brush.beginPath();brush.arc(px,py,size,0,Math.PI*2);brush.fill();
  if(z>.77){brush.globalAlpha*=.09;brush.beginPath();brush.arc(px,py,4*size,0,Math.PI*2);brush.fill()}
 }
 brush.globalAlpha=1;
}
function update(){
 const idx=cap(Math.round(position),0,simIndex);
 if(idx!==active){
  if(idx===7)enteredStory=performance.now();
  if(idx===simIndex){
   stamp=performance.now();
   if(active===7&&!alreadyTried&&phase===0&&stamp-enteredStory>1200)fromStory(false);
   alreadyTried=true;
  }
  active=idx;
  sections.forEach((s,i)=>{s.inert=i!==idx;rail[i].toggleAttribute('aria-current',i===idx);if(i===idx)rail[i].setAttribute('aria-current','step')});
  menuLinks.forEach((a,j)=>{if(j===(idx===0?0:idx===simIndex?2:1))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current')});
  labels();showNodes();
 }
 words.forEach((el,i)=>{
  const d=i-position;
  el.style.setProperty('--vis',reduce.matches?+(i===idx):cap((.50-Math.abs(d))/.20,0,1));
  el.style.setProperty('--shift',(reduce.matches?0:d*Math.min(h*.26,218))+'px');
 });
 const pos=reduce.matches?idx:position;
 want=Math.min(7,pos)*LOOP;
 $('#pins').style.opacity=cap((.46-Math.abs(position-idx))/.23,0,1);
 $('#pins').style.visibility=Math.abs(position-idx)>.42?'hidden':'visible';
 scene.style.opacity=1-.92*cap((pos-7.02)/.77,0,1);
 queue();
}
function schedule(){if(!renderID)renderID=requestAnimationFrame(loop)}
function loop(now){
 renderID=0;
 if(document.hidden||modal.open)return;
 const elapsed=Math.min(60,now-oldTime);
 if(reduce.matches||elapsed>15){
  oldTime=now;
  let before=position;
  position+= (raw-position)*(reduce.matches?1:1-Math.exp(-elapsed/72));
  if(Math.abs(raw-position)<.001)position=raw;
  if(position!==before||step===0){update();step++}
  if(dirty||painted!==want)drawScene();
  if(active===simIndex)renderSimulation(now);
  if(!reduce.matches){
   driftX+=(mx-driftX)*.065;driftY+=(my-driftY)*.065;
   scene.style.transform='translate3d('+driftX.toFixed(2)+'px,'+(driftY+Math.sin(now*.001)*3).toFixed(2)+'px,0)';
   sparkle(now*.001);
  }else{brush.clearRect(0,0,w,h);scene.style.transform=''}
 }
 if(!reduce.matches||running)schedule();
}
function onScroll(){raw=cap(scrollY/viewH,0,simIndex);schedule()}
function size(){
 w=innerWidth;h=innerHeight;const dpr=Math.min(devicePixelRatio,1.5);
 air.width=w*dpr;air.height=h*dpr;brush.scale(dpr,dpr);
 document.documentElement.style.setProperty('--screen',h+'px');viewH=sections[0].offsetHeight;
 onScroll();step=0;
}
addEventListener('pointermove',ev=>{if(ev.pointerType==='mouse'){mx=(ev.clientX/w-.5)*16;my=(ev.clientY/h-.5)*12}});
addEventListener('resize',size);addEventListener('scroll',onScroll,{passive:true});
document.addEventListener('visibilitychange',schedule);modal.addEventListener('close',schedule);
reduce.onchange=()=>{step=0;schedule()};
size();position=raw;update();simulate();document.body.classList.add('ready');schedule();
// Settle on a readable chapter after a slow wheel or trackpad gesture.
let idle,held=false;
function settle(){
 clearTimeout(idle);
 idle=setTimeout(()=>{
  if(!held&&!registry.open&&!inspector.open&&!modal.open&&Math.abs(raw-Math.round(raw))>.025)
   sections[Math.round(raw)].scrollIntoView({behavior:reduce.matches?'instant':'smooth'});
 },330);
}
addEventListener('pointerdown',()=>{held=true});
addEventListener('pointerup',()=>{held=false;settle()});
addEventListener('pointercancel',()=>{held=false;settle()});
addEventListener('scroll',settle,{passive:true});

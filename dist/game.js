const canvas=document.getElementById('game'),ctx=canvas.getContext('2d',{alpha:false});
let W=0,H=0,dpr=1;
const world={w:1800,h:1200};
const saveKey='circo-digital-save-v1';
const defaultSave={name:'Alex',appearance:'#71d9e6',personality:'Curioso',quest:0,memories:['Cheguei ao Circo Digital'],relationships:{Caine:1,Pomni:2,Ragatha:1,Jax:0,Gangle:2,Kinger:1},npcState:{Pomni:'Passeando',Ragatha:'Organizando',Jax:'Procurando travessuras',Gangle:'Desenhando',Kinger:'Observando'},lastWorld:'Praça Central'};
let save=load();
const player={x:900,y:720,r:18,dir:0,vx:0,vy:0,step:0};
const camera={x:0,y:0};
const keys={};
let joystick={active:false,x:0,y:0};
let nearby=null,dialogueOpen=false,soundOn=true,tab='status',lastTime=0;

const npcDefs=[
 {name:'Caine',role:'ANFITRIÃO',x:900,y:460,color:'#ee5d83',accent:'#fff2a8',shape:'ring',line:'Bem-vindo de volta! O circo ficou bastante... vivo enquanto você estava fora.'},
 {name:'Pomni',role:'EXPRESSIVA',x:1180,y:640,color:'#8b3e45',accent:'#d9dcda',shape:'jester',line:'Eu estava tentando descobrir para onde aquele corredor vai. De novo.'},
 {name:'Ragatha',role:'CUIDADOSA',x:610,y:610,color:'#496d51',accent:'#dc92a0',shape:'doll',line:'Você parece cansado. Quer dar uma volta pela praça comigo?'},
 {name:'Jax',role:'IRREVERENTE',x:720,y:920,color:'#8e638a',accent:'#d8b07a',shape:'rabbit',line:'Nada aqui é tão sério quanto Caine gostaria que fosse.'},
 {name:'Gangle',role:'ARTISTA',x:1270,y:890,color:'#8aa1ca',accent:'#ef657a',shape:'ribbon',line:'Eu fiz um desenho das coisas que aconteceram hoje... veja só como mudou.'},
 {name:'Kinger',role:'ASTUTO',x:390,y:820,color:'#4a3d63',accent:'#9bd09e',shape:'king',line:'À noite, as peças do mundo conversam. Não conte isso ao Caine.'}
];
let npcs=npcDefs.map(n=>({...n,tx:n.x,ty:n.y,wait:Math.random()*120,phase:Math.random()*6.28}));

function load(){try{return {...defaultSave,...JSON.parse(localStorage.getItem(saveKey)||'{}'),relationships:{...defaultSave.relationships,...JSON.parse(localStorage.getItem(saveKey)||'{}').relationships},npcState:{...defaultSave.npcState,...JSON.parse(localStorage.getItem(saveKey)||'{}').npcState}}}catch(e){return JSON.parse(JSON.stringify(defaultSave))}}
function persist(){localStorage.setItem(saveKey,JSON.stringify(save));}

function resize(){dpr=Math.min(window.devicePixelRatio||1,2);W=innerWidth;H=innerHeight;canvas.width=W*dpr;canvas.height=H*dpr;canvas.style.width=W+'px';canvas.style.height=H+'px';ctx.setTransform(dpr,0,0,dpr,0,0)}
addEventListener('resize',resize);resize();

function sx(x){return x-camera.x} function sy(y){return y-camera.y}

function roundRect(x,y,w,h,r,fill,stroke){ctx.beginPath();ctx.roundRect(x,y,w,h,r);if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=3;ctx.stroke()}}

function drawWorld(){
 ctx.fillStyle='#74c3cb';ctx.fillRect(0,0,W,H);
 ctx.save();ctx.translate(-camera.x,-camera.y);
 ctx.fillStyle='#64aeb2';ctx.fillRect(0,0,world.w,world.h);
 // soft grass/ground
 ctx.fillStyle='#9bd79c';ctx.beginPath();ctx.ellipse(900,650,690,480,0,0,Math.PI*2);ctx.fill();
 ctx.fillStyle='#c8df9a';ctx.beginPath();ctx.ellipse(900,650,560,350,0,0,Math.PI*2);ctx.fill();
 // paths
 ctx.strokeStyle='#f2dda3';ctx.lineCap='round';ctx.lineWidth=130;ctx.beginPath();ctx.moveTo(900,650);ctx.lineTo(900,1100);ctx.moveTo(900,650);ctx.lineTo(300,650);ctx.moveTo(900,650);ctx.lineTo(1550,650);ctx.moveTo(900,650);ctx.lineTo(900,170);ctx.stroke();
 ctx.strokeStyle='rgba(255,255,255,.22)';ctx.lineWidth=18;ctx.beginPath();ctx.arc(900,650,260,0,Math.PI*2);ctx.stroke();
 // central fountain
 ctx.fillStyle='#5fbfc7';ctx.beginPath();ctx.arc(900,650,62,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#e9f4ca';ctx.lineWidth=12;ctx.stroke();ctx.fillStyle='#e5ca71';ctx.beginPath();ctx.arc(900,650,24,0,Math.PI*2);ctx.fill();
 // tents and structures
 drawTent(120,200,230,180,'#ec7e9a','#fff2ba'); drawTent(1430,170,260,200,'#6654a3','#ffd568');
 drawBuilding(1450,1000,260,150,'AUDITÓRIO','#8f70b4'); drawBuilding(150,980,250,155,'CASAS','#62aaa2');
 // props
 for(let i=0;i<18;i++){let x=(i*137+75)%1780,y=(i*263+130)%1160;if(Math.hypot(x-900,y-650)<230||x>1500&&y>940||x<320&&y>930)continue;drawFlower(x,y,i)}
 for(let i=0;i<12;i++){let x=70+(i%6)*330,y=110+Math.floor(i/6)*930;drawLamp(x,y)}
 // NPCs
 npcs.forEach(n=>drawNPC(n));
 // player
 drawPlayer();
 ctx.restore();
}
function drawTent(x,y,w,h,c1,c2){ctx.fillStyle=c1;ctx.beginPath();ctx.moveTo(x,y+h);ctx.lineTo(x+w/2,y);ctx.lineTo(x+w,y+h);ctx.closePath();ctx.fill();ctx.fillStyle=c2;ctx.beginPath();ctx.moveTo(x+w/2,y);ctx.lineTo(x+w*.72,y+h);ctx.lineTo(x+w*.28,y+h);ctx.closePath();ctx.fill();ctx.fillStyle='#4d3f7d';ctx.fillRect(x+w/2-18,y+h*.62,36,h*.38)}
function drawBuilding(x,y,w,h,label,c){ctx.fillStyle=c;roundRect(x,y,w,h,18,c,'#fff1bb');ctx.fillStyle='#fff7dc';ctx.font='900 16px Trebuchet MS';ctx.textAlign='center';ctx.fillText(label,x+w/2,y+h*.58);ctx.fillStyle='#4b4576';ctx.fillRect(x+w/2-25,y+h*.68,50,h*.32)}
function drawLamp(x,y){ctx.fillStyle='#5c4b72';ctx.fillRect(x-4,y-38,8,38);ctx.fillStyle='#ffd66b';ctx.beginPath();ctx.arc(x,y-43,13,0,Math.PI*2);ctx.fill();ctx.strokeStyle='#fff0a1';ctx.lineWidth=3;ctx.stroke()}
function drawFlower(x,y,i){ctx.fillStyle=i%2?'#ffd66b':'#ef83a2';for(let k=0;k<5;k++){let a=k*1.256;ctx.beginPath();ctx.arc(x+Math.cos(a)*6,y+Math.sin(a)*6,5,0,Math.PI*2);ctx.fill()}ctx.fillStyle='#4c9b65';ctx.fillRect(x-2,y+3,4,12)}
function drawNPC(n){let bob=Math.sin(performance.now()/300+n.phase)*2;ctx.save();ctx.translate(n.x,n.y+bob);ctx.fillStyle='rgba(53,55,91,.18)';ctx.beginPath();ctx.ellipse(0,22,19,7,0,0,Math.PI*2);ctx.fill();ctx.translate(0,-10);ctx.fillStyle=n.color;ctx.beginPath();ctx.arc(0,-5,18,0,Math.PI*2);ctx.fill();ctx.fillStyle=n.accent;ctx.fillRect(-13,10,26,24);ctx.fillStyle=n.accent;ctx.beginPath();ctx.arc(0,-19,12,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2f2a45';ctx.beginPath();ctx.arc(-5,-21,2,0,Math.PI*2);ctx.arc(5,-21,2,0,Math.PI*2);ctx.fill();ctx.restore();roundName(n.name,n.x,n.y-52)}
function drawPlayer(){ctx.save();ctx.translate(player.x,player.y+Math.sin(player.step)*2);ctx.fillStyle='rgba(53,55,91,.18)';ctx.beginPath();ctx.ellipse(0,22,20,7,0,0,Math.PI*2);ctx.fill();ctx.fillStyle=save.appearance;ctx.beginPath();ctx.arc(0,-7,19,0,Math.PI*2);ctx.fill();ctx.fillStyle='#2f2a45';ctx.beginPath();ctx.arc(-6,-10,2,0,Math.PI*2);ctx.arc(6,-10,2,0,Math.PI*2);ctx.fill();ctx.fillStyle='#fff3d1';ctx.beginPath();ctx.moveTo(-12,-23);ctx.quadraticCurveTo(0,-38,12,-23);ctx.quadraticCurveTo(0,-27,-12,-23);ctx.fill();ctx.restore();roundName(save.name,player.x,player.y-58)}
function roundName(name,x,y){ctx.save();ctx.font='900 11px Trebuchet MS';ctx.textAlign='center';let tw=ctx.measureText(name).width+14;roundRect(x-tw/2,y-9,tw,20,10,'rgba(255,248,220,.92)',null);ctx.fillStyle='#51447a';ctx.fillText(name,x,y+5);ctx.restore()}

function update(dt){
 let dx=0,dy=0;if(keys.ArrowLeft||keys.KeyA)dx-=1;if(keys.ArrowRight||keys.D)dx+=1;if(keys.ArrowUp||keys.W)dy-=1;if(keys.ArrowDown||keys.S)dy+=1;if(joystick.active){dx+=joystick.x;dy+=joystick.y}
 let len=Math.hypot(dx,dy);if(len>1){dx/=len;dy/=len} 
 player.x=Math.max(35,Math.min(world.w-35,player.x+dx*210*dt));player.y=Math.max(35,Math.min(world.h-35,player.y+dy*210*dt));if(Math.abs(dx)+Math.abs(dy)>0){player.step+=dt*10}
 // autonomous light movement
 npcs.forEach(n=>{n.wait-=dt;if(n.wait<=0){let a=Math.random()*Math.PI*2,r=40+Math.random()*110;n.tx=Math.max(250,Math.min(1550,n.x+Math.cos(a)*r));n.ty=Math.max(180,Math.min(1050,n.y+Math.sin(a)*r));n.wait=4+Math.random()*7}let vx=n.tx-n.x,vy=n.ty-n.y,l=Math.hypot(vx,vy);if(l>3){n.x+=vx/l*18*dt;n.y+=vy/l*18*dt}});
 camera.x=Math.max(0,Math.min(world.w-W,player.x-W/2));camera.y=Math.max(0,Math.min(world.h-H,player.y-H/2));
 nearby=null;let best=48;npcs.forEach(n=>{let d=Math.hypot(n.x-player.x,n.y-player.y);if(d<best){best=d;nearby=n}});
 let prompt=document.getElementById('interactPrompt');if(nearby&&!dialogueOpen){prompt.classList.add('show');document.getElementById('promptText').textContent='Falar com '+nearby.name}else prompt.classList.remove('show');
}

function loop(t){let dt=Math.min(.033,(t-lastTime)/1000||0);lastTime=t;update(dt);drawWorld();requestAnimationFrame(loop)}requestAnimationFrame(loop);

addEventListener('keydown',e=>{keys[e.code]=true;if(e.code==='KeyE'||e.code==='Enter')interact();if(e.code==='Escape')closeDialogue()});addEventListener('keyup',e=>keys[e.code]=false);

const joystickEl=document.getElementById('joystick'),stick=document.getElementById('stick');
function joy(e){let r=joystickEl.getBoundingRect?joystickEl.getBoundingRect():joystickEl.getBoundingClientRect();let p=e.touches?e.touches[0]:e;let cx=r.left+r.width/2,cy=r.top+r.height/2;let x=p.clientX-cx,y=p.clientY-cy,l=Math.hypot(x,y),m=r.width*.32;if(l>m){x=x/l*m;y=y/l*m}stick.style.transform=`translate(${x}px,${y}px)`;joystick.x=x/m;joystick.y=y/m}
joystickEl.addEventListener('pointerdown',e=>{joystick.active=true;joystickEl.setPointerCapture(e.pointerId);joy(e)});joystickEl.addEventListener('pointermove',e=>{if(joystick.active)joy(e)});joystickEl.addEventListener('pointerup',()=>{joystick.active=false;stick.style.transform='translate(0,0)';joystick.x=joystick.y=0});
document.getElementById('interactBtn').addEventListener('pointerdown',e=>{e.preventDefault();interact()});

function interact(){if(dialogueOpen)return;if(!nearby){toast('Ninguém por perto.');return}openDialogue(nearby)}
function openDialogue(n){dialogueOpen=true;document.getElementById('dialogue').classList.remove('hidden');document.getElementById('speakerName').textContent=n.name;document.getElementById('speakerRole').textContent=n.role;document.getElementById('dialogueText').textContent=n.line;let p=document.getElementById('portrait');p.style.background=n.color;p.style.backgroundImage=`linear-gradient(135deg,${n.accent} 0 28%,${n.color} 29%)`;let choices=document.getElementById('choices');choices.innerHTML='';[
 {text:'Perguntar sobre o dia',action:'Perguntei como '+n.name+' passou o dia.',accent:true},
 {text:'Convidar para o próximo plano',action:n.name+' gostou da ideia e marcou o encontro.'},
 {text:'Só dizendo oi',action:'Troquei um gesto amigável com '+n.name+'.'}
].forEach(c=>{let b=document.createElement('button');b.className='choice '+(c.accent?'accent':'');b.textContent=c.text;b.onclick=()=>respond(n,c);choices.appendChild(b)})}
function respond(n,c){save.relationships[n.name]=Math.min(5,(save.relationships[n.name]||0)+1);save.memories.unshift(c.action);save.memories=save.memories.slice(0,8);save.npcState[n.name]=c.text.includes('dia')?'Contando novidades':c.text.includes('Convidar')?'Planejando algo':'De bom humor';persist();document.getElementById('dialogueText').textContent=c.text.includes('Convidar')?'Combinado! Eu te aviso se o plano mudar.':c.text.includes('dia')?'Hoje foi estranho, mas interessante. Tenho um bom pressentimento sobre o que vem agora.':'Oi! Fico feliz que você passou por aqui.';document.getElementById('choices').innerHTML='<button class="choice accent" id="leaveBtn">Continuar</button>';document.getElementById('leaveBtn').onclick=closeDialogue;if(n.name==='Caine'&&save.quest<1){save.quest=1;save.memories.unshift('Caine falou sobre uma nova aventura');persist();updateQuest();toast('Nova aventura disponível')}}
function closeDialogue(){dialogueOpen=false;document.getElementById('dialogue').classList.add('hidden')}
document.getElementById('closeDialogue').onclick=closeDialogue;

function toast(t){let el=document.getElementById('toast');el.textContent=t;el.classList.add('show');clearTimeout(el._timer);el._timer=setTimeout(()=>el.classList.remove('show'),1800)}

const menu=document.getElementById('sideMenu');document.getElementById('menuBtn').onclick=()=>{menu.classList.remove('hidden');renderMenu()};document.getElementById('closeMenu').onclick=()=>menu.classList.add('hidden');
document.querySelectorAll('.menu-tabs button').forEach(b=>b.onclick=()=>{document.querySelectorAll('.menu-tabs button').forEach(x=>x.classList.remove('active'));b.classList.add('active');tab=b.dataset.tab;renderMenu()});
function renderMenu(){document.getElementById('playerName').textContent=save.name;let el=document.getElementById('menuContent');if(tab==='status'){el.innerHTML=`<div class="stat-row"><div class="stat-icon">✦</div><div><b>Personalidade</b><span>${save.personality}</span></div></div><div class="stat-row"><div class="stat-icon">⌂</div><div><b>Quarto</b><span>Quarto das estrelas · em reforma</span></div></div><div class="stat-row"><div class="stat-icon">◎</div><div><b>Local atual</b><span>${save.lastWorld}</span></div></div><div class="stat-row"><div class="stat-icon">💾</div><div><b>Progresso salvo</b><span>Automático neste dispositivo</span></div></div>`}else if(tab==='memories'){el.innerHTML=save.memories.map(m=>`<div class="memory-card"><b>Memória recente</b><p>${m}</p></div>`).join('')}else{el.innerHTML=npcs.map(n=>`<div class="person-card"><div class="person-face" style="background:${n.color}"></div><div><b>${n.name}</b><br><span style="font-size:10px;color:#777083">Vínculo ${save.relationships[n.name]||0}/5 · ${save.npcState[n.name]||'Passeando'}</span></div></div>`).join('')}}

document.querySelectorAll('.menu-tabs button')[0].click();
function updateQuest(){let q=[['Uma luz no auditório','Procure Caine e descubra o que ele preparou.'],['Uma tarde inesperada','Converse com os moradores e encontre quem está livre.'],['O circo desperta','Escolha um plano e ajude a cidade a ganhar vida.']][save.quest]||['O circo continua','Explore a praça e descubra novas histórias.'];document.getElementById('questTitle').textContent=q[0];document.getElementById('questText').textContent=q[1];document.getElementById('questCount').textContent=(save.quest+1)+'/3'}updateQuest();
let saveTimer=setInterval(()=>{save.lastWorld='Praça Central';persist()},5000);

document.getElementById('soundBtn').onclick=()=>{soundOn=!soundOn;document.getElementById('soundBtn').textContent=soundOn?'🔊':'🔇';toast(soundOn?'Som ativado':'Som desativado')};

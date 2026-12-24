import { pc } from './engine.js?v=20261224c';
import { BOT_COUNT,MAPS,ROUND_SECONDS } from './game/config.js?v=20261224c';
import { World } from './game/world.js?v=20261224c';
import { ActorFactory,updateActorMotion } from './game/actors.js?v=20261224c';
import { Combat } from './game/combat.js?v=20261224c';
import { DisasterSystem } from './game/disasters.js?v=20261224c';
const $=id=>document.getElementById(id),canvas=$('application-canvas');
const ui={loading:$('loading-screen'),loadingStatus:$('loading-status'),menu:$('main-menu'),hud:$('hud'),result:$('result-screen'),play:$('play-button'),again:$('again-button'),menuBtn:$('menu-button'),how:$('how-button'),howPanel:$('how-panel'),mapSelect:$('map-select'),round:$('round-number'),disaster:$('disaster-name'),hint:$('disaster-hint'),timer:$('round-timer'),health:$('health-value'),healthFill:$('health-fill'),healthState:$('health-state'),weapon:$('weapon-name'),ammo:$('weapon-ammo'),mcUsername:$('mc-username'),alive:$('alive-count'),toast:$('toast'),feed:$('kill-feed'),vignette:$('damage-vignette'),center:$('center-message'),crosshair:$('crosshair')};
let app,world,factory,player,bots=[],actors=[],combat,disasters,camera,round=0,roundClock=ROUND_SECONDS,kills=0,toolIndex=0,toolCharges=[1,1,1,1,1],bananaTraps=[],gameMode='menu',toastClock=0,elapsed=0,mouseLocked=false,lookYaw=0,lookPitch=.2,shotCooldown=0,mouseToolConsumed=false,jumpRequested=false,keys=new Set(),lastTime=0,touchMove={x:0,z:0},touchLook=null;
const mobile=matchMedia('(pointer:coarse)').matches;
function setLoading(text){ui.loadingStatus.textContent=text;}
function notify(message,duration=2.2){ui.toast.textContent=message;ui.toast.classList.add('show');toastClock=duration;}
function feed(message){const n=document.createElement('div');n.textContent=message;ui.feed.prepend(n);while(ui.feed.children.length>4)ui.feed.lastChild.remove();setTimeout(()=>n.remove(),5000);}
function showCenter(title,sub=''){ui.center.innerHTML=title+(sub?'<small>'+sub+'</small>':'');ui.center.classList.remove('hidden');setTimeout(()=>ui.center.classList.add('hidden'),2600);}
function initEngine(){setLoading('Loading PlayCanvas engine…');app=new pc.Application(canvas,{graphicsDeviceOptions:{antialias:true,alpha:false,powerPreference:'high-performance'},mouse:new pc.Mouse(canvas),keyboard:new pc.Keyboard(window)});app.setCanvasFillMode(pc.FILLMODE_FILL_WINDOW);app.setCanvasResolution(pc.RESOLUTION_AUTO);app.scene.gammaCorrection=pc.GAMMA_SRGB;app.scene.toneMapping=pc.TONEMAP_ACES;app.scene.exposure=1.12;app.scene.ambientLight=new pc.Color(.42,.47,.55);
 const light=new pc.Entity('Sunlight');light.addComponent('light',{type:'directional',color:new pc.Color(1,.91,.78),intensity:1.45,castShadows:true,shadowResolution:1024,normalOffsetBias:.04});light.setEulerAngles(48,32,0);app.root.addChild(light);
 camera=new pc.Entity('Third person camera');camera.addComponent('camera',{clearColor:new pc.Color(.31,.48,.62),fov:66,nearClip:.1,farClip:260});app.root.addChild(camera);
 world=new World(app);factory=new ActorFactory(app,world);combat=new Combat(app,world,[],(source,target)=>onElimination(source,target));disasters=new DisasterSystem(app,world,[],(s,a,d)=>combat.damage(s,a,d),(d,p)=>onDisaster(d,p));
 app.on('update',dt=>update(dt));app.start();setLoading('Renderer online · building arena…');world.build(ui.mapSelect?.value||'tropical');createActors();positionCamera(0);ui.loading.classList.add('hidden');ui.menu.classList.remove('hidden');}
function createActors(){for(const a of [...actors])a.root.destroy();bots=[];actors=[];player=factory.create('YOU',true);player.x=0;player.z=4;player.root.setPosition(0,0,4);actors.push(player);for(let i=0;i<BOT_COUNT;i++){const b=factory.create('Rival '+String(i+1).padStart(2,'0'),false,i);const a=i/ BOT_COUNT*Math.PI*2;b.x=Math.cos(a)*rnd(40,47);b.z=Math.sin(a)*rnd(40,47);if(world.isBlocked(b.x,b.z,.8,0)){b.x=Math.cos(a)*49;b.z=Math.sin(a)*49;}b.root.setPosition(b.x,0,b.z);b.yaw=a+Math.PI;bots.push(b);actors.push(b);}combat.actors=actors;disasters.actors=actors;}
const rnd=(a,b)=>a+Math.random()*(b-a);
function positionCamera(dt){
 if(!player)return;
 const distance=7.2,cp=Math.cos(lookPitch),sp=Math.sin(lookPitch);
 const target=new pc.Vec3(player.x,player.y+1.38,player.z);
 const desired=new pc.Vec3(player.x-Math.sin(lookYaw)*cp*distance,target.y+2.15+sp*distance,player.z-Math.cos(lookYaw)*cp*distance);
 const hit=world.rayBlockDistance(target.x,target.y,target.z,desired.x,desired.y,desired.z);
 let pos=desired;
 if(Number.isFinite(hit)){
  const length=desired.clone().sub(target).length();
  const allowed=Math.max(1.15,Math.min(length,hit-.38));
  const t=allowed/(length||1);pos=new pc.Vec3(target.x+(desired.x-target.x)*t,target.y+(desired.y-target.y)*t,target.z+(desired.z-target.z)*t);
 }
 camera.setPosition(pos);camera.lookAt(target);
}
function startRound(){round++;roundClock=ROUND_SECONDS;elapsed=0;kills=0;lookYaw=0;lookPitch=.2;jumpRequested=false;mouseToolConsumed=false;keys.clear();gameMode='playing';const map=MAPS.find(m=>m.id===ui.mapSelect?.value)||MAPS[Math.floor(Math.random()*MAPS.length)];world.build(map.id);createActors();player.x=0;player.z=0;player.hp=100;player.alive=true;player.root.enabled=true;player.root.setPosition(0,0,0);for(const b of bots){b.hp=100;b.alive=true;b.root.enabled=true;}disasters.clear();disasters.phase='calm';disasters.clock=7;disasters.current=null;ui.menu.classList.add('hidden');ui.result.classList.add('hidden');ui.hud.classList.remove('hidden');ui.round.textContent=String(round).padStart(2,'0');ui.feed.innerHTML='';combat.clear();resetTools();ui.weapon.textContent=['BAT','BOMB','FREEZE','MAGNET','BANANA'][toolIndex];ui.ammo.textContent='1 USE LEFT · SLOT '+(toolIndex+1);ui.alive.textContent='12';showCenter(map.name.toUpperCase(),'11 RIVALS · ONE SURVIVOR');notify('Find cover. The first event is approaching.');canvas.requestPointerLock?.();positionCamera(0);}
function endRound(){if(gameMode!=='playing')return;gameMode='result';document.exitPointerLock?.();ui.hud.classList.add('hidden');ui.result.classList.remove('hidden');const alive=actors.filter(a=>a.alive).length;const won=player.alive; $('result-title').textContent=won?'YOU SURVIVED':'ELIMINATED';$('result-copy').textContent=won?(alive===1?'You outlasted every rival. The arena is yours.':'You survived the full disaster cycle.'):'The arena claimed another contestant. Re-enter when ready.';$('result-kills').textContent=String(player.kills);$('result-time').textContent=formatTime(elapsed);$('result-place').textContent=player.alive?'SURVIVED':(12-alive+1)+' / 12';}
function onElimination(source,target){feed((source===player?'YOU':source?.name||'THE DISASTER')+' eliminated '+target.name);if(source===player)kills++;const alive=actors.filter(a=>a.alive).length;ui.alive.textContent=String(alive);if(target===player){ui.vignette.style.opacity='.9';setTimeout(()=>ui.vignette.style.opacity='0',260);showCenter('ELIMINATED','You placed '+(12-alive+1)+' / 12');endRound();return;}if(alive<=1)endRound();}
function onDisaster(d,phase){if(!d){ui.disaster.textContent='CALM BEFORE THE STORM';ui.hint.textContent='Use the quiet to reposition.';return;}ui.disaster.textContent=(d.icon+'  '+d.name);ui.hint.textContent=phase==='warning'?'WARNING · '+d.hint:d.hint;if(phase==='warning')showCenter('WARNING',d.name);else showCenter(d.name,'SURVIVE THE EVENT');}
function formatTime(s){const n=Math.max(0,Math.floor(s));return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');}
function useTool(){
 if(gameMode!=='playing'||!player?.alive)return;
 if(toolCharges[toolIndex]<=0){notify('This tool has already been used this round.');return;}
 toolCharges[toolIndex]=0;ui.ammo.textContent='0 USES LEFT · SLOT '+(toolIndex+1);
 const f=camera.forward,px=player.x,pz=player.z,targets=bots.filter(b=>b.alive);
 const nearby=targets.filter(b=>Math.hypot(b.x-px,b.z-pz)<(toolIndex===3?22:5.5));
 if(toolIndex===0){
  for(const b of nearby){const dx=b.x-px,dz=b.z-pz,d=Math.max(.5,Math.hypot(dx,dz));b.vx=dx/d*19;b.vz=dz/d*19;b.vy=8;}
  notify(nearby.length?'BAT! '+nearby.length+' rival(s) knocked back.':'The bat swung through empty air.');
 }else if(toolIndex===1){
  combat.throwItem(player,'bomb',f.x*14,f.y*14+7,f.z*14);notify('Bomb thrown. Move away from the blast.');
 }else if(toolIndex===2){
  combat.throwItem(player,'freeze',f.x*22,f.y*22+2,f.z*22);notify('Freeze orb thrown.');
 }else if(toolIndex===3){
  for(const b of nearby){const dx=px-b.x,dz=pz-b.z,d=Math.max(.5,Math.hypot(dx,dz));b.vx=dx/d*15;b.vz=dz/d*15;b.vy=5;}
  notify(nearby.length?'MAGNET! Pulled '+nearby.length+' rival(s).':'Magnet pulse released.');
 }else{
  const x=px+f.x*3,z=pz+f.z*3;
  const peel=new pc.Entity('Banana peel trap');peel.addComponent('render',{type:'torus',material:factory.material(0xf5d742)});peel.setPosition(x,.16,z);peel.setLocalScale(.42,.12,.42);world.root.addChild(peel);
  bananaTraps.push({entity:peel,x,z,life:24});notify('Banana peel placed. Watch your step.');
 }
}
function chooseTool(i){
 toolIndex=Math.max(0,Math.min(4,i));ui.weapon.textContent=['BAT','BOMB','FREEZE','MAGNET','BANANA'][toolIndex];
 ui.ammo.textContent=(toolCharges[toolIndex]?'1':'0')+' USES LEFT · SLOT '+(toolIndex+1);
 document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('selected',Number(b.dataset.tool)===toolIndex));
}
function updateTraps(dt){
 for(let i=bananaTraps.length-1;i>=0;i--){const t=bananaTraps[i];t.life-=dt;
  for(const a of actors){if(!a.alive||a===player)continue;if(Math.hypot(a.x-t.x,a.z-t.z)<1.05){a.vx*=.18;a.vz*=.18;a.freezeTime=Math.max(a.freezeTime||0,.9);}}
  if(t.life<=0){t.entity.destroy();bananaTraps.splice(i,1);}
 }
}
function updateBots(dt){
 // Survival AI: bots seek shelter and react to the active environmental event.
 // They do not hunt, aim at, or shoot other contestants.
 for(const b of bots){
  if(!b.alive)continue;
  b.freezeTime=Math.max(0,(b.freezeTime||0)-dt);if(b.freezeTime>0){b.vx=0;b.vz=0;continue;}b.think-=dt;
  if(b.think<=0||!b.target){
   b.think=rnd(1.35,2.1);b.route=null;b.routeIndex=0;
   const shelter=world.shelterFor(b.x,b.z);
   const event=disasters.current?.id;
   let tx=shelter[0]+rnd(-2.2,2.2),tz=shelter[2]+rnd(-2.2,2.2);
   // During calm periods, spread out and explore instead of clustering.
   if(disasters.phase==='calm'&&Math.random()<.32){
    tx=rnd(-39,39);tz=rnd(-39,39);
   }
   // Flood, tsunami and lava: prefer the nearest known elevated platform.
   if(['tsunami','flashflood','lava','avalanche'].includes(event)&&b.y>3.9){tx=b.x;tz=b.z;}
   else if(['tsunami','flashflood','lava','avalanche'].includes(event)&&world.stairways?.length){
    let best=null,score=-Infinity;
    for(const route of world.stairways){const last=route[route.length-1];let index=route.findIndex(p=>p.y>=b.y-.12);if(index<0)index=route.length-1;const first=route[index];const d=Math.hypot(first.x-b.x,first.z-b.z);const s=last.y*2.2-d;if(s>score){score=s;best={route,index};}}
    if(best){b.route=best.route;b.routeIndex=best.index;tx=best.route[best.index].x;tz=best.route[best.index].z;}
   }
   b.target={x:tx,z:tz};
   b.path=[];b.pathIndex=0;
  }
  let tx=b.target.x,tz=b.target.z;
  if(b.route?.length){while(b.routeIndex<b.route.length&&Math.hypot(b.route[b.routeIndex].x-b.x,b.route[b.routeIndex].z-b.z)<.72)b.routeIndex++;if(b.routeIndex<b.route.length){tx=b.route[b.routeIndex].x;tz=b.route[b.routeIndex].z;}else{b.route=null;b.target=null;b.think=rnd(1.2,2.0);continue;}}
  const dx=tx-b.x,dz=tz-b.z,d=Math.hypot(dx,dz);
  if(d<(b.route?.length ? .72 : 2.5)){b.target=null;b.think=rnd(1.2,2.0);b.vx*=.5;b.vz*=.5;continue;}
  const speed=disasters.phase==='warning'?6.6:5.2;
  b.yaw=Math.atan2(dx,dz);
  b.vx+=dx/(d||1)*speed*dt*5;
  b.vz+=dz/(d||1)*speed*dt*5;
  const velocity=Math.hypot(b.vx,b.vz);if(velocity>speed){b.vx=b.vx/velocity*speed;b.vz=b.vz/velocity*speed;}
 }
}
const clampActorSpeed=(v,max)=>Math.max(-max,Math.min(max,v));
function updatePlayer(dt){if(!player.alive)return;const forward=new pc.Vec3(Math.sin(lookYaw),0,Math.cos(lookYaw)),right=new pc.Vec3(forward.z,0,-forward.x);let x=touchMove.x*right.x+touchMove.z*forward.x,z=touchMove.x*right.z+touchMove.z*forward.z;if(keys.has('KeyW')){x+=forward.x;z+=forward.z;}if(keys.has('KeyS')){x-=forward.x;z-=forward.z;}if(keys.has('KeyD')){x+=right.x;z+=right.z;}if(keys.has('KeyA')){x-=right.x;z-=right.z;}const len=Math.hypot(x,z);if(len>0){x/=Math.max(1,len);z/=Math.max(1,len);const speed=(keys.has('ShiftLeft')||keys.has('ShiftRight'))?11:7.2;player.vx+=x*speed*dt*8;player.vz+=z*speed*dt*8;}if(jumpRequested&&(player.grounded||player.y<=.04)){player.vy=8.2;player.grounded=false;}jumpRequested=false;player.yaw=lookYaw;if(keys.has('Mouse0')&&!mouseToolConsumed){mouseToolConsumed=true;useTool();}player.fireCooldown=Math.max(0,player.fireCooldown-dt);}
function update(dt){if(!world)return;dt=Math.min(dt,.033);if(toastClock>0){toastClock-=dt;if(toastClock<=0)ui.toast.classList.remove('show');}if(gameMode!=='playing'){if(gameMode==='menu'){camera.setPosition(0,13,37);camera.lookAt(0,2,0);}return;}elapsed+=dt;roundClock-=dt;updatePlayer(dt);updateBots(dt);for(const a of actors){updateActorMotion(a,dt,world);if(a.alive&&a.y<-8)combat.damage(null,a,1000);}combat.update(dt);updateTraps(dt);disasters.update(dt);positionCamera(dt);ui.timer.textContent=formatTime(roundClock);ui.health.textContent=String(Math.max(0,Math.ceil(player.hp)));ui.healthFill.style.width=Math.max(0,player.hp)+'%';ui.healthState.textContent=player.hp>65?'STABLE':player.hp>30?'WOUNDED':'CRITICAL';ui.healthFill.style.background=player.hp>65?'#65d6b1':player.hp>30?'#f2c36d':'#f06b68';if(roundClock<=0)endRound();}
function resetTools(){toolCharges=[1,1,1,1,1];bananaTraps.forEach(t=>t.entity.destroy());bananaTraps=[];chooseTool(0);}
ui.mapSelect?.addEventListener('change',()=>{if(gameMode==='menu'&&world)world.build(ui.mapSelect.value);});
ui.play.addEventListener('click',startRound);ui.again.addEventListener('click',startRound);ui.menuBtn.addEventListener('click',()=>{ui.result.classList.add('hidden');ui.menu.classList.remove('hidden');gameMode='menu';});ui.how.addEventListener('click',()=>ui.howPanel.classList.toggle('hidden'));
document.querySelectorAll('[data-tool]').forEach(b=>b.addEventListener('click',()=>chooseTool(Number(b.dataset.tool))));
window.addEventListener('keydown',e=>{if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.code))e.preventDefault();if(e.code==='Space'&&!e.repeat)jumpRequested=true;keys.add(e.code);if(e.code.startsWith('Digit'))chooseTool(Number(e.code.slice(5))-1);if(e.code==='Escape')document.exitPointerLock?.();});window.addEventListener('keyup',e=>keys.delete(e.code));window.addEventListener('blur',()=>{keys.clear();touchMove={x:0,z:0};touchLook=null;jumpRequested=false;});
canvas.addEventListener('click',()=>{if(gameMode==='playing'&&!mobile)canvas.requestPointerLock?.();});document.addEventListener('pointerlockchange',()=>{mouseLocked=document.pointerLockElement===canvas;});
document.addEventListener('mousemove',e=>{if(mouseLocked&&gameMode==='playing'){lookYaw+=e.movementX*.0022;lookPitch=Math.max(-.32,Math.min(.78,lookPitch+e.movementY*.0018));}});
canvas.addEventListener('touchstart',e=>{if(gameMode==='playing'&&e.touches.length===1){const t=e.touches[0];touchLook={x:t.clientX,y:t.clientY};}},{passive:true});
canvas.addEventListener('touchmove',e=>{if(gameMode==='playing'&&touchLook&&e.touches.length===1){const t=e.touches[0];lookYaw+=(t.clientX-touchLook.x)*.006;lookPitch=Math.max(-.32,Math.min(.78,lookPitch+(t.clientY-touchLook.y)*.004));touchLook={x:t.clientX,y:t.clientY};}},{passive:true});
canvas.addEventListener('touchend',()=>{touchLook=null;},{passive:true});
const stick=$('mobile-stick');let stickPointer=null;stick?.addEventListener('pointerdown',e=>{stickPointer=e.pointerId;stick.setPointerCapture(e.pointerId);moveStick(e);});stick?.addEventListener('pointermove',e=>{if(e.pointerId===stickPointer)moveStick(e);});const resetStick=()=>{stickPointer=null;touchMove={x:0,z:0};stick?.querySelector('i')?.style.removeProperty('transform');};stick?.addEventListener('pointerup',resetStick);stick?.addEventListener('pointercancel',resetStick);
function moveStick(e){const r=stick.getBoundingClientRect(),dx=e.clientX-(r.left+r.width/2),dy=e.clientY-(r.top+r.height/2),len=Math.hypot(dx,dy),scale=Math.min(1,38/(len||1));touchMove={x:dx*scale/38,z:-dy*scale/38};const knob=stick.querySelector('i');if(knob)knob.style.transform='translate('+dx*scale+'px,'+dy*scale+'px)';}
canvas.addEventListener('mousedown',e=>{if(e.button===0&&gameMode==='playing'&&mouseLocked)keys.add('Mouse0');});window.addEventListener('mouseup',()=>{keys.delete('Mouse0');mouseToolConsumed=false;});
$('mobile-fire').addEventListener('touchstart',e=>{e.preventDefault();useTool();},{passive:false});$('mobile-jump').addEventListener('touchstart',e=>{e.preventDefault();if(player&&(player.grounded||player.y<=.04)){player.vy=8.2;player.grounded=false;}},{passive:false});
if(ui.mcUsername){ui.mcUsername.value=localStorage.getItem('nds_mc_username')||'';ui.mcUsername.addEventListener('change',()=>{const n=ui.mcUsername.value.trim().replace(/[^A-Za-z0-9_]/g,'').slice(0,16);ui.mcUsername.value=n;localStorage.setItem('nds_mc_username',n||'Notch');notify('Minecraft skin will load next round.');});}if(mobile)$('mobile-controls').classList.remove('hidden');
try{initEngine();}catch(error){console.error(error);setLoading('Engine startup failed: '+error.message);ui.loadingStatus.style.color='#ff8d8d';}

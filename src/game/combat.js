import { pc } from '../engine.js?v=20261224d';

// Original-style survival items and environmental damage; no firearms or hitscan.
export class Combat{
 constructor(app,world,actors,onElimination){
  this.app=app;this.world=world;this.actors=actors;this.onElimination=onElimination;
  this.effects=[];this.projectiles=[];this.fxRoot=new pc.Entity('Survival effects');app.root.addChild(this.fxRoot);this.materials=new Map();
 }
 material(hex,glow=0){
  const key=hex+':'+glow;if(this.materials.has(key))return this.materials.get(key);
  const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);
  if(glow)m.emissive=new pc.Color(((hex>>16)&255)/255*glow,((hex>>8)&255)/255*glow,(hex&255)/255*glow);
  m.metalness=0;m.gloss=.25;m.update();this.materials.set(key,m);return m;
 }
 orb(name,pos,radius,color,glow=0){
  const e=new pc.Entity(name);e.addComponent('render',{type:'sphere',material:this.material(color,glow)});
  e.setPosition(pos.x,pos.y,pos.z);e.setLocalScale(radius,radius,radius);this.fxRoot.addChild(e);return e;
 }
 throwItem(owner,kind,vx,vy,vz){
  const isFreeze=kind==='freeze',color=isFreeze?0x75d9ff:0x29374b;
  const entity=this.orb(isFreeze?'Freeze orb':'Thrown bomb',{x:owner.x,y:owner.y+1.55,z:owner.z},isFreeze?.24:.36,color,isFreeze?1.4:.6);
  this.projectiles.push({owner,kind,entity,x:owner.x,y:owner.y+1.55,z:owner.z,vx,vy,vz,life:isFreeze?1.8:2.4});
 }
 impact(p){
  if(p.kind==='freeze'){
   let hit=false;for(const a of this.actors){if(!a.alive||a===p.owner)continue;if(Math.hypot(a.x-p.x,a.z-p.z)<2.1&&Math.abs(a.y+1-p.y)<2.8){a.freezeTime=3.5;a.vx=0;a.vz=0;a.vy=0;hit=true;}}
   const fx=this.orb('Freeze burst',{x:p.x,y:p.y,z:p.z},.65,0x83e5ff,1.8);this.effects.push({entity:fx,life:.24,max:.24,expand:2});
   return;
  }
  const fx=this.orb('Bomb explosion',{x:p.x,y:p.y,z:p.z},.75,0xff8a45,1.8);this.effects.push({entity:fx,life:.3,max:.3,expand:8});
  for(const a of this.actors){if(!a.alive||a===p.owner)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<6&&Math.abs(a.y+1-p.y)<4){const power=1-d/6;this.damage(p.owner,a,42*power);a.vx+=(a.x-p.x)/(d||1)*10*power;a.vz+=(a.z-p.z)/(d||1)*10*power;a.vy+=4*power;}}
  this.world.damageStructure(p.x,p.z,80);
 }
 damage(source,target,amount){
  if(!target?.alive)return;target.hp-=amount;target.hitFlash=.12;
  if(target.hp<=0){target.hp=0;target.alive=false;target.root.enabled=false;
   if(source&&source!==target){source.kills=(source.kills||0)+1;this.onElimination(source,target);}
  }
 }
 update(dt){
  for(let i=this.projectiles.length-1;i>=0;i--){
   const p=this.projectiles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=18*dt;p.entity.setPosition(p.x,p.y,p.z);
   let hit=this.world.isBlocked(p.x,p.z,.18,p.y)||p.y<=.2||p.life<=0;
   if(!hit){for(const a of this.actors){if(!a.alive||a===p.owner)continue;if(Math.hypot(a.x-p.x,a.z-p.z)<.9&&Math.abs(a.y+1-p.y)<1.8){hit=true;break;}}}
   if(hit){this.impact(p);p.entity.destroy();this.projectiles.splice(i,1);}
  }
  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.life-=dt;
   if(e.expand){const s=1+(1-e.life/e.max)*e.expand;e.entity.setLocalScale(s,s,s);}
   if(e.life<=0){e.entity.destroy();this.effects.splice(i,1);}
  }
 }
 clear(){for(const p of this.projectiles)p.entity.destroy();this.projectiles.length=0;for(const e of this.effects)e.entity.destroy();this.effects.length=0;}
}

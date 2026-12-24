import { pc } from '../engine.js?v=20261224d';

// Survival interactions only: environmental damage, temporary visual effects and item impacts.
// There is intentionally no firearm, hitscan, ammunition or weapon-selection system.
export class Combat{
 constructor(app,world,actors,onElimination){
  this.app=app;this.world=world;this.actors=actors;this.onElimination=onElimination;
  this.effects=[];this.fxRoot=new pc.Entity('Survival effects');app.root.addChild(this.fxRoot);this.materials=new Map();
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
 damage(source,target,amount){
  if(!target?.alive)return;target.hp-=amount;target.hitFlash=.12;
  if(target.hp<=0){target.hp=0;target.alive=false;target.root.enabled=false;
   if(source&&source!==target){source.kills=(source.kills||0)+1;this.onElimination(source,target);}
  }
 }
 update(dt){
  for(let i=this.effects.length-1;i>=0;i--){
   const e=this.effects[i];e.life-=dt;
   if(e.expand){const s=1+(1-e.life/e.max)*e.expand;e.entity.setLocalScale(s,s,s);}
   if(e.life<=0){e.entity.destroy();this.effects.splice(i,1);}
  }
 }
 clear(){
  for(const e of this.effects)e.entity.destroy();this.effects.length=0;
 }
}

import * as pc from 'https://cdn.jsdelivr.net/npm/playcanvas@2.10.3/build/playcanvas.mjs';
import { WEAPONS } from './config.js';
export class Combat{
 constructor(app,world,actors,onElimination){this.app=app;this.world=world;this.actors=actors;this.onElimination=onElimination;this.projectiles=[];this.tracers=[];}
 fire(shooter,targetX,targetY,targetZ,weaponIndex=0){const w=WEAPONS[weaponIndex]||WEAPONS[0];if(shooter.fireCooldown>0||!shooter.alive)return false;shooter.fireCooldown=w.cooldown;
 const sx=shooter.x,sy=shooter.y+1.45,sz=shooter.z;let dx=targetX-sx,dy=targetY-sy,dz=targetZ-sz;const len=Math.hypot(dx,dy,dz)||1;dx/=len;dy/=len;dz/=len;
 if(w.melee){for(const a of this.actors){if(a===shooter||!a.alive)continue;const d=Math.hypot(a.x-sx,a.z-sz);if(d<w.range){this.damage(shooter,a,w.damage);}}return true;}
 if(w.projectile){this.projectiles.push({owner:shooter,x:sx,y:sy,z:sz,vx:dx*34,vy:dy*34,vz:dz*34,life:2.5,damage:w.damage});return true;}
 const pellets=w.pellets||1;for(let i=0;i<pellets;i++){let ax=dx+(Math.random()-.5)*w.spread,ay=dy+(Math.random()-.5)*w.spread,az=dz+(Math.random()-.5)*w.spread;const al=Math.hypot(ax,ay,az);ax/=al;ay/=al;az/=al;let hit=null,hitT=w.range;
 for(const a of this.actors){if(a===shooter||!a.alive)continue;const rx=a.x-sx,ry=a.y+1.1-sy,rz=a.z-sz,t=rx*ax+ry*ay+rz*az;if(t<0||t>hitT)continue;const px=rx-ax*t,py=ry-ay*t,pz=rz-az*t;if(px*px+py*py+pz*pz<1.15){hit=a;hitT=t;}}
 if(hit)this.damage(shooter,hit,w.damage);this.tracers.push({x:sx,y:sy,z:sz,tx:sx+ax*hitT,ty:sy+ay*hitT,tz:sz+az*hitT,life:.07});}
 return true;}
 damage(source,target,amount){if(!target.alive)return;target.hp-=amount;target.hitFlash=.12;if(target.hp<=0){target.hp=0;target.alive=false;target.root.enabled=false;if(source&&source!==target){source.kills++;this.onElimination(source,target);}}}
 update(dt){for(let i=this.projectiles.length-1;i>=0;i--){const p=this.projectiles[i];p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=7*dt;let hit=null;for(const a of this.actors){if(a===p.owner||!a.alive)continue;if(Math.hypot(a.x-p.x,a.z-p.z)<1.5&&Math.abs(a.y+1-p.y)<2){hit=a;break;}}if(hit||p.life<=0||p.y<0){for(const a of this.actors){if(!a.alive||a===p.owner)continue;const d=Math.hypot(a.x-p.x,a.z-p.z);if(d<7)this.damage(p.owner,a,p.damage*(1-d/9));}this.world.damageStructure(p.x,p.z,90);this.projectiles.splice(i,1);}}
 for(let i=this.tracers.length-1;i>=0;i--){this.tracers[i].life-=dt;if(this.tracers[i].life<=0)this.tracers.splice(i,1);}}
}

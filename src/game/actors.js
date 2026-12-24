import * as pc from 'https://cdn.jsdelivr.net/npm/playcanvas@2.10.3/build/playcanvas.mjs';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export class ActorFactory{
 constructor(app,world){this.app=app;this.world=world;this.matCache=new Map();}
 material(hex){if(this.matCache.has(hex))return this.matCache.get(hex);const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);m.metalness=.05;m.gloss=.4;m.update();this.matCache.set(hex,m);return m;}
 part(parent,name,type,pos,scale,color){const e=new pc.Entity(name);e.addComponent('render',{type,material:this.material(color),castShadows:true});e.setLocalPosition(...pos);e.setLocalScale(...scale);parent.addChild(e);return e;}
 create(name,isPlayer=false,index=0){const root=new pc.Entity(name);this.app.root.addChild(root);const palette=[0x55c6d5,0xe6a35c,0x9e8be8,0x7fc58d,0xe47778,0x82a9db,0xd2c16d,0x69b8a7,0xc38eae,0x9aa8b7,0xe28b59];const color=isPlayer?0x65d8e5:palette[index%palette.length];
 this.part(root,'Torso','capsule',[0,1.35,0],[.72,1.05,.48],color);this.part(root,'Head','sphere',[0,2.18,0],[.55,.55,.55],0xe5c4a6);this.part(root,'Left arm','capsule',[-.52,1.38,0],[.24,.85,.24],color);this.part(root,'Right arm','capsule',[.52,1.38,0],[.24,.85,.24],color);this.part(root,'Left leg','capsule',[-.22,.48,0],[.28,.85,.28],0x26394c);this.part(root,'Right leg','capsule',[.22,.48,0],[.28,.85,.28],0x26394c);
 return {name,root,isPlayer,x:0,y:0,z:0,vx:0,vy:0,vz:0,yaw:0,hp:100,alive:true,kills:0,fireCooldown:0,think:Math.random(),target:null,strafe:Math.random()<.5?-1:1,weapon:0,hitFlash:0,respawn:0,walk:0};}
}
export function updateActorMotion(actor,dt,world){if(!actor.alive)return;const speed=Math.hypot(actor.vx,actor.vz);actor.x+=actor.vx*dt;actor.z+=actor.vz*dt;actor.y+=actor.vy*dt;actor.vy-=24*dt;if(actor.y<0){actor.y=0;actor.vy=0;}actor.vx*=Math.pow(.001,dt);actor.vz*=Math.pow(.001,dt);if(world.isBlocked(actor.x,actor.z,.55)){actor.x-=actor.vx*dt*1.3;actor.z-=actor.vz*dt*1.3;actor.vx*=-.2;actor.vz*=-.2;}actor.root.setPosition(actor.x,actor.y,actor.z);actor.root.setEulerAngles(0,actor.yaw*180/Math.PI,0);actor.walk+=speed*dt*5;}

import * as pc from 'https://cdn.jsdelivr.net/npm/playcanvas@2.10.3/build/playcanvas.mjs';
import { DISASTERS } from './config.js';
export class DisasterSystem{
 constructor(app,world,actors,damage,announce){this.app=app;this.world=world;this.actors=actors;this.damage=damage;this.announce=announce;this.current=null;this.phase='calm';this.clock=12;this.elapsed=0;this.hazards=[];this.effects=[];this.eventRoot=new pc.Entity('Disaster effects');app.root.addChild(this.eventRoot);}
 start(){this.clear();this.current=DISASTERS[Math.floor(Math.random()*DISASTERS.length)];this.phase='warning';this.clock=7;this.elapsed=0;this.announce(this.current,'warning');}
 clear(){for(const e of [...this.eventRoot.children])e.destroy();this.hazards=[];this.effects=[];}
 marker(x,z,color=0xff553f){const e=new pc.Entity('Impact warning');e.addComponent('render',{type:'cylinder',material:this.material(color)});e.setPosition(x,.08,z);e.setLocalScale(3,.08,3);this.eventRoot.addChild(e);return e;}
 material(hex){const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);m.emissive=new pc.Color(((hex>>16)&255)/510,((hex>>8)&255)/510,(hex&255)/510);m.update();return m;}
 update(dt){this.clock-=dt;if(this.phase==='calm'&&this.clock<=0)this.start();if(this.phase==='warning'&&this.clock<=0){this.phase='active';this.clock=38;this.announce(this.current,'active');this.spawn();}if(this.phase==='active'){this.elapsed+=dt;this.clock-=dt;this.tick(dt);if(this.clock<=0){this.phase='calm';this.clock=8;this.current=null;this.clear();this.announce(null,'calm');}}}
 spawn(){const id=this.current.id;const count=['meteor','bombrain','hail','volcano','laser','superstorm'].includes(id)?9:1;for(let i=0;i<count;i++){const x=(Math.random()-.5)*88,z=(Math.random()-.5)*88;const marker=this.marker(x,z,id==='lava'||id==='volcano'?0xff4b22:0xffb34b);this.hazards.push({x,z,marker,delay:Math.random()*5,done:false,kind:id});}
 if(['tsunami','flashflood','lava','tornado','blackhole','avalanche','superstorm'].includes(id)){const e=new pc.Entity('Moving disaster front');e.addComponent('render',{type:'cylinder',material:this.material(id==='lava'||id==='volcano'?0xff5527:0x3ca7d2)});e.setPosition(-54,2,0);e.setLocalScale(5,2,54);this.eventRoot.addChild(e);this.effects.push({entity:e,kind:id});}}
 tick(dt){const id=this.current?.id;if(!id)return;
 for(const h of this.hazards){if(h.done)continue;h.delay-=dt;if(h.delay<=0){h.done=true;h.marker.destroy();const r=['meteor','bombrain','hail','volcano','laser','superstorm'].includes(id)?8:5;for(const a of this.actors){if(!a.alive)continue;const d=Math.hypot(a.x-h.x,a.z-h.z);if(d<r)this.damage(null,a,Math.max(4,36*(1-d/r)));}this.world.damageStructure(h.x,h.z,120);}}
 for(const e of this.effects){const p=e.entity.getPosition();if(e.kind==='tornado'||e.kind==='blackhole'){for(const a of this.actors){if(!a.alive)continue;const dx=p.x-a.x,dz=p.z-a.z,d=Math.hypot(dx,dz);if(d<22){a.vx+=dx/(d+1)*dt*12;a.vz+=dz/(d+1)*dt*12;if(d<3)this.damage(null,a,dt*18);}}p.x+=Math.sin(this.elapsed*1.3)*dt*7;p.z+=Math.cos(this.elapsed)*dt*5;}
 else {p.x+=dt*8;if(p.x>58)p.x=-58;for(const a of this.actors){if(!a.alive)continue;if(Math.abs(a.x-p.x)<4&&Math.abs(a.z)<25)this.damage(null,a,dt*(e.kind==='lava'?25:11));}}e.entity.setPosition(p);}
 if(id==='acid'||id==='blizzard'||id==='sandstorm'||id==='deadlyvirus'){for(const a of this.actors){if(!a.alive)continue;const shelter=this.world.shelterFor(a.x,a.z);const safe=Math.hypot(shelter[0]-a.x,shelter[2]-a.z)<8;if(!safe)this.damage(null,a,dt*(id==='deadlyvirus'?9:5));}}
 if(id==='thunder'){if(Math.random()<dt*.7){const a=this.actors.filter(x=>x.alive)[Math.floor(Math.random()*Math.max(1,this.actors.filter(x=>x.alive).length))];if(a)this.damage(null,a,18);}}
 }
}

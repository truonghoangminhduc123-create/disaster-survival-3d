import { pc } from '../engine.js';
import { MAPS } from './config.js';
const rnd=(a,b)=>a+Math.random()*(b-a);
export class World {
 constructor(app){this.app=app;this.root=new pc.Entity('World');app.root.addChild(this.root);this.colliders=[];this.destructibles=[];this.shelters=[];this.platforms=[];this.map=null;this.materials={};}
 mat(hex,metalness=0,roughness=.82){const key=hex+':'+metalness;if(this.materials[key])return this.materials[key];const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);m.metalness=metalness;m.gloss=1-roughness;m.useMetalness=true;m.update();this.materials[key]=m;return m;}
 box(name,pos,scale,color,opts={}){const e=new pc.Entity(name);e.addComponent('render',{type:'box',material:this.mat(color,opts.metalness||0,opts.roughness||.82),castShadows:opts.shadow!==false,receiveShadows:true});e.setPosition(...pos);e.setLocalScale(...scale);this.root.addChild(e);if(opts.solid!==false)this.colliders.push({x:pos[0],y:pos[1],z:pos[2],hx:scale[0]/2,hz:scale[2]/2,hy:scale[1]/2,entity:e});if(opts.breakable)this.destructibles.push({entity:e,hp:opts.hp||100,maxHp:opts.hp||100});if(opts.platform)this.platforms.push({x:pos[0],z:pos[2],hx:scale[0]/2,hz:scale[2]/2,height:pos[1]+scale[1]/2});return e;}
 sphere(name,pos,scale,color){const e=new pc.Entity(name);e.addComponent('render',{type:'sphere',material:this.mat(color,.08,.4)});e.setPosition(...pos);e.setLocalScale(...scale);this.root.addChild(e);return e;}
 build(key){this.clear();this.map=MAPS.find(m=>m.id===key)||MAPS[0];const m=this.map;const ground=m.ground,accent=m.accent;
 this.box('Island foundation',[0,-1.2,0],[118,2,118],ground,{solid:false});this.platforms=[{x:0,z:0,hx:58,hz:58,height:0}];
 this.box('Central plaza',[0,.03,0],[32,.12,32],accent,{solid:false});
 // Roads and walkways
 for(let i=-1;i<=1;i++){this.box('Road X',[0,.04,i*25],[108,.08,7],0x333d49,{solid:false});this.box('Road Z',[i*25,.045,0],[7,.08,108],0x333d49,{solid:false});}
 // Perimeter cliffs / water edge
 const water=this.box('Ocean',[0,-2.4,0],[260,.2,260],m.sky,{solid:false});water.render.material=this.mat(m.sky,0,.2);
 // Distinctive skyline and natural props
 for(let i=0;i<34;i++){const a=rnd(0,Math.PI*2),r=rnd(48,58),x=Math.cos(a)*r,z=Math.sin(a)*r,h=rnd(5,18);this.box('Rock / skyline',[x,h/2-1,z],[rnd(3,8),h,rnd(3,8)],m.theme==='volcanic'?0x51403a:accent,{solid:false});}
 // Main landmarks: 3 multi-level structures with open entrances and interior floors
 const styles=['tower','warehouse','resort'];
 this.building(-23,0,-18,styles[0],accent,ground);
 this.building(24,0,-19,styles[1],accent,ground);
 this.building(-2,0,25,styles[2],accent,ground);
 // Smaller cover, ramps, containers and watch platforms
 for(let i=0;i<22;i++){const x=rnd(-48,48),z=rnd(-48,48);if(Math.abs(x)<15&&Math.abs(z)<15)continue;const w=rnd(2.5,6),h=rnd(1.5,5);this.box('Cover / supply structure',[x,h/2,z],[w,h,rnd(2.5,6)],i%3===0?accent:0x586675,{breakable:true,hp:85});}
 for(let i=0;i<10;i++){const x=rnd(-45,45),z=rnd(-45,45);if(Math.abs(x)<16&&Math.abs(z)<16)continue;this.box('Palm / tree trunk',[x,2.1,z],[.65,4.2,.65],0x62452e,{solid:false});const crown=this.sphere('Tree canopy',[x,4.8,z],[3.4,3.1,3.4],m.theme==='snow'?0xd8edf5:0x2c8053);}
 this.shelters=[[-23,2,-18],[24,2,-19],[-2,2,25],[0,1,0]];
 }
 building(x,y,z,type,accent,base){const width=type==='tower'?15:type==='warehouse'?19:18,depth=type==='tower'?15:type==='warehouse'?15:17,height=type==='tower'?14:type==='warehouse'?8:10;const wall=base===0xc4d7e4?0xddebf1:0x7a8994;
 // Four walls with a front doorway; interior floor and roof; stair-like ledges on tower.
 this.box(type+' interior floor',[x,.08,z],[width,.16,depth],0x5a6872,{solid:false,platform:true,breakable:true,hp:250});
 // Walkable mezzanine platforms and visible support beams.
 if(type!=='warehouse'){const level=type==='tower'?4.2:3.4;this.box(type+' upper interior floor',[x,level,z],[width-2,.22,depth-2],0x687984,{solid:false,platform:true,breakable:true,hp:180});for(const sx of [-1,1])for(const sz of [-1,1])this.box(type+' support column',[x+sx*(width/2-1.2),level/2,z+sz*(depth/2-1.2)],[.65,level,.65],accent,{solid:true,breakable:true,hp:150});}
 // Exterior stair run: low steps are walkable surfaces, not invisible collision walls.
 const stairCount=type==='tower'?9:7,stairRise=type==='tower'?.46:.42,stairDepth=1.25;for(let step=0;step<stairCount;step++){const top=(step+1)*stairRise;this.box(type+' access stair '+step,[x+width/2+1.8,top-.12,z+depth/2+1.2+step*stairDepth],[3,.24,stairDepth],accent,{solid:false,platform:true,breakable:true,hp:95});}
 this.box(type+' rear wall',[x,height/2,z-depth/2],[width,height,1],wall,{breakable:true,hp:180});
 this.box(type+' left wall',[x-width/2,height/2,z],[1,height,depth],wall,{breakable:true,hp:180});
 this.box(type+' right wall',[x+width/2,height/2,z],[1,height,depth],wall,{breakable:true,hp:180});
 this.box(type+' front left',[x-width*.31,height/2,z+depth/2],[width*.38,height,1],wall,{breakable:true,hp:160});
 this.box(type+' front right',[x+width*.31,height/2,z+depth/2],[width*.38,height,1],wall,{breakable:true,hp:160});
 this.box(type+' roof',[x,height+.2,z],[width+1,.6,depth+1],accent,{solid:false,platform:true,breakable:true,hp:220});
 // Framed windows, lintels and corner braces make each landmark readable at a distance.
 for(const side of [-1,1]){this.box(type+' front window '+side,[x+side*width*.22,2.4,z+depth/2+.53],[width*.2,1.2,.12],0x68c6d6,{solid:false,roughness:.22});this.box(type+' window header '+side,[x+side*width*.22,3.05,z+depth/2+.55],[width*.23,.12,.18],accent,{solid:false});}
 for(const side of [-1,1])this.box(type+' facade trim '+side,[x+side*(width/2-.35),height/2,z+depth/2+.58],[.18,height,.18],accent,{solid:false});
 if(type==='tower'){for(let f=1;f<4;f++)this.box('Tower balcony',[x,height*f/4,z],[width+3,.45,depth+3],accent,{solid:false,breakable:true,hp:130});}
 if(type==='warehouse'){for(let k=-1;k<=1;k++)this.box('Warehouse beam',[x+k*5,height-1,z],[.5,1,depth-1],accent,{solid:false});}
 this.shelters.push([x,1,z]);
 }
 clear(){for(const c of [...this.root.children])c.destroy();this.colliders=[];this.destructibles=[];this.shelters=[];this.platforms=[];}
 floorHeightAt(x,z,oldY,nextY){let floor=0;for(const p of this.platforms){if(Math.abs(x-p.x)<=p.hx-.25&&Math.abs(z-p.z)<=p.hz-.25&&oldY>=p.height-.08&&nextY<=p.height+.03&&p.height>=floor)floor=p.height;}return floor;}
 rayBlockDistance(sx,sy,sz,tx,ty,tz){const dx=tx-sx,dy=ty-sy,dz=tz-sz,len=Math.hypot(dx,dy,dz),steps=Math.max(1,Math.ceil(len/.45));for(let i=1;i<=steps;i++){const t=i/steps,x=sx+dx*t,y=sy+dy*t,z=sz+dz*t;if(this.isBlocked(x,z,.08,y))return len*t;}return Infinity;}
 isBlocked(x,z,r=.7,y=0){for(const c of this.colliders){if(y>c.y+c.hy+1.8||y+2<c.y-c.hy)continue;if(Math.abs(x-c.x)<c.hx+r&&Math.abs(z-c.z)<c.hz+r)return true;}return false;}
 shelterFor(x,z){let best=this.shelters[0],bd=Infinity;for(const p of this.shelters){const d=(p[0]-x)**2+(p[2]-z)**2;if(d<bd){bd=d;best=p;}}return best;}
 damageStructure(x,z,amount){for(const d of this.destructibles){if(!d.entity.enabled)continue;const p=d.entity.getPosition();if(Math.hypot(p.x-x,p.z-z)<5){d.hp-=amount;if(d.hp<=0){d.entity.destroy();this.colliders=this.colliders.filter(c=>c.entity!==d.entity);}return true;}}return false;}
}

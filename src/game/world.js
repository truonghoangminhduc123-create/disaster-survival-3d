import { pc } from '../engine.js?v=20261224c';
import { MAPS } from './config.js';
const rnd=(a,b)=>a+Math.random()*(b-a);
export class World {
 constructor(app){this.app=app;this.root=new pc.Entity('World');app.root.addChild(this.root);this.colliders=[];this.destructibles=[];this.shelters=[];this.platforms=[];this.stairways=[];this.map=null;this.materials={};}
 mat(hex,metalness=0,roughness=.82){const key=hex+':'+metalness;if(this.materials[key])return this.materials[key];const m=new pc.StandardMaterial();m.diffuse=new pc.Color(((hex>>16)&255)/255,((hex>>8)&255)/255,(hex&255)/255);m.metalness=metalness;m.gloss=1-roughness;m.useMetalness=true;m.update();this.materials[key]=m;return m;}
 box(name,pos,scale,color,opts={}){const e=new pc.Entity(name);e.addComponent('render',{type:'box',material:this.mat(color,opts.metalness||0,opts.roughness||.82),castShadows:opts.shadow!==false,receiveShadows:true});e.setPosition(...pos);e.setLocalScale(...scale);this.root.addChild(e);if(opts.solid!==false)this.colliders.push({x:pos[0],y:pos[1],z:pos[2],hx:scale[0]/2,hz:scale[2]/2,hy:scale[1]/2,entity:e});if(opts.breakable)this.destructibles.push({entity:e,hp:opts.hp||100,maxHp:opts.hp||100});if(opts.platform)this.platforms.push({x:pos[0],z:pos[2],hx:scale[0]/2,hz:scale[2]/2,height:pos[1]+scale[1]/2,accessible:!!opts.accessible});return e;}
 cylinder(name,pos,scale,color,opts={}){const e=new pc.Entity(name);e.addComponent('render',{type:'cylinder',material:this.mat(color,opts.metalness||0,opts.roughness||.7),castShadows:opts.shadow!==false});e.setPosition(...pos);e.setLocalScale(...scale);this.root.addChild(e);if(opts.solid!==false)this.colliders.push({x:pos[0],y:pos[1],z:pos[2],hx:scale[0]/2,hz:scale[2]/2,hy:scale[1]/2,entity:e});return e;}
 sphere(name,pos,scale,color){const e=new pc.Entity(name);e.addComponent('render',{type:'sphere',material:this.mat(color,.08,.4)});e.setPosition(...pos);e.setLocalScale(...scale);this.root.addChild(e);return e;}
 build(key){this.clear();this.map=MAPS.find(m=>m.id===key)||MAPS[0];const m=this.map;const ground=m.ground,accent=m.accent;
 this.box('Island foundation',[0,-1.2,0],[118,2,118],0x283b36,{solid:false});this.box('Visible terrain surface',[0,-.105,0],[116,.19,116],ground,{solid:false,shadow:false});this.platforms=[{x:0,z:0,hx:58,hz:58,height:0}];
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
 this.shelters=[[-23,1,-11.7],[24,1,-12.7],[-2,1,32.3],[0,1,0]];
 this.buildLandmarks(m);

 }
 building(x,y,z,type,accent,base){const width=type==='tower'?15:type==='warehouse'?19:18,depth=type==='tower'?15:type==='warehouse'?15:17,height=type==='tower'?14:type==='warehouse'?8:10;const wall=base===0xc4d7e4?0xddebf1:0x7a8994;
 // Four walls with a front doorway; interior floor and roof; stair-like ledges on tower.
 this.box(type+' interior floor',[x,.08,z],[width,.16,depth],0x5a6872,{solid:false,platform:true,breakable:true,hp:250});
 // Walkable mezzanine platforms and visible support beams.
 const level=type==='tower'?4.2:3.4;this.box(type+' upper interior floor',[x,level,z],[width-2,.22,depth-2],0x687984,{solid:false,platform:true,breakable:true,hp:180});for(const sx of [-1,1])for(const sz of [-1,1])this.box(type+' support column',[x+sx*(width/2-1.2),level/2,z+sz*(depth/2-1.2)],[.65,level,.65],accent,{solid:true,breakable:true,hp:150});
 // Exterior stair run: low steps are walkable surfaces, not invisible collision walls.
 const stairCount=type==='tower'?9:7,stairRise=type==='tower'?.46:.42,stairDepth=1.25,stairPath=[];for(let step=0;step<stairCount;step++){const top=(step+1)*stairRise,sx=x+width/2+1.8,sz=z+depth/2+1.2+step*stairDepth;this.box(type+' access stair '+step,[sx,top-.12,sz],[3,.24,stairDepth],accent,{solid:false,platform:true,accessible:true,breakable:true,hp:95});stairPath.push({x:sx,z:sz,y:top});}const landingX=x+width/2+1.8,landingZ=z+depth/2+1.2+stairCount*stairDepth;this.box(type+' upper access landing',[landingX,level-.11,landingZ],[4,.22,4],accent,{solid:false,platform:true,accessible:true,breakable:true,hp:110});stairPath.push({x:landingX,z:landingZ,y:level});this.stairways.push(stairPath);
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
 this.shelters.push([x,1,z+depth/2-1.2]);
 }
 buildLandmarks(m){const deco=(name,x,y,z,sx,sy,sz,color)=>this.box(name,[x,y,z],[sx,sy,sz],color,{solid:false,shadow:true});const edge=[-43,-29,29,43];
 if(m.id==='airport'){deco('Runway',0,.03,0,94,.08,17,0x242f3a);for(let z=-7;z<=7;z+=4)deco('Runway centerline',0,.09,z,2,.025,.45,0xe5e9e8);deco('Terminal',0,3,-35,42,6,12,0x8396a1);deco('Control tower',18,9,-31,5,18,5,0x6b7f8c);this.cylinder('Radar mast',[18,20,-31],[.18,4,.18],0x9ec6d2,{solid:false});deco('Aircraft fuselage',-25,2,9,17,1.4,2.2,0xdde7eb);this.sphere('Aircraft nose',[-34,2,9],[2,1.2,1.2],0xdde7eb);}
 else if(m.id==='harbor'){for(let z=-42;z<=42;z+=14)deco('Pier',-43,.3,z,12,.6,8,0x7a6958);for(let x of [-39,-24,24,39]){deco('Harbor crane mast',x,10,-35,1.2,20,1.2,0xd5a15d);deco('Harbor crane boom',x+5,19,-35,12,1,1,0xd5a15d);}deco('Cargo ship hull',0,1,43,30,2,9,0x354b5c);}
 else if(m.id==='volcano'){this.cylinder('Caldera rim',[0,1.5,-2],[25,3,25],0x4a3934,{solid:false});this.cylinder('Lava core',[0,1.2,-2],[12,1.1,12],0xff512e,{solid:false});for(let i=0;i<10;i++){const a=i*Math.PI/5,x=Math.cos(a)*31,z=Math.sin(a)*31;this.box('Basalt spire',[x,5,z],[4,10,4],0x54443e,{solid:false});}}
 else if(m.id==='desert'||m.id==='canyon'){for(let i=0;i<12;i++){const x=(i%4-1.5)*22,z=-43+Math.floor(i/4)*42;this.box('Sandstone mesa',[x,7,z],[8,14,7],i%2?0xb9784f:0x9a5c42,{solid:false});}for(let i=0;i<8;i++){const x=rnd(-43,43),z=rnd(-43,43);this.cylinder('Cactus trunk',[x,2,z],[.7,4,.7],0x397b55,{solid:false});this.cylinder('Cactus arm',[x+1,2.2,z],[.45,1.8,.45],0x397b55,{solid:false});}}
 else if(m.id==='snow'){for(let i=0;i<18;i++){const x=rnd(-48,48),z=rnd(-48,48);if(Math.abs(x)<17&&Math.abs(z)<17)continue;this.cylinder('Pine trunk',[x,2,z],[.45,4,.45],0x594632,{solid:false});for(let j=0;j<3;j++)this.cylinder('Pine canopy',[x,4+j*1.2,z],[3.8-j*.8,2.1,3.8-j*.8],0x9fc9d4,{solid:false});}}
 else if(m.id==='castle'){for(const x of [-35,35])for(const z of [-35,35]){this.box('Citadel tower',[x,7,z],[7,14,7],0x9b9c91,{solid:false});this.cylinder('Tower crown',[x,15,z],[5,3,5],0x596b70,{solid:false});}deco('Castle wall north',0,5,-39,72,10,3,0x8b928b);deco('Castle wall south',0,5,39,72,10,3,0x8b928b);}
 else if(m.id==='spaceport'){this.cylinder('Launch pad',[0,.2,-34],[24,.4,24],0x566579,{solid:false});this.cylinder('Launch tower',[0,12,-34],[4,24,4],0x9aaebd,{solid:false});for(let i=0;i<8;i++){const a=i*Math.PI/4,x=Math.cos(a)*38,z=Math.sin(a)*38;this.cylinder('Landing beacon',[x,4,z],[.35,8,.35],0x65dce9,{solid:false});}}
 else if(m.id==='industrial'){for(let i=0;i<5;i++){const x=-38+i*19;this.cylinder('Industrial storage tank',[x,5,-38],[9,10,9],0x77838b,{solid:false});this.cylinder('Tank cap',[x,10,-38],[9,.5,9],0xd3a65d,{solid:false});}for(let z=-24;z<=24;z+=12)deco('Pipe rack',-43,5,z,2,10,52,0x7c8991);}
 else if(m.id==='stadium'){this.cylinder('Stadium field',[0,.12,0],[42,.24,42],0x3e8a68,{solid:false});for(let r=25;r<45;r+=5)this.cylinder('Stadium seating ring',[0,1+r*.08,0],[r*2,.5,r*2],0x697d8a,{solid:false});}
 else if(m.id==='megacity'||m.id==='city'){for(let i=0;i<12;i++){const a=i*Math.PI/6,x=Math.cos(a)*48,z=Math.sin(a)*48,h=12+(i%4)*5;deco('City skyline tower',x,h/2,z,7,h,7,i%2?0x566b80:0x394b60);deco('Tower light',x,h+1,z,.5,.5,.5,0x69d9e7);}}
 else if(m.id==='jungle'||m.id==='tropical'){for(let i=0;i<12;i++){const x=rnd(-48,48),z=rnd(-48,48);if(Math.abs(x)<17&&Math.abs(z)<17)continue;this.cylinder('Palm trunk',[x,4,z],[.7,8,.7],0x684b31,{solid:false});for(let j=0;j<5;j++){const a=j*Math.PI*2/5;this.box('Palm frond',[x+Math.cos(a)*2,8,z+Math.sin(a)*2],[.25,.18,5],0x2d8758,{solid:false}).setEulerAngles(0,-a*180/Math.PI,28);}}}
 }
 findPath(sx,sz,tx,tz,y=0){const step=4,limit=13,toGrid=v=>Math.max(-limit,Math.min(limit,Math.round(v/step))),start={x:toGrid(sx),z:toGrid(sz)};let goal={x:toGrid(tx),z:toGrid(tz)};const blocked=(x,z)=>this.isBlocked(x*step,z*step,.5,y);if(blocked(goal.x,goal.z)){let found=null;for(let r=1;r<=4&&!found;r++){for(let dx=-r;dx<=r&&!found;dx++)for(let dz=-r;dz<=r;dz++){if(Math.abs(dx)!==r&&Math.abs(dz)!==r)continue;const x=goal.x+dx,z=goal.z+dz;if(Math.abs(x)<=limit&&Math.abs(z)<=limit&&!blocked(x,z)){found={x,z};break;}}}if(found)goal=found;}
 const key=(x,z)=>x+','+z,startKey=key(start.x,start.z),goalKey=key(goal.x,goal.z),queue=[start],came=new Map([[startKey,null]]),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];let head=0,found=false;while(head<queue.length&&head<1800){const p=queue[head++],k=key(p.x,p.z);if(k===goalKey){found=true;break;}for(const [dx,dz] of dirs){const x=p.x+dx,z=p.z+dz,nk=key(x,z);if(Math.abs(x)>limit||Math.abs(z)>limit||came.has(nk)||blocked(x,z))continue;if(dx&&dz&&(blocked(p.x+dx,p.z)||blocked(p.x,p.z+dz)))continue;came.set(nk,k);queue.push({x,z});}}if(!found)return [];const path=[];let cursor=goalKey;while(cursor&&cursor!==startKey){const [x,z]=cursor.split(',').map(Number);path.push({x:x*step,z:z*step});cursor=came.get(cursor);}return path.reverse();}
 clear(){for(const c of [...this.root.children])c.destroy();this.colliders=[];this.destructibles=[];this.shelters=[];this.platforms=[];this.stairways=[];}
 floorHeightAt(x,z,oldY,nextY){let floor=null;for(const p of this.platforms){const inside=Math.abs(x-p.x)<=p.hx-.28&&Math.abs(z-p.z)<=p.hz-.28;const stepReach=p.height<=oldY+.52;const landing=p.height>=nextY-.04;if(inside&&stepReach&&landing&&(floor===null||p.height>floor))floor=p.height;}return floor;}
 rayBlockDistance(sx,sy,sz,tx,ty,tz){const dx=tx-sx,dy=ty-sy,dz=tz-sz,len=Math.hypot(dx,dy,dz),steps=Math.max(1,Math.ceil(len/.45));for(let i=1;i<=steps;i++){const t=i/steps,x=sx+dx*t,y=sy+dy*t,z=sz+dz*t;if(this.isBlocked(x,z,.08,y))return len*t;}return Infinity;}
 isBlocked(x,z,r=.7,y=0){for(const c of this.colliders){if(y>c.y+c.hy+1.8||y+2<c.y-c.hy)continue;if(Math.abs(x-c.x)<c.hx+r&&Math.abs(z-c.z)<c.hz+r)return true;}return false;}
 shelterFor(x,z){let best=this.shelters[0],bd=Infinity;for(const p of this.shelters){const d=(p[0]-x)**2+(p[2]-z)**2;if(d<bd){bd=d;best=p;}}return best;}
 damageStructure(x,z,amount){for(const d of this.destructibles){if(!d.entity.enabled)continue;const p=d.entity.getPosition();if(Math.hypot(p.x-x,p.z-z)<5){d.hp-=amount;if(d.hp<=0){d.entity.destroy();this.colliders=this.colliders.filter(c=>c.entity!==d.entity);}return true;}}return false;}
}

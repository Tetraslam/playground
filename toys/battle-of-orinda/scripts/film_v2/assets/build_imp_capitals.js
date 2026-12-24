// From scripts/film_v2: ba --session astra_impcap script assets/build_imp_capitals.js \
//   --module_paths "$PWD" --root "$PWD" --params '{"ship":"ISD2"}'
// One clean scene per run. Other ship keys: Interdictor418, Dominion.
import bpy from 'bpy';
import {CADMeshBuilder, makeRng} from 'cad_lib.js';
import {createMaterialsV2, makeFeatheredPlasmaMat} from 'materials_v2.js';
import {V2_ASSETS, setupLookdevWorldAndLights} from 'lookdev_rig.js';

const ship = params.ship || 'ISD2';
const cruiser = ship === 'Interdictor418', heavy = ship === 'Dominion';
const scale = {ISD2:1, Interdictor418:16.5/24, Dominion:3}[ship];
if (!scale) throw Error('Unknown capital: '+ship);
await ba.session.reset({width:1920,height:1080});
const scene = bpy.context.scene, data = bpy.data;
const name = 'Hero_'+ship, path = V2_ASSETS+'/asset_'+ship.toLowerCase();
const col = data.collections.new(name), root = data.objects.new(name+'_Root',null);
scene.collection.children.link(col);
col.objects.link(root);
const m = createMaterialsV2();
const materials = [heavy?m.reaperHull:m.imperialHull,m.imperialDark,m.heatMetal,m.tieSolar,
  m.gravCollar,m.hangarGlow,m.engineCyan,m.republicHull,m.imperialHull,
  makeFeatheredPlasmaMat('Ion sheath',[.12,.52,1,1],.36,3)];
for(const [mat,power] of [[m.engineCyan,1.95],[m.gravCollar,1.94],[m.hangarGlow,2.2]]){
  mat.node_tree.nodes.get('Emission').inputs.get('Strength').default_value=power;
}
m.engineCyan.node_tree.nodes.get('Emission').inputs.get('Color').default_value=[.055,.31,.78,1];
// Separate emitter zones from the much brighter running lights. The outer
// cathode has cooler, patchy gas; the central throat stays white-hot.
const exhaust=m.engineCyan.copy();
exhaust.name='Ion discharge';
const gas=exhaust.node_tree;
const plasma=gas.nodes.new('ShaderNodeTexNoise');
plasma.inputs.get('Scale').default_value=4.7/scale;
plasma.inputs.get('Detail').default_value=7;
gas.links.new(gas.nodes.new('ShaderNodeTexCoord').outputs.get('Object'),plasma.inputs[0]);
const spectrum=gas.nodes.new('ShaderNodeValToRGB');
spectrum.color_ramp.elements[0].position=.325;
spectrum.color_ramp.elements[0].color=[.01,.086,.28,1];
spectrum.color_ramp.elements[1].position=.635;
spectrum.color_ramp.elements[1].color=[.47,.83,1,1];
gas.links.new(plasma.outputs[0],spectrum.inputs[0]);
gas.links.new(spectrum.outputs[0],gas.nodes.get('Emission').inputs[0]);
const gasSlot=materials.push(exhaust)-1;
// Split soot scale from texture projection: large burn patches over fine etching.
for(const mat of [m.imperialHull,m.reaperHull,m.imperialDark,m.republicHull]){
  const n=mat.node_tree.nodes;
  n.get('Noise Texture').inputs.get('Scale').default_value=3.6/scale;
  const ramp=n.get('Color Ramp').color_ramp;
  ramp.elements[0].position=.335;
  ramp.elements[0].color=[.045,.052,.061,1];
  ramp.elements[1].position=.56;
  ramp.elements[1].color=[1.55,1.52,1.48,1];
  n.get('Mix.001').inputs.get('Factor').default_value=cruiser?.43:.34;
  const nt=mat.node_tree;
  const grain=n.new('ShaderNodeVectorMath');
  grain.operation='MULTIPLY';
  grain.inputs[1].default_value=[3.75,.55,2.2];
  nt.links.new(n.get('Texture Coordinate').outputs.get('Object'),grain.inputs[0]);
  nt.links.new(grain.outputs[0],n.get('Noise Texture').inputs.get('Vector'));
  n.get('Bump').inputs.get('Strength').default_value=.21;
  n.get('Principled BSDF').inputs.get('Coat Weight').default_value=.015;
  n.get('Color Ramp.002').color_ramp.elements[0].color=[.52,.52,.52,1];
  n.get('Principled BSDF').inputs.get('Specular IOR Level').default_value=.29;
  n.get('Mapping').inputs.get('Scale').default_value=[1.37,1.37,1.37];
}
const rand=makeRng(heavy?713:cruiser?418:240), sides=[-1,1], tau=Math.PI*2;
const {sin,cos,abs}=Math;
// Work in a 24-unit dry dock. Bake scale into vertices, never the rig.
const half=cruiser?4.45/scale:heavy?5.75:7.4, stern=-11.25;
const slope=(half-.13)/(12-stern), width=y=>.13+(12-y)*slope;
const lip=heavy?.245:.18;
const crown=(x,y)=>lip+.112+(width(y)-abs(x))*(cruiser?.16:heavy?.19:.17);
let mesh=new CADMeshBuilder(heavy?.54:.235);
const box=(...a)=>mesh.addBox(...a);
const bevel=(...a)=>mesh.addBevelBox(...a);
const cyl=(...a)=>mesh.addCylinder(...a);
const disk=(x,y,z,r,h,mat)=>cyl([x,y,z-h/2],[x,y,z+h/2],r,r,48,mat);
const extent=[Infinity,-Infinity,0];
const detail=makeRng(103);
function accessCluster(x,y,z,s,rot=[0,0,0]){
  // Junction cabinets, cooling ducts and retaining straps in offset ranks.
  for(let j=0;j<3;j++){
    const dx=(j-1)*.064*s;
    const top=z-dx*rot[1];
    const length=(.12+detail()*.19)*s;
    box(x+dx,y,top,.059*s,length,.042*s,1,rot);
    for(let k=0;k<5;k++){
      const dy=(k-2)*length/5;
      box(x+dx,y+dy,top+.026*s+dy*rot[0],(.03+.03*detail())*s,length*.16,(.015+.058*detail())*s,detail()<.72?0:2,rot);
    }
  }
}
async function finish(part,smooth=false){
  for(let i=0;i<mesh.verts.length;i+=3){
    if(part!=='Field'){
      extent[0]=Math.min(extent[0],mesh.verts[i+1]);
      extent[1]=Math.max(extent[1],mesh.verts[i+1]);
      extent[2]=Math.max(extent[2],abs(mesh.verts[i]));
    }
    for(let j=i;j<i+3;j++) mesh.verts[j]*=scale;
  }
  const ob=await mesh.upload(name+'_'+part,materials,col,{smooth});
  ob.parent=root;
  mesh=new CADMeshBuilder(heavy?.54:.235);
  return ob;
}

// A facade in local station coordinates. Recesses interrupt both piping and lights.
function gallery(x,y,z,angle,length,h,count,docks=false){
  const pitch=length/count, rot=[0,0,angle];
  function block(t,d,v,w,b,a,mat){
    if(cos(angle)<-1e-6)t=-t;
    box(x+d*cos(angle)-t*sin(angle),y+d*sin(angle)+t*cos(angle),z+v,b,w,a,mat,rot);
  }
  for(let i=0;i<count;i++){
    const t=pitch*(i+.5), bay=docks && i%19===7;
    block(t,0,0,pitch,.065,h,3);
    block(t-pitch*.46,.074,0,pitch*.075,.11,h,1);
    if(bay){
      for(const k of sides)block(t,.064,k*h*.33,pitch*.86,.12,.033,0);
      block(t,.037,.22*h,pitch*.69,.015,.021,5);
      continue;
    }
    for(const k of sides){
      block(t,.05,k*h*.39,pitch*.97,.075,h*.12,rand()<.39?0:1);
      block(t+.24*pitch,.079,k*h*.26,.24*pitch,.055,h*.21,rand()<.5?0:2);
    }
    for(let j=0;j<4;j++)block(t+pitch*(.21+j*.047),.109,0,pitch*.022,.04,h*(.22+rand()*.48),1);
    if(rand()<.27){
      block(t-.1*pitch,.082,0,pitch*.53,.095,h*.57,1);
      for(let k=-2;k<=2;k++)block(t+pitch*(k*.085-.1),.134,0,.016,.034,h*.43,2);
      continue;
    }
    for(let j=-1;j<=1;j++){
      if(rand()<.57)continue;
      const light=rand()<.22?5:4;
      for(let k=0;k<7;k++)if(rand()<.65)block(t+pitch*(k*.076-.36),.042,j*h*.18,pitch*.027,.025,.009,light);
    }
  }
}

// Split shells along keel and bay stations. Each raised plate follows the same
// plane as its parent wing, including on the inverted ventral face.
function wing(s,v){
  const stations=[stern,-.6,3.4,12];
  function plate(a,b,inner,outer,base,top,mat){
    const ring=dz=>[[inner(a),a],[outer(a),a],[outer(b),b],[inner(b),b]]
      .map(([x,y])=>[s*x,y,v*(dz===null?lip:crown(x,y)+dz)]);
    const lo=ring(base),hi=ring(top);
    if(s*v<0){lo.reverse();hi.reverse();}
    mesh.addLoft(lo,hi,mat);
  }
  for(let j=0;j<3;j++){
    const a=stations[j],b=stations[j+1],bay=!cruiser&&v<0&&j===1;
    const inner=()=>bay?.99:0;
    plate(a,b,inner,width,null,0,1);
    const rows=Math.ceil((b-a)/(heavy?.58:.89));
    for(let i=0;i<rows;i++){
      const l=a+i*(b-a)/rows+.006,r=l+(b-a)/rows-.012;
      const n=Math.ceil((width(l)-inner())/(heavy?.48:.82));
      for(let u=0;u<n;u++){
        const edge=f=>y=>inner()+(width(y)-inner())*f;
        const height=.018+rand()*.026+(heavy&&u/n>.54&&u/n<.88&&l<4?.12:0);
        plate(l,r,edge(u/n+.008/n),edge((u+1)/n-.008/n),-.01,height,rand()<.09?8:0);
        if(r>10||rand()>.68)continue;
        const y=(l+r)/2,x=edge((u+.5)/n)(y),z=crown(x,y)+height;
        const rot=[-v*slope*.17,v*s*.17,0];
        if(rand()<.32){
          box(s*x,y,v*z,.18,.32,.026,1,rot);
          for(let k=-2;k<=2;k++)box(s*x,y+k*.052,v*(z+.02-k*.003),.16,.026,.028,0,rot);
        }else{
          const w=.14+rand()*.19;
          box(s*x,y,v*z,w,.42,.046,rand()<.25?1:0,rot);
          for(let k=0;k<13;k++){
            const dx=(rand()-.5)*w,dy=(rand()-.5)*.39;
            box(s*(x+dx),y+dy,v*(z+.025-.17*(dx+dy*slope)),.015+rand()*.055,.036+rand()*.12,.012+rand()**3*.065,rand()<.45?1:0,rot);
          }
        }
      }
    }
  }
  const angle=s*Math.atan(slope);
  for(let i=0;i<48;i++){
    const y=stern+.32+i*.47;
    box(s*(width(y)-.071),y,v*(lip+.056),.081,.477,.089,0,[0,0,angle]);
  }
}
for(const s of sides){
  for(const v of sides)wing(s,v);
  // Overlapping cheek plates taper to the keel; keep a dark service channel
  // between the edge armor and inner fairings.
  for(const v of sides)for(let j=0;j<12;j++){
    const y0=stern+.06+1.83*j,y1=y0+1.79;
    const band=heavy?.37:.63;
    const ring=(f,d)=>[[band+f,y0],[.942-f,y0],[.942-f,y1],[band+.06+f,y1-.23]].map(([u,y])=>{
      const x=u*width(y);
      return [s*x,y,v*(crown(x,y)+d)];
    });
    const h=(heavy?.19:.071)+.024*rand();
    const rings=[ring(0,0),ring(0,h),ring(.014,h+.029)];
    if(s*v<0)for(const loop of rings)loop.reverse();
    mesh.addRingLoft(rings,rand()<.16?8:0);
    // Service seams and inspection hatches on top of the long outer plates.
    for(let row=0;row<4;row++){
      const y=y0+.17+row*.38, w=width(y);
      const x=w*(.942+band+.06)/2;
      const rot=[-v*slope*.17,v*s*.17,0];
      if(v>0&&w>1.6&&detail()<.78){
        const dx=(detail()-.5)*w*(.8-band),px=s*(x+dx);
        accessCluster(px,y+.15,crown(px,y+.15)+h+.044,.45+.47*detail(),rot);
      }
      box(s*x,y,v*(crown(x,y)+h+.031),w*(.82-band),.014,.01,1,rot);
      for(let l=0;l<3;l++){
        const dx=x+(l-1)*w*(.81-band)/3;
        box(s*dx,y+.16,v*(crown(dx,y+.16)+h+.033),.015,.31,.014,1,rot);
        if(rand()<.5&&w>1.8){
          bevel(s*dx,y+.18,v*(crown(dx,y+.18)+h+.04),.109,.185,.029,.006,0,rot);
          for(const f of sides)box(s*dx+.03*f,y+.17,v*(crown(dx+s*.03*f,y+.17)+h+.056),.009,.13,.013,2,rot);
        }
      }
    }
    for(let k=0;k<14;k++){
      const y=y0+k*.12,x=width(y)*.961;
      box(s*x,y,v*(crown(x,y)+.049),.048+rand()*.083,.079,.091,rand()<.34?2:0,[0,0,s*Math.atan(slope)]);
    }
  }
  const a=Math.atan(slope);
  gallery(s*(half-.215),stern+.16,0,s>0?a:Math.PI-a,22.82/cos(a),lip*2,heavy?89:53,true);
}
mesh.addLoft([[-half+.3,stern+.11,-lip],[half-.3,stern+.11,-lip],[.03,11.39,-lip],[-.03,11.39,-lip]],
  [[-half+.3,stern+.11,lip],[half-.3,stern+.11,lip],[.03,11.39,lip],[-.03,11.39,lip]],3);
if(!cruiser){
  box(0,1.4,-lip,1.99,4,.03,3);
  for(const s of sides){
    gallery(.98*s,-.56,-.435,s>0?Math.PI:0,3.92,.49,11);
    for(let j=0;j<8;j++){
      const y=-.35+j*.5;
      bevel(s,y,-crown(1,y),.17,.494,.16,.025,0);
      box(.90*s,y,-crown(1,y)+.094,.022,.38,.04,4);
    }
    bevel(0,1.4+s*2,-crown(.48,1.4+s*2),2.15,.16,.22,.025,0);
  }
  for(let i=0;i<14;i++)box(0,-.45+i*.28,-.225,1.69,.075,.08,1);
  disk(0,-4.4,-1.18,1.54,.24,1);
  disk(0,-4.4,-1.31,1.43,.13,0);
  mesh.addEllipsoid(0,-4.4,-1.22,1.29,1.29,.77,64,28,0);
}
await finish('Armor');

// Trapezoidal deck blocks with armored eyebrows, recessed fascia and
// irregular gridded machinery. Keep clear aisles down the center.
function terrace(a,b,w,t,z,h){
  const edge=y=>w+(t-w)*(y-a)/(b-a);
  const loop=(d,k)=>[[-w-k,a-k,d],[w+k,a-k,d],[t+k,b+k,d],[-t-k,b+k,d]];
  mesh.addLoft(loop(z-.58,.04),loop(z+h-.09,0),1);
  mesh.addRingLoft([loop(z+h-.09,.13),loop(z+h-.026,.13),loop(z+h,.09)],0);
  const angle=Math.atan((w-t)/(b-a)),len=Math.hypot(b-a,w-t);
  for(const s of sides){
    gallery(s*w,a,z+h*.39,s>0?angle:Math.PI-angle,len,h*.78,Math.ceil(len/.49));
    for(let y=a+.16;y<b-.15;y+=.34){
      const x=s*(edge(y)-.035);
      if(detail()<.73)accessCluster(x,y,z+h+.018,.53+detail()*.42);
      if(detail()<.18){
        bevel(x,y,z+h+.079,.204,.28,.151,.024,1);
        accessCluster(x,y,z+h+.159,.78);
      }
    }
    for(let y=a+.18;y<b-.16;y+=heavy?.19:.27){
      for(let x=.22;x<edge(y)-.07;x+=.215){
        if(rand()<.33)continue;
        const d=.021+rand()**2*.135;
        bevel(s*x,y,z+d/2+h,.10+rand()*.103,.10+rand()*.08,d,.017,rand()<.34?1:0);
        if(rand()<.48){
          for(let j=-1;j<=1;j++)box(s*x+j*.032,y,z+d+h,.017,.14,.028,2);
        }else disk(s*x,y,z+d+h,.041,.021,1);
      }
    }
    cyl([s*.081,a,z+h+.03],[s*.081,b,z+h+.03],.054,.054,10,2);
  }
  gallery(t,b,z+h*.39,Math.PI/2,t*2,.78*h,Math.ceil(t*4));
}
if(cruiser){
  terrace(-10.82,-7.12,2.28,1.59,1.24,.48);
  terrace(-10.4,-7.49,1.7,1.12,1.71,.33);
}else if(heavy){
  terrace(-11,5.7,2.69,.56,.89,.34);
  terrace(-10.85,3.1,2.22,.68,1.21,.36);
  terrace(-10.5,.8,1.76,.59,1.56,.35);
  terrace(-9.8,-2.1,1.29,.62,1.9,.31);
  terrace(-9.2,-4.7,.94,.54,2.2,.27);
}else{
  terrace(-10.9,2.95,2.37,.74,1.11,.43);
  terrace(-10.3,.05,1.97,.94,1.52,.44);
  terrace(-9.73,-3.51,1.46,.88,1.94,.42);
}
for(const s of sides)for(let i=0;i<(heavy?11:cruiser?2:4);i++){
  const y=-9.63+i*(heavy?.88:1.29),x=s*(heavy?3.29-.169*i:2.94-.139*i);
  const z=crown(x,y)+(heavy?.33:.18),r=heavy?(i%3?.57:.79):.93;
  disk(x,y,z-.21,.66*r,.39,0);
  disk(x,y,z-.109,.62*r,.26,1);
  disk(x,y,z+.005,.56*r,.066,0);
  const yaw=-s*(1.22+.16*sin(i));
  mesh.addTurbolaserTurret(x,y,z+.057,r,0,2,yaw,8);
  // Re-seat the library's eight adjacent six-sided tubes in two ranks
  // of four. Each tube contributes two rings of six vertices.
  const firstTube=mesh.verts.length-8*12*3;
  for(let j=0;j<8;j++){
    const dx=(j%4-1.5)*.158,dz=j<4?-.079:.079;
    const shift=dx-(j/7-.5)*.46;
    for(let k=0;k<12;k++){
      const vi=firstTube+3*(12*j+k);
      mesh.verts[vi]+=r*shift*cos(yaw);
      mesh.verts[vi+1]+=r*shift*sin(yaw);
      mesh.verts[vi+2]+=r*dz;
    }
    const bore=t=>[x+r*(dx*cos(yaw)-t*sin(yaw)),y+r*(dx*sin(yaw)+t*cos(yaw)),z+.057+r*(.3+dz+.106*t)];
    cyl(bore(.44),bore(.77),.067*r,.06*r,10,0);
    cyl(bore(.81),bore(1.39),.052*r,.039*r,8,0);
    cyl(bore(1.35),bore(1.52),.054*r,.048*r,8,2);
    cyl(bore(1.52),bore(1.53),.029*r,.029*r,8,3);
  }
  disk(x,y,z+.057+.49*r,.28*r,.079*r,1);
  disk(x,y,z+.057+.54*r,.22*r,.056*r,1);
  bevel(x,y,z+.057+.578*r,.19*r,.25*r,.038*r,.009,2,[0,0,yaw]);
  for(const k of sides){
    const p=d=>[x+d*r*cos(yaw),y+d*r*sin(yaw),z+.057+.31*r];
    cyl(p(.32*k),p(.43*k),.182*r,.137*r,12,1);
    cyl(p(.43*k),p(.46*k),.093*r,.086*r,12,0);
  }
}
await finish('Batteries');

const cy=cruiser?-9.06:heavy?-7.78:-7.18,base=cruiser?2.04:heavy?2.47:2.36;
const q=cruiser?.78:heavy?.65:1, deck=base+(heavy?.59:cruiser?.93:1.18);
function bridgeRing(z,w,d,shift=0){
  return [[-w+.19,-d],[w-.19,-d],[w,-d+.14],[w,d-.16],[w-.29,d],[-w+.29,d],[-w,d-.16],[-w,-d+.14]]
    .map(([x,y])=>[q*x,cy+q*(y+shift),z]);
}
const shoulder=bridgeRing(base-.06,.89,1.14,.36);
mesh.addLoft(shoulder,bridgeRing(deck,.52,.61),1);
for(const s of sides){
  for(let i=0;i<5;i++){
    const p=i/5;
    bevel(s*q*(.82-.33*p),cy+q*(1-p)*.36,base+p*(deck-base),q*.16,q*(1.99-p*.91),.073,.018,0);
  }
  for(const k of sides)cyl([s*q*.76,cy+q*(.36+k*.72),base],[s*q*.5,cy+q*k*.38,deck],.095*q,.064*q,8,0);
}
for(const k of sides){
  const z=deck+q*.27;
  const rings=[bridgeRing(z+k*q*.25,1.43,.53),bridgeRing(z+k*q*.045,1.57,.68)];
  if(k>0)rings.reverse();
  mesh.addRingLoft(rings,0);
}
mesh.addLoft(bridgeRing(deck+.18*q,1.5,.577),bridgeRing(deck+.34*q,1.5,.577),3);
for(const s of sides){
  gallery(s*1.47*q,cy-.43*q,deck+.27*q,s>0?0:Math.PI,.86*q,.093*q,3);
  for(let i=0;i<22;i++){
    const x=s*(i+.5)*.055*q;
    box(x,cy+.585*q,deck+.27*q,.033*q,.026*q,.016*q,i%6?4:1);
    for(const v of sides){
      box(x,cy+.672*q,deck+q*(.27+v*.063),.052*q,.044*q,.029*q,1);
      if(rand()<.55)box(x,cy+.647*q,deck+q*(.27+v*.107),.034*q,.049*q,.048*q,0);
    }
  }
  for(let j=0;j<96;j++){
    const x=s*q*(.26+rand()*.91), y=cy+q*(rand()-.55)*.87;
    box(x,y,deck+.536*q,.022+rand()*.055,.03+rand()*.074,.03+rand()*.055,rand()<.44?1:0);
  }
  for(let j=0;j<4;j++){
    const x=s*q*(.41+j*.085);
    cyl([x,cy-.31*q,deck+.48*q],[x,cy-.31*q,deck+q*(.71+rand()*.36)],.011*q,.004*q,6,0);
  }
  for(let j=0;j<9;j++)bevel(s*q*(.24+j*.121),cy+.34*q,deck+.53*q,.095*q,.27*q,q*(.055+rand()*.095),.014,1);
  const x=s*1.07*q, z=deck+.93*q;
  mesh.addShieldDome(x,cy,z,.291*q,.443*q,7,1);
  const facet=(i,j)=>{
    const a=tau*(i+(j%2)*.5)/14, b=Math.PI*j/8;
    return [x+.294*q*cos(a)*sin(b),cy+.294*q*sin(a)*sin(b),z+.278*q*cos(b)];
  };
  for(let j=0;j<8;j++)for(let i=0;i<14;i++){
    for(const k of [0,j%2?1:-1])cyl(facet(i,j),facet(i+k,j+1),.004*q,.004*q,5,0);
    if(j)cyl(facet(i,j),facet(i+1,j),.003*q,.003*q,5,1);
    if(j>0&&j<7){
      const face=[facet(i,j),facet(i+1,j),facet(i+1-j%2,j+1)];
      const point=p=>mesh.addVert(x+1.023*(p[0]-x),cy+1.023*(p[1]-cy),z+1.023*(p[2]-z));
      mesh.addFace(face.reverse().map(point),rand()<.32?0:7);
      mesh.addFace([facet(i,j),facet(i-j%2,j+1),facet(i+1-j%2,j+1)].map(point),rand()<.47?0:7);
    }
  }
  for(let j=0;j<14;j++){
    const a=j*tau/14;
    cyl([x+.19*q*cos(a),cy+.19*q*sin(a),deck+.5*q],[x+.13*q*cos(a),cy+.13*q*sin(a),z-.19*q],.024*q,.02*q,6,0);
  }
  bevel(s*.196*q,cy,deck+.718*q,.135*q,.27*q,.42*q,.022,1);
}
bevel(0,cy,deck+.945*q,1.27*q,.222*q,.146*q,.032,0);
for(let j=-8;j<=8;j++)box(j*.071*q,cy+.012*q,deck+.95*q,.025*q,.255*q,.17*q,1);
await finish('Command');

function engine(x,z,r,primary){
  const length=primary?1.32:.77, y=primary?-12+.45*length:-11.38;
  cyl([x,-10.45,z],[x,y+.13*length,z],1.32*r,1.135*r,32,1);
  mesh.addEngineNozzle(x,y,z,r,length,0,2,gasSlot,48);
  for(const [fraction,depth,mat] of [[.49,.15,6],[.325,.16,gasSlot],[.16,.17,4]]){
    cyl([x,y-.124*length,z],[x,y-depth*length,z],fraction*r,fraction*r,48,mat);
  }
  // Refractory liner, concentric cathodes and ceramic vanes inside the lip.
  for(const [a,b,mat] of [[.84,.72,1],[.72,.66,2],[.53,.505,2],[.375,.356,1]]){
    const ring=(rad,d)=>Array.from({length:64},(_,i)=>[x+r*rad*cos(i*tau/64),y-length*d,z+r*rad*sin(i*tau/64)]);
    mesh.addLoft(ring(a,.402),ring(b,.369),mat,false,false);
  }
  for(let j=0;j<40;j++){
    const a=tau*j/40;
    box(x+.76*r*cos(a),y-.406*length,z+.76*r*sin(a),.166*r,.049,.052*r,j%4?2:0,[0,-a,0]);
  }
  for(let j=0;j<32;j++){
    const a=tau*j/32;
    cyl([x+1.146*r*cos(a),y+.28*length,z+1.146*r*sin(a)],
        [x+r*cos(a),y-.35*length,z+r*sin(a)],.022,.016,6,1);
  }
  for(const [f,k] of [[-.33,1.025],[-.19,1.06],[.104,1.138]]){
    cyl([x,y+f*length,z],[x,y+(f-.033)*length,z],k*r,k*r,48,2,false,false);
  }
  mesh.addEllipsoid(x,y-.2*length,z,.86*r,.245*length,.86*r,32,16,9);
}
for(const s of sides){
  bevel(s*2.44,-10.79,0,4.92,1.08,1.69,.14,1);
  for(let j=0;j<31;j++)bevel(s*(.12+j*.152),-11.342,0,.087,.144,.75+rand()*.84,.02,2);
}
if(heavy){
  for(const s of sides)for(let j=0;j<4;j++)engine(s*(.67+j*1.26),0,.557-j*.031,true);
}else{
  engine(0,0,cruiser?.91:1.05,true);
  for(const s of sides){
    engine(s*3.28,0,cruiser?.82:.94,true);
    for(const v of sides)engine(s*1.71,v*.55,.39,false);
  }
}
await finish('Propulsion');

if(cruiser){
  for(const s of sides)for(const [x0,y,r] of [[1.91,-4.85,1.69],[1.52,-.87,1.31]]){
    const x=s*x0;
    mesh.addEllipsoid(x,y,0,r,r,r,80,48,8);
    for(const v of sides){
      const z=crown(x,y)+.216, rim=Math.sqrt(r*r-z*z);
      disk(x,y,v*(z-.19),rim+.36,.39,1);
      disk(x,y,v*z,rim+.24,.073,2);
      disk(x,y,v*(z+.047),rim+.094,.032,4);
      disk(x,y,v*(z+.069),rim+.036,.032,1);
      for(let i=0;i<48;i++){
        const a=i*tau/48;
        for(const [d,w,h,b,mat] of [[.254,.34,.09,.038,2],[.22,i%4?.21:.36,i%5?.13:.065,i%3?.092:.133,i%6?0:1]]){
          bevel(x+(rim+d)*cos(a),y+(rim+d)*sin(a),v*(z+.049),w,h,b,.009,mat,[0,0,a+.23]);
        }
      }
      for(const f of [.79,.83,.96]){
        const rad=r*Math.sqrt(1-f*f);
        disk(x,y,v*r*f,rad+.013,.021,1);
      }
      for(let j=0;j<16;j++){
        const a=j*tau/16;
        for(let i=0;i<9;i++){
          const p=t=>[x+r*cos(a)*sin(t),y+r*sin(a)*sin(t),v*r*cos(t)];
          cyl(p(.26+i*.067),p(.327+i*.067),.009,.009,5,1);
        }
      }
      disk(x,y,v*r*.977,r*.244,.039,1);
      disk(x,y,v*r,r*.18,.025,0);
    }
  }
  await finish('Projectors');
  scene['interdictor_field']=.5;
  scene['interdictor_field']=1;
  for(const i of [0,1]){
    const mat=data.materials.new('Interdiction fringe '+i);
    mat.use_nodes=true;
    const nt=mat.node_tree;
    nt.nodes.clear();
    const node=t=>nt.nodes.new('ShaderNode'+t);
    const power=node('Attribute');
    power.attribute_type='VIEW_LAYER';
    power.attribute_name='interdictor_field';
    const fresnel=node('Fresnel'),em=node('Emission'),gain=node('Math'),add=node('AddShader');
    fresnel.inputs.get('IOR').default_value=1.14;
    gain.operation='MULTIPLY';
    nt.links.new(fresnel.outputs[0],gain.inputs[0]);
    nt.links.new(power.outputs.get('Fac'),gain.inputs[1]);
    em.inputs[0].default_value=i?[.041,.015,.12,1]:[.011,.085,.21,1];
    const noise=node('TexNoise'),mod=node('Math');
    noise.inputs.get('Scale').default_value=7;
    noise.inputs.get('Detail').default_value=5;
    mod.operation='MULTIPLY';
    nt.links.new(noise.outputs[0],mod.inputs[0]);
    nt.links.new(gain.outputs[0],mod.inputs[1]);
    // Sample a bank of nested caustics, removing the lower half of the
    // falloff where the fringe would otherwise cut through deck armor.
    const split=node('SeparateXYZ'),height=node('Math'),fade=node('Math'),strength=node('Math');
    nt.links.new(node('TexCoord').outputs.get('Generated'),split.inputs[0]);
    height.operation='SUBTRACT';
    height.inputs[1].default_value=.5;
    nt.links.new(split.outputs[2],height.inputs[0]);
    fade.operation='MULTIPLY';
    nt.links.new(height.outputs[0],fade.inputs[0]);
    nt.links.new(height.outputs[0],fade.inputs[1]);
    strength.operation='MULTIPLY';
    const cutoff=node('Math');
    cutoff.operation='SUBTRACT';
    cutoff.use_clamp=true;
    cutoff.inputs[1].default_value=.095;
    nt.links.new(fade.outputs[0],cutoff.inputs[0]);
    nt.links.new(cutoff.outputs[0],strength.inputs[0]);
    nt.links.new(mod.outputs[0],strength.inputs[1]);
    const flux=node('Math');
    flux.operation='MULTIPLY';
    flux.inputs[1].default_value=5.8;
    nt.links.new(strength.outputs[0],flux.inputs[0]);
    nt.links.new(flux.outputs[0],em.inputs[1]);
    nt.links.new(node('BsdfTransparent').outputs[0],add.inputs[0]);
    nt.links.new(em.outputs[0],add.inputs[1]);
    nt.links.new(add.outputs[0],node('OutputMaterial').inputs[0]);
    const slot=materials.push(mat)-1;
    for(const f of [.89,1]){
      mesh.addEllipsoid(0,-2.75,0,f*(4.46+i*.18),f*(4.83+i*.19),f*(2.46+i*.16),128,64,slot);
    }
  }
  await finish('Field',true);
}
if(abs(extent[0]+12)>1e-5||abs(extent[1]-12)>1e-5||abs(extent[2]-half)>1e-5)
  throw Error('Dry dock bounds mismatch '+extent);
bpy.context.view_layer.update();
bpy.ops.file.pack_all();
await ba.session.save({path:path+'.blend'});
const view=(label,location,target,lens)=>({label,location:location.map(x=>x*scale),target:target.map(x=>x*scale),lens});
const views=[
  view('Hero',[21,19,10],[0,0,.65],40),
  cruiser?view('Projectors',[8.1,-.44,7.4],[.62,-4.36,.55],36):
    view('Command and batteries',[6.9,cy+10.7,deck+2.4],[1.88,cy,deck-.79],44),
  view('Profile',[38,0,2],[0,-1.23,1],44),
  view('Stern',[10,-25,4.8],[0,-9,.46],39)
];
const sheet={cols:2,views,label_position:'none',gutter:0};
if(params.preview)return await ba.render.contact_sheet({...sheet,path:path+'_check.png',preset:'workbench',tile_width:480,tile_height:270});
setupLookdevWorldAndLights(scene);
data.lights.get('Lookdev_Key_Sun').energy=3.95;
scene.cycles.transparent_max_bounces=16;
data.lights.get('Lookdev_Back_Rim').energy=heavy?1.18:1.64;
data.lights.get('Lookdev_Back_Rim').angle=.105;
data.lights.get('Lookdev_Planet_Bounce').energy=1.95;
const fill=data.lights.new('Dry dock sky','SUN');
fill.energy=.68;
fill.angle=1.25;
fill.color=[.52,.73,1];
const fillObject=data.objects.new('Dry dock sky',fill);
scene.collection.objects.link(fillObject);
fillObject.rotation_euler=[.65,.82,0];
scene.cycles.samples=64;
const result=await ba.render.contact_sheet({...sheet,path:path+'_lookdev.png',preset:'scene',device:'GPU',samples:64,tile_width:960,tile_height:540});
return {path:result.path,device:result.device,width:result.width,height:result.height,extent:extent.map(n=>n*scale)};

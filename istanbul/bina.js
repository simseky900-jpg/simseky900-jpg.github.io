/* The city in three dimensions: every building with walls, windows and roof, landmark parts, trees and true sun shadows.
   One MapLibre custom layer. Meshes are built in a worker, one per z14 tile, in tile units (0-4096) and decimetres. */
function binaWorker(){
  const rnd=s=>{s=Math.imul(s^s>>>15,0x2c1b3c6d);s=Math.imul(s^s>>>12,0x297a2d39);return((s^s>>>15)>>>0)/4294967296};
  function mvt(buf){                                   // {layer:[{a:{},r:[Int32 rings]}]}
    const b=new Uint8Array(buf),dv=new DataView(buf),td=new TextDecoder(),out={};let p=0;
    const vi=()=>{let r=0,s=1,c;do{c=b[p++];r+=(c&127)*s;s*=128}while(c&128);return r};
    const skip=t=>{if(t===0)vi();else if(t===1)p+=8;else if(t===5)p+=4;else{const l=vi();p+=l}};
    while(p<b.length){const h=vi();if(h>>3!==3){skip(h&7);continue}
      const end=vi()+p,keys=[],vals=[],fs=[];let name='';
      while(p<end){const t=vi(),f=t>>3;
        if(f===1){const l=vi();name=td.decode(b.subarray(p,p+l));p+=l}
        else if(f===3){const l=vi();keys.push(td.decode(b.subarray(p,p+l)));p+=l}
        else if(f===4){const e=vi()+p;let v=0;while(p<e){const q=vi(),g=q>>3;if(g===5||g===4)v=vi();else if(g===3){v=dv.getFloat64(p,true);p+=8}else skip(q&7)}vals.push(v)}
        else if(f===2){const l=vi();fs.push([p,p+l]);p+=l}else skip(t&7)}
      out[name]=fs.map(([s,e])=>{p=s;const a={},r=[];
        while(p<e){const t=vi(),f=t>>3;
          if(f===2){const q=vi()+p;while(p<q){const k=vi();a[keys[k]]=vals[vi()]}}
          else if(f===4){const q=vi()+p;let x=0,y=0,c=null;while(p<q){const m=vi(),op=m&7,n=m>>3;if(op===7)continue;if(op===1)r.push(c=[]);for(let i=0;i<n;i++){let d=vi();x+=d&1?-(d+1)/2:d/2;d=vi();y+=d&1?-(d+1)/2:d/2;if(op===1&&i)r.push(c=[]);c.push(x,y)}}}
          else skip(t&7)}
        return{a,r}});p=end}
    return out;
  }
  function build(buf,dem,m,seed0,gizle,bos){                     // dem: 66x66 ground heights (m, exaggerated), m: metres per tile unit
    const L=mvt(buf);let n=0,ni=0,cap=1<<16,ic=1<<17,vb=new ArrayBuffer(cap*20),S=new Int16Array(vb),B=new Int8Array(vb),U=new Uint16Array(vb),C=new Uint8Array(vb),I=new Uint32Array(ic);
    const room=(v,i)=>{if(n+v>cap){cap*=2;const o=C;vb=new ArrayBuffer(cap*20);S=new Int16Array(vb);B=new Int8Array(vb);U=new Uint16Array(vb);C=new Uint8Array(vb);C.set(o)}if(ni+i>ic){ic*=2;const o=I;I=new Uint32Array(ic);I.set(o)}};
    let c0=0,c1=0,c2=0,c3=0,Hh=0;
    const V=(x,y,z,nx,ny,nz,k,u,v)=>{const s=n*10,q=n*20;S[s]=x;S[s+1]=y;S[s+2]=z;S[s+3]=Hh;B[q+8]=nx*127;B[q+9]=ny*127;B[q+10]=nz*127;B[q+11]=k;U[s+6]=u;U[s+7]=v<0?0:v;C[q+16]=c0;C[q+17]=c1;C[q+18]=c2;C[q+19]=c3;return n++};
    const g=(x,y)=>{x=Math.min(64.99,Math.max(0,x/64));y=Math.min(64.99,Math.max(0,y/64));const i=x|0,j=y|0,a=x-i,b=y-j,o=j*66+i;return(dem[o]*(1-a)+dem[o+1]*a)*(1-b)+(dem[o+66]*(1-a)+dem[o+67]*a)*b};
    const wall=(ax,ay,bx,by,z0,z1,zb,k,u0)=>{const dx=bx-ax,dy=by-ay,l=Math.hypot(dx,dy)||1,X=dy/l,Y=-dx/l,u1=u0+l*m*10;room(4,6);
      const a=V(ax,ay,z0,X,Y,0,k,u0,z0-zb);V(bx,by,z0,X,Y,0,k,u1,z0-zb);V(bx,by,z1,X,Y,0,k,u1,z1-zb);V(ax,ay,z1,X,Y,0,k,u0,z1-zb);I.set([a,a+1,a+2,a,a+2,a+3],ni);ni+=6;return u1};
    const face=(k,...p)=>{                               // planar face from [x,y,z] corners, normal from the first three
      const e=(a,b)=>[(b[0]-a[0])*m*10,(b[1]-a[1])*m*10,b[2]-a[2]],q=e(p[0],p[1]),w=e(p[0],p[2]);let N=[q[1]*w[2]-q[2]*w[1],q[2]*w[0]-q[0]*w[2],q[0]*w[1]-q[1]*w[0]];const l=Math.hypot(...N)*(N[2]<0?-1:1)||1;N=N.map(v=>v/l);
      const ql=Math.hypot(...q)||1;room(p.length,9);const a=n;for(const c of p){const d=e(p[0],c),u=Math.abs(d[0]*q[0]+d[1]*q[1]+d[2]*q[2])/ql,v=Math.sqrt(Math.max(0,d[0]**2+d[1]**2+d[2]**2-u*u));V(...c,...N,k,u,v)}
      for(let i=2;i<p.length;i++){I[ni++]=a;I[ni++]=a+i-1;I[ni++]=a+i}};
    const lid=(r,z,k)=>{const t=earcut(r),a=n;room(r.length/2,t.length);for(let i=0;i<r.length;i+=2)V(r[i],r[i+1],z,0,0,1,k,0,0);for(const i of t)I[ni++]=a+i};
    const dome=(r,cx,cy,z0,rh,k,N)=>{                    // the outline itself, shrunk upwards along a quarter circle
      const c=r.length/2,a=n;room(c*(N+1),c*N*6);for(let j=0;j<=N;j++){const t=j/N*Math.PI/2,s=Math.cos(t),h=Math.sin(t);for(let i=0;i<c;i++){const x=r[2*i]-cx,y=r[2*i+1]-cy,l=Math.hypot(x,y)||1;V(Math.round(cx+x*s),Math.round(cy+y*s),z0+rh*h,x/l*s,y/l*s,h*.99,k,0,0)}}
      for(let j=0;j<N;j++)for(let i=0;i<c;i++){const p=a+j*c+i,q=a+j*c+(i+1)%c;I.set([p,q,q+c,p,q+c,p+c],ni);ni+=6}};
    const cone=(r,cx,cy,z0,z1,k)=>{for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length;face(k,[r[i],r[i+1],z0],[r[j],r[j+1],z0],[cx,cy,z1])}};
    const mid=r=>{let a=0,x=0,y=0;const ox=r[0],oy=r[1];for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length,X=r[i]-ox,Y=r[i+1]-oy,P=r[j]-ox,Q=r[j+1]-oy,t=X*Q-P*Y;a+=t;x+=(X+P)*t;y+=(Y+Q)*t}return a?[ox+x/3/a,oy+y/3/a,a/2]:[ox,oy,0]};
    const hip=(r,z,rise)=>{                              // four slopes over a four-cornered plan
      const p=i=>[r[2*(i&3)],r[2*(i&3)+1]],d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);const o=d(p(0),p(1))+d(p(2),p(3))>=d(p(1),p(2))+d(p(3),p(0))?0:1;
      const A=p(o),B=p(o+1),C=p(o+2),D=p(o+3),w=(d(B,C)+d(D,A))/2,l=(d(A,B)+d(C,D))/2,f=Math.min(.5,w/2/l),M1=[(A[0]+D[0])/2,(A[1]+D[1])/2],M2=[(B[0]+C[0])/2,(B[1]+C[1])/2];
      const E=[M1[0]+(M2[0]-M1[0])*f,M1[1]+(M2[1]-M1[1])*f,z+rise],F=[M2[0]+(M1[0]-M2[0])*f,M2[1]+(M1[1]-M2[1])*f,z+rise],q=c=>[...c,z];
      face(2,q(A),q(B),F,E);face(2,q(C),q(D),E,F);face(2,q(B),q(C),F);face(2,q(D),q(A),E)};
    const ground=r=>{let s=0,lo=1e9;for(let i=0;i<r.length;i+=2){const e=g(r[i],r[i+1]);s+=e;lo=Math.min(lo,e)}return[Math.round(s/r.length*20),Math.round(lo*10)-15]};
    const N=205,CU=4096/N,mask=new Uint8Array(N*N),edges=[],mark=(x,y)=>{x=x/CU|0;y=y/CU|0;if(x>=0&&y>=0&&x<N&&y<N)mask[y*N+x]=9};
    const fill=(rs,j,cb)=>{const y=(j+.5)*CU,xs=[];for(const r of rs)for(let i=0;i<r.length;i+=2){const q=(i+2)%r.length,a=r[i+1],b=r[q+1];if((a>y)!==(b>y))xs.push(r[i]+(y-a)/(b-a)*(r[q]-r[i]))}xs.sort((a,b)=>a-b);
      for(let q=0;q+1<xs.length;q+=2)for(let i=Math.max(0,Math.ceil(xs[q]/CU-.5));i<N&&(i+.5)*CU<xs[q+1];i++)cb(j*N+i,i)};
    const stamp=r=>{let lo=1e9,hi=-1e9;for(let i=1;i<r.length;i+=2){lo=Math.min(lo,r[i]);hi=Math.max(hi,r[i])}for(let j=Math.max(0,lo/CU-.5|0);j<=Math.min(N-1,hi/CU);j++)fill([r],j,o=>{mask[o]=9})};for(const r of bos||[])stamp(r);
    const trace=r=>{for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length,dx=r[j]-r[i],dy=r[j+1]-r[i+1],l=Math.hypot(dx,dy);if(l<11)continue;for(let q=4;q<l-3;q+=7)edges.push(r[i]+dx*q/l,r[i+1]+dy*q/l,dy/l*100,-dx/l*100)}};
    let id=seed0|0;
    const inR=(x,y)=>{for(const r of gizle){let c=false;for(let i=0,j=r.length-2;i<r.length;j=i,i+=2)if((r[i+1]>y)!==(r[j+1]>y)&&x<(r[j]-r[i])*(y-r[i+1])/(r[j+1]-r[i+1])+r[i])c=!c;if(c)return true}return false};
    const hid=(x,y,p)=>{if(inR(x,y))return true;let n=0;for(let i=0;i<p.length;i+=2)n+=inR(p[i],p[i+1]);return n>p.length*.35};   // a hand-made model stands here
    for(const f of L.bina||[])for(const r of f.r){
      if(r.length<6)continue;id++;const s=rnd(id),t=rnd(id+7919),[cx,cy,ar]=mid(r),A=Math.abs(ar)*m*m,k=f.a.k,[zb,z0]=ground(r);let h=f.a.h*10;
      for(let i=0;i<r.length;i+=2)mark(r[i],r[i+1]);mark(cx,cy);stamp(r);trace(r);if(gizle&&hid(cx,cy,r))continue;
      c0=s*255;c1=Math.max(0,Math.min(255,cx/16));c2=Math.max(0,Math.min(255,cy/16));c3=k===3?2:k===1?1:0;
      const quad=r.length===8,tile=k===5||k===2||(k===0&&h<=175&&A<520&&t<.8);
      if(k===1){                                         // mosque: lower hall, drum and dome
        h=Math.max(60,Math.min(h,Math.sqrt(A)*7.5));const w=Hh=Math.round(h*.52),R=Math.sqrt(A)*.36/m;let u=0;for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length;u=wall(r[i],r[i+1],r[j],r[j+1],z0,zb+w,zb,5,u)}lid(r,zb+w,1);
        const o=[];for(let i=0;i<14;i++){const a=i/14*2*Math.PI;o.push(cx+Math.cos(a)*R,cy+Math.sin(a)*R)}c3=1;for(let i=0;i<28;i+=2)wall(o[i],o[i+1],o[(i+2)%28],o[(i+3)%28],zb+w-5,zb+w+h*.12,zb,4,0);dome(o,cx,cy,zb+w+h*.12,Math.min(h*.42,R*m*9),3,5);continue}
      const top=!tile&&k!==3&&h>60?9:0,rise=tile&&quad?Math.round(Math.min(32,Math.sqrt(A)*1.9)):0;Hh=h=Math.max(28,h-rise*.5|0);let u=0;
      for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length;u=wall(r[i],r[i+1],r[j],r[j+1],z0,zb+h+top,zb,0,u%4000)}
      if(rise){const o=r.slice(),e=.75/m;for(let i=0;i<8;i+=2){const p=(i+6)%8,q=(i+2)%8,un=(a,b)=>{const x=r[i]-r[a],y=r[i+1]-r[a+1],l=Math.hypot(x,y)||1;return[x/l,y/l]},A=un(p),B=un(q);o[i]=Math.round(r[i]+(A[0]+B[0])*e);o[i+1]=Math.round(r[i+1]+(A[1]+B[1])*e)}hip(o,zb+h-3,rise+3)}else{lid(r,zb+h,tile?2:1);
        if(!tile&&k!==3&&h>80&&A>110){                   // stair head on flat roofs
          const e=[r[2]-r[0],r[3]-r[1]],l=Math.hypot(...e)||1,x=e[0]/l*1.9/m,y=e[1]/l*1.9/m,q=[cx-x+y,cy-y-x,cx+x+y,cy+y-x,cx+x-y,cy+y+x,cx-x-y,cy-y+x];const H0=Hh;for(let i=0;i<8;i+=2)wall(q[i],q[i+1],q[(i+2)%8],q[(i+3)%8],zb+h,zb+h+26,zb,4,0);lid(q,zb+h+26,1);Hh=H0}}
    }
    for(const f of L.parca||[])for(const r of f.r){      // landmark parts as mapped: minarets, domes, towers
      if(r.length<6)continue;const a=f.a,[cx,cy,ar]=mid(r),[zb,z0]=ground(r),z=a.m||0,cut=gizle&&hid(cx,cy,r),h=Math.max(a.h||30,z+5),rh=Math.min(a.r||0,h-z),top=zb+h-rh,thin=Math.abs(ar)*m*m<45,R=v=>{c0=v>>16&255;c1=v>>8&255;c2=v&255;c3=255};if(cut)continue;
      Hh=h;const wc=a.f?a.f-1:0xddd6c8,rc=a.c?a.c-1:a.k===1||a.k===2?0x8d979c:0xb9b4aa;R(wc);
      if(h-rh>z)for(let i=0;i<r.length;i+=2){const j=(i+2)%r.length;mark(r[i],r[i+1]);wall(r[i],r[i+1],r[j],r[j+1],z?zb+z:z0,top,zb,thin||a.k?4:a.s?5:0,0)}
      R(rc);if(a.k===1&&rh)dome(r,cx,cy,top,rh,3,6);else if(a.k===2&&rh)cone(r,cx,cy,top,top+rh,3);else if(a.k===3&&r.length===8)hip(r,top,rh||25);else lid(r,top,1);
    }
    // trees: jittered grid inside forest and park, kept off buildings and roads
    for(const f of L.yol||[])for(const r of f.r)for(let i=2;i<r.length;i+=2){const d=Math.max(1,Math.ceil(Math.hypot(r[i]-r[i-2],r[i+1]-r[i-1])/18));for(let j=0;j<=d;j++)mark(r[i-2]+(r[i]-r[i-2])*j/d,r[i-1]+(r[i+1]-r[i-1])*j/d)}
    for(const f of L.deniz||[])for(let j=0;j<N;j++)fill(f.r,j,o=>{mask[o]=9});
    const T=[];for(const f of L.yesil||[]){const wood=f.a.g===0,P=wood?.30:.10;
      for(let j=0;j<N;j++)fill(f.r,j,(o,i)=>{if(mask[o])return;const s=rnd(o*31+id);if(s>P)return;mask[o]=1;const x=(i+.1+.8*rnd(o+5))*CU,y=(j+.1+.8*rnd(o+77))*CU;T.push(x,y,g(x,y)*10,(wood?75:55)+rnd(o+9)*45,0,0)})}
    const W=[],WI=[];for(const f of L.deniz||[]){let set=[],holes=[];const flush=()=>{if(!set.length)return;const a=W.length/2;for(const i of earcut(set,holes))WI.push(a+i);for(const v of set)W.push(v);set=[];holes=[]};
      for(const r of f.r){if(r.length<6)continue;if(mid(r)[2]>0)flush();else if(set.length)holes.push(set.length/2);else continue;for(const v of r)set.push(v)}flush()}
    return{w:new Int16Array(W).buffer,wi:new Uint32Array(WI).buffer,e:new Int16Array(edges).buffer,mask:mask.buffer,v:vb.slice(0,n*20),i:I.slice(0,ni).buffer,n,ni,t:new Int16Array(T).buffer};
  }
  return build;
}

function binaKatmani(map,opt){                          // opt.tile(key) -> ArrayBuffer, opt.photo(x,y,size) -> canvas or image
  const rad=Math.PI/180,LAT=41.04,CIRC=40075016.686,Z14=16384,TM=CIRC*Math.cos(LAT*rad)/Z14,UM=TM/4096,EXG=1.5;
  const SZ=opt.shadow||4096,lite=!!opt.phone,Q=opt.level||(()=>({tiles:34,trees:12,fine:3}));let gl,P={},tiles=new Map(),want=[],busy=0,worker=null,build=null,jobs=new Map(),jid=0,sh={},tree,white,dirty=true,clock=0;
  const look={sun:[.4,.4,.7],sunC:[1,1,1],amb:[.6,.65,.75],night:0,maket:0,photo:0,fog:[.8,.85,.9],sea:[.1,.6,.65],shade:[.1,.1,.2,.5]};
  const dems=new Map();
  function dem(x,y){const k=x+'/'+y;let p=dems.get(k);if(!p){p=opt.tile('d/11/'+k).then(async b=>{const o=new Float32Array(512*512);if(!b)return o;const im=await createImageBitmap(new Blob([b]),{colorSpaceConversion:'none',premultiplyAlpha:'none'}),c=document.createElement('canvas');c.width=c.height=512;const q=c.getContext('2d',{willReadFrequently:true});q.drawImage(im,0,0);const d=q.getImageData(0,0,512,512).data;for(let i=0;i<o.length;i++)o[i]=(d[4*i]*256+d[4*i+1]+d[4*i+2]/256-32768)*EXG;return o});dems.set(k,p);if(dems.size>10)dems.delete(dems.keys().next().value)}return p}
  async function patch(x,y){const[a,e,s,d]=await Promise.all([[0,0],[1,0],[0,1],[1,1]].map(([i,j])=>(i&&(x&7)<7)||(j&&(y&7)<7)?null:dem((x>>3)+i,(y>>3)+j)));
    const o=new Float32Array(66*66),X=(x&7)*64,Y=(y&7)*64;for(let j=0;j<66;j++)for(let i=0;i<66;i++){let p=X+i,q=Y+j,t=a;if(p>511){t=q>511?d:e;p-=512}if(q>511){t=t===a||t===e&&p+X<512?s:t===e?d:t;q-=512}t=t||a;o[j*66+i]=t[Math.min(511,q)*512+Math.min(511,p)]}return o}
  const src='const earcut=(()=>{const module={exports:{}},exports=module.exports;'+opt.earcut+';return module.exports.default||module.exports})();const build=('+binaWorker+')();'+(typeof simgeWorker==='function'?simgeWorker+';const simge=simgeWorker(earcut);':'');
  try{worker=new Worker(URL.createObjectURL(new Blob([src+'onmessage=e=>{const[id,...a]=e.data;let r;try{r=typeof a[0]==="string"?simge.yap(...a):build(...a)}catch(x){postMessage([id,null,String(x)]);return}postMessage([id,r],r.t?[r.v,r.i,r.t,r.w,r.wi,r.e,r.mask]:[r.v,r.i.buffer])}'],{type:'text/javascript'})));
    worker.onmessage=e=>{const[id,r,x]=e.data;if(x)console.warn('bina',x);jobs.get(id)?.(r);jobs.delete(id)};worker.onerror=()=>{worker=null;for(const f of jobs.values())f(null);jobs.clear()}}catch{worker=null}
  const run=(...a)=>worker?new Promise(r=>{jobs.set(++jid,r);worker.postMessage([jid,...a],a[1].buffer?[a[1].buffer]:[])}):Promise.resolve().then(()=>{build??=Function(src+'return{build,simge:typeof simge==="object"?simge:null}')();return typeof a[0]==='string'?build.simge.yap(...a):build.build(...a)});

  /* ----- the three Bosphorus bridges and the decks on the Golden Horn; towers and spans at their published sizes ----- */
  const BR=[{a:[29.03027,41.04945],b:[29.03821,41.0418],w:33,deck:78,top:182,ends:[250,250]},{a:[29.05495,41.091],b:[29.06785,41.0916],w:39,deck:78,top:176,ends:[190,200]},
    {a:[29.1045,41.2064],b:[29.119,41.19984],w:58,deck:84,top:335,ends:[330,330],stay:1},
    {a:[28.97215,41.0184],b:[28.9744,41.0216],w:42,deck:7,low:1},{a:[28.9629,41.0232],b:[28.9674,41.0252],w:25,deck:7,low:1},{a:[28.96585,41.0219],b:[28.9676,41.0237],w:13,deck:16,top:72,metro:1,ends:[230,230]}];
  function bridge(q){
    const A=[mx(q.a[0]),my(q.a[1])],B=[mx(q.b[0]),my(q.b[1])],t={x:Math.floor((A[0]+B[0])/2),y:Math.floor((A[1]+B[1])/2),bridge:true},v=[],I=[];const L=Math.hypot(B[0]-A[0],B[1]-A[1])*TM,ux=(B[0]-A[0])*TM/L,uy=(B[1]-A[1])*TM/L;
    const P=(s,o,z)=>[(A[0]-t.x)*4096+(s*ux-o*uy)/UM,(A[1]-t.y)*4096+(s*uy+o*ux)/UM,z];                  // s along, o across, z up
    const quad=(a,b,c,d,col)=>{const e=(p,q)=>[(q[0]-p[0])*UM,(q[1]-p[1])*UM,q[2]-p[2]],x=e(a,b),y=e(a,d),n=[x[1]*y[2]-x[2]*y[1],x[2]*y[0]-x[0]*y[2],x[0]*y[1]-x[1]*y[0]],l=Math.hypot(...n)||1,k=v.length;for(const p of[a,b,c,d])v.push([p,n.map(c=>c/l),col]);I.push(k,k+1,k+2,k,k+2,k+3)};
    const box=(s0,s1,o0,o1,z0,z1,Z0,Z1,c)=>{const p=(s,o,z)=>P(s,o,z);Z0??=z0;Z1??=z1;quad(p(s0,o0,z1),p(s1,o0,Z1),p(s1,o1,Z1),p(s0,o1,z1),c[0]);quad(p(s0,o0,z0),p(s1,o0,Z0),p(s1,o0,Z1),p(s0,o0,z1),c[1]);quad(p(s0,o1,z0),p(s1,o1,Z0),p(s1,o1,Z1),p(s0,o1,z1),c[1]);quad(p(s0,o0,z0),p(s0,o1,z0),p(s0,o1,z1),p(s0,o0,z1),c[1]);quad(p(s1,o0,Z0),p(s1,o1,Z0),p(s1,o1,Z1),p(s1,o0,Z1),c[1]);quad(p(s0,o0,z0),p(s1,o0,Z0),p(s1,o1,Z0),p(s0,o1,z0),c[1])};
    const asphalt=[[92,92,94],[176,178,180]],steel=[[205,207,208],[205,207,208]],h=q.w/2,line=(a,b,r,c)=>{quad([a[0],a[1],a[2]-r],[b[0],b[1],b[2]-r],[b[0],b[1],b[2]+r],[a[0],a[1],a[2]+r],c);const o=r/UM;quad([a[0]+uy*o,a[1]-ux*o,a[2]],[b[0]+uy*o,b[1]-ux*o,b[2]],[b[0]-uy*o,b[1]+ux*o,b[2]],[a[0]-uy*o,a[1]+ux*o,a[2]],c)};
    const lanes=(s0,s1,z)=>{for(let s=s0;s<s1;s+=14)for(const o of[-h*.62,-h*.34,h*.34,h*.62])quad(P(s,o-.2,z(s)),P(s+6,o-.2,z(s+6)),P(s+6,o+.2,z(s+6)),P(s,o+.2,z(s)),[235,235,235]);quad(P(s0,-.6,z(s0)),P(s1,-.6,z(s1)),P(s1,.6,z(s1)),P(s0,.6,z(s0)),[200,200,196])};
    const D=q.deck;
    if(q.low){box(-20,L+20,-h,h,D-3,D,null,null,asphalt);lanes(-20,L+20,()=>D+.15);for(let s=20;s<L-10;s+=28)box(s,s+4,-h*.8,h*.8,-2,D-3,null,null,steel)}
    else{const e=q.ends,za=q.ga??D,zb=q.gb??D,cam=s=>D+4*(1-(2*s/L-1)**2);for(let i=0;i<16;i++){const a=L*i/16,b=L*(i+1)/16;box(a,b,-h,h,cam(a)-3.2,cam(a),cam(b)-3.2,cam(b),asphalt);lanes(a,b,s=>cam(a)+(cam(b)-cam(a))*(s-a)/(b-a)+.2)}
      box(-e[0],0,-h,h,za-3.2,za,D-3.2,D,asphalt);box(L,L+e[1],-h,h,D-3.2,D,zb-3.2,zb,asphalt);
      for(let k=1;k<5;k++)for(const o of[-h*.6,h*.6]){box(-e[0]*k/5,-e[0]*k/5+5,o-2.5,o+2.5,-5,D+(za-D)*k/5-3,null,null,steel);box(L+e[1]*k/5,L+e[1]*k/5+5,o-2.5,o+2.5,-5,D+(zb-D)*k/5-3,null,null,steel)}
      const T=q.top,w=q.stay?5:3.4;for(const s of[0,L])for(const g of[-1,1]){const lean=q.stay?h*.55:0,seg=10;for(let k=0;k<seg;k++){const z=k/seg*T,Z=(k+1)/seg*T,o=g*(h+2-lean*k/seg),O_=g*(h+2-lean*(k+1)/seg);const c=steel[0];for(const[a,b]of[[-w,w]]){quad(P(s+a,o-w*.7,z),P(s+b,o-w*.7,z),P(s+b,O_-w*.7,Z),P(s+a,O_-w*.7,Z),c);quad(P(s+a,o+w*.7,z),P(s+b,o+w*.7,z),P(s+b,O_+w*.7,Z),P(s+a,O_+w*.7,Z),c);quad(P(s+a,o-w*.7,z),P(s+a,o+w*.7,z),P(s+a,O_+w*.7,Z),P(s+a,O_-w*.7,Z),c);quad(P(s+b,o-w*.7,z),P(s+b,o+w*.7,z),P(s+b,O_+w*.7,Z),P(s+b,O_-w*.7,Z),c)}}}
      if(!q.metro)for(const s of[0,L])for(const f of q.stay?[.985]:[.99,.55]){const o=h+2-(q.stay?h*.55*f:0);box(s-w*.8,s+w*.8,-o,o,T*f-4,T*f,null,null,steel)}
      const cb=[214,216,217];for(const g of[-h-1,h+1]){const sag=x=>D+7+(T-D-9)*(2*x/L-1)**2,o=q.stay?g*.45:g;
        if(!q.metro){for(let i=0;i<40;i++)line(P(L*i/40,o,sag(L*i/40)),P(L*(i+1)/40,o,sag(L*(i+1)/40)),q.stay?.55:.75,cb);line(P(-e[0],o,za+2),P(0,o,T-2),.7,cb);line(P(L,o,T-2),P(L+e[1],o,zb+2),.7,cb);
          for(let s=18;s<L-10;s+=18)if(!q.stay||Math.abs(s-L/2)<L*.24)line(P(s,o,cam(s)),P(s+.4,o,sag(s)),.16,cb)}
        if(q.stay||q.metro)for(let k=1;k<=(q.metro?9:20);k++)for(const[s,d]of[[0,1],[0,-1],[L,-1],[L,1]]){const reach=(d>0)===(s===0)?L*(q.metro?.46:.36):(s?e[1]:e[0])*.96,x=s+d*reach*k/(q.metro?9:20);line(P(s,g*(q.stay?.5:.9),T*(.72+.25*k/(q.metro?9:20))),P(x,g*.95,x>=0&&x<=L?cam(x):D),.2,cb)}}}
    const b=new ArrayBuffer(v.length*20),S=new Int16Array(b),N=new Int8Array(b),C=new Uint8Array(b);v.forEach(([p,n,c],i)=>{S[i*10]=p[0];S[i*10+1]=p[1];S[i*10+2]=p[2]*10;S[i*10+3]=10;for(let k=0;k<3;k++){N[i*20+8+k]=n[k]*127;C[i*20+16+k]=c[k]}N[i*20+11]=4;C[i*20+19]=255;new Uint16Array(b)[i*10+7]=100});
    t.n=I.length;t.vb=buf(gl.ARRAY_BUFFER,b);t.vao=gl.createVertexArray();gl.bindVertexArray(t.vao);gl.bindBuffer(gl.ARRAY_BUFFER,t.vb);t.ib=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint32Array(I));attrs();gl.bindVertexArray(null);t.at=[(A[0]+B[0])/2,(A[1]+B[1])/2];return t}
  /* ----- a hundred landmarks modelled in simge.js ----- */
  const marks=[],hides=new Map(),clears=new Map();
  function plan(){
    for(const[id,v]of Object.entries(opt.simge||{})){const[lng,lat,rot]=v.k,m=CIRC*Math.cos(lat*rad)/Z14,c=Math.cos(rot*rad),s=Math.sin(rot*rad),X=mx(lng),Y=my(lat),at=(x,y)=>[X+(x*c+y*s)/m,Y+(x*s-y*c)/m];
      const L={id,v,X,Y,m,at,tx:Math.floor(X),ty:Math.floor(Y),key:Math.floor(X)+'/'+Math.floor(Y),us:.02};marks.push(L);
      const put=(map,w)=>{const xs=w.map(p=>p[0]),ys=w.map(p=>p[1]);for(let i=Math.floor(Math.min(...xs));i<=Math.max(...xs);i++)for(let j=Math.floor(Math.min(...ys));j<=Math.max(...ys);j++){const k=i+'/'+j;if(!map.has(k))map.set(k,[]);map.get(k).push(w.flatMap(p=>[(p[0]-i)*4096,(p[1]-j)*4096]))}};
      for(const g of v.g){const w=[];for(let i=0;i<g.length;i+=2)w.push(at(g[i],g[i+1]));put(hides,w)}
      const[x0,y0,x1,y1]=v.b,e=7;if(Math.max(x1-x0,y1-y0)<42)put(clears,[at(x0-e,y0-e),at(x1+e,y0-e),at(x1+e,y1+e),at(x0-e,y1+e)]);   // no trees right in front of the small ones
    }
  }
  async function raise(L){                               // ground under the model, then its mesh
    L.q=true;making++;try{const P=new Map(),[x0,y0,x1,y1]=L.v.b,n=33,s=Math.max(x1-x0,y1-y0,8)*1.06/(n-1),gx=(x0+x1)/2-s*(n-1)/2,gy=(y0+y1)/2-s*(n-1)/2,z=new Float32Array(n*n),inn=[];
      const need=new Set();for(const[i,j]of[[0,0],[n-1,0],[0,n-1],[n-1,n-1]]){const p=L.at(gx+i*s,gy+j*s);need.add(Math.floor(p[0])+'/'+Math.floor(p[1]))}await Promise.all([...need].map(async k=>P.set(k,await patch(...k.split('/').map(Number)))));
      for(let j=0;j<n;j++)for(let i=0;i<n;i++){const x=gx+i*s,y=gy+j*s,p=L.at(x,y),d=P.get(Math.floor(p[0])+'/'+Math.floor(p[1]));if(!d)continue;const u=(p[0]%1)*64,v=(p[1]%1)*64,a=u|0,b=v|0,f=u-a,e=v-b,o=b*66+a;z[j*n+i]=(d[o]*(1-f)+d[o+1]*f)*(1-e)+(d[o+66]*(1-f)+d[o+67]*f)*e;if(x>=x0-1&&x<=x1+1&&y>=y0-1&&y<=y1+1)inn.push(z[j*n+i])}
      inn.sort((a,b)=>a-b);const w=L.v.z;L.z0=w==='deniz'?1.2:w==='max'?inn.at(-1)+1:w==='ort'?inn[inn.length>>1]:(L.v.t==='c'&&!L.v.u?Math.min(inn.at(-1)+.3,inn[Math.floor(inn.length*.06)]+11):Math.min(inn[Math.floor(inn.length*.72)],inn[Math.floor(inn.length*.06)]+(L.v.u||4)))||0;   // mosques stand on a terrace, so the ground never covers the courtyard
        for(let i=0;i<z.length;i++)z[i]-=L.z0;
      const r=await run(L.id,{rot:L.v.k[2],P:L.v.P,e:L.v.e,g:{x:gx,y:gy,s,n,z}});if(!r||!gl){L.bad=true;return}
      L.n=r.n;L.vb=buf(gl.ARRAY_BUFFER,r.v);L.vao=gl.createVertexArray();gl.bindVertexArray(L.vao);gl.bindBuffer(gl.ARRAY_BUFFER,L.vb);L.ib=buf(gl.ELEMENT_ARRAY_BUFFER,r.i);attrs();gl.bindVertexArray(null);L.ok=true;dirty=true;map.triggerRepaint()}
    catch(e){console.warn('simge',L.id,e);L.bad=true}finally{making--;L.q=false;stand()}}
  let making=0,shown=[];
  function stand(){                                      // models of the loaded tiles, and tall towers further off
    if(!marks.length||!gl)return;const far=lite?4:6.5,on=new Set(want.filter(t=>t.ok).map(t=>t.x+'/'+t.y)),c=map.getCenter(),x=mx(c.lng),y=my(c.lat),b=map.getBearing()*rad;
    shown=marks.filter(L=>{const dx=L.X-x,dy=L.Y-y;L.d=Math.hypot(dx,dy);return on.has(L.key)||want.length&&L.v.h>95&&L.d<far&&dx*Math.sin(b)-dy*Math.cos(b)>-.6}).sort((p,q)=>p.d-q.d);
    for(const L of shown){L.use=clock;if(making>1)break;if(!L.ok&&!L.bad&&!L.q)raise(L)}
    const up=marks.filter(L=>L.ok),max=lite?46:100;if(up.length>max)for(const L of up.sort((p,q)=>p.use-q.use).slice(0,up.length-max))if(!shown.includes(L)){gl.deleteVertexArray(L.vao);gl.deleteBuffer(L.vb);gl.deleteBuffer(L.ib);L.ok=false}
  }
  const slide=L=>{const t=tiles.get(L.key);return t?[(t.sx||0)/4096,(t.sy||0)/4096]:[0,0]};
  const attrs=()=>[[4,gl.SHORT,0],[4,gl.BYTE,8],[2,gl.UNSIGNED_SHORT,12],[4,gl.UNSIGNED_BYTE,16]].forEach(([n,ty,o],i)=>{gl.enableVertexAttribArray(i);gl.vertexAttribPointer(i,n,ty,false,20,o);gl.vertexAttribDivisor(i,0)});
  let bridges=[];
  async function span(){                                 // deck ends meet the exaggerated ground
    const g=async(x,y)=>{const d=await patch(Math.floor(x),Math.floor(y));return d[Math.floor((y%1)*64)*66+Math.floor((x%1)*64)]};
    for(const q of BR){if(q.ends){const A=[mx(q.a[0]),my(q.a[1])],B=[mx(q.b[0]),my(q.b[1])],l=Math.hypot(B[0]-A[0],B[1]-A[1])*TM,u=[(B[0]-A[0])/l,(B[1]-A[1])/l];q.ga=Math.max(q.deck*.5,await g(A[0]-u[0]*q.ends[0],A[1]-u[1]*q.ends[0])+1.5);q.gb=Math.max(q.deck*.5,await g(B[0]+u[0]*q.ends[1],B[1]+u[1]*q.ends[1])+1.5)}if(gl)bridges.push(bridge(q))}
    dirty=true;map.triggerRepaint()}

  /* ----- shaders ----- */
  const HEAD='#version 300 es\nprecision highp float;precision highp int;\n';
  const FR=`uniform vec3 uSun,uSunC,uAmb,uFog;uniform vec3 uCam;uniform float uNight,uMaket,uPhoto,uDist,uTx;uniform highp sampler2DShadow uSh;
in vec3 vW;in vec3 vL;in float vD;out vec4 o;
float shadow(vec3 n){vec3 p=vL;float e=max(abs(p.x-.5),abs(p.y-.5))*2.;if(e>.99||p.z>1.)return 1.;p.z-=.0009;float s=0.,t=uTx,a=6.283*fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5);mat2 m=mat2(cos(a),sin(a),-sin(a),cos(a));
 const vec2 K[8]=vec2[8](vec2(-.33,-.94),vec2(.95,-.27),vec2(-.89,.33),vec2(.26,.85),vec2(-.45,-.22),vec2(.42,-.48),vec2(.55,.42),vec2(-.24,.52));
 for(int i=0;i<8;i++)s+=texture(uSh,p+vec3(m*K[i]*t*1.7,0));return mix(s*.125,1.,smoothstep(.85,.99,e));}
vec3 fog(vec3 c){return mix(c,uFog,smoothstep(1.6,5.5,vD/uDist)*.86);}
vec3 grade(vec3 c){c=max(c,0.);c=c*1.10/(1.+.16*c);return mix(vec3(dot(c,vec3(.3,.55,.15))),c,1.0);}
vec3 light(vec3 c,vec3 n,float s){return c*(uAmb*(.72+.28*n.z)+uSunC*max(dot(n,uSun),0.)*s);}
float h1(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
`;
  const VS=`uniform mat4 uM,uLM;uniform vec3 uO;uniform float uS;out vec3 vW;out vec3 vL;out float vD;
void put(vec3 p,vec3 n){gl_Position=uM*vec4(p,1.);vW=p*vec3(uS,uS,1.)+uO;vL=(uLM*vec4(vW+n*.35,1.)).xyz*.5+.5;vD=gl_Position.w;}
`;
  const SRC={
  bina:[HEAD+VS+`layout(location=0)in vec4 a;layout(location=1)in vec4 n;layout(location=2)in vec2 w;layout(location=3)in vec4 c;uniform float uZ;out vec3 vN;out vec2 vU;out vec2 vP;flat out vec4 vC;flat out float vK,vH;
void main(){vN=n.xyz/127.;vU=w*.1;vP=a.xy/4096.;vC=c;vK=n.w;vH=a.w*.1;put(vec3(a.xy,a.z*uZ),vN);}`,
  HEAD+FR+`in vec3 vN;in vec2 vU;in vec2 vP;flat in vec4 vC;flat in float vK,vH;uniform sampler2D uT;
vec3 pal(float s){vec3 a[10]=vec3[10](vec3(.93,.89,.80),vec3(.90,.83,.70),vec3(.95,.94,.91),vec3(.84,.72,.60),vec3(.88,.80,.76),vec3(.78,.77,.75),vec3(.93,.86,.74),vec3(.80,.64,.53),vec3(.87,.88,.86),vec3(.74,.76,.78));return a[int(s*9.99)];}
uniform vec2 uOff;void main(){vec3 n=normalize(vN);if(dot(n,uCam-vW)<0.)n=-n;bool own=vC.w>250.;float s=own?.42:vC.x/255.;vec3 e=vec3(0),c;
 vec3 ph=own?vec3(.6):texture(uT,vC.yz/256.+uOff).rgb;float sh=shadow(n);
 if(vK<.5||vK>3.5){                                  // walls
  c=own?vC.rgb/255.:mix(pal(s),pal(s)*(.55+ph),.45);
  bool holy=vK>4.5;if(holy)c=mix(vec3(.80,.77,.70),c,.35);
  if((vK<.5||holy)&&vU.y<vH+.04){
   float fl=max(1.,floor(vH/(holy?6.2:3.05)+.4)),fh=vH/fl,y=vU.y/fh,bw=holy?4.6:vH>42.?1.7:2.5+fract(s*17.)*1.1,x=vU.x/bw;vec2 id=floor(vec2(x,y)),q=vec2(fract(x),fract(y)),d=max(fwidth(vec2(x,y)),1e-4);
   float fade=1.-smoothstep(.35,.9,max(d.x,d.y)),st=fract(s*7.3);vec2 lo,hi;
   if(holy){lo=vec2(.36,.22);hi=vec2(.64,.76);}
   else if(vC.w>1.5&&!own){lo=vec2(.06,.62);hi=vec2(.94,.86);}                                       // halls: strip of high windows
   else if(vH>42.){lo=vec2(.05,.12);hi=vec2(.95,.93);}                                            // towers: curtain wall
   else if(st<.4){lo=vec2(.24,.28);hi=vec2(.76,.78);}
   else if(st<.75){lo=vec2(.14,.24);hi=vec2(.86,.80);}
   else{lo=vec2(.30,.18);hi=vec2(.72,.82);}
   if(!holy&&id.y<.5&&vH>9.&&vC.w<.5){lo=vec2(.05,.06);hi=vec2(.95,.78);}                                // shop floor
   vec2 a1=smoothstep(lo-d,lo+d,q)*(1.-smoothstep(hi-d,hi+d,q));float w=a1.x*a1.y,av=(hi.x-lo.x)*(hi.y-lo.y);w=mix(av,w,fade);
   float slab=(1.-smoothstep(.0,.07+d.y,q.y))*fade;c*=1.-.13*slab*float(vC.w<.5&&vH>9.);
   if(!holy&&st>.4&&st<.75&&vH>9.&&vH<42.)c*=1.-.16*fade*smoothstep(.80,.84,q.y);                        // balcony underside
   float r=h1(id+s*91.);vec3 cam=mix(vec3(.17,.21,.26),uFog*.62,.25+.35*r+.25*(1.-abs(n.x)));if(vH>42.)cam=mix(cam,uFog*vec3(.6,.75,.85),.4);
   if(uMaket>.5)cam=vec3(.80,.78,.78);
   c=mix(c,cam,w*.88);
   float on=mix(.34,step(.64,r),fade);e=mix(vec3(1.,.72,.36),vec3(1.,.90,.72),fract(r*13.))*w*on*uNight*1.05;
  }
  c*=mix(.72,1.,smoothstep(0.,5.,vU.y));                    // darker at street level
 }else if(vK<1.5){c=own?vC.rgb/255.:mix(mix(vec3(.70,.67,.63),vec3(.82,.80,.77),fract(s*5.)),ph,.35);}
 else if(vK<2.5){                                            // clay tiles
  float t=fract(s*3.7);c=mix(vec3(.58,.34,.25),vec3(.72,.50,.38),t);c=mix(c,c*(.45+ph*1.2),.6);c=mix(c,vec3(.60,.56,.52),step(.86,fract(s*11.))*.7);float d=fwidth(vW.z/.21),k=fract(vW.z/.21);c*=1.-.16*(1.-smoothstep(.2,.8,d))*smoothstep(.62,.95,k);
 }else c=own?vC.rgb/255.:vec3(.52,.56,.58);                  // lead
 if(vK>.5&&vK<2.5&&!own&&uPhoto>.5){c=texture(uT,vP+uOff).rgb;c=mix(c,c*c*1.5+.02,.25)*1.16;sh=mix(1.,sh,.6);}
 if(uMaket>.5)c=vec3(.97,.96,.95)*(vK<.5?mix(.9,1.,c.r):1.);
 o=vec4(fog(grade(light(c,n,sh))+e),1.);}`],
  simge:[HEAD+VS+`layout(location=0)in vec4 a;layout(location=1)in vec4 n;layout(location=2)in vec2 w;layout(location=3)in vec4 c;uniform float uZ;out vec3 vN;out vec2 vU;flat out vec4 vC;flat out float vK,vH;
void main(){vN=n.xyz/127.;vU=w;vC=c/255.;vK=n.w;vH=a.w;put(vec3(a.xy,a.z*uZ),vN);}`,
  HEAD+FR+`in vec3 vN;in vec2 vU;flat in vec4 vC;flat in float vK,vH;uniform vec3 uO;
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h1(i),h1(i+vec2(1,0)),f.x),mix(h1(i+vec2(0,1)),h1(i+1.),f.x),f.y);}
vec3 sky(vec3 r){vec3 z=mix(uFog*vec3(.42,.62,.86),uFog*vec3(.35,.4,.6),uNight);return mix(uFog*1.02,z,pow(clamp(r.z,0.,1.),.5))*mix(.55,1.,smoothstep(-.25,.05,r.z));}
float open(float t,vec2 p,float hw,float A){                 // distance to the edge of an opening, in storey heights; p.x from the middle of the bay, p.y from its floor
 float x=abs(p.x),lo=.20,hi=.80;
 if(t<.5){lo=.22;hi=.76;}else if(t<2.5){lo=.18;hi=.86;}else if(t<3.5){lo=.08;hi=.92;}else if(t<5.5){lo=-.2;hi=.93;}else if(t<6.5)return length(vec2(x,p.y-.5))-min(hw,.42);
 else if(t<7.5){float c=hw*2./3.;x=abs(mod(x+c*.5,c)-c*.5);x=p.x>hw||p.x<-hw?9.:x;float s=.62;hw=c*.40;return p.y>s?length(vec2(x,p.y-s))-hw:max(x-hw,.14-p.y);}
 else if(t<8.5){lo=.18;hi=.70;}else if(t<9.5){lo=.30;hi=.78;hw=A;}else if(t<10.5){lo=.05;hi=.96;}else if(t<11.5){lo=.12;hi=.86;}
 else if(t<12.5){x=abs(x-hw*.52);hw*=.44;lo=.16;hi=.84;float s=hi-hw;return p.y>s?length(vec2(x,p.y-s))-hw:max(x-hw,lo-p.y);}
 else if(t<13.5){lo=.08;hi=.92;}else if(t<14.5){lo=-.2;hi=.80;}else{lo=-.2;hi=.92;}
 if(t>2.5&&t<3.5){float a=max(x-hw,abs(p.y-.26)-.17),s=.74;float q=.4*hw,b=p.y>s?length(vec2(x+q,p.y-s))-hw-q:max(x-hw,.56-p.y);return min(a,b);}
 bool ro=t>.5&&t<1.5||t>3.5&&t<4.5||t>14.5,po=t>1.5&&t<2.5||t>4.5&&t<5.5;
 if(ro){float s=hi-hw;return p.y>s?length(vec2(x,p.y-s))-hw:max(x-hw,lo-p.y);}
 if(po){float q=.45*hw,s=hi-hw*1.38;return p.y>s?length(vec2(x+q,p.y-s))-hw-q:max(x-hw,lo-p.y);}
 return max(x-hw,abs(p.y-(lo+hi)*.5)-(hi-lo)*.5);}
void main(){vec3 n=normalize(vN),V=normalize(uCam-vW);if(dot(n,V)<0.)n=-n;vec3 c=vC.rgb,e=vec3(0);float zl=vW.z-uO.z,sh=shadow(n),hz=dot(vW.xy,vec2(-n.y,n.x)),lit=step(.998,vC.w),K=vK,fw=fwidth(zl)+fwidth(hz)*.5;
 bool fac=K>11.5&&K<14.5,mas=K>5.5&&K<6.5||K>11.5&&K<12.5,alm=K>6.5&&K<7.5||K>13.5&&K<14.5;vec3 R=reflect(-V,n);float up=step(.8,abs(n.z)),spec=0.;
 if(mas||alm||K<4.5||K>12.5&&K<13.5)c*=.90+.16*ns(vec2(hz*.13,zl*.09))+.05*ns(vec2(hz*.9,zl*.5));
 if(mas&&up<.5){float ro=zl/.62,f=1.-smoothstep(.12,.5,fwidth(ro)),b=hz/1.25+.5*mod(floor(ro),2.);c*=1.+(h1(floor(vec2(b,ro)))-.5)*.16*f;float j=min(min(fract(ro),1.-fract(ro))*.62,min(fract(b),1.-fract(b))*1.25);c*=1.-.13*f*(1.-smoothstep(.015,.05,j));}
 if(alm&&up<.5){float q=fract(zl/1.5),d=fwidth(zl/1.5);float b=smoothstep(.52-d,.52+d,q)*(1.-smoothstep(1.-d,1.,q));b=mix(.46,b,1.-smoothstep(.3,.8,d));float w=fract(zl/.19),f=1.-smoothstep(.25,.8,fwidth(zl/.19));c=mix(c,mix(c,vec3(.62,.40,.31),.72)*(1.-.18*f*step(.75,w)),b);}
 if(K>7.5&&K<8.5){float t=zl/.30,f=1.-smoothstep(.2,.8,fwidth(t)),q=hz/.36,g=1.-smoothstep(.2,.8,fwidth(q));c*=(.88+.24*ns(vW.xy*.22))*(1.-.20*f*smoothstep(.6,.95,fract(t)))*(1.-.16*g*smoothstep(.55,.95,abs(fract(q)-.5)*2.))*(.95+.10*h1(floor(vec2(q,t)))*f);}
 if(K>8.5&&K<9.5){float u=vU.x/50.,d=fwidth(u),f=1.-smoothstep(.12,.45,d);c*=.93+.12*ns(vW.xy*.35+zl*.2);c*=1.+f*(.16*(1.-smoothstep(.0,.07+d,abs(fract(u)-.5)))-.05);spec=.22;}
 if(K>9.5&&K<10.5){                                          // curtain wall
  float bw=mod(vH,128.)*.1,fh=floor(vH/128.)*.1;vec2 p=vec2(hz/bw,zl/fh),d=max(fwidth(p),1e-4),q=fract(p),id=floor(p);float f=1.-smoothstep(.3,.9,max(d.x,d.y));if(up>.5){c*=.8;}else{
  vec3 r=normalize(R+vec3((h1(id)-.5)*.05,(h1(id+7.)-.5)*.05,0.)*f);float F=.16+.84*pow(1.-max(dot(n,V),0.),4.);vec3 g=mix(c*(uAmb*.62+uSunC*max(dot(n,uSun),0.)*.40*sh),sky(r),clamp(F*.9,.22,.85));g+=uSunC*pow(max(dot(r,uSun),0.),140.)*1.4*sh*(1.-uNight);
  float m=max(1.-smoothstep(.03,.03+d.x*1.2,min(q.x,1.-q.x)),0.),s=1.-smoothstep(.20,.20+d.y*1.2,q.y);float md=mix(.09,m,f),sd=mix(.22,s,f);vec3 al=c*.55+.16;g=mix(g,al*(uAmb*.8+uSunC*max(dot(n,uSun),0.)*.6*sh),clamp(md*.55+sd*.30,0.,.8));
  float on=mix(.30,step(.66,h1(id+3.)),f)*(1.-sd);g+=mix(vec3(1.,.76,.42),vec3(.92,.94,1.),h1(id+11.))*on*uNight*.75;if(uMaket>.5)g=light(vec3(.93),n,sh)*(1.-.10*sd);o=vec4(fog(grade(g)),1.);return;}
 }
 if(K>10.5&&K<11.5){c*=.6;}
 if(K>14.5&&K<15.5){spec=.9;c*=1.1;}
 if(K>15.5)c*=.82+.30*ns(vW.xy*1.4)+.12*step(.5,fract(vW.x*.09));
 if(fac){float t=floor(vH/2048.+.001),r=vH-t*2048.,fr=floor(r/128.)/15.,A=mod(r,128.)/24.;vec2 p=vec2(vU.x/50.,vU.y/1000.);float id=floor(p.x);vec2 q=vec2((fract(p.x)-.5)*A,p.y);float hw=fr*A*.5,w=open(t,q,hw,A);if(t<5.5&&t>.5||t>14.)w=open(t,q,min(hw,t>3.5&&t<5.5?.62:.40),A);
  float d=max(fwidth(q.x)+fwidth(q.y),1e-4)*.7,f=1.-smoothstep(.10,.35,d),g=1.-smoothstep(-d,d,w);float av=fr*(t>8.5&&t<10.5?.85:.52);g=mix(av,g,f);
  bool arc=t>3.5&&t<5.5,bl=t>14.5;float fm=f*(smoothstep(-d,d,w)-smoothstep(.035,.035+d,w));c*=1.+(bl||t>8.5&&t<10.5?0.:.13)*fm;
  if(t>7.5&&t<8.5){float y=abs(q.y-.79)-.025,x=abs(q.x)-hw*1.3;c=mix(c,c*1.16,f*(1.-smoothstep(-d,d,max(x,y))));c*=1.-.25*f*(1.-smoothstep(-d,d,max(x,abs(q.y-.745)-.02)));}
  float top=smoothstep(-.10,-.0,w);vec3 gl=mix(vec3(.10,.12,.14),sky(R)*.75,.18+.55*pow(1.-max(dot(n,V),0.),3.));
  if(t<10.5&&!arc){float mx=1.-smoothstep(.008,.008+d,abs(q.x)),my=1.-smoothstep(.008,.008+d,abs(q.y-.5));gl=mix(gl,c*.75,.55*f*max(mx,my));}
  if(t>10.5&&t<11.5){vec2 z=fract(q*22.);gl=mix(gl,c*.8,f*step(.35,max(abs(z.x-.5),abs(z.y-.5))*2.-.2));}
  if(arc)gl=c*(.26+.20*(1.-p.y));if(bl)gl=c*.80;if(t>13.5&&t<14.5)gl=vec3(.26,.17,.10);
  gl*=1.-.45*top*f;if(uMaket>.5)gl=vec3(.74,.73,.73);
  vec3 wall=c;if(uMaket>.5)wall=vec3(.97,.96,.95);c=mix(wall,gl,g*(bl?.8:.94));
  float hh=h1(vec2(id+floor(n.x*3.)*7.,vH*.13+floor(vC.r*31.)));float on=mix(.5,step(.42,hh),f);if(arc)on=.55;if(bl)on=0.;e=vec3(1.,.70,.34)*g*on*uNight*(arc?.55:.95);
 }else if(uMaket>.5)c=K>9.5&&K<11.5?vec3(.80):vec3(.97,.96,.95);
 vec3 l=c*(uAmb*vec3(1.05,1.,.94)*(.70+.26*n.z+.15*dot(n.xy,vec2(.6,-.8)))+uSunC*max(dot(n,uSun),0.)*sh);if(spec>0.&&uMaket<.5){float F=pow(1.-max(dot(n,V),0.),3.);l=mix(l,sky(R),spec*(.25+.6*F));l+=uSunC*c*pow(max(dot(R,uSun),0.),24.)*spec*1.6*sh*(1.-uNight);}
 l*=mix(.80,1.,smoothstep(-1.,4.,zl)*(1.-up)+up);
 e+=lit*c*vec3(1.,.70,.38)*uNight*(K>7.5&&K<9.5?.30:.62)*(.55+.45*(1.-abs(n.z)))*mix(1.,.55,smoothstep(0.,60.,zl))*.9;
 o=vec4(fog(grade(l)+e),1.);}`],
  agac:[HEAD+VS+`layout(location=0)in vec3 a;layout(location=1)in vec4 t;layout(location=2)in vec4 c;out vec3 vN;out float vR;out vec4 vC;out vec3 vA;
void main(){vC=c/255.;float r=t.w*.05;vR=fract(t.x*.137+t.y*.071);float q=vR*6.283,l=1.+.16*sin(a.x*4.1+q)*cos(a.y*3.7-q*2.)+.12*sin(a.z*5.3+q*3.);vec3 b=a*l;b.xy=mat2(cos(q),sin(q),-sin(q),cos(q))*b.xy;vN=normalize(b*vec3(1,1,1.1));vA=b*r+vR*31.;put(vec3(t.xy+b.xy*r/uS,t.z*.1+r*(1.15+.35*vR)+b.z*r*(1.05+.35*vR)),vN);}`,
  HEAD+FR+`in vec3 vN;in float vR;in vec4 vC;in vec3 vA;void main(){vec3 n=normalize(vN);float lf=(sin(vA.x*3.1+sin(vA.y*2.3))*sin(vA.y*3.7+sin(vA.z*2.9))*sin(vA.z*3.3+sin(vA.x*2.7)))*(1.-smoothstep(.2,1.,fwidth(vA.x)+fwidth(vA.y)));n=normalize(n+lf*.55);vec3 c=mix(vec3(.15,.26,.12),vec3(.28,.37,.17),vR);vec3 pc=vC.rgb;pc=mix(vec3(dot(pc,vec3(.34,.5,.16))),pc,.62)*vec3(1.12,1.10,.92)+.02;c=mix(c,pc,vC.a*.8)*(.96+.22*lf);if(uMaket>.5)c=vec3(.80,.86,.73);c*=.62+.38*smoothstep(-.8,.6,n.z);o=vec4(fog(grade(c*(uAmb*.12+uSunC*.10)+light(c,n,.35+.65*shadow(n)))),1.);}`],
  zemin:[HEAD+VS+`layout(location=0)in vec3 a;void main(){put(vec3(a.xy,a.z*.1+.4),vec3(0));gl_Position.z-=gl_Position.w*.0004;}`,
  HEAD+FR+`uniform vec4 uC;void main(){float k=(1.-shadow(vec3(0,0,1)))*uC.a*(1.-smoothstep(1.6,4.5,vD/uDist));o=vec4(uC.rgb*k,k);}`],
  su:[HEAD+VS+`layout(location=0)in vec2 a;uniform vec2 uB;out vec2 vP,vB;void main(){vP=a;vB=a*uS+uB;put(vec3(a,.35),vec3(0));gl_Position.z-=gl_Position.w*.0004;}`,
  HEAD+FR+`in vec2 vP,vB;uniform vec3 uDeep;uniform vec4 uBr[6];
float hs(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x*7.);}
vec3 ns(vec2 p){vec2 i=floor(p),f=fract(p),u=f*f*(3.-2.*f),d=6.*f*(1.-f);float a=hs(i),b=hs(i+vec2(1,0)),c=hs(i+vec2(0,1)),e=hs(i+1.);return vec3(a+(b-a)*u.x+(c-a)*u.y+(a-b-c+e)*u.x*u.y,d*(vec2(b-a,c-a)+(a-b-c+e)*u.yx));}
void main(){if(vP.x<0.||vP.y<0.||vP.x>4096.||vP.y>4096.)discard;
 if(uMaket>.5){float k=1e9;for(int i=0;i<6;i++){vec2 a=uBr[i].xy,b=uBr[i].zw-a,q=vW.xy-a;k=min(k,length(q-b*clamp(dot(q,b)/dot(b,b),0.,1.)));}if(k>48.)discard;o=vec4(uDeep,1.);return;}   // plain sea over the flat road line under a bridge
vec3 V=uCam-vW;float D=length(V);V/=D;vec2 g=vec2(0);float A=1.,px=D*.0012/max(V.z,.12);
 mat2 r=mat2(.8,.6,-.6,.8);vec2 p=vB/46.;float w=46.;for(int i=0;i<6;i++){g+=ns(p).yz*A*(1.-smoothstep(.15,.6,px/w));p=r*p*2.07;w/=2.07;A*=.92;}
 float far=ns(vB/700.+3.).x*.6+ns(vB/2100.).x*.4;vec3 N=normalize(vec3(-g*(.055+.04*far),1.)),R=reflect(-V,N);R.z=abs(R.z);
 float F=.02+.98*pow(1.-max(dot(N,V),0.),5.);vec3 zen=mix(uFog*vec3(.42,.62,.86),uFog*vec3(.35,.4,.6),uNight),sky=mix(uFog*1.02,zen,pow(R.z,.45));
 float sh=shadow(vec3(0,0,1));vec3 c=uDeep*(.72+.5*far)*(uAmb*.75+uSunC*max(uSun.z,0.)*1.1*(.45+.55*sh));c=mix(c,sky,min(F*1.1+.03,.68));
 float gl0=pow(max(dot(R,uSun),0.),260.);c+=uSunC*gl0*2.2*sh*(1.-uNight)+uSunC*pow(max(dot(R,uSun),0.),24.)*.07*(1.-uNight);
 float al=.94*(1.-smoothstep(2.2,4.2,vD/uDist));o=vec4(fog(c)*al,al);}`],
  der:[HEAD+`uniform mat4 uLM;uniform vec3 uO;uniform float uS,uZ;layout(location=0)in vec4 a;void main(){gl_Position=uLM*vec4(a.xy*uS+uO.xy,a.z*uZ+uO.z,1.);}`,HEAD+'void main(){}'],
  derA:[HEAD+`uniform mat4 uLM;uniform vec3 uO;uniform float uS;layout(location=0)in vec3 a;layout(location=1)in vec4 t;void main(){float r=t.w*.05;gl_Position=uLM*vec4(t.xy*uS+uO.xy+a.xy*r,t.z*.1+r*1.35+a.z*r*1.25,1.);}`,HEAD+'void main(){}']};
  function program([v,f]){const p=gl.createProgram();for(const[t,s]of[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]]){const q=gl.createShader(t);gl.shaderSource(q,s);gl.compileShader(q);if(!gl.getShaderParameter(q,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(q));gl.attachShader(p,q)}gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    const u={};for(let i=gl.getProgramParameter(p,gl.ACTIVE_UNIFORMS)-1;i>=0;i--){const n=gl.getActiveUniform(p,i).name;u[n]=gl.getUniformLocation(p,n)}return{p,u}}
  const buf=(t,d)=>{const b=gl.createBuffer();gl.bindBuffer(t,b);gl.bufferData(t,d,gl.STATIC_DRAW);return b};
  function image(c){const t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);gl.pixelStorei(gl.UNPACK_ALIGNMENT,4);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,c);gl.generateMipmap(gl.TEXTURE_2D);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);const an=gl.getExtension('EXT_texture_filter_anisotropic');if(an)gl.texParameterf(gl.TEXTURE_2D,an.TEXTURE_MAX_ANISOTROPY_EXT,8);for(const q of[gl.TEXTURE_WRAP_S,gl.TEXTURE_WRAP_T])gl.texParameteri(gl.TEXTURE_2D,q,gl.CLAMP_TO_EDGE);return t}
  function plant(t,a){                                   // crowns: x y z size, then colour
    gl.bindVertexArray(null);if(t.tv){gl.deleteVertexArray(t.tv);gl.deleteBuffer(t.tb)}t.tn=a.byteLength/12;t.tb=buf(gl.ARRAY_BUFFER,a);t.tv=gl.createVertexArray();gl.bindVertexArray(t.tv);
    gl.bindBuffer(gl.ARRAY_BUFFER,tree.v);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);gl.bindBuffer(gl.ARRAY_BUFFER,t.tb);
    gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,4,gl.SHORT,false,12,0);gl.vertexAttribDivisor(1,1);gl.enableVertexAttribArray(2);gl.vertexAttribPointer(2,4,gl.UNSIGNED_BYTE,false,12,8);gl.vertexAttribDivisor(2,1);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tree.i);gl.bindVertexArray(null);
  }
  /* The photograph and the mapped outlines disagree by a few metres, differently in each part of the city. Slide the outlines
     over the picture, keep the shift where walls fall on the strongest brightness edges, and stand the buildings there. */
  function align(t,c){
    if(!t.e||t.e.length<4*900)return;const W=Math.min(2048,c.width),k=el(W);k.g.drawImage(c,0,0,W,W);const d=k.g.getImageData(0,0,W,W).data,L=new Uint8Array(W*W);for(let i=0,j=0;i<L.length;i++,j+=4)L[i]=(d[j]+2*d[j+1]+d[j+2])>>2;
    const R=Math.round(8/(TM/W)),n=2*R+1,S=new Float32Array(n*n),e=t.e,st=4*Math.max(1,Math.floor(e.length/4/16000)),q=W/4096;let m=0;
    for(let i=0;i<e.length;i+=st){const x=Math.round(e[i]*q),y=Math.round(e[i+1]*q);if(x<R+2||y<R+2||x>W-R-3||y>W-R-3)continue;m++;const nx=e[i+2],ny=e[i+3];
      for(let b=-R,o=0;b<=R;b++)for(let a=-R,p=(y+b)*W+x-R;a<=R;a++,o++,p++)S[o]+=Math.min(6000,Math.abs((L[p+1]-L[p-1])*nx+(L[p+W]-L[p-W])*ny))}
    if(m<700)return;let av=0,sd=0,bi=0;for(const v of S)av+=v;av/=S.length;for(let i=0;i<S.length;i++){sd+=(S[i]-av)**2;if(S[i]>S[bi])bi=i}sd=Math.sqrt(sd/S.length);
    const a=bi%n-R,b=(bi/n|0)-R;if((S[bi]-av)/sd<3||Math.max(Math.abs(a),Math.abs(b))>=R)return;t.sx=a/q;t.sy=b/q;dirty=true;
  }
  const el=w=>{const c=document.createElement('canvas');c.width=c.height=w;return Object.assign(c,{g:c.getContext('2d',{willReadFrequently:true})})};
  function grove(t,c){                                   // trees where the photograph is dark green and no building stands
    if(!t.mask)return;const N=205,Q=2,k=el(N*Q);k.g.drawImage(c,0,0,N*Q,N*Q);const d=k.g.getImageData(0,0,N*Q,N*Q).data,P=[];
    for(let j=0;j<N;j++)for(let i=0;i<N;i++){if(t.mask[j*N+i]===9)continue;let b=-1,v=0;for(let q=0;q<Q*Q;q++){const p=((j*Q+(q>>1))*N*Q+i*Q+(q&1))*4,R=d[p],G=d[p+1],B=d[p+2],l=R+G+B,s=(2*G-R-B)/(l+30);if(l>45&&l<262&&s>.06&&s>v){v=s;b=p}}
      if(b>=0)P.push([i,j,b])}
    const max=lite?9000:15000,keep=Math.min(1,max/P.length),A=new ArrayBuffer(P.length*12),S=new Int16Array(A),C=new Uint8Array(A);let n=0;const h=(a,b)=>{const x=Math.sin(a*127.1+b*311.7)*43758.5;return x-Math.floor(x)};
    for(const[i,j,b]of P){if(h(i,j)>keep)continue;const x=(i+.5+(h(j,i)-.5)*.8)*4096/N,y=(j+.5+(h(i+9,j)-.5)*.8)*4096/N,gx=Math.min(64.9,x/64),gy=Math.min(64.9,y/64),X=gx|0,Y=gy|0,u=gx-X,w=gy-Y,o=Y*66+X,D=t.d0;
      S[n*6]=x;S[n*6+1]=y;S[n*6+2]=10*((D[o]*(1-u)+D[o+1]*u)*(1-w)+(D[o+66]*(1-u)+D[o+67]*u)*w);S[n*6+3]=(52+h(i,j+5)*44)*Math.min(1.35,keep**-.35);C[n*12+8]=d[b];C[n*12+9]=d[b+1];C[n*12+10]=d[b+2];C[n*12+11]=255;n++}
    plant(t,A.slice(0,n*12));dirty=true;
  }
  function upload(t,r,d){
    t.n=r.ni;t.vb=buf(gl.ARRAY_BUFFER,r.v);t.vao=gl.createVertexArray();gl.bindVertexArray(t.vao);gl.bindBuffer(gl.ARRAY_BUFFER,t.vb);t.ib=buf(gl.ELEMENT_ARRAY_BUFFER,r.i);
    attrs();
    plant(t,r.t);
    if(r.wi.byteLength){t.wn=r.wi.byteLength/4;t.wb=buf(gl.ARRAY_BUFFER,r.w);t.wv=gl.createVertexArray();gl.bindVertexArray(t.wv);gl.bindBuffer(gl.ARRAY_BUFFER,t.wb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.SHORT,false,0,0);t.wi=buf(gl.ELEMENT_ARRAY_BUFFER,r.wi)}
    t.e=new Int16Array(r.e);t.mask=new Uint8Array(r.mask);t.d0=d;
    const g=new Int16Array(65*65*4);for(let j=0,k=0;j<65;j++)for(let i=0;i<65;i++,k+=4){g[k]=i*64;g[k+1]=j*64;g[k+2]=d[j*66+i]*10}
    t.gb=buf(gl.ARRAY_BUFFER,g);t.gv=gl.createVertexArray();gl.bindVertexArray(t.gv);gl.bindBuffer(gl.ARRAY_BUFFER,t.gb);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.SHORT,false,8,0);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,sh.grid);gl.bindVertexArray(null);t.ok=true;
  }
  function drop(t){t.dead=true;if(!t.ok)return;for(const v of[t.vao,t.tv,t.gv,t.wv])if(v)gl.deleteVertexArray(v);for(const b of[t.vb,t.ib,t.tb,t.gb,t.wb,t.wi])if(b)gl.deleteBuffer(b);if(t.tex)gl.deleteTexture(t.tex)}
  async function load(t){
    busy++;try{const[b,d]=await Promise.all([opt.tile(`v/14/${t.x}/${t.y}`),patch(t.x,t.y)]);if(t.dead)return;const keep=d.slice();const r=await run(b||new ArrayBuffer(0),d,UM,t.x*7349+t.y*911,hides.get(t.x+'/'+t.y),clears.get(t.x+'/'+t.y));if(t.dead||!r||!gl)return;
      upload(t,r,keep);dirty=true;stand();map.triggerRepaint();photo(t)}catch(e){console.warn('bina',e);t.bad=true}finally{busy--;next()}}
  async function photo(t){const s=opt.photoSize?opt.photoSize(t.d):256;if(t.ps===s||(t.ps>s&&t.ps<4096))return;t.ps=s;const c=await opt.photo(t.x,t.y,s).catch(()=>null);if(!c||t.dead||!gl||t.ps!==s)return;const old=t.tex;t.tex=image(c);if(look.photo&&s>=1024&&(t.al||0)<Math.min(s,2048)){t.al=Math.min(s,2048);align(t,c);if(!t.gr){t.gr=true;grove(t,c)}}if(old)gl.deleteTexture(old);c.width=c.height=0;map.triggerRepaint()}
  const next=()=>{while(busy<3){const t=want.find(t=>!t.ok&&!t.bad&&!t.q);if(!t)return;t.q=true;load(t)}};
  const mx=l=>(l+180)/360*Z14,my=l=>(.5-Math.log(Math.tan((90+l)*rad/2))/2/Math.PI)*Z14;
  let centre=[0,0],reach=1500;
  function choose(){
    const z=map.getZoom();if(z<opt.from-.3){want=[];return}
    const c=map.getCenter(),x=mx(c.lng),y=my(c.lat),b=map.getBearing()*rad,max=Q().tiles,r=[];
    const w=map.getContainer().clientWidth,h=map.getContainer().clientHeight,q=[[0,h*.02],[w,h*.02],[w,h],[0,h]].map(p=>{const l=map.unproject(p);return[mx(l.lng),my(l.lat)]}),L=lite?3.4:4.6;
    const f=[Math.sin(b),-Math.cos(b)],x0=Math.max(Math.min(...q.map(p=>p[0]),x),x-L),x1=Math.min(Math.max(...q.map(p=>p[0]),x),x+L),y0=Math.max(Math.min(...q.map(p=>p[1]),y),y-L),y1=Math.min(Math.max(...q.map(p=>p[1]),y),y+L);
    const cross=(i,j)=>{for(let k=0;k<4;k++){const a=q[k],e=q[(k+1)%4],s=(X,Y)=>(e[0]-a[0])*(Y-a[1])-(e[1]-a[1])*(X-a[0]);if(s(i,j)<0&&s(i+1,j)<0&&s(i,j+1)<0&&s(i+1,j+1)<0)return false}return true};
    for(let i=Math.floor(x0);i<=x1;i++)for(let j=Math.floor(y0);j<=y1;j++){if(!cross(i,j))continue;const dx=i+.5-x,dy=j+.5-y;r.push([Math.hypot(dx,dy)-.25*(dx*f[0]+dy*f[1]),i,j])}
    r.sort((a,b)=>a[0]-b[0]);r.length=Math.min(r.length,max);
    want=r.map(([d,i,j])=>{const k=i+'/'+j;let t=tiles.get(k);if(!t)tiles.set(k,t={x:i,y:j});t.d=d;t.use=++clock;if(t.ok)photo(t);return t});
    const live=new Set(want);if(tiles.size>max*(lite?1.2:1.6))for(const[k,t]of[...tiles].sort((a,b)=>a[1].use-b[1].use)){if(tiles.size<=max*(lite?1.2:1.6))break;if(!live.has(t)){drop(t);tiles.delete(k)}}
    next();stand();
  }
  const mul=(a,b)=>{const o=new Float64Array(16);for(let i=0;i<4;i++)for(let j=0;j<4;j++){let s=0;for(let k=0;k<4;k++)s+=a[k*4+j]*b[i*4+k];o[i*4+j]=s}return o};
  function sunMatrix(){                                 // orthographic view from the sun around the point looked at
    const s=look.sun,R=reach,l=Math.hypot(s[0],s[1])||1,u=[-s[1]/l,s[0]/l,0],v=[s[1]*u[2]-s[2]*u[1],s[2]*u[0]-s[0]*u[2],s[0]*u[1]-s[1]*u[0]],D=R*2.2+900;
    return new Float32Array([u[0]/R,v[0]/R,-s[0]/D,0,u[1]/R,v[1]/R,-s[1]/D,0,u[2]/R,v[2]/R,-s[2]/D,0,-u[2]*sh.h/R,-v[2]*sh.h/R,s[2]*sh.h/D,1]);
  }
  let LM=null,at='';
  const layer={id:'bina3',type:'custom',renderingMode:'3d',look,
    onAdd(m,g){gl=g;for(const k in SRC)P[k]=program(SRC[k]);plan();
      const f=(1+Math.sqrt(5))/2,l=Math.hypot(1,f),vs=[[-1,f,0],[1,f,0],[-1,-f,0],[1,-f,0],[0,-1,f],[0,1,f],[0,-1,-f],[0,1,-f],[f,0,-1],[f,0,1],[-f,0,-1],[-f,0,1]].flat().map(v=>v/l);
      let ico;tree={v:buf(gl.ARRAY_BUFFER,new Float32Array(vs)),i:buf(gl.ELEMENT_ARRAY_BUFFER,ico=new Uint16Array([0,11,5,0,5,1,0,1,7,0,7,10,0,10,11,1,5,9,5,11,4,11,10,2,10,7,6,7,1,8,3,9,4,3,4,2,3,2,6,3,6,8,3,8,9,4,9,5,2,4,11,6,2,10,8,6,7,9,8,1]))};{const V=vs.slice(),I=[],K=new Map(),m=(a,b)=>{const k=a<b?a*99+b:b*99+a;if(!K.has(k)){const p=[0,1,2].map(q=>V[a*3+q]+V[b*3+q]),l=Math.hypot(...p);K.set(k,V.length/3);V.push(...p.map(v=>v/l))}return K.get(k)};for(let i=0;i<60;i+=3){const[a,b,c]=[ico[i],ico[i+1],ico[i+2]],x=m(a,b),y=m(b,c),z=m(c,a);I.push(a,x,z,b,y,x,c,z,y,x,y,z)}gl.deleteBuffer(tree.v);tree.v=buf(gl.ARRAY_BUFFER,new Float32Array(V));tree.f=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(I))}
      const q=[];for(let j=0;j<64;j++)for(let i=0;i<64;i++){const a=j*65+i;q.push(a,a+1,a+66,a,a+66,a+65)}sh.grid=buf(gl.ELEMENT_ARRAY_BUFFER,new Uint16Array(q));
      const c=document.createElement('canvas');c.width=c.height=1;const k=c.getContext('2d');k.fillStyle='#a79f95';k.fillRect(0,0,1,1);white=image(c);
      sh.t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,sh.t);gl.texStorage2D(gl.TEXTURE_2D,1,gl.DEPTH_COMPONENT24,SZ,SZ);for(const[a,b]of[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE],[gl.TEXTURE_COMPARE_MODE,gl.COMPARE_REF_TO_TEXTURE],[gl.TEXTURE_COMPARE_FUNC,gl.LEQUAL]])gl.texParameteri(gl.TEXTURE_2D,a,b);
      sh.f=gl.createFramebuffer();const old=gl.getParameter(gl.FRAMEBUFFER_BINDING);gl.bindFramebuffer(gl.FRAMEBUFFER,sh.f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.DEPTH_ATTACHMENT,gl.TEXTURE_2D,sh.t,0);gl.drawBuffers([gl.NONE]);gl.readBuffer(gl.NONE);gl.bindFramebuffer(gl.FRAMEBUFFER,old);
      m.on('move',()=>{const t=performance.now();if(t-(layer.last||0)>160){layer.last=t;choose()}});m.on('moveend',choose);choose();span().catch(e=>console.warn('köprü',e))},
    onRemove(){for(const t of tiles.values())drop(t);tiles.clear();for(const L of marks)L.ok=false;gl=null},
    refresh(){dirty=true;for(const t of tiles.values())t.ps=0;choose();map.triggerRepaint()},
    stats:()=>({want:want.length,ready:want.filter(t=>t.ok).length,tris:want.reduce((s,t)=>s+(t.n||0)/3,0),trees:want.reduce((s,t)=>s+(t.tn||0),0),photo:want.filter(t=>t.tex).length,simge:shown.filter(L=>L.ok).length+'/'+shown.length}),
    prerender(){
      const z=map.getZoom();if(z<opt.from-.3)return;const c=map.getCenter(),R=Math.min(3200,Math.max(420,900*2**(15.6-z)))*(lite?.8:1),b=map.getBearing()*rad;
      const X=mx(c.lng)+Math.sin(b)*R*.45/TM,Y=my(c.lat)-Math.cos(b)*R*.45/TM,key=[look.sun.map(v=>v.toFixed(3)),want.filter(t=>t.ok).length].join();
      if(!dirty&&key===at&&Math.abs(R/reach-1)<.12&&Math.hypot(X-centre[0],Y-centre[1])*TM<R*.12)return;
      dirty=false;at=key;reach=R;centre=[X,Y];sh.h=Math.max(0,map.queryTerrainElevation(c)||0);LM=sunMatrix();
      const fb=gl.getParameter(gl.FRAMEBUFFER_BINDING),vp=gl.getParameter(gl.VIEWPORT);
      gl.bindFramebuffer(gl.FRAMEBUFFER,sh.f);gl.viewport(0,0,SZ,SZ);gl.disable(gl.SCISSOR_TEST);gl.disable(gl.STENCIL_TEST);gl.disable(gl.BLEND);gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.depthRange(0,1);gl.depthMask(true);gl.clearDepth(1);gl.clear(gl.DEPTH_BUFFER_BIT);gl.disable(gl.CULL_FACE);gl.enable(gl.POLYGON_OFFSET_FILL);gl.polygonOffset(1.5,3);
      for(const pass of['der','derA']){const p=P[pass];gl.useProgram(p.p);gl.uniformMatrix4fv(p.u.uLM,false,LM);gl.uniform1f(p.u.uS,UM);if(p.u.uZ)gl.uniform1f(p.u.uZ,.1);
        for(const t of[...want,...(pass==='der'?bridges:[])]){if(!t.ok&&!t.bridge)continue;const o1=pass==='der'?UM:0,ox=(t.x-X)*TM+(t.sx||0)*o1,oy=(t.y-Y)*TM+(t.sy||0)*o1;if(ox>R*1.6||oy>R*1.6||ox+TM<-R*1.6||oy+TM<-R*1.6)continue;gl.uniform3f(p.u.uO,ox,oy,0);
          if(pass==='der'){if(t.n){gl.bindVertexArray(t.vao);gl.drawElements(gl.TRIANGLES,t.n,gl.UNSIGNED_INT,0)}}else if(t.tn&&z>14){gl.bindVertexArray(t.tv);gl.drawElementsInstanced(gl.TRIANGLES,60,gl.UNSIGNED_SHORT,0,t.tn)}}
        if(pass==='der'){gl.uniform1f(p.u.uS,.02);gl.uniform1f(p.u.uZ,.02);for(const L of shown){if(!L.ok)continue;const[sx,sy]=slide(L),ox=(L.X+sx-X)*TM,oy=(L.Y+sy-Y)*TM;if(Math.abs(ox)>R*2||Math.abs(oy)>R*2)continue;gl.uniform3f(p.u.uO,ox,oy,L.z0);gl.bindVertexArray(L.vao);gl.drawElements(gl.TRIANGLES,L.n,gl.UNSIGNED_INT,0)}}}
      gl.disable(gl.POLYGON_OFFSET_FILL);gl.bindVertexArray(null);gl.bindFramebuffer(gl.FRAMEBUFFER,fb);gl.viewport(...vp)},
    render(g,args){
      const z=map.getZoom();if(z<opt.from||!LM)return;const M=args.defaultProjectionData.mainMatrix,zs=1/(CIRC*Math.cos(map.getCenter().lat*rad)),grow=Math.min(1,(z-opt.from)/.35+.05),c=map.getCenter(),cw=[mx(c.lng)/Z14,my(c.lat)/Z14,(map.queryTerrainElevation(c)||0)*zs];
      const dist=Math.abs(M[3]*cw[0]+M[7]*cw[1]+M[11]*cw[2]+M[15]);
      gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.disable(gl.CULL_FACE);gl.disable(gl.STENCIL_TEST);
      const T=map.transform,cl=T.getCameraLngLat(),cam=[(mx(cl.lng)-centre[0])*TM,(my(cl.lat)-centre[1])*TM,T.getCameraAltitude()];
      const near=[...want].filter(t=>t.ok),draw=(name,f,list=near)=>{const moved=name==='bina';const p=P[name],u=p.u;gl.useProgram(p.p);gl.uniformMatrix4fv(u.uLM,false,LM);const own=name==='simge';gl.uniform1f(u.uS,own?.02:UM);if(u.uZ)gl.uniform1f(u.uZ,own?.02:.1);gl.uniform1f(u.uDist,dist);gl.uniform3fv(u.uFog,look.fog);
        gl.uniform3fv(u.uSun,look.sun);gl.uniform3fv(u.uSunC,look.sunC);gl.uniform3fv(u.uAmb,look.amb);gl.uniform1f(u.uNight,look.night);gl.uniform1f(u.uMaket,look.maket);gl.uniform1f(u.uPhoto,look.photo);gl.uniform3fv(u.uCam,cam);gl.uniform1f(u.uTx,1/SZ);if(u.uDeep)gl.uniform3fv(u.uDeep,look.maket?look.sea:look.photo?[.085,.315,.375]:[.09,.33,.38]);if(u['uBr[0]'])gl.uniform4fv(u['uBr[0]'],BR.flatMap(q=>[q.a,q.b].flatMap(p=>[(mx(p[0])-centre[0])*TM,(my(p[1])-centre[1])*TM])));
        gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,sh.t);gl.uniform1i(u.uSh,0);if(u.uT)gl.uniform1i(u.uT,1);
        if(own){for(const L of list){const[sx,sy]=slide(L),s=.02/L.m/Z14;gl.uniformMatrix4fv(u.uM,false,new Float32Array(mul(M,[s,0,0,0,0,s,0,0,0,0,zs,0,(L.X+sx)/Z14,(L.Y+sy)/Z14,L.z0*zs,1])));gl.uniform3f(u.uO,(L.X+sx-centre[0])*TM,(L.Y+sy-centre[1])*TM,L.z0);f(L)}return}
        list.forEach((t,i)=>{const s=1/Z14/4096,sx=moved&&t.sx||0,sy=moved&&t.sy||0;gl.uniformMatrix4fv(u.uM,false,new Float32Array(mul(M,[s,0,0,0,0,s,0,0,0,0,zs,0,t.x/Z14+sx*s,t.y/Z14+sy*s,0,1])));gl.uniform3f(u.uO,(t.x-centre[0])*TM+sx*UM,(t.y-centre[1])*TM+sy*UM,0);if(u.uOff)gl.uniform2f(u.uOff,sx/4096,sy/4096);f(t,i,u)})};
      gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE_MINUS_SRC_ALPHA);gl.depthMask(false);
      draw('su',(t,i,u)=>{if(!t.wn)return;gl.uniform2f(u.uB,(t.x&31)*TM,(t.y&31)*TM);gl.bindVertexArray(t.wv);gl.drawElements(gl.TRIANGLES,t.wn,gl.UNSIGNED_INT,0)});
      draw('zemin',(t,i,u)=>{gl.uniform4f(u.uC,...look.shade.slice(0,3),look.shade[3]*grow);gl.bindVertexArray(t.gv);gl.drawElements(gl.TRIANGLES,24576,gl.UNSIGNED_SHORT,0)});
      gl.disable(gl.BLEND);gl.depthMask(true);
      draw('bina',(t,i,u)=>{if(!t.n)return;gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,t.tex||white);gl.bindVertexArray(t.vao);gl.drawElements(gl.TRIANGLES,t.n,gl.UNSIGNED_INT,0)},[...near,...bridges.filter(b=>Math.hypot(b.at[0]-cw[0]*Z14,b.at[1]-cw[1]*Z14)<7)]);
      draw('simge',L=>{gl.bindVertexArray(L.vao);gl.drawElements(gl.TRIANGLES,L.n,gl.UNSIGNED_INT,0)},shown.filter(L=>L.ok));
      const lv=Q();if(z>14)draw('agac',(t,i)=>{if(t.tn&&i<lv.trees){const fine=i<lv.fine&&z>15;gl.bindVertexArray(t.tv);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,fine?tree.f:tree.i);gl.drawElementsInstanced(gl.TRIANGLES,fine?240:60,gl.UNSIGNED_SHORT,0,t.tn);gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,tree.i)}});
      gl.bindVertexArray(null);gl.activeTexture(gl.TEXTURE0);
    }};
  return layer;
}

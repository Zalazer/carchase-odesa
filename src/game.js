
(async()=>{
'use strict';
function makeInstanced(geometry, material, count){/*v321: instanceColor never null; no count=0 drawing*/
    const c=(typeof count==='number'&&isFinite(count)&&count>0)?Math.floor(count):0;
    const im=new THREE.InstancedMesh(geometry,material,c);
    const a=new Float32Array(Math.max(1,c)*3);
    a.fill(1);
    im.instanceColor=new THREE.InstancedBufferAttribute(a,3);
    if(c===0) im.visible=false;
    return im;
}
const __bootT0=Date.now();
function __setProgress(p,label){ const b=document.getElementById('loadbar'); if(b) b.style.width=p+'%'; const x=document.getElementById('loadtxt'); if(x) x.textContent=label+'… '+p+'%'; }
const __tick=(p,label)=>new Promise(__r=>{ __setProgress(p,label); setTimeout(__r,30); });

/*@XINLINE:osm_data*/

try{
  const _brm=[];
  for(const r of OSM_DATA.roads){ if(r.bridge&&(r.cls==='main'||r.cls==='service')){ const pp=[]; for(let i=0;i<r.p.length;i+=2) pp.push([r.p[i],r.p[i+1]]); _brm.push({p:pp,w:r.w||6}); } }
  const _d2=(x,z,pp)=>{ let m=1e9; for(let i=0;i<pp.length-1;i++){ const ax=pp[i][0],az=pp[i][1],bx=pp[i+1][0],bz=pp[i+1][1]; const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1e-9; let t=((x-ax)*dx+(z-az)*dz)/L2; t=Math.max(0,Math.min(1,t)); const dd=Math.hypot(x-(ax+dx*t),z-(az+dz*t)); if(dd<m)m=dd; } return m; };
  OSM_DATA.roads=OSM_DATA.roads.filter(r=>{
    if(!(r.bridge&&r.cls==='ped')) return true;
    const pp=[]; for(let i=0;i<r.p.length;i+=2) pp.push([r.p[i],r.p[i+1]]);
    let inside=0,tot=0;
    for(let i=0;i<pp.length-1;i++){ const L=Math.hypot(pp[i+1][0]-pp[i][0],pp[i+1][1]-pp[i][1]); tot+=L;
      const mx=(pp[i][0]+pp[i+1][0])/2, mz=(pp[i][1]+pp[i+1][1])/2;
      for(const b of _brm){ if(_d2(mx,mz,b.p)<Math.max(b.w,6)/2+12.0){ inside+=L; break; } } }
    return !(tot>0&&inside/tot>0.5);
  });
}catch(e){}
/*@XINLINE:elev_data*/

/* =========================================================
   СГЛАЖИВАНИЕ ВЫСОТ (DSM->DTM): 30-модель включает высоты самих
   домов — между кварталами получались несуществующие бугры.
   Медиана давит выбросы, среднее сглаживает. Вода не трогается.
========================================================= */
await __tick(4,'Рельєф');
const ELEV_MANUAL298=[[-400,3374,30,52.4]];/*v298 x,z,r,y: hand-leveled discs, feather 15m*/
function applyElevManual298(){ try{ var g=ELEV_DATA; if(!g||!g.values) return; var w=g.segX+1; for(var pi=0;pi<ELEV_MANUAL298.length;pi++){ var P=ELEV_MANUAL298[pi],px=P[0],pz=P[1],pr=P[2],py=P[3]; var ix0=Math.max(0,Math.floor((px-pr-15-g.minX)/(g.maxX-g.minX)*g.segX)),ix1=Math.min(g.segX,Math.ceil((px+pr+15-g.minX)/(g.maxX-g.minX)*g.segX)),iz0=Math.max(0,Math.floor((pz-pr-15-g.minZ)/(g.maxZ-g.minZ)*g.segZ)),iz1=Math.min(g.segZ,Math.ceil((pz+pr+15-g.minZ)/(g.maxZ-g.minZ)*g.segZ)); for(var iz=iz0;iz<=iz1;iz++) for(var ix=ix0;ix<=ix1;ix++){ var cx=g.minX+(g.maxX-g.minX)*ix/g.segX,cz=g.minZ+(g.maxZ-g.minZ)*iz/g.segZ,dd=Math.hypot(cx-px,cz-pz),ii=iz*w+ix; if(dd<pr) g.values[ii]=py; else if(dd<pr+15){ var k=(dd-pr)/15; g.values[ii]=g.values[ii]*k+py*(1-k); } } } }catch(e){} }/*v298 manual level*/
(function smoothElevData(){
    try{ applyElevManual298(); }catch(e){}/*v298 manual first*/
    const g=ELEV_DATA, w=g.segX+1, h=g.segZ+1, n=w*h;
    let mn=Infinity;
    for(let i=0;i<n;i++) if(g.values[i]<mn) mn=g.values[i];
    const isWater=v=>v<=mn+0.02;
    function passShevUnfill290(){/*v290: undo 41.01 generator fill in Shevchenko park (verified 95%% cells) */ try{ var ps=[]; try{ ps=(typeof OSM_DATA!=="undefined"&&OSM_DATA.parks)||[]; }catch(e){ return; } var P=null; for(var pi=0;pi<ps.length;pi++){ var nm=""; try{ nm=ps[pi].name||""; }catch(e){} if(nm&&nm.indexOf("\u0428\u0435\u0432\u0447\u0435\u043d\u043a")>=0){ P=ps[pi]; break; } } if(!P||!P.p||P.p.length<6) return; var fl=P.p,n2=fl.length/2,minX=1e9,maxX=-1e9,minZ=1e9,maxZ=-1e9,cx=0,cz=0,vi=0; for(vi=0;vi<fl.length;vi+=2){ var vx=fl[vi],vz=fl[vi+1]; if(vx<minX)minX=vx; if(vx>maxX)maxX=vx; if(vz<minZ)minZ=vz; if(vz>maxZ)maxZ=vz; cx+=vx; cz+=vz; } cx/=n2; cz/=n2; var g=ELEV_DATA; if(!g||!g.values) return; function inP290(x,z){ var ins=false; for(var i=0,j=n2-1;i<n2;j=i++){ var xi=fl[i*2],zi=fl[i*2+1],xj=fl[j*2],zj=fl[j*2+1]; if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi)) ins=!ins; } return ins; } function raw290(x,z){ try{ var fx=(x-g.minX)/(g.maxX-g.minX)*g.segX,fz=(z-g.minZ)/(g.maxZ-g.minZ)*g.segZ; var ix=Math.round(fx),iz=Math.round(fz); if(ix<0||iz<0||ix>g.segX||iz>g.segZ) return null; var v=g.values[iz*(g.segX+1)+ix]; return (typeof v==="number"&&isFinite(v))?v:null; }catch(e){ return null; } } var rim=[]; for(var k=0;k<24;k++){ var ang=k/24*Math.PI*2,dx=Math.cos(ang),dz=Math.sin(ang); for(var r=400;r<=1400;r+=100){ var qx=cx+dx*r,qz=cz+dz*r; if(inP290(qx,qz)) continue; var qv=raw290(qx,qz); if(qv===null) continue; if(qv>40.99&&qv<41.03) continue; rim.push([qx,qz,qv]); break; } } if(rim.length<4) return; var w=g.segX+1; var ix0=Math.max(0,Math.floor((minX-g.minX)/(g.maxX-g.minX)*g.segX)-1),ix1=Math.min(g.segX,Math.ceil((maxX-g.minX)/(g.maxX-g.minX)*g.segX)+1); var iz0=Math.max(0,Math.floor((minZ-g.minZ)/(g.maxZ-g.minZ)*g.segZ)-1),iz1=Math.min(g.segZ,Math.ceil((maxZ-g.minZ)/(g.maxZ-g.minZ)*g.segZ)+1); var out=g.values.slice(); for(var iz=iz0;iz<=iz1;iz++) for(var ix=ix0;ix<=ix1;ix++){ var cix=g.minX+(g.maxX-g.minX)*ix/g.segX,ciz=g.minZ+(g.maxZ-g.minZ)*iz/g.segZ; if(!inP290(cix,ciz)) continue; var cv=g.values[iz*w+ix]; if(!(cv>40.99&&cv<41.03)) continue; var num=0,den=0; for(var m=0;m<rim.length;m++){ var rx=rim[m][0],rz=rim[m][1],rv=rim[m][2]; var dd=Math.hypot(cix-rx,ciz-rz)||1; var wgt=1/(dd*dd); num+=rv*wgt; den+=wgt; } if(den>0) out[iz*w+ix]=num/den; } g.values=out; }catch(e){} }
function passSpike290(){/*v290: kill >3m land spikes (5x5 land-only median); sea+plateau untouched */ try{ var g=ELEV_DATA; if(!g||!g.values) return; var w=g.segX+1,h=g.segZ+1,n=w*h,mn=Infinity,i=0; for(i=0;i<n;i++){ var t0=g.values[i]; if(t0<mn) mn=t0; } var src=g.values.slice(),out=new Array(n); for(var z=0;z<h;z++) for(var x=0;x<w;x++){ var idx=z*w+x,v=src[idx]; if(!(v>5)){ out[idx]=v; continue; } if(v>40.9&&v<41.1){ out[idx]=v; continue; } var pre=0; if(x>0&&Math.abs(v-src[idx-1])>2) pre=1; if(!pre&&x<w-1&&Math.abs(v-src[idx+1])>2) pre=1; if(!pre&&z>0&&Math.abs(v-src[idx-w])>2) pre=1; if(!pre&&z<h-1&&Math.abs(v-src[idx+w])>2) pre=1; if(!pre){ out[idx]=v; continue; } var vs=[]; for(var dz=-2;dz<=2;dz++) for(var dx=-2;dx<=2;dx++){ var xx=x+dx,zz=z+dz; if(xx<0||zz<0||xx>=w||zz>=h) continue; var vv=src[zz*w+xx]; if(!(vv>mn+0.02)) continue; vs.push(vv); } if(vs.length<13){ out[idx]=v; continue; } vs.sort(function(p,q){ return p-q; }); var med=vs[Math.floor(vs.length/2)]; out[idx]=(v-med>3)?med:v; } g.values=out; }catch(e){} }
function passMedian(){
        const src=g.values.slice(), out=new Array(n);
        for(let z=0;z<h;z++) for(let x=0;x<w;x++){
            const i=z*w+x;
            if(isWater(src[i])){ out[i]=src[i]; continue; }
            const vs=[];
            for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
                const xx=x+dx, zz=z+dz;
                if(xx<0||zz<0||xx>=w||zz>=h) continue;
                const v=src[zz*w+xx];
                if(!isWater(v)) vs.push(v);
            }
            if(!vs.length){ out[i]=src[i]; continue; }
            vs.sort((a,b)=>a-b);
            out[i]=vs[Math.floor(vs.length/2)];
        }
        g.values=out;
    }
    function passMean(){
        const src=g.values.slice(), out=new Array(n);
        for(let z=0;z<h;z++) for(let x=0;x<w;x++){
            const i=z*w+x;
            if(isWater(src[i])){ out[i]=src[i]; continue; }
            let s=0, c=0;
            for(let dz=-1;dz<=1;dz++) for(let dx=-1;dx<=1;dx++){
                const xx=x+dx, zz=z+dz;
                if(xx<0||zz<0||xx>=w||zz>=h) continue;
                const v=src[zz*w+xx];
                if(isWater(v)) continue;
                s+=v; c++;
            }
            out[i]=c? s/c : src[i];
        }
        g.values=out;
    }
    passShevUnfill290(); passSpike290(); passMedian(); passMean(); passMean();/*v290 unfill+despeckle first*/
})();

/* =========================================================
   CONFIG
========================================================= */

const DIST_MIN_X = OSM_DATA.bounds.minX, DIST_MAX_X = OSM_DATA.bounds.maxX;
const DIST_MIN_Z = OSM_DATA.bounds.minZ, DIST_MAX_Z = OSM_DATA.bounds.maxZ;
window.__DIST_BOUNDS=[DIST_MIN_X,DIST_MAX_X,DIST_MIN_Z,DIST_MAX_Z]; // P1

const TRAFFIC_COUNT = 130;
const CHECKPOINT_COUNT = 10;

const CAR_SCALE = 0.51;
const PLAYER_RADIUS = 1.75;
const TRAFFIC_RADIUS = 1.5;
const POLICE_RADIUS = 1.6;
const BODY_RADIUS = 0.9;
// Радиус кузова для столкновений со зданиями: меньше игрового радиуса,
// иначе в старых узких переулках (зазор 3–4м между фасадами, напр.
// Батарейный провулок) вообще нельзя проехать. На сбивание деревьев,
// столкновения машин и спавн не влияет.

// Потоковая подгрузка мира чанками вокруг игрока (~2 чанка; край скрыт туманом)
const CHUNK_SIZE = 150;
/* P4: профиль производительности. Принудительно: добавьте к адресу ?perf=low или ?perf=high */
const __pfQ=(function(){ try{ return new URLSearchParams(location.search).get('perf'); }catch(e){ return null; } })();
const __pfUA=navigator.userAgent||'';
const __pfMobile=/Android|iPhone|iPad|iPod|Mobile/i.test(__pfUA)||(navigator.maxTouchPoints>1&&/Macintosh/.test(__pfUA));
const PERF_LOW=(__pfQ==='low')?true:((__pfQ==='high')?false:(__pfMobile||(navigator.hardwareConcurrency||4)<=2||(navigator.deviceMemory||4)<=2));
const LOAD_R2=PERF_LOW?4:5;                     // 5 = 21 чанк (как было), 4 = 13 чанков (без дальних диагоналей)
const CAR_MODELS_PER_CHUNK=PERF_LOW?2:3;        // сколько РАЗНЫХ детальных моделей машин на чанк (было 6; каждая = 2 draw call x 2 набора)
const LOAD_RADIUS = 2;    // чанков вокруг игрока держим прогруженными
const UNLOAD_RADIUS = 3;  // гистерезис — выгружаем только за этой границей

function withinSelectedDistrict(x,z,margin){ try{ var dn=null; try{ dn=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district')));}catch(e){} if(!dn) return true; var dd=null; try{ dd=(OSM_DATA.districts||[]).find(function(d){ return d.name===dn||(d.name||'').replace(' район','')===dn; }); }catch(e){} if(!dd||!dd.p||!dd.p.length) return true; for(var ri=0;ri<dd.p.length;ri++){ if(inFlatPoly(x,z,dd.p[ri])) return true; } return false; }catch(e){ return true; } }
function withinDistrict(x, z, margin){
    margin = margin || 0;
    return x > DIST_MIN_X+margin && x < DIST_MAX_X-margin &&
           z > DIST_MIN_Z+margin && z < DIST_MAX_Z-margin;
}

/* =========================================================
   ПУТИ (ломаные) — общие утилиты
========================================================= */

function buildPath(points){
    const dd = [];
    for(const p of points){
        if(!dd.length || Math.hypot(p[0]-dd[dd.length-1][0], p[1]-dd[dd.length-1][1]) > 0.05){
            dd.push(p);
        }
    }
    const segs = []; let total = 0;
    for(let i=0;i<dd.length-1;i++){
        const [x1,z1]=dd[i], [x2,z2]=dd[i+1];
        const len = Math.hypot(x2-x1,z2-z1) || 0.0001;
        segs.push({x1,z1,x2,z2,len,start:total});
        total += len;
    }
    return { segs, total };
}

function samplePath(path, s, isLoop){
    let d = s;
    if(isLoop) d = ((d%path.total)+path.total)%path.total;
    else d = Math.max(0, Math.min(path.total, d));
    const _segs=path.segs, _n=_segs.length;
    let _hi=(typeof path._h==='number'&&path._h>=0&&path._h<_n)?path._h:0;
    if(_hi>0&&d<_segs[_hi].start) _hi=0;
    for(let _k=_hi;_k<_n;_k++){ const seg=_segs[_k];
        if(d <= seg.start+seg.len+1e-6){
            const t = seg.len>0 ? (d-seg.start)/seg.len : 0;
            path._h=_k;
            return {
                x: seg.x1+(seg.x2-seg.x1)*t, z: seg.z1+(seg.z2-seg.z1)*t,
                tx:(seg.x2-seg.x1)/seg.len, tz:(seg.z2-seg.z1)/seg.len
            };
        }
    }
    path._h=0;
    const last = path.segs[path.segs.length-1];
    if(!last) return {x:0,z:0,tx:0,tz:1};
    return { x:last.x2, z:last.z2, tx:(last.x2-last.x1)/last.len, tz:(last.z2-last.z1)/last.len };
}

function distanceToPath(path, x, z){
    let best = Infinity;
    for(const seg of path.segs){
        const dx=seg.x2-seg.x1, dz=seg.z2-seg.z1;
        const len2 = dx*dx+dz*dz || 1;
        let t = ((x-seg.x1)*dx+(z-seg.z1)*dz)/len2;
        t = Math.max(0,Math.min(1,t));
        const px=seg.x1+dx*t, pz=seg.z1+dz*t;
        const d = Math.hypot(x-px,z-pz);
        if(d<best) best=d;
    }
    return best;
}

function closestS(path, x, z){
    let bestD=Infinity, bestS=0;
    for(const seg of path.segs){
        const dx=seg.x2-seg.x1, dz=seg.z2-seg.z1;
        const len2=dx*dx+dz*dz||1;
        let t=((x-seg.x1)*dx+(z-seg.z1)*dz)/len2;
        t=Math.max(0,Math.min(1,t));
        const px=seg.x1+dx*t, pz=seg.z1+dz*t;
        const d=Math.hypot(x-px,z-pz);
        if(d<bestD){ bestD=d; bestS=seg.start+t*seg.len; }
    }
    return bestS;
}

/* =========================================================
   РЕЛЬЕФ — реальные данные COP30 (30 м, OpenTopography),
   пересэмплированные в локальную метровую сетку игры
========================================================= */

function sampleElevation(x, z){
    const g = ELEV_DATA;
    const fx = (x-g.minX)/(g.maxX-g.minX)*g.segX;
    const fz = (z-g.minZ)/(g.maxZ-g.minZ)*g.segZ;
    const cx = Math.max(0, Math.min(g.segX-0.0001, fx));
    const cz = Math.max(0, Math.min(g.segZ-0.0001, fz));
    const x0 = Math.floor(cx), z0 = Math.floor(cz);
    const x1 = Math.min(x0+1, g.segX), z1 = Math.min(z0+1, g.segZ);
    const tx = cx-x0, tz = cz-z0;
    const w = g.segX+1;
    const v00 = g.values[z0*w+x0], v10 = g.values[z0*w+x1];
    const v01 = g.values[z1*w+x0], v11 = g.values[z1*w+x1];
    // ВАЖНО: считаем высоту ПО ТОЙ ЖЕ диагонали треугольников, что и
    // сам меш земли (indices a,c,b, b,c,d в createGround) — раньше
    // здесь была гладкая билинейная интерполяция, которая с реальной
    // (плоской по треугольникам) поверхностью земли расходится внутри
    // каждой клетки сетки на десятки сантиметров, и дорога/здания то
    // "тонули" в земле, то зависали над ней сбоку.
    if(tx+tz <= 1){
        return v00 + (v10-v00)*tx + (v01-v00)*tz;
    }else{
        const gx = 1-tx, gz = 1-tz;
        return v11 + (v01-v11)*gx + (v10-v11)*gz;
    }
}

function bldNear(x,z,r){/*v158*/
    try{
        if(typeof buildings==='undefined'||!buildings||typeof queryGrid!=='function') return false;
        const c=queryGrid(x,z,r+8);
        for(const idx of c){
            const b=buildings[idx]; if(!b) continue;
            if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r) continue;
            if(typeof distPointToPolygon==='function'&&distPointToPolygon(x,z,b.polygon)<r) return true;
        }
    }catch(e){}
    return false;
}
const PORT_BASIN=[[-120,-1530],[30,-1570],[115,-1560],[115,-1700],[50,-1800],[-150,-1850],[-280,-1750],[-260,-1450]];/*v230: dredged basin from OSM coastline, 5 water-IN + 12 land-OUT point-tested*/
function portCarveY(x,z,y){ try{ var _wet=false; try{ if(typeof PORT_BASIN!=='undefined'&&PORT_BASIN.length&&typeof pointInPolygon==='function'&&pointInPolygon(x,z,PORT_BASIN)) _wet=true; }catch(e){} if(!_wet) return y; try{ if(typeof roadClearance==='function'&&roadClearance(x,z)<=8) return y; }catch(e){} try{ if(typeof onRails==='function'&&onRails(x,z,8)) return y; }catch(e){} try{ if(bldNear(x,z,10)) return y; }catch(e){} if(y<WATER_LEVEL+1.0) return WATER_LEVEL-3.0; return y; }catch(e){ return y; } }
function getTerrainY(x, z){
    try{ return portCarveY(x,z,sampleElevation(x, z)); }catch(e){ return sampleElevation(x, z); }/*v158*/
}

// Увеличенный запас над землёй: на реальном (не идеально плоском)
// рельефе линейная триангуляция земли между её точками могла местами
// разойтись с точной билинейной высотой дороги больше, чем на 0.12 м,
// из-за чего дорога то пряталась под землёй, то наоборот — зависала.
const ROAD_HEIGHT_OFFSET = 0.3;
function getRoadY(x, z){
    return getTerrainY(x, z) + ROAD_HEIGHT_OFFSET;
}

/* =========================================================
   МОСТЫ — полотно дугой поднимается над реальным рельефом
========================================================= */

const BRIDGES = [];       // проезжие/дворовые мосты — по ним едут машины
// Габарит проезда под мостом: кузов ~2.2м + запас. Раньше 3.4 — легковушка
// визуально цепляла балку на спусках (Польский спуск / Греческая).
const BRIDGE_RISE = 4.2; // v57: габарит проезда под любым мостом
const PED_BRIDGE_RISE = 2.2;

function archProfile(t){
    // Слегка выпуклая дуга невысокого пролёта; концы (±12м выносы) — в землю.
    t = Math.max(0, Math.min(1, t));
    return Math.sin(t*Math.PI);
}

await __tick(12,'Мости');
(function buildBridges(){
    for(let ri=0;ri<OSM_DATA.roads.length;ri++){
        const r=OSM_DATA.roads[ri];
        if(!r.bridge) continue;
        if(r.cls !== 'main' && r.cls !== 'service') continue; // пешеходные мосты — отдельно, декоративно
        const points = [];
        for(let i=0;i<r.p.length;i+=2) points.push([r.p[i], r.p[i+1]]);
        // Мост чуть длиннее в обе стороны (пологие съезды + гарантированный
        // габарит над пересекаемой улицей, а не резкий подъём у самой кромки).
        if(points.length>=2){
            const a=points[0], b=points[1];
            const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz)||1;
            points.unshift([a[0]-dx/L*12, a[1]-dz/L*12]);
            const c=points[points.length-2], d=points[points.length-1];
            const ex=d[0]-c[0], ez=d[1]-c[1], EL=Math.hypot(ex,ez)||1;
            points.push([d[0]+ex/EL*12, d[1]+ez/EL*12]);
        }
        const path = buildPath(points);
        if(path.total < 0.5) continue;
        BRIDGES.push({ path, width:r.w, name:r.name||null, roadIdx:ri, cls:r.cls });
    }
})();

function bridgeDeckYAt(bridge, x, z){
    const s = closestS(bridge.path, x, z);
    const pp = samplePath(bridge.path, s, false);
    const t = bridge.path.total>0 ? s/bridge.path.total : 0;
    return getTerrainY(pp.x,pp.z) + archProfile(t)*(bridge.rise||BRIDGE_RISE) + ROAD_HEIGHT_OFFSET;
}

const STAIRS_DRIVE=(OSM_DATA.stairs||[]).filter(f=>Math.min(f.w0,f.w1)>2.6).map(f=>({ax:f.ax,az:f.az,bx:f.bx,bz:f.bz,hw:Math.max(f.w0,f.w1)/2,topH:(f.topH!==undefined)?f.topH:getTerrainY(f.ax,f.az),botH:(f.botH!==undefined)?f.botH:getTerrainY(f.bx,f.bz)}));
function stairYAt(x,z,heading){
    for(const st of STAIRS_DRIVE){
        const dx=st.bx-st.ax, dz=st.bz-st.az;
        const L=Math.hypot(dx,dz)||1;
        const tt=((x-st.ax)*dx+(z-st.az)*dz)/(L*L);
        if(tt<-0.02||tt>1.02) continue;
        const px=st.ax+dx*tt, pz=st.az+dz*tt;
        if(Math.hypot(x-px,z-pz)>st.hw) continue;
        const ang=Math.atan2(dx/L,dz/L);
        let diff=heading-ang;
        while(diff>Math.PI/2) diff-=Math.PI;
        while(diff<-Math.PI/2) diff+=Math.PI;
        if(Math.abs(diff)>0.9) continue;
        return st.topH+(st.botH-st.topH)*Math.max(0,Math.min(1,tt));
    }
    return null;
}
// v85: мосты в пространственной сетке — вместо перебора всех на каждый замер
let __brGrid=null;
function brGrid(){
    if(__brGrid) return __brGrid;
    __brGrid=new Map();
    const CELL=200;
    for(const br of BRIDGES){
        const _bb=brBbox(br);
        const x0=Math.floor((_bb.minX-8)/CELL), x1=Math.floor((_bb.maxX+8)/CELL);
        const z0=Math.floor((_bb.minZ-8)/CELL), z1=Math.floor((_bb.maxZ+8)/CELL);
        for(let cx=x0;cx<=x1;cx++) for(let cz=z0;cz<=z1;cz++){
            const k=cx*100000+cz;
            let a=__brGrid.get(k); if(!a){ a=[]; __brGrid.set(k,a); }
            a.push(br);
        }
    }
    return __brGrid;
}
function computeDrivingY(x, z, heading, refY){
    const _lst=brGrid().get(Math.floor(x/200)*100000+Math.floor(z/200))||BRIDGES;
    for(const br of _lst){
        const _bb=brBbox(br);
        if(x<_bb.minX-8||x>_bb.maxX+8||z<_bb.minZ-8||z>_bb.maxZ+8) continue;
        const halfW = br.width/2+0.6;
        if(distanceToPath(br.path, x, z) < halfW){
            const s = closestS(br.path, x, z);
            const p = samplePath(br.path, s, false);
            const bridgeAngle = Math.atan2(p.tx, p.tz);
            let diff = heading - bridgeAngle;
            while(diff > Math.PI/2) diff -= Math.PI;
            while(diff < -Math.PI/2) diff += Math.PI;
            if(Math.abs(diff) < 0.9){
                const _dy=bridgeDeckYAt(br, x, z);
                if(refY===undefined||Math.abs(refY-_dy)<2.2) return _dy;
            }
        }
    }
    const _ap=deckApproachY(x,z,Math.sin(heading),Math.cos(heading));
    if(_ap!==null) return Math.max(_ap,getRoadY(x,z));
    const sy=stairYAt(x,z,heading);
    if(sy!==null) return sy;
    const af = archFloorAt(x, z);
    if(af!==null) return af;
    return getRoadY(x, z);
}

/* =========================================================
   ПРАВИЛО: ОБЪЕКТЫ СТРОГО ВЫШЕ ЗЕМЛИ
========================================================= */

function clampAboveTerrain(object, radius, minClearance){
    const x=object.position.x, z=object.position.z;
    const samples = [[x,z],[x+radius*0.7,z],[x-radius*0.7,z],[x,z+radius*0.7],[x,z-radius*0.7]];
    let maxTerrainY = -Infinity;
    for(const [sx,sz] of samples){ const ty=getTerrainY(sx,sz); if(ty>maxTerrainY) maxTerrainY=ty; }
    const minYAllowed = maxTerrainY+minClearance;
    if(object.position.y < minYAllowed) object.position.y = minYAllowed;
}

/* =========================================================
   THREE.JS
========================================================= */

let scene, camera, renderer;
try{
    if(typeof THREE === 'undefined') throw new Error('Three.js not loaded');
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x87a6bd);
    // Туман настроен так, чтобы граница прогрузки чанков пряталась в
    // дымке, а не хлопала прямо на виду
    scene.fog = new THREE.Fog(0x87a6bd, 130, CHUNK_SIZE*(LOAD_RADIUS+0.4));
    camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, 0.5, 1600);
    renderer = new THREE.WebGLRenderer({ antialias:!PERF_LOW, powerPreference:'high-performance', logarithmicDepthBuffer:false });
    (function(){/*v321 render guard: object that throws in renderBufferDirect -> hide it once, log to __renderFaults, frame continues*/
        const _orig=renderer.renderBufferDirect;
        if(typeof _orig!=='function') return;
        renderer.renderBufferDirect=function(_c,_s,_g,_m,_o,_p){
            try{ return _orig.call(this,_c,_s,_g,_m,_o,_p); }
            catch(_e){
                try{
                    const F=window.__renderFaults=window.__renderFaults||{};
                    const id=(_o&&_o.uuid)||('nouuid-'+((window.__rfN=(window.__rfN||0)+1)));
                    if(!F[id]){
                        const chain=[]; let _q=_o;
                        for(let _i=0;_i<8&&_q;_i++){ chain.push((_q.name||_q.type)+((_q.userData&&_q.userData.chunk)?'['+_q.userData.chunk+']':'')); _q=_q.parent; }
                        const attrs={}; const A=(_g&&_g.attributes)||{};
                        for(const k in A){ const a=A[k]; attrs[k]=(a==null)?'NULL':((a.isInterleavedBufferAttribute?'interleaved':(a.isInstancedBufferAttribute?'instanced':(a.isBufferAttribute?'buffer':typeof a)))+' n='+a.count); }
                        F[id]={type:(_o&&_o.type)||'?',name:(_o&&_o.name)||'?',chain:chain.join(' < '),
                            count:(_o&&_o.count!==undefined)?_o.count:null,
                            instanceColor:(_o&&_o.isInstancedMesh)?((_o.instanceColor)?('ok n='+_o.instanceColor.count):'null'):'-',
                            instanceMatrix:(_o&&_o.isInstancedMesh)?((_o.instanceMatrix)?('ok n='+_o.instanceMatrix.count):'null'):'-',
                            attrs:attrs,msg:String((_e&&_e.message)||_e)};
                        console.error('[RENDER-FAULT]',F[id]);
                    }
                }catch(_e2){}
                try{ if(_o) _o.visible=false; }catch(_e3){}
                return undefined;
            }
        };
    })();
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = false;
    document.getElementById('game').appendChild(renderer.domElement);
}catch(e){
    document.getElementById('game').innerHTML =
        '<div style="color:white;padding:30px;font-family:Arial"><h2>Не вдалося завантажити 3D-рушій</h2>' +
        '<p>Перевір підключення до інтернету та перезавантаж сторінку.</p></div>';
    throw e;
}

scene.add(new THREE.HemisphereLight(0xbfdcff, 0x39402e, 0.85));
const sun = new THREE.DirectionalLight(0xffffff, 0.95);
sun.position.set(150,220,110);
scene.add(sun);

/* =========================================================
   MATERIALS (общие для всех чанков — при выгрузке чанка их
   удалять нельзя, удаляется только геометрия конкретного чанка)
========================================================= */

const groundMat      = new THREE.MeshLambertMaterial({ vertexColors:true });
const roadMatMain    = new THREE.MeshLambertMaterial({ color:0x333436, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
const roadMatService = new THREE.MeshLambertMaterial({ color:0x333436, polygonOffset:true, polygonOffsetFactor:-3, polygonOffsetUnits:-3 });
const roadMatPed     = new THREE.MeshLambertMaterial({ color:0xd6c096, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
const roadMatBridge  = new THREE.MeshLambertMaterial({ color:0x333436 });
const sidewalkMat    = new THREE.MeshLambertMaterial({ color:0x84878c, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
const pedEdgeMat     = new THREE.MeshLambertMaterial({ vertexColors:true, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
const markMat        = new THREE.MeshBasicMaterial({ color:0xf4f4f0, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
const buildingMat    = new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide });
const passageOpenMat = new THREE.MeshBasicMaterial({ color:0x0b0b0a, side:THREE.DoubleSide });
const passageFrameMat= new THREE.MeshLambertMaterial({ color:0xe7dcc2, side:THREE.DoubleSide });
const fenceMat        = new THREE.MeshLambertMaterial({ color:0x2e2b26, side:THREE.DoubleSide });

/* =========================================================
   БАТЧЕР ГЕОМЕТРИИ — build() теперь НЕ добавляет меш на сцену
   сам (нужно для чанков: вызывающий код решает, в какую группу
   его добавить и когда её удалить)
========================================================= */

function createMeshMerger(material, useColors){
    const positions=[], colors=[], indices=[];
    let vertCount = 0;
    return {
        add(posArray, idxArray, colorRGB){
            for(let i=0;i<posArray.length;i++) positions.push(posArray[i]);
            if(useColors){
                const n = posArray.length/3;
                for(let i=0;i<n;i++){ colors.push(colorRGB[0],colorRGB[1],colorRGB[2]); }
            }
            for(let i=0;i<idxArray.length;i++) indices.push(idxArray[i]+vertCount);
            vertCount += posArray.length/3;
        },
        build(){
            if(positions.length===0) return null;
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions,3));
            if(useColors) geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
            geometry.setIndex(indices);
            geometry.computeVertexNormals();
            if(material.map){
                const uvs=[];
                for(let vi=0;vi<positions.length;vi+=3){ uvs.push(positions[vi]*0.25, positions[vi+2]*0.25); }
                geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
            }
            const mesh = new THREE.Mesh(geometry, material);
            mesh.frustumCulled = true;
            return mesh;
        }
    };
}

/* =========================================================
   WORLD DATA
========================================================= */

const buildings = [];       // {polygon,minX,maxX,minZ,maxZ,baseY,lowY} — коллизии, ВСЕГДА в памяти целиком
const trafficCars = [];
const checkpoints = [];
const destructibles = [];   // деревья/светофоры текущих ЗАГРУЖЕННЫХ чанков

/* =========================================================
   ПРОСТРАНСТВЕННАЯ СЕТКА ДЛЯ ЗДАНИЙ (коллизии — всегда полная,
   не зависит от того, что сейчас видно на экране)
========================================================= */

const GRID_CELL = 36;
const buildingGrid = new Map();

function gridKey(cx,cz){ return cx*100003+cz; }

function addToGrid(bIndex, b){
    const cx0=Math.floor(b.minX/GRID_CELL), cx1=Math.floor(b.maxX/GRID_CELL);
    const cz0=Math.floor(b.minZ/GRID_CELL), cz1=Math.floor(b.maxZ/GRID_CELL);
    for(let cx=cx0;cx<=cx1;cx++){
        for(let cz=cz0;cz<=cz1;cz++){
            const k = gridKey(cx,cz);
            let arr = buildingGrid.get(k);
            if(!arr){ arr=[]; buildingGrid.set(k,arr); }
            arr.push(bIndex);
        }
    }
}

function queryGrid(x,z,radius){
    const cx0=Math.floor((x-radius)/GRID_CELL), cx1=Math.floor((x+radius)/GRID_CELL);
    const cz0=Math.floor((z-radius)/GRID_CELL), cz1=Math.floor((z+radius)/GRID_CELL);
    const out = [];
    for(let cx=cx0;cx<=cx1;cx++){
        for(let cz=cz0;cz<=cz1;cz++){
            const arr = buildingGrid.get(gridKey(cx,cz));
            if(arr) for(const i of arr) out.push(i);
        }
    }
    return out;
}

/* =========================================================
   УЛИЦЫ
========================================================= */

const STREETS = OSM_DATA.roads.map(r=>{
    const points=[];
    for(let i=0;i<r.p.length;i+=2) points.push([r.p[i], r.p[i+1]]);
    return { name:r.name||null, width:r.w, oneWay:!!r.o, cls:r.cls, bridge:!!r.bridge, points };
});
for(const st of STREETS){
    st.path = buildPath(st.points);
    let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const [x,z] of st.points){
        if(x<minX)minX=x; if(x>maxX)maxX=x;
        if(z<minZ)minZ=z; if(z>maxZ)maxZ=z;
    }
    st.bbox = {minX,maxX,minZ,maxZ};
}

const DRIVABLE_STREETS = STREETS.filter(s => (s.cls==='main'||s.cls==='service') && s.path.total>10);
const MAIN_STREETS = STREETS.filter(s => s.cls==='main' && s.path.total>10);

/* =========================================================
   ГРАФ УЛИЦ: машина едет улицей от края до края и на перекрёстке
   продолжает прямо (предпочитает то же название), а не
   разворачивается в конце каждого короткого OSM-сегмента.
   Число машин на улице пропорционально её длине.
========================================================= */
STREETS.forEach((s,i)=>{ s._idx=i; });
/* v20: пространственный индекс улиц по сегментам (паддинг 12м). */
const STREET_CELL = 60;
const STREET_PAD = 12;
const streetGrid = new Map();
function streetCellKey(cx,cz){ return cx*100003+cz; }
await __tick(18,'Сітка вулиць');
(function initStreetGrid(){
    for(const st of STREETS){
        const segs = st.path.segs;
        for(let k=0;k<segs.length;k++){
            const sg = segs[k];
            const ax=Math.min(sg.x1,sg.x2)-STREET_PAD, bx=Math.max(sg.x1,sg.x2)+STREET_PAD;
            const az=Math.min(sg.z1,sg.z2)-STREET_PAD, bz=Math.max(sg.z1,sg.z2)+STREET_PAD;
            const cx0=Math.floor(ax/STREET_CELL), cx1=Math.floor(bx/STREET_CELL);
            const cz0=Math.floor(az/STREET_CELL), cz1=Math.floor(bz/STREET_CELL);
            for(let cx=cx0;cx<=cx1;cx++) for(let cz=cz0;cz<=cz1;cz++){
                const key=streetCellKey(cx,cz);
                let arr=streetGrid.get(key); if(!arr){arr=[];streetGrid.set(key,arr);}
                arr.push(st._idx);
            }
        }
    }
})();
let streetQueryStamp = 0;
function queryStreets(x,z,range){
    const out=[]; const stamp=++streetQueryStamp;
    const cx0=Math.floor((x-range)/STREET_CELL), cx1=Math.floor((x+range)/STREET_CELL);
    const cz0=Math.floor((z-range)/STREET_CELL), cz1=Math.floor((z+range)/STREET_CELL);
    for(let cx=cx0;cx<=cx1;cx++) for(let cz=cz0;cz<=cz1;cz++){
        const arr=streetGrid.get(streetCellKey(cx,cz)); if(!arr) continue;
        for(const i of arr){ const st=STREETS[i]; if(st._q===stamp) continue; st._q=stamp; out.push(st); }
    }
    return out;
}
let streetBoxStamp = 0;
function queryStreetsBox(minX,maxX,minZ,maxZ){
    const out=[]; const stamp=++streetBoxStamp;
    const cx0=Math.floor(minX/STREET_CELL), cx1=Math.floor(maxX/STREET_CELL);
    const cz0=Math.floor(minZ/STREET_CELL), cz1=Math.floor(maxZ/STREET_CELL);
    for(let cx=cx0;cx<=cx1;cx++) for(let cz=cz0;cz<=cz1;cz++){
        const arr=streetGrid.get(streetCellKey(cx,cz)); if(!arr) continue;
        for(const i of arr){ const st=STREETS[i]; if(st._qb===stamp) continue; st._qb=stamp; out.push(st); }
    }
    return out;
}
// P2: улицы, чьи сегменты попадают в прямоугольник. Берём из готовой сетки streetGrid вместо перебора всех 21 530
// улиц; сортировка по _idx сохраняет прежний порядок обхода (выбор парковочных мест зависит от порядка).
function chunkStreets(minX,maxX,minZ,maxZ){
    const a=queryStreetsBox(minX,maxX,minZ,maxZ);
    a.sort((p,q)=>p._idx-q._idx);
    return a;
}
const TRAFFIC_MIN_LEN = 30;
const TRAFFIC_STREETS = DRIVABLE_STREETS.filter(s=>s.path.total>=TRAFFIC_MIN_LEN);
if(!TRAFFIC_STREETS.length) TRAFFIC_STREETS.push(...DRIVABLE_STREETS);
const TRAFFIC_SET=new Set(TRAFFIC_STREETS);
const TRAFFIC_CUM=(()=>{ let a=0; const arr=[]; for(const s of TRAFFIC_STREETS){ a+=s.path.total; arr.push(a); } arr.total=a; return arr; })();
function pickWeightedStreet(){
    const r=Math.random()*TRAFFIC_CUM.total;
    let lo=0, hi=TRAFFIC_CUM.length-1;
    while(lo<hi){ const m=(lo+hi)>>1; if(TRAFFIC_CUM[m]<r) lo=m+1; else hi=m; }
    return TRAFFIC_STREETS[lo];
}
function stopBlockedAt(x,z,r){/*v157*/
    try{
        if(typeof stopsByChunk==='undefined'||!stopsByChunk) return false;
        if(typeof STOP_POINTS==='undefined'||!STOP_POINTS) return false;
        const c=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const l=stopsByChunk.get(chunkKeyOf(c[0]+ax,c[1]+az));
            if(l)for(const si of l){
                const s=STOP_POINTS[si]; if(!s) continue;
                const dx=s.x-x,dz=s.z-z,rr=r+7.5;
                if(dx*dx+dz*dz<rr*rr) return true;
            }
        }
    }catch(e){}
    return false;
}
function findClearSpawnWeighted(radius, maxTries){
    for(let attempt=0; attempt<maxTries; attempt++){
        const street=pickWeightedStreet();
        const s=Math.random()*street.path.total;
        const p=samplePath(street.path, s, false);
        if(circleHitsBuilding({x:p.x,z:p.z}, radius+0.6)) continue;
        if(onRails(p.x,p.z,2.5)) continue;
        if(stopBlockedAt(p.x,p.z,2.2)) continue;/*v157*/
        if(nearTreePoint(p.x,p.z,radius+1.5)) continue;/*v263 no spawn inside trees*/
        if(signNear(p.x,p.z,radius+1.0)) continue;/*v263*/
        { let _cl263=false; try{ for(const _dd263 of destructibles){ var _k263=_dd263.kind; if(_k263!=='car'&&_k263!=='parked'&&_k263!=='tree'&&_k263!=='light') continue; if(Math.abs(_dd263.x-p.x)>150||Math.abs(_dd263.z-p.z)>150) continue; if(Math.hypot(_dd263.x-p.x,_dd263.z-p.z)<radius+2.2){ _cl263=true; break; } } }catch(e){} if(_cl263) continue; }/*v263 no spawn inside objects*/
        try{ var _pp292=samplePath(street.path,s,false); var _hw292=Math.max(street.width||6,6)/2+1.8; var _fd292=false; var _sd292=[1,-1]; for(var _qi292=0;_qi292<2;_qi292++){ var _qx292=p.x+(-_pp292.tz)*_sd292[_qi292]*_hw292, _qz292=p.z+_pp292.tx*_sd292[_qi292]*_hw292, _ok292=true; try{ if(circleHitsBuilding({x:_qx292,z:_qz292},radius+0.6)) _ok292=false; }catch(e){} try{ if(_ok292&&onRails(_qx292,_qz292,2.5)) _ok292=false; }catch(e){} try{ if(_ok292&&nearTreePoint(_qx292,_qz292,radius+1.5)) _ok292=false; }catch(e){} try{ if(_ok292&&signNear(_qx292,_qz292,radius+1.0)) _ok292=false; }catch(e){} if(_ok292){ p.x=_qx292; p.z=_qz292; _fd292=true; break; } } if(!_fd292) continue; }catch(e){}/*v292 shoulder spawn*//*v293 no center fallback*/
        return { street, s, p };
    }
    return null;
}
const streetNodeCache=new Map();
function bridgeCommitAhead(street,s,dir){
    try{
        if(!street||street.bridge) return false;
        const rem=dir>0?street.path.total-s:s;
        if(rem>15||rem<0) return false;
        const end=dir>0?1:0;
        const L=streetLinks(street,end);
        for(const e of L){ if(e.st&&e.st.bridge) return true; }
    }catch(e){}
    return false;
}
function bridgeAtGrade(c,x,z){
    try{
        if(!c||!c.bridge) return true;
        if(typeof BRIDGES==='undefined'||!BRIDGES) return false;
        for(const bb of BRIDGES){
            if(bb.roadIdx!==c._idx) continue;
            const bs=closestS(bb.path,x,z);
            const pp=samplePath(bb.path,bs,false);
            return Math.abs(bridgeDeckYAt(bb,pp.x,pp.z)-getTerrainY(x,z))<2.5;
        }
    }catch(e){}
    return false;
}
function streetLinks(st, end){
    const key=st._idx+':'+end;
    let L=streetNodeCache.get(key);
    if(L) return L;
    L=[];
    const pe=end===0? samplePath(st.path,0,false) : samplePath(st.path,st.path.total,false);
    const ax=end===1? pe.tx : -pe.tx, az=end===1? pe.tz : -pe.tz;
    for(const c of queryStreets(pe.x,pe.z,12)){
        if(c===st) continue;
        if(!TRAFFIC_SET.has(c)) continue;
        const p0=samplePath(c.path,0,false);
        if(Math.hypot(p0.x-pe.x,p0.z-pe.z)<12&&!c.oneWay||Math.hypot(p0.x-pe.x,p0.z-pe.z)<12&&c.oneWay){
            const dot=ax*p0.tx+az*p0.tz;
            const ang=Math.acos(Math.max(-1,Math.min(1,dot)));
            let score=ang+(c.name&&c.name===st.name?-0.5:0)+(c.path.total<25?1.0:0);
            L.push({st:c,dir:1,s:0,score:score});
        }
        if(!c.oneWay){
            const p1=samplePath(c.path,c.path.total,false);
            if(Math.hypot(p1.x-pe.x,p1.z-pe.z)<12){
                const dot=ax*(-p1.tx)+az*(-p1.tz);
                const ang=Math.acos(Math.max(-1,Math.min(1,dot)));
                let score=ang+(c.name&&c.name===st.name?-0.5:0)+(c.path.total<25?1.0:0);
                L.push({st:c,dir:-1,s:c.path.total,score:score});
            }
        }
    // v26/v35: стыки-Т (тот же кандидат из индекса 12м)
    {
        const d=distanceToPath(c.path,pe.x,pe.z);
        if((!c.bridge||bridgeAtGrade(c,pe.x,pe.z))&&d<=10) {
        const s=closestS(c.path,pe.x,pe.z);
        if(s<2||s>c.path.total-2) continue;
        const pp=samplePath(c.path,s,false);
        for(const dir of [1,-1]){
            if(c.oneWay&&dir<0) continue;
            let dup=false;
            for(const e of L){ if(e.st===c&&e.dir===dir){dup=true;break;} }
            if(dup) continue;
            const dot=ax*pp.tx*dir+az*pp.tz*dir;
            const ang=Math.acos(Math.max(-1,Math.min(1,dot)));
            const score=ang+(c.name&&c.name===st.name?-0.5:0)+(c.path.total<25?1.0:0)+0.3;
            L.push({st:c,dir,s:s,score:score});
        }
        }
    }
    }
    L.sort((a,b)=>a.score-b.score);
    streetNodeCache.set(key,L);
    return L;
}

function tooCloseToAnyStreet(x,z,margin,exclude){
    for(const st of queryStreets(x,z,margin+12)){
        if(st===exclude) continue;
        const bb = st.bbox;
        if(x<bb.minX-margin||x>bb.maxX+margin||z<bb.minZ-margin||z>bb.maxZ+margin) continue;
        // Та же эффективная ширина, что и у видимого полотна
        // (main>=6, service>=5), иначе кромки не совпадают с проверкой.
        const effW = Math.max(st.width, st.cls==='main'?6:(st.cls==='service'?5:2.5));
        if(distanceToPath(st.path,x,z) < effW/2+margin) return true;
    }
    return false;
}
// Точка лежит внутри полотна дороги старшего класса (мосты не в счёт —
// там развязка по высоте). Нужно, чтобы service-ветка начиналась от кромки
// главной дороги, а не от её оси, и ped не лежал поверх проезжей части.
function insideHigherRoad(x,z,cls,exclude){
    for(const st of queryStreets(x,z,8)){
        if(st===exclude||st.bridge) continue;
        if(cls==='service'){ if(st.cls!=='main') continue; }
        else if(cls==='ped'){ if(st.cls!=='main'&&st.cls!=='service') continue; }
        else continue;
        const bb = st.bbox;
        if(x<bb.minX||x>bb.maxX||z<bb.minZ||z>bb.maxZ) continue;
        const effW = Math.max(st.width, st.cls==='main'?6:(st.cls==='service'?5:2.5));
        var _mg292=effW/2-0.15; try{ if(cls==='ped') _mg292=effW/2+0.1; }catch(e){} if(distanceToPath(st.path,x,z) < _mg292) return true;/*v292 paths end at edge*/
    }
    return false;
}

/* =========================================================
   ЧАНКИ — деление района на клетки CHUNK_SIZE, предрасчёт того,
   что в какой клетке лежит (один раз при старте — дёшево, это
   просто группировка ссылок, без построения геометрии)
========================================================= */

function chunkOf(x,z){
    return [Math.floor((x-DIST_MIN_X)/CHUNK_SIZE), Math.floor((z-DIST_MIN_Z)/CHUNK_SIZE)];
}
function chunkKeyOf(cx,cz){ return cx+','+cz; }
const CHUNK_MAX_CX = Math.floor((DIST_MAX_X-DIST_MIN_X)/CHUNK_SIZE);
const CHUNK_MAX_CZ = Math.floor((DIST_MAX_Z-DIST_MIN_Z)/CHUNK_SIZE);
function chunkInRange(cx,cz){ return cx>=0 && cz>=0 && cx<=CHUNK_MAX_CX && cz<=CHUNK_MAX_CZ; }

const buildingsByChunk = new Map();
const passagesByChunk  = new Map();
const signalsByChunk   = new Map();
const crossingsByChunk = new Map();
const treesByChunk     = new Map();
const signsByChunk     = new Map();

function bucketPush(map, key, val){
    let arr = map.get(key);
    if(!arr){ arr=[]; map.set(key,arr); }
    arr.push(val);
}

/* ---- здания: коллизии считаем для ВСЕХ сразу (дёшево — числа),
   визуальный меш строится позже, по чанкам ---- */
const BLDG_NUDGE={"B002657":[1.9,0.42],"B002856":[0.84,-2.33],"B003867":[2.24,-0.45],"B003939":[1.8,0.25],"B004572":[2.13,0.23],"B004973":[1.88,-0.48],"B006112":[1.7,1.92],"B006566":[-0.37,-2.41],"B007009":[0.19,-2.71],"B007019":[-0.28,2.01],"B007701":[0.14,-1.86],"B008075":[-2.07,0.6],"B009735":[-0.18,2.05],"B010048":[0.19,-2.32],"B010049":[0.24,-2.87],"B011100":[-0.63,1.91],"B011128":[-1.86,-0.21],"B011129":[-1.97,-0.22],"B011307":[0.42,-2.14],"B012345":[-2.04,-1.4],"B012431":[-1.86,1.22],"B012454":[-1.86,1.22],"B012567":[1.7,-1.21],"B012640":[-1.38,-2.4],"B012641":[-1.17,-2.05],"B012899":[-1.9,-0.6],"B012901":[-1.97,-0.62],"B012918":[-1.78,-1.51],"B013230":[2.1,2.04],"B013276":[0.24,2.13],"B013319":[-2.75,-1.16],"B013137":[1.15,0.36],"B013682":[-1.95,0.89],"B013686":[-2.24,0.98],"B013772":[2.58,0.28],"B013821":[-1.75,0.83],"B014054":[-0.95,-2.43],"B014057":[-0.91,-1.88],"B014103":[-1.74,0.75],"B014213":[-1.76,0.4],"B014467":[-0.57,-1.97],"B014507":[-1.62,0.96],"B014837":[-2.05,-0.54],"B014903":[-2.16,-0.2],"B014904":[-2.23,0.25],"B015030":[-2.66,-0.79],"B016644":[2.32,-1.31],"B016658":[-1.6,0.89],"B017110":[-0.9,-1.78],"B017164":[2.18,-0.3],"B017656":[-0.66,-1.71],"B017791":[-1.72,1.46],"B017792":[-1.81,1.54],"B017972":[-0.92,-1.82],"B018210":[-1.81,-0.3],"B018364":[-1.44,-1.31],"B018366":[-1.79,-2.06],"B018365":[-0.92,-0.89],"B013336":[0.58,-2.44],"B013565":[2.75,-0.45],"B013570":[2.75,-0.45],"B025999":[-2.0,-1.2],"B018367":[-0.86,-1.03],"B013792":[-0.79,-0.78],"B013594":[0.35,0.36],"B019060":[-2.14,-1.48],"B019272":[0.16,2.69],"B019429":[1.79,0.18],"B019470":[-0.54,2.71],"B019981":[0.07,-2.04],"B020274":[-2.82,-0.07],"B021078":[-1.34,-0.08],"B021080":[0.37,1.62],"B021114":[0.59,-2.75],"B022423":[-0.46,-1.98],"B022424":[-0.47,-2],"B022426":[-0.47,-2.04],"B022431":[-0.53,-2.27],"B022432":[-0.44,-1.87],"B022477":[-0.44,-1.88],"B022485":[-0.42,-1.8],"B022486":[-0.41,-1.77],"B022493":[-0.56,-2.41],"B023803":[1.52,-2.16],"B024469":[2.48,-0.15],"B024615":[-0.57,-1.46],"B024734":[2.26,-0.6],"B024794":[-0.73,-2],"B024914":[-0.34,-2.07],"B025435":[1.1,-1.66],"B025471":[-1.13,1.49],"B025472":[-1.13,1.49],"B025810":[-1.46,-1.23],"B026057":[1.96,1.62],"B026105":[1.73,1.42],"B026272":[1.23,-2],"B027707":[-1.83,-1.76],"B027747":[-0.6,-1.7],"B027971":[0.39,-2.53],"B027972":[0.33,-2.13],"B028500":[-0.77,-1.96],"B030204":[-0.26,-2.06],"B030273":[-1.25,1.69],"B030425":[-1.7,1.47],"B031432":[-1.48,-2.01],"B031941":[-2.24,0.95],"B031942":[-2.07,1.27],"B032171":[0.85,1.59],"B032182":[-0.53,-1.94],"B032183":[-0.57,-2.11],"B032191":[0.5,2.06],"B032212":[1.65,-0.9],"B032713":[-1.18,2.61],"B033790":[-1.81,0.22],"B033797":[-2.54,0.25],"B035263":[-0.47,1.92],"B035486":[-1.83,0.46],"B035556":[-0.77,-1.79],"B035640":[-1.77,-0.5],"B035642":[-2.28,-0.65],"B035676":[-2.83,0.45],"B036329":[0.06,-2.12],"B036358":[0.08,-2.98],"B036412":[0.05,-1.94],"B036702":[0.07,-2.24],"B036961":[0.83,-1.01],"B037150":[-1.48,-0.84],"B037351":[0.35,2.43],"B037421":[-0.43,-2.19],"B037428":[1.15,-1.56],"B037950":[-0.54,-2.08],"B038128":[-2.28,0.37],"B038491":[-1.81,0.19],"B038726":[-1.51,-1.23],"B039036":[-2.02,-1.01],"B039518":[-0.58,-2.91],"B040263":[0.05,-1.94],"B040266":[2.93,-0.42],"B040268":[2.58,-0.37],"B040299":[1.88,-0.28],"B040323":[2.26,-0.32],"B040491":[-1.82,-0.25],"B040517":[2.41,0.06],"B041303":[0.98,1.23],"B041361":[-1.2,-1.9],"B041363":[-1.31,-2.08],"B041373":[-1.8,-2.23],"B041609":[-1.79,-1.76],"B042495":[2.27,0.08],"B042535":[1.94,0.08],"B042651":[-2.06,-0.14],"B042652":[-2.06,-0.14],"B043157":[-2.63,0.11],"B043179":[-2.79,-0.18],"B043180":[-2.39,-0.16],"B043299":[1.82,1.74],"B043318":[-1.5,-0.85],"B043321":[-1.21,-0.88],"B043364":[1.71,1.35],"B043461":[-2.45,0.45],"B043489":[0.29,1.92],"B043555":[0.3,1.93],"B043837":[-0.15,-2.21],"B043857":[-2.22,0.04],"B043917":[2.06,-0.2],"B044014":[-2.47,0.15],"B044099":[-1.33,-0.97],"B044100":[-1.96,-1.43],"B044101":[-2.05,-1.32],"B044102":[-1.96,-1.27],"B044116":[2.07,-0.18],"B045783":[-2.06,-0.03],"B046280":[0.27,-2.83],"B046412":[-0.59,-2.09],"B047565":[-1.37,-1.74],"B047649":[-1.98,0.84],"B047650":[-2.05,0.87],"B047651":[-2.2,0.94],"B047652":[-1.94,1.11],"B048317":[1.14,1.94],"B048361":[-0.81,-2.68]};
await __tick(30,'Будинки');
/*@XINLINE:bldg_shove299*/
const BLDG_SHOVE301={"B000015":[-0.13,1.22],"B000204":[-0.56,-0.06],"B000223":[-0.14,1.34],"B000237":[-0.1,1.11],"B000266":[-0.07,1.52],"B000668":[0.23,-1.77],"B000846":[-0.34,-1.08],"B000989":[1.45,0.15],"B001008":[1.24,-0.21],"B001029":[1.24,-0.21],"B001537":[0.66,0.07],"B001562":[0.32,-1.06],"B001655":[-0.65,0.15],"B002073":[0.64,-1.81],"B002098":[0.57,0.07],"B002109":[1.3,0.61],"B002115":[0.57,-1.62],"B002116":[-0.54,-0.12],"B002117":[1.07,0.48],"B002118":[0.8,0.18],"B002483":[0.59,0.67],"B002661":[-0.5,0.13],"B002918":[-0.06,1.87],"B002964":[-0.97,-1.08],"B002974":[-0.11,0.93],"B003001":[-0.13,1.89],"B003009":[-1.62,-0.18],"B003010":[1.99,0.16],"B003073":[0.93,0.03],"B003076":[0.18,-1.62],"B003134":[0.22,-1.91],"B003961":[0.71,0.12],"B003962":[-1.59,-0.13],"B004117":[-1.96,-0.18],"B004234":[-0.6,0.48],"B004451":[-1.22,-0.11],"B004585":[-1.35,-1.29],"B004964":[-0.6,-1.23],"B005026":[1.0,1.26],"B005387":[0.83,1.01],"B005460":[0.17,-0.79],"B005610":[-0.16,-0.66],"B005674":[0.38,-1.85],"B005688":[0.28,-1.15],"B005851":[-0.33,1.59],"B005852":[0.44,-1.85],"B005853":[-0.39,1.67],"B005888":[0.34,-1.49],"B005910":[0.41,-1.91],"B005961":[0.4,-1.89],"B005988":[-0.18,-0.75],"B006167":[-0.41,1.93],"B006252":[-1.58,0.33],"B006278":[1.38,-0.13],"B006297":[0.22,-0.66],"B006327":[0.11,-0.49],"B006359":[0.46,-0.97],"B006421":[-0.12,1.01],"B006593":[1.73,-0.33],"B006597":[0.46,-0.97],"B006598":[0.35,-0.61],"B006725":[-1.63,-0.17],"B006733":[-1.99,0.12],"B006784":[1.22,-0.59],"B006865":[-0.39,1.45],"B006888":[-1.03,0.85],"B007040":[-0.25,-0.91],"B007049":[-0.09,0.75],"B007089":[0.63,-0.79],"B007119":[0.15,0.53],"B007136":[-0.14,1.82],"B007140":[-1.02,-0.13],"B007455":[0.81,-0.87],"B007655":[-0.85,-0.07],"B007811":[-1.63,0.15],"B007985":[-0.6,-0.06],"B008137":[-0.29,-0.42],"B008142":[-0.78,-0.07],"B008187":[0.56,0.2],"B008217":[1.08,-0.04],"B008328":[-0.35,0.5],"B008382":[-1.46,-1.0],"B008383":[0.01,-0.54],"B008400":[-0.82,-0.35],"B008402":[-1.49,-0.64],"B008707":[-0.35,0.37],"B009453":[1.05,0.07],"B010269":[0.42,1.6],"B010294":[-0.03,-1.43],"B010513":[-0.16,1.45],"B010544":[0.48,-0.64],"B010972":[-0.93,0.83],"B011126":[-0.99,-0.08],"B011296":[1.61,-1.04],"B011309":[-0.51,1.9],"B011310":[-1.97,0.08],"B011311":[1.02,-0.03],"B011343":[0.4,0.45],"B012237":[-0.05,-1.27],"B012256":[1.83,0.67],"B012260":[1.6,0.48],"B012262":[1.12,0.13],"B012540":[-0.66,0.01],"B012665":[0.71,0.1],"B012697":[-1.01,-0.11],"B012698":[-0.89,-0.1],"B012916":[-0.65,1.68],"B013005":[-0.66,-0.19],"B013065":[-1.3,-0.07],"B013069":[-1.02,-0.59],"B013074":[-0.19,1.12],"B013097":[-1.55,-0.72],"B013137":[1.38,0.43],"B013151":[-0.62,-0.16],"B013171":[0.56,0.08],"B013173":[0.51,0.08],"B013179":[-1.71,-0.23],"B013589":[-0.46,-0.76],"B013594":[0.83,0.86],"B018294":[0.06,-0.59],"B018629":[-0.84,0.25],"B018705":[-0.48,0.58],"B018728":[-0.65,0.04],"B018775":[-1.31,0.03],"B018788":[1.25,-0.02],"B018859":[-0.06,0.5],"B019269":[-0.01,-0.52],"B019293":[0.41,-0.66],"B019561":[-0.63,-0.15],"B019739":[0.35,-0.48],"B019808":[0.32,-0.44],"B019815":[0.35,-0.48],"B020068":[0.36,-0.49],"B020166":[0.58,-0.6],"B020168":[-0.01,-0.77],"B021169":[-0.93,-0.55],"B021170":[-0.57,-0.34],"B021180":[-0.58,-0.42],"B021356":[-1.34,-0.56],"B021361":[-1.2,-0.72],"B021391":[-0.5,-0.06],"B021413":[0.48,-0.78],"B021414":[0.84,-1.37],"B021536":[1.71,-0.99],"B021566":[1.48,0.27],"B021657":[0.14,-0.85],"B021974":[-0.1,-0.56],"B022569":[0.83,-0.17],"B022580":[-0.23,-1.03],"B022581":[-0.38,-0.35],"B022602":[-0.25,1.28],"B022637":[-0.14,-0.66],"B022638":[0.0,-1.14],"B022956":[-1.35,-0.77],"B023918":[-1.2,0.07],"B023942":[-1.27,0.05],"B023946":[-1.09,-0.73],"B023973":[-0.04,-1.03],"B024203":[-0.43,-1.11],"B024297":[1.53,0.86],"B024298":[0.18,1.79],"B024574":[-0.97,-0.77],"B024733":[1.25,0.96],"B024831":[0.35,0.64],"B024904":[1.17,-0.02],"B024910":[-0.31,0.43],"B025082":[0.4,-0.51],"B025083":[-0.78,-0.46],"B025223":[-1.12,-0.89],"B025277":[0.92,-1.18],"B025303":[0.82,-1.04],"B025314":[-0.71,-0.54],"B025322":[0.68,-0.84],"B025326":[-0.53,-0.41],"B025337":[0.98,-1.45],"B025338":[0.05,-1.1],"B025406":[-1.28,-0.39],"B025438":[1.69,-0.46],"B025439":[-1.22,1.55],"B025604":[-1.37,0.78],"B025692":[-0.66,0.89],"B025719":[-0.66,0.89],"B025741":[1.21,1.0],"B025744":[-1.13,1.44],"B025961":[0.49,-0.18],"B025962":[1.04,-0.39],"B026041":[-0.92,-0.69],"B026070":[-1.23,1.57],"B026098":[-0.48,-0.38],"B026155":[0.54,-0.94],"B026267":[-0.44,-0.49],"B026274":[0.89,0.47],"B026300":[0.93,-1.24],"B026308":[1.15,-0.33],"B026511":[-0.56,-0.05],"B026628":[-1.86,-0.25],"B026667":[1.58,-0.65],"B026669":[0.98,0.0],"B026760":[1.27,0.2],"B026843":[1.31,-0.43],"B026915":[-1.16,-0.01],"B027020":[0.58,0.3],"B027193":[0.2,-1.98],"B027216":[0.55,0.01],"B027232":[-1.41,-0.03],"B027303":[0.46,-0.66],"B027476":[0.51,-0.74],"B027478":[1.05,-1.44],"B027501":[-0.11,-0.81],"B027551":[0.34,-1.77],"B027556":[0.57,-0.24],"B028157":[-0.55,0.61],"B028923":[1.31,-0.66],"B028936":[1.78,0.54],"B028999":[0.02,1.82],"B029430":[-0.1,-1.75],"B029445":[0.1,1.97],"B029481":[1.61,-0.1],"B029515":[-0.64,1.49],"B029524":[0.26,-1.01],"B029539":[-0.3,1.19],"B030490":[1.0,-1.17],"B030756":[1.81,0.06],"B031550":[-0.8,0.48],"B031576":[-0.6,0.4],"B031598":[-0.35,1.33],"B031599":[-0.42,1.61],"B031602":[-0.33,1.29],"B031658":[-1.6,1.07],"B032378":[-1.13,0.05],"B032862":[-0.07,-0.71],"B033153":[-0.43,-1.04],"B033161":[0.02,0.51],"B033656":[0.12,1.08],"B033672":[-1.64,0.09],"B033817":[-0.69,-1.8],"B033841":[-1.06,-0.31],"B033845":[-1.77,-0.49],"B034001":[0.07,1.26],"B034219":[-0.07,-1.12],"B034249":[-1.2,0.05],"B034275":[-0.63,0.03],"B034429":[-1.09,0.18],"B034484":[1.55,-0.02],"B035254":[-0.19,-0.7],"B035282":[-0.25,1.24],"B035358":[-0.51,-0.16],"B035749":[-1.9,0.21],"B035751":[1.79,0.16],"B035901":[-0.75,-0.13],"B036175":[-0.08,0.99],"B036251":[-1.28,-0.03],"B036324":[0.05,-1.47],"B036325":[0.05,-1.4],"B036326":[0.04,-1.27],"B036328":[0.05,-1.35],"B036330":[0.02,-0.62],"B036331":[0.03,-1.21],"B036335":[0.04,-1.41],"B036338":[0.02,-0.93],"B036339":[-0.02,0.77],"B036340":[0.03,-1.07],"B036387":[0.04,-1.18],"B036395":[0.03,-0.85],"B036400":[0.05,-1.38],"B036401":[0.05,-1.25],"B036402":[0.03,-0.83],"B036404":[0.06,-1.97],"B036409":[0.05,-1.63],"B036415":[-0.6,0.02],"B036428":[1.09,-0.04],"B036440":[-1.61,0.05],"B036441":[-1.15,0.04],"B036446":[-1.1,-0.03],"B036700":[1.13,-0.05],"B036720":[1.19,-0.17],"B036725":[-0.88,-0.02],"B037382":[-0.02,1.1],"B037395":[0.14,0.74],"B037397":[-0.21,-1.06],"B037539":[-0.81,1.01],"B037769":[1.25,-0.43],"B037830":[-0.98,0.18],"B037880":[-0.19,-0.99],"B037897":[-0.14,-0.85],"B038174":[0.6,-0.77],"B038213":[-1.8,-0.12],"B038224":[-0.11,-0.69],"B038273":[-1.58,0.22],"B038356":[0.55,-0.11],"B038583":[1.71,-0.25],"B038585":[-0.1,-0.64],"B038607":[-1.74,0.38],"B038674":[1.18,-0.18],"B038713":[-1.05,0.19],"B039055":[-0.62,-0.72],"B039141":[-0.66,0.84],"B039286":[-0.52,-0.58],"B039298":[1.75,-0.17],"B039299":[0.84,-0.17],"B040133":[-1.81,-0.05],"B040262":[0.04,-1.69],"B040725":[-0.68,-0.61],"B040814":[-0.71,0.05],"B040882":[-1.02,0.14],"B040904":[0.18,1.71],"B040934":[-0.2,-1.27],"B041157":[-0.55,0.5],"B041159":[-0.69,0.22],"B041223":[-0.15,-0.61],"B041261":[-0.87,0.93],"B041618":[-0.8,-0.8],"B041695":[0.5,1.35],"B041697":[0.51,0.67],"B041962":[1.12,-0.06],"B041963":[1.09,-0.02],"B042147":[-0.02,-0.82],"B042305":[0.73,0.56],"B044544":[-0.02,-1.6],"B044583":[-0.78,-0.83],"B044589":[-0.01,-1.86],"B044608":[1.91,-0.41],"B044616":[-1.02,0.91],"B045622":[-0.17,1.8],"B045711":[0.75,0.63],"B045754":[-0.94,-0.09],"B045922":[0.11,-1.13],"B046063":[0.07,-0.77],"B046278":[0.12,-1.5],"B046632":[0.39,-0.66],"B046642":[0.4,1.71],"B046643":[0.24,1.01],"B046735":[-0.75,0.85],"B046739":[-0.64,0.69],"B046765":[0.63,-0.58],"B046780":[0.16,0.61],"B046948":[-0.65,-1.72],"B047012":[-0.83,-0.17],"B047022":[-0.72,-0.16],"B047195":[-0.19,-0.84],"B047363":[0.21,0.52],"B047393":[0.25,0.71],"B048446":[0.21,0.79],"B048549":[1.92,0.21],"B048727":[-0.62,-0.16],"B048731":[0.56,0.08],"B048962":[0.23,-1.77],"B049193":[-1.28,-0.39],"B049224":[1.05,-1.44],"B049254":[-0.3,1.19],"B049338":[-0.81,1.01],"B049388":[0.63,-0.58],"B049553":[0.29,-1.38],"B049567":[0.77,0.15],"B049779":[-0.76,-0.48],"B049844":[-0.77,1.61],"B049876":[1.12,0.37],"B049913":[-0.49,-1.92],"B050099":[0.01,-1.22],"B050796":[-0.91,-0.44],"B050806":[-0.79,0.28],"B050813":[-1.2,0.75],"B050820":[-0.2,-1.77],"B050821":[-1.23,0.38],"B050822":[-1.45,0.45],"B050979":[-0.82,-0.39],"B050980":[0.85,0.18],"B051077":[-1.77,-0.06],"B051103":[0.42,-0.93],"B051105":[-0.54,-0.38]};/*v301 addr low-conf graze, roads are etalon*/
const BLDG_SHOVE302={"B026465":[-0.28,-0.72]};/*v302 spot graze*/
const BLDG_DROP299=["B002512","B007757","B009736","B010049","B015206","B018345","B020274","B020563","B025353","B025354","B025380","B025444","B025522","B025668","B025669","B025670","B025802","B025941","B025966","B026126","B026127","B026128","B027718","B027719","B027890","B030785","B031864","B034309","B035675","B035676","B037726","B037727","B038102","B038292","B039526","B040266","B040891","B043100","B043476","B043477","B043921","B046280","B046541","B050414","B093378","B093431","B093560","B093605","B093780","B093910","B094029","B094085","B094144","B094186","B094203","B094618","B094653","B094721","B095108","B095528","B095537","B095557","B095573","B095616","B095700","B095789","B095857","B095894","B095901","B096135","B096389","B096446","B096484","B096544","B096729","B096757","B096846","B096918","B097020","B097123","B097149","B097158","B097213","B097398","B097857","B097904","B098170","B098260","B098263","B098268","B098291","B098551","B098580","B098688","B099240","B099343","B099434","B099464","B099475","B099502","B099519","B099543","B099690","B099697","B099757","B100068","B100156","B100203","B100218","B100228","B100292","B100303","B100761","B101146","B101556","B101679","B101699","B101752","B101801","B101807","B101865","B102044","B102049","B102145","B102186","B102223","B102252","B102298","B102306","B102510","B102590","B102720","B102836","B102985","B103191","B103216","B103576","B103612","B103617","B103804","B103849","B103984","B103986","B104008","B104052","B104265","B104331","B104372","B104497","B104556","B104703","B104734","B104760","B104788","B104858","B104880","B104955","B105095","B105150","B105167","B105356","B105392","B105444","B105507","B105526","B105595","B105785","B105799","B105881","B106065","B106092","B106171","B106332","B106876","B106883","B107111","B107192","B107248","B107368","B107377","B107437","B107618","B107683","B107800","B107940","B107942","B108097","B108125","B108434","B108486","B108529","B108536","B108569","B108764","B108937","B109124","B109552","B109564","B109610","B109688","B109701","B109709","B109837","B109844","B109866","B110007","B110040","B110110","B110131","B110609","B110774","B110992","B111221","B111299","B111325","B111348","B111576","B111578","B111724","B111814","B111928","B111957","B112122","B112128","B112141","B112149","B112183","B112450","B112607","B112611","B112704","B112821","B112847","B112880","B112917","B113208","B113317","B113380","B113567","B113580","B114048","B114242","B114258","B114377","B114434","B114449","B114859","B114958","B115231","B115238","B115374","B115584","B116057","B116262","B116472","B116624","B116823","B116864","B116883","B116888","B117000","B117135","B117477","B117643","B117811","B117907","B117935","B117983","B118126","B118236","B118341","B118381","B118516","B118652","B118702","B119017","B119190","B119359","B119523","B119524","B119560","B119588","B119666","B119695","B119866","B119921","B120043","B120431","B120835","B120895","B121419","B121568","B121636","B121642","B121718","B121785","B121891","B122060","B122123","B122224","B122859","B122920","B123097","B123115","B123274","B123742","B124414","B124741","B124816","B124843","B124946","B125074","B125220","B125322","B125396","B125453","B125561","B125562","B125817","B126143","B126264","B126350","B126369","B126768","B126809","B126843","B126922","B126954","B127178","B127309","B127592","B127770","B127783","B127789","B128075","B128095","B128185","B128204","B128252","B128550","B128576","B128826","B128834","B128920","B128932","B129135","B129231","B129236","B129259","B129332","B129337","B129541","B129615","B130144","B130338","B130374","B130427","B130470","B130498","B130655","B130892","B130908","B131142","B131317","B131368","B131640","B131739","B132300","B132414","B132421","B132436","B132522","B132741","B132945","B133004","B133083","B133251","B133280","B133419","B133866","B134419","B134509","B135051","B135120","B135361","B135386","B135690","B135699","B135857","B136043","B136320","B136326","B136566","B136937","B137026","B137278","B137318","B137351","B137426","B137890","B137901","B138986","B139342","B139521","B140227","B140311","B140541","B140569","B141114","B141200","B141371","B141522","B141602","B142236","B142395","B142453","B142644","B142700","B143909","B144085","B144368","B144384","B144444","B144679","B145155","B145223","B145675","B146355","B147456","B147715","B148459","B148688","B149336","B149422","B149449","B149794","B149986","B150556","B150700","B150862","B151601","B151841","B152318","B153333","B154672","B154963","B155236","B155467","B156263","B156755","B158133","B158295","B158304","B159406","B159549","B160381","B160848","B161009","B161095","B161326","B161669","B161896","B162518","B163356","B163616","B164190","B164333","B164430","B164649","B164867","B165469","B165634","B166124","B166192","B166671","B167165","B167894","B168783","B168947","B169477","B170171","B170722","B172934"];/*v299 auto-drop junk singletons*/
(function initBuildings(){
    // P8: в OSM_DATA.buildings есть 849 пар зданий с одинаковым контуром (с точностью 0.2 м) и высотой. Оба экземпляра рисовались
    // в одном месте (мерцание z-fighting «задвоение»), оба давали коллизию и двойной адрес-табличкой. Оставляем первое по порядку.
    try{
        const _seen=new Set(), _keep=[]; let _dropped=0; const _o2n271=new Map(), _k2n271=new Map(); let _oi271=-1;
        for(const _b of OSM_DATA.buildings){ _oi271++;
            try{ const _sv299=(typeof BLDG_SHOVE299!=='undefined')?BLDG_SHOVE299[_b.id]:null; if(_sv299){ for(let _sk299=0;_sk299<_b.p.length;_sk299+=2){ _b.p[_sk299]+=_sv299[0]; _b.p[_sk299+1]+=_sv299[1]; } } }catch(e){}/*v299 shove*/
            try{ const _sv301=(typeof BLDG_SHOVE301!=='undefined')?BLDG_SHOVE301[_b.id]:null; if(_sv301){ for(let _sk301=0;_sk301<_b.p.length;_sk301+=2){ _b.p[_sk301]+=_sv301[0]; _b.p[_sk301+1]+=_sv301[1]; } } }catch(e){}/*v301 shove*/
            try{ const _sv302=(typeof BLDG_SHOVE302!=='undefined')?BLDG_SHOVE302[_b.id]:null; if(_sv302){ for(let _sk302=0;_sk302<_b.p.length;_sk302+=2){ _b.p[_sk302]+=_sv302[0]; _b.p[_sk302+1]+=_sv302[1]; } } }catch(e){}/*v302 shove*/
            try{ if(typeof window.__dd299==='undefined'){ window.__dd299={}; if(typeof BLDG_DROP299!=='undefined') for(var _di299=0;_di299<BLDG_DROP299.length;_di299++) window.__dd299[BLDG_DROP299[_di299]]=1; } if(window.__dd299[_b.id]){ _dropped++; continue; } }catch(e){}/*v299 drop*/
            const _p=_b.p, _k=[];
            for(let _i=0;_i<_p.length;_i+=2) _k.push(Math.round(_p[_i]*5)*100003+Math.round(_p[_i+1]*5));
            _k.sort((a,c)=>a-c);
            const _key=_k.join(',')+'|'+Math.round((_b.h||0)*10);
            if(_seen.has(_key)){ _dropped++; _o2n271.set(_oi271,_k2n271.get(_key)); continue; }
            _seen.add(_key); _k2n271.set(_key,_keep.length); _o2n271.set(_oi271,_keep.length); _keep.push(_b);
        }
        if(_dropped){ OSM_DATA.buildings=_keep; window.__dupBuildingsDropped=_dropped; try{ window.__origToNew271=_o2n271; }catch(e){} }
    }catch(_e){}
    for(let i=0;i<OSM_DATA.buildings.length;i++){
        const b = OSM_DATA.buildings[i];
        const pts = [];
        for(let k=0;k<b.p.length;k+=2) pts.push([b.p[k], b.p[k+1]]);
        const _ng=BLDG_NUDGE[b.id];
        if(_ng){ for(const q of pts){ q[0]+=_ng[0]; q[1]+=_ng[1]; } }
        if(pts.length<3) continue;

        let baseY=-Infinity, lowY=Infinity, minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
        let cx=0, cz=0;
        for(const [x,z] of pts){
            const y=getTerrainY(x,z);
            if(y>baseY) baseY=y;
            if(y<lowY) lowY=y;
            if(x<minX)minX=x; if(x>maxX)maxX=x;
            if(z<minZ)minZ=z; if(z>maxZ)maxZ=z;
            cx+=x; cz+=z;
        }
        cx/=pts.length; cz/=pts.length;

        buildings.push({ polygon:pts, minX,maxX,minZ,maxZ, baseY, lowY, vis:false });/*v271*/
        addToGrid(i, buildings[i]);

        const [gx,gz] = chunkOf(cx,cz);
        bucketPush(buildingsByChunk, chunkKeyOf(gx,gz), i);
    }
})();

/* =========================================================
   АРКИ + ДВОРЫ-КОЛОДЦЫ — реальные проёмы 2-4 м в стенах домов,
   за аркой внутренний двор, где можно припарковаться и выехать
   через ту же или другую арку. Дома с арками строятся не сплошным
   экструдом, а стенами с разрывами + перемычка над аркой, пол
   тоннеля/двора и крыша-кольцо. Коллизии и высота пола учитывают
   тоннели и двор.
========================================================= */

const ARCH_H = 3.4;
const ARCH_W_MIN = 2.4, ARCH_W_MAX = 3.6;
const YARD_LIFT = 0.12;
const archData = new Map();
const passageArch = new Set();

function segSegInt(ax,az,bx,bz,cx,cz,dx,dz){
    const d1x=bx-ax, d1z=bz-az, d2x=dx-cx, d2z=dz-cz;
    const den=d1x*d2z-d1z*d2x;
    if(Math.abs(den)<1e-9) return null;
    const tt=((cx-ax)*d2z-(cz-az)*d2x)/den;
    const uu=((cx-ax)*d1z-(cz-az)*d1x)/den;
    if(tt<-1e-6||tt>1+1e-6||uu<-1e-6||uu>1+1e-6) return null;
    return {x:ax+d1x*tt, z:az+d1z*tt, t:tt, u:uu};
}
function polyAreaAbs(pts){
    let a=0;
    for(let i=0;i<pts.length;i++){
        const p=pts[i], q=pts[(i+1)%pts.length];
        a+=p[0]*q[1]-q[0]*p[1];
    }
    return Math.abs(a)/2;
}
function polyCentroid2(pts){
    let cx=0, cz=0;
    for(const p of pts){ cx+=p[0]; cz+=p[1]; }
    return [cx/pts.length, cz/pts.length];
}

// P7: вспомогательные функции для тоннелей во двор
const ARCH_CLEAN_TUNNELS=true;   // false — полностью прежняя геометрия всех арок (откат одной константой)
function convexHull2(pts){                 // цепочка Эндрю, возвращает контур против часовой (x,z)
    const P=pts.map(p=>[p[0],p[1]]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cr=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const lo=[]; for(const p of P){ while(lo.length>=2&&cr(lo[lo.length-2],lo[lo.length-1],p)<=1e-9) lo.pop(); lo.push(p); }
    const up=[]; for(let i=P.length-1;i>=0;i--){ const p=P[i]; while(up.length>=2&&cr(up[up.length-2],up[up.length-1],p)<=1e-9) up.pop(); up.push(p); }
    lo.pop(); up.pop(); return lo.concat(up);
}
function signedArea2(poly){ let a=0; for(let i=0;i<poly.length;i++){ const p=poly[i], q=poly[(i+1)%poly.length]; a+=p[0]*q[1]-q[0]*p[1]; } return a/2; }
function archHullOk(hull, outer){          // двор целиком внутри контура здания, не ближе 0.5 м к фасаду
    if(hull.length<3) return false;
    for(let i=0;i<hull.length;i++){
        const p=hull[i], q=hull[(i+1)%hull.length];
        if(!pointInPolygon(p[0],p[1],outer)) return false;
        if(distPointToPolygon(p[0],p[1],outer)<0.5) return false;
        const L=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.max(1,Math.ceil(L/1.0));
        for(let k=1;k<n;k++){ const t=k/n; if(!pointInPolygon(p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t,outer)) return false; }
    }
    return polyAreaAbs(hull)>25;
}
function hullHasEdge(hull,a,b){           // торец тоннеля [a,b] целиком лежит на ОДНОМ ребре контура двора (оно может быть длиннее торца)
    for(let i=0;i<hull.length;i++){ const p=hull[i], q=hull[(i+1)%hull.length];
        if(distPointToSegment(a[0],a[1],p[0],p[1],q[0],q[1])<0.05&&distPointToSegment(b[0],b[1],p[0],p[1],q[0],q[1])<0.05) return true; }
    return false;
}
await __tick(48,'Арки');
/*@XINLINE:yard_data*/
function hasThroughPass(ug){/*v157*/
    try{
        const bp=new Map();
        for(const g of ug){
            let a=bp.get(g.pi);
            if(!a){a=[];bp.set(g.pi,a);}
            a.push(g);
            if(a.length>=2) return true;
        }
    }catch(e){}
    return false;
}
function yardInnerFor(bi){/*v157*/
    try{
        if(typeof YARD_DATA==='undefined') return null;
        if(!window.__yardMap){
            try{
                if(window.__origToNew271){ window.__yardMap=new Map(); for(const k in YARD_DATA){ var _nk271=window.__origToNew271.get(+k); if(_nk271===undefined) continue; if(!window.__yardMap.has(_nk271)) window.__yardMap.set(_nk271,YARD_DATA[k]); } }
                else { window.__yardMap=new Map(); for(const k in YARD_DATA){ window.__yardMap.set(+k,YARD_DATA[k]); } }
            }catch(e){ try{ window.__yardMap=new Map(); for(const k in YARD_DATA){ window.__yardMap.set(+k,YARD_DATA[k]); } }catch(e2){} }
        }/*v271 yards reindexed through dedup map*/
        if(window.__yardMap.has(bi)){
            const f=window.__yardMap.get(bi);
            const ring=[]; for(let i=0;i<f.length;i+=2) ring.push([f[i],f[i+1]]);
            if(ring.length>2) return ring;
        }
    }catch(e){}
    return null;
}
(function initArches(){
    const byB = new Map();
    for(let pi=0;pi<OSM_DATA.passages.length;pi++){
        const ps=OSM_DATA.passages[pi];
        const minx=Math.min(ps.x1,ps.x2)-14, maxx=Math.max(ps.x1,ps.x2)+14;
        const minz=Math.min(ps.z1,ps.z2)-14, maxz=Math.max(ps.z1,ps.z2)+14;
        const seen=new Set();
        const cx0=Math.floor(minx/GRID_CELL), cx1=Math.floor(maxx/GRID_CELL);
        const cz0=Math.floor(minz/GRID_CELL), cz1=Math.floor(maxz/GRID_CELL);
        for(let cx=cx0;cx<=cx1;cx++) for(let cz=cz0;cz<=cz1;cz++){
            const arr=buildingGrid.get(gridKey(cx,cz));
            if(!arr) continue;
            for(const bi of arr){
                if(seen.has(bi)) continue; seen.add(bi);
                const b=buildings[bi];
                if(b.maxX<minx||b.minX>maxx||b.maxZ<minz||b.minZ>maxz) continue;
                let la=byB.get(bi);
                if(!la){ la=[]; byB.set(bi,la); }
                la.push(pi);
            }
        }
    }
    for(const entry of byB){
        const bi=entry[0], plist=entry[1];
        const rec=buildings[bi];
        const outer=rec.polygon;
        const gaps=[];
        for(const pi of plist){
            const ps=OSM_DATA.passages[pi];
            let dx=ps.x2-ps.x1, dz=ps.z2-ps.z1;
            const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
            const ax=ps.x1-dx*12, az=ps.z1-dz*12, bx=ps.x2+dx*12, bz=ps.z2+dz*12;
            const w=Math.max(ARCH_W_MIN,Math.min(ARCH_W_MAX,ps.w||3.2));
            for(let e=0;e<outer.length;e++){
                const c=outer[e], d=outer[(e+1)%outer.length];
                const hit=segSegInt(ax,az,bx,bz,c[0],c[1],d[0],d[1]);
                if(hit){let exx=d[0]-c[0],ezz=d[1]-c[1];const eL=Math.hypot(exx,ezz)||1e-9;let enx=ezz/eL,enz=-exx/eL;const c0=polyCentroid2(outer);if(enx*(c0[0]-hit.x)+enz*(c0[1]-hit.z)<0){enx=-enx;enz=-enz;}gaps.push({x:hit.x,z:hit.z,w:w,dx:dx,dz:dz,pi:pi,nx:enx,nz:enz});}
            }
        }
        if(!gaps.length) continue;
        const ug=[];
        for(const g of gaps){
            let found=null;
            for(const hh of ug){ if(Math.hypot(g.x-hh.x,g.z-hh.z)<2.2){ found=hh; break; } }
            if(found){ found.w=Math.max(found.w,g.w); }
            else ug.push({x:g.x,z:g.z,w:g.w,dx:g.dx,dz:g.dz,pi:g.pi,nx:g.nx,nz:g.nz});
        }
        const cc=polyCentroid2(outer);
        const ccx=cc[0], ccz=cc[1];
        let R=0;
        for(const p of outer) R+=Math.hypot(p[0]-ccx,p[1]-ccz);
        R/=outer.length;
        let inner=null;
        const depths=[5.5,4.5,3.5,2.5];
        for(const dep of depths){
            if(R-dep<3.5) continue;
            const sc=(R-dep)/R;
            const cand=outer.map(p=>[ccx+(p[0]-ccx)*sc, ccz+(p[1]-ccz)*sc]);
            let ok=true;
            for(const p of cand){ if(!pointInPolygon(p[0],p[1],outer)){ ok=false; break; } }
            if(ok&&polyAreaAbs(cand)>45){ inner=cand; break; }
        }
        if(!inner){
            const s=Math.min(3.5,R*0.35);
            if(s>1.5){
                const cand=[[ccx-s,ccz-s],[ccx+s,ccz-s],[ccx+s,ccz+s],[ccx-s,ccz+s]];
                let ok=true;
                for(const p of cand){ if(!pointInPolygon(p[0],p[1],outer)){ ok=false; break; } }
                if(ok) inner=cand;
            }
        }
        let hasThrough=false;
        try{ hasThrough=hasThroughPass(ug); }catch(e){}/*v157*/
        try{
            if(typeof yardInnerFor==='function'){
                const _yr=yardInnerFor(bi);
                if(_yr){ inner=_yr; }
                else if(!hasThrough){ inner=null; }
            }else if(!hasThrough){ inner=null; }
        }catch(e){}
        const slots=[];
        if(!inner){
            const byPass=new Map();
            for(const g of ug){
                let arr=byPass.get(g.pi);
                if(!arr){ arr=[]; byPass.set(g.pi,arr); }
                arr.push(g);
            }
            for(const arr of byPass.values()){
                arr.sort((aa,bb)=>((aa.x*arr[0].dx+aa.z*arr[0].dz)-(bb.x*arr[0].dx+bb.z*arr[0].dz)));
                if(arr.length>=2){
                    for(let k=0;k+1<arr.length;k+=2){
                        slots.push({x1:arr[k].x,z1:arr[k].z,x2:arr[k+1].x,z2:arr[k+1].z,w:Math.max(arr[k].w,arr[k+1].w),dead:false});
                    }
                    if(arr.length%2===1){
                        const g=arr[arr.length-1];
                        let vx=g.dx, vz=g.dz;
                        const toCx=ccx-g.x, toCz=ccz-g.z;
                        if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }if(g.nx!==undefined&&Math.abs(g.nx*vx+g.nz*vz)<0.90){ vx=-g.nx; vz=-g.nz; }
                        let ex=null;
                        for(let e=0;e<outer.length;e++){
                            const c=outer[e], d=outer[(e+1)%outer.length];
                            const hit=segSegInt(g.x,g.z,g.x+vx*80,g.z+vz*80,c[0],c[1],d[0],d[1]);
                            if(hit&&Math.hypot(hit.x-g.x,hit.z-g.z)>1.0&&(!ex||hit.t<ex.t)) ex=hit;
                        }
                        if(ex&&Math.hypot(ex.x-g.x,ex.z-g.z)<34) slots.push({x1:g.x,z1:g.z,x2:ex.x,z2:ex.z,w:g.w,dead:false});
                        else slots.push({x1:g.x,z1:g.z,x2:g.x+vx*9,z2:g.z+vz*9,w:g.w,dead:true});
                    }
                }else{
                    const g=arr[0];
                    let vx=g.dx, vz=g.dz;
                    const toCx=ccx-g.x, toCz=ccz-g.z;
                    if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }if(g.nx!==undefined&&Math.abs(g.nx*vx+g.nz*vz)<0.90){ vx=-g.nx; vz=-g.nz; }
                    let ex=null;
                    for(let e=0;e<outer.length;e++){
                        const c=outer[e], d=outer[(e+1)%outer.length];
                        const hit=segSegInt(g.x,g.z,g.x+vx*80,g.z+vz*80,c[0],c[1],d[0],d[1]);
                        if(hit&&Math.hypot(hit.x-g.x,hit.z-g.z)>1.0&&(!ex||hit.t<ex.t)) ex=hit;
                    }
                    if(ex&&Math.hypot(ex.x-g.x,ex.z-g.z)<34) slots.push({x1:g.x,z1:g.z,x2:ex.x,z2:ex.z,w:g.w,dead:false});
                    else slots.push({x1:g.x,z1:g.z,x2:g.x+vx*9,z2:g.z+vz*9,w:g.w,dead:true});
                }
            }
            for(const g of ug) passageArch.add(g.pi);
            if(!slots.length) continue;
            const mouths2=[];
            for(const ss of slots){ mouths2.push([ss.x1,ss.z1,ss.w]); mouths2.push([ss.x2,ss.z2,ss.w]); }
            archData.set(bi,{inner:null,tunnels:[],slots:slots,mouths:mouths2,baseY:rec.baseY,lowY:rec.lowY});
            continue;
        }
        // P7: раньше направление тоннеля бралось из OSM-линии прохода, а при расхождении >25° подставлялась НАРУЖНАЯ нормаль (-n),
        // луч шёл от здания, ничего не находил и тоннель «падал» на ближайшую вершину двора: косые тоннели (у 640 из 1897 угол к фасаду
        // >11°, у 397 — >30°), длиной от 9 см до 87 м, с потолком на фиксированные 3.4 м ВЫШЕ пола у фасада вместо перемычки фасада.
        // Теперь: тоннель — прямая призма по ВНУТРЕННЕЙ нормали ребра фасада, ширина = проём фасада; торец — плоскость на глубине L,
        // двор = выпуклая оболочка (старый двор + торцы тоннелей) -> стыки без щелей и косых кусков.
        const tunnelsN=[]; let curInner=inner;
        try{ const h0=convexHull2(inner); if(signedArea2(h0)*signedArea2(inner)<0) h0.reverse(); if(archHullOk(h0,outer)) curInner=h0; }catch(e){}   // выпуклый двор: торцы тоннелей всегда лежат на его границе
        const oN=outer.length;
        const keptEnds=[];
        for(const g of ug){
            let be=-1, bdist=1e9;
            for(let e=0;e<oN;e++){ const c=outer[e], d=outer[(e+1)%oN]; const dd=distPointToSegment(g.x,g.z,c[0],c[1],d[0],d[1]); if(dd<bdist){ bdist=dd; be=e; } }
            if(be<0||bdist>1.0) continue;
            const c=outer[be], d=outer[(be+1)%oN];
            const eL=Math.hypot(d[0]-c[0],d[1]-c[1])||1, ux=(d[0]-c[0])/eL, uz=(d[1]-c[1])/eL;
            let nx=uz, nz=-ux; if(nx*(ccx-g.x)+nz*(ccz-g.z)<0){ nx=-nx; nz=-nz; }   // внутрь здания
            const hw=g.w/2+0.15, s0=(g.x-c[0])*ux+(g.z-c[1])*uz;
            let done=false;
            for(let k=0;k<=24&&!done;k++){
                for(const sg of (k===0?[1]:[1,-1])){
                    const s=s0+sg*k*0.5; if(s<hw+0.3||s>eL-hw-0.3) continue;
                    const px=c[0]+ux*s, pz=c[1]+uz*s;
                    // глубина до ПЕРВОГО касания двора полосой тоннеля: центральный и два боковых луча + вершины двора внутри полосы
                    let L=Infinity;
                    for(const off of [0,-hw,hw]){
                        const ox=px-nz*off, oz=pz+nx*off;
                        for(let e=0;e<curInner.length;e++){ const q=curInner[e], r=curInner[(e+1)%curInner.length];
                            const h=segSegInt(ox+nx*0.05,oz+nz*0.05,ox+nx*40,oz+nz*40,q[0],q[1],r[0],r[1]); if(h){ const t=Math.hypot(h.x-ox,h.z-oz); if(t<L) L=t; } }
                    }
                    for(const q of curInner){ const al=(q[0]-px)*nx+(q[1]-pz)*nz, lat=Math.abs((q[0]-px)*(-nz)+(q[1]-pz)*nx); if(al>0.3&&lat<=hw&&al<L) L=al; }
                    if(!isFinite(L)){   // полоса не касается двора: берём ближайшую по нормали вершину двора в полосе ±6 м
                        for(const q of curInner){ const al=(q[0]-px)*nx+(q[1]-pz)*nz, lat=Math.abs((q[0]-px)*(-nz)+(q[1]-pz)*nx); if(al>0.8&&lat<6&&al<L) L=al; }
                    }
                    if(!isFinite(L)||L<0.3||L>30) continue;
                    // призма тоннеля внутри контура здания
                    let okRect=true;
                    for(let a2=0.3;a2<=L&&okRect;a2+=0.5){ for(const sd of [-hw,hw]){ if(!pointInPolygon(px+nx*a2-nz*sd,pz+nz*a2+nx*sd,outer)){ okRect=false; break; } } }
                    if(!okRect) continue;
                    // не пересекается с уже принятыми тоннелями этого здания
                    let clash=false; for(const t0 of tunnelsN){ if(Math.hypot(t0.x1-px,t0.z1-pz)<t0.hw+hw+0.6){ clash=true; break; } }
                    if(clash) continue;
                    const eA=[px+nx*L-nz*hw, pz+nz*L+nx*hw], eB=[px+nx*L+nz*hw, pz+nz*L-nx*hw];
                    let cand=convexHull2(curInner.concat([eA,eB]));
                    if(signedArea2(cand)*signedArea2(inner)<0) cand.reverse();       // та же ориентация обхода, что у исходного двора
                    const ends=keptEnds.concat([[eA,eB]]);
                    let good=archHullOk(cand,outer);
                    for(const pr of ends){ if(good&&!hullHasEdge(cand,pr[0],pr[1])) good=false; }
                    if(!good) continue;
                    curInner=cand; keptEnds.push([eA,eB]);
                    tunnelsN.push({x1:px,z1:pz,x2:px+nx*L,z2:pz+nz*L,w:g.w,nx:nx,nz:nz,hw:hw,L:L,pi:g.pi});
                    done=true; break;
                }
            }
        }
        // P7 (v152): ВСЕ входы сохраняются. Если для КАЖДОГО проёма здания получилась чистая призма — берём её.
        // Иначе (здание «нечистое») остаётся прежняя геометрия для всего здания, помечается tunnel.legacy=true.
        if(ARCH_CLEAN_TUNNELS&&tunnelsN.length>0&&tunnelsN.length===ug.length){
            const mouthsN=[]; for(const tt of tunnelsN){ mouthsN.push([tt.x1,tt.z1,tt.w]); mouthsN.push([tt.x2,tt.z2,tt.w]); passageArch.add(tt.pi); }
            archData.set(bi,{inner:curInner,tunnels:tunnelsN,slots:[],mouths:mouthsN,baseY:rec.baseY,lowY:rec.lowY});
            continue;
        }
        // --- legacy: прежний код без изменений (для зданий, где чистая призма невозможна) ---
        const tunnels=[];
        for(const g of ug){
            let vx=g.dx, vz=g.dz;
            const toCx=ccx-g.x, toCz=ccz-g.z;
            if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }if(g.nx!==undefined&&Math.abs(g.nx*vx+g.nz*vz)<0.90){ vx=-g.nx; vz=-g.nz; }
            let best=null;
            for(let e=0;e<inner.length;e++){
                const c=inner[e], d=inner[(e+1)%inner.length];
                const hit=segSegInt(g.x,g.z,g.x+vx*60,g.z+vz*60,c[0],c[1],d[0],d[1]);
                if(hit&&(!best||hit.t<best.t)) best=hit;
            }
            let ix, iz;
            if(best){ ix=best.x; iz=best.z; }
            else{
                let bd=Infinity;
                for(const p of inner){
                    const dd=Math.hypot(p[0]-g.x,p[1]-g.z);
                    if(dd<bd){ bd=dd; ix=p[0]; iz=p[1]; }
                }
            }
            tunnels.push({x1:g.x,z1:g.z,x2:ix,z2:iz,w:g.w});
            passageArch.add(g.pi);
        }
        if(!tunnels.length) continue;
        const mouths=[];
        for(const tt of tunnels){ mouths.push([tt.x1,tt.z1,tt.w]); mouths.push([tt.x2,tt.z2,tt.w]); }
        for(const _lt of tunnels) _lt.legacy=true; // P7: прежняя геометрия, чистая призма невозможна
        archData.set(bi,{inner:inner,tunnels:tunnels,slots:[],mouths:mouths,baseY:rec.baseY,lowY:rec.lowY});
    }
})();

function archFloorAt(x,z){
    const cands=queryGrid(x,z,14);
    for(const idx of cands){
        const a=archData.get(idx);
        if(!a) continue;
        const b=buildings[idx];
        if(x<b.minX-3||x>b.maxX+3||z<b.minZ-3||z>b.maxZ+3) continue;
        for(const tt of a.tunnels){
            if(distPointToSegment(x,z,tt.x1,tt.z1,tt.x2,tt.z2)<tt.w/2+0.5){
                // P7: раньше везде возвращалась отметка двора, а нарисованный пол шёл скатом от улицы -> ступенька/«проваливание» до 1 м и более
                if(tt.nx===undefined) return a.baseY+YARD_LIFT;
                if(tt._yo===undefined){ try{ tt._yo=Math.min(getTerrainY(tt.x1,tt.z1)+0.10,a.baseY+0.35); }catch(e){ tt._yo=a.baseY+YARD_LIFT; } }
                let t=((x-tt.x1)*tt.nx+(z-tt.z1)*tt.nz)/Math.max(0.5,tt.L); t=Math.max(0,Math.min(1,t));
                return tt._yo+((a.baseY+YARD_LIFT)-tt._yo)*t;
            }
        }
        for(const ss of a.slots){
            if(distPointToSegment(x,z,ss.x1,ss.z1,ss.x2,ss.z2)<ss.w/2+0.5) return a.baseY+YARD_LIFT;
        }
        if(a.inner&&pointInPolygon(x,z,a.inner)) return a.baseY+YARD_LIFT;
    }
    return null;
}
function nearArchMouth(a,x,z,radius){
    for(const m of a.mouths){
        if(Math.hypot(x-m[0],z-m[1])<m[2]/2+radius+0.7) return true;
    }
    return false;
}
function wallQuadInto(merger,x1,z1,x2,z2,y0,y1,col){
    merger.add([x1,y0,z1, x2,y0,z2, x1,y1,z1, x2,y1,z2],[0,1,2,1,3,2],col);
}
function splitEdgeGaps(x1,z1,x2,z2,gaps){
    const dx=x2-x1, dz=z2-z1;
    const len=Math.hypot(dx,dz)||1;
    const segs=[];
    for(const g of gaps){
        const proj=((g.x-x1)*dx+(g.z-z1)*dz)/(len*len);
        if(proj<-0.02||proj>1.02) continue;
        const px=x1+dx*Math.max(0,Math.min(1,proj)), pz=z1+dz*Math.max(0,Math.min(1,proj));
        if(Math.hypot(g.x-px,g.z-pz)>0.9) continue;
        const hw=(g.w/2+0.15)/len;
        segs.push([Math.max(0,proj-hw),Math.min(1,proj+hw)]);
    }
    segs.sort((aa,bb)=>aa[0]-bb[0]);
    const walls=[];
    let cur=0;
    for(const s of segs){
        if(s[0]>cur+0.005) walls.push([cur,Math.min(1,s[0])]);
        cur=Math.max(cur,s[1]);
    }
    if(cur<0.995) walls.push([cur,1]);
    return {walls:walls, lintels:segs.filter(s=>s[1]>0&&s[0]<1)};
}
function driveRoadColorAt(x,z){
    let best=null, bd=Infinity;
    for(const st of queryStreets(x,z,30)){
        if(st.cls!=='main'&&st.cls!=='service') continue;
        const bb=st.bbox;
        if(x<bb.minX-30||x>bb.maxX+30||z<bb.minZ-30||z>bb.maxZ+30) continue;
        const d=distanceToPath(st.path,x,z);
        if(d<bd){ bd=d; best=st; }
    }
    if(!best) return [0.32,0.33,0.31];
    if(best.cls==='main') return [0.173,0.184,0.196];
    return [0.318,0.329,0.306];
}
// Подъезд к арке: тем же цветом, что основная дорога (без градиента),
// строго от кромки полотна до стены. Идём лучом от проёма наружу, находим
// первую точку внутри проезжей части — ветка рисуется только до неё.
function drawGradientDriveway(merger, mx,mz, odx,odz, px,pz,hw, yWall, maxLen){
    const roadCol=driveRoadColorAt(mx,mz);
    let dHit=-1;
    for(let d=0.3;d<=maxLen;d+=0.3){
        if(tooCloseToAnyStreet(mx+odx*d,mz+odz*d,0.1,null)){ dHit=d; break; }
    }
    if(dHit<0) return; // в эту сторону дороги нет — ветку не тянем
    const endD=dHit+0.6; // v80: внахлест под ленту улицы — земли на стыке нет
    const n=Math.max(1,Math.round(endD/0.6));
    for(let i=0;i<n;i++){
        const d0=endD*i/n, d1=endD*(i+1)/n;
        const x0=mx+odx*d0, z0=mz+odz*d0;
        const x1=mx+odx*d1, z1=mz+odz*d1;
        if(roadClearance(x1,z1)<-1.0) break; // v80: стоп в метре внутри асфальта
        if(i>1&&solidBuildingAt(x1,z1)) break;
        const y0=yWall+(getTerrainY(x0,z0)+0.06-yWall)*(d0/Math.max(endD,0.001))*0.9;
        const y1=yWall+(getTerrainY(x1,z1)+0.06-yWall)*(d1/Math.max(endD,0.001))*0.9;
        merger.add([x0+px*hw,y0,z0+pz*hw, x0-px*hw,y0,z0-pz*hw, x1+px*hw,y1,z1+pz*hw, x1-px*hw,y1,z1-pz*hw],[0,1,2,1,3,2],roadCol);
        // v80: тротуары по бокам заезда (не заходят на улицу и в стены)
        const _swW=0.9, _pedC=[0.318,0.329,0.306];
        for(const _s of [-1,1]){
            const _ox0=x0+px*_s*hw, _oz0=z0+pz*_s*hw, _ox1=x1+px*_s*hw, _oz1=z1+pz*_s*hw;
            const _ex0=x0+px*_s*(hw+_swW), _ez0=z0+pz*_s*(hw+_swW), _ex1=x1+px*_s*(hw+_swW), _ez1=z1+pz*_s*(hw+_swW);
            if(roadClearance(_ox0,_oz0)<0.6||roadClearance(_ox1,_oz1)<0.6) continue;
            if(solidBuildingAt(_ox0,_oz0)||solidBuildingAt(_ox1,_oz1)||solidBuildingAt(_ex0,_ez0)||solidBuildingAt(_ex1,_ez1)) continue;
            merger.add([_ox0,y0+0.03,_oz0, _ex0,y0+0.03,_ez0, _ox1,y1+0.03,_oz1, _ex1,y1+0.03,_ez1],[0,1,2,1,3,2],_pedC);
        }
    }
}
function addRoofCap(merger, poly, y, col){
    const shape=new THREE.Shape();
    poly.forEach(([x,z],i)=>{ if(i===0) shape.moveTo(x,-z); else shape.lineTo(x,-z); });
    shape.closePath();
    let g;
    try{ g=new THREE.ShapeGeometry(shape); }catch(e){ return; }
    g.rotateX(-Math.PI/2);
    const arr=g.attributes.position.array;
    for(let i=1;i<arr.length;i+=3) arr[i]+=y;
    const idx=g.index?g.index.array:(()=>{ const n=arr.length/3; const a=new Uint32Array(n); for(let i=0;i<n;i++) a[i]=i; return a; })();
    merger.add(arr, idx, col);
}
function addRoofCapHole(merger, outer, inner, y, col){
    const shape=new THREE.Shape();
    outer.forEach(([x,z],i)=>{ if(i===0) shape.moveTo(x,-z); else shape.lineTo(x,-z); });
    shape.closePath();
    const hole=new THREE.Path();
    inner.forEach(([x,z],i)=>{ if(i===0) hole.moveTo(x,-z); else hole.lineTo(x,-z); });
    hole.closePath();
    shape.holes.push(hole);
    let g;
    try{ g=new THREE.ShapeGeometry(shape); }catch(e){ return; }
    g.rotateX(-Math.PI/2);
    const arr=g.attributes.position.array;
    for(let i=1;i<arr.length;i+=3) arr[i]+=y;
    const idx=g.index?g.index.array:(()=>{ const n=arr.length/3; const a=new Uint32Array(n); for(let i=0;i<n;i++) a[i]=i; return a; })();
    merger.add(arr, idx, col);
}
// Круглая арка: светлое кольцо-обрамление (стойки + полукольцо сверху).
// Сам проём остаётся ОТКРЫТЫМ — внутри пусто для проезда.
function addArchFrame(merger, mx,mz, odx,odz, hw, yBase, frameCol){
    const px=-odz, pz=odx;
    const rectH=Math.max(1.2, ARCH_H-hw);
    const yT=yBase+rectH;
    const o=0.12, f=0.3;
    const bx=mx+odx*o, bz=mz+odz*o;
    // стойки по бокам
    for(const s of [-1,1]){
        const cx0=bx+px*s*hw, cz0=bz+pz*s*hw;
        const cx1=bx+px*s*(hw+f), cz1=bz+pz*s*(hw+f);
        merger.add([cx0,yBase,cz0, cx1,yBase,cz1, cx0,yT,cz0, cx1,yT,cz1],[0,1,2,1,3,2],frameCol);
    }
    // полукольцо: внешнее hw+f, внутреннее hw
    const segs=8, verts=[], idx=[];
    for(let i=0;i<=segs;i++){
        const a=Math.PI*i/segs;
        const co=Math.cos(a), si=Math.sin(a);
        verts.push(bx+px*co*(hw+f), yT+si*(hw+f), bz+pz*co*(hw+f));
        verts.push(bx+px*co*hw, yT+si*hw, bz+pz*co*hw);
    }
    for(let i=0;i<segs;i++){
        const b2=i*2;
        idx.push(b2,b2+1,b2+2, b2+1,b2+3,b2+2);
    }
    merger.add(verts, idx, frameCol);
}
// Глухой торец тупикового проезда: тёмная стена с арочным верхом,
// чуть утоплена внутрь.
function addArchDeadWall(merger, mx,mz, odx,odz, hw, yBase, yTop){
    const darkCol=[0.03,0.03,0.035];
    const px=-odz, pz=odx;
    const rectH=Math.max(1.0, (yTop-yBase)-hw);
    const yT=yBase+rectH;
    const bx=mx+odx*0.05, bz=mz+odz*0.05;
    const lx=bx+px*hw, lz=bz+pz*hw;
    const rx2=bx-px*hw, rz2=bz-pz*hw;
    merger.add([lx,yBase,lz, rx2,yBase,rz2, lx,yT,lz, rx2,yT,rz2],[0,1,2,1,3,2],darkCol);
    const segs=6, verts=[bx,yT,bz], idx=[];
    for(let i=0;i<=segs;i++){
        const a=Math.PI*i/segs;
        verts.push(bx+px*Math.cos(a)*hw, yT+Math.sin(a)*hw, bz+pz*Math.cos(a)*hw);
    }
    for(let i=0;i<segs;i++) idx.push(0,1+i,2+i);
    merger.add(verts, idx, darkCol);
}
// Дом со сквозными арками без внутреннего двора: стены с НАСТОЯЩИМИ
// отверстиями (а не сплошной экструд), крыша-кап, внутри тоннелей пусто,
// порталы — круглые светлые обрамления. Пол тоннеля — цветом дороги.
/* Скатная крыша по тегу roof:shape (gabled — конёк во всю длину, hipped —
   укороченный). Только для выпуклых контуров до 10 точек; иначе false. */
function roofRidge(poly,shape){ try{ const n=poly.length; if(n<3||n>10) return null; let s0=0; for(let i=0;i<n;i++){ const ax=poly[i][0],az=poly[i][1],bx=poly[(i+1)%n][0],bz=poly[(i+1)%n][1],cx=poly[(i+2)%n][0],cz=poly[(i+2)%n][1]; const cr=(bx-ax)*(cz-bz)-(bz-az)*(cx-bx); if(i===0) s0=Math.sign(cr); else if(cr!==0&&Math.sign(cr)!==s0) return null; } let ei=0,bd=0; for(let i=0;i<n;i++){ const ax=poly[i][0],az=poly[i][1],bx=poly[(i+1)%n][0],bz=poly[(i+1)%n][1]; const d=Math.hypot(bx-ax,bz-az); if(d>bd){bd=d;ei=i;} } if(bd<2) return null; let dx=poly[(ei+1)%n][0]-poly[ei][0],dz=poly[(ei+1)%n][1]-poly[ei][1]; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L; const nx=-dz,nz=dx; let w0=1e9,w1=-1e9,cx=0,cz=0; for(let i=0;i<n;i++){ cx+=poly[i][0]; cz+=poly[i][1]; const w=poly[i][0]*nx+poly[i][1]*nz; if(w<w0)w0=w; if(w>w1)w1=w; } cx/=n; cz/=n;     const Wd=w1-w0; const hl0=(shape==='gabled')?bd/2:Math.max(0.3,(bd-Wd)/2); const hl=Math.max(0.2,hl0-0.05); const R1x=cx-dx*hl,R1z=cz-dz*hl,R2x=cx+dx*hl,R2z=cz+dz*hl; if(!pointInPolygon(R1x,R1z,poly)||!pointInPolygon(R2x,R2z,poly)) return null; const rh=Math.min(2.8,Math.max(1.5,bd*0.12)); let dm=0.5,a0=1,a1=1; const rx=R2x-R1x,rz=R2z-R1z,rl2=rx*rx+rz*rz||1e-9,rl=Math.sqrt(rl2); for(let i=0;i<n;i++){ const px=poly[i][0],pz=poly[i][1]; const tt=((px-R1x)*rx+(pz-R1z)*rz)/rl2; const cc=Math.max(0,Math.min(1,tt)); const dd=Math.hypot(px-(R1x+rx*cc),pz-(R1z+rz*cc)); if(dd>dm)dm=dd; const sd=tt*rl; if(sd<0&&-sd>a0)a0=-sd; if(sd>rl&&sd-rl>a1)a1=sd-rl; } return {x1:R1x,z1:R1z,x2:R2x,z2:R2z,rh:rh,dm:dm,a0:a0,a1:a1}; }catch(e){ return null; } }
function roofShapeYAt(x,z){ try{ const cands=queryGrid(x,z,2); let best=-1e9; for(const idx of cands){ const b=buildings[idx]; if(!b) continue; if(x<b.minX||x>b.maxX||z<b.minZ||z>b.maxZ) continue; if(!pointInPolygon(x,z,b.polygon)) continue; let bdo=null; try{ bdo=OSM_DATA.buildings[idx]; }catch(e){ continue; } if(!bdo||!bdo.roof) continue; let baseY=0; try{ baseY=(b.baseY!==undefined&&isFinite(b.baseY))?b.baseY:getTerrainY(x,z); }catch(e){ continue; } const yTop=baseY+(bdo.h||0); const rg=roofRidge(b.polygon,bdo.roof); if(!rg) continue; const rx=rg.x2-rg.x1,rz=rg.z2-rg.z1,rl2=rx*rx+rz*rz||1e-9,rl=Math.sqrt(rl2); const sg=((x-rg.x1)*rx+(z-rg.z1)*rz)/rl2; const cc=Math.max(0,Math.min(1,sg)); const qx=rg.x1+rx*cc,qz=rg.z1+rz*cc; const d=Math.hypot(x-qx,z-qz); let f=Math.max(0,1-d/(rg.dm||1)); const sd=sg*rl; if(sd<0) f*=Math.max(0,1-(-sd)/(rg.a0||1)); else if(sd>rl) f*=Math.max(0,1-(sd-rl)/(rg.a1||1)); const y=yTop+rg.rh*f; if(y>best) best=y; } return best; }catch(e){ return -1e9; } }
function addRoofShape(merger, poly, yTop, col, shape){
    const n=poly.length;
    if(n<3||n>10) return false;
    let s0=0;
    for(let i=0;i<n;i++){
        const ax=poly[i][0], az=poly[i][1];
        const bx=poly[(i+1)%n][0], bz=poly[(i+1)%n][1];
        const cx=poly[(i+2)%n][0], cz=poly[(i+2)%n][1];
        const cr=(bx-ax)*(cz-bz)-(bz-az)*(cx-bx);
        if(i===0) s0=Math.sign(cr);
        else if(cr!==0&&Math.sign(cr)!==s0) return false;
    }
    const rg=roofRidge(poly,shape);
    if(!rg) return false;
    const R1=[rg.x1,rg.z1], R2=[rg.x2,rg.z2];
    const yR=yTop+rg.rh;
    const rdx=R2[0]-R1[0], rdz=R2[1]-R1[1], rl2=rdx*rdx+rdz*rdz||1e-9;
    const proj=(px,pz)=>{
        const t=Math.max(0,Math.min(1,((px-R1[0])*rdx+(pz-R1[1])*rdz)/rl2));
        return [R1[0]+rdx*t,yR,R1[1]+rdz*t];
    };
    for(let i=0;i<n;i++){
        const ax=poly[i][0], az=poly[i][1], bx=poly[(i+1)%n][0], bz=poly[(i+1)%n][1];
        const pa=proj(ax,az), pb=proj(bx,bz);
        if(Math.hypot(pa[0]-pb[0],pa[2]-pb[2])<0.05){
            merger.add([ax,yTop,az, bx,yTop,bz, pa[0],pa[1],pa[2]],[0,1,2],col);
        }else{
            merger.add([ax,yTop,az, bx,yTop,bz, pa[0],pa[1],pa[2], pb[0],pb[1],pb[2]],[0,1,2,1,3,2],col);
        }
    }
    return true;
}
function streetNearMouth(x,z,dx,dz,w){
    try{
        for(let d=0.5;d<=9;d+=0.5){ if(tooCloseToAnyStreet(x+dx*d,z+dz*d,0.1,null)) return true; }
    }catch(e){}
    return false;
}
function buildSlotBuilding(merger, plaques, bi){
    const bData=OSM_DATA.buildings[bi];
    const rec=buildings[bi];
    const a=archData.get(bi);
    if(!a||!a.slots||!a.slots.length) return false;
    const outer=rec.polygon;
    const baseY=a.baseY, lowY=a.lowY;
    const h=bData.h;
    const c=buildingColorFor(bData);
    const col=[c.r,c.g,c.b];
    const frameCol=[0.905,0.863,0.761];
    let yTop=baseY+h, yBot=lowY-0.5, yArch=baseY+ARCH_H;
    try{ let _cx2=0,_ccz2=0; for(const _q of outer){ _ccx2+=_q[0]; _ccz2+=_q[1]; } _ccx2/=outer.length; _ccz2/=outer.length; const _cap2=bridgeCapY(_ccx2,_ccz2,baseY); if(_cap2!==null&&_cap2<yTop) yTop=_cap2; }catch(e){}
    const gaps=[];
    for(const ss of a.slots){ gaps.push({x:ss.x1,z:ss.z1,w:ss.w}); gaps.push({x:ss.x2,z:ss.z2,w:ss.w}); }
    for(let i=0;i<outer.length;i++){
        const p1=outer[i], p2=outer[(i+1)%outer.length];
        const sp=splitEdgeGaps(p1[0],p1[1],p2[0],p2[1],gaps);
        for(const w of sp.walls){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*w[0],p1[1]+(p2[1]-p1[1])*w[0],
                p1[0]+(p2[0]-p1[0])*w[1],p1[1]+(p2[1]-p1[1])*w[1],
                yBot,yTop,col);
        }
        for(const li of sp.lintels){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*li[0],p1[1]+(p2[1]-p1[1])*li[0],
                p1[0]+(p2[0]-p1[0])*li[1],p1[1]+(p2[1]-p1[1])*li[1],
                yArch,yTop,col);
        }
    }
    addRoofCap(merger, outer, yTop, col);
    if(bData.roof) addRoofShape(merger, outer, yTop, col, bData.roof);
    for(const ss of a.slots){
        let dx=ss.x2-ss.x1, dz=ss.z2-ss.z1;
        const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
        const px=-dz, pz=dx, hw=ss.w/2+0.12;
        const yF1=Math.min(getTerrainY(ss.x1,ss.z1)+0.10, baseY+0.35);
        const yF2=Math.min(getTerrainY(ss.x2,ss.z2)+0.10, baseY+0.35);
        const yF=Math.min(yF1,yF2);
        const yC=yF+ARCH_H;
        const roadCol=driveRoadColorAt((ss.x1+ss.x2)/2,(ss.z1+ss.z2)/2);
        merger.add([ss.x1+px*hw,yF,ss.z1+pz*hw, ss.x1-px*hw,yF,ss.z1-pz*hw, ss.x2+px*hw,yF,ss.z2+pz*hw, ss.x2-px*hw,yF,ss.z2-pz*hw],[0,1,2,1,3,2],roadCol);
        merger.add([ss.x1+px*hw,yF,ss.z1+pz*hw, ss.x2+px*hw,yF,ss.z2+pz*hw, ss.x1+px*hw,yC,ss.z1+pz*hw, ss.x2+px*hw,yC,ss.z2+pz*hw],[0,1,2,1,3,2],col);
        merger.add([ss.x1-px*hw,yF,ss.z1-pz*hw, ss.x2-px*hw,yF,ss.z2-pz*hw, ss.x1-px*hw,yC,ss.z1-pz*hw, ss.x2-px*hw,yC,ss.z2-pz*hw],[0,2,1,1,2,3],col);
        merger.add([ss.x1+px*hw,yC,ss.z1+pz*hw, ss.x1-px*hw,yC,ss.z1-pz*hw, ss.x2+px*hw,yC,ss.z2+pz*hw, ss.x2-px*hw,yC,ss.z2-pz*hw],[0,2,1,1,2,3],col);

        if(ss.dead){
            if(streetNearMouth(ss.x2,ss.z2,dx,dz,ss.w)) drawGradientDriveway(merger, ss.x2,ss.z2, dx,dz, px,pz,ss.w/2, yF, 9); else addArchDeadWall(merger, ss.x2,ss.z2, dx,dz, hw, yF, yF+ARCH_H);
        }else{

        }
        drawGradientDriveway(merger, ss.x1,ss.z1, -dx,-dz, px,pz,ss.w/2, yF, 9); // v80: не шире арки
        if(!ss.dead) drawGradientDriveway(merger, ss.x2,ss.z2, dx,dz, px,pz,ss.w/2, yF, 9); // v80: не шире арки
    }
    addBuildingWindows(merger, bi, (yTop<baseY+bData.h?Object.assign({},bData,{h:Math.max(1.5,yTop-baseY)}):bData), outer, baseY);
    if(bData.addr){
        const plaque=createAddressPlaque(bData,baseY,outer);
        if(plaque) plaques.push(plaque);
    }
    return true;
}
function buildArchBuilding(merger,plaques,bi){
    const bData=OSM_DATA.buildings[bi];
    const rec=buildings[bi];
    const a=archData.get(bi);
    if(!a) return false;
    const outer=rec.polygon, inner=a.inner;
    const baseY=a.baseY, lowY=a.lowY;
    const h=bData.h;
    const c=buildingColorFor(bData);
    const col=[c.r,c.g,c.b];
    const frameCol=[0.905,0.863,0.761];
    let yTop=baseY+h, yBot=lowY-0.5, yArch=baseY+ARCH_H;
    try{ let _cx2=0,_ccz2=0; for(const _q of outer){ _ccx2+=_q[0]; _ccz2+=_q[1]; } _ccx2/=outer.length; _ccz2/=outer.length; const _cap2=bridgeCapY(_ccx2,_ccz2,baseY); if(_cap2!==null&&_cap2<yTop) yTop=_cap2; }catch(e){}
    const ogaps=a.tunnels.map(tt=>({x:tt.x1,z:tt.z1,w:tt.w}));
    const n=outer.length;
    for(let i=0;i<n;i++){
        const p1=outer[i], p2=outer[(i+1)%n];
        const sp=splitEdgeGaps(p1[0],p1[1],p2[0],p2[1],ogaps);
        for(const w of sp.walls){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*w[0],p1[1]+(p2[1]-p1[1])*w[0],
                p1[0]+(p2[0]-p1[0])*w[1],p1[1]+(p2[1]-p1[1])*w[1],
                yBot,yTop,col);
        }
        for(const li of sp.lintels){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*li[0],p1[1]+(p2[1]-p1[1])*li[0],
                p1[0]+(p2[0]-p1[0])*li[1],p1[1]+(p2[1]-p1[1])*li[1],
                yArch,yTop,col);
        }
    }
    const igaps=a.tunnels.map(tt=>({x:tt.x2,z:tt.z2,w:tt.w}));
    for(let i=0;i<inner.length;i++){
        const p1=inner[i], p2=inner[(i+1)%inner.length];
        const sp=splitEdgeGaps(p1[0],p1[1],p2[0],p2[1],igaps);
        for(const w of sp.walls){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*w[0],p1[1]+(p2[1]-p1[1])*w[0],
                p1[0]+(p2[0]-p1[0])*w[1],p1[1]+(p2[1]-p1[1])*w[1],
                baseY-0.2,yTop,col);
        }
        for(const li of sp.lintels){
            wallQuadInto(merger,
                p1[0]+(p2[0]-p1[0])*li[0],p1[1]+(p2[1]-p1[1])*li[0],
                p1[0]+(p2[0]-p1[0])*li[1],p1[1]+(p2[1]-p1[1])*li[1],
                yArch,yTop,col);
        }
    }
    const floorCol=[0.45,0.45,0.46];
    for(const tt of a.tunnels){
        if(tt.legacy){
        let dx=tt.x2-tt.x1, dz=tt.z2-tt.z1;
        const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
        const px=-dz, pz=dx, hw=tt.w/2+0.15;
        const yOutT=getTerrainY(tt.x1,tt.z1);
        const yFO=Math.min(yOutT+0.10, baseY+0.35), yFI=baseY+0.06;
        const yCO=yFO+ARCH_H, yCI=baseY+ARCH_H;
        const ex1=tt.x1-dx*0.15, ez1=tt.z1-dz*0.15;
        const roadColT=driveRoadColorAt((tt.x1+tt.x2)/2,(tt.z1+tt.z2)/2); // v80: внутри арки цвет дороги
        const ex2=tt.x2+dx*0.6, ez2=tt.z2+dz*0.6;
        merger.add([ex1+px*hw,yFO,ez1+pz*hw, ex1-px*hw,yFO,ez1-pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex2-px*hw,yFI,ez2-pz*hw],[0,1,2,1,3,2],roadColT);
        merger.add([ex1+px*hw,yCO,ez1+pz*hw, ex1-px*hw,yCO,ez1-pz*hw, ex2+px*hw,yCI,ez2+pz*hw, ex2-px*hw,yCI,ez2-pz*hw],[0,2,1,1,2,3],col);
        merger.add([ex1+px*hw,yFO,ez1+pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex1+px*hw,yCO,ez1+pz*hw, ex2+px*hw,yCI,ez2+pz*hw],[0,1,2,1,3,2],col);
        merger.add([ex1-px*hw,yFO,ez1-pz*hw, ex2-px*hw,yFI,ez2-pz*hw, ex1-px*hw,yCO,ez1-pz*hw, ex2-px*hw,yCI,ez2-pz*hw],[0,2,1,1,2,3],col);
        const yGr=yOutT-0.4;
        merger.add([ex1+px*hw,yGr,ez1+pz*hw, ex1-px*hw,yGr,ez1-pz*hw, ex1+px*hw,yFO,ez1+pz*hw, ex1-px*hw,yFO,ez1-pz*hw],[0,1,2,1,3,2],col);
        merger.add([ex2+px*hw,baseY-0.2,ez2+pz*hw, ex2-px*hw,baseY-0.2,ez2-pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex2-px*hw,yFI,ez2-pz*hw],[0,1,2,1,3,2],col);
        const apLen=9;

        drawGradientDriveway(merger, tt.x1,tt.z1, -dx,-dz, px,pz,tt.w/2, yFO, apLen); // v80: не шире арки
        }else{
        // P7: призма тоннеля. Направление и ширина — те же, что у проёма фасада (tt.nx/nz/hw заданы в initArches).
        const dx=(tt.nx!==undefined)?tt.nx:(tt.x2-tt.x1)/(Math.hypot(tt.x2-tt.x1,tt.z2-tt.z1)||1);
        const dz=(tt.nz!==undefined)?tt.nz:(tt.z2-tt.z1)/(Math.hypot(tt.x2-tt.x1,tt.z2-tt.z1)||1);
        const px=-dz, pz=dx, hw=(tt.hw!==undefined)?tt.hw:(tt.w/2+0.15);
        const yOutT=getTerrainY(tt.x1,tt.z1);
        const yFO=Math.min(yOutT+0.10, baseY+0.35), yFI=baseY+0.05;      // пол: от улицы у фасада до пола двора (тот же, что addRoofCap двора)
        const yCe=yArch;                                                   // потолок на всём протяжении = низ перемычки фасада
        const roadColT=driveRoadColorAt((tt.x1+tt.x2)/2,(tt.z1+tt.z2)/2);
        const x1=tt.x1, z1=tt.z1, x2=tt.x2, z2=tt.z2;
        merger.add([x1+px*hw,yFO,z1+pz*hw, x1-px*hw,yFO,z1-pz*hw, x2+px*hw,yFI,z2+pz*hw, x2-px*hw,yFI,z2-pz*hw],[0,1,2,1,3,2],roadColT);   // пол
        merger.add([x1+px*hw,yCe,z1+pz*hw, x1-px*hw,yCe,z1-pz*hw, x2+px*hw,yCe,z2+pz*hw, x2-px*hw,yCe,z2-pz*hw],[0,2,1,1,2,3],col);        // потолок
        merger.add([x1+px*hw,yFO,z1+pz*hw, x2+px*hw,yFI,z2+pz*hw, x1+px*hw,yCe,z1+pz*hw, x2+px*hw,yCe,z2+pz*hw],[0,1,2,1,3,2],col);        // стена +
        merger.add([x1-px*hw,yFO,z1-pz*hw, x2-px*hw,yFI,z2-pz*hw, x1-px*hw,yCe,z1-pz*hw, x2-px*hw,yCe,z2-pz*hw],[0,2,1,1,2,3],col);        // стена -
        const yGr=yOutT-0.4;                                                                                                                  // юбка под полом у фасада (закрывает щель до земли)
        merger.add([x1+px*hw,yGr,z1+pz*hw, x1-px*hw,yGr,z1-pz*hw, x1+px*hw,yFO,z1+pz*hw, x1-px*hw,yFO,z1-pz*hw],[0,1,2,1,3,2],col);
        const apLen=9;
        drawGradientDriveway(merger, tt.x1,tt.z1, -dx,-dz, px,pz,tt.w/2, yFO, apLen); // v80: не шире арки
        }
    }
    const yY=baseY+0.05;
    addRoofCap(merger, inner, yY, floorCol);
    // Крыша: единый кап с отверстием под внутренний двор (Shape с дыркой —
    // без швов и зубцов фан-триангуляции).
    addRoofCapHole(merger, outer, inner, yTop, col);
    addBuildingWindows(merger, bi, (yTop<baseY+bData.h?Object.assign({},bData,{h:Math.max(1.5,yTop-baseY)}):bData), outer, baseY);
    if(bData.addr){
        const plaque=createAddressPlaque(bData,baseY,outer);
        if(plaque) plaques.push(plaque);
    }
    return true;
}


/* ---- арки-проходы, светофоры, переходы: бакет по точке ---- */
await __tick(58,'Точки');
const pedEndPts262=[]; const pedEndsByChunk262=new Map();/*v262 path-end anchors for zebras*/
(function initPointBuckets(){
    for(let i=0;i<OSM_DATA.passages.length;i++){
        const p = OSM_DATA.passages[i];
        const [gx,gz] = chunkOf((p.x1+p.x2)/2, (p.z1+p.z2)/2);
        bucketPush(passagesByChunk, chunkKeyOf(gx,gz), i);
    }
    for(let i=0;i<OSM_DATA.signals.length;i++){
        const [x,z] = OSM_DATA.signals[i];
        const [gx,gz] = chunkOf(x,z);
        bucketPush(signalsByChunk, chunkKeyOf(gx,gz), i);
    }
    for(let i=0;i<OSM_DATA.roads.length;i++){ var _pr262=OSM_DATA.roads[i]; if(!_pr262||_pr262.cls!=='ped'||!_pr262.p||_pr262.p.length<4) continue; var _pe262=_pr262.p; var _pi262=pedEndPts262.length; pedEndPts262.push([_pe262[0],_pe262[1]],[_pe262[_pe262.length-2],_pe262[_pe262.length-1]]); var _ga262=chunkOf(_pe262[0],_pe262[1]),_gb262=chunkOf(_pe262[_pe262.length-2],_pe262[_pe262.length-1]); bucketPush(pedEndsByChunk262,chunkKeyOf(_ga262[0],_ga262[1]),_pi262); bucketPush(pedEndsByChunk262,chunkKeyOf(_gb262[0],_gb262[1]),_pi262+1); }/*v262*/
    for(let i=0;i<OSM_DATA.crossings.length;i++){
        const c = OSM_DATA.crossings[i];
        const [gx,gz] = chunkOf(c.x,c.z);
        bucketPush(crossingsByChunk, chunkKeyOf(gx,gz), i);
    }
})();

/* ---- перекрёстки проезжих улиц: вычисляем из геометрии (для 4 светофоров
   по углам + зебр между ними). Почти перпендикулярные: |dot|<0.4 ---- */
const INTERSECTIONS = [];
const interByChunk = new Map();
await __tick(66,'Перехрестя');
function isDriveway(S){/*v257+v266: unnamed service stubs are courtyard driveways, not streets*/
    if(!S||S.cls!=='service'||S.name||S.path.total>=0) return false;/*v266 any length*/
    return true;
}
(function computeIntersections(){
    const sts = STREETS.filter(s=>(s.cls==='main'||s.cls==='service')&&!s.bridge&&s.path.total>=25);
    const raw=[];
    for(let i=0;i<sts.length;i++){
        const A=sts[i];
        const _cand = queryStreetsBox(A.bbox.minX-2,A.bbox.maxX+2,A.bbox.minZ-2,A.bbox.maxZ+2);
        for(const B of _cand){
            if(B._idx<=A._idx) continue;
            if(B.cls!=='main'&&B.cls!=='service') continue;
            if(B.bridge||B.path.total<25) continue;
            if(B.bbox.maxX<A.bbox.minX-2||B.bbox.minX>A.bbox.maxX+2) continue;
            if(B.bbox.maxZ<A.bbox.minZ-2||B.bbox.minZ>A.bbox.maxZ+2) continue;
            for(const sa of A.path.segs){
                if(sa.x1< B.bbox.minX-2&&sa.x2< B.bbox.minX-2) continue;
                if(sa.x1> B.bbox.maxX+2&&sa.x2> B.bbox.maxX+2) continue;
                if(sa.z1< B.bbox.minZ-2&&sa.z2< B.bbox.minZ-2) continue;
                if(sa.z1> B.bbox.maxZ+2&&sa.z2> B.bbox.maxZ+2) continue;
                for(const sb of B.path.segs){
                    const hit=segSegInt(sa.x1,sa.z1,sa.x2,sa.z2,sb.x1,sb.z1,sb.x2,sb.z2);
                    if(!hit) continue;
                    const dax=(sa.x2-sa.x1)/sa.len, daz=(sa.z2-sa.z1)/sa.len;
                    const dbx=(sb.x2-sb.x1)/sb.len, dbz=(sb.z2-sb.z1)/sb.len;
                    const dot=Math.abs(dax*dbx+daz*dbz);
                    if(dot>0.4) continue;
                    if(isDriveway(A)||isDriveway(B)) continue;/*v257*/ // почти перпендикулярно
                    const wA=Math.max(A.width,A.cls==='main'?6:5), wB=Math.max(B.width,B.cls==='main'?6:5);
                    raw.push({x:hit.x,z:hit.z,dx1:dax,dz1:daz,dx2:dbx,dz2:dbz,w1:wA,w2:wB});
                }
            }
        }
    }
    // Кластеризация: точки ближе 12м — один перекрёсток
    const INTERSECTION_CAP=Infinity;   // P2: прежнее значение. Если в консоли появится предупреждение — поднимите и проверьте визуально
    let _interDropped=0;
    const _IC=24, _ig=new Map();   // сетка 24 м: хватает окна 3x3 для радиуса слияния 12 м даже с учётом сдвига центра кластера
    for(const r of raw){
        let found=null;
        const gx=Math.floor(r.x/_IC), gz=Math.floor(r.z/_IC);
        search: for(let ax=-1;ax<=1;ax++){
            for(let az=-1;az<=1;az++){
                const arr=_ig.get((gx+ax)*100003+(gz+az)); if(!arr) continue;
                for(const c of arr){ if(Math.hypot(c.x-r.x,c.z-r.z)<12){ found=c; break search; } }
            }
        }
        if(found){
            found.x=(found.x+r.x)/2; found.z=(found.z+r.z)/2; found.n++;
        }else{
            if(INTERSECTIONS.length>=INTERSECTION_CAP){ _interDropped++; continue; }
            const it={x:r.x,z:r.z,dx1:r.dx1,dz1:r.dz1,dx2:r.dx2,dz2:r.dz2,w1:r.w1,w2:r.w2,n:1};
            INTERSECTIONS.push(it);
            const kk=gx*100003+gz; let ar=_ig.get(kk); if(!ar){ ar=[]; _ig.set(kk,ar); } ar.push(it);
        }
    }
    if(_interDropped) console.warn('[perf] INTERSECTIONS: достигнут кап '+INTERSECTION_CAP+', отброшено кандидатов: '+_interDropped);
    for(let i=0;i<INTERSECTIONS.length;i++){
        const [gx,gz]=chunkOf(INTERSECTIONS[i].x,INTERSECTIONS[i].z);
        bucketPush(interByChunk, chunkKeyOf(gx,gz), i);
    }
})();

/* ---- деревья: позиции считаем один раз заранее вдоль дворовых/
   пешеходных улиц, с проверкой, что не попадают на проезжую часть ---- */
const TREE_POINTS = [];
// Прореживание: сетка занятых позиций, чтобы рядом стоящие деревья
// (с соседних улиц, у арок) не ставились кучно. Ячейка 9м.
const TREE_CELL = 9;
const TREE_GRID = new Map();
function treeCellKey(cx,cz){ return cx+':'+cz; }
function nearTreePoint(x,z,r){
    const c0x=Math.floor((x-r)/TREE_CELL), c1x=Math.floor((x+r)/TREE_CELL);
    const c0z=Math.floor((z-r)/TREE_CELL), c1z=Math.floor((z+r)/TREE_CELL);
    for(let gx=c0x;gx<=c1x;gx++) for(let gz=c0z;gz<=c1z;gz++){
        const arr=TREE_GRID.get(treeCellKey(gx,gz));
        if(!arr) continue;
        for(const i of arr){
            const tp=TREE_POINTS[i];
            if(Math.hypot(tp.x-x,tp.z-z)<r) return true;
        }
    }
    return false;
}
function registerTreePoint(x,z,ex){
    const i=TREE_POINTS.length;
    TREE_POINTS.push(Object.assign({x,z},ex));
    const k=treeCellKey(Math.floor(x/TREE_CELL),Math.floor(z/TREE_CELL));
    let arr=TREE_GRID.get(k);
    if(!arr){ arr=[]; TREE_GRID.set(k,arr); }
    arr.push(i);
}
await __tick(72,'Дерева');
(function plantRealTrees(){
    try{
        const ET=OSM_DATA.etre||[], SP=OSM_DATA.etsp||[];
        for(const r of ET){
            if(!r||r.length<2) continue;
            const t=r[2]|0, si=r[3]|0;
            registerTreePoint(r[0],r[1],{fir:(t===1)?1:0,rf:1,sp:(SP[si]||null)});
        }
    }catch(e){}
})();
const PORT_POLY=[[-1350,-2450],[-1350,-1900],[-1000,-1800],[-700,-1550],[-450,-1470],[-100,-1050],[1050,-1050],[1050,-2450]];
(function computeTreePoints(){ try{/*v272 boot survives tree failures*/
    const MAX_TREES = 4200;
    // Порядок вперемешку (шаг простым числом по индексу), чтобы кап
    // распределялся по ВСЕМУ городу, а не забивался первыми улицами центра.
    const nSt = STREETS.length;
    for(let k=0;k<nSt;k++){
        const street = STREETS[(k*7919)%nSt];
        if(TREE_POINTS.length>=MAX_TREES) break;
        const isMain = (street.cls==='main');
        const path = street.path;
        const halfW = Math.max(street.width, street.cls==='main'?6:(street.cls==='service'?5:2.5))/2;
        // Магистрали — реже, но тоже с деревьями вдоль тротуаров;
        // дворы/переулки — плотнее, как было
        const stepBase = isMain?48:37;
        const sideOff = halfW + (isMain?7.8:7.4);/*v257 behind path band*/
        for(let s=10; s<path.total-8 && TREE_POINTS.length<MAX_TREES; s+=stepBase+Math.random()*16){
            const p = samplePath(path,s,false);
            const rx=-p.tz, rz=p.tx;
            const side = Math.random()<0.5?-1:1;
            const tx=p.x+rx*side*sideOff, tz=p.z+rz*side*sideOff;
            if(!withinDistrict(tx,tz,4)) continue;
            if(roadClearance(tx,tz)<1.0) continue;/*v256 carriageway-only*/ if(tooCloseToAnyStreet(tx,tz,0.4,street)) continue;/*v258 keep trees off path ribbons*/ if(inBigFountain262(tx,tz,1.0)) continue;/*v263*/
            if(onRails(tx,tz,1.2)) continue;
            // Раньше проверялось только расстояние до других улиц, но НЕ
            // до зданий — в плотной старой застройке дом мог стоять почти
            // впритык к тротуару, и дерево оказывалось внутри его контура.
            if(circleHitsBuilding({x:tx,z:tz}, 1.6)) continue;
            if(archFloorAt(tx,tz)!==null) continue;
            // Не ставим кучой: минимум 9м до уже принятого дерева
            // (соседние улицы, повторные проходы рядом).
            if(nearTreePoint(tx,tz,9)) continue;
            try{ if(typeof inPortPoly==='function'&&inPortPoly(tx,tz)) continue; }catch(e){}/*v159*/
            registerTreePoint(tx,tz);
        }
    }
    /*v257 park plantings: scatter inside park polygons, clear of paths/roads/rails/buildings*/
try{
var _parks257=(typeof OSM_DATA!='undefined'&&OSM_DATA.parks)||[];
for(var _pi257=0;_pi257<_parks257.length&&TREE_POINTS.length<12000;_pi257++){
var _pp257=_parks257[_pi257]; if(!_pp257||!_pp257.p||_pp257.p.length<6) continue;
var _x0257=1e9,_x1257=-1e9,_z0257=1e9,_z1257=-1e9;
for(var _qi257=0;_qi257<_pp257.p.length;_qi257+=2){ var _qx257=_pp257.p[_qi257],_qz257=_pp257.p[_qi257+1]; if(_qx257<_x0257)_x0257=_qx257; if(_qx257>_x1257)_x1257=_qx257; if(_qz257<_z0257)_z0257=_qz257; if(_qz257>_z1257)_z1257=_qz257; }
if((_x1257-_x0257)*(_z1257-_z0257)<900) continue;
var _n257=Math.max(4,Math.min(100,Math.floor((_x1257-_x0257)*(_z1257-_z0257)/600)));
for(var _ti257=0;_ti257<_n257*2&&_n257>0;_ti257++){/*v272 bound worst-case scatter time*/
var _tx257=_x0257+Math.random()*(_x1257-_x0257), _tz257=_z0257+Math.random()*(_z1257-_z0257);
var _in257=false,_jj257=_pp257.p.length-2;
for(var _kk257=0;_kk257<_pp257.p.length;_kk257+=2){ var _kx257=_pp257.p[_kk257],_kz257=_pp257.p[_kk257+1],_jx257=_pp257.p[_jj257],_jz257=_pp257.p[_jj257+1];
if(((_kz257>_tz257)!=(_jz257>_tz257))&&(_tx257<(_jx257-_kx257)*(_tz257-_kz257)/(_jz257-_kz257+1e-12)+_kx257)) _in257=!_in257; _jj257=_kk257; }
if(!_in257) continue;
var _hitF257=false;
try{ var _FS257=(typeof OSM_DATA!='undefined'&&OSM_DATA.fountains)||[]; for(var _fqi257=0;_fqi257<_FS257.length;_fqi257++){ var _fx257=_FS257[_fqi257][0],_fz257=_FS257[_fqi257][1]; var _fr257=3.5; try{ if(_FS257[_fqi257].length>=4){ _fr257=Math.max(_FS257[_fqi257][2],_FS257[_fqi257][3])/2+2; } }catch(e){} if(Math.hypot(_fx257-_tx257,_fz257-_tz257)<_fr257){ _hitF257=true; break; } } }catch(e){}
if(_hitF257) continue;/*v257 keep plantings off fountain basins*/
if(!withinDistrict(_tx257,_tz257,4)) continue;
if(tooCloseToAnyStreet(_tx257,_tz257,1.0,null)) continue;
if(onRails(_tx257,_tz257,1.2)) continue;
if(circleHitsBuilding({x:_tx257,z:_tz257},1.6)) continue;
if(archFloorAt(_tx257,_tz257)!==null) continue;
if(nearTreePoint(_tx257,_tz257,8)) continue;
try{ if(typeof inPortPoly==='function'&&inPortPoly(_tx257,_tz257)) continue; }catch(e){}
registerTreePoint(_tx257,_tz257); _n257--;
}
}
}catch(e){}
for(let i=0;i<TREE_POINTS.length;i++){
        const [gx,gz] = chunkOf(TREE_POINTS[i].x, TREE_POINTS[i].z);
        bucketPush(treesByChunk, chunkKeyOf(gx,gz), i);
    }
    // Ровная плотность по карте и предсказуемый FPS: не больше 48
    // уличных деревьев на чанк (придомовые/у арок режутся отдельно).
    for(const arr of treesByChunk.values()){
        if(arr.length>48){
            const step=arr.length/48, kept=[];
            for(let k=0;k<48;k++) kept.push(arr[Math.floor(k*step)]);
            arr.length=0; for(const v of kept) arr.push(v);
        }
    }
    }catch(e){ try{ (window.__bootErr=window.__bootErr||[]).push('trees:'+((e&&e.message)||e)); }catch(e2){} }})();

/* ---- таблички с названиями улиц: позиции заранее, с проверкой
   что не попадают на проезжую часть ---- */
const SIGN_POINTS = [];
await __tick(76,'Знаки');
(function computeSignPoints(){ try{/*v273 boot survives signs failures*/
    const SIGN_SPACING = 300;
function signSpotFree(x,z,text){
    for(const q of SIGN_POINTS){ if(q.text===text&&Math.hypot(q.x-x,q.z-z)<300) return false; }
    return true;
}
    const MAX_SIGNS = 500;
    for(const st of MAIN_STREETS){
        if(!st.name || SIGN_POINTS.length>=MAX_SIGNS) continue;
        const count = Math.max(1, Math.floor(st.path.total/SIGN_SPACING));
        for(let k=0;k<count && SIGN_POINTS.length<MAX_SIGNS;k++){
            const s = (k+0.5)*st.path.total/count;
            const p = samplePath(st.path, s, false);
            const rx=-p.tz, rz=p.tx;
            const sx = p.x+rx*(st.width/2+2.2), sz = p.z+rz*(st.width/2+2.2);
            if(tooCloseToAnyStreet(sx,sz,1.0,st)) continue;
            if(onRails(sx,sz,1.5)) continue;
            // Раньше не проверялось пересечение со зданиями — в переулках
            // указатель мог оказаться внутри текстуры дома.
            if(circleHitsBuilding({x:sx,z:sz}, 1.3)) continue;
            if(archFloorAt(sx,sz)!==null) continue;
            if(signSpotFree(sx,sz,st.name)) SIGN_POINTS.push({x:sx,z:sz,text:st.name,rot:Math.atan2(p.tx,p.tz)});
        }
    }
    for(const st of STREETS){
        if(st.cls!=='service'||!st.name||st.path.total<200||SIGN_POINTS.length>=MAX_SIGNS) continue;
        const count = Math.max(1, Math.floor(st.path.total/300));
        for(let k=0;k<count && SIGN_POINTS.length<MAX_SIGNS;k++){
            const s = (k+0.5)*st.path.total/count;
            const p = samplePath(st.path, s, false);
            const rx=-p.tz, rz=p.tx;
            const sx = p.x+rx*(st.width/2+2.2), sz = p.z+rz*(st.width/2+2.2);
            if(tooCloseToAnyStreet(sx,sz,1.0,st)) continue;
            if(onRails(sx,sz,1.5)) continue;
            if(circleHitsBuilding({x:sx,z:sz}, 1.3)) continue;
            if(archFloorAt(sx,sz)!==null) continue;
            if(signSpotFree(sx,sz,st.name)) SIGN_POINTS.push({x:sx,z:sz,text:st.name,rot:Math.atan2(p.tx,p.tz)});
        }
    }
    for(let i=0;i<SIGN_POINTS.length;i++){
        const [gx,gz] = chunkOf(SIGN_POINTS[i].x, SIGN_POINTS[i].z);
        bucketPush(signsByChunk, chunkKeyOf(gx,gz), i);
    }
    }catch(e){ try{ (window.__bootErr=window.__bootErr||[]).push('signs:'+((e&&e.message)||e)); }catch(e2){} }})();
const stopsByChunk=new Map();
let stopsBucketsReady=false;
function initStopsBuckets(){
    if(stopsBucketsReady) return;
    // P4: STOP_POINTS объявлена через const НИЖЕ по файлу. Обращение к ней до объявления бросает ReferenceError
    // (даже внутри typeof), а прежний код уже успевал поставить флаг -> корзины оставались пустыми навсегда.
    let SP=null;
    try{ SP=STOP_POINTS; }catch(e){ return; }          // ещё не объявлена: флаг НЕ ставим, попробуем при следующем чанке
    if(!SP||!SP.length) return;
    for(let i=0;i<SP.length;i++){
        const gx2=Math.floor((SP[i].x-DIST_MIN_X)/CHUNK_SIZE), gz2=Math.floor((SP[i].z-DIST_MIN_Z)/CHUNK_SIZE);
        bucketPush(stopsByChunk, chunkKeyOf(gx2,gz2), i);
    }
    stopsBucketsReady=true;                              // только после успешной раскладки
}

/* =========================================================
   GROUND — сетка ЗЕМЛИ строится ИЗ ТЕХ ЖЕ узлов, что и ELEV_DATA
   (без дополнительной билинейной пересборки), поэтому дорога,
   которая считает свою высоту через ту же billinear-функцию,
   больше не "плавает" относительно полотна земли между чанками.

   Уровень воды определяется не по линии берега из OSM, а прямо по
   реальным данным высот: модель поверхности (DSM) не видит сквозь
   воду и возвращает для моря идеально плоский минимум — это надёжнее,
   чем достраивать полигон по обрывкам линии coastline.
========================================================= */

const WATER_LEVEL = 0.35; // Terrarium без батиметрии: море=0 занижено до -3, уровень моря фиксирован
const BEACH_BAND = 4.5; // метров выше уровня воды — песчаная полоса на стыке

/*v160 PORT_POLY moved above trees*/
const portConcrete=new THREE.Color(0x8a8d90);
function inPortPoly(x,z){ const p=PORT_POLY; let ins=false; for(let i=0,j=p.length-1;i<p.length;j=i++){ const xi=p[i][0],zi=p[i][1],xj=p[j][0],zj=p[j][1]; if(((zi>z)!==(zj>z))&&(x<(xj-xi)*(z-zi)/(zj-zi)+xi)) ins=!ins; } return ins; }
function makeNoiseTex(size,base,amp,speck){
    try{
    const cv=document.createElement('canvas'); cv.width=cv.height=size;
    const ctx=cv.getContext('2d');
    const img=ctx.createImageData(size,size);
    for(let i=0;i<size*size;i++){
        const v=base+((Math.random()*2-1)*amp|0);
        img.data[i*4]=v>255?255:(v<0?0:v); img.data[i*4+1]=v>255?255:(v<0?0:v); img.data[i*4+2]=v>255?255:(v<0?0:v); img.data[i*4+3]=255;
    }
    ctx.putImageData(img,0,0);
    ctx.fillStyle=speck;
    for(let k=0;k<size*2;k++){ ctx.fillRect(Math.random()*size|0,Math.random()*size|0,1+(Math.random()*2|0),1); }
    const tx=new THREE.CanvasTexture(cv);
    tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
    return tx;
    }catch(e){ return null; }
}
const texGrain=makeNoiseTex(128,232,14,'rgba(0,0,0,0.08)');
const sharedWaterMat=new THREE.MeshLambertMaterial({ color:0x2f7fb8, transparent:true, opacity:0.88, depthWrite:false });
if(texGrain){ texGrain.repeat.set(2048,2048); groundMat.map=texGrain; groundMat.needsUpdate=true; }
const texWater=makeNoiseTex(128,235,10,'rgba(20,60,110,0.12)');
if(texWater) sharedWaterMat.map=texWater;
const texAsphalt=makeNoiseTex(128,218,16,'rgba(0,0,0,0.14)');
if(texAsphalt){
    for(const _rm of [roadMatMain,roadMatService,roadMatPed,roadMatBridge,sidewalkMat]){ _rm.map=texAsphalt; _rm.needsUpdate=true; }
}
const skyDome=(function(){
    try{
    const W=1024, H=512;
    const cv=document.createElement('canvas'); cv.width=W; cv.height=H;
    const ctx=cv.getContext('2d');
    const gr=ctx.createLinearGradient(0,0,0,H);
    gr.addColorStop(0,'#245a9c'); gr.addColorStop(0.35,'#4f8cc8'); gr.addColorStop(0.55,'#8fbfe4');
    gr.addColorStop(0.68,'#c8dfee'); gr.addColorStop(0.78,'#e9f2f6'); gr.addColorStop(1,'#f4f8f9');
    ctx.fillStyle=gr; ctx.fillRect(0,0,W,H);
    for(let k=0;k<130;k++){
        const cx=Math.random()*W, cy=40+Math.random()*220, r=14+Math.random()*44;
        const a=0.10+Math.random()*0.16;
        for(const ox of [-W,0,W]){
            const rg=ctx.createRadialGradient(cx+ox,cy,1,cx+ox,cy,r);
            rg.addColorStop(0,'rgba(255,255,255,'+a.toFixed(3)+')'); rg.addColorStop(0.7,'rgba(255,255,255,'+(a*0.45).toFixed(3)+')'); rg.addColorStop(1,'rgba(255,255,255,0)');
            ctx.fillStyle=rg;
            ctx.beginPath(); ctx.ellipse(cx+ox,cy,r*1.9,r*0.5,0,0,Math.PI*2); ctx.fill();
        }
    }
    for(let k=0;k<26;k++){
        const cx=Math.random()*W, cy=60+Math.random()*180, r=20+Math.random()*40;
        const a=0.08+Math.random()*0.10;
        for(const ox of [-W,0,W]){
            const rg=ctx.createRadialGradient(cx+ox,cy,1,cx+ox,cy,r);
            rg.addColorStop(0,'rgba(210,222,232,'+a.toFixed(3)+')'); rg.addColorStop(1,'rgba(210,222,232,0)');
            ctx.fillStyle=rg;
            ctx.beginPath(); ctx.ellipse(cx+ox,cy,r*2.2,r*0.6,0,0,Math.PI*2); ctx.fill();
        }
    }
    const img=ctx.getImageData(0,0,W,H), dd=img.data;
    for(let i=0;i<dd.length;i+=4){ const n=(Math.random()*6-3)|0; dd[i]+=n; dd[i+1]+=n; dd[i+2]+=n; }
    ctx.putImageData(img,0,0);
    const tx=new THREE.CanvasTexture(cv);
    tx.wrapS=THREE.RepeatWrapping;
    const m=new THREE.Mesh(new THREE.SphereGeometry(1200,40,20),
        new THREE.MeshBasicMaterial({ map:tx, side:THREE.BackSide, fog:false, depthWrite:false }));
    m.renderOrder=-1; m.frustumCulled=false;
    scene.add(m);
    return m;
    }catch(e){ return null; }
})();
{ const _tb=STREETS.find(s=>{ try{ if(!s.bridge||s.cls!=='ped'||!s.points||s.points.length<2) return false; var _a=s.points[0],_e=s.points[s.points.length-1]; var _mx=(_a[0]+_e[0])/2,_mz=(_a[1]+_e[1])/2; var _dx=_mx+665,_dz=_mz+1383; if(_dx*_dx+_dz*_dz>1600) return false; if(!s.path||Math.abs(s.path.total-135)>25) return false; return true; }catch(_){ return false; } });
  if(_tb){ _tb.deckFlush=true;
    if(!BRIDGES.some(b=>b.roadIdx===STREETS.indexOf(_tb))){
      BRIDGES.push({path:_tb.path,width:3,rise:7,name:'Тещин міст',roadIdx:STREETS.indexOf(_tb),cls:'ped'});
    } } }
    try{
        for(const br of BRIDGES){
            if(br.rise) continue;
            try{
                const _bs=closestS(br.path,-149,-1279);
                const _pp=samplePath(br.path,_bs,false);
                if(Math.hypot(_pp.x+149,_pp.z+1279)<15&&br.path.total>80){ br.rise=8; }
            }catch(e){}
        }
    }catch(e){}
/*@XINLINE:rail_data*/
const sleeperTex=(function(){
    try{
    const cv=document.createElement('canvas'); cv.width=cv.height=64;
    const c=cv.getContext('2d');
    c.fillStyle='#6f675c'; c.fillRect(0,0,64,64);
    for(let i=0;i<300;i++){ c.fillStyle='rgba(0,0,0,0.12)'; c.fillRect(Math.random()*64|0,Math.random()*64|0,2,1); }
    c.fillStyle='#3d3831';
    for(let y=0;y<64;y+=8){ c.fillRect(0,y,64,5); }
    const tx=new THREE.CanvasTexture(cv);
    tx.wrapS=tx.wrapT=THREE.RepeatWrapping;
    return tx;
    }catch(e){ return null; }
})();
const ballastMat=new THREE.MeshLambertMaterial({ color:0x8a8478 });
if(sleeperTex) ballastMat.map=sleeperTex;
const railMat=new THREE.MeshLambertMaterial({ color:0x777d84, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
// v79: рельсы и балласт поездов заметно темнее трамвайных
const ballastMatTrain=new THREE.MeshLambertMaterial({ color:0x4f4a41 });
if(sleeperTex) ballastMatTrain.map=sleeperTex;
const railMatTrain=new THREE.MeshLambertMaterial({ color:0x33373d, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
function addRailRibbon(merger,flat,off,hw,yFn,x0,x1,z0,z1){
    let total=0;
    const cum=[0];
    const n=flat.length/2;
    for(let i=1;i<n;i++){ total+=Math.hypot(flat[i*2]-flat[(i-1)*2],flat[i*2+1]-flat[(i-1)*2+1]); cum.push(total); }
    if(total<4) return false;
    const steps=Math.max(2,Math.min(300,Math.round(total/3.5)));
    let prev=null, any=false;
    const at=(s)=>{
        s=Math.max(0,Math.min(total,s));
        let i=1; while(i<n-1&&cum[i]<s) i++;
        const l=cum[i]-cum[i-1]||1, tt=(s-cum[i-1])/l;
        const x=flat[(i-1)*2]+(flat[i*2]-flat[(i-1)*2])*tt;
        const z=flat[(i-1)*2+1]+(flat[i*2+1]-flat[(i-1)*2+1])*tt;
        const dx=flat[i*2]-flat[(i-1)*2], dz=flat[i*2+1]-flat[(i-1)*2+1];
        const L=Math.hypot(dx,dz)||1;
        return {x,z,tx:dx/L,tz:dz/L};
    };
    for(let i=0;i<=steps;i++){
        const p=at(total*i/steps);
        const rx=-p.tz, rz=p.tx;
        const ax=p.x+rx*off, az=p.z+rz*off;
        const x1v=ax-rx*hw, z1v=az-rz*hw, x2v=ax+rx*hw, z2v=az+rz*hw;
        const y1=yFn(x1v,z1v), y2=yFn(x2v,z2v);
        const cur={x:p.x,z:p.z,l:{x:x1v,y:y1,z:z1v},r:{x:x2v,y:y2,z:z2v}};
        if(prev){
            const mx=(prev.x+cur.x)/2, mz=(prev.z+cur.z)/2;
            if(mx>=x0&&mx<x1&&mz>=z0&&mz<z1){
                merger.add([prev.l.x,prev.l.y,prev.l.z,prev.r.x,prev.r.y,prev.r.z,cur.l.x,cur.l.y,cur.l.z,cur.r.x,cur.r.y,cur.r.z],[0,1,2,1,3,2],[1,1,1]);
                any=true;
            }
        }
        prev=cur;
    }
    return any;
}
// v59: индекс рельсов — трамвайные и ж/д пути свободны от объектов
const RAIL_CELL=60;
const railGrid=new Map();
(function initRailGrid(){
    try{
        for(const kind of ['tram','rail']){
            const hw=kind==='tram'?1.35:2.0;
            const arr=(typeof RAIL_DATA!=='undefined'&&RAIL_DATA)?RAIL_DATA[kind]:[];
            for(const flat of arr){
                for(let i=0;i<flat.length-2;i+=2){
                    const ax=flat[i],az=flat[i+1],bx=flat[i+2],bz=flat[i+3];
                    if(Math.hypot(bx-ax,bz-az)<0.5) continue;
                    const rec={ax,az,bx,bz,hw};
                    const cx0=Math.floor((Math.min(ax,bx)-4)/RAIL_CELL), cx1=Math.floor((Math.max(ax,bx)+4)/RAIL_CELL);
                    const cz0=Math.floor((Math.min(az,bz)-4)/RAIL_CELL), cz1=Math.floor((Math.max(az,bz)+4)/RAIL_CELL);
                    for(let cx=cx0;cx<=cx1;cx++)for(let cz=cz0;cz<=cz1;cz++){
                        const k=cx*100003+cz;
                        let a2=railGrid.get(k); if(!a2){a2=[];railGrid.set(k,a2);}
                        a2.push(rec);
                    }
                }
            }
        }
    }catch(e){}
})();
function onRails(x,z,margin){
    try{
        const cx=Math.floor(x/RAIL_CELL), cz=Math.floor(z/RAIL_CELL);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const a2=railGrid.get((cx+ax)*100003+(cz+az));
            if(!a2) continue;
            for(const s of a2){
                const dx=s.bx-s.ax,dz=s.bz-s.az,L2=dx*dx+dz*dz||1e-9;
                let t=((x-s.ax)*dx+(z-s.az)*dz)/L2; t=Math.max(0,Math.min(1,t));
                if(Math.hypot(x-(s.ax+dx*t),z-(s.az+dz*t))<s.hw+(margin||0)) return true;
            }
        }
    }catch(e){}
    return false;
}
// v102: остановки общественного транспорта (модель из models/tram_station: стекло, крыша, скамья, реклама)
const stopPostG=new THREE.BoxGeometry(0.09,2.5,0.09); stopPostG.translate(0,1.25,0);
const stopRoofG=new THREE.BoxGeometry(3.2,0.09,1.7); stopRoofG.translate(0,2.55,0);
const stopBackG=new THREE.BoxGeometry(3.0,1.5,0.06); stopBackG.translate(0,1.45,-0.72);
const stopSideG=new THREE.BoxGeometry(0.06,1.5,1.44); stopSideG.translate(0,1.45,0);
const stopBenchG=new THREE.BoxGeometry(2.4,0.08,0.42); stopBenchG.translate(0,0.62,-0.35);
const stopWoodSeatG=new THREE.BoxGeometry(3.9,0.09,0.45); stopWoodSeatG.translate(0,0.46,0.55);/*v277 full-width bench near rear glass*/
const stopWoodBackG=new THREE.BoxGeometry(3.9,0.55,0.09); stopWoodBackG.translate(0,0.75,0.82);/*v277*/
const stopWoodLegG=new THREE.BoxGeometry(0.09,0.46,0.4); stopWoodLegG.translate(0,0.23,0.55);/*v277 under moved seat*/
const stopLegG=new THREE.BoxGeometry(0.08,0.58,0.36); stopLegG.translate(0,0.29,-0.35);
const stopSignG=new THREE.BoxGeometry(0.5,0.5,0.04);
const stopPoleG=new THREE.CylinderGeometry(0.045,0.045,2.6,6); stopPoleG.translate(0,1.3,0);
const stopAdG=new THREE.PlaneGeometry(1.0,1.55);
for(const _sg of [stopPostG,stopRoofG,stopBackG,stopSideG,stopBenchG,stopLegG,stopSignG,stopPoleG,stopAdG]){ _sg.userData.shared=true; }
const stopFrameM=new THREE.MeshLambertMaterial({color:0x2f3438});
const stopRoofM=new THREE.MeshLambertMaterial({color:0x3d6b6f});
const stopGlassM=new THREE.MeshLambertMaterial({color:0xbfd9e2});
const stopBenchM=new THREE.MeshLambertMaterial({color:0x7a5230});
const stopSignM=new THREE.MeshLambertMaterial({color:0x1a56c4});
let stopPosterM=null;
function stopPosterMat(){
    if(stopPosterM) return stopPosterM;
    try{
        if(typeof MODELS==='undefined'||!MODELS.poster) return null;
        const d=MODELS.poster, n=d.w*d.h;
        const arr=new Uint8Array(n*3), raw=atob(d.d);
        for(let i=0;i<n*3;i++) arr[i]=raw.charCodeAt(i);
        const tx=new THREE.DataTexture(arr,d.w,d.h,THREE.RGBFormat);
        tx.needsUpdate=true; tx.minFilter=THREE.LinearFilter; tx.magFilter=THREE.LinearFilter; tx.flipY=true;
        stopPosterM=new THREE.MeshLambertMaterial({map:tx}); // v103: flipY
    }catch(e){ return null; }
    return stopPosterM;
}
function stopModelGeo(){/*v274 shelter: arc roof + side rects + rear glass (shared geos, fresh group per stop)*/
    try{
        if(!window.__stopRoofG){
            var _rg=new THREE.CylinderGeometry(9,9,4.4,14,1,true,Math.PI*1.5-0.16,0.32);
            _rg.rotateZ(-Math.PI/2);
            _rg.computeBoundingBox();
            var _bb=_rg.boundingBox;
            _rg.translate(-(_bb.min.x+_bb.max.x)/2,2.45-_bb.min.y,-(_bb.min.z+_bb.max.z)/2);
            window.__stopRoofG=_rg;
            window.__stopSideG=new THREE.BoxGeometry(0.08,2.4,2.2);
            window.__stopGlassG=new THREE.BoxGeometry(4.2,2.3,0.06);
            window.__stopGlassM=new THREE.MeshLambertMaterial({color:0xbfd9e2,transparent:true,opacity:0.35});
        }
        var _smat=stopModelMat();
        var _grp=new THREE.Group();
        _grp.add(new THREE.Mesh(window.__stopRoofG,_smat));
        var _sl=new THREE.Mesh(window.__stopSideG,window.__stopGlassM);/*v277 glass sides*/ _sl.position.set(-2.1,1.27,0); _grp.add(_sl);
        var _sr=new THREE.Mesh(window.__stopSideG,window.__stopGlassM);/*v277*/ _sr.position.set(2.1,1.27,0); _grp.add(_sr);
        var _gl=new THREE.Mesh(window.__stopGlassG,window.__stopGlassM); _gl.position.set(0,1.25,1.05); _grp.add(_gl);
        return _grp;
    }catch(e){ return null; }
}
function stopModelMat(){
    try{
        if(window.__stopMat) return window.__stopMat;
        window.__stopMat=new THREE.MeshLambertMaterial({color:0x8f959e,side:THREE.DoubleSide});
        return window.__stopMat;
    }catch(e){ return null; }
}
function loadChunkStops(cx,cz,chunkKey){
    try{ initStopsBuckets(); }catch(e){console.error('[LAYER-ERR]','stops',e.message);} // v102: лениво, т.к. STOP_POINTS ниже по файлу
    const idxList=stopsByChunk.get(chunkKey);
    if(!idxList||!idxList.length) return null;
    const group=new THREE.Group();
    for(const si of idxList){
        const s=STOP_POINTS[si];
        let nr=null;
        try{/*v159 main-first*/
            let _best=null,_bd=1e18,_br=1;
            for(const _o of queryStreets(s.x,s.z,30)){
                if(_o.cls!=='main'&&_o.cls!=='service') continue;
                if(_o.bridge) continue;
                const _d=distanceToPath(_o.path,s.x,s.z);
                const _rk=(_o.cls==='main')?0:1;
                if(!_best||_rk<_br||(_rk===_br&&_d<_bd)){ _best=_o; _bd=_d; _br=_rk; }
            }
            if(_best) nr={street:_best,s:closestS(_best.path,s.x,s.z)};
        }catch(e){console.error('[LAYER-ERR]','stops',e.message);}
        if(!nr||!nr.street) continue;
        const pp=samplePath(nr.street.path,nr.s,false);
        const hw=Math.max(nr.street.width,nr.street.cls==='main'?6:5)/2;
        let px=s.x, pz=s.z;
        {
            const ox=s.x-pp.x, oz=s.z-pp.z;
            const od=Math.hypot(ox,oz);
            if(od<hw+1.0){
                let nx=0, nz=0;
                if(od>0.01){ nx=ox/od; nz=oz/od; } else { nx=-pp.tz; nz=pp.tx; }
                px=pp.x+nx*(hw+2.2); pz=pp.z+nz*(hw+2.2);
            }
        }
        if(tooCloseToAnyStreet(px,pz,0.2,null)) continue;/*v104*/
        if(circleHitsBuilding({x:px,z:pz},1.9)) continue;
        if(archFloorAt(px,pz)!==null) continue;
        { let _pxr259=px,_pzr259=pz; for(let _pi259=0;_pi259<4;_pi259++){ if(!onRails(_pxr259,_pzr259,2.0)) break; const _vx259=_pxr259-pp.x,_vz259=_pzr259-pp.z,_vl259=Math.hypot(_vx259,_vz259)||1; _pxr259=pp.x+_vx259/_vl259*(_vl259+1.6); _pzr259=pp.z+_vz259/_vl259*(_vl259+1.6); } px=_pxr259; pz=_pzr259; }/*v259 stops step past rails toward houses*/
        if(onRails(px,pz,2.0)) continue;
        {
            const fdx=px-pp.x, fdz=pz-pp.z;
            if(Math.hypot(fdx,fdz)>9) continue;
        }
        const _tx=pp.tx, _tz=pp.tz;
        let face=Math.atan2(_tx,_tz)+Math.PI/2;
        {
            const rx=pp.x-px, rz=pp.z-pz, rl=Math.hypot(rx,rz)||1;
            if(Math.sin(face)*rx/rl+Math.cos(face)*rz/rl>0) face=Math.atan2(_tx,_tz)-Math.PI/2;
        }
        const y=getTerrainY(px,pz);
        const g=new THREE.Group();
        const add=(geo,mat,px,py,pz)=>{
            const m=new THREE.Mesh(geo,mat);
            m.position.set(px,py,pz);
            g.add(m);
            return m;
        };
        try{ const _shelter274=stopModelGeo(); if(_shelter274){ g.add(_shelter274); } }catch(e){console.error('[LAYER-ERR]','stops',e.message);}/*v274*/
        try{ const _sb=new THREE.Mesh(stopWoodSeatG,stopBenchM); _sb.position.set(0,0,0); g.add(_sb); const _bb=new THREE.Mesh(stopWoodBackG,stopBenchM); _bb.position.set(0,0,0); g.add(_bb); const _l1=new THREE.Mesh(stopWoodLegG,stopBenchM); _l1.position.set(-1.5,0,0);/*v277*/ g.add(_l1); const _l2=new THREE.Mesh(stopWoodLegG,stopBenchM); _l2.position.set(1.5,0,0);/*v277*/ g.add(_l2); }catch(e){console.error('[LAYER-ERR]','stops',e.message);}
        add(stopPoleG,stopFrameM,2.75,0,-0.9);/*v277 pole stands next to shelter*/
        add(stopSignG,stopSignM,2.75,2.75,-0.9);/*v277*/
        /*v277 pad deleted (fell with shelter, triggered falls from aside)*/
        try{ if(s.t&&s.t.length){ var _spmc=(window.__stopPlateM=window.__stopPlateM||{}); var _spck=s.t.slice().sort((a,b)=>a-b).join(','); var _sppm=_spmc[_spck]; if(!_sppm){ var _spcv=document.createElement('canvas'); _spcv.width=128; _spcv.height=128; var _spcc=_spcv.getContext('2d'); _spcc.fillStyle='#eef1f4'; _spcc.fillRect(0,0,128,128); _spcc.strokeStyle='#10203a'; _spcc.lineWidth=6; _spcc.strokeRect(3,3,122,122); _spcc.fillStyle='#10203a'; _spcc.textAlign='center'; _spcc.textBaseline='middle'; _spcc.font='bold 30px Arial'; var _sptx=s.t.slice().sort((a,b)=>b-a); for(var _ri=0;_ri<_sptx.length;_ri+=2){ var _rl=_sptx[_ri]+(_ri+1<_sptx.length?'  '+_sptx[_ri+1]:''); _spcc.fillText(_rl,64,26+(_ri>>1)*38); } _sppm=new THREE.MeshBasicMaterial({map:new THREE.CanvasTexture(_spcv)}); _spmc[_spck]=_sppm; } var _sppq=new THREE.Mesh(window.__stopPlateG||(window.__stopPlateG=new THREE.PlaneGeometry(0.46,0.46)),_sppm); _sppq.position.set(2.75,2.75,-0.935);/*v277*/ _sppq.rotation.y=Math.PI; g.add(_sppq); } }catch(e){console.error('[LAYER-ERR]','stops',e.message);}/*v174 stop route numbers on sign*/
        /*v277 poster deleted (hung loose inside shelter)*/
        g.position.set(px,y,pz);
        g.rotation.y=face;
        group.add(g);
        try{
            destructibles.push({kind:'stop',mesh:g,x:px,z:pz,y:y,radius:2.6,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey});
        }catch(e){console.error('[LAYER-ERR]','stops',e.message);}
    }
    return group.children.length?group:null;
}
function loadChunkRails(cx,cz){
    const x0=DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0=DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    // v79: рельсы лежат поверх дороги и тротуара — видны и там, где тротуар пересекает пути
    const yB=(x,z)=>Math.max(getTerrainY(x,z)+0.15, getRoadY(x,z)+0.01);
    const yR=(x,z)=>Math.max(getTerrainY(x,z)+0.30, getRoadY(x,z)+0.03);
    let any=false;
    const mergers=[];
    for(const kind of ['tram','rail']){
        const hw=kind==='tram'?1.35:2.0;
        const mB=createMeshMerger(kind==='tram'?ballastMat:ballastMatTrain,false);
        const mR=createMeshMerger(kind==='tram'?railMat:railMatTrain,false);
        mergers.push(mB,mR);
        for(const flat of RAIL_DATA[kind]){
            let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;
            for(let i=0;i<flat.length;i+=2){ if(flat[i]<mnx)mnx=flat[i]; if(flat[i]>mxx)mxx=flat[i]; if(flat[i+1]<mnz)mnz=flat[i+1]; if(flat[i+1]>mxz)mxz=flat[i+1]; }
            if(mxx<x0-40||mnx>x1+40||mxz<z0-40||mnz>z1+40) continue;
            if(addRailRibbon(mB,flat,0,hw,yB,x0,x1,z0,z1)) any=true;
            if(addRailRibbon(mR,flat,-0.675,0.09,yR,x0,x1,z0,z1)) any=true;
            if(addRailRibbon(mR,flat,0.675,0.09,yR,x0,x1,z0,z1)) any=true;
        }
    }
    if(!any) return null;
    const group=new THREE.Group();
    for(const m of mergers){ const mesh=m.build(); if(mesh) group.add(mesh); }
    return group.children.length?group:null;
}
/*@XINLINE:models*/
function loadChunkGround(cx,cz){
    // Земля и вода чанка — по тем же глобальным клеткам DEM (общие рёбра
    // совпадают, трещин нет). Плоские участки дальше правятся патчами высот.
    const g = ELEV_DATA;
    const fx0=(DIST_MIN_X+cx*CHUNK_SIZE-g.minX)/(g.maxX-g.minX)*g.segX;
    const fx1=(DIST_MIN_X+(cx+1)*CHUNK_SIZE-g.minX)/(g.maxX-g.minX)*g.segX;
    const fz0=(DIST_MIN_Z+cz*CHUNK_SIZE-g.minZ)/(g.maxZ-g.minZ)*g.segZ;
    const fz1=(DIST_MIN_Z+(cz+1)*CHUNK_SIZE-g.minZ)/(g.maxZ-g.minZ)*g.segZ;
    const ix0=Math.max(0,Math.floor(fx0)-1), ix1=Math.min(g.segX,Math.ceil(fx1)+1);
    const iz0=Math.max(0,Math.floor(fz0)-1), iz1=Math.min(g.segZ,Math.ceil(fz1)+1);
    const group = new THREE.Group();
    const landColor = new THREE.Color(0x33422f);
    const sandColor = new THREE.Color(0xccb17e);
    const vertsPerRow = ix1-ix0+1;
    const vertices=[], uvs=[], colors=[];
    for(let iz=iz0; iz<=iz1; iz++){
        const z = g.minZ + (g.maxZ-g.minZ)*iz/g.segZ;
        for(let ix=ix0; ix<=ix1; ix++){
            const x = g.minX + (g.maxX-g.minX)*ix/g.segX;
            const y = portCarveY(x,z,sampleElevation(x,z));/*v270 mesh matches physics queries (24m cells diverged by meters)*/
            vertices.push(x, y, z);
            uvs.push(ix/g.segX, iz/g.segZ);
            const jx=((ix*73856093)^(iz*19349663))>>>0;
            const jt=(jx%1000)/1000-0.5;
            const t = THREE.MathUtils.clamp((y-WATER_LEVEL+jt*1.2)/BEACH_BAND, 0, 1);
            const c = sandColor.clone().lerp(landColor, t);
            if(y>=WATER_LEVEL&&inPortPoly(x,z)) c.copy(portConcrete);
            colors.push(c.r, c.g, c.b);
        }
    }
    const indices=[];
    for(let iz=iz0; iz<iz1; iz++){
        for(let ix=ix0; ix<ix1; ix++){
            const a=(iz-iz0)*vertsPerRow+(ix-ix0), b=a+1, c=a+vertsPerRow, d=c+1;
            indices.push(a,c,b, b,c,d);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    group.add(new THREE.Mesh(geometry, groundMat));
    const waterMat = sharedWaterMat;
    const wverts=[], widx=[], wuvs=[]; let vc=0;
    for(let iz=iz0; iz<iz1; iz++){
        for(let ix=ix0; ix<ix1; ix++){
            const a=iz*(g.segX+1)+ix, b=a+1, c=a+g.segX+1, d=c+1;
            const va=portCarveY(g.minX+(g.maxX-g.minX)*ix/g.segX,g.minZ+(g.maxZ-g.minZ)*iz/g.segZ,g.values[a]), vb=portCarveY(g.minX+(g.maxX-g.minX)*(ix+1)/g.segX,g.minZ+(g.maxZ-g.minZ)*iz/g.segZ,g.values[b]), vc2=portCarveY(g.minX+(g.maxX-g.minX)*ix/g.segX,g.minZ+(g.maxZ-g.minZ)*(iz+1)/g.segZ,g.values[c]), vd=portCarveY(g.minX+(g.maxX-g.minX)*(ix+1)/g.segX,g.minZ+(g.maxZ-g.minZ)*(iz+1)/g.segZ,g.values[d]);/*v158*/
            if(va>WATER_LEVEL || vb>WATER_LEVEL || vc2>WATER_LEVEL || vd>WATER_LEVEL) continue;
            const x0 = g.minX + (g.maxX-g.minX)*ix/g.segX;
            const x1 = g.minX + (g.maxX-g.minX)*(ix+1)/g.segX;
            const z0 = g.minZ + (g.maxZ-g.minZ)*iz/g.segZ;
            const z1 = g.minZ + (g.maxZ-g.minZ)*(iz+1)/g.segZ;
            const y = WATER_LEVEL + 0.08;
            wverts.push(x0,y,z0, x1,y,z0, x0,y,z1, x1,y,z1);
            wuvs.push(x0*0.25,z0*0.25, x1*0.25,z0*0.25, x0*0.25,z1*0.25, x1*0.25,z1*0.25);
            widx.push(vc,vc+2,vc+1, vc+1,vc+2,vc+3);
            vc+=4;
        }
    }
    if(wverts.length){
        const wgeo = new THREE.BufferGeometry();
        wgeo.setAttribute('position', new THREE.Float32BufferAttribute(wverts,3));
        wgeo.setAttribute('uv', new THREE.Float32BufferAttribute(wuvs,2));
        wgeo.setIndex(widx);
        wgeo.computeVertexNormals();
        group.add(new THREE.Mesh(wgeo, waterMat));
    }
    return group;
}

/* Лестницы: ступени по OSM steps + Потёмкинская (OSM_DATA.stairs из сборки) —
   один статичный merged-меш: проступи + подступенки + боковые тетивы. */
const stairMat = new THREE.MeshLambertMaterial({ color:0x9a938a, side:THREE.DoubleSide });
await __tick(82,'Сходи');
(function buildStairsMesh(){
    const list = OSM_DATA.stairs || [];
    if(!list.length) return;
    const merger = createMeshMerger(stairMat, false);
    const col = [1,1,1];
    for(const f of list){
        const dx=f.bx-f.ax, dz=f.bz-f.az;
        const L=Math.hypot(dx,dz);
        if(L<4) continue;
        const ux=dx/L, uz=dz/L, px=-uz, pz=ux;
        const topH=(f.topH!==undefined)?f.topH:getTerrainY(f.ax,f.az);
        const botH=(f.botH!==undefined)?f.botH:getTerrainY(f.bx,f.bz);
        const drop=topH-botH;
        if(drop<1) continue;
        const n0=Math.max(4,Math.min(220,f.steps||Math.round(L/0.75)));
        const hw0=f.w0/2, hw1=f.w1/2;
        // Пролёты с площадками (Потёмкинская: 10 маршей) или равномерные ступени
        const recs=[];
        if(f.spans&&f.spans.length){
            const nF=f.spans.length, landRun=1.5;
            let S=0; for(const c of f.spans) S+=c;
            const pitch=(L-landRun*(nF-1))/S;
            let s=0;
            for(let fi=0;fi<nF;fi++){
                for(let k=0;k<f.spans[fi];k++){ recs.push([s,s+pitch]); s+=pitch; }
                if(fi<nF-1) s+=landRun;
            }
            const sc=L/(s||1);
            for(const r of recs){ r[0]*=sc; r[1]*=sc; }
        }else{
            for(let k=0;k<n0;k++) recs.push([k*L/n0,(k+1)*L/n0]);
        }
        for(const rs of recs){
            const t0=rs[0]/L, t1=rs[1]/L, tm=(t0+t1)/2;
            const y0=topH-drop*t0, y1=topH-drop*t1;
            const cx0=f.ax+dx*t0, cz0=f.az+dz*t0, cx1=f.ax+dx*t1, cz1=f.az+dz*t1;
            const hw=hw0+(hw1-hw0)*tm;
            // проступь (плоская) на высоте передней кромки
            merger.add([cx0+px*hw,y1,cz0+pz*hw, cx0-px*hw,y1,cz0-pz*hw, cx1+px*hw,y1,cz1+pz*hw, cx1-px*hw,y1,cz1-pz*hw],[0,1,2,1,3,2],col);
            // подступенок у задней кромки
            merger.add([cx0+px*hw,y1,cz0+pz*hw, cx0-px*hw,y1,cz0-pz*hw, cx0+px*hw,y0,cz0+pz*hw, cx0-px*hw,y0,cz0-pz*hw],[0,1,2,1,3,2],col);
        }
        // боковые тетивы во всю длину
        for(const s of [-1,1]){
            const ox=px*s, oz=pz*s;
            const wA=hw0, wB=hw1;
            merger.add([f.ax+ox*wA,topH+0.9,f.az+oz*wA, f.bx+ox*wB,botH+0.9,f.bz+oz*wB, f.ax+ox*wA,topH-0.6,f.az+oz*wA, f.bx+ox*wB,botH-0.6,f.bz+oz*wB],[0,1,2,1,3,2],col);
        }
    }
    const mesh=merger.build();
    if(mesh){ mesh.frustumCulled=false; scene.add(mesh); }
})();
const stairColliders = (OSM_DATA.stairs||[]).map(f=>({ax:f.ax,az:f.az,bx:f.bx,bz:f.bz,hw:Math.max(f.w0,f.w1)/2,drive:Math.min(f.w0,f.w1)>2.6}));

/* =========================================================
   ЗАБОР ПО ПЕРИМЕТРУ — чтобы издалека было видно "дальше дороги нет"
========================================================= */

function createPerimeterFence(){
    const merger = createMeshMerger(fenceMat, false);
    const corners = [
        [DIST_MIN_X,DIST_MIN_Z],[DIST_MAX_X,DIST_MIN_Z],
        [DIST_MAX_X,DIST_MAX_Z],[DIST_MIN_X,DIST_MAX_Z],[DIST_MIN_X,DIST_MIN_Z]
    ];
    const fenceH = 2.2;
    for(let e=0;e<4;e++){
        const [x1,z1]=corners[e], [x2,z2]=corners[e+1];
        const len = Math.hypot(x2-x1,z2-z1);
        const steps = Math.max(2, Math.round(len/14));
        let prev=null;
        for(let i=0;i<=steps;i++){
            const t=i/steps;
            const x=x1+(x2-x1)*t, z=z1+(z2-z1)*t;
            const y=getTerrainY(x,z);
            const cur={x,y,z};
            if(prev){
                const verts=[prev.x,prev.y,prev.z, prev.x,prev.y+fenceH,prev.z, cur.x,cur.y,cur.z, cur.x,cur.y+fenceH,cur.z];
                merger.add(verts,[0,1,2,1,3,2],[1,1,1]);
            }
            prev=cur;
        }
    }
    const mesh = merger.build();
    if(mesh) scene.add(mesh);
}
createPerimeterFence();

/* =========================================================
   КОЛЛИЗИИ СО ЗДАНИЯМИ — с «дверным проёмом» на месте реальных
   арок (tunnel=building_passage). Работает по ПОЛНОМУ списку
   buildings[] (он не зависит от того, что сейчас на экране).
========================================================= */

function pointInPolygon(x,z,poly){
    let inside=false;
    for(let i=0,j=poly.length-1;i<poly.length;j=i++){
        const xi=poly[i][0], zi=poly[i][1], xj=poly[j][0], zj=poly[j][1];
        const intersect = ((zi>z)!==(zj>z)) && (x < (xj-xi)*(z-zi)/(zj-zi)+xi);
        if(intersect) inside=!inside;
    }
    return inside;
}

function distPointToPolygon(x,z,poly){
    let best=Infinity; const n=poly.length;
    for(let i=0;i<n;i++){
        const [x1,z1]=poly[i], [x2,z2]=poly[(i+1)%n];
        const dx=x2-x1, dz=z2-z1;
        const len2=dx*dx+dz*dz||1e-9;
        let t=((x-x1)*dx+(z-z1)*dz)/len2;
        t=Math.max(0,Math.min(1,t));
        const px=x1+dx*t, pz=z1+dz*t;
        const d=Math.hypot(x-px,z-pz);
        if(d<best) best=d;
    }
    return best;
}

function distPointToSegment(x,z,x1,z1,x2,z2){
    const dx=x2-x1, dz=z2-z1;
    const len2=dx*dx+dz*dz||1e-9;
    let t=((x-x1)*dx+(z-z1)*dz)/len2;
    t=Math.max(0,Math.min(1,t));
    const px=x1+dx*t, pz=z1+dz*t;
    return Math.hypot(x-px,z-pz);
}

function nearAnyPassage(x,z){
    for(const p of OSM_DATA.passages){
        if(distPointToSegment(x,z,p.x1,p.z1,p.x2,p.z2) < p.w/2+1.0) return true;
    }
    return false;
}

function findNearestBuildingBaseY(x,z){
    const candidates = queryGrid(x,z,20);
    let best=null, bestD=Infinity;
    for(const idx of candidates){
        const b = buildings[idx];
        const d = distPointToPolygon(x,z,b.polygon);
        if(d<bestD){ bestD=d; best=b; }
    }
    return best ? best.baseY : getTerrainY(x,z);
}

let __visOnly271=false;
function circleHitsBuildingVis271(p,r,m){ __visOnly271=true; try{ return circleHitsBuilding(p,r,m); } finally{ __visOnly271=false; } }
function moveWithBuildingCollisionVis271(object,dx,dz,radius){ __visOnly271=true; try{ return moveWithBuildingCollision(object,dx,dz,radius); } finally{ __visOnly271=false; } }
function circleHitsBuilding(position, radius, allowMouth){
    const x=position.x, z=position.z;
    const candidates = queryGrid(x,z,radius+2);
    for(const idx of candidates){
        const b = buildings[idx];
        if(__visOnly271&&!b.vis) continue;/*v271 collisions only against visible walls*/
        if(x < b.minX-radius || x > b.maxX+radius || z < b.minZ-radius || z > b.maxZ+radius) continue;
        const a = archData.get(idx);
        if(a){
            let free=false;
            for(const tt of a.tunnels){
                if(distPointToSegment(x,z,tt.x1,tt.z1,tt.x2,tt.z2) < tt.w/2 + radius*0.55){ free=true; break; }
            }
            if(!free) for(const ss of a.slots){
                if(distPointToSegment(x,z,ss.x1,ss.z1,ss.x2,ss.z2) < ss.w/2 + radius*0.55){ free=true; break; }
            }
            if(free) continue;
            if(a.inner && pointInPolygon(x,z,a.inner)) continue;
            if(pointInPolygon(x,z,b.polygon)) return true;
            if(distPointToPolygon(x,z,b.polygon) < radius){
                // Послабление у порталов — только для едущих (проезд сквозь
                // арку); при расстановке (по умолчанию) стены сплошные.
                if(allowMouth && nearArchMouth(a,x,z,radius)) continue;
                return true;
            }
            continue;
        }
        if(pointInPolygon(x,z,b.polygon)) return true;
        if(distPointToPolygon(x,z,b.polygon) < radius) return true;
    }
    return false;
}

function deckLevelAt(x,z,y){
    try{
        const cell=brGrid().get(Math.floor(x/200)*100000+Math.floor(z/200));
        if(!cell) return null;
        for(const br of cell){
            const hw=Math.max(br.width||6,6)/2+1.0;
            if(distanceToPath(br.path,x,z)>hw) continue;
            const dy=bridgeDeckYAt(br,x,z);
            if(Math.abs(y-dy)<2.0) return dy;
        }
    }catch(e){}
    return null;
}
var __vehHW={};
function pedSupportY(x,z,refY){ try{ var hd=0; try{ hd=playerCar.rotation.y; }catch(e){} var g=null; try{ g=computeDrivingY(x,z,hd,refY); }catch(e){} try{ if(g!==null&&g!==undefined){ for(const _ps293 of queryStreets(x,z,8)){ if(_ps293.cls!=='ped'||_ps293.bridge) continue; if(distanceToPath(_ps293.path,x,z)<=Math.max(_ps293.width,2.5)/2){ try{ var _ry296=getRoadY(x,z); if(Math.abs(g-_ry296)<0.02) g=_ry296-0.24; else g+=0.03; }catch(e){} break; }/*v296 ribbons hug ground*/ } } }catch(e){}/*v293 ped ribbon lift*/ var best=(g===null||g===undefined)?-1e9:g; var roof=-1e9; try{ roof=buildingTopAt(x,z); }catch(e){} if(roof>-1e8&&roof<=refY+1.0&&roof>best) best=roof; var dk=null; try{ dk=deckLevelAt(x,z,refY); }catch(e){} if(dk!==null&&dk!==undefined&&dk<=refY+1.0&&dk>best) best=dk; var _lb227=null; try{ _lb227=leftBoatDeckYAt(x,z); }catch(e){} if(_lb227!==null&&_lb227!==undefined&&_lb227<=refY+1.0&&_lb227>best) best=_lb227;/*v227*/ var sh=null; try{ sh=roofShapeYAt(x,z); }catch(e){} if(sh!==null&&sh!==undefined&&sh>-1e8&&sh<=refY+1.0&&sh>best) best=sh; return best; }catch(e){ return null; } }
function pedFallTick(dt){ try{ if(typeof window!=='undefined'&&window.__ff280) return; var px2=playerCar.position.x,pz2=playerCar.position.z,py2=playerCar.position.y; var sup=pedSupportY(px2,pz2,py2); try{ if(typeof getTerrainY==='function'&&typeof WATER_LEVEL!=='undefined'&&getTerrainY(px2,pz2)<WATER_LEVEL&&sup<WATER_LEVEL+0.3) sup=WATER_LEVEL+0.3; }catch(e){}/*v279 water landing*/ if(sup===null||sup===undefined||sup<-1e8){ window.__fallV=0; return; } if(py2>sup+0.6){ if(!(window.__fallFrom>py2)) window.__fallFrom=py2; window.__fallV=Math.min((window.__fallV||0)+22*dt,55); playerCar.position.y-=window.__fallV*dt; if(playerCar.position.y<=sup){ var dr=(window.__fallFrom||sup)-sup; playerCar.position.y=sup; window.__fallV=0; window.__fallFrom=null; if(dr>10){ try{ playerSpeed=0; }catch(e){} try{ gameOver(t('falldie')); }catch(e){} } }     } else { if((window.__fallV||0)>0.01||((window.__fallFrom||sup)-sup)>0.6){ var dr2=(window.__fallFrom||sup)-sup; playerCar.position.y=sup; window.__fallV=0; window.__fallFrom=null; if(dr2>10){ try{ playerSpeed=0; }catch(e){} try{ gameOver(t('falldie')); }catch(e){} } } else { window.__fallV=0; window.__fallFrom=py2; if(py2<sup-0.05) playerCar.position.y=sup; } } }catch(e){} }
function vehHalf(m){ try{
if(!m||m==='old') return [2.0,0.9];
if(typeof isPedModel==='function'&&isPedModel(m)) return [0.4,0.3];
if(__vehHW[m]) return __vehHW[m];
var hl=2.0,hw=0.9;
try{ if(typeof carGeos==='function'){ var gg=carGeos(m); if(gg){ var bb=new THREE.Box3(); var ok=false;
if(gg.paint){ try{ if(!gg.paint.boundingBox) gg.paint.computeBoundingBox(); bb.union(gg.paint.boundingBox); ok=true; }catch(e){} }
if(gg.dark){ try{ if(!gg.dark.boundingBox) gg.dark.computeBoundingBox(); bb.union(gg.dark.boundingBox); ok=true; }catch(e){} }
if(ok){ var s=(m==='ship'||m==='shipLow')?0.35:0.67; var sz=Math.max(Math.abs(bb.min.z),Math.abs(bb.max.z))*s; var sx=Math.max(Math.abs(bb.min.x),Math.abs(bb.max.x))*s; if(sz>0.5&&sx>0.3){ hl=Math.min(8,sz); hw=Math.min(3,sx); } } } } }catch(e){}
__vehHW[m]=[hl,hw]; return [hl,hw];
}catch(e){ return [2.0,0.9]; } }
try{ __vehHW['cabinboat']=[4.4,1.5];/*v223*/ __vehHW['moto']=[1.1,0.5]; __vehHW['yacht']=[4.0,1.2]; __vehHW['cessna']=[4.4,5.8]; __vehHW['boeing']=[18.8,18.3]; }catch(e){}/*v214*/
function pedStopSolid(x,z){ try{
try{ initStopsBuckets(); }catch(e){}
if(typeof window.__stopYawCache==='undefined'){ window.__stopYawCache=new Map(); }
var _c=chunkOf(x,z);
for(var _ax=-1;_ax<=1;_ax++)for(var _az=-1;_az<=1;_az++){
var _l=null; try{ _l=stopsByChunk.get(chunkKeyOf(_c[0]+_ax,_c[1]+_az)); }catch(e){}
if(!_l) continue;
for(var _si2=0;_si2<_l.length;_si2++){
var _idx=_l[_si2]; var _s=null; try{ _s=STOP_POINTS[_idx]; }catch(e){}
if(!_s) continue;
var _dsx=_s.x-x,_dsz=_s.z-z; if(_dsx*_dsx+_dsz*_dsz>144) continue;
var _rec=window.__stopYawCache.get(_idx);
if(_rec===undefined){
_rec=null;
try{
var _best=null,_bd=1e18,_br=1;
for(var _o of queryStreets(_s.x,_s.z,30)){
if(_o.cls!=='main'&&_o.cls!=='service') continue;
if(_o.bridge) continue;
var _d=distanceToPath(_o.path,_s.x,_s.z);
var _rk=(_o.cls==='main')?0:1;
if(!_best||_rk<_br||(_rk===_br&&_d<_bd)){ _best=_o; _bd=_d; _br=_rk; }
}
if(_best){
var _pp=samplePath(_best.path,closestS(_best.path,_s.x,_s.z),false);
var _hw=Math.max(_best.width,_best.cls==='main'?6:5)/2;
var _px=_s.x,_pz=_s.z;
var _ox=_s.x-_pp.x,_oz=_s.z-_pp.z;
var _od=Math.hypot(_ox,_oz);
if(_od<_hw+1.0){
var _nx=0,_nz=0;
if(_od>0.01){ _nx=_ox/_od; _nz=_oz/_od; } else { _nx=-_pp.tz; _nz=_pp.tx; }
_px=_pp.x+_nx*(_hw+2.2); _pz=_pp.z+_nz*(_hw+2.2);
}
var _skip=false;
try{ if(tooCloseToAnyStreet(_px,_pz,0.2,null)) _skip=true; }catch(e){}
try{ if(circleHitsBuilding({x:_px,z:_pz},1.9)) _skip=true; }catch(e){}
try{ if(archFloorAt(_px,_pz)!==null) _skip=true; }catch(e){}
try{ if(onRails(_px,_pz,2.0)) _skip=true; }catch(e){}
if(Math.hypot(_px-_pp.x,_pz-_pp.z)>9) _skip=true;
if(!_skip){
var _face=Math.atan2(_pp.tx,_pp.tz)+Math.PI/2;
var _rx=_pp.x-_px,_rz=_pp.z-_pz,_rl=Math.hypot(_rx,_rz)||1;
if(Math.sin(_face)*_rx/_rl+Math.cos(_face)*_rz/_rl>0) _face=Math.atan2(_pp.tx,_pp.tz)-Math.PI/2;
_rec={px:_px,pz:_pz,face:_face};
}
}
}catch(e){ _rec=null; }
try{ window.__stopYawCache.set(_idx,_rec); }catch(e){}
}
if(!_rec) continue;
var _cf=Math.cos(_rec.face),_sf=Math.sin(_rec.face);
var _ddx=x-_rec.px,_ddz=z-_rec.pz;
var _lx=_ddx*_cf-_ddz*_sf,_lz=_ddx*_sf+_ddz*_cf;
var _pr=0.35;
var _boxes=[[-1.6,-0.9,1.6,-0.55],[-1.75,-0.9,-1.45,0.9],[1.45,-0.9,1.75,0.9],[-1.05,-1.0,1.05,-0.15]];
for(var _bi=0;_bi<_boxes.length;_bi++){
var _bb=_boxes[_bi];
var _x0=_bb[0]-_pr,_z0=_bb[1]-_pr,_x1=_bb[2]+_pr,_z1=_bb[3]+_pr;
if(_lx>_x0&&_lx<_x1&&_lz>_z0&&_lz<_z1){
var _pl=_lx-_x0,_p2=_x1-_lx,_pt=_lz-_z0,_pb=_z1-_lz;
var _m=Math.min(_pl,_p2,_pt,_pb);
if(_m===_pl) _lx=_x0; else if(_m===_p2) _lx=_x1; else if(_m===_pt) _lz=_z0; else _lz=_z1;
}
}
x=_rec.px+_lx*_cf+_lz*_sf; z=_rec.pz-_lx*_sf+_lz*_cf;
}
}
return [x,z];
}catch(e){ return null; } }
function pedPropHit(x,z,hl){/*v227*/ try{ var _fx=0,_fz=1; try{ var _yw=playerCar.rotation.y; _fx=Math.sin(_yw); _fz=Math.cos(_yw); }catch(e){} var _hl=(typeof hl==='number'&&hl>0)?hl:0.4; if(nearTreePoint(x,z,0.8)||signNear(x,z,0.7)) return true; if(nearTreePoint(x+_fx*_hl,z+_fz*_hl,0.8)||signNear(x+_fx*_hl,z+_fz*_hl,0.7)) return true; if(nearTreePoint(x-_fx*_hl,z-_fz*_hl,0.8)||signNear(x-_fx*_hl,z-_fz*_hl,0.7)) return true; }catch(e){} return false; }
function playerMoveWithCollision(dx,dz){/*v227*/ try{
var R=(typeof pedKillMode==='function'&&pedKillMode())?0.35:BODY_RADIUS;
var hw=0.9,hl=2.0;
try{ var _mm=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'old'; var _dd=vehHalf(_mm); hl=_dd[0]; hw=_dd[1]; }catch(e){}
var ox=playerCar.position.x, oz=playerCar.position.z;
var ok=moveWithBuildingCollisionVis271(playerCar,dx,dz,R);/*v271*/
if(!ok) return false;
if(typeof pedKillMode==='function'&&pedKillMode()){ try{ var _phx=playerCar.position.x,_phz=playerCar.position.z; var _hitP=false; try{ _hitP=pedPropHit(_phx,_phz,hl); }catch(e){} if(_hitP){ var _okX=true,_okZ=true; try{ _okX=!(pedPropHit(ox+dx,oz,hl)); }catch(e){} try{ _okZ=!(pedPropHit(ox,oz+dz,hl)); }catch(e){} if(_okX&&!_okZ){ playerCar.position.x=ox+dx; playerCar.position.z=oz; } else if(_okZ&&!_okX){ playerCar.position.x=ox; playerCar.position.z=oz+dz; } else if(!_okX&&!_okZ){ playerCar.position.x=ox; playerCar.position.z=oz; return false; } } }catch(e){} }/*v226*/
if(typeof isPedModel==='function'&&isPedModel((SAVE&&SAVE.inv&&SAVE.inv.curCar)||'')){ try{ var _stp227=pedStopSolid(playerCar.position.x,playerCar.position.z); if(_stp227){ playerCar.position.x=_stp227[0]; playerCar.position.z=_stp227[1]; } }catch(e){} }/*v227*/
if(hl>1.0){ var yaw=playerCar.rotation.y, fx=Math.sin(yaw), fz=Math.cos(yaw);
var pts=[[fx*hl,fz*hl],[-fx*hl,-fz*hl]];
for(var i=0;i<2;i++){ var qx=playerCar.position.x+pts[i][0], qz=playerCar.position.z+pts[i][1]; var hit=false;
try{ ensureBuiltAt266(qx,qz); }catch(e){}/*v266*/
            try{ hit=circleHitsBuildingVis271({x:qx,z:qz},Math.max(0.5,hw*0.7)); }catch(e){}
if(hit){ var top=null; try{ top=buildingTopAt(qx,qz); }catch(e){}
if(!(top>-1e8&&playerCar.position.y>top+1.0)){ playerCar.position.x=ox; playerCar.position.z=oz; return false; } } } }
return true;
}catch(e){ try{ return moveWithBuildingCollisionVis271(playerCar,dx,dz,BODY_RADIUS); }catch(e2){ return false; } } }
/*v201*/
function ensureBuiltAt266(x,z){/*v266 build blocking chunk now: no invisible walls*/
 try{
  if(typeof buildJobs==='undefined'||typeof buildOneBuilding!=='function') return;
  var c=chunkOf(x,z), k=chunkKeyOf(c[0],c[1]);
  var job=buildJobs.get(k);
  if(!job||job.i>=job.idxList.length) return;
  var t0=performance.now();
  while(job.i<job.idxList.length){ safeBuild271(job, job.idxList[job.i]); job.i++; if((performance.now()-t0)>24) break; }
 }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
}
function moveWithBuildingCollision(object, dx, dz, radius){
    const oldX=object.position.x, oldZ=object.position.z;
    const mx=oldX+dx/2, mz=oldZ+dz/2;
    try{ if(deckLevelAt(mx,mz,object.position.y)!==null){ object.position.x+=dx; object.position.z+=dz; return true; } }catch(e){}
    ensureBuiltAt266(mx,mz);/*v266*/
    if(circleHitsBuilding({x:mx,z:mz},radius*0.7)){
        try{ var _bt1=buildingTopAt(mx,mz); if(!(_bt1>-1e8&&object.position.y>_bt1+(((typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&typeof isPedModel==='function'&&isPedModel(SAVE.inv.curCar))?-0.5:1.0)))) return false; }catch(e){ return false; }
    }
    object.position.x += dx; object.position.z += dz;
    ensureBuiltAt266(object.position.x,object.position.z);/*v266*/
    if(circleHitsBuilding(object.position, radius, true)){
        try{ var _bt2=buildingTopAt(object.position.x,object.position.z); if(_bt2>-1e8&&object.position.y>_bt2+(((typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&typeof isPedModel==='function'&&isPedModel(SAVE.inv.curCar))?-0.5:1.0))) return true; }catch(e){}
        object.position.x=oldX; object.position.z=oldZ;
        return false;
    }
    return true;
}

/* =========================================================
   ЧАНК-ЗАГРУЗЧИКИ: ЗДАНИЯ
========================================================= */

/* =========================================================
   ДЕТЕРМИНИРОВАННАЯ СТИЛИЗАЦИЯ ЗДАНИЙ — один и тот же дом всегда
   выглядит одинаково между перезапусками (сид берётся из его
   постоянного ID, а не из Math.random())
========================================================= */

function hashSeed(str){
    let h = 2166136261;
    for(let i=0;i<str.length;i++){
        h ^= str.charCodeAt(i);
        h = Math.imul(h, 16777619);
    }
    return (h>>>0) || 1;
}
function seededRandom(seed){
    let s = seed>>>0;
    return function(){
        s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
        return s / 4294967296;
    };
}

const KIND_PALETTE = {
    residential: {hue:[0.06,0.12], sat:[0.18,0.30], light:[0.40,0.56]},
    commercial:  {hue:[0.09,0.14], sat:[0.14,0.24], light:[0.54,0.66]},
    public:      {hue:[0.10,0.13], sat:[0.07,0.15], light:[0.66,0.78]},
    industrial:  {hue:[0.05,0.08], sat:[0.05,0.11], light:[0.38,0.47]}
};

function buildingColorFor(bData){
    const rng = seededRandom(hashSeed(bData.id || 'B'));
    if(bData.landmark){
        const hue=0.12+rng()*0.02, sat=0.08+rng()*0.06, light=0.72+rng()*0.06;
        return new THREE.Color().setHSL(hue,sat,light);
    }
    const pal = KIND_PALETTE[bData.kind] || KIND_PALETTE.residential;
    const hue = pal.hue[0] + rng()*(pal.hue[1]-pal.hue[0]);
    const sat = pal.sat[0] + rng()*(pal.sat[1]-pal.sat[0]);
    const light = pal.light[0] + rng()*(pal.light[1]-pal.light[0]);
    return new THREE.Color().setHSL(hue,sat,light);
}

/* =========================================================
   ТАБЛИЧКИ С НОМЕРАМИ ДОМОВ — по реальным addr:housenumber из OSM
========================================================= */

const plaqueTextureCache = new Map();
function makePlaqueTexture(street, number){
    const key = (street||'')+'|'+number;
    let tex = plaqueTextureCache.get(key);
    if(tex) return tex;
    const canvas = document.createElement('canvas');
    canvas.width=220; canvas.height=110;
    const c = canvas.getContext('2d');
    c.fillStyle = '#1c3f6e'; c.fillRect(0,0,220,110);
    c.strokeStyle = '#f4f4f4'; c.lineWidth=5; c.strokeRect(4,4,212,102);
    c.fillStyle = '#ffffff';
    if(street){
        let s = street;
        if(s.length>24) s = s.slice(0,23)+'…';
        c.font = '17px Arial';
        c.textAlign='center'; c.textBaseline='top';
        c.fillText(s, 110, 10);
    }
    c.font = 'bold 52px Arial';
    c.textAlign='center'; c.textBaseline='middle';
    c.fillText(String(number), 110, 70);
    const texture = new THREE.CanvasTexture(canvas);
    plaqueTextureCache.set(key, texture);
    return texture;
}

function pickPlaqueEdge(pts){
    let best=null, bestD=Infinity;
    const n = pts.length;
    for(let i=0;i<n;i++){
        const [x1,z1]=pts[i], [x2,z2]=pts[(i+1)%n];
        const mx=(x1+x2)/2, mz=(z1+z2)/2;
        let d = Infinity;
        for(const st of queryStreets(mx,mz,200)){
            if(st.cls==='ped') continue;
            const bb=st.bbox;
            if(mx<bb.minX-45||mx>bb.maxX+45||mz<bb.minZ-45||mz>bb.maxZ+45) continue;
            const dd = distanceToPath(st.path, mx, mz);
            if(dd<d) d=dd;
        }
        const elen = Math.hypot(x2-x1,z2-z1);
        if(elen < 1.5) continue; // слишком короткое ребро (например, край выемки арки)
        if(d<bestD){ bestD=d; best={x1,z1,x2,z2,mx,mz}; }
    }
    return best;
}

// v85: таблички через кэш (без canvas на каждую сборку чанка, без утечки текстур)
const plaqueTexCache=new Map();
function plaqueTextureCached(street,addr){
    const k=(street||'')+'|'+(addr||'');
    let t=plaqueTexCache.get(k);
    if(t) return t;
    t=makePlaqueTexture(street,addr);
    plaqueTexCache.set(k,t);
    if(plaqueTexCache.size>400){
        const it=plaqueTexCache.keys();
        for(let i=0;i<100;i++){ const kk=it.next().value; const tt=plaqueTexCache.get(kk); plaqueTexCache.delete(kk); try{ if(tt) tt.dispose(); }catch(e){} }
    }
    return t;
}
const plaqueMatCache=new Map();
function plaqueMatCached(street,addr){
    const k=(street||'')+'|'+(addr||'');
    let m=plaqueMatCache.get(k);
    if(m) return m;
    m=new THREE.MeshBasicMaterial({ map:plaqueTextureCached(street,addr), polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
    plaqueMatCache.set(k,m);
    if(plaqueMatCache.size>400){ const it=plaqueMatCache.keys(); for(let i=0;i<100;i++){ plaqueMatCache.delete(it.next().value); } }
    return m;
}
let plaqueGeoShared=null;
function createAddressPlaque(bData, baseY, pts){
    const edge = pickPlaqueEdge(pts);
    if(!edge) return null;
    const ex = edge.x2-edge.x1, ez = edge.z2-edge.z1;
    const el = Math.hypot(ex,ez)||1;
    const nx = ez/el, nz = -ex/el;

    let cx=0, cz=0; for(const [x,z] of pts){ cx+=x; cz+=z; } cx/=pts.length; cz/=pts.length;
    const toEdgeX = edge.mx-cx, toEdgeZ = edge.mz-cz;
    const outSign = (nx*toEdgeX+nz*toEdgeZ) >= 0 ? 1 : -1;
    const onx = nx*outSign, onz = nz*outSign;

    // Табличка — у угла здания (не по центру), чтобы не спорить с окнами:
    // центр на 1.2–3м от угла, высота 3.1 — между цокольным рядом окон
    // (верх ~2.4) и окнами второго этажа, т.е. мимо всех стёкол.
    const exd = edge.x2-edge.x1, ezd = edge.z2-edge.z1;
    const eL = Math.hypot(exd,ezd)||1;
    const dd = Math.max(1.2, Math.min(3.0, eL*0.08));
    const px = edge.x1+exd/eL*dd + onx*0.2, pz = edge.z1+ezd/eL*dd + onz*0.2;
    // v85: общая геометрия + кэшированные текстура/материал
    if(!plaqueGeoShared){ plaqueGeoShared=new THREE.PlaneGeometry(2.4, 1.38); plaqueGeoShared.userData.shared=true; }
    const mesh = new THREE.Mesh(
        plaqueGeoShared,
        plaqueMatCached(bData.street, bData.addr)
    );
    mesh.position.set(px, baseY+3.1, pz);
    mesh.rotation.y = Math.atan2(onx, onz);
    return mesh;
}

// Процедурный фасад: межэтажные тяги, карниз и цоколь на уличном ребре.
// Сами окна рисует addBuildingWindows (по всем фасадам + двор) — здесь их
// нет, чтобы не задвоить. Данные берём из OSM (h/lvl).
function addFacadeDetails(merger, bData, pts, baseY){
    const edge = pickPlaqueEdge(pts);
    if(!edge) return;
    const ex=edge.x2-edge.x1, ez=edge.z2-edge.z1;
    const L=Math.hypot(ex,ez);
    if(!(L>=6)) return;
    const dx=ex/L, dz=ez/L;
    let cx=0,cz=0;
    for(const p of pts){ cx+=p[0]; cz+=p[1]; }
    cx/=pts.length; cz/=pts.length;
    const mx=(edge.x1+edge.x2)/2, mz=(edge.z1+edge.z2)/2;
    let nx=ez/L, nz=-ex/L;
    if(nx*(mx-cx)+nz*(mz-cz)<0){ nx=-nx; nz=-nz; }
    const h=bData.h||9;
    let nF=bData.lvl?Math.round(bData.lvl):Math.max(1,Math.round(h/3));
    nF=Math.max(1,Math.min(16,nF));
    const fh=h/nF;
    const c=buildingColorFor(bData);
    const wallL=new THREE.Color(c.r,c.g,c.b).offsetHSL(0,0,0.06);
    const bandCol=[wallL.r,wallL.g,wallL.b];
    const off=0.07;
    for(let f=1;f<nF;f++){
        const y=baseY+f*fh;
        merger.add([edge.x1+nx*off,y-0.07,edge.z1+nz*off, edge.x2+nx*off,y-0.07,edge.z2+nz*off, edge.x1+nx*off,y+0.07,edge.z1+nz*off, edge.x2+nx*off,y+0.07,edge.z2+nz*off],[0,1,2,1,3,2],bandCol);
    }
    const cy=baseY+h-0.35;
    merger.add([edge.x1+nx*(off+0.06),cy,edge.z1+nz*(off+0.06), edge.x2+nx*(off+0.06),cy,edge.z2+nz*(off+0.06), edge.x1+nx*(off+0.06),cy+0.5,edge.z1+nz*(off+0.06), edge.x2+nx*(off+0.06),cy+0.5,edge.z2+nz*(off+0.06)],[0,1,2,1,3,2],bandCol);
    merger.add([edge.x1+nx*off,baseY,edge.z1+nz*off, edge.x2+nx*off,baseY,edge.z2+nz*off, edge.x1+nx*off,baseY+1.0,edge.z1+nz*off, edge.x2+nx*off,baseY+1.0,edge.z2+nz*off],[0,1,2,1,3,2],[c.r*0.72,c.g*0.72,c.b*0.72]);
}
// Окна по одному ребру с аккуратным обходом арочных проёмов: окно
// пропускается, если по горизонтали попадает в проём, а по вертикали —
// ниже верха арки. gaps: [{x,z,w}].
function winBudget(){
    try{
        var q=SAVE&&SAVE.settings?SAVE.settings.quality:2;
        return (q===0||q===1)?300:650;
    }catch(e){ return 140; }
}
function assignGapsToEdges(pts,gaps){
    const per=[];
    for(let i=0;i<pts.length;i++) per.push([]);
    for(const g of gaps||[]){
        let best=-1, bd=1e9;
        for(let i=0;i<pts.length;i++){
            const p1=pts[i], p2=pts[(i+1)%pts.length];
            const dx=p2[0]-p1[0], dz=p2[1]-p1[1];
            const L=Math.hypot(dx,dz)||1e-9;
            const proj=((g.x-p1[0])*dx+(g.z-p1[1])*dz)/(L*L);
            if(proj<-0.05||proj>1.05) continue;
            const px=p1[0]+dx*Math.max(0,Math.min(1,proj)), pz=p1[1]+dz*Math.max(0,Math.min(1,proj));
            const dd=Math.hypot(g.x-px,g.z-pz);
            if(dd<bd){ bd=dd; best=i; }
        }
        if(best>=0&&bd<=1.5) per[best].push(g);
    }
    return per;
}
function addWindowsStrip(merger,bData,rng,state,x1,z1,x2,z2,nx,nz,baseY,gaps){
    const L=Math.hypot(x2-x1,z2-z1);
    if(!(L>=1.6)) return;
    const dx=(x2-x1)/L, dz=(z2-z1)/L;
    const h=bData.h||9;
    let nF=bData.lvl?Math.round(bData.lvl):Math.max(1,Math.round(h/3));
    nF=Math.max(1,Math.min(16,nF));
    const fh=h/nF;
    const rel=[];
    for(const g of gaps||[]){
        const dg=(g.x-x1)*dx+(g.z-z1)*dz;
        const pgx=x1+dx*Math.max(0,Math.min(L,dg)), pgz=z1+dz*Math.max(0,Math.min(L,dg));
        if(Math.hypot(g.x-pgx,g.z-pgz)>1.4) continue;
        rel.push({d:dg, hw:g.w/2});
    }
    let cols=Math.floor((L-1.0)/2.8);
    cols=Math.max(1,Math.min(cols,60));
    const rowW=cols*2.8;
    const start=(L-rowW)/2+1.4;
    const winW=1.3;
    const yArchTop=baseY+ARCH_H+0.35;
    for(let f=0;f<nF;f++){
        const yc=baseY+f*fh+Math.max(1.5,fh*0.55);
        if(yc>baseY+h-0.8) continue;
        const winH=Math.min(1.5,fh*0.55);
        const y0=yc-winH/2;
        for(let ci=0;ci<cols;ci++){
            const d=start+ci*2.8;
            let skip=false;
            if(y0<yArchTop){
                for(const g of rel){
                    if(Math.abs(d-g.d)<g.hw+winW/2+0.35){ skip=true; break; }
                }
            }
            if(skip) continue;
            const wx=x1+dx*d+nx*0.1, wz=z1+dz*d+nz*0.1;
            const ax=wx-dx*winW/2, az=wz-dz*winW/2;
            const bx=wx+dx*winW/2, bz=wz+dz*winW/2;
            const lit=rng()<0.15;
            const col2=lit?[0.95,0.75,0.42]:[0.11+rng()*0.04,0.15+rng()*0.04,0.21+rng()*0.05];
            merger.add([ax,yc-winH/2,az, bx,yc-winH/2,bz, ax,yc+winH/2,az, bx,yc+winH/2,bz],[0,1,2,1,3,2],col2);
            state.n++;
        }
    }
}

// Окна на ВСЕХ наружных фасадах + внутри двора-колодца (если есть).
function addBuildingWindows(merger, bi, bData, pts, baseY){
    const rng=seededRandom(hashSeed((bData.id||'B')+'w'));
    const state={n:0,max:winBudget()};
    let cx=0,cz=0;
    for(const p of pts){ cx+=p[0]; cz+=p[1]; }
    cx/=pts.length; cz/=pts.length;
    const a=archData.get(bi);
    const gaps=[];
    if(a){
        if(a.tunnels) for(const tt of a.tunnels) gaps.push({x:tt.x1,z:tt.z1,w:tt.w});
        if(a.mouths) for(const m of a.mouths) gaps.push({x:m[0],z:m[1],w:m[2]});
        if(a.slots) for(const ss of a.slots){ gaps.push({x:ss.x1,z:ss.z1,w:ss.w}); gaps.push({x:ss.x2,z:ss.z2,w:ss.w}); }
    }
    const eGaps=assignGapsToEdges(pts,gaps);
    const order=[];
    for(let i=0;i<pts.length;i++) order.push(i);
    order.sort((p,q)=>((eGaps[q].length>0)-(eGaps[p].length>0)));
    for(const i of order){
        if(state.n>=state.max) break;
        const p1=pts[i], p2=pts[(i+1)%pts.length];
        const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
        if(L<1.6) continue;
        let nx=(p2[1]-p1[1])/L, nz=-(p2[0]-p1[0])/L;
        const mx=(p1[0]+p2[0])/2, mz=(p1[1]+p2[1])/2;
        if(nx*(mx-cx)+nz*(mz-cz)<0){ nx=-nx; nz=-nz; }
        addWindowsStrip(merger,bData,rng,state,p1[0],p1[1],p2[0],p2[1],nx,nz,baseY,eGaps[i]);
    }
    if(a&&a.inner){
        let ccx=0,ccz=0;
        for(const p of a.inner){ ccx+=p[0]; ccz+=p[1]; }
        ccx/=a.inner.length; ccz/=a.inner.length;
        const igaps=a.tunnels.map(tt=>({x:tt.x2,z:tt.z2,w:tt.w}));
        const ieGaps=assignGapsToEdges(a.inner,igaps);
        const order2=[];
        for(let i=0;i<a.inner.length;i++) order2.push(i);
        order2.sort((p,q)=>((ieGaps[q].length>0)-(ieGaps[p].length>0)));
        for(const i of order2){
            if(state.n>=state.max) break;
            const p1=a.inner[i], p2=a.inner[(i+1)%a.inner.length];
            const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
            if(L<1.6) continue;
            let nx=(p2[1]-p1[1])/L, nz=-(p2[0]-p1[0])/L;
            const mx=(p1[0]+p2[0])/2, mz=(p1[1]+p2[1])/2;
            if(nx*(ccx-mx)+nz*(ccz-mz)<0){ nx=-nx; nz=-nz; }
            addWindowsStrip(merger,bData,rng,state,p1[0],p1[1],p2[0],p2[1],nx,nz,baseY,ieGaps[i]);
        }
    }
}


// v88: упрощение контура (Дуглас-Пекер) — меньше точек в триангуляции крыши
function simplifyPoly(pts, tol){
    if(!pts||pts.length<4||!tol) return pts;
    const ring=pts.concat([pts[0]]); // v88: кольцо замкнуто — ребро замыкания тоже тестируется
    const n=ring.length, keep=new Array(n).fill(false);
    keep[0]=true; keep[n-1]=true;
    const stack=[[0,n-1]], t2=tol*tol;
    while(stack.length){
        const se=stack.pop(), a=se[0], b=se[1];
        const ax=ring[a][0], az=ring[a][1], bx=ring[b][0], bz=ring[b][1];
        const dx=bx-ax, dz=bz-az, L2=(dx*dx+dz*dz)||1e-9;
        let dmax=-1, imid=-1;
        for(let i=a+1;i<b;i++){
            const px=ring[i][0]-ax, pz=ring[i][1]-az;
            let t=(px*dx+pz*dz)/L2; t=t<0?0:(t>1?1:t);
            const qx=px-dx*t, qz=pz-dz*t, d=qx*qx+qz*qz;
            if(d>dmax){ dmax=d; imid=i; }
        }
        if(dmax>t2&&imid>0){ keep[imid]=true; stack.push([a,imid],[imid,b]); }
    }
    const out=[];
    for(let i=0;i<n-1;i++) if(keep[i]) out.push(ring[i]);
    return out.length>=3?out:pts;
}
function bridgeCapY(cx,cz,baseY){
    try{
        const cell=brGrid().get(Math.floor(cx/200)*100000+Math.floor(cz/200));
        if(!cell) return null;
        let cap=null;
        for(const br of cell){
            const hw=Math.max(br.width||6,6)/2+1.5;
            if(distanceToPath(br.path,cx,cz)>hw) continue;
            const dy=bridgeDeckYAt(br,cx,cz);
            if(dy-baseY<4.0) continue;
            const c=Math.max(dy-1.2,baseY+3.6);
            if(cap===null||c<cap) cap=c;
        }
        return cap;
    }catch(e){ return null; }
}
function buildOneBuilding(merger, plaques, bi){
        const _ad=archData.get(bi);
        if(_ad&&_ad.inner){
            buildArchBuilding(merger,plaques,bi);
            return;
        }
        // Сквозные арки без двора: отдельный строитель с настоящими
        // отверстиями и крышей-капом (экструд здесь не нужен).
        if(_ad&&_ad.slots&&_ad.slots.length){
            buildSlotBuilding(merger,plaques,bi);
            return;
        }
        const bData = OSM_DATA.buildings[bi];
        const rec = buildings[bi];
        const pts = rec.polygon;
        const baseY = rec.baseY, lowY = rec.lowY;

        // v88: ручная экструзия вместо ExtrudeGeometry (триангуляция только крыши, стены — квады)
        const c = buildingColorFor(bData);
        const col = [c.r,c.g,c.b];
        let topY = baseY + bData.h;
        let epts = pts;
        try{ epts = simplifyPoly(pts, 0.35); }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
        if(!epts || epts.length < 3) epts = pts;
        {
            const n = epts.length;
            let ccx=0, ccz=0;
            for(const q of epts){ ccx+=q[0]; ccz+=q[1]; }
            ccx/=n; ccz/=n;
            try{ const _cap=bridgeCapY(ccx,ccz,baseY); if(_cap!==null&&_cap<topY) topY=_cap; }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
            const wVerts=[];
            for(let i=0;i<n;i++){
                const p1=epts[i], p2=epts[(i+1)%n];
                const y1=Math.min(baseY,getTerrainY(p1[0],p1[1])-0.2), y2=Math.min(baseY,getTerrainY(p2[0],p2[1])-0.2);
                const ex=p2[0]-p1[0], ez=p2[1]-p1[1];
                let ox=ez, oz=-ex;
                const mx=(p1[0]+p2[0])/2-ccx, mz=(p1[1]+p2[1])/2-ccz;
                if(ox*mx+oz*mz<0){ ox=-ox; oz=-oz; }
                const b1x=p1[0],b1y=y1,b1z=p1[1], b2x=p2[0],b2y=y2,b2z=p2[1];
                const t1x=p1[0],t1y=topY,t1z=p1[1], t2x=p2[0],t2y=topY,t2z=p2[1];
                const nx=-(ez)*(topY-y1), nz=(ex)*(topY-y1);
                if(nx*ox+nz*oz>=0) wVerts.push(b1x,b1y,b1z, b2x,b2y,b2z, t1x,t1y,t1z, t1x,t1y,t1z, b2x,b2y,b2z, t2x,t2y,t2z);
                else wVerts.push(t1x,t1y,t1z, b2x,b2y,b2z, b1x,b1y,b1z, t2x,t2y,t2z, b2x,b2y,b2z, t1x,t1y,t1z);
            }
            const wIdx=new Uint32Array(wVerts.length/3);
            for(let i=0;i<wIdx.length;i++) wIdx[i]=i;
            const shape=new THREE.Shape();
            epts.forEach(function(pt,ii){ if(ii===0) shape.moveTo(pt[0],-pt[1]); else shape.lineTo(pt[0],-pt[1]); });
            shape.closePath();
            let rg=null;
            try{ rg=new THREE.ShapeGeometry(shape); }catch(e){ rg=null; }
            merger.add(wVerts, wIdx, col);
            if(rg){
                rg.rotateX(-Math.PI/2);
                const rp=rg.attributes.position.array;
                for(let i=1;i<rp.length;i+=3) rp[i]=topY;
                const rgi=rg.index?rg.index.array:null;
                let ri2=rgi;
                if(!ri2){ const nn=rp.length/3; ri2=new Uint32Array(nn); for(let i=0;i<nn;i++) ri2[i]=i; }
                merger.add(Array.from(rp), Array.from(ri2), col);
            }
        }
        if(bData.roof) addRoofShape(merger, pts, topY, col, bData.roof);

        // ЦОКОЛЬ: на реальном рельефе фундамент здания мог "выходить"
        // из земли не всеми углами — тянем стену вниз до нижней точки
        // под площадкой здания, чтобы щели не было ни с одной стороны.
        if(baseY - lowY > 0.15){
            const skirtBottom = lowY - 0.5;
            const n = pts.length;
            const sVerts=[], sIdx=[]; let vc=0;
            for(let i=0;i<n;i++){
                const [x1,z1]=pts[i], [x2,z2]=pts[(i+1)%n];
                sVerts.push(x1,baseY,z1, x2,baseY,z2, x1,skirtBottom,z1, x2,skirtBottom,z2);
                sIdx.push(vc,vc+2,vc+1, vc+1,vc+2,vc+3);
                vc+=4;
            }
            merger.add(sVerts, sIdx, col);
        }

        const _ad2=archData.get(bi);

        // Тяги/карниз — только обычным домам; окна — всем (с обходом арок).
        if(!_ad2) addFacadeDetails(merger, bData, pts, baseY);
        addBuildingWindows(merger, bi, (topY<baseY+bData.h?Object.assign({},bData,{h:Math.max(1.5,topY-baseY)}):bData), pts, baseY);

        if(bData.addr){
            const plaque = createAddressPlaque(bData, baseY, pts);
            if(plaque) plaques.push(plaque);
        }
}
const buildJobs=new Map();
function loadChunkBuildings(cx,cz){
    const key=chunkKeyOf(cx,cz);
    const idxList=buildingsByChunk.get(key);
    if(!idxList||!idxList.length) return null;
    // v87: здания строятся по кадрам (ближние первые), чанк не фризит
    let px=0, pz=0;
    try{ if(typeof playerCar!=='undefined'&&playerCar){ px=playerCar.position.x; pz=playerCar.position.z; } }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
    const order=idxList.slice();
    try{
        order.sort((a,b)=>{
            const ra=buildings[a], rb=buildings[b];
            const da=(ra.minX-px)*(ra.minX-px)+(ra.minZ-pz)*(ra.minZ-pz);
            const db=(rb.minX-px)*(rb.minX-px)+(rb.minZ-pz)*(rb.minZ-pz);
            return da-db;
        });
    }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
    const group=new THREE.Group();
    buildJobs.set(key,{key,group,merger:createMeshMerger(buildingMat,true),plaques:[],idxList:order,i:0});
    return group;
}
// v87: достройка зданий квантами — горизонт подгружается без замираний
function safeBuild271(job, idx){/*v271 or B: record per-building errors + ok list*/
 try{ buildOneBuilding(job.merger,job.plaques,idx); (job.ok271||(job.ok271=[])).push(idx); }
 catch(e){ try{ if((window.__bldErr=window.__bldErr||[]).length<200){ var _bo271=null; try{ _bo271=OSM_DATA.buildings[idx]; }catch(e2){console.error('[LAYER-ERR]','buildings',e2.message);} window.__bldErr.push(((_bo271&&_bo271.id)||idx)+': '+((e&&e.message)||e)); } }catch(e3){console.error('[LAYER-ERR]','buildings',e3.message);} }
}
function processBuildJobs(budgetMs){
    if(!buildJobs.size) return;
    const t0=performance.now(), budget=(budgetMs||6);
    for(const job of (function(){ try{ var _j271=[...buildJobs.values()]; var _x271=playerCar.position.x,_z271=playerCar.position.z; _j271.sort(function(A,B){ var _ka271=A.key.split(","),_kb271=B.key.split(","); var _da271=(+_ka271[0]*200-_x271),_db271=(+_ka271[1]*200-_z271); var _dc271=(+_kb271[0]*200-_x271),_dd271=(+_kb271[1]*200-_z271); return (_da271*_da271+_db271*_db271)-(_dc271*_dc271+_dd271*_dd271); }); return _j271; }catch(e){ return [...buildJobs.values()]; } })()){/*v271 nearest chunks first*/
        while(job.i<job.idxList.length){
            safeBuild271(job, job.idxList[job.i]);
            job.i++;
            if(job.i%4===0&&(performance.now()-t0)>budget) return;
        }
        try{
            const mesh=job.merger.build();
            if(mesh) job.group.add(mesh);
            for(const pl of job.plaques) job.group.add(pl);
            try{ for(const _vi271 of (job.ok271||[])){ buildings[_vi271].vis=true; } }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
        }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}/*v271 vis only successfully built*/
        buildJobs.delete(job.key);
        if(!job.group.children.length){
            // P1: раньше здесь делался loadedChunks.delete(job.key) — чанк оставался в сцене, но считался
            // незагруженным и строился заново каждые 0.35 с (дубли геометрии). Теперь убираем только пустую группу зданий.
            try{ if(job.group.parent) job.group.parent.remove(job.group); }catch(e){console.error('[LAYER-ERR]','buildings',e.message);}
        }
        if((performance.now()-t0)>budget) return;
    }
}

/* =========================================================
   ЧАНК-ЗАГРУЗЧИКИ: ДОРОГИ + РАЗМЕТКА
========================================================= */

function addEndCap(merger, point, r, outward, halfWidth, y){
    const segs=6;
    const verts=[point.x,y,point.z];
    for(let i=0;i<=segs;i++){
        const a=Math.PI*i/segs;
        const px=point.x + r.x*(-halfWidth*Math.cos(a)) + outward.x*(halfWidth*Math.sin(a));
        const pz=point.z + r.z*(-halfWidth*Math.cos(a)) + outward.z*(halfWidth*Math.sin(a));
        verts.push(px,y,pz);
    }
    const idx=[];
    for(let i=0;i<segs;i++) idx.push(0, 2+i, 1+i);
    merger.add(verts, idx, [0.5,0.5,0.5]);
}

const JUNCTIONS=[];
let JUNCTIONS_BUILT=false;
const JUNCTION_GRID=new Map();
function buildJunctions(){
    for(const street of STREETS){
        if(street.cls!=='service'&&street.cls!=='ped') continue;
        if(street.bridge) continue;
        for(const s of [0,street.path.total]){
            const p=samplePath(street.path,s,false);
            for(const st of queryStreets(p.x,p.z,9)){
                if(st===street||st.cls!=='main'||st.bridge) continue;
                const r=Math.max(st.width,6)/2+1.3;
                let dup=false;
                for(const j of JUNCTIONS){ if(Math.hypot(j.x-p.x,j.z-p.z)<4&&j.r>=r){ dup=true; break; } }
                if(!dup) JUNCTIONS.push({x:p.x,z:p.z,r:r});
            }
        }
    }
    for(const j of JUNCTIONS){
        const cx=Math.floor(j.x/60), cz=Math.floor(j.z/60);
        const k=cx+':'+cz;
        if(!JUNCTION_GRID.has(k)) JUNCTION_GRID.set(k,[]);
        JUNCTION_GRID.get(k).push(j);
    }
}
function insideJunction(x,z){
    const arr=JUNCTION_GRID.get(Math.floor(x/60)+':'+Math.floor(z/60));
    if(!arr) return false;
    for(const j of arr){ if(Math.hypot(x-j.x,z-j.z)<j.r) return true; }
    return false;
}
function addJunctionDisc(merger,x,z,r){
    const verts=[x,getRoadY(x,z)+0.010,z], idx=[], col=[1,1,1];
    const N=16;
    for(let i=0;i<=N;i++){
        const a=i/N*Math.PI*2;
        const vx=x+Math.cos(a)*r, vz=z+Math.sin(a)*r;
        verts.push(vx,getRoadY(vx,vz)+0.010,vz);
    }
    for(let i=1;i<=N;i++){ idx.push(0,i,i+1); idx.push(0,i+1,i); }
    merger.add(verts,idx,col);
}
// v52: внутренность цельного здания (полы арок/тоннелей/дворов — свободны).
// Ленты дорог/тротуаров/разметки/зебр и подъезды не должны заходить в стены.
function stairBlockAt(x,z){
    try{
        for(const st of stairColliders){
            if(st.drive) continue;
            const dx=st.bx-st.ax, dz=st.bz-st.az, L2=dx*dx+dz*dz||1e-9;
            const t=Math.max(0,Math.min(1,((x-st.ax)*dx+(z-st.az)*dz)/L2));
            if(Math.hypot(x-(st.ax+dx*t),z-(st.az+dz*t))<st.hw+1.0) return true;
        }
    }catch(e){}
    return false;
}
function solidBuildingAt(x,z){
    try{
        if(typeof archFloorAt==='function'&&archFloorAt(x,z)!==null) return false;
        return circleHitsBuilding({x:x,z:z},0);
    }catch(e){ return false; }
}
// v80: сужение к ширине арки: у устья не шире проема+0.2, плавно к норме за 10м
function narrowNearEnd(s,total){
    try{ return Math.min(s,total-s)<12; }catch(e){ return true; }
}
function archNarrowHW(x,z,hw){
    try{
        const cands=queryGrid(x,z,14);
        let out=hw;
        for(const idx of cands){
            const a=archData.get(idx);
            if(!a||!a.mouths) continue;
            const b=buildings[idx];
            if(!b||x<b.minX-14||x>b.maxX+14||z<b.minZ-14||z>b.maxZ+14) continue;
            for(const m of a.mouths){
                const d=Math.hypot(x-m[0],z-m[1])-m[2]/2;
                if(d<10){
                    const k=Math.max(0,Math.min(1,d/10));
                    const allow=m[2]/2+0.2+(hw-m[2]/2-0.2)*k;
                    if(allow<out) out=allow;
                }
            }
        }
        return Math.max(0.6,out);
    }catch(e){ return hw; }
}
// v80: коридоры заездов к аркам (тротуар стыкуется встык, а не налезает на заезд)
const driveSegCache=new Map();
function driveSegsFor(bi){
    const got=driveSegCache.get(bi);
    if(got) return got;
    const segs=[];
    try{
        const a=archData.get(bi);
        if(a){
            const add=(mx,mz,odx,odz,hwF)=>{
                let dHit=-1;
                for(let d=0.3;d<=9;d+=0.3){ if(tooCloseToAnyStreet(mx+odx*d,mz+odz*d,0.1,null)){ dHit=d; break; } }
                if(dHit<0) return;
                const e=dHit+0.6;
                segs.push({ax:mx,az:mz,bx:mx+odx*e,bz:mz+odz*e,hw:hwF});
            };
            if(a.slots) for(const ss of a.slots){
                let dx=ss.x2-ss.x1, dz=ss.z2-ss.z1; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
                add(ss.x1,ss.z1,-dx,-dz,ss.w/2);
                if(!ss.dead) add(ss.x2,ss.z2,dx,dz,ss.w/2);
            }
            if(a.tunnels) for(const tt of a.tunnels){
                let dx=tt.x2-tt.x1, dz=tt.z2-tt.z1; const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
                add(tt.x1,tt.z1,-dx,-dz,tt.w/2);
            }
        }
    }catch(e){}
    driveSegCache.set(bi,segs);
    return segs;
}
function driveAt(x,z){
    try{
        const cands=queryGrid(x,z,14);
        for(const idx of cands){
            const b=buildings[idx];
            if(!b||x<b.minX-12||x>b.maxX+12||z<b.minZ-12||z>b.maxZ+12) continue;
            for(const s of driveSegsFor(idx)){
                if(distPointToSegment(x,z,s.ax,s.az,s.bx,s.bz)<s.hw+0.1) return true;
            }
        }
    }catch(e){}
    return false;
}
function addRoadRibbonClipped(merger, street, elevate, x0,x1,z0,z1, lift){
    const path = street.path;
    if(path.total<0.3) return;
    // Гарантированная ширина для проезда авто: main>=6м, service>=5м
    const effW = Math.max(street.width, street.cls==='main'?6:(street.cls==='service'?5:2.5));
    const halfW = effW/2;
    const pc=new Map(); // v86: кэш проб на одну сборку улицы
    let flare0=0, flare1=0;
    if(!street.bridge&&street.cls==='service'){/*v253 ped paths keep constant width, square joints*/
        for(const _e of [0,1]){
            let _lk=[]; try{ _lk=streetLinks(street,_e); }catch(err){}
            for(const _c of _lk){
                if(_c.st.cls==='main'&&!_c.st.bridge){
                    const _mh=Math.max(_c.st.width,6)/2*0.92;
                    if(_e===0) flare0=Math.max(flare0,_mh); else flare1=Math.max(flare1,_mh);
                }
            }
        }
    }
    const FLARE_LEN=10;
    const liftY = lift||0;
    // Ветки низшего класса не должны лежать поверх дорог высшего класса:
    // иначе подъезд к арке визуально начинается с оси главной дороги.
    const doClip = !street.bridge && (street.cls==='service'||street.cls==='ped');
    const stepLen = ((typeof street!=='undefined'&&street&&street.cls==='ped')?2.0:3.5);/*v292*/
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));

    const _stations=[];
    for(let _si=0;_si<=stepsCount;_si++){
        const _ss = path.total*_si/stepsCount;
        const _spp = samplePath(path, _ss, false);
        _stations.push({s:_ss,p:_spp,rx:-_spp.tz,rz:_spp.tx});
    }
    const _miter=(i)=>{
        if(_stations.length<2) return [_stations[0].rx,_stations[0].rz,1];
        const a=_stations[Math.max(0,i-1)], b=_stations[Math.min(_stations.length-1,i+1)];
        let mx=a.rx+b.rx, mz=a.rz+b.rz;
        const L=Math.hypot(mx,mz);
        if(L<0.3) return [_stations[i].rx,_stations[i].rz,1];
        mx/=L; mz/=L;
        return [mx,mz,1/Math.max(0.6,mx*_stations[i].rx+mz*_stations[i].rz)];
    };
    let prev = null, prevBlkR = null; // v86
    for(let i=0;i<=stepsCount;i++){
        const s = _stations[i].s;
        const p = _stations[i].p;
        const _mt=_miter(i);
        const rx=_mt[0], rz=_mt[1], _msc=_mt[2];
        const dEnd=Math.min(s,path.total-s);
        let hw=halfW;
        if(dEnd<FLARE_LEN){
            const tgt=(s<path.total/2)?flare0:flare1;
            if(tgt>hw) hw=tgt+(hw-tgt)*(dEnd/FLARE_LEN);
        }
        hw*=_msc;
        // v80: дорога к арке не шире самой арки
        if(narrowNearEnd(s,path.total)) hw=Math.min(hw, archNarrowHWm(p.x,p.z,hw,pc)); // v86: мемоизировано
        const lx=p.x-rx*hw, lz=p.z-rz*hw;
        const rxp=p.x+rx*hw, rzp=p.z+rz*hw;
        let ly = (elevate ? elevate(lx,lz) : getRoadY(lx,lz)) + liftY;
        let ry = (elevate ? elevate(rxp,rzp) : getRoadY(rxp,rzp)) + liftY;
        if(!street.bridge){ const _rtx=(rxp-lx), _rtz=(rzp-lz), _rl=Math.hypot(_rtx,_rtz)||1; const _dx=_rtx/_rl, _dz=_rtz/_rl; const _ap1=deckApproachY(lx,lz,_dx,_dz); if(_ap1!==null) ly=Math.max(ly,_ap1); const _ap2=deckApproachY(rxp,rzp,_dx,_dz); if(_ap2!==null) ry=Math.max(ry,_ap2); const _dy1=deckSnapY(lx,lz,_dx,_dz); if(_dy1!==null) ly=_dy1; const _dy2=deckSnapY(rxp,rzp,_dx,_dz); if(_dy2!==null) ry=_dy2; }
        const cur = {p, l:{x:lx,y:ly,z:lz}, r:{x:rxp,y:ry,z:rzp}};

        if(prev){
            const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
            if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !(street.bridge&&street.cls==='ped'&&pedCoveredByBridge(midX,midZ,street.path))){
                // v86: станции один раз, квад целиком без проб
                if(prevBlkR===null) prevBlkR=roadStationBlk(prev.p,street,pc,doClip?1:0);
                const curBlkR=roadStationBlk(cur.p,street,pc,doClip?1:0);
                if(!(prevBlkR&&curBlkR)){
                    let u0=0, u1=1;
                    if(prevBlkR||curBlkR){
                        const _tR2=stripClipT2(prev.p,cur.p,roadTestAt,street,pc,doClip?1:0);
                        if(_tR2){ u0=_tR2[0]; u1=_tR2[1]; }
                        else { prev=cur; prevBlkR=curBlkR; continue; }
                    }
                    const verts=[_lp(prev.l.x,cur.l.x,u0),_lp(prev.l.y,cur.l.y,u0),_lp(prev.l.z,cur.l.z,u0), _lp(prev.r.x,cur.r.x,u0),_lp(prev.r.y,cur.r.y,u0),_lp(prev.r.z,cur.r.z,u0), _lp(prev.l.x,cur.l.x,u1),_lp(prev.l.y,cur.l.y,u1),_lp(prev.l.z,cur.l.z,u1), _lp(prev.r.x,cur.r.x,u1),_lp(prev.r.y,cur.r.y,u1),_lp(prev.r.z,cur.r.z,u1)];
                    merger.add(verts, [0,1,2,1,3,2], [1,1,1]);
                }
                prevBlkR=curBlkR;
            } else { prevBlkR=null; }
            prev=cur;
        }

        if(i===0 && p.x>=x0 && p.x<x1 && p.z>=z0 && p.z<z1 && !(doClip && insideHigherRoad(p.x,p.z,street.cls,street)) && !solidBuildingAt(p.x,p.z)){
            addEndCap(merger, p, {x:rx,z:rz}, {x:-p.tx,z:-p.tz}, halfW, (ly+ry)/2);
        }
        if(i===stepsCount && p.x>=x0 && p.x<x1 && p.z>=z0 && p.z<z1 && !(doClip && insideHigherRoad(p.x,p.z,street.cls,street)) && !solidBuildingAt(p.x,p.z)){
            addEndCap(merger, p, {x:rx,z:rz}, {x:p.tx,z:p.tz}, halfW, (ly+ry)/2);
        }
        prev = cur;
    }
}

// Точка внутри полотна main/service (мосты не в счёт). Тротуары и края
// пешеходных не должны лежать на чужой проезжей части: иначе ветка
// визуально тянется с оси главной дороги.
function insideAnyRoad(x,z,exclude){
    for(const st of queryStreets(x,z,8)){
        if(st===exclude||st.bridge) continue;
        if(st.cls!=='main'&&st.cls!=='service') continue;
        const bb = st.bbox;
        if(x<bb.minX||x>bb.maxX||z<bb.minZ||z>bb.maxZ) continue;
        const effW = Math.max(st.width, st.cls==='main'?6:5);
        if(distanceToPath(st.path,x,z) < effW/2-0.1) return true;
    }
    return false;
}
// v79: клип полосы по параметру t вместо дропа квада: [t0,t1] видимой части или null.
// Убирает просветы на стыках: полоса доводится до препятствия, а не рвется целым куском.
// v86: stripClipT удален — вместо него stripClipT2 без замыканий и аллокаций (см. блок мемоизации перед markClip).
function addSidewalkRibbonsClipped(merger, street, elevate, x0,x1,z0,z1, forceW){
    if(street.cls!=='main' && street.cls!=='service') return;
    const path = street.path;
    if(path.total<0.3) return;
    const effW = Math.max(street.width, street.cls==='main'?6:5);
    const swW = (forceW!==undefined)?forceW:(street.cls==='main'?2.2:1.6);
    const pc=new Map(); // v86: кэш проб на одну сборку улицы
    const gap = street.bridge?0:-0.35;
    // Тротуары моста (пролёт над дорогами) не режем; обычные — режем.
    const doClipSw = !street.bridge;
    const stepLen = ((typeof street!=='undefined'&&street&&street.cls==='ped')?2.0:3.5);/*v292*/
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));
    const _stations=[];
    for(let _si=0;_si<=stepsCount;_si++){
        const _ss = path.total*_si/stepsCount;
        const _spp = samplePath(path, _ss, false);
        _stations.push({s:_ss,p:_spp,rx:-_spp.tz,rz:_spp.tx});
    }
    const _miter=(i)=>{
        if(_stations.length<2) return [_stations[0].rx,_stations[0].rz,1];
        const a=_stations[Math.max(0,i-1)], b=_stations[Math.min(_stations.length-1,i+1)];
        let mx=a.rx+b.rx, mz=a.rz+b.rz;
        const L=Math.hypot(mx,mz);
        if(L<0.3) return [_stations[i].rx,_stations[i].rz,1];
        mx/=L; mz/=L;
        return [mx,mz,1/Math.max(0.6,mx*_stations[i].rx+mz*_stations[i].rz)];
    };
    for(const side of [-1,1]){
        let prev = null, prevBlk = null;
        for(let i=0;i<=stepsCount;i++){
            const s = _stations[i].s;
            const p = _stations[i].p;
            const _mt=_miter(i);
            const rx=_mt[0], rz=_mt[1], _msc=_mt[2];
            // v80: у арок тротуар идет по суженной дороге
            const _eWn=narrowNearEnd(s,path.total)?archNarrowHWm(p.x,p.z,effW,pc):effW; // v86: мемоизировано
            const inOff = side*(_eWn/2+gap)*_msc, outOff = side*(_eWn/2+gap+swW)*_msc;
            const ax=p.x+rx*inOff, az=p.z+rz*inOff;
            const bx=p.x+rx*outOff, bz=p.z+rz*outOff;
            // Тротуар — бордюр чуть выше проезжей части (+0.08 к дороге)
            let ay=(street.bridge&&elevate)?elevate(ax,az):getRoadY(ax,az);
            let by=(street.bridge&&elevate)?elevate(bx,bz):getTerrainY(bx,bz)+0.05;
            if(!street.bridge){ const _ap1=deckApproachY(ax,az,p.tx,p.tz); if(_ap1!==null) ay=Math.max(ay,_ap1); const _ap2=deckApproachY(bx,bz,p.tx,p.tz); if(_ap2!==null) by=Math.max(by,_ap2); const _dy1=deckSnapY(ax,az,p.tx,p.tz); if(_dy1!==null) ay=_dy1; const _dy2=deckSnapY(bx,bz,p.tx,p.tz); if(_dy2!==null) by=_dy2; }
            const cur={p,ax,ay,az,bx,by,bz};
            if(prev){
                const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
                if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1){
                    // v86: станции пробуются один раз, квад целиком — без проб; решения те же
                    if(prevBlk===null) prevBlk=swStationBlk(prev,street,pc,doClipSw?1:0);
                    const curBlk=swStationBlk(cur,street,pc,doClipSw?1:0);
                    if(!(prevBlk&&curBlk)){
                        let t0=0, t1=1;
                        if(prevBlk||curBlk){
                            const _tR=stripClipT2(prev,cur,swTestAt,street,pc,doClipSw?1:0);
                            if(_tR){ t0=_tR[0]; t1=_tR[1]; }
                            else { prev=cur; prevBlk=curBlk; continue; }
                        }
                        const verts=[_lp(prev.ax,cur.ax,t0),_lp(prev.ay,cur.ay,t0),_lp(prev.az,cur.az,t0), _lp(prev.bx,cur.bx,t0),_lp(prev.by,cur.by,t0),_lp(prev.bz,cur.bz,t0), _lp(prev.ax,cur.ax,t1),_lp(prev.ay,cur.ay,t1),_lp(prev.az,cur.az,t1), _lp(prev.bx,cur.bx,t1),_lp(prev.by,cur.by,t1),_lp(prev.bz,cur.bz,t1)];
                        merger.add(verts,side<0?[0,2,1,1,2,3]:[0,1,2,1,3,2],[1,1,1]);
                    }
                    prevBlk=curBlk;
                } else { prevBlk=null; }
            }
            prev=cur;
        }
    }
}

// Светло-серые пешеходные дороги: мягкий боковой градиент вместо резкой
// кромки. Полосы по 0.9м: от светло-серого центра к цвету основного асфальта.
function addPedEdgeFadeClipped(merger, street, elevate, x0,x1,z0,z1){
    const path = street.path;
    if(path.total<0.3) return;
    const effW = Math.max(street.width, 2.5);
    const halfW = effW/2;
    const fadeW = 0.9, strips = 3;
    const pedCol = [0.318,0.329,0.306];
    const outCol = [0.173,0.184,0.196];
    const stepLen = ((typeof street!=='undefined'&&street&&street.cls==='ped')?2.0:3.5);/*v292*/
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));
    let prev = null;
    for(let i=0;i<=stepsCount;i++){
        const s = path.total*i/stepsCount;
        const p = samplePath(path, s, false);
        const rx=-p.tz, rz=p.tx;
        const cur = {p, rx, rz};
        if(prev){
            const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
            if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !insideAnyRoad(midX,midZ,street) && !solidBuildingAt(midX,midZ) && !(typeof onRails==='function'&&onRails(midX,midZ,1.0))){
                for(const side of [-1,1]){
                    for(let k=0;k<strips;k++){
                        const t=(k+0.5)/strips;
                        const col=[
                            pedCol[0]+(outCol[0]-pedCol[0])*t,
                            pedCol[1]+(outCol[1]-pedCol[1])*t,
                            pedCol[2]+(outCol[2]-pedCol[2])*t
                        ];
                        const i0=side*(halfW+fadeW*k/strips), i1=side*(halfW+fadeW*(k+1)/strips);
                        const pax=prev.p.x+prev.rx*i0, paz=prev.p.z+prev.rz*i0;
                        const pbx=prev.p.x+prev.rx*i1, pbz=prev.p.z+prev.rz*i1;
                        const cax=cur.p.x+cur.rx*i0, caz=cur.p.z+cur.rz*i0;
                        const cbx=cur.p.x+cur.rx*i1, cbz=cur.p.z+cur.rz*i1;
                        let yay=(elevate?elevate(pax,paz):getRoadY(pax,paz))-0.23;
                        let yby=(elevate?elevate(pbx,pbz):getRoadY(pbx,pbz))-0.23;
                        let ycy=(elevate?elevate(cax,caz):getRoadY(cax,caz))-0.23;
                        let ydy=(elevate?elevate(cbx,cbz):getRoadY(cbx,cbz))-0.23;
                        { const _d1=deckSnapY(pax,paz,cur.p.tx,cur.p.tz); if(_d1!==null) yay=_d1+0.01; const _d2=deckSnapY(pbx,pbz,cur.p.tx,cur.p.tz); if(_d2!==null) yby=_d2+0.01; const _d3=deckSnapY(cax,caz,cur.p.tx,cur.p.tz); if(_d3!==null) ycy=_d3+0.01; const _d4=deckSnapY(cbx,cbz,cur.p.tx,cur.p.tz); if(_d4!==null) ydy=_d4+0.01; }
                        merger.add([pax,yay,paz, pbx,yby,pbz, cax,ycy,caz, cbx,ydy,cbz],side<0?[0,2,1,1,2,3]:[0,1,2,1,3,2],col); // v23
                    }
                }
            }
        }
        prev = cur;
    }
}

// v78: конец разметки ровно по краю пересекаемой дороги (укоротить/удлинить,
// на чужом полотне не рисовать; кусок между двумя стыками не нужен)
// v86: мемоизация точечных проб (корзины 0.1м) + статические тесты без замыканий.
// Решения те же, что раньше, геометрия та же — меньше запросов и мусора при сборке чанка.
function pcKey(x,z){ return ((x*10)|0)+':'+((z*10)|0); }
function pcSet(pc,k,v){ if(pc.size>6000)pc.clear(); pc.set(k,v); return v; }
function mSolid(x,z,pc){ const k='s'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,solidBuildingAt(x,z)?1:0); return v; }
function mArch(x,z,pc){ const k='a'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,archFloorAt(x,z)!==null?1:0); return v; }
function mDrive(x,z,pc){ const k='d'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,driveAt(x,z)?1:0); return v; }
function mJunct(x,z,pc){ const k='j'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,insideJunction(x,z)?1:0); return v; }
function mRoad(street,x,z,pc){ const sid=(street._idx===undefined)?-1:street._idx; const k='r'+sid+':'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,insideAnyRoad(x,z,street)?1:0); return v; }
function mHiRoad(cls,street,x,z,pc){ const sid=(street._idx===undefined)?-1:street._idx; const k='h'+cls+':'+sid+':'+pcKey(x,z); let v=pc.get(k); if(v===undefined) v=pcSet(pc,k,insideHigherRoad(x,z,cls,street)?1:0); return v; }
function markClipInfo(street,x,z,pc){ return (mSolid(x,z,pc)||mJunct(x,z,pc)||mRoad(street,x,z,pc))?true:false; }
// Статические тесты полосы (P0/P1 — существующие объекты станций, без аллокаций)
function swTestAt(P0,P1,t,street,pc,flag){
    const cx=(P0.ax+P0.bx)/2+(((P1.ax+P1.bx)/2-(P0.ax+P0.bx)/2)*t);
    const cz=(P0.az+P0.bz)/2+(((P1.az+P1.bz)/2-(P0.az+P0.bz)/2)*t);
    const ax2=P0.ax+(P1.ax-P0.ax)*t, az2=P0.az+(P1.az-P0.az)*t;
    const bx2=P0.bx+(P1.bx-P0.bx)*t, bz2=P0.bz+(P1.bz-P0.bz)*t;
 const _mx300=((P0.ax+P0.bx)/2+(P1.ax+P1.bx)/2)/2, _mz300=((P0.az+P0.bz)/2+(P1.az+P1.bz)/2)/2;
    return ((flag&&mRoad(street,cx,cz,pc))||mSolid(cx,cz,pc)||mSolid(ax2,az2,pc)||mSolid(bx2,bz2,pc)||mArch(cx,cz,pc)||mDrive(cx,cz,pc)||mDrive(ax2,az2,pc)||mDrive(bx2,bz2,pc)||(typeof nearTreePoint==='function'&&(nearTreePoint(cx,cz,1.0)||nearTreePoint(ax2,az2,1.0)||nearTreePoint(bx2,bz2,1.0)))||(typeof onRails==='function'&&(onRails(cx,cz,1.2)||onRails(ax2,az2,1.2)||onRails(bx2,bz2,1.2)||onRails(_mx300,_mz300,1.2))))?true:false;
}
function swStationBlk(P,street,pc,flag){
    const cx=(P.ax+P.bx)/2, cz=(P.az+P.bz)/2;
    return ((flag&&mRoad(street,cx,cz,pc))||mSolid(cx,cz,pc)||mSolid(P.ax,P.az,pc)||mSolid(P.bx,P.bz,pc)||mArch(cx,cz,pc)||mDrive(cx,cz,pc)||mDrive(P.ax,P.az,pc)||mDrive(P.bx,P.bz,pc))?true:false;
}
function roadTestAt(P0,P1,t,street,pc,flag){
    const qx=P0.x+(P1.x-P0.x)*t, qz=P0.z+(P1.z-P0.z)*t;
    return ((flag&&mHiRoad(street.cls,street,qx,qz,pc))||mSolid(qx,qz,pc)||(street.cls==='ped'&&typeof onRails==='function'&&onRails(qx,qz,1.0)))?true:false;
}
function roadStationBlk(P,street,pc,flag){
    return ((flag&&mHiRoad(street.cls,street,P.x,P.z,pc))||mSolid(P.x,P.z,pc)||(street.cls==='ped'&&typeof onRails==='function'&&onRails(P.x,P.z,1.0)))?true:false;
}
const _clipOut=[0,0];
function stripClipT2(P0,P1,fn,street,pc,flag){
    try{
        const a=fn(P0,P1,0,street,pc,flag), b=fn(P0,P1,1,street,pc,flag);
        if(a&&b) return null;
        if(!a&&!b){ _clipOut[0]=0; _clipOut[1]=1; return _clipOut; }
        const pull=(Pb,Qb)=>{ let lo=0,hi=1;
            for(let k=0;k<4;k++){ const m=(lo+hi)/2; if(fn(P0,P1,Pb+(Qb-Pb)*m,street,pc,flag)) lo=m; else hi=m; }
            return hi; };
        if(a){ _clipOut[0]=pull(0,1); _clipOut[1]=1; return _clipOut; }
        _clipOut[0]=0; _clipOut[1]=1-pull(1,0); return _clipOut;
    }catch(e){ _clipOut[0]=0; _clipOut[1]=1; return _clipOut; }
}
function _lp(a,b,t){ return a+(b-a)*t; }
const _mcOut=[0,0,0,0];
function markClip(street,ax,az,bx,bz,pc){
    try{
        const ia=markClipInfo(street,ax,az,pc), ib=markClipInfo(street,bx,bz,pc);
        if(ia&&ib) return null;
        if(!ia&&!ib&&markClipInfo(street,(ax+bx)/2,(az+bz)/2,pc)) return null;
        let anx=ax,anz=az,bnx=bx,bnz=bz;
        const pull=(Px,Pz,Qx,Qz)=>{
            let lo=0, hi=1;
            for(let k=0;k<4;k++){
                const m=(lo+hi)/2;
                if(markClipInfo(street,Px+(Qx-Px)*m,Pz+(Qz-Pz)*m,pc)) lo=m; else hi=m;
            }
            return [Px+(Qx-Px)*hi,Pz+(Qz-Pz)*hi];
        };
        if(ia&&!ib){ const r=pull(ax,az,bx,bz); anx=r[0]; anz=r[1]; }
        else if(ib&&!ia){ const r=pull(bx,bz,ax,az); bnx=r[0]; bnz=r[1]; }
        _mcOut[0]=anx; _mcOut[1]=anz; _mcOut[2]=bnx; _mcOut[3]=bnz;
        return _mcOut;
    }catch(e){ _mcOut[0]=ax; _mcOut[1]=az; _mcOut[2]=bx; _mcOut[3]=bz; return _mcOut; }
}
function archNarrowHWm(x,z,hw,pc){
    const k='n'+pcKey(x,z)+':'+Math.round(hw*2);
    let v=pc.get(k);
    if(v===undefined) v=pcSet(pc,k,archNarrowHW(x,z,hw));
    return v;
}
function addMarkingsClipped(merger, street, x0,x1,z0,z1, elevate){
    const path = street.path;
    // Реальная ширина дорожной разметки — ~10-15 см, а не почти метр,
    // как было раньше (0.85 выглядело как жирная белая полоса-ошибка).
    const markW=0.14, yOff=0.012, subLen=3.5; // v32: разметка ниже, не прошивает кузов

    function line(perpOffset, dash, gap){
        const pc=new Map(); // v86: кэш проб разметки
        for(let s=0; s<path.total; s+=dash+gap){
            const sEnd=Math.min(s+dash, path.total);
            const subSteps=Math.max(1, Math.round((sEnd-s)/subLen));
            for(let k=0;k<subSteps;k++){
                const sa=s+(sEnd-s)*k/subSteps, sb=s+(sEnd-s)*(k+1)/subSteps;
                const pa=samplePath(path,sa,false), pb=samplePath(path,sb,false);
                const midX=(pa.x+pb.x)/2, midZ=(pa.z+pb.z)/2;
                if(midX<x0||midX>=x1||midZ<z0||midZ>=z1) continue;
                // v79: квад целиком не дропаем (это и давало просветы) — markClip обрежет концы по границе
                const ra=-pa.tz, rza=pa.tx, rb=-pb.tz, rzb=pb.tx;
                // v80: у арок линии сужаем до ширины проёма (восстановлено: строка была склеена с посторонним фрагментом)
                const _sg=perpOffset<0?-1:1;
                const _oA=(perpOffset===0)?0:(narrowNearEnd(sa,path.total)?_sg*archNarrowHWm(pa.x,pa.z,Math.abs(perpOffset),pc):_sg*Math.abs(perpOffset));
                const _oB=(perpOffset===0)?0:(narrowNearEnd(sb,path.total)?_sg*archNarrowHWm(pb.x,pb.z,Math.abs(perpOffset),pc):_sg*Math.abs(perpOffset));
                let ax=pa.x+ra*_oA, az=pa.z+rza*_oA;
                let bx=pb.x+rb*_oB, bz=pb.z+rzb*_oB;
                const _mc=markClip(street,ax,az,bx,bz,pc); // v86: мемоизировано
                if(!_mc) continue;
                ax=_mc[0]; az=_mc[1]; bx=_mc[2]; bz=_mc[3];
                const _ay0=(elevate?elevate(ax,az):getRoadY(ax,az)), _by0=(elevate?elevate(bx,bz):getRoadY(bx,bz));
                const _dy1=deckSnapY(ax,az,pa.tx,pa.tz), _dy2=deckSnapY(bx,bz,pb.tx,pb.tz);
                const ay=((!street.bridge&&_dy1!==null)?_dy1:_ay0)+yOff, by=((!street.bridge&&_dy2!==null)?_dy2:_by0)+yOff;
                const wxA=ra*markW/2, wzA=rza*markW/2, wxB=rb*markW/2, wzB=rzb*markW/2;
                const verts=[ax-wxA,ay,az-wzA, ax+wxA,ay,az+wzA, bx-wxB,by,bz-wzB, bx+wxB,by,bz+wzB];
                merger.add(verts, [0,1,2,1,3,2], [1,1,1]);
            }
        }
    }
    if(street.oneWay){
        const edge = street.width/2-1.3;
        line(-edge, street.path.total*2+10, 0);
        line(edge, street.path.total*2+10, 0);
    }else{
        line(0,6,6);
    } try{ var _lc249=0; try{ _lc249=laneCount249(street); }catch(e){} if(_lc249>1){ var _ew249=6; try{ _ew249=Math.max(street.width,street.cls==='main'?6:5); if(!isFinite(_ew249)) _ew249=6; }catch(e){} if(street.oneWay){ line(0,3,4); } else { var _bd249=_ew249*0.27+1.2; line(-_bd249,3,4); line(_bd249,3,4); } } }catch(e){}
}

// P2: STREETS.indexOf(street) был O(21 530) и вызывался для каждой мостовой улицы в каждом чанке
let __brByRoad=null, __brByRoadN=-1;
function bridgeIdxByRoad(ri){
    if(!__brByRoad||__brByRoadN!==BRIDGES.length){
        __brByRoad=new Map();
        for(let i=0;i<BRIDGES.length;i++){ if(!__brByRoad.has(BRIDGES[i].roadIdx)) __brByRoad.set(BRIDGES[i].roadIdx,i); }
        __brByRoadN=BRIDGES.length;
    }
    const v=__brByRoad.get(ri); return v===undefined?-1:v;
}
const PED_COVERED_BY_STAIRS=new Set([3835,3738,3739,3740,3741,3742,3743,3744,3745,3746,3747,3748,3749,3750,3751,3752,3753,3754,3755,3756,3757]); // v26: дорожку закрывает лестница-объект
// P1: шаг roads — самый тяжёлый (в замере ~65 мс в среднем, до 230 мс на чанк). Делаем из него генератор:
// очередь выполняет его кусками по одной улице. Старое имя оставлено как синхронная обёртка.
// P11: после снятия лимита перекрёстков стало ~11 тыс.; проверки «рядом есть перекрёсток» делаем по корзинам чанков
function interNear(x,z,r){
    const c=chunkOf(x,z);
    for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
        const l=interByChunk.get(chunkKeyOf(c[0]+ax,c[1]+az)); if(!l) continue;
        for(const i of l){ const it=INTERSECTIONS[i]; if(Math.abs(it.x-x)>r||Math.abs(it.z-z)>r) continue; if(Math.hypot(it.x-x,it.z-z)<r) return true; }
    }
    return false;
}
function loadChunkRoads(cx,cz){
    const g=loadChunkRoadsGen(cx,cz); let r;
    do{ r=g.next(); }while(!r.done);
    return r.value;
}
function* loadChunkRoadsGen(cx,cz){
    const x0 = DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0 = DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    const margin = 60;

    const mergerMain = createMeshMerger(roadMatMain,false);
    const mergerService = createMeshMerger(roadMatService,false);
    const mergerPed = createMeshMerger(roadMatPed,false);
    const mergerBridge = createMeshMerger(roadMatBridge,false);
    const mergerPedBridge = createMeshMerger(roadMatPed,false);
    const mergerMark = createMeshMerger(markMat,false);
    const mergerSidewalk = createMeshMerger(sidewalkMat,false);
    const mergerPedEdge = createMeshMerger(pedEdgeMat,true);
    let any = false;


    for(const street of chunkStreets(x0-margin,x1+margin,z0-margin,z1+margin)){ try{ // v92 (P2)
        const bb = street.bbox;
        if(bb.maxX < x0-margin || bb.minX > x1+margin) continue;
        if(bb.maxZ < z0-margin || bb.minZ > z1+margin) continue;
        if(PED_COVERED_BY_STAIRS.has(street._idx)) continue; // v26
        yield; // P1: отдать управление очереди (один кусок = одна улица)
        if(street.bridge && street.cls==='ped'){
            // Дубль автомобильного моста (как на Греческой): отдельный узкий
            // пешеходный пролёт рядом с мостом не рисуем — у моста уже есть
            // свои светлосерые тротуары 1.2м + перила.
            let dup=false;
            for(let k=0;k<5 && !dup;k++){
                const sp=samplePath(street.path, street.path.total*(k+0.5)/5, false);
                for(const br of BRIDGES){
                    if(distanceToPath(br.path, sp.x, sp.z)<9){ dup=true; break; }
                }
            }
            if(dup) continue;
        }
        any = true;

        let targetMerger, elevateFn = null, effStreet = street;
        if(street.bridge && (street.cls==='main'||street.cls==='service')){
            targetMerger = mergerBridge;
            // Полотно — по удлинённому пути моста (съезды вынесены за зону
            // пересечения), ехать и рисовать надо по нему же, а не по короткому street.path.
            const bi = bridgeIdxByRoad(street._idx);
            const br = bi>=0?BRIDGES[bi]:null;
            const bpath = br?br.path:street.path;
            effStreet = {width:street.width, cls:street.cls, path:bpath, bridge:true, oneWay:!!street.oneWay};
            elevateFn = (x,z)=>bridgeDeckYAt({path:bpath},x,z);
        }else if(street.bridge && street.cls==='ped'){
            targetMerger = mergerPedBridge;
            const brRef = { path: street.path };
            const brIdx = bridgeIdxByRoad(street._idx);
            const brEntry = brIdx>=0?BRIDGES[brIdx]:null;
            elevateFn = (x,z)=>{
                if(brEntry) return bridgeDeckYAt(brEntry,x,z);
                const s = closestS(brRef.path,x,z);
                const pp = samplePath(brRef.path, s, false);
                const t = brRef.path.total>0 ? s/brRef.path.total : 0;
                return getTerrainY(pp.x,pp.z) + archProfile(t)*PED_BRIDGE_RISE + ROAD_HEIGHT_OFFSET;
            };
        }else if(street.cls==='service'){
            targetMerger = mergerService;
        }else if(street.cls==='ped'){
            targetMerger = mergerPed;
            try{ if(street&&typeof street.width==='number'&&street.width>2.0){ effStreet={width:2.0,cls:street.cls,path:street.path,bridge:!!street.bridge,oneWay:!!street.oneWay}; } }catch(e){console.error('[LAYER-ERR]','roads',e.message);}
        }else{
            targetMerger = mergerMain;
        }

        addRoadRibbonClipped(targetMerger, effStreet, elevateFn, x0,x1,z0,z1, street.bridge?0:(street.cls==='service'?0.08:(street.cls==='ped'?(street.deckFlush?0:-0.24):0)));
        if((street.cls==='main'||street.cls==='service') && !street.bridge) addSidewalkRibbonsClipped(mergerSidewalk, street, elevateFn, x0,x1,z0,z1);
        // Тротуары моста: то же полотно, светло-серые полосы 1.2м по бокам.
        if(street.bridge && (street.cls==='main'||street.cls==='service')) addSidewalkRibbonsClipped(mergerSidewalk, effStreet, elevateFn, x0,x1,z0,z1, 1.2);
        if(street.cls==='ped' && !street.bridge) addPedEdgeFadeClipped(mergerPedEdge, street, elevateFn, x0,x1,z0,z1);
        if(street.cls==='main') addMarkingsClipped(mergerMark, effStreet, x0,x1,z0,z1, elevateFn);
    }catch(e){ try{ window.__chunkErr=window.__chunkErr||{}; const ks=Object.keys(window.__chunkErr); if(ks.length<40) window.__chunkErr[(cx+','+cz)+':street:'+street._idx]=String((e&&e.message)||e); }catch(_){console.error('[LAYER-ERR]','roads',_.message);} } }

    if(!any) return null;

    const group = new THREE.Group();
    for(const m of [mergerMain,mergerService,mergerPed,mergerBridge,mergerPedBridge,mergerSidewalk,mergerPedEdge,mergerMark]){
        yield; // P1
        const mesh = m.build();
        if(mesh){ mesh.renderOrder = (m===mergerMark)?2:(m===mergerSidewalk?1:1); group.add(mesh); try{ window.__furn305=window.__furn305||{}; var _fk305=cx+','+cz; var _fr305=window.__furn305[_fk305]||(window.__furn305[_fk305]={}); if(m===mergerMark) _fr305.mark=1; if(m===mergerSidewalk) _fr305.sw=1; if(m===mergerMain||m===mergerService) _fr305.road=1; }catch(e){console.error('[LAYER-ERR]','roads',e.message);} }/*v305 furniture census*/
    }
    return group.children.length ? group : null;
}

function loadChunkBridgeExtras(cx,cz){
    // Опоры и перила мостов — рисуем в том чанке, где расположена
    // соответствующая точка пролёта
    const x0 = DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0 = DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    const group = new THREE.Group();
    let any=false;

    for(const br of BRIDGES){
        // Опоры под мостами не рисуем вообще: место нужно проезду, а пролёт
        // и так выше (BRIDGE_RISE) и длиннее за счёт вынесенных съездов.
        // Только перила — по кромке расширенного полотна (дорога + тротуары 1.2м).
        var _brPed=false; try{ if(br.cls==='ped'||(br.roadIdx!==undefined&&STREETS[br.roadIdx]&&STREETS[br.roadIdx].cls==='ped')) _brPed=true; }catch(e){console.error('[LAYER-ERR]','bridgeExtras',e.message);}
        const deckHalf = _brPed?(br.width/2+0.4):(Math.max(br.width,6)/2 + 1.2);
        const steps = Math.max(2, Math.round(br.path.total/4));
        for(const side of [-1,1]){
            let prev=null;
            for(let i=0;i<=steps;i++){
                const s = br.path.total*i/steps;
                const p = samplePath(br.path, s, false);
                const rx=-p.tz, rz=p.tx;
                const x = p.x+rx*side*deckHalf;
                const z = p.z+rz*side*deckHalf;
                const yBase = bridgeDeckYAt(br, x, z);
                const cur={x,z,yBase};
                if(prev){
                    const midX=(prev.x+cur.x)/2, midZ=(prev.z+cur.z)/2;
                    if(midX>=x0&&midX<x1&&midZ>=z0&&midZ<z1){
                        try{ let _bc=null; try{ if(br.roadIdx!==undefined&&STREETS[br.roadIdx]) _bc=STREETS[br.roadIdx].cls; }catch(e){console.error('[LAYER-ERR]','bridgeExtras',e.message);} if(_bc==='ped'&&pedCoveredByBridge(midX,midZ,br.path)){ prev=cur; continue; } }catch(e){console.error('[LAYER-ERR]','bridgeExtras',e.message);}
                        const verts=[prev.x,prev.yBase,prev.z, prev.x,prev.yBase+0.95,prev.z, cur.x,cur.yBase,cur.z, cur.x,cur.yBase+0.95,cur.z];
                        const geometry = new THREE.BufferGeometry();
                        geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
                        geometry.setIndex([0,1,2,1,3,2]);
                        geometry.computeVertexNormals();
                        const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color:0x2b2b28, side:THREE.DoubleSide }));
                        mesh.frustumCulled=false;
                        group.add(mesh); any=true;
                    }
                }
                prev=cur;
            }
        }
    }
    try{
        var _uv=[],_ui=[],_tv=[],_ti=[],_un=0,_tn=0;
        for(const br2 of BRIDGES){
            var _ip=false;
            try{ if(br2.cls==='ped'||(br2.roadIdx!==undefined&&STREETS[br2.roadIdx]&&STREETS[br2.roadIdx].cls==='ped')) _ip=true; }catch(e){console.error('[LAYER-ERR]','bridgeExtras',e.message);}
            var _h2=_ip?(br2.width/2+0.4):(Math.max(br2.width,6)/2+1.2);
            var _st2=Math.max(2,Math.round(br2.path.total/4));
            var _pp=null;
            for(var _j2=0;_j2<=_st2;_j2++){
                var _s2=br2.path.total*_j2/_st2;
                var _p2=samplePath(br2.path,_s2,false);
                var _qx2=-_p2.tz,_qz2=_p2.tx;
                var _y2=bridgeDeckYAt(br2,_p2.x,_p2.z);
                if(_pp){
                    var _mx2=(_pp.x+_p2.x)/2,_mz2=(_pp.z+_p2.z)/2;
                    if(_mx2>=x0&&_mx2<x1&&_mz2>=z0&&_mz2<z1){
                        _uv.push(_pp.x-_pp.rx*_h2,_pp.y-0.12,_pp.z-_pp.rz*_h2,_pp.x+_pp.rx*_h2,_pp.y-0.12,_pp.z+_pp.rz*_h2,_p2.x-_qx2*_h2,_y2-0.12,_p2.z-_qz2*_h2,_p2.x+_qx2*_h2,_y2-0.12,_p2.z+_qz2*_h2);
                        _ui.push(_un,_un+2,_un+1,_un+1,_un+2,_un+3); _un+=4;
                        if(_ip){
                            _tv.push(_pp.x-_pp.rx*_h2,_pp.y+0.02,_pp.z-_pp.rz*_h2,_pp.x+_pp.rx*_h2,_pp.y+0.02,_pp.z+_pp.rz*_h2,_p2.x-_qx2*_h2,_y2+0.02,_p2.z-_qz2*_h2,_p2.x+_qx2*_h2,_y2+0.02,_p2.z+_qz2*_h2);
                            _ti.push(_tn,_tn+2,_tn+1,_tn+1,_tn+2,_tn+3); _tn+=4;
                        }
                    }
                }
                _pp={x:_p2.x,z:_p2.z,y:_y2,rx:_qx2,rz:_qz2};
            }
        }
        if(_un>0){
            if(!window.__brUnderMat){ window.__brUnderMat=new THREE.MeshLambertMaterial({color:0x1e1e1e,side:THREE.DoubleSide}); }
            var _ug=new THREE.BufferGeometry();
            _ug.setAttribute('position',new THREE.Float32BufferAttribute(_uv,3));
            _ug.setIndex(_ui);
            _ug.computeVertexNormals();
            var _um=new THREE.Mesh(_ug,window.__brUnderMat);
            _um.frustumCulled=false; group.add(_um); any=true;
        }
        if(_tn>0){
            if(!window.__brWalkMat){ window.__brWalkMat=new THREE.MeshLambertMaterial({color:0x84878c,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-4}); }
            var _tg=new THREE.BufferGeometry();
            _tg.setAttribute('position',new THREE.Float32BufferAttribute(_tv,3));
            _tg.setIndex(_ti);
            _tg.computeVertexNormals();
            var _tm=new THREE.Mesh(_tg,window.__brWalkMat);
            _tm.frustumCulled=false; group.add(_tm); any=true;
        }
    }catch(e){console.error('[LAYER-ERR]','bridgeExtras',e.message);}
    return any ? group : null;
}

/* =========================================================
   ЧАНК-ЗАГРУЗЧИКИ: АРКИ-ПРОХОДЫ СКВОЗЬ ЗДАНИЯ
========================================================= */

function loadChunkPassages(cx,cz){
    const idxList = passagesByChunk.get(chunkKeyOf(cx,cz));
    if(!idxList || !idxList.length) return null;
    return null;

    const frameMerger = createMeshMerger(passageFrameMat, false);

    for(const pi of idxList){
        if(passageArch.has(pi)) continue;
        const p = OSM_DATA.passages[pi];
        const dx=p.x2-p.x1, dz=p.z2-p.z1;
        const len=Math.hypot(dx,dz)||1;
        const tx=dx/len, tz=dz/len, rx=-tz, rz=tx;
        // bx/bz — точная позиция выреза в контуре здания (см. build_osm_data2.py);
        // если по какой-то причине вырез не удался, используем середину прохода
        const midX = (p.bx!==undefined) ? p.bx : (p.x1+p.x2)/2;
        const midZ = (p.bz!==undefined) ? p.bz : (p.z1+p.z2)/2;
        const w = p.w, h=3.3;

        // высота — от БЛИЖАЙШЕГО здания (та же плита, что и у его
        // собственного цоколя), а не от независимой точки рельефа —
        // иначе на реальном склоне арка могла "оторваться" от дома
        const y = findNearestBuildingBaseY(midX,midZ);

        // Перемычка (архитрав) над проёмом — теперь в контуре здания
        // есть НАСТОЯЩИЙ вырез (см. build_osm_data2.py), поэтому
        // достаточно только рамки сверху и по бокам для читаемости,
        // без отдельной "фальшивой" тёмной плиты — она больше не нужна
        // и раньше как раз пряталась внутри сплошного объёма здания.
        {
            const hx1 = rx*(w/2), hz1 = rz*(w/2);
            const bx0=-tx*0.6, bz0=-tz*0.6, bx1=tx*0.6, bz1=tz*0.6;
            const verts = [
                midX-hx1+bx0,y+h,midZ-hz1+bz0, midX+hx1+bx0,y+h,midZ+hz1+bz0,
                midX-hx1+bx1,y+h,midZ-hz1+bz1, midX+hx1+bx1,y+h,midZ+hz1+bz1
            ];
            frameMerger.add(verts, [0,1,2,1,3,2], [1,1,1]);
        }
        {
            const hx = rx*(w/2+0.4), hz = rz*(w/2+0.4);
            const y0=y+h, y1=y+h+0.5;
            const bx = tx*0.35, bz = tz*0.35;
            const verts=[
                midX-hx-bx,y0,midZ-hz-bz, midX+hx-bx,y0,midZ+hz-bz,
                midX-hx-bx,y1,midZ-hz-bz, midX+hx-bx,y1,midZ+hz-bz,
                midX-hx+bx,y0,midZ-hz+bz, midX+hx+bx,y0,midZ+hz+bz,
                midX-hx+bx,y1,midZ-hz+bz, midX+hx+bx,y1,midZ+hz+bz
            ];
            const idx=[0,1,2,1,3,2, 4,6,5,5,6,7, 0,2,4,2,6,4, 1,5,3,3,5,7];
            frameMerger.add(verts, idx, [1,1,1]);
        }
        for(const side of [-1,1]){
            const cx2 = midX+rx*side*w/2, cz2 = midZ+rz*side*w/2;
            const hx = tx*0.6, hz = tz*0.6;
            const verts=[
                cx2-hx,y,cz2-hz, cx2+hx,y,cz2+hz,
                cx2-hx,y+h,cz2-hz, cx2+hx,y+h,cz2+hz
            ];
            frameMerger.add(verts, [0,1,2,1,3,2], [1,1,1]);
        }
    }

    const group = new THREE.Group();
    const m2 = frameMerger.build(); if(m2) group.add(m2);
    return group.children.length ? group : null;
}

/* Дедуп зебр в пределах чанка: авто-углы и OSM-переходы рядом (раздвоенные
   проезжие части, Т-стыки) рисуются один раз */
const drawnZM={key:null,arr:[]};

function drawCrosswalk(merger, cx, cz, tx, tz, roadWidth){
    // Зебра как в реале: полосы ВЫТЯНУТЫ ВДОЛЬ движения (длина ~2.8м),
    // а повторяются ПОПЕРЁК дороги. Раньше было наоборот на 90°.
    const rx=-tz, rz=tx;
    // Ширина перехода подстраивается под ширину дороги.
    const stripeCount=Math.max(3,Math.min(9,Math.round((roadWidth||7)/1.05)));
    const halfL=1.4, halfW=0.3;
    for(let i=0;i<stripeCount;i++){
        const off=(i-(stripeCount-1)/2)*1.05;
        const px=cx+rx*off, pz=cz+rz*off;

        if(solidBuildingAt(px,pz)) continue;
        if(roadClearance(px,pz)>1.0) continue;
        const _dzA=deckSnapY(px-tx*halfL-rx*halfW,pz-tz*halfL-rz*halfW,tx,tz),_dzB=deckSnapY(px-tx*halfL+rx*halfW,pz-tz*halfL+rz*halfW,tx,tz),_dzC=deckSnapY(px+tx*halfL-rx*halfW,pz+tz*halfL-rz*halfW,tx,tz),_dzD=deckSnapY(px+tx*halfL+rx*halfW,pz+tz*halfL+rz*halfW,tx,tz);/*v298 drape*/
        const yA=(_dzA!==null?_dzA:getRoadY(px-tx*halfL-rx*halfW,pz-tz*halfL-rz*halfW))+0.017,yB=(_dzB!==null?_dzB:getRoadY(px-tx*halfL+rx*halfW,pz-tz*halfL+rz*halfW))+0.017,yC=(_dzC!==null?_dzC:getRoadY(px+tx*halfL-rx*halfW,pz+tz*halfL-rz*halfW))+0.017,yD=(_dzD!==null?_dzD:getRoadY(px+tx*halfL+rx*halfW,pz+tz*halfL+rz*halfW))+0.017;
        const verts=[
            px-tx*halfL-rx*halfW,yA,pz-tz*halfL-rz*halfW, px-tx*halfL+rx*halfW,yB,pz-tz*halfL+rz*halfW,
            px+tx*halfL-rx*halfW,yC,pz+tz*halfL-rz*halfW, px+tx*halfL+rx*halfW,yD,pz+tz*halfL+rz*halfW
        ];
        merger.add(verts, [0,1,2,1,3,2], [1,1,1]);
    }
}

/* v22: привязка зебры к оси дороги — иначе рисуется на тротуаре/дворе. */
function snapZebraToRoad(x,z){
    let best=null,bd=Infinity,bw=6;
    for(const o of queryStreets(x,z,60)){
        if(o.cls!=='main'&&o.cls!=='service') continue;
        if(o.bridge) continue;
        const d=distanceToPath(o.path,x,z);
        if(d<bd){bd=d;best=o;bw=Math.max(o.width,o.cls==='main'?6:5);}
    }
    if(!best||bd>9) return null;
    const s=closestS(best.path,x,z), p=samplePath(best.path,s,false);
    if(bd<=bw/2+1.5) return {x,z,tx:null,tz:null,w:bw,rx:p.tx,rz:p.tz};
    return {x:p.x,z:p.z,tx:p.tx,tz:p.tz,w:bw,rx:p.tx,rz:p.tz};
}
function loadChunkCrossings(cx,cz){
    const merger = createMeshMerger(markMat, false);
    const mergerSw267 = createMeshMerger(sidewalkMat,false); let anySw267=false;
    let any=false;
    // Зебры между светофорами: по одному переходу через каждую дорогу
    // на каждом почти перпендикулярном перекрёстке (рёбра между углами).
    const interIdx = interByChunk.get(chunkKeyOf(cx,cz));
    if(interIdx){
        for(const ii of interIdx){
            const it = INTERSECTIONS[ii];
            const px1=-it.dz1, pz1=it.dx1, px2=-it.dz2, pz2=it.dx2;
            if(Math.max(it.w1,it.w2)<8.5) continue;
            const o1=it.w1/2+2.0, o2=it.w2/2+2.0;/*v260 zebras sit at the junction like in reality*/
            const c=[
                [it.x+px1*o1+px2*o2, it.z+pz1*o1+pz2*o2],
                [it.x+px1*o1-px2*o2, it.z+pz1*o1-pz2*o2],
                [it.x-px1*o1+px2*o2, it.z-pz1*o1+pz2*o2],
                [it.x-px1*o1-px2*o2, it.z-pz1*o1-pz2*o2]
            ];
            /*v302 fillets deleted by user order*/
            // 4 ребра; зебра на ребре соединяет пару светофоров: полосы
            // вытянуты ВДОЛЬ движения пересекаемой дороги, т.е. поперёк
            // самого ребра (ребро 0-1 идёт вдоль px2 и пересекает дорогу 2).
            const edges=[[0,1,it.w2,it.dx2,it.dz2],[2,3,it.w2,it.dx2,it.dz2],[0,2,it.w1,it.dx1,it.dz1],[1,3,it.w1,it.dx1,it.dz1]];
            for(const [a,b,w,tx,tz] of edges){
                let mx=(c[a][0]+c[b][0])/2, mz=(c[a][1]+c[b][1])/2;/*v262 path-end anchored*/
                { let _be262=null,_bd262=8; try{ const _cc262=chunkOf(mx,mz); for(let _ax262=-1;_ax262<=1;_ax262++)for(let _az262=-1;_az262<=1;_az262++){ const _li262=pedEndsByChunk262.get(chunkKeyOf(_cc262[0]+_ax262,_cc262[1]+_az262)); if(!_li262) continue; for(const _ei262 of _li262){ const _ep262=pedEndPts262[_ei262]; const _dd262=Math.hypot(_ep262[0]-mx,_ep262[1]-mz); if(_dd262<_bd262){ try{ if(roadClearance(_ep262[0],_ep262[1])<0.3) continue; }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} _bd262=_dd262; _be262=_ep262; } } } }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} if(_be262){ mx=_be262[0]; mz=_be262[1]; } }
                if(Math.hypot(mx-it.x,mz-it.z)<Math.max(it.w1,it.w2)/2) continue;/*v292 no mid-junction zebras*/
                { let _bk261=false; try{ const _cc261=chunkOf(mx,mz); for(let _ax261=-1;_ax261<=1&&!_bk261;_ax261++)for(let _az261=-1;_az261<=1&&!_bk261;_az261++){ const _li261=crossingsByChunk.get(chunkKeyOf(_cc261[0]+_ax261,_cc261[1]+_az261)); if(!_li261) continue; for(const _ci261 of _li261){ const _cr261=OSM_DATA.crossings[_ci261]; if(Math.hypot(_cr261.x-mx,_cr261.z-mz)<14){ try{ var _ct261=_cr261.t; if(_ct261){ var _al261=Math.abs(_ct261[0]*tx+_ct261[1]*tz)/(Math.hypot(_ct261[0],_ct261[1])*Math.hypot(tx,tz)||1); if(Math.acos(Math.max(-1,Math.min(1,_al261)))*180/Math.PI<30){ _bk261=true; break; } } else { _bk261=true; break; } }catch(e){ _bk261=true; break; } } }/*v302 same-tilt only*/ } }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} if(_bk261) continue; }/*v261 mapped crossing wins over computed*/
                const sn=snapZebraToRoad(mx,mz);
                if(!sn) continue; if(typeof onRails==='function'&&onRails(sn.x,sn.z,1.5)) continue;/*v301 zebra yields to rails*/
                const sx=sn.x, sz=sn.z;
                if(roadClearance(sx,sz)>2.5) continue; // v33: лишних зебр вне дороги нет
                if(sx<DIST_MIN_X+cx*CHUNK_SIZE||sx>=DIST_MIN_X+(cx+1)*CHUNK_SIZE) continue;
                if(sz<DIST_MIN_Z+cz*CHUNK_SIZE||sz>=DIST_MIN_Z+(cz+1)*CHUNK_SIZE) continue;
                if(circleHitsBuilding({x:sx,z:sz},1.5)) continue;
                // Торец Т-пересечения: рядом нет второй дороги — зебру не рисуем
                let nc=0;
                for(const st of queryStreets(sx,sz,8)){
                    if(st.cls!=='main'&&st.cls!=='service') continue;
                    if(st.bridge) continue;
                    const bb=st.bbox;
                    if(sx<bb.minX-8||sx>bb.maxX+8||sz<bb.minZ-8||sz>bb.maxZ+8) continue;
                    const effW=Math.max(st.width,st.cls==='main'?6:5);
                    if(distanceToPath(st.path,sx,sz)<effW/2+4){ nc++; if(nc>=2) break; }
                }
                if(nc<1) continue;/*v258 path-band stations see one street*/
                
                let zdup=false;
                for(const q of drawnZM.arr){ if(Math.hypot(q[0]-sx,q[1]-sz)<7.5){zdup=true;break;} }
                if(zdup) continue;
                drawnZM.arr.push([sx,sz]);
                { let _ux261=tx,_uz261=tz; try{ if(sn.tx!==null){ const _dd261=Math.abs(sn.tx*tx+sn.tz*tz)/(Math.hypot(sn.tx,sn.tz)*Math.hypot(tx,tz)||1); if(Math.acos(Math.max(-1,Math.min(1,_dd261)))*180/Math.PI<25){ _ux261=sn.tx; _uz261=sn.tz; } } }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} drawCrosswalk(merger, sx, sz, _ux261, _uz261, w); }/*v261 keep edge direction unless local tangent agrees*/
                any=true;
            }
        }
    }
    const idxList = crossingsByChunk.get(chunkKeyOf(cx,cz));
    if(idxList){
    for(const ci of idxList){
        const c = OSM_DATA.crossings[ci];
        // Дубль зебры: рядом с вычисленным перекрёстком свою не рисуем —
        // там уже есть авто-переход по углам.
        let _qx293=c.x, _qz293=c.z;/*v293 OSM zebra rides the game junction frame*/
        try{ const _cc293=chunkOf(_qx293,_qz293); let _bi293=null,_bd293=12; for(let _ax293=-1;_ax293<=1;_ax293++)for(let _az293=-1;_az293<=1;_az293++){ const _li293=interByChunk.get(chunkKeyOf(_cc293[0]+_ax293,_cc293[1]+_az293)); if(!_li293) continue; for(const _ii293 of _li293){ const _it293=INTERSECTIONS[_ii293]; const _dd293=Math.hypot(_it293.x-_qx293,_it293.z-_qz293); if(_dd293<_bd293){ _bd293=_dd293; _bi293=_it293; } } } if(_bi293){ try{ if(Math.hypot(c.x-_bi293.x,c.z-_bi293.z)>Math.max(_bi293.w1,_bi293.w2)/2) _bi293=null; }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} }/*v301 keep OSM*/ if(_bi293){ const _o1293=_bi293.w1/2+2.0,_o2293=_bi293.w2/2+2.0,_px1293=-_bi293.dz1,_pz1293=_bi293.dx1,_px2293=-_bi293.dz2,_pz2293=_bi293.dx2; const _cn293=[[_bi293.x+_px1293*_o1293+_px2293*_o2293,_bi293.z+_pz1293*_o1293+_pz2293*_o2293],[_bi293.x+_px1293*_o1293-_px2293*_o2293,_bi293.z+_pz1293*_o1293-_pz2293*_o2293],[_bi293.x-_px1293*_o1293+_px2293*_o2293,_bi293.z-_pz1293*_o1293+_pz2293*_o2293],[_bi293.x-_px1293*_o1293-_px2293*_o2293,_bi293.z-_pz1293*_o1293-_pz2293*_o2293]]; const _eg293=[[0,1],[2,3],[0,2],[1,3]]; let _bm293=1e9; for(const _eb293 of _eg293){ const _mx293=(_cn293[_eb293[0]][0]+_cn293[_eb293[1]][0])/2,_mz293=(_cn293[_eb293[0]][1]+_cn293[_eb293[1]][1])/2; const _dm293=Math.hypot(_mx293-_qx293,_mz293-_qz293); if(_dm293<_bm293){ _bm293=_dm293; _qx293=_mx293; _qz293=_mz293; } } } }catch(e){console.error('[LAYER-ERR]','crossings',e.message);}
        const sn2=snapZebraToRoad(_qx293,_qz293);
        if(!sn2) continue;
        if(circleHitsBuilding({x:sn2.x,z:sn2.z},1.5)) continue; if(typeof onRails==='function'&&onRails(sn2.x,sn2.z,1.5)) continue;/*v301*/
        let tx,tz,width;
        if(c.t){ tx=c.t[0]; tz=c.t[1]; width=c.w; try{ var _ng265=null,_nb265=1e9; for(const _os265 of queryStreets(_qx293,_qz293,30)){ if(_os265.cls!=='main'&&_os265.cls!=='service') continue; var _dd265=distanceToPath(_os265.path,_qx293,_qz293); if(_dd265<_nb265){ _nb265=_dd265; _ng265=_os265; } } if(_ng265){ var _pp265=samplePath(_ng265.path,closestS(_ng265.path,_qx293,_qz293),false); var _dt265=Math.abs(_pp265.tx*tx+_pp265.tz*tz); _dt265=Math.max(-1,Math.min(1,_dt265)); if(Math.acos(_dt265)*180/Math.PI<12){ tx=_pp265.tx; tz=_pp265.tz; } } }catch(e){console.error('[LAYER-ERR]','crossings',e.message);} }/*v265 snap tilt to road within 12deg*/
        else if(sn2.tx!==null){ tx=sn2.tx; tz=sn2.tz; width=sn2.w; }
        else continue;
        
        let zdup2=false;
        for(const q of drawnZM.arr){ if(Math.hypot(q[0]-sn2.x,q[1]-sn2.z)<7.5){zdup2=true;break;} }
        if(zdup2) continue;
        drawnZM.arr.push([sn2.x,sn2.z]);
        drawCrosswalk(merger, sn2.x, sn2.z, tx, tz, width);
        any=true;
    }
    }
    if(!any&&!anySw267){
        const _m = merger.build();
        if(!_m) return null;
    }
    const mesh = merger.build();
    const swm267 = mergerSw267.build();
    if(!mesh&&!swm267) return null;
    const group = new THREE.Group();
    if(mesh) group.add(mesh);
    if(swm267) group.add(swm267);
    return group;
}

/* =========================================================
   ЧАНК-ЗАГРУЗЧИКИ: СВЕТОФОРЫ И ДЕРЕВЬЯ (деструктибл-объекты)
========================================================= */

function createTrafficLightMesh(x,z,facing){
    const group = new THREE.Group();
    const poleHeight=5.6;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.11,0.14,poleHeight,8), new THREE.MeshLambertMaterial({ color:0x3a3d40 }));
    pole.position.y=poleHeight/2; group.add(pole);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.55,1.5,0.5), new THREE.MeshLambertMaterial({ color:0x1c1e20 }));
    head.position.y=poleHeight+0.55; group.add(head);
    const lightGeom = new THREE.CircleGeometry(0.17,10);
    const colorsArr=[0xff2b2b,0xffd23f,0x2bff6a];
    for(let i=0;i<3;i++){
        const light = new THREE.Mesh(lightGeom, new THREE.MeshBasicMaterial({ color:colorsArr[i] }));
        light.position.set(0, poleHeight+1.05-i*0.5, 0.26);
        group.add(light);
    }
    group.rotation.y=facing;
    group.position.set(x, getTerrainY(x,z), z);
    return group;
}

function createTreeMesh(x,z){
    const group = new THREE.Group();
    const trunkHeight=2.6+Math.random()*1.1;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18,0.26,trunkHeight,6), new THREE.MeshLambertMaterial({ color:0x4a3220 }));
    trunk.position.y=trunkHeight/2; group.add(trunk);

    // Каштан: широкая округлая крона (а не конус, как хвойное дерево) —
    // несколько перекрывающихся сплюснутых сфер вместо ярусов конусов
    const foliageColor = new THREE.Color().setHSL(0.30+Math.random()*0.04, 0.42, 0.30+Math.random()*0.07);
    const material = new THREE.MeshLambertMaterial({ color: foliageColor });
    const crownY = trunkHeight + 1.5;
    const mainR = 1.9+Math.random()*0.4;
    const main = new THREE.Mesh(new THREE.SphereGeometry(mainR,8,6), material);
    main.position.set(0, crownY, 0);
    main.scale.set(1, 0.72, 1);
    group.add(main);

    const lobes = 3;
    for(let i=0;i<lobes;i++){
        const a = (i/lobes)*Math.PI*2 + Math.random()*0.6;
        const r = mainR*0.62;
        const lobe = new THREE.Mesh(new THREE.SphereGeometry(mainR*0.62,7,5), material);
        lobe.position.set(Math.cos(a)*r*0.7, crownY+0.3+Math.random()*0.3, Math.sin(a)*r*0.7);
        lobe.scale.set(1, 0.68, 1);
        group.add(lobe);
    }

    group.position.set(x, getTerrainY(x,z), z);
    return group;
}

function nearestMainStreetWidth(x,z){
    let best=null, bestD=Infinity;
    for(const st of queryStreets(x,z,30)){
        if(st.cls!='main') continue;
        const bb=st.bbox;
        if(x<bb.minX-30||x>bb.maxX+30||z<bb.minZ-30||z>bb.maxZ+30) continue;
        const d = distanceToPath(st.path, x, z);
        if(d<bestD){ bestD=d; best=st; }
    }
    return best ? best.width : 7;
}

/* ---- инстансинг декораций: деревья и светофоры чанка — по 5 InstancedMesh
   вместо 5N отдельных мешей. Падение/сбивание работает через матрицы. ---- */
const trunkGeoUnit = new THREE.CylinderGeometry(0.18,0.26,1,6);
trunkGeoUnit.translate(0,0.5,0); trunkGeoUnit.userData.shared=true;
const crownGeoUnit = new THREE.SphereGeometry(1,8,6);
crownGeoUnit.userData.shared=true;
const trunkMatShared = new THREE.MeshLambertMaterial({ color:0x4a3220 });
const crownMatShared = new THREE.MeshLambertMaterial({ color:0xffffff });
const poleGeoUnit = new THREE.CylinderGeometry(0.11,0.14,1,8);
poleGeoUnit.translate(0,0.5,0); poleGeoUnit.userData.shared=true;
const headGeoUnit = new THREE.BoxGeometry(0.55,1.5,0.5);
headGeoUnit.userData.shared=true;
const lampGeoUnit = new THREE.CircleGeometry(0.17,10);
lampGeoUnit.userData.shared=true;
const poleMatShared = new THREE.MeshLambertMaterial({ color:0x3a3d40 });
const headMatShared = new THREE.MeshLambertMaterial({ color:0x1c1e20 });
const lampMatShared = new THREE.MeshBasicMaterial({ color:0xffffff });
const _imM = new THREE.Matrix4();
const _imP = new THREE.Vector3(), _imQ = new THREE.Quaternion(), _imS = new THREE.Vector3();
const _imE = new THREE.Euler();
const _fT = new THREE.Matrix4(), _fR = new THREE.Matrix4(), _fS = new THREE.Matrix4();
const _fB = new THREE.Matrix4(), _fTop = new THREE.Matrix4(), _fQ = new THREE.Quaternion();
function treeParams(x,z,src){
    const trunkHeight=2.6+Math.random()*1.1;
    const mainR=1.9+Math.random()*0.4;
    const crownY=trunkHeight+0.6;/*v186*/
    const fol=new THREE.Color().setHSL(0.30+Math.random()*0.04,0.42,0.30+Math.random()*0.07);
    const lobes=[];
    for(let i=0;i<3;i++){
        const a=(i/3)*Math.PI*2+Math.random()*0.6;
        const r=mainR*0.62;
        lobes.push({dx:Math.cos(a)*r*0.7,dy:crownY+0.3+Math.random()*0.3,dz:Math.sin(a)*r*0.7,s:mainR*0.62});
    }
    return {x,z,y:getTerrainY(x,z),trunkHeight,mainR,crownY,fol,lobes,fir:(src&&src.fir===1)?1:0,rf:(src&&src.rf===1)?1:0,sp:((src&&src.sp)||null)};
}
function treeBaseMatrices(tp){
    const out=[];
    _imP.set(tp.x,tp.y,tp.z); _imQ.identity(); _imS.set(1,tp.trunkHeight,1);
    out.push(new THREE.Matrix4().compose(_imP,_imQ,_imS));
    _imP.set(tp.x,tp.y+tp.crownY,tp.z); _imS.set(tp.mainR,tp.mainR*0.72,tp.mainR);
    out.push(new THREE.Matrix4().compose(_imP,_imQ,_imS));
    for(const lb of tp.lobes){
        _imP.set(tp.x+lb.dx,tp.y+lb.dy,tp.z+lb.dz); _imS.set(lb.s,lb.s*0.68,lb.s);
        out.push(new THREE.Matrix4().compose(_imP,_imQ,_imS));
    }
    return out;
}
function lightBaseMatrices(lp){
    const out=[];
    _imP.set(lp.x,lp.y,lp.z); _imQ.identity(); _imS.set(1,5.6,1);
    out.push(new THREE.Matrix4().compose(_imP,_imQ,_imS));
    _imE.set(0,lp.facing,0); _imQ.setFromEuler(_imE);
    _imP.set(lp.x,lp.y+6.15,lp.z); _imS.set(1,1,1);
    out.push(new THREE.Matrix4().compose(_imP,_imQ,_imS));
    const cols=[0xff2b2b,0xffd23f,0x2bff6a];
    for(let i=0;i<3;i++){
        _imP.set(0,6.65-i*0.5,0.26).applyEuler(_imE); _imP.x+=lp.x; _imP.y+=lp.y; _imP.z+=lp.z;
        _imS.set(1,1,1);
        out.push({m:new THREE.Matrix4().compose(_imP,_imQ,_imS),c:cols[i]});
    }
    return out;
}
function applyInstanceTransform(d,quat,scale){
    _fT.makeTranslation(d.x,d.y,d.z);
    _fR.makeRotationFromQuaternion(quat);
    _fS.makeScale(scale,scale,scale);
    _fB.makeTranslation(-d.x,-d.y,-d.z);
    _fTop.copy(_fT).multiply(_fR).multiply(_fS).multiply(_fB);
    if(d.kind==='tree'){
        const bm=treeBaseMatrices(d.tp);
        d.ims.trunk.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[0]));
        d.ims.trunk.instanceMatrix.needsUpdate=true;
        try{ var _one309=false; try{ _one309=(d.ims.crown.count<=d.ims.trunk.count); }catch(e){} if(_one309){ d.ims.crown.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[1])); } else { for(var k309=0;k309<4;k309++) d.ims.crown.setMatrixAt(d.iid*4+k309,new THREE.Matrix4().copy(_fTop).multiply(bm[1+k309])); } }catch(e){}
        d.ims.crown.instanceMatrix.needsUpdate=true;
    }else{
        const bm=lightBaseMatrices(d.lp);
        d.ims.pole.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[0]));
        d.ims.head.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[1]));
        for(let k=0;k<3;k++) d.ims.lamp.setMatrixAt(d.iid*3+k,new THREE.Matrix4().copy(_fTop).multiply(bm[2+k].m));
        d.ims.pole.instanceMatrix.needsUpdate=true; d.ims.head.instanceMatrix.needsUpdate=true; d.ims.lamp.instanceMatrix.needsUpdate=true;
    }
}
function inBigFountain262(x,z,m){/*v263 no trees in fountain basins*/
 try{ var FS=(typeof OSM_DATA!='undefined'&&OSM_DATA.fountains)||[]; for(var i=0;i<FS.length;i++){ var f=FS[i]; if(!f||f.length<4) continue; if(Math.abs(x-f[0])<f[2]/2+(m||2)&&Math.abs(z-f[1])<f[3]/2+(m||2)) return true; } }catch(e){} return false;
}
function inFilletZone300(x,z){ try{ if(typeof INTERSECTIONS==='undefined'||typeof interByChunk==='undefined') return false; const c=chunkOf(x,z); for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){ const l=interByChunk.get(chunkKeyOf(c[0]+ax,c[1]+az)); if(!l) continue; for(const i of l){ const it=INTERSECTIONS[i]; const rr=Math.max(it.w1,it.w2)/2+7; if(Math.abs(it.x-x)>rr||Math.abs(it.z-z)>rr) continue; if(Math.hypot(it.x-x,it.z-z)<rr) return true; } } }catch(e){} return false; }/*v300 junction fans*/
function rowSpotFree258(x,z){/*v258: clear of carriageway and of path ribbons*/
 try{
  if(roadClearance(x,z)<0.5) return false;
  if(tooCloseToAnyStreet(x,z,0.4,null)) return false;
  if(inBigFountain262(x,z,1.0)) return false;/*v263*/ if(typeof inFilletZone300==='function'&&inFilletZone300(x,z)) return false;/*v300*/
 }catch(e){ return false; }
 return true;
}
function nearUnnamed265(x,z,m){/*v265: unnamed service driveways keep no lights*/
 try{
  for(const st of queryStreets(x,z,(m||1.5)+14)){
   if(st.cls!=='service'||st.name) continue;
   const bb=st.bbox;
   if(x<bb.minX-(m||1.5)||x>bb.maxX+(m||1.5)||z<bb.minZ-(m||1.5)||z>bb.maxZ+(m||1.5)) continue;
   if(distanceToPath(st.path,x,z)<Math.max(st.width,5)/2+(m||1.5)) return true;
  }
 }catch(e){}
 return false;
}
function loadChunkTreesAndLights(cx,cz,chunkKey){
    const group = new THREE.Group();
    let any=false;
    const treeList=[], lightList=[];
    const x0 = DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0 = DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;

    // Светофоры — 4 штуки по углам каждого почти перпендикулярного
    // перекрёстка, на тротуарах (вне полотна ЛЮБОЙ дороги, с отступом —
    // чтобы случайно не сбить). Угол: отступ от каждой кромки 2.0м.
    const interIdx = interByChunk.get(chunkKey);
    if(interIdx){
        for(const ii of interIdx){
            const it = INTERSECTIONS[ii];
            // перпендикуляры к направлениям дорог
            const px1=-it.dz1, pz1=it.dx1, px2=-it.dz2, pz2=it.dx2;
            if(Math.max(it.w1,it.w2)<8.5) continue;
            const o1=it.w1/2+2.6, o2=it.w2/2+2.6; // v27: светофоры строго вне полотна
            const corners=[
                [it.x+px1*o1+px2*o2, it.z+pz1*o1+pz2*o2],
                [it.x+px1*o1-px2*o2, it.z+pz1*o1-pz2*o2],
                [it.x-px1*o1+px2*o2, it.z-pz1*o1+pz2*o2],
                [it.x-px1*o1-px2*o2, it.z-pz1*o1-pz2*o2]
            ];
            for(const [ccx,ccz] of corners){
                if(ccx<x0||ccx>=x1||ccz<z0||ccz>=z1){
                    // угол может лежать в соседнем чанке — каждый чанк ставит
                    // только свои углы, иначе задвоение
                    continue;
                }
                if(!withinDistrict(ccx,ccz,4)) continue;
                if(circleHitsBuilding({x:ccx,z:ccz},0.9)) continue;
                if(archFloorAt(ccx,ccz)!==null) continue;
                if(roadClearance(ccx,ccz)<0.5) continue;/*v256 furniture on sidewalks: carriageway-only*/ if(nearUnnamed265(ccx,ccz,1.5)) continue;/*v265 no lights at driveways*/ try{ if(typeof onRails==='function'&&onRails(ccx,ccz,2.0)) continue; }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}/*v277 no lights on rails*/
                const facing=Math.atan2(it.x-ccx,it.z-ccz);
                lightList.push({x:ccx,z:ccz,y:getTerrainY(ccx,ccz),facing});
            }
        }
    }

    // OSM-сигналы, не покрытые вычисленными перекрёстками (одиночные
    // пешеходные светофоры): старый поиск свободного угла.
    const signalIdx = signalsByChunk.get(chunkKey);
    if(signalIdx){
        for(const si of signalIdx){
            const [x,z] = OSM_DATA.signals[si];
            let covered=interNear(x,z,20); // P11
            if(covered) continue;
            // Светофор обязан стоять ВНЕ проезжей части ЛЮБОЙ дороги:
            // точка сигнала — центр перекрёстка, поэтому ищем свободные
            // углы вокруг него (8 направлений × радиусы), а не фиксированную
            // диагональ — она часто попадала на полотно пересекающей улицы.
            const placed=[];
            for(let k=0;k<8 && placed.length<2;k++){
                const a=Math.PI/4*k+Math.PI/8;
                var _hwMax254=3; try{ for(const _st of queryStreets(x,z,20)){ if(_st.cls!=='main'&&_st.cls!=='service') continue; var _hh=Math.max(_st.width,_st.cls==='main'?6:5)/2; if(_hh>_hwMax254) _hwMax254=_hh; } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} for(const r of [_hwMax254*1.5+1,_hwMax254*1.5+2,_hwMax254*1.5+3.5,_hwMax254*1.5+5]){
                    let cxp=x+Math.cos(a)*r, czp=z+Math.sin(a)*r;
                    if(!withinDistrict(cxp,czp,4)) continue;
                    if(circleHitsBuilding({x:cxp,z:czp},0.9)) continue;
                    if(archFloorAt(cxp,czp)!==null) continue;
                    if(roadClearance(cxp,czp)<0.5) continue;/*v256 carriageway-only, posts may stand on paths*/
                    try{ if(typeof onRails==='function'&&onRails(cxp,czp,2.0)) continue; }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}/*v160*/
                    if(placed.some(p=>Math.hypot(p[0]-cxp,p[1]-czp)<4)) continue;
                    for(let w=0;w<4;w++){
                        let bx=cxp, bz=czp, need=0;
                        for(const st of queryStreets(cxp,czp,14)){
                            if(st.cls!=='main'&&st.cls!=='service') continue;
                            const hw=Math.max(st.width,st.cls==='main'?6:5)/2;
                            const dd=distanceToPath(st.path,cxp,czp);
                            if(dd<hw+2.0&&hw+2.0-dd>need){ need=hw+2.0-dd; bx=cxp; bz=czp; }
                        }
                        if(need<=0.01) break;
                        const wl=Math.hypot(cxp-x,czp-z)||1;
                        cxp=x+(cxp-x)/wl*(Math.hypot(cxp-x,czp-z)+need+0.3);
                        czp=z+(czp-z)/wl*(Math.hypot(cxp-x,czp-z)+need+0.3);
                        bx=cxp; bz=czp;
                    }
                    if(!withinDistrict(cxp,czp,4)) continue;
                    if(circleHitsBuilding({x:cxp,z:czp},0.9)) continue;
                    if(roadClearance(cxp,czp)<0.5) continue;/*v256 furniture on sidewalks: carriageway-only*/ if(nearUnnamed265(cxp,czp,1.5)) continue;/*v265 no lights at driveways*/
                    try{ if(typeof onRails==='function'&&onRails(cxp,czp,2.0)) continue; }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}/*v277 push-out could land on rails*/
                    placed.push([cxp,czp,a]);
                    break;
                }
            }
            for(const cl of placed){
                const facing=Math.atan2(x-cl[0],z-cl[1]);
                lightList.push({x:cl[0],z:cl[1],y:getTerrainY(cl[0],cl[1]),facing});
            }
        }
    }

    for(const st of STREETS){
        if((st.cls!=='main'&&st.cls!=='service')||st.bridge) continue;/*v252*/
        const bb=st.bbox;
        if(bb.maxX<x0-30||bb.minX>x1+30||bb.maxZ<z0-30||bb.minZ>z1+30) continue;
        const halfW=Math.max(st.width,6)/2;
        const nAv=Math.max(1,Math.floor(st.path.total/14));/*v252*/
        for(let k=0;k<=nAv;k++){
            const s=(k+0.5)*st.path.total/Math.max(1,nAv);
            const pp=samplePath(st.path,s,false);
            for(const sd of [1,-1]){
                var tx2=pp.x+(-pp.tz)*sd*(halfW+3.2), tz2=pp.z+pp.tx*sd*(halfW+3.2);/*v258 tier1 green strip*/
                if(!withinDistrict(tx2,tz2,4)||!rowSpotFree258(tx2,tz2)){ tx2=pp.x+(-pp.tz)*sd*(halfW+7.3); tz2=pp.z+pp.tx*sd*(halfW+7.3); }/*v258 tier2 past paths*/
                if(tx2<x0||tx2>=x1||tz2<z0||tz2>=z1) continue;
                if(!withinDistrict(tx2,tz2,4)) continue;
                if(!rowSpotFree258(tx2,tz2)) continue;/*v258 carriageway+paths clear*/ var _tl254a=false; try{ if(typeof isOnRoad==='function'&&isOnRoad(tx2,tz2)) _tl254a=true; if(!_tl254a&&typeof lightList!=='undefined'&&lightList){ for(const _lp of lightList){ if(Math.hypot(_lp.x-tx2,_lp.z-tz2)<2.5){ _tl254a=true; break; } } } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} if(_tl254a) continue;
                if(onRails(tx2,tz2,1.0)) continue;
                if(circleHitsBuilding({x:tx2,z:tz2},1.0)) continue;
                if(archFloorAt(tx2,tz2)!==null) continue;
                if(nearTreePoint(tx2,tz2,7)) continue;
                try{ if(typeof inPortPoly==='function'&&inPortPoly(tx2,tz2)) continue; }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}/*v159*/
                treeList.push(treeParams(tx2,tz2));
            }
        }
    }
    const treeIdx = treesByChunk.get(chunkKey);
    if(treeIdx){
        for(const ti of treeIdx){
            const t = TREE_POINTS[ti];
            // Финальная проверка в момент загрузки чанка: дерево не должно
            // оказаться на полотне НИКАКОЙ дороги (включая пересекающую).
            if(roadClearance(t.x,t.z)<0.3) continue;/*v256 real trees may stand by paths*/ if(inBigFountain262(t.x,t.z,1.0)) continue;/*v263*/ var _tl254b=false; try{ if(typeof isOnRoad==='function'&&isOnRoad(t.x,t.z)) _tl254b=true; if(!_tl254b&&typeof lightList!=='undefined'&&lightList){ for(const _lp of lightList){ if(Math.hypot(_lp.x-t.x,_lp.z-t.z)<2.5){ _tl254b=true; break; } } } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} if(_tl254b) continue;
            if(onRails(t.x,t.z,1.0)) continue;
            if(circleHitsBuilding({x:t.x,z:t.z},1.0)) continue;
            treeList.push(treeParams(t.x,t.z,t));
        }
    }

    // Деревья у подъездов к аркам: по краям ответвления, 2–3м в стороны,
    // и 1–2 дерева между фасадом и дорогой (ближе к дороге).
    (function drivewayAndHouseTrees(){
        const bIdx = buildingsByChunk.get(chunkKey);
        if(!bIdx) return;
        const placedHere=[];
        function putTree(tx,tz){
            if(!withinDistrict(tx,tz,4)) return;
            if(roadClearance(tx,tz)<1.0) return;/*v256 carriageway-only*/ if(tooCloseToAnyStreet(tx,tz,0.4,null)) return;/*v258 keep trees off path ribbons*/ if(inBigFountain262(tx,tz,1.0)) return;/*v263*/ if(typeof inFilletZone300==='function'&&inFilletZone300(tx,tz)) return;/*v300*/ var _tl254c=false; try{ if(typeof isOnRoad==='function'&&isOnRoad(tx,tz)) _tl254c=true; if(!_tl254c&&typeof lightList!=='undefined'&&lightList){ for(const _lp of lightList){ if(Math.hypot(_lp.x-tx,_lp.z-tz)<2.5){ _tl254c=true; break; } } } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} if(_tl254c) return;
            if(onRails(tx,tz,1.2)) return;
            if(circleHitsBuilding({x:tx,z:tz},1.0)) return;
            if(archFloorAt(tx,tz)!==null) return;
            // У арок не кучкуем: ни к уличным деревьям, ни друг к другу
            if(nearTreePoint(tx,tz,7)) return;
            try{ if(typeof inPortPoly==='function'&&inPortPoly(tx,tz)) return; }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}/*v159*/
            for(const q of placedHere){ if(Math.hypot(q[0]-tx,q[1]-tz)<6) return; }
            placedHere.push([tx,tz]);
            treeList.push(treeParams(tx,tz));
        }
        for(const bi of bIdx){
            const a=archData.get(bi);
            if(a){
                const mouths=[];
                if(a.slots) for(const ss of a.slots){
                    let dx=ss.x2-ss.x1, dz=ss.z2-ss.z1;
                    const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
                    mouths.push({x:ss.x1,z:ss.z1,ox:-dx,oz:-dz,hw:ss.w/2+0.12});
                    mouths.push({x:ss.x2,z:ss.z2,ox:dx,oz:dz,hw:ss.w/2+0.12});
                }
                if(a.tunnels) for(const tt of a.tunnels){
                    let dx=tt.x2-tt.x1, dz=tt.z2-tt.z1;
                    const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
                    mouths.push({x:tt.x1,z:tt.z1,ox:-dx,oz:-dz,hw:tt.w/2+0.15});
                }
                for(const m of mouths){
                    const px=-m.oz, pz=m.ox;
                    for(const dd of [5.0]){
                        for(const side of [-1,1]){
                            putTree(m.x+m.ox*dd+px*side*(m.hw+2.2), m.z+m.oz*dd+pz*side*(m.hw+2.2));
                        }
                    }
                }
            }
            // 1–2 дерева между фасадом и дорогой, ближе к дороге
            const rec=buildings[bi];
            if(!rec||!rec.polygon||rec.polygon.length<3) continue;
            let li=0, ll=-1;
            for(let i=0;i<rec.polygon.length;i++){
                const p1=rec.polygon[i], p2=rec.polygon[(i+1)%rec.polygon.length];
                const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
                if(L>ll){ ll=L; li=i; }
            }
            if(ll<8) continue;
            const p1=rec.polygon[li], p2=rec.polygon[(li+1)%rec.polygon.length];
            const which=ll>25?[0.3,0.7]:[0.5];
            for(const tt of which){
                const mx=p1[0]+(p2[0]-p1[0])*tt, mz=p1[1]+(p2[1]-p1[1])*tt;
                let best=null, bd=Infinity, bw=6;
                for(const st of queryStreets(mx,mz,30)){
                    if(st.cls!=='main'&&st.cls!=='service') continue;
                    const bb=st.bbox;
                    if(mx<bb.minX-30||mx>bb.maxX+30||mz<bb.minZ-30||mz>bb.maxZ+30) continue;
                    const d=distanceToPath(st.path,mx,mz);
                    if(d<bd){ bd=d; best=st; }
                }
                if(!best||bd<4||bd>18) continue;
                const s=closestS(best.path,mx,mz);
                const sp=samplePath(best.path,s,false);
                const vx=mx-sp.x, vz=mz-sp.z, vl=Math.hypot(vx,vz)||1;
                const w=Math.max(best.width,best.cls==='main'?6:5);
                var _fx262=sp.x+vx/vl*(w/2+3.6), _fz262=sp.z+vz/vl*(w/2+3.6);/*v262 facades to green strip*/
                try{ if(!rowSpotFree258(_fx262,_fz262)){ _fx262=sp.x+vx/vl*(w/2+7.4); _fz262=sp.z+vz/vl*(w/2+7.4); if(!rowSpotFree258(_fx262,_fz262)){ _fx262=1e9; _fz262=1e9; } } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}
                putTree(_fx262,_fz262);
            }
        }
    })();

    if(detailedModels&&treeGeosReady()){ try{buildDetailTrees(group,treeList,chunkKey,destructibles);}catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} }
    else if(treeList.length){
        // v103: ели отдельно от шариков (каждая пятая)
        const _firOn=(typeof MODELS!=='undefined'&&MODELS.fir&&typeof detailedModels!=='undefined'&&!detailedModels);
        let _needFir=_firOn, _fgOk=false;
        try{ if(typeof MODELS!=='undefined'&&MODELS&&MODELS.fir){ _fgOk=true; } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}
        if(!_needFir){ try{ for(const _ft of treeList){ if(_ft.rf===1&&_ft.fir===1){ _needFir=true; break; } } }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} }
        _needFir=_needFir&&_fgOk;
        const _norm=[], _firs=[];
        if(_needFir){ try{ firGeos(); }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);} }
        for(const tp of treeList){
            const _h=Math.abs(((tp.x*13+tp.z*7)|0)%5);
            const _wantFir=(tp.rf===1)?(tp.fir===1):(_h===0);
            if(_needFir&&_wantFir) _firs.push(tp); else _norm.push(tp);
        }
        const trunkIM=makeInstanced(trunkGeoUnit,trunkMatShared,Math.max(1,_norm.length));
        const crownIM=makeInstanced(crownGeoUnit,crownMatShared,Math.max(4,_norm.length*4));
        trunkIM.frustumCulled=false; crownIM.frustumCulled=false;
        _norm.forEach((tp,idx)=>{
            const bm=treeBaseMatrices(tp);
            trunkIM.setMatrixAt(idx,bm[0]);
            for(let k=0;k<4;k++){ crownIM.setMatrixAt(idx*4+k,bm[1+k]); crownIM.setColorAt(idx*4+k,tp.fol); }
            destructibles.push({kind:'tree',x:tp.x,z:tp.z,y:tp.y,radius:1.0,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{trunk:trunkIM,crown:crownIM},iid:idx,tp});
        });
        trunkIM.instanceMatrix.needsUpdate=true; crownIM.instanceMatrix.needsUpdate=true;
        if(crownIM.instanceColor) crownIM.instanceColor.needsUpdate=true;
        if(_norm.length){ group.add(trunkIM); group.add(crownIM); }
        if(_firs.length){
            const _fg=firGeos();
            const firTrunkIM=makeInstanced(_fg[0],trunkMatShared,_firs.length);
            const firLeafIM=makeInstanced(_fg[1],crownMatShared,_firs.length);
            firTrunkIM.frustumCulled=false; firLeafIM.frustumCulled=false;
            _firs.forEach((tp,idx)=>{
                const bm=treeBaseMatrices(tp);
                firTrunkIM.setMatrixAt(idx,bm[0]);
                firLeafIM.setMatrixAt(idx,bm[1]);
                try{ firLeafIM.setColorAt(idx,tp.fol); }catch(e){console.error('[LAYER-ERR]','treesLights',e.message);}
                destructibles.push({kind:'tree',x:tp.x,z:tp.z,y:tp.y,radius:1.0,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{trunk:firTrunkIM,crown:firLeafIM},iid:idx,tp});
            });
            firTrunkIM.instanceMatrix.needsUpdate=true; firLeafIM.instanceMatrix.needsUpdate=true;
            if(firLeafIM.instanceColor) firLeafIM.instanceColor.needsUpdate=true;
            group.add(firTrunkIM); group.add(firLeafIM);
        } any=true;
    }
    if(lightList.length){
        const nL=lightList.length;
        const poleIM=makeInstanced(poleGeoUnit,poleMatShared,nL);
        const headIM=makeInstanced(headGeoUnit,headMatShared,nL);
        const lampIM=makeInstanced(lampGeoUnit,lampMatShared,nL*3);
        poleIM.frustumCulled=false; headIM.frustumCulled=false; lampIM.frustumCulled=false;
        lightList.forEach((lp,idx)=>{
            const bm=lightBaseMatrices(lp);
            poleIM.setMatrixAt(idx,bm[0]);
            headIM.setMatrixAt(idx,bm[1]);
            for(let k=0;k<3;k++){ lampIM.setMatrixAt(idx*3+k,bm[2+k].m); lampIM.setColorAt(idx*3+k,new THREE.Color(bm[2+k].c)); }
            destructibles.push({kind:'light',x:lp.x,z:lp.z,y:lp.y,radius:0.5,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{pole:poleIM,head:headIM,lamp:lampIM},iid:idx,lp});
        });
        poleIM.instanceMatrix.needsUpdate=true; headIM.instanceMatrix.needsUpdate=true; lampIM.instanceMatrix.needsUpdate=true;
        if(lampIM.instanceColor) lampIM.instanceColor.needsUpdate=true;
        group.add(poleIM); group.add(headIM); group.add(lampIM); any=true;
    }

    return any ? group : null;
}

/* ---- припаркованные: та же геометрия, что у игрока (carBodyGeo/carDarkGeo),
   2 InstancedMesh на чанк + статичные коллайдеры ---- */
const parkedByChunk = new Map();
const moversByChunk = new Map(); // v23: едущие машинки чанка
const PARKED_COLORS = [0xd0342c,0x2456d8,0xffb300,0x8a2be2,0x00a8b5,0xf2f2f2,0xff5c8a,0xff6a00,0xd80073];
const parkedBodyMat = new THREE.MeshLambertMaterial({ color:0xffffff });
const _pkP = new THREE.Vector3(), _pkQ = new THREE.Quaternion(), _pkS = new THREE.Vector3(1,1,1), _pkE = new THREE.Euler(), _pkM = new THREE.Matrix4();
/* v22: точка стоит на чужой проезжей части — парковка поперёк чужой дороги. */
function spotOnOtherRoad(px,pz,exclude){
    for(const o of queryStreets(px,pz,10)){
        if(o===exclude||o.bridge) continue;
        if(o.cls!=='main'&&o.cls!=='service') continue;
        const obb=o.bbox;
        if(px<obb.minX||px>obb.maxX||pz<obb.minZ||pz>obb.maxZ) continue;
        const ew=Math.max(o.width,o.cls==='main'?6:5);
        if(distanceToPath(o.path,px,pz)<ew/2+1.2) return true;
    }
    return false;
}
/* v23: поза едущей машинки чанка + покадровое обновление. */
function moverPose(r,dt){
    const p=samplePath(r.street.path,r.s,false);
    const rx=-p.tz, rz=p.tx;
    const mag=laneOffsetMagnitude(r.street)*r.dir;
    if(dt){ const k=Math.max(0,1-1.5*dt); r.ox=(r.ox||0)*k; r.oz=(r.oz||0)*k; }
    let x=p.x+rx*mag+(r.ox||0), z=p.z+rz*mag+(r.oz||0);
    let heading=Math.atan2(p.tx*r.dir,p.tz*r.dir);
    { const T=r.turn; // P10
      if(T){ if(T.st!==r.street){ r.turn=null; }
        else{ const tau=((r.s-T.s0)*T.dir)/T.K; if(tau>=1||tau<0){ r.turn=null; } else { turnArcPose(T,tau,_ta); x=_ta.x+(r.ox||0); z=_ta.z+(r.oz||0); heading=_ta.h; } } } }
    { // P10: ограничение угловой скорости курса (изломы полилиний улиц); разворот > 150° — сразу
      if(r.hs===undefined) r.hs=heading;
      if(dt){ let dh=heading-r.hs; while(dh>Math.PI) dh-=Math.PI*2; while(dh<-Math.PI) dh+=Math.PI*2;
        const lim=Math.max(1.4,(r.speed||8)*0.35)*dt;
        if(r.turn||Math.abs(dh)>2.6||Math.abs(dh)<=lim) r.hs=heading; else r.hs+=Math.sign(dh)*lim; }
      heading=r.hs; }
    r.hd=heading;
    const fx=Math.sin(heading), fz=Math.cos(heading);
    const y=computeDrivingY(x,z,heading,r.y);
    // v85: наклон по порогу — пересчет если сдвиг >1.5м или старше 30 кадров
    let pitch=r._tP||0, _roll=r._tR||0;
    const _tc=r._tc;
    if(!_tc||Math.hypot(x-_tc.x,z-_tc.z)>1.5||(frameNo-_tc.n)>30){
        const fY=computeDrivingY(x+fx*1.48,z+fz*1.48,heading), bY=computeDrivingY(x-fx*1.48,z-fz*1.48,heading);
        pitch=Math.max(-0.4,Math.min(0.4,-Math.atan2(fY-bY,2.96)));
        const _rRx=-fz, _rRz=fx;
        const _rY=computeDrivingY(x+_rRx*0.85,z+_rRz*0.85,heading), _lY=computeDrivingY(x-_rRx*0.85,z-_rRz*0.85,heading);
        _roll=onBridgeDeck(x,z,y)?0:Math.max(-0.25,Math.min(0.25,Math.atan2(_lY-_rY,1.7)));
        r._tP=pitch; r._tR=_roll; r._tc={x,z,n:frameNo};
    }
    r.x=x; r.z=z; r.y=y;
    _pkE.set(pitch,heading,_roll,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(x,y,z); if(typeof r!=='undefined'&&r&&r.detail){ _pkS.set(0.67,0.67,0.67); } else { _pkS.set(1,1,1); }
    _pkM.compose(_pkP,_pkQ,_pkS);
}
// v50: тупик улицы — перерождение на другой улице, трафик визуально никогда не останавливается
// v53: очередь вместо стакинга — проверка занятости полосы впереди
// v59: рельсовый транспорт — трамвай и локомотивы: только свои линии,
// абсолютный приоритет, не останавливаются никогда
const railVehicles=[];
function railLen(flat){ let L=0; for(let i=1;i<flat.length/2;i++) L+=Math.hypot(flat[i*2]-flat[(i-1)*2],flat[i*2+1]-flat[(i-1)*2+1]); return L; }
function railRoute(kind,idx){
    const flat=RAIL_DATA[kind][idx];
    const cum=[0]; let total=0;
    for(let i=1;i<flat.length/2;i++){ total+=Math.hypot(flat[i*2]-flat[(i-1)*2],flat[i*2+1]-flat[(i-1)*2+1]); cum.push(total); }
    return {flat,cum,total};
}
function railAt(route,s){
    if(route.loop&&route.total>0){ s=((s%route.total)+route.total)%route.total; } // P9: замкнутый маршрут — адрес по кругу
    s=Math.max(0,Math.min(route.total,s));
    const cum=route.cum, flat=route.flat, n=flat.length/2;
    let lo=1, hi=n-1;
    while(lo<hi){ const mid=(lo+hi)>>1; if(cum[mid]<s) lo=mid+1; else hi=mid; }
    const i=Math.max(1,lo);
    const l=cum[i]-cum[i-1]||1, tt=(s-cum[i-1])/l;
    const x=flat[(i-1)*2]+(flat[i*2]-flat[(i-1)*2])*tt;
    const z=flat[(i-1)*2+1]+(flat[i*2+1]-flat[(i-1)*2+1])*tt;
    const dx=flat[i*2]-flat[(i-1)*2], dz=flat[i*2+1]-flat[(i-1)*2+1], L=Math.hypot(dx,dz)||1;
    return {x,z,tx:dx/L,tz:dz/L};
}
let tramBodyIM=null, tramWinIM=null, tramMastIM=null, tramBarIM=null, tramRoofIM=null, tramEndIM=null, wheelIM=null;
function setRailWheel(im,idx,x,y,z,yaw,spin,pitch,roll){
    _rvE.set((spin||0)+(pitch||0),yaw,roll||0,'YXZ'); _rvQ.setFromEuler(_rvE); _rvP.set(x,y,z);
    _rvM.compose(_rvP,_rvQ,_rvS); im.setMatrixAt(idx,_rvM);
}
let locoIM=null, locoCabIM=null, wagonIM=null;
const _rvM=new THREE.Matrix4(), _rvQ=new THREE.Quaternion(), _rvE=new THREE.Euler(), _rvP=new THREE.Vector3(), _rvS=new THREE.Vector3(1,1,1);
function railPartOff(yaw,pitch,lx,ly,lz){
  try{
    var cp=Math.cos(pitch||0), sp=Math.sin(pitch||0);
    var cy=Math.cos(yaw||0), sy=Math.sin(yaw||0);
    var y1=ly*cp-lz*sp, z1=ly*sp+lz*cp;
    return [lx*cy+z1*sy, y1, -lx*sy+z1*cy];
  }catch(e){ return [lx,ly,lz]; }
}/*v175 glue parts to body on slopes*/
function setRailPart(im,idx,x,y,z,yaw,pitch,roll){
    _rvE.set(pitch||0,yaw,roll||0,'YXZ'); _rvQ.setFromEuler(_rvE); _rvP.set(x,y,z);
    _rvM.compose(_rvP,_rvQ,_rvS); im.setMatrixAt(idx,_rvM);
}
function railIMsDirty(){
    try{
        if(typeof tramRoofIM!=='undefined'&&tramRoofIM) tramRoofIM.instanceMatrix.needsUpdate=true;
        if(typeof tramEndIM!=='undefined'&&tramEndIM) tramEndIM.instanceMatrix.needsUpdate=true;
        if(typeof wheelIM!=='undefined'&&wheelIM) wheelIM.instanceMatrix.needsUpdate=true;
    }catch(e){}
    try{
        if(tramBodyIM) tramBodyIM.instanceMatrix.needsUpdate=true;
        if(tramWinIM) tramWinIM.instanceMatrix.needsUpdate=true;
        if(tramMastIM) tramMastIM.instanceMatrix.needsUpdate=true;
        if(tramBarIM) tramBarIM.instanceMatrix.needsUpdate=true;
        if(locoIM) locoIM.instanceMatrix.needsUpdate=true;
        if(locoCabIM) locoCabIM.instanceMatrix.needsUpdate=true;
        if(wagonIM) wagonIM.instanceMatrix.needsUpdate=true;
    }catch(e){}
}



// v102: детальный трамвай (models/tram) + ель (models/furtree) + вертолет
function tramHQGeos(){
    if(window.__tramHQG) return window.__tramHQG;
    const T=MODELS.tramHQ, arr=[];
    for(let mi=0;mi<T.parts.length;mi++){
        const part=T.parts[mi];
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(part.p),3));
        g.setAttribute('uv',new THREE.Float32BufferAttribute(b64F32(part.u),2));
        g.setIndex(Array.from(b64U32(part.i)));
        g.computeVertexNormals();
        g.userData.shared=true;
        arr.push(g);
    }
    window.__tramHQG=arr; return arr;
}
function tramHQMat(k){
    const ck='__tramHQM'+k;
    if(window[ck]) return window[ck];
    try{
        const M=MODELS.tramTex[['m0','m1'][k]];
        const n=M.w*M.h, arr=new Uint8Array(n*3), raw=atob(M.d);
        for(let i=0;i<n*3;i++) arr[i]=raw.charCodeAt(i);
        const tx=new THREE.DataTexture(arr,M.w,M.h,THREE.RGBFormat);
        tx.needsUpdate=true; tx.minFilter=THREE.LinearFilter; tx.magFilter=THREE.LinearFilter; tx.flipY=true;
        const m=new THREE.MeshLambertMaterial({map:tx,side:THREE.DoubleSide});
        window[ck]=m; return m;
    }catch(e){
        try{ if(typeof console!=="undefined"&&console.warn) console.warn("[tramHQMat]",(e&&e.message)||e); }catch(_){}
        const f=new THREE.MeshLambertMaterial({color:0xdfe3e6,side:THREE.DoubleSide});
        window[ck]=f; return f;
    }
}/*v119*/
let tramHQIM0=null, tramHQIM1=null;
// P3: createRailVehicles() выполняется РАНЬШЕ, чем присваивается MODELS.tramHQ (данные моделей стоят в конце скрипта),
// поэтому детальный трамвай нужно создавать лениво — из applyTrainDetail(), когда данные уже есть.
// Раньше initTramHQ была объявлена внутри блока if(_tspots.length){...}; в strict-режиме такая функция видна только
// внутри блока, и проверка typeof initTramHQ==='function' в applyTrainDetail() всегда давала false.
let __tramN=0;
function initTramHQ(N){
    if(tramHQIM0) return;
    try{
        N=N||__tramN; if(!N) return;
        if(typeof MODELS!=='undefined'&&MODELS.tramHQ&&MODELS.tramTex){
            const _tg=tramHQGeos();
            tramHQIM0=makeInstanced(_tg[0],tramHQMat(0),N);
            tramHQIM1=makeInstanced(_tg[1],tramHQMat(1),N);
            for(const im of [tramHQIM0,tramHQIM1]){ im.frustumCulled=false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.visible=false; scene.add(im); }
        }
    }catch(e){ try{ window.__tramHQErr=String((e&&e.message)||e); console.warn('[tramHQ]',window.__tramHQErr); }catch(_){} }
}
let firTrunkGeo=null, firLeafGeo=null;
function firGeos(){
    if(firTrunkGeo) return [firTrunkGeo,firLeafGeo];
    const F=MODELS.fir;
    const tg=new THREE.BufferGeometry();
    tg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(F.trunk),3));
    tg.computeVertexNormals(); tg.userData.shared=true;
    const lg=new THREE.BufferGeometry();
    lg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(F.leaf),3));
    lg.computeVertexNormals(); lg.userData.shared=true;
    firTrunkGeo=tg; firLeafGeo=lg;
    return [tg,lg];
}
/*v107 roofs: building top height for heli landing/collision*/
function buildingTopAt(x,z){
 try{
  const cands=queryGrid(x,z,2);
  let top=-1e9;
  for(const idx of cands){
   const bld=buildings[idx];if(!bld)continue;
   if(x<bld.minX||x>bld.maxX||z<bld.minZ||z>bld.maxZ)continue;
   if(!pointInPolygon(x,z,bld.polygon))continue;
   if(typeof archData!=='undefined'&&archData){const _ad=archData.get(idx);if(_ad){if(_ad.inner&&pointInPolygon(x,z,_ad.inner)){let _yy=-1e9;try{_yy=getTerrainY(x,z);}catch(e){}try{if(_ad.baseY!==undefined)_yy=_ad.baseY+YARD_LIFT;}catch(e){}if(_yy>top)top=_yy;continue;}}}
   let y=0;try{ y=((bld.baseY!==undefined&&isFinite(bld.baseY))?bld.baseY:getTerrainY(x,z))+((OSM_DATA.buildings[idx]&&OSM_DATA.buildings[idx].h)||0); }catch(e){continue;} /*P2: bld.h не существует у записей коллизий -> крыша была на уровне земли*/
   if(y>top)top=y;
  }
  return top;
 }catch(e){return -1e9;}
}
// P2: прежняя логика «if(y>_top+1.5) двигаться свободно» давала true, когда точка вне здания (_top=-1e9), поэтому вертолёт
// пролетал сквозь любые стены; а buildingTopAt() возвращал уровень земли, поэтому «крыш» не существовало.
// Теперь: стена блокирует, пока НИЗ полозьев ниже крыши; над крышей — свободно; посадка на крышу/землю/мост; штраф как у машины.
const HELI_R=4.2;                 // радиус по винту/хвосту для стен, м
const HELI_CLR_CACHE={};
function heliClearance(){         // расстояние от начала координат модели до низа полозьев (для heliLow < 0)
    try{
        const nm=(detailedModels&&MODELS.cars.heli)?'heli':'heliLow';
        if(HELI_CLR_CACHE[nm]===undefined){
            const g=carGeos(nm); g.dark.computeBoundingBox(); g.paint.computeBoundingBox();
            HELI_CLR_CACHE[nm]=-Math.min(g.dark.boundingBox.min.y,g.paint.boundingBox.min.y)*0.67;
        }
        return HELI_CLR_CACHE[nm];
    }catch(e){ return 0.3; }
}
function leftBoatDeckYAt(x,z){ try{ var _lf=null; try{ _lf=window.__leftCar; }catch(e){} if(!_lf||!_lf.mesh||!_lf.mesh.position) return null; var _lm=_lf.model||''; var _hw=0,_hl=0,_dh=0; if(_lm==='yacht'){ _hw=1.2; _hl=4.0; _dh=1.35; } else if(_lm==='cabinboat'){ _hw=1.5; _hl=4.4; _dh=1.45; } else if(_lm==='boat'||_lm==='boatLow'){ _hw=0.9; _hl=1.7; _dh=0.62; } else return null; var _mp=_lf.mesh.position; var _dx=x-_mp.x,_dz=z-_mp.z; if(_dx*_dx+_dz*_dz>(_hl+1)*(_hl+1)) return null; var _ry=0; try{ _ry=_lf.mesh.rotation.y||0; }catch(e){} var _cs=Math.cos(_ry),_sn=Math.sin(_ry); var _lx=_dx*_cs-_dz*_sn,_lz=_dx*_sn+_dz*_cs; if(Math.abs(_lx)<_hw&&Math.abs(_lz)<_hl) return _mp.y+_dh; return null; }catch(e){ return null; } }
function heliFloorAt(x,z){/*v227*/        // высота поверхности под вертолётом: земля/мост/крыша/пол двора
    let f=-1e9; try{ f=getRoadY(x,z); }catch(e){ f=0; }
    try{ const af=archFloorAt(x,z); if(af!==null&&af>f) f=af; }catch(e){}
    try{ const _rs=roofShapeYAt(x,z); if(_rs>f) f=_rs; }catch(e){}/*v207*/
    const cands=queryGrid(x,z,3);
    for(const idx of cands){
        const b=buildings[idx]; if(!b) continue;
        if(x<b.minX-1.8||x>b.maxX+1.8||z<b.minZ-1.8||z>b.maxZ+1.8) continue;
        const a=archData.get(idx);
        const roof=b.baseY+((OSM_DATA.buildings[idx]&&OSM_DATA.buildings[idx].h)||0);
        if(roof<=f) continue;
        const solid=(px,pz)=>{ if(a&&a.inner&&pointInPolygon(px,pz,a.inner)) return false; return pointInPolygon(px,pz,b.polygon); };
        if(solid(x,z)||solid(x+1.8,z)||solid(x-1.8,z)||solid(x,z+1.8)||solid(x,z-1.8)) f=roof;
    }
    try{
        for(const _vc of trafficCars){ if(!_vc||!_vc.position) continue; const _dx=_vc.position.x-x, _dz=_vc.position.z-z; if(_dx*_dx+_dz*_dz<4.84){ const _vy=_vc.position.y+1.6; if(_vy>f) f=_vy; } }
    }catch(e){}
    try{
        for(const _pc of policeCars){ const _pp=_pc?(_pc.car||_pc):null; if(!_pp||!_pp.position) continue; const _dx=_pp.position.x-x, _dz=_pp.position.z-z; if(_dx*_dx+_dz*_dz<4.84){ const _vy=_pp.position.y+1.6; if(_vy>f) f=_vy; } }
    }catch(e){}
    try{
        const _cc=chunkOf(x,z);
        for(let _ax=-1;_ax<=1;_ax++) for(let _az=-1;_az<=1;_az++){
            const _arr1=parkedByChunk.get(chunkKeyOf(_cc[0]+_ax,_cc[1]+_az)); if(_arr1) for(const _rc of _arr1){ const _dx=_rc.x-x,_dz=_rc.z-z; if(_dx*_dx+_dz*_dz<4.84){ const _vy=(_rc.y||0)+1.6; if(_vy>f) f=_vy; } }
            const _arr2=moversByChunk.get(chunkKeyOf(_cc[0]+_ax,_cc[1]+_az)); if(_arr2) for(const _rc of _arr2){ const _dx=_rc.x-x,_dz=_rc.z-z; if(_dx*_dx+_dz*_dz<4.84){ const _vy=(_rc.y||0)+1.6; if(_vy>f) f=_vy; } }
        }
    }catch(e){}
    try{
        const _bc=brGrid().get(Math.floor(x/200)*100000+Math.floor(z/200));
        if(_bc) for(const _br of _bc){
            const _hw=Math.max(_br.width||6,6)/2+1.0;
            if(distanceToPath(_br.path,x,z)>_hw) continue;
            const _dy=bridgeDeckYAt(_br,x,z);
            if(_dy>f) f=_dy;
        }
    }catch(e){}
    try{/*v156 decks*/
        const _cc2=chunkOf(x,z);
        const _cx2=_cc2[0],_cz2=_cc2[1];
        for(let _ax2=-1;_ax2<=1;_ax2++)for(let _az2=-1;_az2<=1;_az2++){
            const _ncx=_cx2+_ax2,_ncz=_cz2+_az2;
            const _spots=boatSpotsFor(_ncx,_ncz);
            for(const _sp of _spots){
                const _dx=_sp.x-x,_dz=_sp.z-z;
                if(_dx*_dx+_dz*_dz<6.25){
                    const _vy=WATER_LEVEL+BOAT_CFG.boatY+BOAT_DECK_H;
                    if(_vy>f)f=_vy;
                }
            }
            const _sh=shipSpotFor(_ncx,_ncz);
            if(_sh){
                const _dx=_sh.x-x,_dz=_sh.z-z;
                const _d2=_dx*_dx+_dz*_dz;
                if(_d2<484){
                    const _vy=WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_MAIN;
                    if(_vy>f)f=_vy;
                }
                if(_d2<900){
                    const _yw0=shipYawFor(_ncx,_ncz,_sh);
                    if(shipRectHit(_sh,_yw0,x,z,1,9.5,19.5,0,-1.8)){ const _vy=WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_MID; if(_vy>f)f=_vy; }
                    if(shipRectHit(_sh,_yw0,x,z,1,9.5,12.5,0,-9.7)){ const _vy=WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_TOP; if(_vy>f)f=_vy; }
                }
            }
        }
    }catch(e){}
    try{/*v159 traffic decks*/
        if(typeof __boatTraffic!=='undefined'){ for(const _tb of __boatTraffic){
            if(_tb&&isFinite(_tb.x)){ const _tdx=_tb.x-x,_tdz=_tb.z-z;
                if(_tdx*_tdx+_tdz*_tdz<6.25){ if(_tb.deckY>f)f=_tb.deckY; } } } }
    }catch(e){}
    try{
        if(__patrolState.length>0){
            for(let _pi=0;_pi<__patrolState.length;_pi++){
                const _ps=__patrolState[_pi];
                if(_ps&&isFinite(_ps.x)&&Math.abs(_ps.x)<1e17){
                    const _dx=_ps.x-x,_dz=_ps.z-z;
                    if(_dx*_dx+_dz*_dz<6.25){if(_ps.deckY>f)f=_ps.deckY;}
                }
            }
        }else{
            for(let _pi=0;_pi<PATROL_N;_pi++){
                try{
                    const _pp=patrolPos(_pi,__patrolT);
                    const _dx=_pp.x-x,_dz=_pp.z-z;
                    if(_dx*_dx+_dz*_dz<6.25){
                        const _vy=WATER_LEVEL+BOAT_CFG.boatY+BOAT_DECK_H;
                        if(_vy>f)f=_vy;
                    }
                }catch(e){}
            }
        }
    }catch(e){}
    try{
        let _gy2=0;
        try{_gy2=getTerrainY(x,z);}catch(e){}
        if(_gy2<WATER_LEVEL&&f<WATER_LEVEL)f=WATER_LEVEL;
    }catch(e){}
    try{ var _lbd=leftBoatDeckYAt(x,z); if(_lbd!==null&&_lbd!==undefined&&_lbd>f) f=_lbd; }catch(e){}/*v227*/
    return f;
}
function heliBlockedAt(x,z,yBottom,r){   // true, если в этой точке стена здания ещё выше низа полозьев
    const cands=queryGrid(x,z,r+2);
    for(const idx of cands){
        const b=buildings[idx]; if(!b) continue;
        if(x<b.minX-r||x>b.maxX+r||z<b.minZ-r||z>b.maxZ+r) continue;
        const roof=b.baseY+((OSM_DATA.buildings[idx]&&OSM_DATA.buildings[idx].h)||0);
        if(yBottom>=roof-0.05) continue;
        try{ var _shb=roofShapeYAt(x,z); if(_shb>-1e8&&yBottom<_shb-0.05){ const _aa=archData.get(idx); if(!(_aa&&_aa.inner&&pointInPolygon(x,z,_aa.inner))&&pointInPolygon(x,z,b.polygon)) return true; } }catch(e){}/*v207*/                                  // над крышей — свободно
        const a=archData.get(idx);
        if(a&&a.inner&&pointInPolygon(x,z,a.inner)){                       // двор-колодец: открыт сверху, стены — по внутреннему контуру
            if(yBottom<a.baseY+YARD_LIFT-0.05) return true;
            if(distPointToPolygon(x,z,a.inner)<r) return true;
            continue;
        }
        if(pointInPolygon(x,z,b.polygon)) return true;
        if(distPointToPolygon(x,z,b.polygon)<r) return true;
    }
    try{/*v157 ship solid*/
        const _cc3=chunkOf(x,z);
        for(let _ax3=-1;_ax3<=1;_ax3++)for(let _az3=-1;_az3<=1;_az3++){
            const _sh3=shipSpotFor(_cc3[0]+_ax3,_cc3[1]+_az3);
            if(_sh3){
                const _yw=shipYawFor(_cc3[0]+_ax3,_cc3[1]+_az3,_sh3);
                if(yBottom<WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_TOP-0.05&&shipRectHit(_sh3,_yw,x,z,r,9.5,12.5,0,-9.7)) return true;
                if(yBottom<WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_MID-0.05&&shipRectHit(_sh3,_yw,x,z,r,9.5,19.5,0,-1.8)) return true;
                if(yBottom<WATER_LEVEL+BOAT_CFG.shipY+SHIP_DECK_MAIN-0.05&&shipRectHit(_sh3,_yw,x,z,r,3.4,22,0,0)) return true;
            }
        }
    }catch(e){}
    try{/*v159 traffic solid*/
        if(typeof __boatTraffic!=='undefined'){ for(const _tb of __boatTraffic){
            if(_tb&&isFinite(_tb.x)&&Math.abs(_tb.x)<1e17){
                const _yw3=(_tb.grp&&_tb.grp.rotation)?_tb.grp.rotation.y:0;
                if(yBottom<_tb.deckY+0.2&&shipRectHit(_tb,_yw3,x,z,r,0.9,1.7)) return true;
            } } }
    }catch(e){}
    try{
        if(typeof __patrolState!=='undefined'&&__patrolState.length>0){
            for(const _ps of __patrolState){
                if(_ps&&isFinite(_ps.x)&&Math.abs(_ps.x)<1e17){
                    const _yw2=(_ps.grp&&_ps.grp.rotation)?_ps.grp.rotation.y:0;
                    if(yBottom<_ps.deckY+0.2&&shipRectHit(_ps,_yw2,x,z,r,0.9,1.7)) return true;
                }
            }
        }
    }catch(e){}
    return false;
}
function updatePlane(dt){/*v245 plane glide: roll, rotate, stall, flare; no VTOL*/ try{
const cur=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar)||'cessna';
const big=(cur==='boeing');
const Vr=big?38:22, Vs=big?28:16;
const fwd=keys.w||keys.W||keys.KeyW||keys.ArrowUp||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y<-0.2);
const rev=keys.s||keys.S||keys.KeyS||keys.ArrowDown||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y>0.2);
const sL=(keys.a||keys.A||keys.KeyA||keys.ArrowLeft)?1:0, sR=(keys.d||keys.D||keys.KeyD||keys.ArrowRight)?1:0;
const jx=(typeof joystickState!=='undefined'&&Math.abs(joystickState.x)>0.15)?joystickState.x:0;
playerCar.rotation.order='YXZ';
const yawRate=(typeof playerSpeed!=='undefined'&&Math.abs(playerSpeed)>8)?1.7:1.1;
playerCar.rotation.y+=(sL-sR+jx)*yawRate*dt;
const yaw=playerCar.rotation.y, fx=Math.sin(yaw), fz=Math.cos(yaw);
if(typeof playerSpeed==='undefined') playerSpeed=0;
const top=(typeof progEffTopMps==='function'?progEffTopMps((typeof modelTopSpeed==='function'&&modelTopSpeed(cur))||28):((typeof modelTopSpeed==='function'&&modelTopSpeed(cur))||28));
if(fwd) playerSpeed=Math.min(top,playerSpeed+14*dt);
else if(rev) playerSpeed=Math.max(0,playerSpeed-22*dt);
else playerSpeed*=Math.pow(0.75,dt);
const CLR=heliClearance();
const x0=playerCar.position.x, z0=playerCar.position.z, y0=playerCar.position.y;
const gy=getRoadY(x0,z0);
const floorHere=heliFloorAt(x0,z0)+CLR;
const overWater=(typeof WATER_LEVEL!=='undefined'&&floorHere<WATER_LEVEL+0.3);
let onGround=(y0<=floorHere+0.25)||(overWater&&y0<=WATER_LEVEL+1.0);
const stepX=fx*playerSpeed*dt, stepZ=fz*playerSpeed*dt;
let nx=x0+stepX, nz=z0+stepZ, hit=false;
const yb=y0-CLR;
if(playerSpeed>0.01&&!heliBlockedAt(x0,z0,yb,HELI_R)&&heliBlockedAt(nx,nz,yb,HELI_R)){
hit=true;
if(!heliBlockedAt(nx,z0,yb,HELI_R)){ nz=z0; }
else if(!heliBlockedAt(x0,nz,yb,HELI_R)){ nx=x0; }
else { nx=x0; nz=z0; }
}
playerCar.position.x=nx; playerCar.position.z=nz;
if(hit){
if(typeof pedKillMode==='function'&&pedKillMode()){ playerSpeed*=0.5; }
else if(typeof lowSpeed==='function'&&lowSpeed()){ playerSpeed*=0.8; }
else{ playerSpeed*=0.35; if(collisionCooldown<=0){ collisionCooldown=1.0; addDamage311(DMG311.house,DMGICO311.house); addWanted(1); audioCrash('house'); } }
}
let vy=0;
const stalled=(playerSpeed<Vs);
const wasGround245=(typeof window!=='undefined'&&typeof window.__wasG245!=='undefined')?window.__wasG245:true;
const apVy245=stalled?-6-(Vs-playerSpeed)*0.3:Math.max(-14,Math.min(10,(playerSpeed-Vs)*0.18));
if(onGround){
if(overWater){ if(!wasGround245&&!stalled&&apVy245>=-1){ onGround=false; } else { if(!wasGround245&&(apVy245<-7||playerSpeed>30)){ if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('house'); } } if(playerSpeed>6){ playerSpeed=6; } playerCar.position.y=WATER_LEVEL+0.6; } }
else if(playerSpeed>Vr){ onGround=false; vy=2; }
else { if(!wasGround245&&stalled&&playerSpeed<=Vs*0.65&&apVy245<-7){ playerSpeed*=0.3; if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('house'); } } playerCar.position.y=floorHere; }
}
if(!onGround){
if(stalled){ vy=-6-(Vs-playerSpeed)*0.3; if(vy<-14){ vy=-14; } }
else { vy=(playerSpeed-Vs)*0.18; if(vy>10){ vy=10; } if(vy<-14){ vy=-14; } }
if((y0-floorHere)<4&&vy<-2.0&&playerSpeed>Vs*0.65){ vy=-2.0; }
if(vy<0){ playerSpeed=Math.min(top,playerSpeed+(-vy)*0.6*dt); }
let ny=y0+vy*dt;
const floorNew=heliFloorAt(nx,nz)+CLR;
const wetNew=(typeof WATER_LEVEL!=='undefined'&&floorNew<WATER_LEVEL+0.3);
if(ny<=floorNew){
if(wetNew||overWater){ playerCar.position.y=WATER_LEVEL+0.6; if(vy<-7||playerSpeed>30){ if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('house'); } } playerSpeed=Math.min(playerSpeed,6); onGround=true; }
else if(vy<-7){ playerCar.position.y=floorNew; playerSpeed*=0.3; if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('house'); } onGround=true; }
else { playerCar.position.y=floorNew; onGround=true; }
} else {
playerCar.position.y=ny;
const ceil=gy+80*(typeof heliAltMult==='function'?heliAltMult():1);
if(playerCar.position.y>ceil){ playerCar.position.y=ceil; }
}
}
try{ window.__wasG245=onGround; }catch(e){} const landed=onGround&&playerSpeed<0.4;
const pitchTgt=onGround?(playerSpeed>Vr*0.85?-0.12:0):(stalled?0.25:Math.max(-0.3,Math.min(0.3,-vy*0.03)));
playerCar.rotation.x=THREE.MathUtils.lerp(playerCar.rotation.x||0,pitchTgt,Math.min(1,4*dt));
playerCar.rotation.z=THREE.MathUtils.lerp(playerCar.rotation.z||0,THREE.MathUtils.clamp(-1*(sL-sR+jx)*0.3,-0.4,0.4),Math.min(1,4*dt));
try{for(const ch of playerCar.children){if(ch.userData){if(ch.userData.rotor){if(playerSpeed>19.6){ch.visible=false;}else{ch.visible=true;if(playerSpeed>0.5||!landed){ch.rotation.y+=dt*(20+playerSpeed*1.2);}}}if(ch.userData.blur&&ch.material){if(playerSpeed>0.5||!landed){ch.visible=true;try{ch.material.opacity=(playerSpeed>19.6)?0.32:0.10+Math.min(0.22,playerSpeed*0.008);}catch(e){}}else{ch.visible=false;}}}}}catch(e){}
try{for(var _cx245=0;_cx245<playerCar.children.length;_cx245++){var _hx245=playerCar.children[_cx245];var _px245=(_hx245&&_hx245.userData)?_hx245.userData.prop:null;if(_px245){if(playerSpeed>0.5||!landed){_px245.rotation.z+=dt*(30+playerSpeed*1.5);}}}}catch(_ex245){}
playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,DIST_MIN_X+3,DIST_MAX_X-3);
playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,DIST_MIN_Z+3,DIST_MAX_Z-3);
if(typeof collisionCooldown!=='undefined'&&collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0){ collisionCooldown=0; } }
}catch(e){}
}
function updateHeli(dt){
    try{
        const fwd=keys.w||keys.W||keys.KeyW||keys.ArrowUp||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y<-0.2);
        const rev=keys.s||keys.S||keys.KeyS||keys.ArrowDown||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y>0.2);
        const sL=(keys.a||keys.A||keys.KeyA||keys.ArrowLeft)?1:0, sR=(keys.d||keys.D||keys.KeyD||keys.ArrowRight)?1:0;
        const jx=(typeof joystickState!=='undefined'&&Math.abs(joystickState.x)>0.15)?joystickState.x:0;
        playerCar.rotation.order='YXZ';playerCar.rotation.y+=(sL-sR+jx)*1.7*dt;/*v105*//*v106*//*v112*/
        const yaw=playerCar.rotation.y;
        const fx=Math.sin(yaw), fz=Math.cos(yaw);
        if(typeof playerSpeed==='undefined') playerSpeed=0;
        if(fwd) playerSpeed=Math.min((typeof progEffTopMps==='function'?progEffTopMps((typeof modelTopSpeed==='function'&&modelTopSpeed(SAVE&&SAVE.inv&&SAVE.inv.curCar))||28):((typeof modelTopSpeed==='function'&&modelTopSpeed(SAVE&&SAVE.inv&&SAVE.inv.curCar))||28)),playerSpeed+14*dt);/*v161*//*v177*/
        else if(rev) playerSpeed=Math.max(0,playerSpeed-20*dt);
        else playerSpeed*=Math.pow(0.5,dt);
        const CLR=heliClearance();
        const x0=playerCar.position.x, z0=playerCar.position.z, y0=playerCar.position.y;
        const gy=getRoadY(x0,z0);
        const landed=!fwd&&playerSpeed<0.4;                       // нет газа и почти остановился -> садимся
        const floorHere=heliFloorAt(x0,z0)+CLR;
        const cruise=gy+2+playerSpeed*1.1;
        const targetY=landed?floorHere:Math.min(gy+80*(typeof heliAltMult==='function'?heliAltMult():1),Math.max(floorHere,cruise))/*v161*/;
        // --- горизонталь: 3D-столкновение со зданиями ---
        const stepX=fx*playerSpeed*dt, stepZ=fz*playerSpeed*dt;
        let nx=x0+stepX, nz=z0+stepZ, hit=false;
        const yb=y0-CLR;
        if(playerSpeed>0.01&&!heliBlockedAt(x0,z0,yb,HELI_R)&&heliBlockedAt(nx,nz,yb,HELI_R)){
            hit=true;
            if(!heliBlockedAt(nx,z0,yb,HELI_R)){ nz=z0; }            // скольжение вдоль стены
            else if(!heliBlockedAt(x0,nz,yb,HELI_R)){ nx=x0; }
            else { nx=x0; nz=z0; }
        }
        playerCar.position.x=nx; playerCar.position.z=nz;
        if(hit){
            if(typeof pedKillMode==='function'&&pedKillMode()){ if((window.__pedHitT||0)<performance.now()){ window.__pedHitT=performance.now()+1000; try{ playerSpeed*=0.5; }catch(e){} } } else if(typeof lowSpeed==='function'&&lowSpeed()){ playerSpeed*=0.8; }/*v190*/                 // тихий контакт (<30 км/ч): без штрафа
            else{ playerSpeed*=0.35; if(collisionCooldown<=0){ collisionCooldown=1.0; addDamage311(DMG311.house,DMGICO311.house); addWanted(1); audioCrash('house'); } }
        }
        // --- вертикаль: ограничение скоростей, посадка на любую поверхность ---
        let dy=(targetY-y0)*Math.min(1,3*dt);
        dy=Math.max(-10*dt,Math.min(12*dt,dy));
        let ny=y0+dy;
        const floorNew=heliFloorAt(nx,nz)+CLR;
        if(ny<floorNew){
            const sink=Math.max(0,(y0-floorNew)/Math.max(dt,1e-3));
            ny=floorNew;
            if(sink*3.6>=30&&collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('house'); } // жёсткая посадка
            if(playerSpeed<3) playerSpeed=0;
        }
        playerCar.position.y=ny;
        playerCar.rotation.x=THREE.MathUtils.lerp(playerCar.rotation.x||0,THREE.MathUtils.clamp(-playerSpeed*0.012,-0.35,0.1),Math.min(1,4*dt));
        playerCar.rotation.z=THREE.MathUtils.lerp(playerCar.rotation.z||0,THREE.MathUtils.clamp(-1*(sL-sR+jx)*0.3,-0.4,0.4)/*v243*/,Math.min(1,4*dt)); // v103: крен правильный
        try{for(const ch of playerCar.children){if(ch.userData){if(ch.userData.rotor){if(playerSpeed>19.6){ch.visible=false;}else{ch.visible=true;if(playerSpeed>0.5||!landed){ch.rotation.y+=dt*(20+playerSpeed*1.2);}}}if(ch.userData.blur&&ch.material){if(playerSpeed>0.5||!landed){ch.visible=true;try{ch.material.opacity=(playerSpeed>19.6)?0.32:0.10+Math.min(0.22,playerSpeed*0.008);}catch(e){}}else{ch.visible=false;}}}}}catch(e){}/*v109*//*v107*/try{for(var _ci243=0;_ci243<playerCar.children.length;_ci243++){var _ch243=playerCar.children[_ci243];var _pp243=(_ch243&&_ch243.userData)?_ch243.userData.prop:null;if(_pp243){if(playerSpeed>0.5||!landed){_pp243.rotation.z+=dt*(30+playerSpeed*1.5);}}}}catch(_e243){}/*v243*/ // v103: винт крутится
        playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,DIST_MIN_X+3,DIST_MAX_X-3);
        playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,DIST_MIN_Z+3,DIST_MAX_Z-3);
        if(typeof collisionCooldown!=='undefined'&&collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
    }catch(e){}
}

/*v104 water: boat+ship low/high, moored spawn, control*/
const BOAT_CFG={boatSpeed:25,shipSpeed:9,boatY:-0.15,shipY:0.8,yachtY:1.2/*v226*/};/*v225*//*v111*//*v113*/
function isWaterCar(m){return m==='boat'||m==='ship'||m==='boatLow'||m==='shipLow';}
function portWaterSpot(){
 try{
  let sx=0,sz=0,n=0;
  if(typeof PORT_POLY!=='undefined'&&PORT_POLY&&PORT_POLY.length){
   for(const p of PORT_POLY){sx+=p[0];sz+=p[1];n++;}
   sx/=n;sz/=n;
  }else{sx=-450;sz=-1700;}
  const cands=[[sx,sz],[sx+120,sz],[sx-120,sz],[sx,sz+120],[sx,sz-120],[sx+250,sz+250],[sx-250,sz-250]];
  for(const q of cands){
   try{
    if(typeof getTerrainY==='function'&&getTerrainY(q[0],q[1])<WATER_LEVEL) return {x:q[0],z:q[1]};
   }catch(e){}
  }
  return {x:sx,z:sz};
 }catch(e){return {x:-450,z:-1700};}
}
function portTeleport(){
 try{
  let sx=0,sz=-1600;
  try{ if(!(getTerrainY(0,-1600)<WATER_LEVEL)){ const _pw=portWaterSpot(); sx=_pw.x; sz=_pw.z; } }catch(e){ try{ const _pw2=portWaterSpot(); sx=_pw2.x; sz=_pw2.z; }catch(e2){} }/*v158*/
  if(typeof playerCar!=='undefined'&&playerCar){
   playerCar.position.x=sx;playerCar.position.z=sz;
   playerCar.position.y=WATER_LEVEL+1.0;
   if(typeof playerSpeed!=='undefined') playerSpeed=0;
  }
 }catch(e){}
}
function updateBoat(dt){
 try{
  const cur=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar)||'boat';
  const ship=(cur==='ship'||cur==='shipLow');
  const top=(typeof modelTopSpeed==='function'&&modelTopSpeed(cur))||(ship?BOAT_CFG.shipSpeed:BOAT_CFG.boatSpeed);/*v161*/
  const rideY=WATER_LEVEL+(ship?BOAT_CFG.shipY:((cur==='yacht')?BOAT_CFG.yachtY:BOAT_CFG.boatY))/*v225*/;
  const fwd=keys.w||keys.W||keys.KeyW||keys.ArrowUp||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y<-0.2);
  const rev=keys.s||keys.S||keys.KeyS||keys.ArrowDown||(typeof joystickActive!=='undefined'&&joystickActive&&joystickState.y>0.2);
  const sL=(keys.a||keys.A||keys.KeyA||keys.ArrowLeft)?1:0, sR=(keys.d||keys.D||keys.KeyD||keys.ArrowRight)?1:0;
  const jx=(typeof joystickState!=='undefined'&&Math.abs(joystickState.x)>0.15)?joystickState.x:0;
  playerCar.rotation.y+=(sL-sR+jx)*1.4*dt;/*v112*/
  const yaw=playerCar.rotation.y, fx=Math.sin(yaw), fz=Math.cos(yaw);
  if(typeof playerSpeed==='undefined') playerSpeed=0;
  if(fwd) playerSpeed=Math.min(top,playerSpeed+10*dt);
  else if(rev) playerSpeed=Math.max(0,playerSpeed-14*dt);
  else playerSpeed*=Math.pow(0.5,dt);
  playerCar.position.x+=fx*playerSpeed*dt;playerCar.position.z+=fz*playerSpeed*dt;
  let gy=0;
  try{gy=getTerrainY(playerCar.position.x,playerCar.position.z);}catch(e){}
  if(gy>WATER_LEVEL+0.4){playerSpeed*=Math.pow(0.1,dt);}
  playerCar.position.y+=(rideY-playerCar.position.y)*Math.min(1,3*dt);
  playerCar.rotation.x=THREE.MathUtils.lerp(playerCar.rotation.x||0,THREE.MathUtils.clamp(-playerSpeed*(ship?0.0012:0.008),-0.2,0.08),Math.min(1,4*dt));/*v290 ship stays level*/
  playerCar.rotation.z=THREE.MathUtils.lerp(playerCar.rotation.z||0,THREE.MathUtils.clamp((sR-sL-jx)*0.2,-0.3,0.3)/*v112*/,Math.min(1,4*dt));
  try{/*v161 water collisions size-aware*/
    const _cur=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'boat';
    const _isShip=(_cur==='ship'||_cur==='shipLow');
    const _yw=playerCar.rotation.y;
    const _fx=Math.sin(_yw),_fz=Math.cos(_yw);
    const _bx=playerCar.position.x,_bz=playerCar.position.z;
    const _phx=_isShip?3.4:1.0,_phz=_isShip?19:2.0;
    const _dtB=(typeof dt!=='undefined')?dt:0.016;
    const _spd=(typeof playerSpeed!=='undefined')?playerSpeed:0;
    const _ox=_bx-_fx*_spd*_dtB,_oz=_bz-_fz*_spd*_dtB;
    const _rel0=_isShip?[[0,0],[_fx*17,_fz*17],[-_fx*17,-_fz*17]]:[[0,0]];
    const _allPts=[];
    for(const _o of _rel0){ _allPts.push([_bx+_o[0],_bz+_o[1]]); _allPts.push([_ox+_o[0],_oz+_o[1]]); }
    let _hit=null;
    const _tryPt=(hx,hz,hr)=>{
      for(const _q of _allPts){ const _dx=hx-_q[0],_dz=hz-_q[1]; if(_dx*_dx+_dz*_dz<hr*hr){ _hit={x:hx,z:hz,r:hr}; return true; } }
      return false;
    };
    try{ for(const _tb of __boatTraffic){ if(!_tb) continue; if(_tryPt(_tb.x,_tb.z,3.0)){ _hit.tb=_tb; break; } } }catch(e){}
    if(!_hit){ try{
      const _cc0=chunkOf(_bx,_bz);
      for(let _ax0=-1;_ax0<=1&&!_hit;_ax0++)for(let _az0=-1;_az0<=1&&!_hit;_az0++){
        for(const _sp of boatSpotsFor(_cc0[0]+_ax0,_cc0[1]+_az0)){ if(_tryPt(_sp.x,_sp.z,3.0)) break; }
      }
    }catch(e){} }
    if(!_hit){ try{
      for(const _ps of __patrolState){
        if(_ps&&isFinite(_ps.x)&&Math.abs(_ps.x)<1e17){ if(_tryPt(_ps.x,_ps.z,3.0)){ _hit.ps=_ps; break; } }
      }
    }catch(e){} }
    if(!_hit){ try{
      const _cc3=chunkOf(_bx,_bz);
      for(let _ax3=-1;_ax3<=1&&!_hit;_ax3++)for(let _az3=-1;_az3<=1&&!_hit;_az3++){
        const _sh3=shipSpotFor(_cc3[0]+_ax3,_cc3[1]+_az3);
        if(_sh3){ const _yw3=shipYawFor(_cc3[0]+_ax3,_cc3[1]+_az3,_sh3);
          for(const _q of _allPts){
            if(shipRectHit(_sh3,_yw3,_q[0],_q[1],1.0,3.4,22,0,0)){ _hit={ship:_sh3,yaw:_yw3}; break; }
          } }
      }
    }catch(e){} }
    if(_hit){
      if(_hit.ship){
        try{
          let _rel=_yw-_hit.yaw; while(_rel>Math.PI)_rel-=Math.PI*2; while(_rel<-Math.PI)_rel+=Math.PI*2;
          const _cr=Math.abs(Math.cos(_rel)),_sr=Math.abs(Math.sin(_rel));
          const _hx=3.4+_phx*_cr+_phz*_sr+1.0,_hz=22+_phx*_sr+_phz*_cr+1.0;
          const _dx=_bx-_hit.ship.x,_dz=_bz-_hit.ship.z;
          const _c=Math.cos(-_hit.yaw),_s=Math.sin(-_hit.yaw);
          const _lx=_dx*_c-_dz*_s,_lz=_dx*_s+_dz*_c;
          const _pxn=_hx-Math.abs(_lx),_pzn=_hz-Math.abs(_lz);
          let _nx,_nz;
          if(_pxn<_pzn){ const _sg=(_lx>=0)?1:-1; _nx=_sg*_hx; _nz=Math.max(-_hz,Math.min(_hz,_lz)); }
          else { const _sg=(_lz>=0)?1:-1; _nz=_sg*_hz; _nx=Math.max(-_hx,Math.min(_hx,_lx)); }
          playerCar.position.x=_hit.ship.x+_nx*_c+_nz*_s;
          playerCar.position.z=_hit.ship.z-_nx*_s+_nz*_c;
        }catch(e){}
      }else{
        try{
          const _dx=_bx-_hit.x,_dz=_bz-_hit.z,_dl=Math.hypot(_dx,_dz)||1;
          const _nx=_dx/_dl,_nz=_dz/_dl;
          const _cy=Math.cos(-_yw),_sy=Math.sin(-_yw);
          const _ex=_phx*Math.abs(_nx*_cy-_nz*_sy)+_phz*Math.abs(_nx*_sy+_nz*_cy)+1.0;
          playerCar.position.x=_hit.x+_nx*(_hit.r+_ex); playerCar.position.z=_hit.z+_nz*(_hit.r+_ex);
          if(_hit.tb){ _hit.tb.x-=_nx*1.0; _hit.tb.z-=_nz*1.0; }
          if(_hit.ps&&_hit.ps.grp){ _hit.ps.x-=_nx*1.0; _hit.ps.z-=_nz*1.0; _hit.ps.grp.position.x=_hit.ps.x; _hit.ps.grp.position.z=_hit.ps.z; }
        }catch(e){}
      }
      if(typeof collisionCooldown!=='undefined'&&collisionCooldown<=0){ collisionCooldown=1.0; playerSpeed*=0.5; try{addDamage311(DMG311.car,DMGICO311.car);}catch(e){} try{addWanted(1);}catch(e){} try{audioCrash('car');}catch(e){} }
    }
  }catch(e){}
  playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,DIST_MIN_X+3,DIST_MAX_X-3);
  playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,DIST_MIN_Z+3,DIST_MAX_Z-3);
  if(typeof collisionCooldown!=='undefined'&&collisionCooldown>0){collisionCooldown-=dt;if(collisionCooldown<0)collisionCooldown=0;}
 }catch(e){}
}
function waterShoreFace(px,pz,fallback){try{for(var _rr=6;_rr<=192;_rr*=2){/*v115*/for(var _a=0;_a<8;_a++){var _dx=Math.cos(_a*0.7853982)*_rr,_dz=Math.sin(_a*0.7853982)*_rr,_t=0;try{_t=getTerrainY(px+_dx,pz+_dz);}catch(e){continue;}if(_t>WATER_LEVEL+0.3)return Math.atan2(_dx,_dz)+Math.PI/2;}};}catch(e){}return fallback;}/*v114*/
/*v156 water decks: universal heli landing + moving patrol*/
const BOAT_DECK_H=1.1;
const SHIP_DECK_H=4.9;
const PATROL_N=3;
let __patrolT=0;
const __patrolState=[];
function patrolCenter(){
    try{const s=portWaterSpot();return {x:s.x,z:s.z};}catch(e){return {x:-450,z:-1700};}
}
function patrolPos(i,t){
    const c=patrolCenter();
    const R=90+i*45;
    const w=(i%2===0)?0.11:-0.08;
    const a=t*w+i*2.094;
    const x=c.x+Math.cos(a)*R;
    const z=c.z+Math.sin(a)*R*0.7;
    const yaw=Math.atan2(-Math.sin(a)*R*w,Math.cos(a)*R*0.7*w);
    return {x:x,z:z,yaw:yaw};
}
function boatSpotsFor(cx,cz){
    const out=[];
    try{
        const x0=DIST_MIN_X+cx*CHUNK_SIZE,z0=DIST_MIN_Z+cz*CHUNK_SIZE;
        const xc=x0+CHUNK_SIZE/2,zc=z0+CHUNK_SIZE/2;
        const probes=[[xc,zc],[x0+12,z0+12],[x0+CHUNK_SIZE-12,z0+12],[x0+12,z0+CHUNK_SIZE-12],[x0+CHUNK_SIZE-12,z0+CHUNK_SIZE-12]];
        const wet=[];
        for(const q of probes){try{if(getTerrainY(q[0],q[1])<WATER_LEVEL)wet.push(q);}catch(e){}}
        if(wet.length<2)return out;
        const h=Math.abs((cx*31+cz*17)|0);
        const nb=2+(h%2);
        for(let i=0;i<nb&&i<wet.length+1;i++){
            const base=wet[i%wet.length];
            const ox=((h>>(i*3))%40)-20,oz=((h>>(i*3+2))%40)-20;
            const px=base[0]+ox,pz=base[1]+oz;
            try{if(getTerrainY(px,pz)>=WATER_LEVEL)continue;}catch(e){continue;}
            out.push({x:px,z:pz});
        }
    }catch(e){}
    return out;
}
function shipSpotFor(cx,cz){
    try{
        const x0=DIST_MIN_X+cx*CHUNK_SIZE,z0=DIST_MIN_Z+cz*CHUNK_SIZE;
        const xc=x0+CHUNK_SIZE/2,zc=z0+CHUNK_SIZE/2;
        let inPort=false;
        try{if(typeof inPortPoly==='function'){inPort=inPortPoly(xc,zc);}}catch(e){}
        if(!inPort)return null;
        const h=Math.abs((cx*31+cz*17)|0);
        if(h%3!==0)return null;
        const px=xc+((h>>5)%60)-30,pz=zc+((h>>7)%60)-30;
        return {x:px,z:pz};
    }catch(e){return null;}
}
function updatePatrolBoats(dt){
    try{
        __patrolT+=dt;
        if(typeof scene==='undefined')return;
        if(typeof carGeos==='undefined')return;
        if(__patrolState.length===0){
            for(let i=0;i<PATROL_N;i++){
                try{
                    const g=carGeos('boatLow');
                    const pm=new THREE.Mesh(g.paint,new THREE.MeshLambertMaterial({color:0xf2f2f2,side:THREE.DoubleSide}));
                    const dm=new THREE.Mesh(g.dark,waterDarkMat);
                    pm.scale.setScalar(0.67);dm.scale.setScalar(0.67);
                    const grp=new THREE.Group();
                    grp.add(pm);grp.add(dm);
                    scene.add(grp);
                    __patrolState.push({grp:grp,x:1e18,z:0,deckY:-1e9});
                }catch(e){}
            }
        }
        for(let i=0;i<__patrolState.length;i++){
            try{
                const st=__patrolState[i];
                const pp=patrolPos(i,__patrolT);
                let ok=true;
                try{if(getTerrainY(pp.x,pp.z)>=WATER_LEVEL&&isFinite(st.x)&&Math.abs(st.x)<1e17)ok=false;}catch(e){}
                if(!ok)continue;
                st.grp.position.set(pp.x,WATER_LEVEL+BOAT_CFG.boatY,pp.z);
                st.grp.rotation.set(0,pp.yaw,0);
                st.x=pp.x;st.z=pp.z;
                st.deckY=WATER_LEVEL+BOAT_CFG.boatY+BOAT_DECK_H;
            }catch(e){}
        }
    }catch(e){}
}
const SHIP_DECK_MAIN=1.5;/*v157*/
const SHIP_DECK_TOP=8.2;/*v157*/
const SHIP_DECK_MID=6.6;/*v158*/
function shipYawFor(cx,cz,sh){
    try{
        const h=Math.abs((cx*31+cz*17)|0);
        return waterShoreFace(sh.x,sh.z,((h>>9)%628)/100);
    }catch(e){return 0;}
}
function shipRectHit(sh,yaw,x,z,r,hx,hz,ox,oz){
    try{
        const dx=x-sh.x,dz=z-sh.z;
        const c=Math.cos(-yaw),s=Math.sin(-yaw);
        const lx=dx*c-dz*s,lz=dx*s+dz*c;
        const ox2=ox||0,oz2=oz||0;
        return Math.abs(lx-ox2)<hx+r&&Math.abs(lz-oz2)<hz+r;
    }catch(e){return false;}
}
function shipWinMat(){/*v158*/
    if(window.__shipWinM) return window.__shipWinM;
    try{ window.__shipWinM=new THREE.MeshBasicMaterial({color:0x9fc8e8,side:THREE.DoubleSide}); }catch(e){ return null; }/*v159*/
    return window.__shipWinM;
}
function shipWinGeo(){/*v158*/
    if(window.__shipWinG) return window.__shipWinG;
    try{
        const B=[[4.5,-52,32],[7.5,-52,8],[5.5,8,32],[10.5,-50,8],[6.0,8,28],[13.5,-50,8],[11.0,18,30],[16.5,-48,6],[19.5,-40,-5]];/*v225*/
        const pos=[];
        for(const bd of B){
            const y0=bd[0]-1.0,y1=bd[0]+1.0,z0=bd[1],z1=bd[2];
            for(const sx of [-9.82,9.82]){/*v160*/
                pos.push(sx,y0,z0, sx,y1,z0, sx,y1,z1, sx,y0,z0, sx,y1,z1, sx,y0,z1);
            }
        }
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        g.computeVertexNormals();
        window.__shipWinG=g; return g;
    }catch(e){ return null; }
}
const WT_N=6;/*v159*/
const __boatTraffic=[];
var moorTaken=new Set(), moorIM=new Map();/*v289 taken statics*/
function waterRandSpot(cx,cz,r0,r1){
    try{
        for(let k=0;k<14;k++){
            const a=Math.random()*Math.PI*2, r=r0+Math.random()*(r1-r0);
            const x=cx+Math.cos(a)*r, z=cz+Math.sin(a)*r;
            let y=0;
            try{ y=getTerrainY(x,z); }catch(e){ continue; }
            if(y<WATER_LEVEL-0.5) return {x,z};
        }
    }catch(e){}
    return null;
}
function updateWaterTraffic(dt){
    try{
        if(typeof scene==='undefined')return;
        if(typeof carGeos==='undefined')return;
        if(__boatTraffic.length===0){
            for(let i=0;i<WT_N+2;i++){
                try{
                    const g=carGeos('boatLow');
                    const police=i>=WT_N;
                    const pm=new THREE.Mesh(g.paint,new THREE.MeshLambertMaterial({color:police?0xffffff:0xf2f2f2,side:THREE.DoubleSide}));
                    const dm=new THREE.Mesh(g.dark,waterDarkMat);
                    pm.scale.setScalar(0.67);dm.scale.setScalar(0.67);
                    const grp=new THREE.Group(); grp.add(pm);grp.add(dm); scene.add(grp);
                    const c=patrolCenter();
                    __boatTraffic.push({grp:grp,police:police,x:c.x,z:c.z,yaw:0,speed:0,state:'moor',waitT:Math.random()*4,tx:c.x,tz:c.z,deckY:WATER_LEVEL+BOAT_CFG.boatY+BOAT_DECK_H});
                }catch(e){}
            }
        }
        let playerOnWater=false,px=0,pz=0;
        try{ playerOnWater=isWaterCar(SAVE&&SAVE.inv&&SAVE.inv.curCar); if(playerCar){px=playerCar.position.x;pz=playerCar.position.z;} }catch(e){}
        let wantLvl=0;
        try{ wantLvl=wanted||0; }catch(e){}
        for(const bb of __boatTraffic){
            try{
                const chase=bb.police&&playerOnWater&&wantLvl>0;
                if(chase){ bb.tx=px; bb.tz=pz; bb.state='chase'; }
                else if(bb.state==='chase'){ bb.state='cruise'; bb.waitT=0; }
                if(bb.state==='moor'){
                    bb.waitT-=dt;
                    bb.speed+=(0-bb.speed)*Math.min(1,2*dt);
                    if(bb.waitT<=0){ const s=waterRandSpot(bb.x,bb.z,60,400); if(s){bb.tx=s.x;bb.tz=s.z;bb.state='cruise';} else bb.waitT=3; }
                }else{
                    const dx=bb.tx-bb.x,dz=bb.tz-bb.z,d=Math.hypot(dx,dz);
                    if(d<6&&!chase){ bb.state='moor'; bb.waitT=4+Math.random()*10; }
                    const wy=Math.atan2(dx,dz);
                    let dy=wy-bb.yaw; while(dy>Math.PI)dy-=Math.PI*2; while(dy<-Math.PI)dy+=Math.PI*2;
                    bb.yaw+=Math.max(-1.2*dt,Math.min(1.2*dt,dy));
                    const top=bb.police?14:10;
                    bb.speed+=((chase?top:(d>30?top*0.7:2))-bb.speed)*Math.min(1,1.5*dt);
                    let nx=bb.x+Math.sin(bb.yaw)*bb.speed*dt, nz=bb.z+Math.cos(bb.yaw)*bb.speed*dt;
                    try{ if(getTerrainY(nx,nz)>WATER_LEVEL-0.3){ bb.yaw+=1.5*dt; nx=bb.x; nz=bb.z; bb.speed*=0.9; } }catch(e){}
                    bb.x=nx; bb.z=nz;
                    if(chase&&d<4){
                        try{ if(typeof playerSpeed!=='undefined'&&playerSpeed<2){ try{ if(typeof progDemoteAtPlayer==='function') progDemoteAtPlayer(true); }catch(e){} gameOver(t('caught')); } }catch(e){}/*v177*/
                    }
                }
                const by=WATER_LEVEL+BOAT_CFG.boatY;
                bb.grp.position.set(bb.x,by,bb.z);
                bb.grp.rotation.set(0,bb.yaw,0);
                bb.deckY=by+BOAT_DECK_H;
            }catch(e){}
        }
    }catch(e){}
}
function* loadChunkWaterParks250(cx,cz){ var x0=DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE, z0=DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE; var group=new THREE.Group(), n=0, ii=0; var parkMat=null, jetMat=null, stoneMat=null;
try{ var WS=[];/*v319 waters off (flat mx+0.12 slabs float over valleys)*/ for(var wi=0;wi<WS.length;wi++){ var w=WS[wi]; if(!w||!w.p||w.p.length<6) continue; var bx0=1e9,bx1=-1e9,bz0=1e9,bz1=-1e9; for(ii=0;ii<w.p.length;ii+=2){ var vx=w.p[ii],vz=w.p[ii+1]; if(vx<bx0)bx0=vx; if(vx>bx1)bx1=vx; if(vz<bz0)bz0=vz; if(vz>bz1)bz1=vz; } if(bx1<x0-40||bx0>x1+40||bz1<z0-40||bz0>z1+40) continue; if((bx1-bx0)*(bz1-bz0)>400000) continue; var mx=-1e9, mnSea=false; for(ii=0;ii<w.p.length;ii+=2){ var ty=0; try{ ty=getTerrainY(w.p[ii],w.p[ii+1]); }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} if(ty>mx)mx=ty; if(ty<WATER_LEVEL+0.3) mnSea=true; } var sy=mnSea?WATER_LEVEL+0.05:mx+0.12; var nn=w.p.length; if(nn>4&&w.p[0]===w.p[nn-2]&&w.p[1]===w.p[nn-1]) nn-=2; if(nn<6) continue; var sh=new THREE.Shape(); sh.moveTo(w.p[0],-w.p[1]); for(ii=2;ii<nn;ii+=2) sh.lineTo(w.p[ii],-w.p[ii+1]); var gg=new THREE.ShapeGeometry(sh); gg.rotateX(-Math.PI/2); var pa=gg.getAttribute('position'); for(ii=0;ii<pa.count;ii++) pa.setY(ii,sy); pa.needsUpdate=true; gg.computeVertexNormals(); var wm=null; try{ wm=sharedWaterMat; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} if(!wm) continue; group.add(new THREE.Mesh(gg,wm)); n++; if((n%6)===0) yield; } }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);}
try{ var PS=[];/*v319 parks off (flat polygons cut roads on slopes; re-enable only with 8m grid + getTerrainY per-vertex)*/ if(!parkMat){ try{ parkMat=new THREE.MeshLambertMaterial({color:0x3c5a34,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}); }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} } for(var pi=0;pi<PS.length;pi++){ var pp=PS[pi]; if(!pp||!pp.p||pp.p.length<6) continue; var cx0=1e9,cx1=-1e9,cz0=1e9,cz1=-1e9; for(ii=0;ii<pp.p.length;ii+=2){ var qx=pp.p[ii],qz=pp.p[ii+1]; if(qx<cx0)cx0=qx; if(qx>cx1)cx1=qx; if(qz<cz0)cz0=qz; if(qz>cz1)cz1=qz; } if(cx1<x0-40||cx0>x1+40||cz1<z0-40||cz0>z1+40) continue; var nn2=pp.p.length; if(nn2>4&&pp.p[0]===pp.p[nn2-2]&&pp.p[1]===pp.p[nn2-1]) nn2-=2; if(nn2<6) continue; var sh2=new THREE.Shape(); sh2.moveTo(pp.p[0],-pp.p[1]); for(ii=2;ii<nn2;ii+=2) sh2.lineTo(pp.p[ii],-pp.p[ii+1]); var gg2=new THREE.ShapeGeometry(sh2); gg2.rotateX(-Math.PI/2); var pa2=gg2.getAttribute('position'); for(ii=0;ii<pa2.count;ii++){ var wx2=pa2.getX(ii),wz2=pa2.getZ(ii); var ty2=0; try{ ty2=getTerrainY(wx2,wz2); }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} pa2.setY(ii,ty2+0.04); } pa2.needsUpdate=true; gg2.computeVertexNormals(); if(parkMat){ group.add(new THREE.Mesh(gg2,parkMat)); n++; } if((n%6)===0) yield; } }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);}
try{ var FS=(typeof OSM_DATA!=='undefined'&&OSM_DATA.fountains)||[]; if(!jetMat){ try{ jetMat=new THREE.MeshBasicMaterial({color:0xdff2ff,transparent:true,opacity:0.7}); }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} } if(!stoneMat){ try{ stoneMat=sidewalkMat; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} } for(var fi=0;fi<FS.length;fi++){ var fx=FS[fi][0],fz=FS[fi][1]; if(fx<x0-20||fx>x1+20||fz<z0-20||fz>z1+20) continue; var fy=0; try{ fy=getTerrainY(fx,fz); }catch(e){ continue; } var skip=false; try{ if(circleHitsBuilding({x:fx,z:fz},2.6)) skip=true; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} try{ if(!skip&&onRails(fx,fz,2.5)) skip=true; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} try{ if(!skip&&typeof isOnRoad==='function'&&isOnRoad(fx,fz)) skip=true; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} if(skip||!stoneMat) continue; var _bigW257=0,_bigL257=0; try{ if(FS[fi].length>=4){ _bigW257=FS[fi][2]; _bigL257=FS[fi][3]; } }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);}
if(_bigW257>0){ try{
 var _ax258=_bigW257/2,_az258=_bigL257/2,_lg258=Math.max(_bigW257,_bigL257),_alongZ258=_bigL257>=_bigW257;/*v258 oval basin, jets along long axis*/
 var _rim258=new THREE.Mesh(new THREE.CylinderGeometry(1,1.07,0.7,28),stoneMat); _rim258.scale.set(_ax258+0.6,1,_az258+0.6); _rim258.position.set(fx,fy+0.35,fz); group.add(_rim258); n++;
 var _wmat262=null; try{ _wmat262=sharedWaterMat||jetMat||stoneMat; }catch(e){ _wmat262=jetMat||stoneMat; }/*v262 blue water*/ var _wtr258=new THREE.Mesh(new THREE.CircleGeometry(1,28),_wmat262); _wtr258.rotation.x=-Math.PI/2; _wtr258.scale.set(_ax258,1,_az258); _wtr258.position.set(fx,fy+0.62,fz); group.add(_wtr258); n++;
 var _sty264=(FS[fi].length>=5)?FS[fi][4]:0; var _round264=(_bigW257===_bigL257);/*v264 fountain styles*/
 if(_sty264===1){ var _rock264=new THREE.Mesh(new THREE.CylinderGeometry(1.1,1.7,2.2,10),stoneMat); _rock264.position.set(fx,fy+1.6,fz); group.add(_rock264); n++; var _red264=new THREE.Mesh(new THREE.ConeGeometry(0.35,0.9,8),new THREE.MeshLambertMaterial({color:0xc02020})); _red264.position.set(fx,fy+3.1,fz); group.add(_red264); n++; for(var _ji264=0;_ji264<6;_ji264++){ var _an264=_ji264/6*Math.PI*2; var _jx264=fx+Math.cos(_an264)*(_ax258-2.5), _jz264=fz+Math.sin(_an264)*(_az258-2.5); if(jetMat){ var _cj264=new THREE.Mesh(new THREE.ConeGeometry(0.28,0.9,6),jetMat); _cj264.position.set(_jx264,fy+1.4,_jz264); group.add(_cj264); n++; } } }
 else if(_round264){ var _col264=new THREE.Mesh(new THREE.CylinderGeometry(0.4,0.55,2.6,10),stoneMat); _col264.position.set(fx,fy+1.8,fz); group.add(_col264); n++; var _bw264=new THREE.Mesh(new THREE.CylinderGeometry(1.3,0.7,0.5,12),stoneMat); _bw264.position.set(fx,fy+3.2,fz); group.add(_bw264); n++; if(jetMat){ var _dp264=new THREE.Mesh(new THREE.SphereGeometry(0.35,8,6),jetMat); _dp264.position.set(fx,fy+4.0,fz); group.add(_dp264); n++; } var _nr264=Math.max(4,Math.min(8,Math.floor(_lg258/4))); for(var _jr264=0;_jr264<_nr264;_jr264++){ var _ar264=_jr264/_nr264*Math.PI*2; var _jx264=fx+Math.cos(_ar264)*(_ax258-3), _jz264=fz+Math.sin(_ar264)*(_az258-3); if(jetMat){ var _cn264=new THREE.Mesh(new THREE.ConeGeometry(0.45,2.2,8),jetMat); _cn264.position.set(_jx264,fy+2.8,_jz264); group.add(_cn264); n++; var _dr264=new THREE.Mesh(new THREE.SphereGeometry(0.28,8,6),jetMat); _dr264.position.set(_jx264,fy+4.1,_jz264); group.add(_dr264); n++; } } if(_lg258>=24){ for(var _kr264=0;_kr264<6;_kr264++){ var _br264=_kr264/6*Math.PI*2; var _kx264=fx+Math.cos(_br264)*(_ax258-3)*0.55, _kz264=fz+Math.sin(_br264)*(_az258-3)*0.55; if(jetMat){ var _ck264=new THREE.Mesh(new THREE.ConeGeometry(0.4,2.0,8),jetMat); _ck264.position.set(_kx264,fy+2.6,_kz264); group.add(_ck264); n++; } } } }
 else { var _lat264=Math.max(1.2,Math.min(_ax258,_az258)*0.15); var _per264=Math.max(3,Math.floor(_lg258/8)); for(var _ri264=0;_ri264<2;_ri264++){ for(var _ji264=0;_ji264<_per264;_ji264++){ var _off264=-_lg258/2+2.5+((_lg258-5)/Math.max(1,_per264-1))*(_ji264+(_ri264?0.5:0)); if(_off264>_lg258/2-2.5) continue; var _jx264=_alongZ258?fx+_lat264*(_ri264?1:-1):fx+_off264; var _jz264=_alongZ258?fz+_off264:fz+_lat264*(_ri264?1:-1); var _cl264=new THREE.Mesh(new THREE.CylinderGeometry(0.25,0.35,1.2,8),stoneMat); _cl264.position.set(_jx264,fy+1.2,_jz264); group.add(_cl264); n++; if(jetMat){ var _cn264=new THREE.Mesh(new THREE.ConeGeometry(0.5,2.4,8),jetMat); _cn264.position.set(_jx264,fy+3.0,_jz264); group.add(_cn264); n++; var _dr264=new THREE.Mesh(new THREE.SphereGeometry(0.3,8,6),jetMat); _dr264.position.set(_jx264,fy+4.4,_jz264); group.add(_dr264); n++; } } } }
}catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} continue; }/*v257 big fountains*/ var mk250=function(geo,mat,by){ try{ var m=new THREE.Mesh(geo,mat); m.position.set(fx,by,fz); group.add(m); n++; }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);} }; mk250(new THREE.CylinderGeometry(2.3,2.5,0.5,12),stoneMat,fy+0.25); if(jetMat){ var wg250=new THREE.CircleGeometry(1.95,16); wg250.rotateX(-Math.PI/2); mk250(wg250,jetMat,fy+0.52); } mk250(new THREE.CylinderGeometry(0.22,0.32,1.5,8),stoneMat,fy+1.25); mk250(new THREE.CylinderGeometry(0.9,0.55,0.35,10),stoneMat,fy+2.1); if(jetMat){ mk250(new THREE.ConeGeometry(0.45,2.0,8),jetMat,fy+3.2); mk250(new THREE.SphereGeometry(0.28,8,6),jetMat,fy+4.3); } if((n%12)===0) yield; } }catch(e){console.error('[LAYER-ERR]','waterParks',e.message);}
if(!group.children.length) return null; return group; }
function mooredBoatsNear(px,pz){/*v280 deterministic statics for boarding (mirrors loadChunkBoats math)*/ try{ var out=[]; var cc=chunkOf(px,pz); for(var ax=-1;ax<=1;ax++)for(var az=-1;az<=1;az++){ var cx=cc[0]+ax,cz=cc[1]+az; try{ var x0=DIST_MIN_X+cx*CHUNK_SIZE,z0=DIST_MIN_Z+cz*CHUNK_SIZE; var xc=x0+CHUNK_SIZE/2,zc=z0+CHUNK_SIZE/2; var probes=[[xc,zc],[x0+12,z0+12],[x0+CHUNK_SIZE-12,z0+12],[x0+12,z0+CHUNK_SIZE-12],[x0+CHUNK_SIZE-12,z0+CHUNK_SIZE-12]]; var wet=[]; for(var qi=0;qi<probes.length;qi++){ try{ if(getTerrainY(probes[qi][0],probes[qi][1])<WATER_LEVEL) wet.push(probes[qi]); }catch(e){} } if(wet.length>=2&&typeof MODELS!=='undefined'&&MODELS.cars&&MODELS.cars.boatLow){ var h=Math.abs((cx*31+cz*17)|0); var nb=2+(h%2); var _ii289=0; for(var i=0;i<nb&&i<wet.length+1;i++){ var base=wet[i%wet.length]; var ox=((h>>(i*3))%40)-20,oz=((h>>(i*3+2))%40)-20; var sx=base[0]+ox,sz=base[1]+oz; try{ if(getTerrainY(sx,sz)>=WATER_LEVEL) continue; }catch(e){ continue; } var _fc289=0; try{ _fc289=waterShoreFace(sx,sz,((h>>(i*4))%628)/100); }catch(e){} out.push({model:'boat',x:sx,z:sz,y:WATER_LEVEL+((typeof BOAT_CFG!=='undefined')?BOAT_CFG.boatY:-0.15),ck:chunkKeyOf(cx,cz),ii:(_ii289++),face:_fc289});/*v289*/ } } var inPort=false; try{ if(typeof inPortPoly==='function'){ inPort=inPortPoly(xc,zc); } }catch(e){} if(wet.length>=2&&inPort&&typeof MODELS!=='undefined'&&MODELS.cars&&MODELS.cars.shipLow){ var h2=Math.abs((cx*31+cz*17)|0); if(h2%3===0){ var _fs289=0; try{ _fs289=waterShoreFace(xc+((h2>>5)%60)-30,zc+((h2>>7)%60)-30,((h2>>9)%628)/100); }catch(e){} out.push({model:'ship',x:xc+((h2>>5)%60)-30,z:zc+((h2>>7)%60)-30,y:WATER_LEVEL+((typeof BOAT_CFG!=='undefined')?BOAT_CFG.shipY:0.8),ck:chunkKeyOf(cx,cz),ii:-1,face:_fs289});/*v289*/ } } }catch(e){} } return out; }catch(e){ return []; } }
function hideMoorStatic(ts){ try{ if(!ts) return false; var key=ts.ck+':'+(ts.ship?'ship':ts.ii); try{ if(typeof moorTaken!=='undefined') moorTaken.add(key); }catch(e){} var R=null; try{ if(typeof moorIM!=='undefined') R=moorIM.get(ts.ck); }catch(e){} if(!R) return true; if(ts.ship){ try{ if(R.p1) R.p1.visible=false; }catch(e){} try{ if(R.d1) R.d1.visible=false; }catch(e){} return true; } if(!R.pIM||!(ts.ii>=0)) return false; var Z=null; try{ Z=new THREE.Matrix4().makeScale(0,0,0); }catch(e){ return false; } try{ R.pIM.setMatrixAt(ts.ii,Z); R.pIM.instanceMatrix.needsUpdate=true; }catch(e){} try{ R.dIM.setMatrixAt(ts.ii,Z); R.dIM.instanceMatrix.needsUpdate=true; }catch(e){} return true; }catch(e){ return false; } }
function restoreMoorStatic(){ try{ var ts=null; try{ ts=window.__takenStatic; }catch(e){} window.__takenStatic=null; if(!ts) return false; try{ if(typeof moorTaken!=='undefined') moorTaken.delete(ts.ck+':'+(ts.ship?'ship':ts.ii)); }catch(e){} var R=null; try{ if(typeof moorIM!=='undefined') R=moorIM.get(ts.ck); }catch(e){} if(!R) return true; if(ts.ship){ try{ if(R.p1) R.p1.visible=true; }catch(e){} try{ if(R.d1) R.d1.visible=true; }catch(e){} return true; } if(!R.pIM||!(ts.ii>=0)) return false; var M=null; try{ M=new THREE.Matrix4(); var P=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(0.67,0.67,0.67); var bx=ts.x,bz=ts.z,bf=(typeof ts.face==='number'?ts.face:0); var by=0; try{ by=WATER_LEVEL+BOAT_CFG.boatY; }catch(e){ try{ by=WATER_LEVEL-0.15; }catch(_e){ return false; } } E.set(0,bf,0);Q.setFromEuler(E);P.set(bx,by,bz);M.compose(P,Q,S); }catch(e){ return false; } try{ R.pIM.setMatrixAt(ts.ii,M); R.pIM.instanceMatrix.needsUpdate=true; }catch(e){} try{ R.dIM.setMatrixAt(ts.ii,M); R.dIM.instanceMatrix.needsUpdate=true; }catch(e){} return true; }catch(e){ return false; } }
function loadChunkBoats(cx,cz){
 try{
  const x0=DIST_MIN_X+cx*CHUNK_SIZE, z0=DIST_MIN_Z+cz*CHUNK_SIZE;
  const xc=x0+CHUNK_SIZE/2, zc=z0+CHUNK_SIZE/2;
  const probes=[[xc,zc],[x0+12,z0+12],[x0+CHUNK_SIZE-12,z0+12],[x0+12,z0+CHUNK_SIZE-12],[x0+CHUNK_SIZE-12,z0+CHUNK_SIZE-12]];
  const wet=[];
  for(const q of probes){try{if(getTerrainY(q[0],q[1])<WATER_LEVEL)wet.push(q);}catch(e){console.error('[LAYER-ERR]','boats',e.message);}}
  if(wet.length<2) return null;
  if(typeof MODELS==='undefined'||!MODELS.cars||!MODELS.cars.boatLow) return null;
  const group=new THREE.Group();
  const h=Math.abs((cx*31+cz*17)|0);
  const nb=2+(h%2);
  const spots=[];
  for(let i=0;i<nb&&i<wet.length+1;i++){
   const base=wet[i%wet.length];
   const ox=((h>>(i*3))%40)-20, oz=((h>>(i*3+2))%40)-20;
   const px=base[0]+ox, pz=base[1]+oz;
   try{if(getTerrainY(px,pz)>=WATER_LEVEL)continue;}catch(e){continue;}
   spots.push({x:px,z:pz,face:waterShoreFace(px,pz,((h>>(i*4))%628)/100)});
  }
  if(spots.length){
   try{
    const g=carGeos('boatLow');
    const pIM=makeInstanced(g.paint,new THREE.MeshLambertMaterial({color:0xf2f2f2,side:THREE.DoubleSide}),spots.length);
    const dIM=makeInstanced(g.dark,waterDarkMat,spots.length);
    pIM.frustumCulled=false;dIM.frustumCulled=false;
    const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(0.67,0.67,0.67);
    spots.forEach((s,i)=>{
     E.set(0,s.face,0);Q.setFromEuler(E);P.set(s.x,WATER_LEVEL+BOAT_CFG.boatY,s.z);M.compose(P,Q,S);
     pIM.setMatrixAt(i,M);dIM.setMatrixAt(i,M);
    });
    pIM.instanceMatrix.needsUpdate=true;dIM.instanceMatrix.needsUpdate=true;
    try{ if(typeof moorIM!=='undefined'){ var _ckb289=chunkKeyOf(cx,cz); moorIM.set(_ckb289,{pIM:pIM,dIM:dIM}); if(typeof moorTaken!=='undefined'){ for(var _hi289=0;_hi289<spots.length;_hi289++){ if(moorTaken.has(_ckb289+':'+_hi289)){ var _zm289=new THREE.Matrix4().makeScale(0,0,0); try{ pIM.setMatrixAt(_hi289,_zm289); }catch(e){console.error('[LAYER-ERR]','boats',e.message);} try{ dIM.setMatrixAt(_hi289,_zm289); }catch(e){console.error('[LAYER-ERR]','boats',e.message);} } } pIM.instanceMatrix.needsUpdate=true; dIM.instanceMatrix.needsUpdate=true; } } }catch(e){console.error('[LAYER-ERR]','boats',e.message);}/*v289*/ group.add(pIM);group.add(dIM);
   }catch(e){console.error('[LAYER-ERR]','boats',e.message);}
  }
  let inPort=false;
  try{if(typeof inPortPoly==='function'){inPort=inPortPoly(xc,zc);}}catch(e){console.error('[LAYER-ERR]','boats',e.message);}
  if(inPort&&MODELS.cars.shipLow&&(h%3===0)){
   try{
    const g2=carGeos('shipLow');
    const px=xc+((h>>5)%60)-30, pz=zc+((h>>7)%60)-30;
    const p1=new THREE.Mesh(g2.paint,new THREE.MeshLambertMaterial({color:0xd8d8d8,side:THREE.DoubleSide}));
    const d1=new THREE.Mesh(g2.dark,waterDarkMat);
    p1.scale.setScalar(0.35);d1.scale.setScalar(0.35);/*v111*/
    try{ const _wg2=shipWinGeo(); if(_wg2){ const _wm2=new THREE.Mesh(_wg2,shipWinMat()); p1.add(_wm2); } }catch(e){console.error('[LAYER-ERR]','boats',e.message);}/*v158*/
    p1.position.set(px,WATER_LEVEL+BOAT_CFG.shipY,pz);
    d1.position.set(px,WATER_LEVEL+BOAT_CFG.shipY,pz);
    p1.rotation.y=waterShoreFace(px,pz,((h>>9)%628)/100);d1.rotation.y=p1.rotation.y;/*v114*/
    try{ if(typeof moorIM!=='undefined'){ var _ckb289s=chunkKeyOf(cx,cz); moorIM.set(_ckb289s,{p1:p1,d1:d1}); if(typeof moorTaken!=='undefined'&&moorTaken.has(_ckb289s+':ship')){ p1.visible=false; d1.visible=false; } } }catch(e){console.error('[LAYER-ERR]','boats',e.message);}/*v289*/ group.add(p1);group.add(d1);
   }catch(e){console.error('[LAYER-ERR]','boats',e.message);}
  }
  return group.children.length?group:null;
 }catch(e){return null;}
}
/* P9: РЕЛЬСОВАЯ СЕТЬ.
   Проблемы старой схемы: (1) линии OSM склеивались «жадно» в цепочки с допуском 8 м, а на каждом свободном конце (в данных 71 разорванная
   компонента трамвайной сети, 165 свободных концов) вагон разворачивался и ехал назад по ТОЙ ЖЕ колее; (2) ехали по оси одной из двух
   параллельных колей в обе стороны, то есть половину пути — против правостороннего движения; (3) поезда ходили туда-обратно по одной
   линии между её концами. Новая схема: узлы (концы линий, допуск 12 м) -> направленные рёбра. Для каждой линии ищется параллельный
   «близнец» (вторая колея 1.5–8 м сбоку): разрешено только то направление, при котором близнец остаётся СЛЕВА (правая колея).
   Одиночные пути разрешены в обе стороны. На узле берём ребро с наименьшим поворотом; тупик с близнецом — разворот на встречную колею. */
function buildRailNet(rawLines,opt){
    opt=opt||{}; const TOL=opt.tol||12, MINLEN=opt.minLen||20;
    const lines=[];
    rawLines.forEach((f,li)=>{
        const pts=[]; for(let q=0;q<f.length;q+=2) pts.push([f[q],f[q+1]]);
        if(pts.length<2) return;
        let L=0; for(let i=1;i<pts.length;i++) L+=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);
        if(L<MINLEN) return;
        lines.push({li,pts,L,fwd:true,bwd:true,twin:'none'});
    });
    // --- ресэмплинг (шаг ~4 м) и хэш для поиска параллельных соседей ---
    const CELL=10, hash=new Map(), hk=(x,z)=>Math.floor(x/CELL)*100003+Math.floor(z/CELL);
    lines.forEach((ln,id)=>{
        ln.rs=[]; let carry=0;
        for(let i=1;i<ln.pts.length;i++){
            const a=ln.pts[i-1], b=ln.pts[i], dx=b[0]-a[0], dz=b[1]-a[1], l=Math.hypot(dx,dz)||1e-6, tx=dx/l, tz=dz/l;
            for(let s=carry;s<l;s+=4){ const q={x:a[0]+tx*s,z:a[1]+tz*s,tx,tz,id}; ln.rs.push(q); const k=hk(q.x,q.z); let arr=hash.get(k); if(!arr){ arr=[]; hash.set(k,arr); } arr.push(q); }
            carry=((l-carry)%4+4)%4; if(carry>=4) carry=0;
        }
    });
    for(const ln of lines){
        let R=0,Lc=0,n=0;
        for(let i=0;i<ln.rs.length;i+=5){
            const p=ln.rs[i]; n++;
            let best=null, bd=1e9;
            const cx=Math.floor(p.x/CELL), cz=Math.floor(p.z/CELL);
            for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
                const arr=hash.get((cx+ax)*100003+(cz+az)); if(!arr) continue;
                for(const q of arr){
                    if(q.id===p.id) continue;
                    const d=Math.hypot(q.x-p.x,q.z-p.z); if(d<1.5||d>8||d>=bd) continue;
                    if(Math.abs(q.tx*p.tx+q.tz*p.tz)<0.9) continue;
                    bd=d; best=q;
                }
            }
            if(best){ const side=(best.x-p.x)*(-p.tz)+(best.z-p.z)*p.tx; if(side>0) R++; else Lc++; }
        }
        // колея определена, если параллельный сосед найден хотя бы на 15% длины (и не менее 3 точек); сторону решает большинство точек
        if(n>0&&(R+Lc)>=Math.max(3,0.15*n)){
            if(Lc>R){ ln.bwd=false; ln.twin='left'; } else { ln.fwd=false; ln.twin='right'; }   // близнец слева -> это правая колея для движения «вперёд»
        }
    }
    // --- направленные рёбра ---
    const edges=[];
    for(const ln of lines){
        if(ln.fwd) edges.push({line:ln,dir:1,pts:ln.pts,L:ln.L});
        if(ln.bwd) edges.push({line:ln,dir:-1,pts:ln.pts.slice().reverse(),L:ln.L});
    }
    // --- узлы: кластеры концов (допуск TOL) ---
    const nodes=[], nh=new Map(), nk=(x,z)=>Math.floor(x/TOL)*100003+Math.floor(z/TOL);
    const nodeAt=(p)=>{
        const cx=Math.floor(p[0]/TOL), cz=Math.floor(p[1]/TOL);
        for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
            const arr=nh.get((cx+ax)*100003+(cz+az)); if(!arr) continue;
            for(const nd of arr){ if(Math.hypot(nd.x-p[0],nd.z-p[1])<=TOL) return nd; }
        }
        const nd={x:p[0],z:p[1],out:[],id:nodes.length}; nodes.push(nd);
        const k=nk(p[0],p[1]); let arr=nh.get(k); if(!arr){ arr=[]; nh.set(k,arr); } arr.push(nd); return nd;
    };
    for(const e of edges){
        const n=e.pts.length, a=e.pts[0], b=e.pts[1], c=e.pts[n-2], d=e.pts[n-1];
        let l1=Math.hypot(b[0]-a[0],b[1]-a[1])||1, l2=Math.hypot(d[0]-c[0],d[1]-c[1])||1;
        e.sT=[(b[0]-a[0])/l1,(b[1]-a[1])/l1]; e.eT=[(d[0]-c[0])/l2,(d[1]-c[1])/l2];
        e.sN=nodeAt(a); e.eN=nodeAt(d); e.sN.out.push(e);
    }
    return {lines,edges,nodes};
}
/*@XINLINE:tram_routes*/
function tramRunLeg(flat){
  const fl=[]; for(let q=0;q<flat.length;q+=2) fl.push(flat[q],flat[q+1]);
  const cm=[0]; let tt=0;
  for(let q=1;q<fl.length/2;q++){ tt+=Math.hypot(fl[q*2]-fl[(q-1)*2],fl[q*2+1]-fl[(q-1)*2+1]); cm.push(tt); }
  return {flat:fl,cum:cm,total:tt,loop:false};
}
var __tramRunsCache=null;
const TRAM_STOPS={'1':{s1:[195.4,623.0,1091.2,1685.8,2208.2,2674.3,3031.3,3427.4,4103.6,4405.8,5022.6,5922.9,6499.0,6968.1,7842.3,8053.2,8293.0,8904.8,9330.1,9671.0,10086.5,10526.6,10941.8,11739.6,12088.2,12425.9,12923.1,13455.7],s2:[0.0,807.8,1154.4,1497.5,2306.3,2715.2,3185.6,3626.1,3976.5,4361.4,4963.9,5186.8,5564.6,6270.5,6744.1,7323.9,8329.1,8884.0,9194.8,9843.6,10636.7,11109.6,11588.8,12184.3,12646.5,13094.1]},'5':{s1:[0.0,155.8,634.6,1067.7,1434.7,1965.7,2424.4,2839.5,3205.1,3759.7,4224.6,4749.4,5048.9,5410.8,5750.7,6323.3,6705.1,7020.6,7449.3,8495.7],s2:[0.0,660.2,1099.1,1518.6,1873.3,2222.1,2711.7,3093.8,3420.8,3769.6,4309.8,4752.2,5335.2,5650.1,6102.6,6558.6,7157.9,7532.0,7883.9,8352.2,8773.8]},'7':{s1:[0.0,337.0,764.6,1232.8,1827.4,2349.8,2815.9,3172.9,3569.0,4245.1,4547.4,5164.1,6064.5,6640.6,7109.7,7983.9,8194.7,8434.6,9046.4,9471.6,9812.6,10228.1,10668.2,11083.4,11881.2,12229.8,12567.4,13064.7,13359.3,14048.5,14396.6,14848.3,15365.4,15810.2,16076.7,16395.5,16743.8,17387.3,17658.9,18316.1,18845.5,19693.3,19963.1,20488.2,20852.9,21363.3,21846.1,22301.5,23079.5,23435.6,23875.3,24255.2,24677.5,25013.2,25253.2,25600.6,26020.1,26369.9,26601.2,26862.9,27479.5,27904.8,28355.0,28663.4,28874.8],s2:[7.2,167.4,468.2,976.3,1344.9,1965.3,2232.6,2443.8,2804.0,3229.1,3540.8,3757.8,4104.0,4550.3,4961.1,5361.3,5895.1,6367.7,6723.9,6948.6,7333.5,7922.9,8814.3,9135.6,9996.9,10901.6,11390.8,11896.6,12227.8,12558.6,12924.9,13317.1,13765.3,14231.5,14650.3,15163.2,16055.5,16402.1,16745.2,17554.0,17962.9,18433.3,18873.8,19224.2,19609.1,20211.6,20434.6,20812.3,21518.2,21991.8,22571.6,23576.8,24131.8,24442.5,25091.4,25486.4,25884.4,26357.3,26836.5,27432.0,27894.2,28341.8,28718.8]},'10':{s1:[0.0,266.5,585.3,933.6,1577.1,2102.0,2631.3,3543.5,4062.7,4417.4,4840.0,5243.3,5773.4,6280.0,6770.0,7184.7,7493.2,7837.1],s2:[0.0,93.7,405.1,731.1,1102.5,1711.4,2446.7,2684.9,3083.9,3511.4,4053.5,4951.2,5856.0,6345.1,6851.0,7182.2,7513.0,7879.2]},'12':{s1:[0.0,386.3,661.3,1017.1,1384.3,1813.8,2011.7,2343.0,2673.7,3040.0,3432.2,3880.5,4346.7,4765.4,5278.3,5594.1,6259.2,6756.0,7272.1,7645.9,8088.3,8346.8,8570.4,8932.9,9406.0,9751.1],s2:[0.0,317.7,619.5,877.3,1807.9,2250.7,2699.6,3448.0,4269.6,4617.7,5069.4,5586.5,6031.3,6297.8,6616.6,6964.9,7187.6,7650.8,7957.6,8344.0,8626.0,8969.6]},'13':{s1:[0.0,384.6,793.8,1520.7,1931.5,2331.7,2865.5,3338.1,3694.3,3919.0,4303.9,4893.3,5784.8,6106.1,6967.3,7868.8],s2:[0.0,676.3,1205.6,2053.5,2323.2,2848.3,3213.0,3723.4,4206.3,4661.7,5439.6,5795.8,6235.5,6689.8,7350.7,7736.5,8249.0]},'15':{s1:[0.0,386.3,661.3,1017.1,1384.3,1813.8,2011.7,2343.0,2673.7,3227.4,3507.1,3855.5,4244.9,4686.4,5062.3,5453.4,5888.7,6331.1,6589.6,6813.1,7175.7,7648.8,7993.9],s2:[0.0,317.7,619.5,877.3,1552.1,2244.4,2546.5,2928.3,3459.7,3708.1,4237.2,4503.8,4822.6,5170.8,5393.6,5856.8,6163.6,6550.0,6831.9,7175.5]},'17':{s1:[0.0,619.6,1492.6,1828.5,2170.6,2530.4,2927.2,3565.4,4105.3,4434.8,4849.6,5351.9,5704.0,6387.4,6883.9],s2:[0.0,300.3,1255.5,1506.5,1930.9,2380.4,2722.7,3173.0,3890.4,4296.5,4629.6,4889.9,5632.0,6196.2,6863.6]},'20':{s1:[0.0,883.0,1494.6,1966.9,2426.1,2705.0,3211.2,3883.5,4775.8,5282.6,5675.6,6048.1,6571.4,7281.9],s2:[0.0,424.9,972.1,1352.0,1748.2,2217.4,3104.3,3790.3,4322.6,4578.4,5030.6,5542.7,6054.5,6613.1,6897.4]},'21':{s1:[0.0,529.6,935.7,1453.9,1981.1,2599.8,2985.5,3386.7,3750.7,3969.2,4683.5],s2:[0.0,360.2,665.2,1023.8,1350.2,1754.6,2323.2,2869.0,3488.6,3787.3,4338.0]},'26':{s1:[0.0,676.3,1205.6,2053.5,2323.2,2848.3,3213.0,3723.4,4206.3,4661.7,5439.6,5795.8,6235.5,6615.3,7037.6,7373.3,7613.3,7960.7,8380.3,8730.0,8961.3,9223.0,9839.7,10265.0,10715.1,11023.6,11235.0],s2:[0.0,160.2,461.0,969.2,1337.7,1958.2,2225.4,2436.6,2796.8,3221.9,3533.6,3750.6,4096.9,4543.1,4953.9,5354.1,5887.9,6360.6,6716.7,6941.4,7326.3,7915.7,8807.2,9128.5,9989.7,10891.3]},'27':{s1:[0.0,407.8,762.9,1854.3,2175.1],s2:[176.7,597.7,1622.9,1903.3,2429.2]},'28':{s1:[0.0,380.4,822.3,1361.3,1716.7,2342.1,2721.2,3252.3,3710.9,4126.0,4491.6,4942.9,5552.5],s2:[0.0,352.3,638.4,1154.4,1469.3,1921.7,2377.8,2977.0,3329.9,3907.0,4267.9,4809.9,5275.0,5520.1]}};
function tramRuns(){
  if(__tramRunsCache) return __tramRunsCache;
  __tramRunsCache=[];
  for(const R of TRAM_ROUTES){
    const l1=tramRunLeg(R.d1), l2=tramRunLeg(R.d2);
    if(l1.total>100&&l2.total>100){ l1.stopS=((TRAM_STOPS[R.n]||{}).s1||null); l2.stopS=((TRAM_STOPS[R.n]||{}).s2||null); __tramRunsCache.push({num:R.n,legs:[l1,l2]}); }
  }
  return __tramRunsCache;
}
/*v172 explicit GPT routes terminus-to-terminus, r27 clipped, r13 labels from geometry, r15d2 way order fixed*/
function tramWalkRails(fx,fz,ux,uz,tx,tz,maxLen){
  try{
    var wg=window.__railWalkG;
    if(!wg){
      wg={cell:60,map:new Map(),flats:[]};
      for(const _f0 of RAIL_DATA.tram){ const _df=[]; for(var _q=0;_q<_f0.length-2;_q+=2){ var _ax=_f0[_q],_az=_f0[_q+1],_bx=_f0[_q+2],_bz=_f0[_q+3]; var _L=Math.hypot(_bx-_ax,_bz-_az); var _st=Math.max(1,Math.ceil(_L/20)); for(var _s=0;_s<_st;_s++){ _df.push(_ax+(_bx-_ax)*_s/_st,_az+(_bz-_az)*_s/_st); } } _df.push(_f0[_f0.length-2],_f0[_f0.length-1]); wg.flats.push(_df); }
      for(var li=0;li<wg.flats.length;li++){ var f=wg.flats[li]; for(var q=0;q<f.length;q+=2){ var k=Math.floor(f[q]/60)*100003+Math.floor(f[q+1]/60); var a=wg.map.get(k); if(!a){a=[];wg.map.set(k,a);} a.push(li,q); } }
      window.__railWalkG=wg;
    }
    var ul=Math.hypot(ux,uz)||1; ux/=ul; uz/=ul;
    let px=fx,pz=fz,dx=ux,dz=uz,total=0,path=[[fx,fz]],guard=0,prevKey=null;
    const seek=(x,z)=>{
      let best=null;
      const cx=Math.floor(x/60),cz=Math.floor(z/60);
      for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
        const arr=wg.map.get((cx+ax)*100003+(cz+az)); if(!arr) continue;
        for(let i=0;i<arr.length;i+=2){
          const vx=wg.flats[arr[i]][arr[i+1]],vz=wg.flats[arr[i]][arr[i+1]+1];
          const ox=vx-x,oz=vz-z,dd=Math.hypot(ox,oz);
          if(dd>30||dd<0.5) continue;
          const key=arr[i]+':'+arr[i+1];
          if(key===prevKey) continue;
          const al=(ox*dx+oz*dz)/(dd||1);
          const sc=dd-30*al;
          if(sc<28&&(!best||sc<best[0])) best=[sc,vx,vz,key];
        }
      }
      return best;
    };
    while(guard++<4000){
      if(Math.hypot(tx-px,tz-pz)<15){ path.push([tx,tz]); var fl=[]; for(const pp of path){ fl.push(pp[0],pp[1]); } return fl; }
      const c=seek(px,pz);
      if(!c) return null;
      const nx=c[1],nz=c[2];
      const sl=Math.hypot(nx-px,nz-pz)||1;
      dx=(nx-px)/sl; dz=(nz-pz)/sl;
      total+=sl;
      if(total>(maxLen||900)) return null;
      const lp=path[path.length-1];
      if(Math.hypot(nx-lp[0],nz-lp[1])>=0.5) path.push([nx,nz]);
      prevKey=c[3]; px=nx; pz=nz;
    }
    return null;
  }catch(e){ return null; }
}
function tramConn(net,fx,fz,ux,uz,tx,tz){
  try{
    var r=null;
    try{ r=tramLoopConn(net,fx,fz,tx,tz); }catch(e){}
    if(r&&r.length) return r;
    return tramWalkRails(fx,fz,ux,uz,tx,tz,900);
  }catch(e){ return null; }
}/*v174 follow rendered rails into the loop, BFS first*/
function tramLoopConn(net,fx,fz,tx,tz){
  try{
    var bestA=null,bdA=1e18,bestB=null,bdB=1e18;
    for(const nd of net.nodes){
      var da=Math.hypot(nd.x-fx,nd.z-fz);
      if(da<bdA){bdA=da;bestA=nd;}
      var db=Math.hypot(nd.x-tx,nd.z-tz);
      if(db<bdB){bdB=db;bestB=nd;}
    }
    if(!bestA||!bestB||bdA>40||bdB>40) return null;
    var dist=new Map(),prN=new Map(),prE=new Map(),q=[bestA];
    dist.set(bestA,0);
    var found=null,gd=0;
    while(q.length&&gd++<20000){
      var cur=q.shift();
      if(cur===bestB){ found=cur; break; }
      var cd=dist.get(cur);
      if(cd>600) continue;
      var outs=[];
      try{ outs=cur.out||[]; }catch(e){}
      for(const e of outs){
        var nl=cd+((e&&e.L)||20);
        if(nl>600) continue;
        var nn=null;
        try{ nn=e.eN; }catch(_){}
        if(!nn) continue;
        if(!dist.has(nn)||nl<dist.get(nn)-1e-6){ dist.set(nn,nl); prN.set(nn,cur); prE.set(nn,e); q.push(nn); }
      }
    }
    if(!found) return null;
    var path=[],nd2=found,g2=0;
    while(nd2&&g2++<500){ var ee=prE.get(nd2); if(!ee) break; path.push(ee); nd2=prN.get(nd2); if(nd2===bestA) break; }
    path=path.reverse();
    if(!path.length) return [];
    var rr=null;
    try{ rr=railRouteFromEdges(path,false); }catch(e){ return null; }
    if(!rr||!rr.flat||rr.total>600) return null;
    return rr.flat;
  }catch(e){ return null; }
}
function tramLoopFor(gr,net){
  try{
    const A=gr.legs[0], B=gr.legs[1];
    const a0=[A.flat[0],A.flat[1]], a1=[A.flat[A.flat.length-2],A.flat[A.flat.length-1]];
    const b0=[B.flat[0],B.flat[1]], b1=[B.flat[B.flat.length-2],B.flat[B.flat.length-1]];
    const gB=Math.hypot(b0[0]-a1[0],b0[1]-a1[1]), gA=Math.hypot(a0[0]-b1[0],a0[1]-b1[1]);
    let cB=null,cA=null;
    const _tAx=A.flat[A.flat.length-2]-A.flat[A.flat.length-4], _tAz=A.flat[A.flat.length-1]-A.flat[A.flat.length-3];
    const _tBx=B.flat[B.flat.length-2]-B.flat[B.flat.length-4], _tBz=B.flat[B.flat.length-1]-B.flat[B.flat.length-3];
    try{ cB=tramConn(net,a1[0],a1[1],_tAx,_tAz,b0[0],b0[1]); }catch(e){}
    try{ cA=tramConn(net,b1[0],b1[1],_tBx,_tBz,a0[0],a0[1]); }catch(e){}
    if((cB===null&&gB>25)||(cA===null&&gA>25)) return null;
    const flat=[];
    const push=(f,skipFirst)=>{ for(let q=(skipFirst?2:0);q<f.length;q+=2){ if(flat.length>=2){ const lx=flat[flat.length-2],lz=flat[flat.length-1]; if(Math.hypot(f[q]-lx,f[q+1]-lz)<0.05) continue; } flat.push(f[q],f[q+1]); } };
    push(A.flat,false);
    flat.push(a1[0],a1[1]);
    const idxB=flat.length/2-1;
    if(cB&&cB.length) push(cB,true);
    flat.push(b0[0],b0[1]);
    const idxB2=flat.length/2-1;
    push(B.flat,false);
    flat.push(b1[0],b1[1]);
    if(cA&&cA.length) push(cA,true);
    flat.push(a0[0],a0[1]);
    const cm=[0]; let tt=0;
    for(let q=1;q<flat.length/2;q++){ tt+=Math.hypot(flat[q*2]-flat[(q-1)*2],flat[q*2+1]-flat[(q-1)*2+1]); cm.push(tt); }
    const sB=(idxB>=0&&idxB<cm.length)?cm[idxB]:0;
    let off2=tt; if(idxB2>=0&&idxB2<cm.length) off2=cm[idxB2];
    const _s1=(A.stopS||[]), _s2=(B.stopS||[]);
    const _ss=_s1.concat(_s2.map(s=>Math.round((s+off2)*10)/10));
    return {flat:flat,cum:cm,total:tt,loop:true,dwellS:[sB],stopS:_ss};
  }catch(e){ return null; }
}/*v173 physical loop turnaround following rails, dwell 8s at termini*/
function railNextEdge(net,e){
    const cands=e.eN.out.filter(c=>!(c.line===e.line&&c.dir===-e.dir));
    let best=null, bs=-9;
    for(const c of cands){ const dot=e.eT[0]*c.sT[0]+e.eT[1]*c.sT[1]; if(dot>=0.2&&dot>bs){ bs=dot; best=c; } }   // поворот не круче ~78°
    if(best) return best;
    for(const c of cands){ if(c.line===e.line) continue; const dot=e.eT[0]*c.sT[0]+e.eT[1]*c.sT[1]; if(dot>bs){ bs=dot; best=c; } }   // тупик с близнецом: разворот на встречную колею
    if(best) return best;
    for(const c of e.eN.out){ if(c.line===e.line&&c.dir===-e.dir) return c; }                                              // одиночный путь: разворот на той же колее
    return null;
}
function railRouteFromEdges(list,close){
    const flat=[]; let last=null;
    for(const e of list){
        for(const p of e.pts){ if(last&&Math.hypot(p[0]-last[0],p[1]-last[1])<0.05) continue; flat.push(p[0],p[1]); last=p; }
    }
    if(close&&flat.length>=4&&Math.hypot(flat[0]-last[0],flat[1]-last[1])>0.05) flat.push(flat[0],flat[1]);
    const cum=[0]; let total=0;
    for(let i=1;i<flat.length/2;i++){ total+=Math.hypot(flat[i*2]-flat[(i-1)*2],flat[i*2+1]-flat[(i-1)*2+1]); cum.push(total); }
    return {flat,cum,total,loop:!!close};
}
function railCycles(net,minTotal){
    const visited=new Set(), cycles=[], tails=[];
    const order=net.edges.slice().sort((a,b)=>b.L-a.L);
    for(const e0 of order){
        if(visited.has(e0)) continue;
        const idx=new Map(), path=[]; let e=e0;
        while(e&&!idx.has(e)&&!visited.has(e)){ idx.set(e,path.length); path.push(e); e=railNextEdge(net,e); }
        let cyc=null;
        if(e&&idx.has(e)) cyc=path.slice(idx.get(e));
        for(const p of path) visited.add(p);
        if(cyc){ let tot=0; for(const c of cyc) tot+=c.L; if(tot>=minTotal) cycles.push(cyc); }
        else if(path.length) tails.push(path);
    }
    return {cycles,tails};
}
function railNexts(net,e){                      // все допустимые продолжения: прямые (поворот <=78°), иначе встречная колея
    const out=[]; const cands=e.eN.out.filter(c=>!(c.line===e.line&&c.dir===-e.dir));
    for(const c of cands){ const dot=e.eT[0]*c.sT[0]+e.eT[1]*c.sT[1]; if(dot>=0.2) out.push(c); }
    if(out.length) return out;
    for(const c of cands){ if(c.line!==e.line) out.push(c); }                      // тупик с близнецом
    if(out.length) return out;
    for(const c of e.eN.out){ if(c.line===e.line&&c.dir===-e.dir) out.push(c); }   // одиночный путь
    return out;
}
function railCycleThrough(net,e0,maxLen){        // кратчайший замкнутый маршрут через ребро e0 (Дейкстра по рёбрам)
    const dist=new Map(), prev=new Map(); const heap=[[e0.L,e0]]; dist.set(e0,e0.L);
    const startKey=e0; let found=null;
    while(heap.length){
        heap.sort((a,b)=>a[0]-b[0]); const [dd,e]=heap.shift();
        if(dd>dist.get(e)+1e-6) continue; if(dd>maxLen) break;
        for(const c of railNexts(net,e)){
            if(c===startKey){ found=e; heap.length=0; break; }
            const nd=dd+c.L; if(nd>maxLen) continue;
            if(!dist.has(c)||nd<dist.get(c)-1e-6){ dist.set(c,nd); prev.set(c,e); heap.push([nd,c]); }
        }
    }
    if(!found) return null;
    const path=[]; let e=found; while(e){ path.push(e); if(e===e0) break; e=prev.get(e); }
    return path.reverse();
}
function railCoverCycles(net,minTotal,maxLen,maxRoutes){
    const covered=new Set(), routes=[];
    const order=net.edges.slice().sort((a,b)=>b.L-a.L);
    for(const e0 of order){
        if(covered.has(e0)) continue;
        if(routes.length>=maxRoutes) break;
        const cyc=railCycleThrough(net,e0,maxLen);
        if(!cyc){ covered.add(e0); continue; }
        let tot=0; for(const c of cyc) tot+=c.L;
        for(const c of cyc) covered.add(c);
        if(tot>=minTotal) routes.push(cyc);
    }
    return routes;
}
/* P9: ПАРАМЕТРЫ рельсового парка — меняются здесь, логика от них не зависит */
const RAIL_PARAMS={
    TRAM_TARGET_COUNT:372,       // желаемое число трамвайных вагонов (в v152 было 372; реальное число = min(цель, лимиты ниже))
    TRAM_MIN_SPACING_M:120,      // минимальный интервал между вагонами на одном маршруте, м
    TRAM_MAX_PER_ROUTE:12,       // не больше вагонов на один маршрут
    TRAM_MIN_ROUTE_M:300,        // короче — маршрут не создаётся
    TRAM_COVER_MAX_ROUTES:60,    // сколько дополнительных замкнутых маршрутов строить через рёбра вне «прямых» циклов
    TRAM_COVER_MAX_LEN_M:40000,  // максимальная длина такого маршрута, м
    NET_JOIN_TOL_M:12,           // допуск склейки концов линий в узел сети, м
    TRAM_MIN_LINE_M:40,          // линии короче игнорируются (трамвай)
    TRAIN_MIN_LINE_M:60,         // то же для железной дороги
    TRAIN_MAX_LOOP_M:60000       // поиск замкнутого маршрута поезда не длиннее, м
};
function dedupTramFlats(flats){/*v158*/
    try{
        const order=flats.map((f,i)=>({i,L:railLen(f)})).sort((a,b)=>b.L-a.L);
        const hash=new Map();
        const pts=(f)=>{ const o=[]; for(let q=0;q<f.length;q+=2) o.push([f[q],f[q+1]]); return o; };
        const kept=[];
        for(const o of order){
            const f=flats[o.i];
            const P0=pts(f);
            const per={};
            for(const p of P0){
                const cx=Math.floor(p[0]/1.5),cz=Math.floor(p[1]/1.5);
                const seen={};
                for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
                    const arr=hash.get((cx+ax)+':'+(cz+az)); if(!arr) continue;
                    for(const q of arr){ const dx=q[0]-p[0],dz=q[1]-p[1]; if(dx*dx+dz*dz<2.25&&!seen[q[2]]){ seen[q[2]]=1; per[q[2]]=(per[q[2]]||0)+1; } }
                }
            }
            let dup=false;
            for(const k in per){ if(per[k]>=P0.length*0.5){ dup=true; break; } }
            if(dup){ continue; }
            kept.push(o.i);
            for(const p of P0){
                const k=Math.floor(p[0]/1.5)+':'+Math.floor(p[1]/1.5); let arr=hash.get(k); if(!arr){arr=[];hash.set(k,arr);} arr.push([p[0],p[1],o.i]);
            }
        }
        kept.sort((a,b)=>a-b);
        return kept.map(i=>flats[i]);
    }catch(e){ return flats; }
}
function buildTramSpots(spots){
    const P=RAIL_PARAMS;
    const tramFlats=dedupTramFlats(RAIL_DATA.tram);/*v158*/
    try{/*v159 connectors+bridges*/
        const _ke=[];
        for(const _f of tramFlats){ const _n=_f.length; if(_n>=4){ _ke.push([_f[0],_f[1]]); _ke.push([_f[_n-2],_f[_n-1]]); } }
        const _kenear=(x,z,r)=>{ for(const _e of _ke){ const _dx=_e[0]-x,_dz=_e[1]-z; if(_dx*_dx+_dz*_dz<r*r) return true; } return false; };
        for(const _f of RAIL_DATA.tram){
            if(tramFlats.indexOf(_f)>=0) continue;
            const _L=railLen(_f); if(_L<12||_L>=P.TRAM_MIN_LINE_M) continue;
            const _n=_f.length;
            if(_kenear(_f[0],_f[1],15)&&_kenear(_f[_n-2],_f[_n-1],15)){ tramFlats.push(_f); _ke.push([_f[0],_f[1]]); _ke.push([_f[_n-2],_f[_n-1]]); }
        }
        const _ends=[];
        for(const _f of tramFlats){
            const _n=_f.length; if(_n<4) continue;
            const _dux=_f[2]-_f[0],_duz=_f[3]-_f[1],_ul=Math.hypot(_dux,_duz)||1;
            const _dvx=_f[_n-2]-_f[_n-4],_dvz=_f[_n-1]-_f[_n-3],_vl=Math.hypot(_dvx,_dvz)||1;
            _ends.push({x:_f[0],z:_f[1],tx:-_dux/_ul,tz:-_duz/_ul});
            _ends.push({x:_f[_n-2],z:_f[_n-1],tx:_dvx/_vl,tz:_dvz/_vl});
        }
        const _dead=(e)=>{
            for(const o of _ends){ if(o===e) continue; const _dx=o.x-e.x,_dz=o.z-e.z; if(_dx*_dx+_dz*_dz<144) return false; }
            return true;
        };
        const _usedB=new Set();
        let _nb=0;
        for(let _a=0;_a<_ends.length&&_nb<40;_a++){
            if(_usedB.has(_a)||!_dead(_ends[_a])) continue;
            const A=_ends[_a];
            let _bi=-1,_bd=1e18;
            for(let _b=0;_b<_ends.length;_b++){
                if(_b===_a||_usedB.has(_b)||!_dead(_ends[_b])) continue;
                const B=_ends[_b];
                const _dx=B.x-A.x,_dz=B.z-A.z;
                const _d=Math.hypot(_dx,_dz);
                if(_d<8||_d>30) continue;
                if((A.tx*_dx+A.tz*_dz)/_d<0.42) continue;
                if((B.tx*(-_dx)+B.tz*(-_dz))/_d<0.42) continue;
                if(_d<_bd){ _bd=_d; _bi=_b; }
            }
            if(_bi<0) continue;
            const B=_ends[_bi];
            let _ok=true;
            for(const _t of [0.25,0.5,0.75]){
                const _qx=A.x+(B.x-A.x)*_t,_qz=A.z+(B.z-A.z)*_t;
                try{ if(circleHitsBuilding({x:_qx,z:_qz},2.5)){ _ok=false; break; } }catch(e){}
            }
            if(!_ok) continue;
            const _h=Math.max(4,Math.min(12,_bd*0.33));
            const _c1x=A.x+A.tx*_h,_c1z=A.z+A.tz*_h,_c2x=B.x+B.tx*_h,_c2z=B.z+B.tz*_h;
            const _bf=[];
            for(let _s=0;_s<=8;_s++){
                const _t=_s/8,_u=1-_t;
                _bf.push(_u*_u*_u*A.x+3*_u*_u*_t*_c1x+3*_u*_t*_t*_c2x+_t*_t*_t*B.x);
                _bf.push(_u*_u*_u*A.z+3*_u*_u*_t*_c1z+3*_u*_t*_t*_c2z+_t*_t*_t*B.z);
            }
            tramFlats.push(_bf); RAIL_DATA.tram.push(_bf); window.__tramBridges=(window.__tramBridges||0)+1;
            _usedB.add(_a); _usedB.add(_bi); _nb++;
        }
    }catch(e){}
    const net=buildRailNet(tramFlats,{tol:P.NET_JOIN_TOL_M,minLen:P.TRAM_MIN_LINE_M});
    const cy=railCycles(net,P.TRAM_MIN_ROUTE_M);
    const cover=railCoverCycles(net,P.TRAM_MIN_ROUTE_M,P.TRAM_COVER_MAX_LEN_M,P.TRAM_COVER_MAX_ROUTES);
    const routes=[]; let sumT=0;
    for(const cyc of cy.cycles.concat(cover)){ const route=railRouteFromEdges(cyc,true); if(route.total>=P.TRAM_MIN_ROUTE_M){ routes.push(route); sumT+=route.total; } }
    if(!routes.length){ try{ window.__tramFallback=1; for(const f of tramFlats){ if(railLen(f)<300) continue; const fl=[]; for(let q=0;q<f.length;q+=2) fl.push(f[q],f[q+1]); const cm=[0]; let tt=0; for(let q=1;q<fl.length/2;q++){ tt+=Math.hypot(fl[q*2]-fl[(q-1)*2],fl[q*2+1]-fl[(q-1)*2+1]); cm.push(tt); } const rt={flat:fl,cum:cm,total:tt,loop:false}; if(rt.total>=300) routes.push(rt); } }catch(e){} }
    try{/*v158 DISABLED*/if(false){
        const _cell=new Set();
        for(const _r of routes){
            const _fl=_r.flat;
            for(let _i=0;_i<_fl.length;_i+=2){ _cell.add(Math.floor(_fl[_i]/30)+':'+Math.floor(_fl[_i+1]/30)); }
        }
        const _cov=(x,z)=>{
            const _cx=Math.floor(x/30),_cz=Math.floor(z/30);
            for(let _a=-1;_a<=1;_a++)for(let _b=-1;_b<=1;_b++){ if(_cell.has((_cx+_a)+':'+(_cz+_b))) return true; }
            return false;
        };
        for(const _f of RAIL_DATA.tram){
            if(railLen(_f)<P.TRAM_MIN_ROUTE_M) continue;
            const _N=_f.length>>1;
            let _anyCov=false;
            for(const _qi of [_N>>2,_N>>1,(3*_N)>>2]){ if(_cov(_f[_qi*2],_f[_qi*2+1])){_anyCov=true;break;} }
            if(_anyCov) continue;
            const _fl=[]; for(let _qq=0;_qq<_f.length;_qq+=2) _fl.push(_f[_qq],_f[_qq+1]);
            const _cm=[0]; let _tt=0;
            for(let _qq=1;_qq<_fl.length/2;_qq++){ _tt+=Math.hypot(_fl[_qq*2]-_fl[(_qq-1)*2],_fl[_qq*2+1]-_fl[(_qq-1)*2+1]); _cm.push(_tt); }
            const _rt={flat:_fl,cum:_cm,total:_tt,loop:false};
            if(_rt.total>=P.TRAM_MIN_ROUTE_M){ _rt.orphan=true; routes.push(_rt); sumT+=_tt; }
        }
    }}catch(e){}
    try{/*v160 DISABLED*/if(false){
        const _wn=buildRailNet(tramFlats,{tol:P.NET_JOIN_TOL_M,minLen:P.TRAM_MIN_LINE_M});
        const _wc=new Set();
        for(const _r of routes){
            const _fl=_r.flat;
            for(let _i=0;_i<_fl.length;_i+=2){ _wc.add(Math.floor(_fl[_i]/30)+':'+Math.floor(_fl[_i+1]/30)); }
        }
        const _wcov=(x,z)=>{
            const _cx=Math.floor(x/30),_cz=Math.floor(z/30);
            for(let _a=-1;_a<=1;_a++)for(let _b=-1;_b<=1;_b++){ if(_wc.has((_cx+_a)+':'+(_cz+_b))) return true; }
            return false;
        };
        const _wedgeCov=(e)=>{
            const _n=e.pts.length;
            const _ps=[e.pts[0],e.pts[_n>>1],e.pts[_n-1]];
            for(const _p of _ps){ if(_wcov(_p[0],_p[1])) return true; }
            return false;
        };
        const _wused=new Set();
        const _wrev=new Map();
        for(const _e of _wn.edges){ if(!_wrev.has(_e)){ const _rv=_wn.edges.find(_x=>_x.line===_e.line&&_x.dir===-_e.dir); _wrev.set(_e,_rv||null); if(_rv) _wrev.set(_rv,_e); } }
        const _wadd=(rt,ln)=>{
            rt.loop=true; rt.orphan=true; rt._wln=ln;
            routes.push(rt);
            for(let _i=0;_i<rt.flat.length;_i+=2){ _wc.add(Math.floor(rt.flat[_i]/30)+':'+Math.floor(rt.flat[_i+1]/30)); }
        };
        for(const _ln of _wn.lines){
            const _f=tramFlats[_ln.li];
            if(!_f||railLen(_f)<P.TRAM_MIN_ROUTE_M) continue;
            for(const _e0 of _wn.edges.filter(_e=>_e.line===_ln)){
                if(_wused.has(_e0)) continue;
                if(_wedgeCov(_e0)){ continue; }/*v158 no-mark*/
                if(_ln.fwd&&_ln.bwd){
                    let _s0=false;
                    for(const _r of routes){ if(_r._wln===_ln){ _s0=true; break; } }
                    if(_s0) continue;
                }
                const _path=[_e0];
                const _vis=new Set([_e0]);
                _wused.add(_e0);
                const _rv0=_wrev.get(_e0); if(_rv0) _wused.add(_rv0);
                let _tot=_e0.L,_e=railNextEdge(_wn,_e0),_gd=0;
                while(_e&&!_vis.has(_e)&&_tot<12000&&_gd++<400){
                    if(_wedgeCov(_e)) break;
                    _vis.add(_e); _wused.add(_e); _path.push(_e); _tot+=_e.L;
                    const _rv1=_wrev.get(_e); if(_rv1) _wused.add(_rv1);
                    _e=railNextEdge(_wn,_e);
                }
                let _rf=railRouteFromEdges(_path,false);
                if(_rf.total<P.TRAM_MIN_ROUTE_M) continue;
                const _nl=_rf.flat.length;
                const _cl=Math.hypot(_rf.flat[0]-_rf.flat[_nl-2],_rf.flat[1]-_rf.flat[_nl-1])<40;
                const _rt=railRouteFromEdges(_path,_cl);
                _rt.closedLoop=_cl;
                let _mir=true;
                for(let _k=0;_k<_path.length;_k++){
                    const _a=_path[_k],_bb=_path[_path.length-1-_k];
                    if(!(_a.line===_bb.line&&_a.dir===-_bb.dir)){ _mir=false; break; }
                }
                _rt.mirrored=_mir;
                _wadd(_rt,_ln);
            }
        }
        const _unc=[];
        const _hx=new Map();
        const _hxk=(x,z)=>Math.floor(x/10)+':'+Math.floor(z/10);
        for(const _r of routes){ const _fl=_r.flat; for(let _i=0;_i<_fl.length;_i+=2){ const _k=_hxk(_fl[_i],_fl[_i+1]); let _a=_hx.get(_k); if(!_a){_a=[];_hx.set(_k,_a);} _a.push([_fl[_i],_fl[_i+1]]); } }
        const _xcov=(x,z)=>{
            const _cx=Math.floor(x/10),_cz=Math.floor(z/10);
            for(let _a=-3;_a<=3;_a++)for(let _b=-3;_b<=3;_b++){
                const _arr=_hx.get((_cx+_a)+':'+(_cz+_b)); if(!_arr) continue;
                for(const _p of _arr){ const _dx=_p[0]-x,_dz=_p[1]-z; if(_dx*_dx+_dz*_dz<900) return true; }
            }
            return false;
        };
        for(const _ln of _wn.lines){
            const _f=tramFlats[_ln.li];
            if(!_f||railLen(_f)<P.TRAM_MIN_ROUTE_M) continue;
            const _N=_f.length>>1;
            let _ok=true;
            for(const _qi of [_N>>2,_N>>1,(3*_N)>>2]){ if(!_xcov(_f[_qi*2],_f[_qi*2+1])){ _ok=false; break; } }
            if(!_ok) _unc.push(_ln);
        }
        const _done=new Set();
        for(const _ln of _unc){
            if(_done.has(_ln)) continue;
            _done.add(_ln);
            let _sv=false;/*v158 noskip-complementary*/
            let _p2g=0;
            while(_p2g++<8){
            let _e0=null;
            for(const _ce of _wn.edges){ if(_ce.line===_ln&&!_wused.has(_ce)){ _e0=_ce; break; } }
            if(!_e0) break;
            _wused.add(_e0);
            const _rv0=_wrev.get(_e0); if(_rv0) _wused.add(_rv0);
            const _path=[_e0];
            const _vis=new Set([_e0]);
            let _tot=_e0.L,_e=railNextEdge(_wn,_e0),_gd=0;
            while(_e&&!_vis.has(_e)&&_e.line===_ln&&!_wused.has(_e)&&_tot<12000&&_gd++<400){
                _vis.add(_e); _wused.add(_e); const _rv1=_wrev.get(_e); if(_rv1) _wused.add(_rv1); _path.push(_e); _tot+=_e.L;
                _e=railNextEdge(_wn,_e);
            }
            let _rf=railRouteFromEdges(_path,false);
            if(_rf.total<P.TRAM_MIN_ROUTE_M) continue;
            const _nl=_rf.flat.length;
            const _cl=Math.hypot(_rf.flat[0]-_rf.flat[_nl-2],_rf.flat[1]-_rf.flat[_nl-1])<40;
            const _rt=railRouteFromEdges(_path,_cl);
            _rt.closedLoop=_cl; _rt.single1=true;
            _wadd(_rt,_ln);
            }
        }
    }}catch(e){}
    try{/*v160 orphan v2*/
        const _on=buildRailNet(tramFlats,{tol:P.NET_JOIN_TOL_M,minLen:P.TRAM_MIN_LINE_M});
        const _oc=new Set();
        for(const _r of routes){ const _fl=_r.flat; for(let _i=0;_i<_fl.length;_i+=2){ _oc.add(Math.floor(_fl[_i]/30)+':'+Math.floor(_fl[_i+1]/30)); } }
        const _ocov=(x,z)=>{ const _cx=Math.floor(x/30),_cz=Math.floor(z/30); for(let _a=-1;_a<=1;_a++)for(let _b=-1;_b<=1;_b++){ if(_oc.has((_cx+_a)+':'+(_cz+_b))) return true; } return false; };
        const _oecov=(e)=>{ const _n=e.pts.length; const _ps=[e.pts[0],e.pts[_n>>1],e.pts[_n-1]]; for(const _p of _ps){ if(_ocov(_p[0],_p[1])) return true; } return false; };
        const _oused=new Set();
        const _orev=new Map();
        for(const _e of _on.edges){ if(!_orev.has(_e)){ const _rv=_on.edges.find(_x=>_x.line===_e.line&&_x.dir===-_e.dir); _orev.set(_e,_rv||null); if(_rv) _orev.set(_rv,_e); } }
        const _oadd=(rt,ln)=>{ rt.loop=true; rt.orphan=true; rt._wln=ln; routes.push(rt); for(let _i=0;_i<rt.flat.length;_i+=2){ _oc.add(Math.floor(rt.flat[_i]/30)+':'+Math.floor(rt.flat[_i+1]/30)); } };
        const _omark=(e,rm)=>{ if(rm){ _oused.delete(e); const _rv=_orev.get(e); if(_rv) _oused.delete(_rv); } else { _oused.add(e); const _rv=_orev.get(e); if(_rv) _oused.add(_rv); } };
        for(const _ln of _on.lines){
            const _f=tramFlats[_ln.li];
            if(!_f||railLen(_f)<P.TRAM_MIN_ROUTE_M) continue;
            for(const _e0 of _on.edges.filter(_e=>_e.line===_ln)){
                if(_oused.has(_e0)) continue;
                if(_oecov(_e0)){ continue; }/*v160 no-mark*/
                if(_ln.fwd&&_ln.bwd){ let _s0=false; for(const _r of routes){ if(_r._wln===_ln){ _s0=true; break; } } if(_s0) continue; }
                const _path=[_e0];
                const _vis=new Set([_e0]);
                const _mk=[_e0]; const _rv0=_orev.get(_e0); if(_rv0) _mk.push(_rv0);
                for(const _me of _mk) _omark(_me,false);
                let _tot=_e0.L,_e=railNextEdge(_on,_e0),_gd=0,_trunc=false,_cap=false;
                while(_e&&!_vis.has(_e)&&_tot<12000&&_gd++<400){
                    if(_tot+_e.L>12000){ _cap=true; break; }
                    if(_oecov(_e)){ _trunc=true; break; }
                    _vis.add(_e); _path.push(_e); _tot+=_e.L;
                    _omark(_e,false);
                    _e=railNextEdge(_on,_e);
                }
                if(_trunc||_cap){ for(const _me of _mk) _omark(_me,true); for(const _pe of _path){ _omark(_pe,true); } continue; }
                let _rf=railRouteFromEdges(_path,false);
                if(_rf.total<P.TRAM_MIN_ROUTE_M) continue;
                const _nl=_rf.flat.length;
                const _cl=Math.hypot(_rf.flat[0]-_rf.flat[_nl-2],_rf.flat[1]-_rf.flat[_nl-1])<40;
                const _rt=railRouteFromEdges(_path,_cl);
                _rt.closedLoop=_cl;
                let _mir=true;
                for(let _k=0;_k<_path.length;_k++){ const _a=_path[_k],_bb=_path[_path.length-1-_k]; if(!(_a.line===_bb.line&&_a.dir===-_bb.dir)){ _mir=false; break; } }
                _rt.mirrored=_mir;
                _oadd(_rt,_ln);
            }
        }
        const _unc=[];
        const _hx=new Map();
        const _hxk=(x,z)=>Math.floor(x/10)+':'+Math.floor(z/10);
        for(const _r of routes){ const _fl=_r.flat; for(let _i=0;_i<_fl.length;_i+=2){ const _k=_hxk(_fl[_i],_fl[_i+1]); let _a=_hx.get(_k); if(!_a){_a=[];_hx.set(_k,_a);} _a.push([_fl[_i],_fl[_i+1]]); } }
        const _xcov=(x,z)=>{
            const _cx=Math.floor(x/10),_cz=Math.floor(z/10);
            for(let _a=-3;_a<=3;_a++)for(let _b=-3;_b<=3;_b++){
                const _arr=_hx.get((_cx+_a)+':'+(_cz+_b)); if(!_arr) continue;
                for(const _p of _arr){ const _dx=_p[0]-x,_dz=_p[1]-z; if(_dx*_dx+_dz*_dz<900) return true; }
            }
            return false;
        };
        for(const _ln of _on.lines){
            const _f=tramFlats[_ln.li];
            if(!_f||railLen(_f)<P.TRAM_MIN_ROUTE_M) continue;
            const _N=_f.length>>1;
            let _ok=true;
            for(const _qi of [_N>>2,_N>>1,(3*_N)>>2]){ if(!_xcov(_f[_qi*2],_f[_qi*2+1])){ _ok=false; break; } }
            if(!_ok) _unc.push(_ln);
        }
        const _done=new Set();
        for(const _ln of _unc){
            if(_done.has(_ln)) continue;
            _done.add(_ln);
            let _p2g=0;
            while(_p2g++<8){
            let _e0=null;
            for(const _ce of _on.edges){ if(_ce.line===_ln&&!_oused.has(_ce)){ _e0=_ce; break; } }
            if(!_e0) break;
            _oused.add(_e0);
            const _rv0=_orev.get(_e0); if(_rv0) _oused.add(_rv0);
            const _path=[_e0];
            const _vis=new Set([_e0]);
            let _tot=_e0.L,_e=railNextEdge(_on,_e0),_gd=0;
            while(_e&&!_vis.has(_e)&&_e.line===_ln&&!_oused.has(_e)&&_tot<12000&&_gd++<400){
                _vis.add(_e); _oused.add(_e); const _rv1=_orev.get(_e); if(_rv1) _oused.add(_rv1); _path.push(_e); _tot+=_e.L;
                _e=railNextEdge(_on,_e);
            }
            let _rf=railRouteFromEdges(_path,false);
            if(_rf.total<P.TRAM_MIN_ROUTE_M) continue;
            const _nl=_rf.flat.length;
            const _cl=Math.hypot(_rf.flat[0]-_rf.flat[_nl-2],_rf.flat[1]-_rf.flat[_nl-1])<40;
            const _rt=railRouteFromEdges(_path,_cl);
            _rt.closedLoop=_cl; _rt.single1=true;
            _oadd(_rt,_ln);
            }
        }
    }catch(e){}
    let nTrams=0;
    var _gptSum=0; try{ for(const _gr0 of tramRuns()){ _gptSum+=_gr0.legs[0].total+_gr0.legs[1].total; } }catch(e){}
    for(const gr of tramRuns()){
        const _rl=Math.min(gr.legs[0].total,gr.legs[1].total);
        let n=Math.round(P.TRAM_TARGET_COUNT*_rl*2/Math.max(1,_gptSum));
        n=Math.max(1,Math.min(P.TRAM_MAX_PER_ROUTE,n,Math.floor(_rl/P.TRAM_MIN_SPACING_M)));
        let _loop=null; try{ _loop=tramLoopFor(gr,net); }catch(e){}
        if(_loop&&_loop.total>1000){
            for(let k=0;k<n;k++){ spots.push({route:_loop,s:(k+0.5)*_loop.total/n,dir:1,tramNum:gr.num,tramLegs:gr.legs,leg:0,tramDwellS:_loop.dwellS}); nTrams++; }
        } else {
        const _n1=Math.ceil(n/2), _n2=n-_n1;
        for(let k=0;k<_n1;k++){ spots.push({route:gr.legs[0],s:(k+0.5)*gr.legs[0].total/_n1,dir:1,tramNum:gr.num,tramLegs:gr.legs,leg:0}); nTrams++; }
        for(let k=0;k<_n2;k++){ spots.push({route:gr.legs[1],s:(k+0.5)*gr.legs[1].total/_n2,dir:1,tramNum:gr.num,tramLegs:gr.legs,leg:1}); nTrams++; }
        }
    }/*v173 physical loops with dwell, legs fallback*/
    try{ window.__tramNet={lines:net.lines.length,edges:net.edges.length,nodes:net.nodes.length,cycles:cy.cycles.length,tails:cy.tails.length,routes:routes.length,trams:nTrams,
         twinLines:net.lines.filter(l=>l.twin!=='none').length,cycleKm:+(cy.cycles.reduce((a,c)=>a+c.reduce((x,e)=>x+e.L,0),0)/1000).toFixed(1),routeKm:+(sumT/1000).toFixed(1)}; }catch(e){}
}
let __railNetCache=null;
function railRouteNet(i){                      // маршрут поезда: идём по сети от линии i до замыкания круга или тупика (до 30 км)
    if(!__railNetCache) __railNetCache=buildRailNet(RAIL_DATA.rail,{tol:RAIL_PARAMS.NET_JOIN_TOL_M,minLen:RAIL_PARAMS.TRAIN_MIN_LINE_M});
    const net=__railNetCache;
    const ln=net.lines.find(l=>l.li===i); if(!ln) return railRoute('rail',i);
    let e0=net.edges.find(e=>e.line===ln&&e.dir===(ln.fwd?1:-1));
    if(!e0) return railRoute('rail',i);
    const cyc=railCycleThrough(net,e0,RAIL_PARAMS.TRAIN_MAX_LOOP_M);                                         // замкнутый маршрут через эту линию
    if(cyc) return railRouteFromEdges(cyc,true);
    const idx=new Map(), path=[]; let e=e0, tot=0;
    while(e&&!idx.has(e)&&tot<30000){ idx.set(e,path.length); path.push(e); tot+=e.L; e=railNextEdge(net,e); }
    return railRouteFromEdges(path,false);                                            // нет замкнутого пути: до тупика (разворот только там)
}
function createRailVehicles(){
    try{
        if(typeof RAIL_DATA==='undefined'||!RAIL_DATA) return;
        const pick=(kind,n)=>{
            const a2=RAIL_DATA[kind].map((f,i)=>({i,L:railLen(f)}));
            a2.sort((a,b)=>b.L-a.L);
            return a2.slice(0,n);
        };
        const _tm=(c)=>new THREE.MeshLambertMaterial({color:c});
        // v81: составы из всех разновидностей моделей (высокий/ультра)
        // v82: скоростной целиком + товарный (желтые головы, внутри cwoc/cw/lw вперемешку)
        var TRAIN_CONSISTS=[
            ['hsf','hsw','hsw','hsw','hsw','hsw','hsf'],
            ['cf','MIX','MIX','MIX','MIX','MIX','cf']
        ];
        function trainMix(){
            const pool=['cwoc','cw','lw'];
            const a=['cwoc','cw','lw',pool[(Math.random()*3)|0],pool[(Math.random()*3)|0]];
            for(let i=a.length-1;i>0;i--){ const j=(Math.random()*(i+1))|0; const t=a[i]; a[i]=a[j]; a[j]=t; }
            return a;
        }
        const _glass=new THREE.MeshLambertMaterial({color:0xbfd9e5});
        const _dark=new THREE.MeshLambertMaterial({color:0x222222});
        const _green=new THREE.MeshLambertMaterial({color:0x2e6b34});
        const _brown=new THREE.MeshLambertMaterial({color:0x7a5230});
        let _ti=0, _li=0, _wi=0;
        const _tspots=[];
        try{
            buildTramSpots(_tspots); // P9: маршруты из графа сети
        }catch(e){}
        if(_tspots.length){
            const N=_tspots.length;
            tramBodyIM=makeInstanced(new THREE.BoxGeometry(2.0,2.6,11),_tm(0xc62828),N);
            tramWinIM=makeInstanced(new THREE.BoxGeometry(2.08,0.9,10.2),_glass,N);
            tramMastIM=makeInstanced(new THREE.BoxGeometry(0.12,2.0,0.12),_dark,N);
            tramBarIM=makeInstanced(new THREE.BoxGeometry(1.8,0.08,0.35),_dark,N);
            const _roofG=new THREE.CylinderGeometry(2.125,2.125,10.6,12,1,true,Math.PI-0.49,0.98); _roofG.rotateX(Math.PI/2);
            tramRoofIM=makeInstanced(_roofG,_tm(0xc62828),N);
            tramEndIM=makeInstanced(new THREE.BoxGeometry(1.7,0.9,0.12),_glass,N*2);
            const _whG=new THREE.CylinderGeometry(0.4,0.4,0.25,10); _whG.rotateZ(Math.PI/2);
            const _nWh=N*4+10*7*4;
            wheelIM=makeInstanced(_whG,_dark,_nWh);
            for(const im of [tramBodyIM,tramWinIM,tramMastIM,tramBarIM,tramRoofIM,tramEndIM,wheelIM]){ im.frustumCulled=false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); }
            __tramN=N; // P3: initTramHQ hoisted, see P3-2 (body moved to top level)
            
            try{ initTramHQ(N); }catch(e){}var __plateCnt={};
_tspots.forEach((sp,i)=>{
                if(sp.tramNum){ sp.plateI=(__plateCnt[sp.tramNum]=(__plateCnt[sp.tramNum]||0)+1)-1; }
                railVehicles.push({kind:'tram',route:sp.route,s:sp.s,dir:sp.dir,speed:12.5,lat:0/*v278 tram 45km/h*/,dwell:0,spin:0,idx:i,wheelBase:i*4,wheelZ:3.5,units:[{off:0,x:0,z:0,y:0}],x:0,z:0,fx:0,fz:1,tramNum:sp.tramNum||null,tramLegs:sp.tramLegs||null,leg:sp.leg||0,tramDwellS:sp.tramDwellS||null,plateI:(sp.plateI===undefined?-1:sp.plateI),stopS:(sp.route&&sp.route.stopS)||null,stopI:0});
            });
            try{ window.__hqPlateY=2.15; window.__hqPlateZ=4.95; window.__hqPlateZ0=-4.95;/*v288 live values*/ if(typeof tramHQGeos==='function'&&typeof THREE!=='undefined'&&THREE.Box3){ try{ const _tg=tramHQGeos(); const _bb=new THREE.Box3(); for(const _gg of _tg){ try{ const _pa=_gg.getAttribute('position'); let _x0=1e9,_x1=-1e9,_y1=-1e9,_z0=1e9,_z1=-1e9; for(let _vi=0;_vi<_pa.count;_vi++){ const _vx=_pa.getX(_vi),_vy=_pa.getY(_vi),_vz=_pa.getZ(_vi); if(_vx>0.7||_vx<-0.7){ if(_vy>_y1)_y1=_vy; } if(_vy<3.0){ if(_vz>_z1)_z1=_vz; if(_vz<_z0)_z0=_vz; } if(_vx>_x1)_x1=_vx; if(_vx<_x0)_x0=_vx; } if(_y1>-1e8&&_z1>-1e8&&_z0<1e8){ _bb.union(new THREE.Box3(new THREE.Vector3(_x0,0,_z0),new THREE.Vector3(_x1,_y1,_z1))); } else { _gg.computeBoundingBox(); _bb.union(_gg.boundingBox); } }catch(e){ try{ _gg.computeBoundingBox(); _bb.union(_gg.boundingBox); }catch(_){} } } if(isFinite(_bb.max.y)&&isFinite(_bb.max.z)&&isFinite(_bb.min.z)){ window.__hqPlateY=Math.round((_bb.max.y+0.05)*100)/100;/*v288*/ window.__hqPlateZ=Math.round((_bb.max.z-0.55)*100)/100;/*v288*/ window.__hqPlateZ0=Math.round((_bb.min.z+0.55)*100)/100;/*v288*/ } }catch(e){} } }catch(e){}/*v173 HQ plate offsets from measured bbox*/
            try{
              window.__tramPlateIM=window.__tramPlateIM||{};
              for(const _pn in __plateCnt){
                const _c=__plateCnt[_pn];
                const _cv=document.createElement('canvas'); _cv.width=256; _cv.height=128;
                const _cc=_cv.getContext('2d');
                _cc.fillStyle='#0b0e14'; _cc.fillRect(0,0,256,128);
                _cc.strokeStyle='#ffd34d'; _cc.lineWidth=10; _cc.strokeRect(6,6,244,116);
                _cc.font='bold 84px Arial'; _cc.textAlign='center'; _cc.textBaseline='middle';
                _cc.shadowColor='#ffd34d'; _cc.shadowBlur=22; _cc.fillStyle='#fff3d0';
                _cc.fillText(String(_pn),128,70);
                const _tx=new THREE.CanvasTexture(_cv);
                const _mt=new THREE.MeshBasicMaterial({map:_tx});
                const _im=makeInstanced(new THREE.PlaneGeometry(1.5,0.75),_mt,_c*2);
                _im.frustumCulled=false; _im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(_im);
                window.__tramPlateIM[_pn]=_im;
              }
              for(const _vv of railVehicles){ if(_vv&&_vv.kind==='tram'&&_vv.tramNum&&window.__tramPlateIM[_vv.tramNum]){ _vv.plateIM=window.__tramPlateIM[_vv.tramNum]; } }
            }catch(e){}/*v172 glowing route plates front+back*/
        }
        const _stX=-410, _stZ=1450;
        const _stCands=[];
        RAIL_DATA.rail.forEach((f,li)=>{
            const L=railLen(f);
            if(L<300||L>900) return;
            let m=1e9;
            for(let q=0;q<f.length-2;q+=2){
                const ax=f[q],az=f[q+1],bx=f[q+2],bz=f[q+3];
                const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1e-9;
                let t=((_stX-ax)*dx+(_stZ-az)*dz)/L2; t=Math.max(0,Math.min(1,t));
                const dd=Math.hypot(_stX-(ax+dx*t),_stZ-(az+dz*t));
                if(dd<m) m=dd;
            }
            if(m<400) _stCands.push({li,L,d:m});
        });
        _stCands.sort((a,b)=>a.d-b.d);
        let rl=_stCands.slice(0,10).map((o,k)=>({i:o.li,L:o.L,spd:22+(k%3),group:'P'})); // v82: 10 скоростных
        if(rl.length<10){ const fb=pick('rail',10-rl.length); for(const o of fb){ if(!rl.some(r=>r.i===o.i)) rl.push({i:o.i,L:o.L,spd:22,group:'P'}); } }
        const _ptX=-356, _ptZ=-1715;
        const _ptC=[];
        try{
            RAIL_DATA.rail.forEach((f,li)=>{
                const L=railLen(f);
                if(L<300) return;
                if(rl.some(r=>r.i===li)) return;
                let m=1e9;
                for(let q=0;q<f.length-2;q+=2){
                    const ax=f[q],az=f[q+1],bx=f[q+2],bz=f[q+3];
                    const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1e-9;
                    let t=((_ptX-ax)*dx+(_ptZ-az)*dz)/L2; t=Math.max(0,Math.min(1,t));
                    const dd=Math.hypot(_ptX-(ax+dx*t),_ptZ-(az+dz*t));
                    if(dd<m) m=dd;
                }
                if(m<1200) _ptC.push({li,L,d:m});
            });
        }catch(e){}
        _ptC.sort((a,b)=>a.d-b.d);
        for(const o of _ptC.slice(0,10)) rl.push({i:o.li,L:o.L,spd:12.5+((o.li||0)%4),group:'F'}); // v82: 10 товарных
        { const _seen=new Set(); const _uniq=r=>{ if(_seen.has(r.i)) return false; _seen.add(r.i); return true; };
          rl=[...rl.filter(r=>r.group==='P').filter(_uniq).slice(0,10),...rl.filter(r=>r.group==='F').filter(_uniq).slice(0,10)]; } // v82
        let _locos=[], _wags=[];
        for(const r of rl){
            if(r.L<300) continue;
            try{
                const route=(function(){ try{ return railRouteNet(r.i); }catch(e){ return railRoute('rail',r.i); } })(); // P9
                // v81: интервалы по реальным длинам моделей
                const _cons=(r.group==='F')?['cf',...trainMix(),'cf']:TRAIN_CONSISTS[0]; // v82: товарные у морвокзала, скоростные у вокзала
                let _acc=0;
                const units=_cons.map((mn,k)=>{
                    const _inf=(typeof MODELS!=='undefined'&&MODELS.trains&&MODELS.trains[mn])||null;
                    const _len=_inf?_inf.len:((k===0||k===_cons.length-1)?9:7);
                    const _off=-(_acc+_len/2); _acc+=_len+0.6;
                    return {isLoco:(k===0||k===_cons.length-1),off:_off,x:0,z:0,y:0,yawOff:(k===_cons.length-1?Math.PI:0),model:mn,hl:_len/2,hw:_inf?_inf.wid/2:1.15};
                });
                const v={kind:'train',route,s:route.total*(rl.indexOf(r)%2?0.7:0.3),dir:(route.loop?1:(rl.indexOf(r)%2?-1:1)),speed:(r.spd||16),lat:0,dwell:0,spin:0,holdT:0,units,x:0,z:0,fx:0,fz:1};
                railVehicles.push(v);
                for(const u of units){ if(u.isLoco) _locos.push({v,u}); else _wags.push({v,u}); }
            }catch(e){}
        }
        if(_locos.length){
            locoIM=makeInstanced(new THREE.BoxGeometry(2.3,2.8,9),_green,_locos.length);
            locoCabIM=makeInstanced(new THREE.BoxGeometry(2.34,1.0,2.6),_glass,_locos.length);
            locoIM.frustumCulled=false; locoCabIM.frustumCulled=false;
            locoIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); locoCabIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            scene.add(locoIM); scene.add(locoCabIM);
            _locos.forEach((o,i)=>{ o.u.locoI=i; o.u.wheelBase=tramBodyIM?((railVehicles.filter(v=>v.kind==='tram').length)*4+i*4):(i*4); o.u.wheelZ=3.0; });
        }
        if(_wags.length){
            wagonIM=makeInstanced(new THREE.BoxGeometry(2.3,2.2,7),_brown,_wags.length);
            wagonIM.frustumCulled=false; wagonIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            scene.add(wagonIM);
            _wags.forEach((o,i)=>{ o.u.wagI=i; o.u.wheelBase=(tramBodyIM?((railVehicles.filter(v=>v.kind==='tram').length)*4+16):16)+i*4; o.u.wheelZ=2.2; });
        }
        for(const v of railVehicles) placeRailVehicle(v);
        // v81: детальные поезда только на высоком/ультра, иначе упрощенные
        buildDetailTrains();
        applyTrainDetail();
        try{ window.__railCount=railVehicles.length; console.log('[rail] vehicles:',railVehicles.length,'trams:',_tspots.length); }catch(e){}
    }catch(e){}
}
function placeRailVehicle(v){
    const isTram=(v.kind==='tram');
    for(const u of v.units){
        const p=railAt(v.route,v.s+u.off*v.dir);
        const lat=v.lat||0;
        const px=p.x+(-p.tz*v.dir)*lat, pz=p.z+(p.tx*v.dir)*lat;
        const gy=getTerrainY(px,pz)+0.35;
        const yaw=Math.atan2(p.tx*v.dir,p.tz*v.dir)+(u.yawOff||0);
        u.x=px; u.z=pz; u.y=gy; u.yaw=yaw;
        try{ var _rdx=u.x-playerCar.position.x,_rdz=u.z-playerCar.position.z; if(_rdx*_rdx+_rdz*_rdz<25600&&typeof tramRam==='function') tramRam(u); }catch(e){}/*v186*/
        if(isTram){u.hl=5.5;u.hw=1.0;}else if(u.isLoco){u.hl=4.5;u.hw=1.15;}else{u.hl=3.5;u.hw=1.15;} u.yaw=yaw;
        if(isTram){u.hl=5.5;u.hw=1.0;}else if(u.isLoco){u.hl=4.5;u.hw=1.15;}else{u.hl=3.5;u.hw=1.15;}
        const fx=Math.sin(yaw), fz=Math.cos(yaw);
        const cy=Math.cos(yaw), sy=Math.sin(yaw);
        const _hl=isTram?5.5:(u.hl||(u.isLoco?4.5:3.5)); // v81: реальная половина длины
        const _hF=getTerrainY(px+fx*_hl,pz+fz*_hl), _hB=getTerrainY(px-fx*_hl,pz-fz*_hl);
        const _pitch=Math.atan2(_hB-_hF,2*_hl);
        const _rx=-fz, _rz=fx;
        const _hR=getTerrainY(px+_rx,pz+_rz), _hL=getTerrainY(px-_rx,pz-_rz);
        const _roll=isTram?0:Math.atan2(_hR-_hL,2.0);
        // v83: детальный юнит — один инстанс (переиспользуем общие темпы, без аллокаций)
        if(u.trainIM){ _rvE.set(_pitch,yaw,_roll,'YXZ'); _rvQ.setFromEuler(_rvE); _rvP.set(px,gy+0.7,pz); _rvM.compose(_rvP,_rvQ,_rvS); u.trainIM.setMatrixAt(u.trainI,_rvM); u.trainIM.instanceMatrix.needsUpdate=true; }
        const putWh=(base,hz)=>{
            const offs=[[-0.675,hz],[0.675,hz],[-0.675,-hz],[0.675,-hz]];
            for(let k=0;k<4;k++){
                const lx=offs[k][0], lz=offs[k][1];
                var _tpoW2=railPartOff(yaw,_pitch,lx,0.1,lz);
                setRailWheel(wheelIM,base+k,px+_tpoW2[0],gy+_tpoW2[1],pz+_tpoW2[2],yaw,v.spin||0,_pitch,_roll);
            }
        };
        if(isTram){
            var _tpoB=railPartOff(yaw,_pitch,0,1.45,0),_tpoW=railPartOff(yaw,_pitch,0,2.05,0),_tpoR=railPartOff(yaw,_pitch,0,-0.565,0),_tpoF=railPartOff(yaw,_pitch,0,2.05,5.45),_tpoG=railPartOff(yaw,_pitch,0,2.05,-5.45);
            setRailPart(tramBodyIM,v.idx,px+_tpoB[0],gy+_tpoB[1],pz+_tpoB[2],yaw,_pitch,_roll);
            setRailPart(tramWinIM,v.idx,px+_tpoW[0],gy+_tpoW[1],pz+_tpoW[2],yaw,_pitch,_roll);
            setRailPart(tramRoofIM,v.idx,px+_tpoR[0],gy+_tpoR[1],pz+_tpoR[2],yaw,_pitch,_roll);
            setRailPart(tramEndIM,v.idx*2,px+_tpoF[0],gy+_tpoF[1],pz+_tpoF[2],yaw,_pitch,_roll);
            setRailPart(tramEndIM,v.idx*2+1,px+_tpoG[0],gy+_tpoG[1],pz+_tpoG[2],yaw,_pitch,_roll);
            try{ if(v.plateIM&&v.plateI>=0){ var _hqP=(typeof window.__tramHQOn!=='undefined'&&window.__tramHQOn); var _py=_hqP?(window.__hqPlateY||2.15):3.15, _pf=_hqP?(window.__hqPlateZ||4.95):5.54, _pb=/*v283 classic back to cab*//*v280 classic forward 1m*/_hqP?(window.__hqPlateZ0||-4.95):-5.54; var _tpoPF=railPartOff(yaw,_pitch,0,_py,_pf), _tpoPB=railPartOff(yaw,_pitch,0,_py,_pb); setRailPart(v.plateIM,v.plateI*2,px+_tpoPF[0],gy+_tpoPF[1],pz+_tpoPF[2],yaw,_pitch,_roll); setRailPart(v.plateIM,v.plateI*2+1,px+_tpoPB[0],gy+_tpoPB[1],pz+_tpoPB[2],yaw+Math.PI,_pitch,_roll); v.plateIM.instanceMatrix.needsUpdate=true; } }catch(e){}
            var _tpoM=railPartOff(yaw,_pitch,0,3.95,0),_tpoBa=railPartOff(yaw,_pitch,0,5.05,0);
            setRailPart(tramMastIM,v.idx,px+_tpoM[0],gy+_tpoM[1],pz+_tpoM[2],yaw,_pitch,_roll);
            setRailPart(tramBarIM,v.idx,px+_tpoBa[0],gy+_tpoBa[1],pz+_tpoBa[2],yaw,_pitch,_roll);
            if(typeof tramHQIM0!=='undefined'&&tramHQIM0&&tramHQIM0.visible){ setRailPart(tramHQIM0,v.idx,px,gy,pz,yaw,_pitch,_roll); setRailPart(tramHQIM1,v.idx,px,gy,pz,yaw,_pitch,_roll); tramHQIM0.instanceMatrix.needsUpdate=true; tramHQIM1.instanceMatrix.needsUpdate=true; } // v102
            if(window.__tramHQOn){ if(!u.wheelsHidden){ u.wheelsHidden=true; for(let _wk=0;_wk<4;_wk++) setRailWheel(wheelIM,v.wheelBase+_wk,0,-100,0,0,0,0,0); } } // P3
            else { u.wheelsHidden=false; putWh(v.wheelBase,u.wheelZ||3.5); }
        }else if(u.isLoco){
            setRailPart(locoIM,u.locoI,px,gy+2.1,pz,yaw,_pitch,_roll);
            setRailPart(locoCabIM,u.locoI,px+fx*2.2,gy+2.9,pz+fz*2.2,yaw,_pitch,_roll);
            // v83: колеса упрощенки прячем один раз при переходе на детальную модель
            if(u.trainIM&&u.trainIM.visible){ if(!u.wheelsHidden){ u.wheelsHidden=true; for(let _wk=0;_wk<4;_wk++) setRailWheel(wheelIM,u.wheelBase+_wk,0,-100,0,0,0,0,0); } }
            else { u.wheelsHidden=false; putWh(u.wheelBase,u.wheelZ||3.0); }
        }else{
            setRailPart(wagonIM,u.wagI,px,gy+1.8,pz,yaw,_pitch,_roll);
            if(u.trainIM&&u.trainIM.visible){ if(!u.wheelsHidden){ u.wheelsHidden=true; for(let _wk=0;_wk<4;_wk++) setRailWheel(wheelIM,u.wheelBase+_wk,0,-100,0,0,0,0,0); } }
            else { u.wheelsHidden=false; putWh(u.wheelBase,u.wheelZ||2.2); }
        }
    }
    railIMsDirty();
    const f0=railAt(v.route,v.s);
    v.x=f0.x; v.z=f0.z; v.fx=f0.tx*v.dir; v.fz=f0.tz*v.dir;
}
const trainGeoCache={};
// v83: все части юнита слиты в одну геометрию с вершинными цветами — 1 инстанс на юнит,
// 6 draw calls на все поезда вместо ~700 мешей (главная причина фризов на телефоне)
const trainVertexMat=new THREE.MeshLambertMaterial({vertexColors:true});
function trainUnitGeosMerged(name){
    if(trainGeoCache[name]) return trainGeoCache[name];
    const t=MODELS.trains[name];
    const pos=[], idx=[], col=[];
    for(const part of t.parts){
        const p=b64F32(part.p), ix=b64U32(part.i);
        const r=parseInt(part.c.slice(0,2),16)/255, g=parseInt(part.c.slice(2,4),16)/255, b=parseInt(part.c.slice(4,6),16)/255;
        const base=pos.length/3;
        for(let i=0;i<p.length;i++) pos.push(p[i]);
        for(let i=0;i<ix.length;i++) idx.push(base+ix[i]);
        for(let i=0;i<p.length/3;i++) col.push(r,g,b);
    }
    const geo=new THREE.BufferGeometry();
    geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geo.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    geo.userData.shared=true;
    trainGeoCache[name]=geo; return geo;
}
const trainDetailIMs=[];
function buildDetailTrains(){
    try{
        if(typeof MODELS==='undefined'||!MODELS.trains) return;
        if(typeof detailedModels!=='undefined'&&!detailedModels) return;
        if(trainDetailIMs.length) return; // уже построены, перестройка не нужна
        const byType=new Map();
        for(const v of railVehicles){
            if(v.kind!=='train') continue;
            for(const u of v.units){
                if(!u.model||!MODELS.trains[u.model]) continue;
                if(!byType.has(u.model)) byType.set(u.model,[]);
                byType.get(u.model).push(u);
            }
        }
        for(const entry of byType){
            const im=makeInstanced(trainUnitGeosMerged(entry[0]),trainVertexMat,entry[1].length);
            im.frustumCulled=false;
            im.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            im.visible=false;
            scene.add(im);
            trainDetailIMs.push(im);
            entry[1].forEach((u,i)=>{ u.trainIM=im; u.trainI=i; });
        }
    }catch(e){}
}
function applyTrainDetail(){
    try{
        const det=(typeof detailedModels!=='undefined'&&detailedModels&&typeof MODELS!=='undefined'&&MODELS.trains);
        if(typeof locoIM!=='undefined'&&locoIM){ locoIM.visible=!det; locoCabIM.visible=!det; }
        if(typeof wagonIM!=='undefined'&&wagonIM){ wagonIM.visible=!det; }
        for(const im of trainDetailIMs){ im.visible=!!det; }
                if(det&&!tramHQIM0){ try{ initTramHQ(__tramN); }catch(e){} } // P3: ленивое создание (данные моделей уже загружены)
        const _hqOn=!!(det&&tramHQIM0);
        if(tramHQIM0){ tramHQIM0.visible=_hqOn; tramHQIM1.visible=_hqOn; } // v102
        window.__tramHQOn=_hqOn;
        if(typeof tramBodyIM!=='undefined'&&tramBodyIM){ const _sv=!_hqOn; tramBodyIM.visible=_sv; tramWinIM.visible=_sv; tramRoofIM.visible=_sv; tramEndIM.visible=_sv; tramMastIM.visible=_sv; tramBarIM.visible=_sv; } // P3: мачта/штанга упрощённой модели тоже прячем

        if(typeof tramBodyIM!=='undefined'&&tramBodyIM){ const _sv=!det; tramBodyIM.visible=_sv; tramWinIM.visible=_sv; tramRoofIM.visible=_sv; tramEndIM.visible=_sv; }
    }catch(e){}
}
const RAIL_FAR2=500*500;
/*A4 far wagons update every 6th frame, dt accumulated*/
function updateRailVehicles(dt0){
    const _px0=playerCar.position.x,_pz0=playerCar.position.z; let _ri=0;
    for(const v of railVehicles){
        try{ if(v&&v.kind==='tram'){ if(!v.route||!(v.route.total>0)||typeof v.s!=='number'||!(v.s>=0)){ if(v.route&&v.route.total>0){ v.s=0; v.stopI=0; } else { continue; } } } }catch(e){}
        let dt=dt0; _ri++;
        { const _dx=v.x-_px0,_dz=v.z-_pz0;
          if(_dx*_dx+_dz*_dz>RAIL_FAR2){ v._acc=(v._acc||0)+dt0; if(((frameNo+_ri)%6)!==0) continue; dt=Math.min(v._acc,1.0); v._acc=0; } else v._acc=0; }
        if(v.kind==='train'&&!v.dwell){
            const _px=v.x+v.fx*40, _pz=v.z+v.fz*40;
            let _hold=false;
            for(const o of railVehicles){
                if(o===v||o.kind!=='train') continue;
                for(const u of o.units){
                    const dx=u.x-_px,dz=u.z-_pz;
                    if(dx*dx+dz*dz>100) continue;
                    const lon=dx*v.fx+dz*v.fz, lat=Math.abs(dx*(-v.fz)+dz*v.fx);
                    if(lon>-5&&lon<45&&lat<3.0){ _hold=true; break; }
                }
                if(_hold) break;
            }
            if(_hold){ v.holdT=(v.holdT||0)+dt; if(v.holdT<10){ placeRailVehicle(v); continue; } }
            v.holdT=0;
        }
        if(v.route.loop){ if(v.dwell>0){ v.dwell-=dt; } else { var _ps=v.s; v.s=(v.s+v.speed*dt)%v.route.total; if(v.tramDwellS&&v.tramDwellS.length){ if(v.s<_ps){ v.dwell=8; v.stopI=0; } else { for(const _ds of v.tramDwellS){ if(_ps<_ds&&v.s>=_ds){ v.s=_ds; v.dwell=8; break; } } } } } }
        else if(v.dwell>0){ v.dwell-=dt; }
        else{
            v.s+=v.speed*v.dir*dt; v.spin=((v.spin||0)+v.speed*dt/0.4);
            const minS=(v.kind==='train')?52:0, maxS=v.route.total-((v.kind==='train')?52:0);
            if(v.tramNum&&v.tramLegs&&v.s>=maxS){ v.s=0; v.leg=1-(v.leg||0); try{ v.route=v.tramLegs[v.leg]; }catch(e){} v.dwell=8; v.stopS=(v.route&&v.route.stopS)||null; v.stopI=0; }
            else if(v.s>=maxS){ v.s=maxS; v.dir=-1; v.dwell=(v.kind==='train')?8:0; }
            else if(v.s<=minS){ v.s=minS; v.dir=1; v.dwell=(v.kind==='train')?8:0; }
        }
        try{ if(v.tramNum&&v.stopS&&v.stopI<v.stopS.length){ if(v.stopInit===undefined){ v.stopInit=1; while(v.stopI<v.stopS.length&&v.stopS[v.stopI]<v.s){ v.stopI++; } } while(v.stopI<v.stopS.length&&v.s>=v.stopS[v.stopI]){ v.dwell=Math.max(v.dwell||0,3); v.stopI++; } } }catch(e){}
        placeRailVehicle(v);
    }
}
// v59: помеха справа — кто должен уступить, останавливается и пропускает
function yieldToRight(x,z,fx,fz,self){
    try{
        const _sy0=selfYOf(self);
        if(_sy0!==null&&onBridgeDeck(x,z,_sy0)) return false;
        const consider=(ox,oz,oy,ofx,ofz,moving,selfOy)=>{
            if(Math.abs((oy||0)-(selfOy||0))>2.5) return false;
            if(!moving) return false;
            const dx=ox-x, dz=oz-z;
            const d2=dx*dx+dz*dz;
            if(d2>144||d2<0.5) return false;
            const f=dx*fx+dz*fz;
            if(f<-2||f>12) return false;
            const rgt=fx*dz-fz*dx;
            if(rgt<1.0) return false;
            let dh=Math.atan2(ofx,ofz)-Math.atan2(fx,fz);
            while(dh>Math.PI)dh-=Math.PI*2; while(dh<-Math.PI)dh+=Math.PI;
            if(Math.abs(dh)<0.5) return false;
            return true;
        };
        const pc=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const mr=moversByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(!mr) continue;
            for(const r of mr){
                if(r===self) continue;
                if((r.waitT||0)>3) continue;
                const _p0=samplePath(r.street.path,Math.max(0,Math.min(r.street.path.total,r.s)),false);
                const _h=Math.atan2(_p0.tx*r.dir,_p0.tz*r.dir);
                if(consider(r.x,r.z,r.y,Math.sin(_h),Math.cos(_h),true,r.y)) return true;
            }
        }
        for(const car of trafficCars){
            if(car===self) continue;
            if((car.userData.stuckT||0)>2) continue;
            if(consider(car.position.x,car.position.z,car.position.y,Math.sin(car.rotation.y),Math.cos(car.rotation.y),true,car.position.y)) return true;
        }
    }catch(e){}
    return false;
}
// v62: мосты — зона свободного хода: на палубе не ждем, парковок у края палубы нет
function onBridgeDeck(x,z,y){
    try{
        for(const br of BRIDGES){
            const halfW=Math.max(br.width||6,6)/2;
            if(distanceToPath(br.path,x,z)<halfW+1.0){
                if(Math.abs(y-bridgeDeckYAt(br,x,z))<2.0) return true;
            }
        }
    }catch(e){}
    return false;
}
function bridgeDeckNear(x,z,margin){
    try{
        for(const br of BRIDGES){
            const halfW=Math.max(br.width||6,6)/2;
            if(distanceToPath(br.path,x,z)<halfW+(margin||0)) return true;
        }
    }catch(e){}
    return false;
}
function selfYOf(self){
    try{
        if(!self) return null;
        if(self.y!==undefined) return self.y;
        if(self.position&&self.position.y!==undefined) return self.position.y;
    }catch(e){}
    return null;
}
// v71: мост как продолжение прошлой дороги: на конце улицы — взять мост
function adoptBridge(street,s,dir,x,z,heading){
    try{
        let best=null, bd=1e9;
        for(const c of queryStreets(x,z,20)){
            if(c===street||!c.bridge||!c.path) continue;
            if(c.cls!=='main'&&c.cls!=='service') continue;
            if(typeof TRAFFIC_SET!=='undefined'&&!TRAFFIC_SET.has(c)) continue;
            const cs=closestS(c.path,x,z);
            const pp=samplePath(c.path,cs,false);
            const d=Math.hypot(pp.x-x,pp.z-z);
            if(d>14) continue;
            const fx=Math.sin(heading), fz=Math.cos(heading);
            const dot=pp.tx*fx+pp.tz*fz;
            if(Math.abs(dot)<0.6) continue;
            const nd=dot>0?1:-1;
            if(c.oneWay&&nd<0) continue;
            const score=d+((c.name&&street&&c.name===street.name)?-2:0);
            if(!best||score<bd){ bd=score; best={st:c,s:cs,dir:nd}; }
        }
        return best;
    }catch(e){ return null; }
}
// v63: мост — коммит-зона: подъехал — заезжай и проезжай как по обычной дороге.
// На палубе и на подъезде к ней очередь/уступка не останавливают (только габариты).
function bridgeEndNear(x,z,fx,fz){
    try{
        for(const st of queryStreets(x,z,18)){
            if(!st.bridge) continue;
            if(st.cls!=='main'&&st.cls!=='service') continue;
            const p=st.path, n=p.segs?p.segs.length:0;
            const e0=samplePath(p,0,false), e1=samplePath(p,p.total,false);
            for(const e of [e0,e1]){
                const dx=e.x-x, dz=e.z-z;
                if(dx*dx+dz*dz>18*18) continue;
                return true;
            }
        }
    }catch(e){}
    return false;
}
function bridgeRush(x,z,fx,fz,y,street){
    try{
        if(street&&street.bridge) return true;
        for(const st of queryStreets(x,z,26)){
            if(!st.bridge) continue;
            if(st.cls!=='main'&&st.cls!=='service') continue;
            const bb=st.bbox;
            for(const d of [8,16,24]){
                const px=x+fx*d, pz=z+fz*d;
                if(px<bb.minX||px>bb.maxX||pz<bb.minZ||pz>bb.maxZ) continue;
                const bw=Math.max(st.width||6,6)/2;
                if(distanceToPath(st.path,px,pz)<bw+1.5){
                    const s=closestS(st.path,px,pz);
                    const pp=samplePath(st.path,s,false);
                    if(Math.abs(pp.tx*fx+pp.tz*fz)>0.7) return true;
                }
            }
        }
    }catch(e){}
    return false;
}
function laneBlockedParked(x,z,fx,fz,self){
    try{
        const nx=-fz, nz=fx;
        let sy=null;
        try{ sy=(self.y!==undefined)?self.y:((self.position&&self.position.y!==undefined)?self.position.y:null); }catch(e){}
        const pc=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
            const arr=parkedByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(arr) for(const c of arr){
                if(c===self) continue;
                const dx=c.x-x, dz=c.z-z;
                const lon=dx*fx+dz*fz;
                if(lon<-1||lon>9) continue;
                if(Math.abs(dx*nx+dz*nz)>2.0) continue;
                if(sy!==null&&Math.abs((c.y||0)-sy)>2.5) continue;
                return true;
            }
        }
    }catch(e){}
    return false;
}
function laneBlockedAhead(x,z,fx,fz,self){
    try{
        const _sy0=selfYOf(self);
        if(_sy0!==null&&onBridgeDeck(x,z,_sy0)) return false;
        const nx=-fz, nz=fx;
        const laneHit=(ox,oz,oy,latLim)=>{
            const dx=ox-x, dz=oz-z;
            const lon=dx*fx+dz*fz;
            if(lon<-1||lon>9) return false;
            const lat=Math.abs(dx*nx+dz*nz);
            if(lat>latLim) return false;
            if(oy!==undefined&&typeof self!=='undefined'&&self){
                const sy=(self.y!==undefined)?self.y:((self.position&&self.position.y!==undefined)?self.position.y:null);
                if(sy!==null&&Math.abs(sy-oy)>2.5) return false;
            }
            return true;
        };
        const pc=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
            const arr=parkedByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(arr) for(const c of arr){ if(c===self) continue; }
        }
        const mr=moversByChunk.get(chunkKeyOf(pc[0],pc[1]));
        if(mr) for(const r of mr){ if(r===self) continue; if(laneHit(r.x,r.z,r.y,2.4)) return true; }
        for(const car of trafficCars){ if(car===self) continue; if(laneHit(car.position.x,car.position.z,car.position.y,2.4)) return true; }
        if(typeof policeCars!=='undefined') for(const pc2 of policeCars){ const c2=pc2.car||pc2; if(c2===self) continue; if(laneHit(c2.position.x,c2.position.z,c2.position.y,2.4)) return true; }
        if(typeof railVehicles!=='undefined') for(const rv of railVehicles){ const _us=rv.units; for(let _ui=0;_ui<_us.length;_ui++){ const u=_us[_ui]; if(laneHit(u.x,u.z,u.y,2.0)) return true; if(_ui+1<_us.length){ const w=_us[_ui+1]; if(laneHit((u.x+w.x)/2,(u.z+w.z)/2,(u.y+w.y)/2,2.6)) return true; } } }
        if(typeof pedKillMode==='function'&&pedKillMode()){} else if(typeof playerCar!=='undefined'&&playerCar&&playerCar!==self){ if(laneHit(playerCar.position.x,playerCar.position.z,playerCar.position.y,2.4)) return true; }/*v177*/
    }catch(e){}
    return false;
}
// v57: автоматическая развязка заторов маневрами (без телепортов):
// 3+ долго стоящих — один паркуется на обочину, остальные разъезжаются;
// с пустой дороги долго стоящий может выехать обратно.
function moverShoulderPark(r,recs,ckey,now){
    try{
        const p0=samplePath(r.street.path,Math.max(0,Math.min(r.street.path.total,r.s)),false);
        const heading=Math.atan2(p0.tx*r.dir,p0.tz*r.dir);
        const fx=Math.sin(heading), fz=Math.cos(heading);
        const rx=-fz, rz=fx;
        for(const _dd of [3,4,5,6]){
            for(const _sg of [1,-1]){
                const _nx=r.x+rx*_dd*_sg, _nz=r.z+rz*_dd*_sg;
                if(isOnRoad(_nx,_nz)) continue;
                if(bridgeDeckNear(_nx,_nz,2.5)) continue;
                if(getTerrainY(_nx,_nz)<WATER_LEVEL+0.2) continue;
                if(circleHitsBuilding({x:_nx,z:_nz},2.0)) continue;
                if(signNear(_nx,_nz,1.6)) continue;
                const _py=getRoadY(_nx,_nz)+0.06;
                const parkArr=parkedByChunk.get(ckey);
                hideInstance(r.bodyIM,r.darkIM,r.iid);
                _pkE.set(0,heading,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(_nx,_py,_nz);
                { const _s=r.detail?0.67:1; _pkS.set(_s,_s,_s); }
                _pkM.compose(_pkP,_pkQ,_pkS);
                r.bodyIM.setMatrixAt(r.iid,_pkM); r.darkIM.setMatrixAt(r.iid,_pkM);
                r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true;
                if(parkArr) parkArr.push({x:_nx,z:_nz,x0:_nx,z0:_nz,y:_py,facing:heading,pitch:0,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,detail:!!r.detail,model:r.model,convT:now});
                const ix=recs.indexOf(r); if(ix>=0) recs.splice(ix,1);
                return true;
            }
        }
    }catch(e){}
    return false;
}
function roadEmptyNear(x,z,rad){
    try{
        const pc=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){ const mr=moversByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az)); if(mr) for(const r of mr){ const dx=r.x-x,dz=r.z-z; if(dx*dx+dz*dz<rad*rad) return false; } }
        for(const car of trafficCars){ const dx=car.position.x-x,dz=car.position.z-z; if(dx*dx+dz*dz<rad*rad) return false; }
        if(typeof policeCars!=='undefined') for(const pp of policeCars){ const cc=pp.car||pp; const dx=cc.position.x-x,dz=cc.position.z-z; if(dx*dx+dz*dz<rad*rad) return false; }
        if(typeof playerCar!=='undefined'&&playerCar){ const dx=playerCar.position.x-x,dz=playerCar.position.z-z; if(dx*dx+dz*dz<20*20) return false; }
    }catch(e){}
    return true;
}
function parkPullOut(c,now){
    try{
        const pr=nearestRoadProject(c.x,c.z);
        if(!pr) return false;
        const p0=samplePath(pr.street.path,pr.s,false);
        const hx=Math.sin(c.facing), hz=Math.cos(c.facing);
        let dir=1;
        if(!pr.street.oneWay&&(p0.tx*hx+p0.tz*hz)<0) dir=-1;
        const mag=laneOffsetMagnitude(pr.street)*dir;
        const lx=p0.x+(-p0.tz)*mag, lz=p0.z+p0.tx*mag;
        if(circleHitsBuilding({x:lx,z:lz},BODY_RADIUS)) return false;
        const arr=parkedByChunk.get(c.ck);
        if(arr){ const ix=arr.indexOf(c); if(ix>=0) arr.splice(ix,1); }
        hideInstance(c.bodyIM,c.darkIM,c.iid);
        let marr=moversByChunk.get(c.ck);
        if(!marr){ marr=[]; moversByChunk.set(c.ck,marr); }
        const y=computeDrivingY(lx,lz,c.facing);
        const r2={street:pr.street,s:pr.s,dir,speed:8,bodyIM:c.bodyIM,darkIM:c.darkIM,iid:c.iid,ox:c.x-lx,oz:c.z-lz,x:lx,z:lz,y,ck:c.ck,detail:!!c.detail,model:c.model,convT:now,waitT:0};
        marr.push(r2);
        moverPose(r2,0);
        c.bodyIM.setMatrixAt(c.iid,_pkM); c.darkIM.setMatrixAt(c.iid,_pkM);
        c.bodyIM.instanceMatrix.needsUpdate=true; c.darkIM.instanceMatrix.needsUpdate=true;
        return true;
    }catch(e){ return false; }
}
function resolveCongestion(now){
    try{
        for(const entry of moversByChunk){
            const ckey=entry[0], recs=entry[1];
            if(!recs||recs.length<3) continue;
            const waiting=recs.filter(r=>(r.waitT||0)>5&&!(r.street&&r.street.bridge));
            if(waiting.length<3) continue;
            waiting.sort((a,b)=>(b.waitT||0)-(a.waitT||0));
            const lead=waiting[0];
            if(bridgeDeckNear(lead.x,lead.z,30)){
                for(const o of waiting){ o.waitT=0; o.dir=(o.dir||1)>0?-1:1; if(o.street.oneWay) o.uturn=1; }
            }else if(moverShoulderPark(lead,recs,ckey,now)){
                for(let k=1;k<waiting.length;k++){ const o=waiting[k]; o.waitT=0; if(!o.street.oneWay){ o.dir=(o.dir||1)>0?-1:1; } else { o.uturn=1; o.dir=(o.dir||1)>0?-1:1; } }
            }else{
                for(const o of waiting){ o.waitT=0; if(!o.street.oneWay){ o.dir=(o.dir||1)>0?-1:1; } else { o.uturn=1; o.dir=(o.dir||1)>0?-1:1; } }
            }
        }
    }catch(e){}
}
function pullOutTick(now){
    try{
        for(const entry of parkedByChunk){
            const arr=entry[1];
            if(!arr||!arr.length) continue;
            if(Math.random()>0.3) continue;
            let best=null,bestAge=-1;
            for(const c of arr){ const age=(c.convT!==undefined)?(now-c.convT):1e9; if(c.taken||c.left) continue;/*v185*/ if(age>45&&age>bestAge){ bestAge=age; best=c; }/*v181*/ }
            if(!best) continue;
            if(!roadEmptyNear(best.x,best.z,30)) continue;
            parkPullOut(best,now);
        }
    }catch(e){}
}
const MOVER_NEAR2=130*130; // P3: едущие машины чанков дальше 130 м от игрока считаем упрощённо
function updateChunkMovers(dt){
    const ppx=playerCar.position.x, ppz=playerCar.position.z;
    try{ const _now=performance.now()/1000;
        if(!updateChunkMovers._ct||_now-updateChunkMovers._ct>1.0){ updateChunkMovers._ct=_now; resolveCongestion(_now); }
        if(!updateChunkMovers._pt||_now-updateChunkMovers._pt>2.5){ updateChunkMovers._pt=_now; pullOutTick(_now); }
    }catch(e){}
    for(const entry of moversByChunk){
        const ckey=entry[0], recs=entry[1];
        const parkArr=parkedByChunk.get(ckey);
        for(let ri=recs.length-1;ri>=0;ri--){
            const r=recs[ri]; if(r.taken) continue;/*v181*/
            if(r.street.oneWay&&r.dir<0&&!r.uturn) r.dir=1;
            const _dxp=r.x-ppx, _dzp=r.z-ppz, _far=(_dxp*_dxp+_dzp*_dzp)>MOVER_NEAR2; // P3
            // v84: тяжелые решения — каждый второй кадр (30Гц незаметно), движение — каждый кадр
            let _slow=r._slow;
            if(((ri+frameNo)&(_far?7:1))===0||_slow===undefined){
              const _pp=samplePath(r.street.path,Math.max(0,Math.min(r.street.path.total,r.s)),false);
              const _hd=Math.atan2(_pp.tx*r.dir,_pp.tz*r.dir);
              const _fx=Math.sin(_hd), _fz=Math.cos(_hd);
              const _rush=bridgeRush(r.x,r.z,_fx,_fz,r.y,r.street);
              const _be=bridgeEndNear(r.x,r.z,_fx,_fz);
              const _bl=laneBlockedAhead(r.x,r.z,_fx,_fz,r), _yd=yieldToRight(r.x,r.z,_fx,_fz,r), _bp=laneBlockedParked(r.x,r.z,_fx,_fz,r);
              _slow=(!_rush&&!_be&&(_bl||_yd||tramBlocking(r.x,r.z,_fx,_fz))); r._slow=_slow;/*v186*/
              if(!_rush&&!_bp) r._noBp=true; else r._noBp=false;
            }
            if(_slow){ r.s+=r.speed*r.dir*dt*0.12; r.waitT=(r.waitT||0)+dt; }
            else { r.s+=r.speed*r.dir*dt; if(r._noBp) r.waitT=Math.max(0,(r.waitT||0)-dt*2); }
            const tot=r.street.path.total;
            if(r.s<0||r.s>tot){
                const _end=r.s<0?0:1;
                let _links=[]; try{ _links=streetLinks(r.street,_end); }catch(e){}
                let _ord=_links.slice();
                {const _al=_ord.filter(c=>c.st._idx!==r.prevStIdx&&c.st!==r.street); if(_al.length) _ord=_al;}
                let _li=null;
                for(const _cand of _ord){
                    const _q=samplePath(_cand.st.path,_cand.s,false);
                    const _m=laneOffsetMagnitude(_cand.st)*_cand.dir;
                    if(!circleHitsBuilding({x:_q.x+(-_q.tz)*_m,z:_q.z+_q.tx*_m},BODY_RADIUS)){ _li=_cand; break; }
                }
                r.prevStIdx=r.street._idx;
                if(_li){ r.turn=(_li.st!==r.street&&r.hd!==undefined)?turnArcMake(r.x,r.z,r.hd,_li.st,_li.dir,_li.s):null; r.street=_li.st; r.dir=_li.dir; r.s=_li.s; r.uturn=0; } // P10
                else{
                    const _sp=samplePath(r.street.path,Math.max(0,Math.min(r.street.path.total,r.s)),false);
                    const _ad=adoptBridge(r.street,r.s,r.dir,r.x,r.z,Math.atan2(_sp.tx*r.dir,_sp.tz*r.dir));
                    if(_ad){ r.street=_ad.st; r.dir=_ad.dir; r.s=_ad.s; r.uturn=0; r.waitT=0; }
                    else if(r.street.oneWay){ if(r.s<0){ r.dir=1; r.s=0; } else { r.dir=-1; r.s=r.street.path.total; } r.uturn=1; r.waitT=0; continue; }
                    else if(r.s<0){r.s=0; r.dir=1;}
                    else{r.s=tot; r.dir=-1;}
                }
            }
            moverPose(r,dt);
            const dx=r.x-ppx, dz=r.z-ppz, rr=3.0, q=dx*dx+dz*dz;
            if(window.__ride){} else if(q<49&&q>1e-6&&Math.abs(playerCar.position.y-r.y)<2.5){/*v186*/
                const _mp=samplePath(r.street.path,r.s,false);
                const _mhd=Math.atan2(_mp.tx*r.dir,_mp.tz*r.dir);
                if(orientedHit(ppx,ppz,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),r.x,r.z,Math.sin(_mhd),Math.cos(_mhd),(typeof pedKillMode==='function'&&pedKillMode()?0.35:1.48),(typeof pedKillMode==='function'&&pedKillMode()?0.3:0.84),1.5,0.85,0.12)){/*v182*/
                const dd=Math.sqrt(q), push=(rr-dd)*0.9;
                r.ox=Math.max(-8,Math.min(8,(r.ox||0)+dx/dd*push));
                r.oz=Math.max(-8,Math.min(8,(r.oz||0)+dz/dd*push));
                shovePlayer(ppx-dx/dd*rr,ppz-dz/dd*rr);
                if(typeof pedKillMode==='function'&&pedKillMode()){ if(typeof trafficKill==='function') trafficKill(); } else if(lowSpeed()){ playerSpeed*=0.9; }/*v177*/ else { playerSpeed*=0.5; if(collisionCooldown<=0){ collisionCooldown=1.0; addDamage311(DMG311.car,DMGICO311.car); addWanted(1); audioCrash('car'); } }
                moverPose(r,0);
                }
            }
            // v24: выбили на тротуар — останавливается
            if((((ri+frameNo)%(_far?24:10))===0)&&!isOnRoad(r.x,r.z)&&(r.convT===undefined||performance.now()/1000-r.convT>1.5)){ // P3
                const p0=samplePath(r.street.path,r.s,false);
                const heading=Math.atan2(p0.tx*r.dir,p0.tz*r.dir);
                const fx=Math.sin(heading), fz=Math.cos(heading);
                const pitch=-Math.atan2(getRoadY(r.x+fx*1.2,r.z+fz*1.2)-getRoadY(r.x-fx*1.2,r.z-fz*1.2),2.4);
                hideInstance(r.bodyIM,r.darkIM,r.iid);
                _pkE.set(pitch,heading,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(r.x,r.y,r.z); { const _s2=r.detail?0.67:1; _pkS.set(_s2,_s2,_s2); }
                _pkM.compose(_pkP,_pkQ,_pkS);
                r.bodyIM.setMatrixAt(r.iid,_pkM); r.darkIM.setMatrixAt(r.iid,_pkM);
                r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true;
                if(parkArr) parkArr.push({x:r.x,z:r.z,x0:r.x,z0:r.z,y:r.y,facing:heading,pitch,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,detail:!!r.detail,model:r.model,convT:performance.now()/1000});
                recs.splice(ri,1);
                continue;
            }
            if(!_far&&((ri+frameNo)&1)===1){ let _qx=0,_qz=0; // P3
              const _qs=(ox,oz,cy,rad)=>{ if(Math.abs((r.y||0)-(cy||0))>2.5) return; const dx=r.x-ox,dz=r.z-oz; const q=dx*dx+dz*dz; if(q<rad*rad&&q>1e-6){ const d=Math.sqrt(q); _qx+=(dx/d)*(rad-d)*0.9; _qz+=(dz/d)*(rad-d)*0.9; } };
              const _qc=chunkOf(r.x,r.z);
              for(let _ax=-1;_ax<=1;_ax++)for(let _az=-1;_az<=1;_az++){ const _pa=parkedByChunk.get(chunkKeyOf(_qc[0]+_ax,_qc[1]+_az)); if(_pa) for(const _cc of _pa){ if(_cc===r) continue; _qs(_cc.x,_cc.z,_cc.y,2.0); } }
              const _mr0=moversByChunk.get(chunkKeyOf(_qc[0],_qc[1])); if(_mr0) for(const _oo of _mr0){ if(_oo===r) continue; _qs(_oo.x,_oo.z,_oo.y,3.0); }
              for(const _tc of trafficCars) _qs(_tc.position.x,_tc.position.z,_tc.position.y,3.0);
              if(typeof policeCars!=='undefined') for(const _pp of policeCars){ const _cc2=_pp.car||_pp; _qs(_cc2.position.x,_cc2.position.z,_cc2.position.y,3.0); }
              if(_qx||_qz){ r.ox=Math.max(-8,Math.min(8,(r.ox||0)+_qx)); r.oz=Math.max(-8,Math.min(8,(r.oz||0)+_qz)); moverPose(r,0); }
            }
            r.bodyIM.setMatrixAt(r.iid,_pkM);
            r.darkIM.setMatrixAt(r.iid,_pkM);
        }
        if(recs.length){
            const _seen=new Set();
            for(const r of recs){ if(_seen.has(r.bodyIM)) continue; _seen.add(r.bodyIM); r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true; }
        }
    }
}
/* v24: зазор до проезжей части (<0 внутри). Парковка только вне дороги. */
function roadClearance(x,z){
    let best=Infinity;
    for(const o of queryStreets(x,z,12)){
        if(o.bridge) continue;
        if(o.cls!=='main'&&o.cls!=='service') continue;
        const obb=o.bbox;
        if(x<obb.minX||x>obb.maxX||z<obb.minZ||z>obb.maxZ) continue;
        const ew=Math.max(o.width,o.cls==='main'?6:5);
        const d=distanceToPath(o.path,x,z)-ew/2;
        if(d<best) best=d;
    }
    return best;
}
function isOnRoad(x,z){ return roadClearance(x,z)<-0.3; }
function nearestRoadProject(x,z){
    let best=null,bd=Infinity;
    for(const o of queryStreets(x,z,30)){
        if(o.cls!=='main'&&o.cls!=='service') continue;
        if(o.bridge) continue;
        const d=distanceToPath(o.path,x,z);
        if(d<bd){bd=d;best=o;}
    }
    if(!best) return null;
    return {street:best,s:closestS(best.path,x,z)};
}
// v28: прячем ОБА инстанса (кузов+тёмный), иначе остаются колёса-фантомы
function hideInstance(bodyIM,darkIM,iid){
    _pkP.set(0,-100,0); _pkQ.identity(); _pkS.set(0.001,0.001,0.001);
    _pkM.compose(_pkP,_pkQ,_pkS);
    bodyIM.setMatrixAt(iid,_pkM); bodyIM.instanceMatrix.needsUpdate=true;
    darkIM.setMatrixAt(iid,_pkM); darkIM.instanceMatrix.needsUpdate=true;
}
// P2: используем уже существующие корзины interByChunk / signalsByChunk / crossingsByChunk (радиусы < CHUNK_SIZE, хватает 3x3)
function parkedPointBlocked(px,pz){
    const c=chunkOf(px,pz);
    for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
        const k=chunkKeyOf(c[0]+ax,c[1]+az);
        const il=interByChunk.get(k);
        if(il) for(const i of il){ const it=INTERSECTIONS[i]; if(Math.abs(it.x-px)>14||Math.abs(it.z-pz)>14) continue; if(Math.hypot(it.x-px,it.z-pz)<14) return true; }
        const sl=signalsByChunk.get(k);
        if(sl) for(const i of sl){ const sg=OSM_DATA.signals[i]; if(Math.abs(sg[0]-px)>12||Math.abs(sg[1]-pz)>12) continue; if(Math.hypot(sg[0]-px,sg[1]-pz)<12) return true; }
        const cl=crossingsByChunk.get(k);
        if(cl) for(const i of cl){ const cr=OSM_DATA.crossings[i]; if(Math.abs(cr.x-px)>8||Math.abs(cr.z-pz)>8) continue; if(Math.hypot(cr.x-px,cr.z-pz)<8) return true; }
    }
    return false;
}
function loadChunkParked(cx,cz,chunkKey){
    const group = new THREE.Group();
    const x0 = DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0 = DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    const spots=[];
    for(const st of chunkStreets(x0-40,x1+40,z0-40,z1+40)){ // P2
        if(st.cls!=='main'&&st.cls!=='service') continue;
        if(st.bridge) continue;
        const bb=st.bbox;
        if(bb.maxX<x0-40||bb.minX>x1+40||bb.maxZ<z0-40||bb.minZ>z1+40) continue;
        const halfW=Math.max(st.width,st.cls==='main'?6:5)/2;
        const n=Math.max(1,Math.floor(st.path.total/17));
        for(let k=0;k<=n;k++){
            const s=(k+0.5)*st.path.total/Math.max(1,n);
            const p=samplePath(st.path,s,false);
            if(p.x<x0||p.x>=x1||p.z<z0||p.z>=z1) continue;
            const side=(k%2===0)?1:-1;
            const px=p.x+(-p.tz)*side*(halfW+1.7), pz=p.z+p.tx*side*(halfW+1.7);
            if(circleHitsBuilding({x:px,z:pz},2.2)) continue;
            if(signNear(px,pz,1.6)) continue;
            if(stopBlockedAt(px,pz,2.2)) continue;/*v157*/
            if(archFloorAt(px,pz)!==null) continue;
            const onRoadCand=roadClearance(px,pz)<0.6;
            if(!onRoadCand){
                const _fc=Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0);
                const _fx=Math.sin(_fc), _fz=Math.cos(_fc);
                if(roadClearance(px+_fx*2.3,pz+_fz*2.3)<0.3||roadClearance(px-_fx*2.3,pz-_fz*2.3)<0.3) continue; }
            if(Math.hypot(px-playerCar.position.x,pz-playerCar.position.z)<4) continue;
            if(bridgeHeadroom(px,pz)<2.6) continue;
            if(bridgeDeckNear(px,pz,2.5)) continue;
            if(stairBlockAt(px,pz)) continue;
            if(onRails(px,pz,2.0)) continue;/*v259 no shoulders where rails run*/
            let bad=false;
            if(!onRoadCand){
            bad=parkedPointBlocked(px,pz); // P2: было три полных перебора INTERSECTIONS / signals / crossings на каждое место
            } // v26: на дороге проверки стоянки не нужны — там едущий
            if(bad) continue;
            // Не в дереве/светофоре (они грузятся раньше в том же чанке)
            let clash=false;
            for(const d of destructibles){
                if(d.chunkKey!==chunkKey) continue;
                if(d.kind!=='tree'&&d.kind!=='light') continue;
                if(Math.hypot(d.x-px,d.z-pz)<3){clash=true;break;}
            }
            if(clash) continue;
            let tooClose=false;
            for(const q of spots){ if(Math.hypot(q.x-px,q.z-pz)<4.2){tooClose=true;break;} }
            if(!tooClose){
                const _pc=chunkOf(px,pz);
                for(let ax=-1;ax<=1&&!tooClose;ax++)for(let az=-1;az<=1&&!tooClose;az++){
                    const arr=parkedByChunk.get(chunkKeyOf(_pc[0]+ax,_pc[1]+az));
                    if(!arr)continue;
                    for(const e of arr){ if(Math.hypot(e.x-px,e.z-pz)<4.2){tooClose=true;break;} }
                }
            }
            if(tooClose) continue;
            // v26: на дороге — сразу в полосу и ехать (см. onRoadCand): парковка только вне проезжей части
            var _pdir271=Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0); var _pfx271=Math.sin(_pdir271),_pfz271=Math.cos(_pdir271);
            const y0=getRoadY(px,pz)+0.06;/*v275 center height*/
            const fx=Math.sin(Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0)), fz=Math.cos(Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0));
            const pitch=-Math.atan2(getRoadY(px+fx*1.2,pz+fz*1.2)-getRoadY(px-fx*1.2,pz-fz*1.2),2.4);
            spots.push({x:px,z:pz,y:y0,facing:Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0),pitch,street:st,s:s,dir:(side<0?-1:1),onRoad:onRoadCand});
            if(spots.length>=10) break;
        }
        if(spots.length>=30) break;
    }
    if(!spots.length) return null;
    const parkSpots=spots.filter((c,i)=>i%2===0&&!c.onRoad); // v26: стоящие только вне дороги
    const ncol=PARKED_COLORS.length;
    const useDetP=detailedModels&&treeGeosReady();
    const detModels=useDetP?Object.keys(MODELS.cars).filter(n=>n!=='police'&&n!=='heli'&&n!=='heliLow'&&n!=='boat'&&n!=='boatLow'&&n!=='ship'&&n!=='shipLow')/*v104*/ /*v102*/:[];
    const detOff=detModels.length?Math.abs((cx*31+cz*17)|0)%detModels.length:0;
    const detSub=[];
    for(let k=0;k<CAR_MODELS_PER_CHUNK&&k<detModels.length;k++) detSub.push(detModels[(detOff+k)%detModels.length]); // P4 (было 6)
    const detIdx=(seed)=>{ if(!detSub.length) return -1; return (Math.abs((seed*2654435761)|0)+detOff)%detSub.length; };
    const DS=0.67;
    if(!useDetP){
    const nS=parkSpots.length;
    const bodyIM=makeInstanced(carBodyGeo,parkedBodyMat,nS);
    const darkIM=makeInstanced(carDarkGeo,carDarkMat,nS);
    carBodyGeo.userData.shared=true; carDarkGeo.userData.shared=true;
    bodyIM.frustumCulled=false; darkIM.frustumCulled=false;
    parkSpots.forEach((sp,idx)=>{
        _pkE.set(sp.pitch||0,sp.facing,0,'YXZ'); _pkQ.setFromEuler(_pkE);
        _pkP.set(sp.x,sp.y,sp.z); _pkS.set(1,1,1);
        const base=new THREE.Matrix4().compose(_pkP,_pkQ,_pkS);
        bodyIM.setMatrixAt(idx,base);
        bodyIM.setColorAt(idx,new THREE.Color(PARKED_COLORS[(((idx*7+cx*3+cz)%ncol)+ncol)%ncol]));
        darkIM.setMatrixAt(idx,base);
    });
    bodyIM.instanceMatrix.needsUpdate=true; darkIM.instanceMatrix.needsUpdate=true;
    if(bodyIM.instanceColor) bodyIM.instanceColor.needsUpdate=true;
    group.add(bodyIM); group.add(darkIM);
    parkedByChunk.set(chunkKey,parkSpots.map((s,i)=>({x:s.x,z:s.z,x0:s.x,z0:s.z,y:s.y,facing:s.facing,pitch:s.pitch||0,bodyIM,darkIM,iid:i,ck:chunkKey,detail:false,model:detSub[detIdx(i)],convT:performance.now()/1000})));
    } else {
      const byM=new Map();
      parkSpots.forEach((sp,idx)=>{ const mi=detIdx(idx); if(!byM.has(mi)) byM.set(mi,[]); byM.get(mi).push({sp,idx}); });
      for(const entry of byM){
        const mi=entry[0], arr=entry[1];
        const g=carGeos(detSub[mi]);
        const pIM=makeInstanced(g.paint,new THREE.MeshLambertMaterial({color:0xffffff}),arr.length);
        const dIM=makeInstanced(g.dark,detailDarkMat,arr.length);
        pIM.frustumCulled=false; dIM.frustumCulled=false;
        arr.forEach((e,k)=>{
          const sp=e.sp;
          _pkE.set(sp.pitch||0,sp.facing,0,'YXZ'); _pkQ.setFromEuler(_pkE);
          _pkP.set(sp.x,sp.y,sp.z); _pkS.set(DS,DS,DS);
          const base=new THREE.Matrix4().compose(_pkP,_pkQ,_pkS);
          pIM.setMatrixAt(k,base);
          pIM.setColorAt(k,new THREE.Color(PARKED_COLORS[(((e.idx*7+cx*3+cz)%ncol)+ncol)%ncol]));
          dIM.setMatrixAt(k,base);
          sp._bim=pIM; sp._dim=dIM; sp._iid=k; sp._mod=detSub[mi];
        });
        pIM.instanceMatrix.needsUpdate=true; dIM.instanceMatrix.needsUpdate=true;
        if(pIM.instanceColor) pIM.instanceColor.needsUpdate=true;
        group.add(pIM); group.add(dIM);
      }
      parkedByChunk.set(chunkKey,parkSpots.map((s)=>({x:s.x,z:s.z,x0:s.x,z0:s.z,y:s.y,facing:s.facing,pitch:s.pitch||0,bodyIM:s._bim,darkIM:s._dim,iid:s._iid,ck:chunkKey,detail:true,model:s._mod,convT:performance.now()/1000})));
    }
    // v49: едущие — только новые детальные модельки (как припаркованные)
    const mvCands=spots.filter((c,i)=>(i%2===1||c.onRoad)&&c.street.path.total>=25); // v27: всё с дороги — едет
    if(mvCands.length){
        const recs=[];
        if(useDetP&&detSub.length){
            const byM=new Map();
            mvCands.forEach((c,idx)=>{ const mi=(Math.abs((idx*2654435761)|0)+detOff)%detSub.length; if(!byM.has(mi)) byM.set(mi,[]); byM.get(mi).push({c,idx}); });
            for(const entry of byM){
                const mi=entry[0], arr=entry[1];
                const g=carGeos(detSub[mi]);
                const mB=makeInstanced(g.paint,new THREE.MeshLambertMaterial({color:0xffffff}),arr.length);
                const mD=makeInstanced(g.dark,detailDarkMat,arr.length);
                mB.frustumCulled=false; mD.frustumCulled=false;
                arr.forEach((e,k)=>{
                    const r={street:e.c.street,s:e.c.s,dir:e.c.dir,speed:7+Math.random()*3,bodyIM:mB,darkIM:mD,iid:k,x:e.c.x,z:e.c.z,y:e.c.y,ck:chunkKey,ox:0,oz:0,detail:true,model:detSub[mi]};
                    recs.push(r);
                    moverPose(r,0);
                    mB.setMatrixAt(k,_pkM); mD.setMatrixAt(k,_pkM);
                    mB.setColorAt(k,new THREE.Color(PARKED_COLORS[(((e.idx*5+cx*3+cz*7)%ncol)+ncol)%ncol]));
                });
                mB.instanceMatrix.needsUpdate=true; mD.instanceMatrix.needsUpdate=true;
                if(mB.instanceColor) mB.instanceColor.needsUpdate=true;
                group.add(mB); group.add(mD);
            }
        }else{
            const mBodyIM=makeInstanced(carBodyGeo,parkedBodyMat,mvCands.length);
            const mDarkIM=makeInstanced(carDarkGeo,carDarkMat,mvCands.length);
            mBodyIM.frustumCulled=false; mDarkIM.frustumCulled=false;
            mvCands.forEach((c,idx)=>{
                const r={street:c.street,s:c.s,dir:c.dir,speed:7+Math.random()*3,bodyIM:mBodyIM,darkIM:mDarkIM,iid:idx,x:c.x,z:c.z,y:c.y,ck:chunkKey,ox:0,oz:0,detail:false,model:(detSub.length?detSub[(Math.abs((idx*2654435761)|0)+detOff)%detSub.length]:undefined)};
                recs.push(r);
                moverPose(r,0);
                mBodyIM.setMatrixAt(idx,_pkM); mDarkIM.setMatrixAt(idx,_pkM);
                mBodyIM.setColorAt(idx,new THREE.Color(PARKED_COLORS[(((idx*5+cx*3+cz*7)%ncol)+ncol)%ncol]));
            });
            mBodyIM.instanceMatrix.needsUpdate=true; mDarkIM.instanceMatrix.needsUpdate=true;
            if(mBodyIM.instanceColor) mBodyIM.instanceColor.needsUpdate=true;
            group.add(mBodyIM); group.add(mDarkIM);
        }
        moversByChunk.set(chunkKey,recs);
    }
    return group;
}
function collideParked(px,pz,radius){
    const pc=chunkOf(px,pz);
    for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
        const arr=parkedByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
        if(!arr) continue;
        for(const c of arr){
            const ddx=px-c.x, ddz=pz-c.z, rr=radius+2.3, q=ddx*ddx+ddz*ddz;
            if(q<rr*rr&&q>1e-6) return {c, ddx, ddz, rr, q};
        }
    }
    return null;
}
function nudgeParked(hit){
    const c=hit.c, dd=Math.sqrt(hit.q);
    const _push=Math.max(0.15,Math.min(1.4,Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0)*0.035+0.15)); let nx=c.x+hit.ddx/dd*_push, nz=c.z+hit.ddz/dd*_push;
    const ox=nx-c.x0, oz=nz-c.z0, ol=Math.hypot(ox,oz);
    if(ol>2.5){ nx=c.x0+ox/ol*2.5; nz=c.z0+oz/ol*2.5; } // v28: толкать можно до дороги
    // v24: выбили на дорогу — начинает ехать
    if(isOnRoad(nx,nz)&&(c.convT===undefined||performance.now()/1000-c.convT>1.5)){
        const pr=nearestRoadProject(nx,nz);
        if(pr){
            const p0=samplePath(pr.street.path,pr.s,false);
            const hx=Math.sin(c.facing), hz=Math.cos(c.facing);
            let dir=1;
            if(!pr.street.oneWay&&(p0.tx*hx+p0.tz*hz)<0) dir=-1;
            const mag=laneOffsetMagnitude(pr.street)*dir;
            const lx=p0.x+(-p0.tz)*mag, lz=p0.z+p0.tx*mag;
            const arr=parkedByChunk.get(c.ck);
            if(arr){ const ix=arr.indexOf(c); if(ix>=0) arr.splice(ix,1); }
            hideInstance(c.bodyIM,c.darkIM,c.iid);
            let marr=moversByChunk.get(c.ck);
            if(!marr){ marr=[]; moversByChunk.set(c.ck,marr); }
            const y=computeDrivingY(nx,nz,c.facing);
            marr.push({street:pr.street,s:pr.s,dir,speed:8,bodyIM:c.bodyIM,darkIM:c.darkIM,iid:c.iid,ox:nx-lx,oz:nz-lz,x:nx,z:nz,y,ck:c.ck,detail:!!c.detail,model:c.model,convT:performance.now()/1000});
            const r2=marr[marr.length-1];
            moverPose(r2,0);
            c.bodyIM.setMatrixAt(c.iid,_pkM); c.darkIM.setMatrixAt(c.iid,_pkM);
            c.bodyIM.instanceMatrix.needsUpdate=true; c.darkIM.instanceMatrix.needsUpdate=true;
            return;
        }
    }
    c.x=nx; c.z=nz;
    _pkE.set(c.pitch, c.facing, 0, 'YXZ'); _pkQ.setFromEuler(_pkE);
    _pkP.set(c.x, c.y, c.z); { const _s=c.detail?0.67:1; _pkS.set(_s,_s,_s); }
    const m=new THREE.Matrix4().compose(_pkP,_pkQ,_pkS);
    c.bodyIM.setMatrixAt(c.iid, m);
    c.darkIM.setMatrixAt(c.iid, m);
    c.bodyIM.instanceMatrix.needsUpdate=true; c.darkIM.instanceMatrix.needsUpdate=true;
}

/* =========================================================
   ЧАНК-ЗАГРУЗЧИКИ: ТАБЛИЧКИ С НАЗВАНИЯМИ УЛИЦ
========================================================= */

function makeSignTexture(text){
    const canvas = document.createElement('canvas');
    canvas.width=512; canvas.height=128;
    const c = canvas.getContext('2d');
    c.fillStyle='#f4f4ef'; c.fillRect(0,0,512,128);
    c.strokeStyle='#1f3d24'; c.lineWidth=8; c.strokeRect(5,5,502,118);
    c.fillStyle='#16281a';
    let fontSize=42;
    c.font='bold '+fontSize+'px Arial';
    while(c.measureText(text).width>470 && fontSize>18){ fontSize-=2; c.font='bold '+fontSize+'px Arial'; }
    c.textAlign='center'; c.textBaseline='middle';
    c.fillText(text,256,64);
    return new THREE.CanvasTexture(canvas);
}
const signTextureCache = new Map();

const signPoleGeo=new THREE.CylinderGeometry(0.06,0.06,1.725,6);
const signPoleMat=new THREE.MeshLambertMaterial({color:0x3a3d40});
const signPlateGeo=new THREE.PlaneGeometry(0.95,0.95);
function makeRoadSignTexture(type){
    const cv=document.createElement('canvas'); cv.width=cv.height=128;
    const c=cv.getContext('2d');
    c.clearRect(0,0,128,128);
    if(type===1){
        c.fillStyle='#ffffff';
        c.beginPath(); c.moveTo(64,4); c.lineTo(124,64); c.lineTo(64,124); c.lineTo(4,64); c.closePath(); c.fill();
        c.fillStyle='#f7b500';
        c.beginPath(); c.moveTo(64,18); c.lineTo(110,64); c.lineTo(64,110); c.lineTo(18,64); c.closePath(); c.fill();
    }else if(type===0){
        c.lineWidth=13; c.strokeStyle='#d32f2f'; c.lineJoin='round';
        c.beginPath(); c.moveTo(14,30); c.lineTo(114,30); c.lineTo(64,112); c.closePath(); c.stroke();
        c.fillStyle='#ffffff';
        c.beginPath(); c.moveTo(28,38); c.lineTo(100,38); c.lineTo(64,100); c.closePath(); c.fill();
    } else if(type===3){
        c.fillStyle='#d32f2f'; c.beginPath();
        for(var k3=0;k3<8;k3++){ var a3=Math.PI/8+k3*Math.PI/4, px3=64+56*Math.cos(a3), py3=64+56*Math.sin(a3); if(k3===0){ c.moveTo(px3,py3); } else { c.lineTo(px3,py3); } }
        c.closePath(); c.fill();
        c.fillStyle='#ffffff'; c.font='bold 26px Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('STOP',64,65);
    } else if(type===4){
        c.fillStyle='#d32f2f'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.fillRect(22,54,84,20);
    } else if(type===6){
        c.fillStyle='#0d47c9'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.strokeStyle='#ffffff'; c.lineWidth=11; c.lineCap='butt';
        for(var k6=0;k6<3;k6++){ var a6=Math.PI/2+k6*2*Math.PI/3, b6=a6+1.6; c.beginPath(); c.arc(64,64,33,a6,b6); c.stroke();
            var ex6=64+33*Math.cos(b6), ey6=64+33*Math.sin(b6);
            c.fillStyle='#ffffff'; c.beginPath(); c.moveTo(ex6+13*Math.cos(b6),ey6+13*Math.sin(b6)); c.lineTo(ex6+10*Math.cos(b6+2.5),ey6+10*Math.sin(b6+2.5)); c.lineTo(ex6+10*Math.cos(b6-2.5),ey6+10*Math.sin(b6-2.5)); c.closePath(); c.fill(); }
    } else if(type===7){
        c.fillStyle='#0d47c9'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.fillRect(56,44,16,52); c.beginPath(); c.moveTo(64,18); c.lineTo(46,52); c.lineTo(82,52); c.closePath(); c.fill();
    } else if(type===8||type===14){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(34,42,60,44); c.fillRect(34,34,60,10);
        c.fillStyle='#0d47c9'; c.fillRect(39,49,50,15);
        c.fillStyle='#101418'; c.beginPath(); c.arc(46,92,8,0,Math.PI*2); c.fill(); c.beginPath(); c.arc(82,92,8,0,Math.PI*2); c.fill();
    } else if(type===9){
        c.lineWidth=13; c.strokeStyle='#d32f2f'; c.lineJoin='round';
        c.beginPath(); c.moveTo(64,14); c.lineTo(14,110); c.lineTo(114,110); c.closePath(); c.stroke();
        c.fillStyle='#ffffff'; c.beginPath(); c.moveTo(64,28); c.lineTo(30,100); c.lineTo(98,100); c.closePath(); c.fill();
        c.fillStyle='#101418'; c.beginPath(); c.arc(64,50,7,0,Math.PI*2); c.fill();
        c.strokeStyle='#101418'; c.lineWidth=6; c.lineCap='round'; c.beginPath(); c.moveTo(64,57); c.lineTo(64,76); c.moveTo(64,76); c.lineTo(56,94); c.moveTo(64,76); c.lineTo(72,94); c.moveTo(64,63); c.lineTo(54,71); c.moveTo(64,63); c.lineTo(74,71); c.stroke();
    } else if(type===10){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(44,66,40,30); c.beginPath(); c.moveTo(36,68); c.lineTo(64,44); c.lineTo(92,68); c.closePath(); c.fill();
    } else if(type===11){
        c.fillStyle='#d32f2f'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.beginPath(); c.arc(64,64,45,0,Math.PI*2); c.fill();
        c.fillStyle='#101418'; c.font='bold 26px Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('3,5т',64,65);
    } else if(type===12){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(40,32,12,58); c.beginPath(); c.moveTo(46,18); c.lineTo(32,46); c.lineTo(60,46); c.closePath(); c.fill();
        c.fillRect(66,58,12,32); c.beginPath(); c.moveTo(96,52); c.lineTo(68,40); c.lineTo(68,64); c.closePath(); c.fill();
    } else if(type===13){
        c.fillStyle='#ffffff'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.lineWidth=10; c.strokeStyle='#d32f2f'; c.beginPath(); c.arc(64,64,52,0,Math.PI*2); c.stroke();
        c.fillStyle='#d32f2f'; c.fillRect(42,40,9,34); c.beginPath(); c.moveTo(46,90); c.lineTo(34,70); c.lineTo(58,70); c.closePath(); c.fill();
        c.fillStyle='#101418'; c.fillRect(77,54,9,34); c.beginPath(); c.moveTo(81,38); c.lineTo(69,58); c.lineTo(93,58); c.closePath(); c.fill();
    } else if(type===15){
        c.lineWidth=13; c.strokeStyle='#d32f2f'; c.lineJoin='round';
        c.beginPath(); c.moveTo(14,30); c.lineTo(114,30); c.lineTo(64,112); c.closePath(); c.stroke();
        c.fillStyle='#ffffff'; c.beginPath(); c.moveTo(28,38); c.lineTo(100,38); c.lineTo(64,100); c.closePath(); c.fill();
    } else if(type===16){
        c.fillStyle='#d32f2f'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.beginPath(); c.arc(64,64,45,0,Math.PI*2); c.fill();
    } else if(type===17){
        c.fillStyle='#0d47c9'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
    } else if(type===18){
        c.fillStyle='#5a5f66'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(60,14,8,100);
    } else if(type===19){
        c.fillStyle='#5a5f66'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(50,14,8,100); c.fillRect(70,14,8,100);
    } else if(type===20){
        c.fillStyle='#5a5f66'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(24,20,80,12); c.fillRect(60,40,8,74);
    } else if(type===21){
        c.fillStyle='#5a5f66'; c.fillRect(6,6,116,116);
        c.fillStyle='#f7b500'; c.fillRect(88,14,8,100);
    } else if(type===22){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(28,58,72,10); c.fillRect(34,68,10,32); c.fillRect(84,68,10,32);
    } else if(type===23){
        c.fillStyle='#0d47c9'; c.fillRect(6,30,116,68);
        c.strokeStyle='#ffffff'; c.lineWidth=6; c.strokeRect(12,36,104,56);
        c.fillStyle='#ffffff'; c.fillRect(28,50,72,8); c.fillRect(28,66,48,8);
    } else if(type===24){
        c.fillStyle='#d32f2f'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.beginPath(); c.arc(64,64,45,0,Math.PI*2); c.fill();
        c.fillStyle='#101418'; c.font='bold 34px Arial'; c.textAlign='center'; c.textBaseline='middle'; c.fillText('40',64,65);
    } else if(type===25){
        c.fillStyle='#0d47c9'; c.beginPath(); c.arc(64,64,58,0,Math.PI*2); c.fill();
        c.strokeStyle='#d32f2f'; c.lineWidth=12; c.beginPath(); c.arc(64,64,52,0,Math.PI*2); c.stroke();
        c.beginPath(); c.moveTo(28,28); c.lineTo(100,100); c.moveTo(100,28); c.lineTo(28,100); c.stroke();
    } else if(type===26){
        c.fillStyle='#101418'; c.fillRect(14,14,100,100);
        c.strokeStyle='#2ee66b'; c.lineWidth=12; c.lineCap='butt';
        c.beginPath(); c.moveTo(30,64); c.lineTo(82,64); c.moveTo(64,46); c.lineTo(84,64); c.lineTo(64,82); c.stroke();
    } else if(type===27){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.beginPath(); c.arc(64,36,10,0,Math.PI*2); c.fill();
        c.strokeStyle='#ffffff'; c.lineWidth=9; c.lineCap='round'; c.beginPath(); c.moveTo(64,48); c.lineTo(64,76); c.moveTo(64,76); c.lineTo(52,102); c.moveTo(64,76); c.lineTo(76,102); c.moveTo(64,56); c.lineTo(50,68); c.moveTo(64,56); c.lineTo(78,68); c.stroke();
    } else if(type===28){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(40,30,10,56); c.beginPath(); c.moveTo(57,12); c.lineTo(35,42); c.lineTo(55,42); c.closePath(); c.fill();
        c.fillRect(78,42,10,56); c.beginPath(); c.moveTo(61,116); c.lineTo(83,86); c.lineTo(73,86); c.closePath(); c.fill();
    } else if(type===29){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.strokeStyle='#ffffff'; c.lineWidth=10;
        c.beginPath(); c.moveTo(24,104); c.lineTo(104,24); c.moveTo(44,104); c.lineTo(104,44); c.moveTo(24,84); c.lineTo(84,24); c.stroke();
    } else if(type===30){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(28,88,72,10); c.fillRect(28,70,52,10); c.fillRect(28,52,32,10); c.fillRect(28,34,14,10);
    } else if(type===31){
        c.fillStyle='#0d47c9'; c.fillRect(6,6,116,116);
        c.fillStyle='#ffffff'; c.fillRect(16,30,56,40); c.fillStyle='#0d47c9'; c.fillRect(21,44,46,12);
        c.fillStyle='#101418'; c.beginPath(); c.arc(30,76,7,0,Math.PI*2); c.fill(); c.beginPath(); c.arc(60,76,7,0,Math.PI*2); c.fill();
        c.fillStyle='#ffffff'; c.fillRect(83,26,10,60); c.beginPath(); c.moveTo(68,86); c.lineTo(108,86); c.lineTo(88,110); c.closePath(); c.fill();
    } else if(type===32){
        c.fillStyle='#101418'; c.fillRect(34,6,60,116);
        c.fillStyle='#3a3f45'; c.beginPath(); c.arc(64,32,11,0,Math.PI*2); c.fill(); c.beginPath(); c.arc(64,64,11,0,Math.PI*2); c.fill();
        c.fillStyle='#e02020'; c.beginPath(); c.arc(64,96,11,0,Math.PI*2); c.fill();
    } else if(type===33){
        c.fillStyle='#101418'; c.fillRect(34,6,60,116);
        c.fillStyle='#3a3f45'; c.beginPath(); c.arc(64,64,11,0,Math.PI*2); c.fill(); c.beginPath(); c.arc(64,96,11,0,Math.PI*2); c.fill();
        c.fillStyle='#f7b500'; c.beginPath(); c.arc(64,32,11,0,Math.PI*2); c.fill();
    } else{
        c.fillStyle='#0d47c9';
        c.fillRect(6,6,116,116);
        c.strokeStyle='#ffffff'; c.lineWidth=7;
        c.beginPath(); c.moveTo(64,18); c.lineTo(104,78); c.lineTo(24,78); c.closePath(); c.stroke();
        c.fillStyle='#ffffff';
        c.fillRect(30,88,68,7); c.fillRect(30,99,68,7);
        c.fillStyle='#101418';
        c.beginPath(); c.arc(64,52,7,0,Math.PI*2); c.fill();
        c.fillRect(60,59,8,14);
    }
    return new THREE.CanvasTexture(cv);
}
const signPlateMats=[0,1,2,3,4,6,7,8,9,10,11,12,13,14,15].map(k=>new THREE.MeshBasicMaterial({map:makeRoadSignTexture(k),transparent:true,side:THREE.DoubleSide}));
const _sm4=new THREE.Matrix4();
const FLAG_CACHE={};
function flagTex(code){
    if(FLAG_CACHE[code]) return FLAG_CACHE[code];
    const cv=document.createElement('canvas'); cv.width=30; cv.height=20;
    const c=cv.getContext('2d');
    const R=(x,y,w,h,col)=>{ c.fillStyle=col; c.fillRect(x,y,w,h); };
    const C=(x,y,r,col)=>{ c.fillStyle=col; c.beginPath(); c.arc(x,y,r,0,Math.PI*2); c.fill(); };
    const LN=(x1,y1,x2,y2,w,col)=>{ c.strokeStyle=col; c.lineWidth=w; c.beginPath(); c.moveTo(x1,y1); c.lineTo(x2,y2); c.stroke(); };
    const STAR=(x,y,r,col)=>{ c.fillStyle=col; c.beginPath(); for(let i=0;i<5;i++){ const a=-Math.PI/2+i*2*Math.PI/5; c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r); const a2=a+Math.PI/5; c.lineTo(x+Math.cos(a2)*r*0.42,y+Math.sin(a2)*r*0.42); } c.closePath(); c.fill(); };
    if(code==='uk'){ R(0,0,30,10,'#2f6fd6'); R(0,10,30,10,'#ffd34d'); }
    else if(code==='en'){ R(0,0,30,20,'#1a2a6c'); LN(0,0,30,20,5,'#ffffff'); LN(30,0,0,20,5,'#ffffff'); LN(15,0,15,20,9,'#ffffff'); LN(0,10,30,10,9,'#ffffff'); LN(15,0,15,20,5,'#c8102e'); LN(0,10,30,10,5,'#c8102e'); }
    else if(code==='ru'){ R(0,0,30,7,'#f5f5f5'); R(0,7,30,7,'#0039a6'); R(0,13,30,7,'#d52b1e'); }
    else if(code==='fr'){ R(0,0,10,20,'#0055a4'); R(10,0,10,20,'#f5f5f5'); R(20,0,10,20,'#ef4135'); }
    else if(code==='de'){ R(0,0,30,7,'#151515'); R(0,7,30,7,'#dd0000'); R(0,13,30,6,'#ffce00'); }
    else if(code==='es'){ R(0,0,30,5,'#aa151b'); R(0,5,30,10,'#f1bf00'); R(0,15,30,5,'#aa151b'); }
    else if(code==='it'){ R(0,0,10,20,'#009246'); R(10,0,10,20,'#f5f5f5'); R(20,0,10,20,'#ce2b37'); }
    else if(code==='zh'){ R(0,0,30,20,'#de2910'); STAR(6,6,4,'#ffde00'); STAR(13,3,1.5,'#ffde00'); STAR(15,6,1.5,'#ffde00'); STAR(15,9,1.5,'#ffde00'); STAR(13,12,1.5,'#ffde00'); }
    else if(code==='ja'){ R(0,0,30,20,'#f5f5f5'); C(15,10,5,'#bc002d'); }
    else if(code==='ar'){ R(0,0,30,20,'#0b7a3e'); R(0,8,30,4,'#f5f5f5'); }
    else if(code==='hi'){ R(0,0,30,7,'#ff9933'); R(0,7,30,6,'#f5f5f5'); R(0,13,30,7,'#138808'); C(15,10,3,'#000080'); }
    else { R(0,0,30,20,'#666'); }
    const tx=new THREE.CanvasTexture(cv);
    FLAG_CACHE[code]=tx; return tx;
}
function initSplashLangs(){
    try{
        if(document.getElementById('splashLangs')) return;
        const sub=document.querySelector('.sp-sub');
        if(!sub||!sub.parentNode) return;
        const d=document.createElement('div');
        d.id='splashLangs';
        d.style.cssText='display:flex;gap:4px;flex-wrap:wrap;justify-content:center;margin:2px 0;max-width:92vw;';
        sub.parentNode.insertBefore(d,sub.nextSibling);
        renderSplashLangs();
        try{
            if(!document.getElementById('distHint')){
                const dh=document.createElement('div');
                dh.id='distHint';
                dh.style.cssText='font-size:13px;color:#9fd0ff;letter-spacing:.5px;margin:2px 0;max-width:92vw;';
                d.parentNode.insertBefore(dh,d.nextSibling);
            }
            updateDistHint();
        }catch(e){}
        try{
            if(!document.getElementById('splashHelp')){
                const hb=document.createElement('button');
                hb.id='splashHelp';
                hb.style.cssText='margin:4px 0;padding:6px 18px;border-radius:10px;border:1px solid #ff8800;background:linear-gradient(180deg,#ffe9a8,#f5b942);color:#3a2400;font-weight:bold;cursor:pointer;';
                hb.addEventListener('click',()=>{ try{showHelp();}catch(e){} });
                const _hp=document.querySelector('.sp-help');
                if(_hp&&_hp.parentNode) _hp.parentNode.insertBefore(hb,_hp.nextSibling);
                else d.parentNode.insertBefore(hb,d.nextSibling);
            }
            updateSplashHelp();
        }catch(e){}
    }catch(e){}
}
function renderSplashLangs(){
    const el=document.getElementById('splashLangs');
    if(!el) return;
    el.innerHTML='';
    const langs=[['uk','УКР'],['en','EN'],['ru','РУ'],['fr','FR'],['de','DE'],['es','ES'],['it','IT'],['zh','中文'],['ja','日本'],['ar','عربي'],['hi','हिं']];
    for(const pr of langs){
        const code=pr[0], label=pr[1];
        const b=document.createElement('button');
        b.style.cssText='margin:0 0 4px 0;padding:3px 5px;border-radius:8px;font-size:11px;cursor:pointer;display:inline-flex;align-items:center;gap:4px;white-space:nowrap;min-height:24px;border:2px solid '+(SAVE.settings.lang===code?'#ffd34d':'#5a4f8f')+';background:linear-gradient(180deg,#4a4f7a,#33365a);color:#f2f2f2;';
        try{
            /*A2 splash flags: canvas copy, no toDataURL GPU readback*/
            const im=document.createElement('canvas'); im.width=30; im.height=20; im.getContext('2d').drawImage(flagTex(code).image,0,0);
            im.style.cssText='width:24px;height:16px;border-radius:2px;display:block;';
            b.appendChild(im);
        }catch(e){}
        const sp=document.createElement('span'); sp.textContent=label; b.appendChild(sp);
        b.addEventListener('click',()=>{ applyLang(code); writeSave(); renderSplashLangs(); });
        el.appendChild(b);
    }
    try{ updateSplashHelp(); updateDistHint(); }catch(e){}
}
function renderLangs(){
    const el=document.getElementById('langRow');
    if(!el) return;
    el.innerHTML='';
    const langs=[['uk','УКР'],['en','EN'],['ru','РУ'],['fr','FR'],['de','DE'],['es','ES'],['it','IT'],['zh','中文'],['ja','日本'],['ar','عربي'],['hi','हिं']];
    for(const pr of langs){
        const code=pr[0], label=pr[1];
        const b=document.createElement('button');
        b.style.cssText='margin:0 4px 4px 0;padding:3px 5px;border-radius:8px;border:2px solid '+(SAVE.settings.lang===code?'#ffd34d':'#5a4f8f')+';background:linear-gradient(180deg,#4a4f7a,#33365a);color:#f2f2f2;cursor:pointer;font-size:11px;display:inline-flex;align-items:center;gap:4px;';
        try{
            /*A2 settings flags: canvas copy, no toDataURL GPU readback*/
            const im=document.createElement('canvas'); im.width=30; im.height=20; im.getContext('2d').drawImage(flagTex(code).image,0,0);
            im.style.cssText='width:26px;height:17px;border-radius:2px;display:block;';
            b.appendChild(im);
        }catch(e){}
        const sp=document.createElement('span'); sp.textContent=label; b.appendChild(sp);
        b.addEventListener('click',()=>{ applyLang(code); writeSave(); buildSettings(); });
        el.appendChild(b);
    }
}
const ROAD_SIGNS=[];
const roadSignsByChunk=new Map();
(function(){
    const put=(x,z,rot,type)=>{
        if(circleHitsBuilding({x,z},0.7)) return;
        if(onRails(x,z,1.5)) return;
        if(archFloorAt(x,z)!==null) return;
        for(const st of queryStreets(x,z,14)){
            if(st.cls!=='main'&&st.cls!=='service') continue;
            const hw=Math.max(st.width,st.cls==='main'?6:5)/2;
            if(distanceToPath(st.path,x,z)<hw+1.0) return;
        }
        ROAD_SIGNS.push({x,z,rot,type});
        const cc=chunkOf(x,z);
        bucketPush(roadSignsByChunk,chunkKeyOf(cc[0],cc[1]),ROAD_SIGNS.length-1);
    };
    for(const it of INTERSECTIONS){
        const sig=Math.max(it.w1,it.w2)>=8.5;
        const mainIs1=it.w1>=it.w2;
        const arms=[{dx:it.dx1,dz:it.dz1,w:it.w1,main:mainIs1},{dx:-it.dx1,dz:-it.dz1,w:it.w1,main:mainIs1},
                    {dx:it.dx2,dz:it.dz2,w:it.w2,main:!mainIs1},{dx:-it.dx2,dz:-it.dz2,w:it.w2,main:!mainIs1}];
        for(const a of arms){
            const crossHalf=((a.w===it.w1)?it.w2:it.w1)/2;
            const ownHalf=a.w/2;
            const px=-a.dz, pz=a.dx;
            const sx=it.x+a.dx*(crossHalf+5.5)+px*(ownHalf+1.4);
            const sz=it.z+a.dz*(crossHalf+5.5)+pz*(ownHalf+1.4);
            const rot=Math.atan2(a.dx,a.dz);
            if(sig){ put(sx,sz,rot,a.main?1:0); }
            else if((it.w1>=6||it.w2>=6)&&!a.main){ put(sx,sz,rot,0); }
        }
        if(sig){
            for(const a of arms){
                if(!a.main) continue;
                const crossHalf=((a.w===it.w1)?it.w2:it.w1)/2;
                const ownHalf=a.w/2;
                const px=-a.dz, pz=a.dx;
                put(it.x+a.dx*(crossHalf+5.5)-px*(ownHalf+1.4),it.z+a.dz*(crossHalf+5.5)-pz*(ownHalf+1.4),Math.atan2(a.dx,a.dz),2);
            }
        }
    }
})();
// v57: знаки не спавнятся в машинках; дорожные знаки сбиваются без звезд розыска
const signFallByChunk=new Map();
const _sgM=new THREE.Matrix4(), _sgQ=new THREE.Quaternion(), _sgE=new THREE.Euler(), _sgP=new THREE.Vector3(), _sgS=new THREE.Vector3(1,1,1), _sgT1=new THREE.Matrix4();
function signNear(x,z,r){
    try{
        const pc=chunkOf(x,z);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const rl=roadSignsByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(rl) for(const si of rl){ const s=ROAD_SIGNS[si]; if(!s) continue; const dx=s.x-x,dz=s.z-z; if(dx*dx+dz*dz<r*r) return true; }
            const sl=signsByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(sl) for(const si of sl){ const s=SIGN_POINTS[si]; if(!s) continue; const dx=s.x-x,dz=s.z-z; if(dx*dx+dz*dz<r*r) return true; }
        }
    }catch(e){}
    return false;
}
const streetFallByChunk=new Map();
function updateStreetSignHits(dt){
    if(paused||gameEnded) return;
    try{
        const px=playerCar.position.x, pz=playerCar.position.z;
        const pc=chunkOf(px,pz);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const arr=streetFallByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(!arr) continue;
            for(const r of arr){
                const dx=px-r.x, dz=pz-r.z;
                const q=dx*dx+dz*dz;
                if(!r.falling&&q<1.4*1.4&&Math.abs(playerCar.position.y-r.y)<2.5){
                    if(lowSpeed()){ const _sl=Math.hypot(dx,dz)||1; shovePlayer(px+dx/_sl*0.4,pz+dz/_sl*0.4); }
                    else { r.falling=true; try{ audioCrash('light'); }catch(e){} try{ addDamage311(DMG311.light,DMGICO311.light); }catch(e){} try{ addWanted(1); }catch(e){} }
                }
                if(r.falling&&r.tip<1.35){
                    r.tip=Math.min(1.35,r.tip+dt*3.2);
                    _sgE.set(r.tip,r.rot,0,'YXZ'); _sgQ.setFromEuler(_sgE);
                    _sgP.set(r.x,r.y,r.z);
                    _sgM.compose(_sgP,_sgQ,_sgS);
                    _sgT1.makeTranslation(0,r.poleH/2,0); _sgM.multiply(_sgT1);
                    r.pole.matrixAutoUpdate=false; r.pole.matrix.copy(_sgM);
                    for(const pl of r.plates){
                        _sgE.set(r.tip,pl.yaw,0,'YXZ'); _sgQ.setFromEuler(_sgE);
                        _sgM.compose(_sgP,_sgQ,_sgS);
                        _sgT1.makeTranslation(0,pl.h,pl.off); _sgM.multiply(_sgT1);
                        pl.m.matrixAutoUpdate=false; pl.m.matrix.copy(_sgM);
                    }
                }
            }
        }
    }catch(e){}
}
function updateSignHits(dt){
    if(paused||gameEnded) return;
    try{
        const px=playerCar.position.x, pz=playerCar.position.z;
        const pc=chunkOf(px,pz);
        for(let ax=-1;ax<=1;ax++)for(let az=-1;az<=1;az++){
            const arr=signFallByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(!arr) continue;
            for(const r of arr){
                const dx=px-r.x, dz=pz-r.z;
                const q=dx*dx+dz*dz;
                if(!r.falling&&q<1.4*1.4&&Math.abs(playerCar.position.y-r.y)<2.5){
                    if(lowSpeed()){ const _sl=Math.hypot(dx,dz)||1; shovePlayer(px+dx/_sl*0.4,pz+dz/_sl*0.4); }
                    else { r.falling=true; try{ audioCrash('light'); }catch(e){} try{ addDamage311(DMG311.sign,DMGICO311.sign); }catch(e){} try{ addWanted(1); }catch(e){} }
                }
                if(r.falling&&r.tip<1.35){
                    r.tip=Math.min(1.35,r.tip+dt*3.2);
                    _sgE.set(r.tip,r.rot,0,'YXZ'); _sgQ.setFromEuler(_sgE);
                    _sgP.set(r.x,r.y,r.z);
                    _sgM.compose(_sgP,_sgQ,_sgS);
                    _sgT1.makeTranslation(0,0.86,0); _sgM.multiply(_sgT1);
                    r.bodyIM.setMatrixAt(r.biid,_sgM);
                    r.bodyIM.instanceMatrix.needsUpdate=true;
                    _sgE.set(r.tip,r.rot,0,'YXZ'); _sgQ.setFromEuler(_sgE);
                    _sgM.compose(_sgP,_sgQ,_sgS);
                    _sgT1.makeTranslation(0,2.15,0); _sgM.multiply(_sgT1);
                    r.plateIM.setMatrixAt(r.piid,_sgM);
                    r.plateIM.instanceMatrix.needsUpdate=true;
                }
            }
        }
    }catch(e){}
}
function loadChunkRoadSigns(cx,cz,chunkKey){
    const idxList=roadSignsByChunk.get(chunkKey);
    if(!idxList||!idxList.length) return null;
    const ok=[];
    for(const si of idxList){
        const s=ROAD_SIGNS[si];
        if(circleHitsBuilding({x:s.x,z:s.z},0.7)) continue;
        if(archFloorAt(s.x,s.z)!==null) continue;
        try{ if(typeof onRails==='function'&&onRails(s.x,s.z,1.5)) continue; }catch(e){console.error('[LAYER-ERR]','roadSigns',e.message);}/*v277 no signs on rails*/
        ok.push(s);
    }
    if(!ok.length) return null;
    const group=new THREE.Group();
    const poleIM=makeInstanced(signPoleGeo,signPoleMat,ok.length);
    let pi=0;
    for(const s of ok){
        _sm4.makeRotationY(s.rot);
        _sm4.setPosition(s.x,getTerrainY(s.x,s.z)+0.86,s.z);
        s._pii=pi; poleIM.setMatrixAt(pi++,_sm4);
    }
    const signRecs=[];
    const plateIMs=[null,null,null];
    poleIM.instanceMatrix.needsUpdate=true; poleIM.frustumCulled=false;
    group.add(poleIM);
    for(let ty=0;ty<16;ty++){
        const arr=ok.filter(s=>s.type===ty);
        if(!arr.length) continue;
        const im=makeInstanced(signPlateGeo,signPlateMats[ty],arr.length);
        plateIMs[ty]=im;
        let qi=0;
        for(const s of arr){
            _sm4.makeRotationY(s.rot);
            _sm4.setPosition(s.x,getTerrainY(s.x,s.z)+2.15,s.z);
            im.setMatrixAt(qi,_sm4);
            signRecs.push({x:s.x,z:s.z,y:getTerrainY(s.x,s.z),rot:s.rot,bodyIM:poleIM,biid:(s._pii||0),plateIM:im,piid:qi,tip:0,falling:false});
            qi++;
        }
        im.instanceMatrix.needsUpdate=true; im.frustumCulled=false;
        group.add(im);
    }
    signFallByChunk.set(chunkKey,signRecs);
    return group;
}
function loadChunkSigns(cx,cz,chunkKey){
    const idxList = signsByChunk.get(chunkKey);
    if(!idxList || !idxList.length) return null;

    const group = new THREE.Group();
    const streetRecs=[];
    for(const si of idxList){
        const s = SIGN_POINTS[si];
        // Знак не должен стоять на полотне никакой дороги (свой offset
        // 2.2м от кромки своей улицы проходит, а вот пересекающую улицу
        // надо отсечь здесь, в момент загрузки чанка).
        if(tooCloseToAnyStreet(s.x,s.z,0.8,null)) continue;
        if(circleHitsBuilding({x:s.x,z:s.z},0.7)) continue;
        if(archFloorAt(s.x,s.z)!==null) continue;
        try{ if(typeof onRails==='function'&&onRails(s.x,s.z,1.5)) continue; }catch(e){console.error('[LAYER-ERR]','signs',e.message);}/*v277*/
        const y = getTerrainY(s.x,s.z);

        // Столб заканчивается РОВНО у нижнего края таблички (иначе верх
        // столба перекрывал часть букв на табличке снизу)
        const plateH = 1.0, plateCenterY = 2.50;
        const poleHeight = plateCenterY - plateH/2; // = 2.05
        const pole = new THREE.Mesh(
            new THREE.CylinderGeometry(0.08,0.08,poleHeight,6),
            new THREE.MeshLambertMaterial({ color:0x3a3a3a })
        );
        pole.position.set(s.x, y+poleHeight/2, s.z);
        group.add(pole);

        let texture = signTextureCache.get(s.text);
        if(!texture){ texture = makeSignTexture(s.text); signTextureCache.set(s.text,texture); }

        // Табличка читается с ОБЕИХ сторон: два меша "спина к спине",
        // каждый со своим (НЕ зеркальным) текстом — раньше был один
        // двусторонний материал, а на его обратной стороне текст
        // автоматически отражался и читался наоборот. Теперь неважно,
        // с какой стороны подъехать — объезжать знак не нужно.
        const _spl=[];
        for(const facing of [0, Math.PI]){
            const plane = new THREE.Mesh(
                new THREE.PlaneGeometry(4.0,plateH),
                new THREE.MeshBasicMaterial({ map:texture, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 })
            );
            plane.position.set(s.x, y+plateCenterY, s.z);
            plane.rotation.y = s.rot + facing;
            plane.translateZ(facing===0?0.03:-0.03);
            group.add(plane);
            _spl.push({m:plane,h:plateCenterY,off:(facing===0?0.03:-0.03),yaw:s.rot+facing});
        }
        streetRecs.push({x:s.x,z:s.z,y:y,rot:s.rot,pole:pole,plates:_spl,poleH:poleHeight,tip:0,falling:false});
    }
    streetFallByChunk.set(chunkKey,streetRecs);
    return group;
}

/* =========================================================
   МЕНЕДЖЕР ЧАНКОВ — загрузка/выгрузка по радиусу вокруг игрока
========================================================= */

const loadedChunks = new Map(); // key -> THREE.Group

// P1: чанк больше не строится целиком за один кадр. loadChunk только регистрирует чанк и
// ставит его в очередь; processChunkJobs() строит по одной части (ground, roads, parked...) за шаг
// в пределах бюджета миллисекунд, начиная с ближайшего к игроку чанка.
const chunkJobs=new Map(); // key -> {key,cx,cz,group,i}
function loadChunk(cx,cz){
    if(!chunkInRange(cx,cz)) return;
    const key = chunkKeyOf(cx,cz);
    if(loadedChunks.has(key)) return;

    const group = new THREE.Group();
    scene.add(group);
    loadedChunks.set(key, group);            // регистрируем сразу — чтобы чанк не попал в очередь повторно
    chunkJobs.set(key,{key,cx,cz,group,i:0});
}
// Порядок шагов такой же, как был в массиве parts (важно: treesLights раньше parked — parked читает destructibles)
const CHUNK_STEPS=[
    ['ground',       (cx,cz,key)=>loadChunkGround(cx,cz)],
    ['buildings',    (cx,cz,key)=>loadChunkBuildings(cx,cz)],
    
    ['roads',        (cx,cz,key)=>loadChunkRoadsGen(cx,cz)],   // генератор: режется на куски по улицам (см. P1-6..P1-8)
    ['bridgeExtras', (cx,cz,key)=>loadChunkBridgeExtras(cx,cz)],
    ['passages',     (cx,cz,key)=>loadChunkPassages(cx,cz)],
    ['crossings',    (cx,cz,key)=>loadChunkCrossings(cx,cz)],
    ['treesLights',  (cx,cz,key)=>loadChunkTreesAndLights(cx,cz,key)],
    
    ['signs',        (cx,cz,key)=>loadChunkSigns(cx,cz,key)],
    ['roadSigns',    (cx,cz,key)=>loadChunkRoadSigns(cx,cz,key)],
    ['parked',       (cx,cz,key)=>loadChunkParked(cx,cz,key)],
    ['rails',        (cx,cz,key)=>loadChunkRails(cx,cz)],
    ['stops',        (cx,cz,key)=>loadChunkStops(cx,cz,key)],
    ['boats',        (cx,cz,key)=>loadChunkBoats(cx,cz,key)],['waterParks',   (cx,cz,key)=>loadChunkWaterParks250(cx,cz)]
];
function _nameLayer(root,layer,key){/*v321: mesh.name='<layer>:<chunkKey>', userData.chunk for layer meshes*/
    if(!root) return;
    try{ root.traverse(function(o){ if(o.isMesh){ o.name=layer+':'+key; if(!o.userData) o.userData={}; o.userData.chunk=key; } }); }
    catch(e){ console.error('[LAYER-ERR]',layer,(e&&e.message)||e); }
}
function runChunkStep(job){
    const st=CHUNK_STEPS[job.i];
    try{
        if(!job.gen){
            const p=st[1](job.cx,job.cz,job.key);
            if(p&&typeof p.next==='function'&&typeof p.throw==='function'){ job.gen=p; }   // шаг вернул генератор — выполняем кусками
            else{ job.i++; if(p){ job.group.add(p); _nameLayer(p,st[0],job.key); } }
        }
        if(job.gen){
            const r=job.gen.next();                                   // один «кусок» шага
            if(r.done){ job.gen=null; job.i++; if(r.value){ job.group.add(r.value); _nameLayer(r.value,st[0],job.key); } }
        }
    }catch(e){
        job.gen=null; job.i++;
        console.error('[LAYER-ERR]',st[0],(e&&e.message)||e);
        try{ window.__chunkErr=window.__chunkErr||{}; const ks=Object.keys(window.__chunkErr); if(ks.length<40) window.__chunkErr[job.key+':'+st[0]]=String((e&&e.message)||e); }catch(_){}
    }
    if(job.i>=CHUNK_STEPS.length) chunkJobs.delete(job.key);
}
const CHUNK_BUDGET_NEAR_MS=8, CHUNK_BUDGET_FAR_MS=3; // бюджет за кадр: чанк рядом с игроком — быстрее, дальний — медленнее
function processChunkJobs(budgetMs){
    if(!chunkJobs.size) return;
    const t0=performance.now();
    const px=playerCar.position.x, pz=playerCar.position.z;
    const NEAR2=(CHUNK_SIZE*1.6)*(CHUNK_SIZE*1.6);
    let limit=budgetMs;
    while(chunkJobs.size){
        let best=null, bd=Infinity;
        for(const j of chunkJobs.values()){
            const dx=DIST_MIN_X+(j.cx+0.5)*CHUNK_SIZE-px, dz=DIST_MIN_Z+(j.cz+0.5)*CHUNK_SIZE-pz;
            const d=dx*dx+dz*dz;
            if(d<bd){ bd=d; best=j; }
        }
        if(!best) break;
        if(limit===undefined) limit=(bd<NEAR2)?CHUNK_BUDGET_NEAR_MS:CHUNK_BUDGET_FAR_MS;
        runChunkStep(best);                                   // минимум один шаг за вызов — прогресс гарантирован
        if(performance.now()-t0>=limit) break;
    }
}

function unloadChunk(cx,cz){
    const key = chunkKeyOf(cx,cz);
    const group = loadedChunks.get(key);
    if(!group) return; try{ var _pa0=parkedByChunk.get(key); if(_pa0){ for(var _qi=0;_qi<_pa0.length;_qi++){ if(_pa0[_qi].taken) return; } } var _ma0=moversByChunk.get(key); if(_ma0){ for(var _qj=0;_qj<_ma0.length;_qj++){ if(_ma0[_qj].taken) return; } } }catch(e){}/*v185*/

    scene.remove(group);
    group.traverse(obj=>{
        if(obj.geometry && !obj.geometry.userData.shared) obj.geometry.dispose();
        if(obj.isInstancedMesh && obj.dispose) obj.dispose();
        // материалы общие для всех чанков — не удаляем
    });

    for(let i=destructibles.length-1;i>=0;i--){
        if(destructibles[i].chunkKey===key) destructibles.splice(i,1);
    }
    try{ chunkJobs.delete(key); }catch(e){} // P1
    try{ buildJobs.delete(key); }catch(e){} // v87: отмена недостроя
    parkedByChunk.delete(key);
    try{ moorIM.delete(key); }catch(e){}/*v289*/
    moversByChunk.delete(key); // v23
    for(const _vi271 of (buildingsByChunk.get(key)||[])){ try{ buildings[_vi271].vis=false; }catch(e){} }/*v271 vis reset on unload*/
    signFallByChunk.delete(key); // v57
    streetFallByChunk.delete(key); // v58

    loadedChunks.delete(key);
}

window.__sweepMap=function(maxChunks){/*v321: build every chunk layer-by-layer, validate InstancedMesh/attributes, unload; goal: empty table*/
    const rows=[];
    const seen=new WeakSet();
    function _why(o,layer,key,reason){ rows.push({chunk:key,layer:layer,why:reason,name:(o&&(o.name||o.type))||'?'}); }
    function _check(root,layer,key){
        if(!root) return;
        root.traverse(function(o){
            if(seen.has(o)) return; seen.add(o);
            if(o.isInstancedMesh){
                if(o.instanceColor==null) _why(o,layer,key,'instanceColor=null');
                if(o.instanceMatrix==null) _why(o,layer,key,'instanceMatrix=null');
                else if(o.count>o.instanceMatrix.count) _why(o,layer,key,'count '+o.count+' > matrix '+o.instanceMatrix.count);
            }
            const g=o.geometry;
            if(g){
                const A=g.attributes;
                if(!A) _why(o,layer,key,'geometry.attributes=null');
                else{ for(const k in A){ if(A[k]==null) _why(o,layer,key,'attribute '+k+'=null'); } }
            }
        });
    }
    function _disp(o){ try{ o.traverse(function(x){ try{ if(x.geometry&&!(x.geometry.userData&&x.geometry.userData.shared)) x.geometry.dispose(); if(x.isInstancedMesh&&x.dispose) x.dispose(); }catch(e){} }); }catch(e){} }
    const total=(CHUNK_MAX_CX+1)*(CHUNK_MAX_CZ+1);
    console.log('[SWEEP] start, chunks<=',total,'maxChunks',maxChunks||0);
    let done=0, rebuilt=0;
    for(let cz=0;cz<=CHUNK_MAX_CZ;cz++){
        let stop=false;
        for(let cx=0;cx<=CHUNK_MAX_CX;cx++){
            if(maxChunks&&done>=maxChunks){ stop=true; break; }
            const key=chunkKeyOf(cx,cz);
            done++;
            try{
                if(loadedChunks.has(key)){
                    _check(loadedChunks.get(key),'loaded',key);
                }else{
                    const sceneN=scene.children.length;
                    loadChunk(cx,cz);
                    const job=chunkJobs.get(key);
                    if(job){
                        let guard=0;
                        while(chunkJobs.has(key)&&guard++<5000){
                            runChunkStep(job);
                            const li=Math.max(0,Math.min(job.i-1,CHUNK_STEPS.length-1));
                            _check(job.group,CHUNK_STEPS[li][0],key);
                        }
                    }
                    try{ processBuildJobs(1e9); }catch(e){ rows.push({chunk:key,layer:'buildings',why:'build:'+String((e&&e.message)||e),name:'?'}); }
                    const g=loadedChunks.get(key);
                    _check(g,'buildings',key);
                    for(let i=scene.children.length-1;i>=sceneN;i--){ const o=scene.children[i]; if(o!==g){ try{ scene.remove(o); _disp(o); }catch(e){} } }
                    unloadChunk(cx,cz);
                    if(loadedChunks.has(key)) _check(loadedChunks.get(key),'loaded',key);
                    rebuilt++;
                }
            }catch(e){
                rows.push({chunk:key,layer:'sweep',why:String((e&&e.message)||e),name:'?'});
                try{ unloadChunk(cx,cz); }catch(e2){}
            }
            if(done%250===0) console.log('[SWEEP]',done,'/',total,'rows',rows.length);
        }
        if(stop) break;
    }
    window.__sweepTable=rows;
    console.log('[SWEEP] done: chunks',done,'rebuilt',rebuilt,'rows',rows.length);
    if(rows.length){ try{ console.table(rows.slice(0,200)); }catch(e){ console.log(JSON.stringify(rows.slice(0,50))); } }
    else console.log('[SWEEP] OK: empty (0 problems)');
    return rows;
};
let chunkUpdateTimer = 0;

const _camUp=new THREE.Vector3(0,1,0), _camOff=new THREE.Vector3(), _camTgt=new THREE.Vector3(), _camLook=new THREE.Vector3();
let mmFrame=0;
let frameNo=0; // v84: для распределения решений по кадрам
let perfT = 0, perfHold = 0; // P4
function updateChunkStreaming(dt, force){
    chunkUpdateTimer -= dt;
    if(!force && chunkUpdateTimer>0) return;
    chunkUpdateTimer = 0.35;

    const [pcx,pcz] = chunkOf(playerCar.position.x, playerCar.position.z);

    for(let dx=-LOAD_RADIUS; dx<=LOAD_RADIUS; dx++){
        for(let dz=-LOAD_RADIUS; dz<=LOAD_RADIUS; dz++){
            if(dx*dx+dz*dz > LOAD_R2) continue; // P4 (было LOAD_RADIUS*LOAD_RADIUS+1 = 5)
            loadChunk(pcx+dx, pcz+dz);
        }
    }
    for(const key of [...loadedChunks.keys()]){
        const [cx,cz] = key.split(',').map(Number);
        const ddx=cx-pcx, ddz=cz-pcz;
        if(ddx*ddx+ddz*ddz > UNLOAD_RADIUS*UNLOAD_RADIUS){
            unloadChunk(cx,cz);
        }
    }
    // v89: предиктив по вектору — грузим заранее то, куда едем (в простое и на ходу);
    // чанки мелкие (150м) оставляем: дешевле сборка и меньше памяти, чем крупные
    try{
        const _now=performance.now()/1000;
        const _ppx=playerCar.position.x, _ppz=playerCar.position.z;
        if(updateChunkStreaming._lx!==undefined&&updateChunkStreaming._lt!==undefined){
            const _dt=Math.max(0.05,_now-updateChunkStreaming._lt);
            const _vx=(_ppx-updateChunkStreaming._lx)/_dt, _vz=(_ppz-updateChunkStreaming._lz)/_dt;
            const _sp=Math.hypot(_vx,_vz);
            if(_sp>12){
                const _ax=_ppx+_vx/_sp*_sp*5.0, _az=_ppz+_vz/_sp*_sp*5.0;
                const _ac=chunkOf(_ax,_az);
                for(let _ox=-1;_ox<=1;_ox++)for(let _oz=-1;_oz<=1;_oz++){
                    const _ccx=_ac[0]+_ox, _ccz=_ac[1]+_oz;
                    const _ddx=_ccx-pcx, _ddz=_ccz-pcz;
                    if(_ddx*_ddx+_ddz*_ddz>UNLOAD_RADIUS*UNLOAD_RADIUS) continue;
                    if(!chunkInRange(_ccx,_ccz)) continue;
                    if(loadedChunks.has(chunkKeyOf(_ccx,_ccz))) continue;
                    loadChunk(_ccx,_ccz);
                }
            }
        }
        updateChunkStreaming._lx=_ppx; updateChunkStreaming._lz=_ppz; updateChunkStreaming._lt=_now;
    }catch(e){}
    if(force){ try{ processChunkJobs(Infinity); }catch(e){} } // P1: принудительная загрузка = как раньше, синхронно
}

/* =========================================================
   РАЗРУШЕНИЕ ДЕКОРАЦИЙ
========================================================= */

const FALL_DURATION=0.55, VANISH_DELAY=0.9, VANISH_DURATION=0.5;

function updateDestructibles(dt){
    for(const d of destructibles){
        if(d.state==='gone') continue;
        if(d.state==='standing'){
            const _px=(d.mesh?d.mesh.position.x:d.x), _pz=(d.mesh?d.mesh.position.z:d.z);
            const dx=playerCar.position.x-_px, dz=playerCar.position.z-_pz;
            const dist=Math.sqrt(dx*dx+dz*dz);
            if(Math.abs(playerCar.position.y-(typeof d.y==='number'?d.y:playerCar.position.y))>6) continue; // v102: с воздуха не задевает
            if(dist<(d.kind==='tree'?0.35:(d.kind==='stop'?1.6:0.3))+1.0){ if(typeof pedKillMode==='function'&&pedKillMode()){ if((window.__pedHitT||0)<performance.now()){ window.__pedHitT=performance.now()+1000; try{ playerSpeed*=0.5; }catch(e){} } continue; }/*v190*/ // v28, v102: остановки бьём по стволу, а не по кроне
                d.state='falling'; d.timer=0;
                const awayX=-dx, awayZ=-dz;
                const len=Math.sqrt(awayX*awayX+awayZ*awayZ)||1;
                d.fallAxis.set(awayZ/len,0,-awayX/len);
                if(lowSpeed()){ const _pl=Math.hypot(dx,dz)||1; shovePlayer(playerCar.position.x+dx/_pl*0.6,playerCar.position.z+dz/_pl*0.6); playerSpeed*=0.95; }
                else { playerSpeed*=0.5; addDamage311(d.kind==='tree'?DMG311.tree:(d.kind==='light'?DMG311.light:DMG311.parking),(d.kind==='tree'?DMGICO311.tree:(d.kind==='light'?DMGICO311.light:DMGICO311.parking))); addWanted(1); audioCrash(d.kind); } // v102: остановки без звезд
            }
            continue;
        }
        if(d.state==='falling'){
            d.timer+=dt;
            const t=Math.min(1,d.timer/FALL_DURATION);
            d.fallAngle=t*t*(3-2*t)*(Math.PI/2*1.05);
            if(d.mesh) d.mesh.quaternion.setFromAxisAngle(d.fallAxis, d.fallAngle);
            else { _fQ.setFromAxisAngle(d.fallAxis,d.fallAngle); applyInstanceTransform(d,_fQ,1); }
            if(t>=1){ d.state='fallen'; d.timer=0; }
        }else if(d.state==='fallen'){
            d.timer+=dt;
            if(d.timer>=VANISH_DELAY){ d.state='vanishing'; d.timer=0; }
        }else if(d.state==='vanishing'){
            d.timer+=dt;
            const t=Math.min(1,d.timer/VANISH_DURATION);
            if(d.mesh) d.mesh.scale.setScalar(Math.max(0.001,1-t));
            else { _fQ.setFromAxisAngle(d.fallAxis,d.fallAngle); applyInstanceTransform(d,_fQ,Math.max(0.001,1-t)); }
            if(t>=1){ d.state='gone'; if(d.mesh) d.mesh.visible=false; }
        }
    }
}

/* =========================================================
   CAR CREATION
========================================================= */

function createRoundedBoxMesh(width,height,depth,cornerRadius,material){
    const group = new THREE.Group();
    const r = Math.max(0.01, Math.min(cornerRadius, width/2-0.05, depth/2-0.05));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.02,width-r*2),height,depth), material));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(width,height,Math.max(0.02,depth-r*2)), material));
    const cornerGeom = new THREE.CylinderGeometry(r,r,height,12);
    const cx=width/2-r, cz=depth/2-r;
    for(const sx of [-1,1]) for(const sz of [-1,1]){
        const corner = new THREE.Mesh(cornerGeom, material);
        corner.position.set(sx*cx,0,sz*cz);
        group.add(corner);
    }
    return group;
}

function mergeGeosColored(parts){
    // parts: [{geo, color, matrix|null}] -> одна BufferGeometry с цветом
    let total=0;
    const items=parts.map(pt=>{
        let g=pt.geo;
        if(pt.matrix){ g=g.clone(); g.applyMatrix4(pt.matrix); }
        if(g.index) g=g.toNonIndexed();
        total+=g.attributes.position.count;
        return {g, color:pt.color};
    });
    const pos=new Float32Array(total*3), nor=new Float32Array(total*3), uv=new Float32Array(total*2), col=new Float32Array(total*3);
    let o=0;
    const c=new THREE.Color();
    for(const it of items){
        pos.set(it.g.attributes.position.array, o*3);
        nor.set(it.g.attributes.normal.array, o*3);
        if(it.g.attributes.uv) uv.set(it.g.attributes.uv.array, o*2);
        if(it.color!==undefined&&it.color!==null) c.set(it.color); else c.setRGB(1,1,1);
        for(let k=0;k<it.g.attributes.position.count;k++){ col[(o+k)*3]=c.r; col[(o+k)*3+1]=c.g; col[(o+k)*3+2]=c.b; }
        o+=it.g.attributes.position.count;
    }
    const out=new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos,3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor,3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv,2));
    out.setAttribute('color', new THREE.BufferAttribute(col,3));
    return out;
}
function collectPartGeos(group, color){
    const out=[];
    group.updateMatrixWorld(true);
    group.traverse(o=>{ if(o.isMesh) out.push({geo:o.geometry, color, matrix:o.matrixWorld.clone()}); });
    return out;
}
const carDarkMat = new THREE.MeshLambertMaterial({ vertexColors:true });
const _carGeos = (function(){
    const s = CAR_SCALE, dummy = new THREE.MeshBasicMaterial();
    const body = createRoundedBoxMesh(3.3*s,1.15*s,5.8*s,0.5*s, dummy);
    body.position.y=0.78*s;
    const cabin = createRoundedBoxMesh(2.5*s,0.95*s,2.9*s,0.4*s, dummy);
    cabin.position.set(0,1.48*s,-0.35*s);
    const wg = new THREE.CylinderGeometry(.55*s,.55*s,.35*s,10);
    const wheels=[];
    for(const p of [[-1.7*s,.55*s,-2*s],[1.7*s,.55*s,-2*s],[-1.7*s,.55*s,2*s],[1.7*s,.55*s,2*s]]){
        wheels.push({geo:wg, color:0x111111, matrix:new THREE.Matrix4().makeRotationZ(Math.PI/2).setPosition(p[0],p[1],p[2])});
    }
    return {
        body: mergeGeosColored(collectPartGeos(body, 0xffffff)),
        dark: mergeGeosColored(collectPartGeos(cabin, 0x202830).concat(wheels))
    };
})();
const carBodyGeo = _carGeos.body, carDarkGeo = _carGeos.dark;
function createCar(color){
    const group = new THREE.Group();
    group.userData.terrainVehicle = true;
    const _bm=new THREE.Mesh(carBodyGeo, new THREE.MeshLambertMaterial({ color }));
    _bm.userData.paint=true;
    group.add(_bm);
    group.add(new THREE.Mesh(carDarkGeo, carDarkMat));
    scene.add(group);
    return group;
}

/* =========================================================
   ПОИСК БЕЗОПАСНОЙ ТОЧКИ НА ДОРОГЕ
========================================================= */

function findClearSpawn(streetList, radius, maxTries, boundsMargin){
    for(let attempt=0; attempt<maxTries; attempt++){
        const street = streetList[Math.floor(Math.random()*streetList.length)];
        const s = Math.random()*street.path.total;
        const p = samplePath(street.path, s, false);
        if(boundsMargin && !withinDistrict(p.x,p.z,boundsMargin)) continue;
        if(circleHitsBuilding({x:p.x,z:p.z}, radius+0.6)) continue;
        if(onRails(p.x,p.z,2.5)) continue;
        if(nearTreePoint(p.x,p.z,radius+1.5)) continue;/*v263 no spawn inside trees*/
        if(signNear(p.x,p.z,radius+1.0)) continue;/*v263*/
        { let _cl263=false; try{ for(const _dd263 of destructibles){ var _k263=_dd263.kind; if(_k263!=='car'&&_k263!=='parked'&&_k263!=='tree'&&_k263!=='light') continue; if(Math.abs(_dd263.x-p.x)>150||Math.abs(_dd263.z-p.z)>150) continue; if(Math.hypot(_dd263.x-p.x,_dd263.z-p.z)<radius+2.2){ _cl263=true; break; } } }catch(e){} if(_cl263) continue; }/*v263 no spawn inside objects*/
        try{ var _pp292=samplePath(street.path,s,false); var _hw292=Math.max(street.width||6,6)/2+1.8; var _fd292=false; var _sd292=[1,-1]; for(var _qi292=0;_qi292<2;_qi292++){ var _qx292=p.x+(-_pp292.tz)*_sd292[_qi292]*_hw292, _qz292=p.z+_pp292.tx*_sd292[_qi292]*_hw292, _ok292=true; try{ if(circleHitsBuilding({x:_qx292,z:_qz292},radius+0.6)) _ok292=false; }catch(e){} try{ if(_ok292&&onRails(_qx292,_qz292,2.5)) _ok292=false; }catch(e){} try{ if(_ok292&&nearTreePoint(_qx292,_qz292,radius+1.5)) _ok292=false; }catch(e){} try{ if(_ok292&&signNear(_qx292,_qz292,radius+1.0)) _ok292=false; }catch(e){} if(_ok292){ p.x=_qx292; p.z=_qz292; _fd292=true; break; } } if(!_fd292) continue; }catch(e){}/*v292 shoulder spawn*//*v293 no center fallback*/
        return { street, s, p };
    }
    return null;
}

/* =========================================================
   PLAYER
========================================================= */

const playerCar = createCar(0x1976d2);

// Точка старта — гарантированно ХОРОШО внутри границ района (не просто
// "на длинной улице", которая может тянуться и за пределы официального
// bbox): иначе первая же синхронная загрузка чанков могла охватить
// почти пустоту за краем карты.
function applyDistrictSpawn(){
    try{
        let dn=null;
        try{ dn=(typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district'); }catch(e){ try{ dn=localStorage.getItem('cc_district'); }catch(e2){} }
        if(!dn) return;
        const _dnN=(function(){try{return String(dn||'').replace(/ +район$/,'').trim();}catch(e){return '';}})();const dd=(OSM_DATA.districts||[]).find(d=>d.name===dn||(d.name||'').replace(' район','')===dn||(function(){try{var a=String(d.name||'').replace(/ +район$/,'').trim();return a&&_dnN&&a===_dnN;}catch(e){return false;}})());
        if(!dd||!dd.p||!dd.p.length){ try{showToast('✗ '+dn,'bad');}catch(e){} return; } try{var _T140g=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){return k;};if(dn!=='@coord')showToast(_T140g('distStart')+': '+distDisplay(dn),'good');}catch(e){}
        // v101: виртуальный район — точная точка вместо рандома
        if(dd.name==='@coord'&&typeof placePlayerAt==='function'){
            try{
                if(isFinite(dd.cx)&&isFinite(dd.cz)){ placePlayerAt(dd.cx,dd.cz); return; }
            }catch(e){}
        }
        /* v147: district spawn always re-rolls a fresh random spot (no init shortcut) */
        if(!MAIN_STREETS||!MAIN_STREETS.length){ try{var _er0=dd.p[0];var _ex=0,_ez=0,_en=0;for(var _eq=0;_eq+1<_er0.length;_eq+=2){_ex+=_er0[_eq];_ez+=_er0[_eq+1];_en++;}if(_en>0&&typeof placePlayerAt==='function')placePlayerAt(_ex/_en,_ez/_en);}catch(e){} return; }
        for(let k=0;k<400;k++){
            const st=MAIN_STREETS[Math.floor(Math.random()*MAIN_STREETS.length)];
            const s=Math.random()*st.path.total;
            const p=samplePath(st.path,s,false);
            let inside=false;
            for(const ring of dd.p){ if(inFlatPoly(p.x,p.z,ring)){ inside=true; break; } }
            if(!inside) continue;
            if(circleHitsBuilding({x:p.x,z:p.z},PLAYER_RADIUS+0.6)) continue;
            if(onRails(p.x,p.z,2.5)) continue;
            playerCar.position.set(p.x,getRoadY(p.x,p.z),p.z); try{ if(typeof progFixEnvVehicle==='function') progFixEnvVehicle(); }catch(e){}/*v190*/
            try{ if(typeof pedSidewalkAdjust==='function') pedSidewalkAdjust(); }catch(e){}/*v178*/
            playerCar.rotation.y=Math.atan2(p.tx,p.tz); try{showToast(distDisplay(dn)+' @'+Math.round(playerCar.position.x)+','+Math.round(playerCar.position.z),'good');}catch(e){}
            break;
        }
        try{
            var _inD=false;
            try{ for(const ring of dd.p){ if(inFlatPoly(playerCar.position.x,playerCar.position.z,ring)){ _inD=true; break; } } }catch(e){}
            if(!_inD){
                var _sx=0,_sz=0,_sn=0;
                try{ const _r0=dd.p[0]; for(var _qi=0;_qi+1<_r0.length;_qi+=2){ _sx+=_r0[_qi]; _sz+=_r0[_qi+1]; _sn++; } }catch(e){}
                if(_sn>0&&typeof placePlayerAt==='function'){ try{ placePlayerAt(_sx/_sn,_sz/_sn); }catch(e){} }
            }
        }catch(e){}
    }catch(e){}
}
const playerSpawn = findClearSpawn(MAIN_STREETS, PLAYER_RADIUS, 400, CHUNK_SIZE*2) ||
                     findClearSpawn(MAIN_STREETS, PLAYER_RADIUS, 400, 0);
const playerStartStreet = playerSpawn.street;
const playerStartP = playerSpawn.p;

const initPlayerX = playerStartP.x, initPlayerZ = playerStartP.z;
playerCar.position.set(initPlayerX, getRoadY(initPlayerX,initPlayerZ), initPlayerZ);
try{ snapPlayerSlope263(); }catch(e){}/*v263*/
playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);

let playerSpeed=0, steering=0;

/* =========================================================
   TRAFFIC
========================================================= */

function laneCount249(st){ try{ var w=Math.max(st.width, st.cls==='main'?6:(st.cls==='service'?5:2.5)); if(st.oneWay) return w>=8?2:1; return w>=10?2:1; }catch(e){ return 1; } }
function laneOffsetMagnitude(street, lane){ const w=Math.max(street.width, street.cls==='main'?6:(street.cls==='service'?5:2.5)); var L=(typeof lane==='number')?lane:0; if(street.oneWay){ return (lane===0)?-1.2:((lane===1)?1.2:0); } return w*0.27+L*2.4; }

function placeTrafficCarOnStreet(car, street, s, direction){
    car.userData.street=street; car.userData.direction=direction; if(car.userData.lane===undefined){ try{ car.userData.lane=(laneCount249(street)>1?(Math.random()<0.5?1:0):undefined); }catch(e){ car.userData.lane=0; } } car.userData.s=s;
    if(!car.userData.speed) car.userData.speed = 6+Math.random()*7;
    for(let _ht=0;_ht<6;_ht++){ try{ const _hp=samplePath(street.path,car.userData.s,false); if(bridgeHeadroom(_hp.x,_hp.z)>2.6&&!onRails(_hp.x,_hp.z,2.0)) break; }catch(e){ break; } car.userData.s+=8*direction; if(car.userData.s<0||car.userData.s>street.path.total){ car.userData.s=s; break; } }
    const p = samplePath(street.path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street,car.userData.lane)*direction;
    const x=p.x+rx*mag, z=p.z+rz*mag;
    const heading = Math.atan2(p.tx*direction, p.tz*direction);
    car.position.set(x, computeDrivingY(x,z,heading), z);
    car.rotation.y = heading;
    for(let _st=0;_st<5;_st++){
        let _ok=true;
        for(const _oc of trafficCars){ if(_oc===car) continue; const dx=_oc.position.x-car.position.x, dz=_oc.position.z-car.position.z; if(dx*dx+dz*dz<16&&Math.abs(_oc.position.y-car.position.y)<2.5){ _ok=false; break; } }
        if(_ok) break;
        car.userData.s+=12; if(car.userData.s>street.path.total) car.userData.s-=street.path.total;
        const _pp=samplePath(street.path,car.userData.s,false);
        const _rx=-_pp.tz, _rz=_pp.tx, _mag=laneOffsetMagnitude(street,car.userData.lane)*car.userData.direction;
        const _nx=_pp.x+_rx*_mag, _nz=_pp.z+_rz*_mag;
        car.position.set(_nx,computeDrivingY(_nx,_nz,car.rotation.y),_nz);
    }
}

function createTraffic(){
    for(let i=0;i<TRAFFIC_COUNT;i++){
        const car = createCar([0xc62828,0xf9a825,0xf2f2f2,0x00a8b5,0x8e24aa,0xfb8c00][i%6]);
        const spot = findClearSpawnWeighted(TRAFFIC_RADIUS, 90);
        if(!spot) continue;
        const direction = spot.street.oneWay ? 1 : (Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car, spot.street, spot.s, direction);
        trafficCars.push(car);
    }
}

function carDistanceTo(x1,z1,x2,z2){ const dx=x1-x2,dz=z1-z2; return Math.sqrt(dx*dx+dz*dz); }

function updateTrafficTerrain(car,dt){
    const sd=1.48, angle=car.rotation.y;
    const frontX=car.position.x+Math.sin(angle)*sd, frontZ=car.position.z+Math.cos(angle)*sd;
    const backX=car.position.x-Math.sin(angle)*sd, backZ=car.position.z-Math.cos(angle)*sd;
    const frontY=computeDrivingY(frontX,frontZ,angle), backY=computeDrivingY(backX,backZ,angle);
    const slope=-Math.atan2(frontY-backY, sd*2);/*v276 nose+Z, minus like parked/movers*/
    car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, slope, Math.min(1,8*dt));
    car.rotation.x = Math.max(-0.4,Math.min(0.4,car.rotation.x));
    car.rotation.z = Math.max(-0.4,Math.min(0.4,car.rotation.z));
    const targetY = computeDrivingY(car.position.x, car.position.z, angle, car.position.y);
    car.position.y = THREE.MathUtils.lerp(car.position.y, targetY, Math.min(1,12*dt));
}

function trafficRespawn(car){
    const spot=findClearSpawnWeighted(TRAFFIC_RADIUS,90);
    if(!spot) return false;
    const direction=spot.street.oneWay?1:(Math.random()<0.5?1:-1);
    placeTrafficCarOnStreet(car,spot.street,spot.s,direction);
    car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;car.userData.esc=0;car.userData.escTotal=0;
    return true;
}
function trafficRespawnFar(car){
    for(let k=0;k<40;k++){
        const spot=findClearSpawnWeighted(TRAFFIC_RADIUS,90);
        if(!spot) return false;
        if(Math.hypot(spot.p.x-playerCar.position.x,spot.p.z-playerCar.position.z)<250) continue;
        const direction=spot.street.oneWay?1:(Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car,spot.street,spot.s,direction);
        car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;car.userData.esc=0;car.userData.escTotal=0;
        return true;
    }
    return trafficRespawn(car);
}
function trafficNudgeFree(car,rmax){
    rmax=rmax||8;
    const ox=car.position.x, oz=car.position.z;
    for(let r=1;r<=rmax;r+=1){
        for(let a=0;a<8;a++){
            const nx=ox+Math.cos(a/8*Math.PI*2)*r, nz=oz+Math.sin(a/8*Math.PI*2)*r;
            if(circleHitsBuilding({x:nx,z:nz},BODY_RADIUS)) continue;
            const pr=nearestRoadProject(nx,nz);
            if(!pr) continue;
            car.position.set(nx,computeDrivingY(nx,nz,0),nz);
            car.userData.street=pr.street; car.userData.s=pr.s;
            if(pr.street.oneWay) car.userData.direction=1;
            car.userData.lastS=car.userData.s;car.userData.lastX=nx;car.userData.lastZ=nz;car.userData.stuckT=0;car.userData.esc=0;car.userData.nudgeR=8;
            return true;
        }
    }
    return false;
}
/* P10: при переходе на другую улицу (поворот на перекрёстке) курс раньше сразу брался по касательной новой улицы: скачок до 90°,
   а позиция «подтягивалась» к новой полосе боком. Теперь на переходе строится дуга: старт — текущая позиция и курс машины,
   конец — точка на полосе новой улицы на 3.5–9 м дальше, управляющая точка — пересечение касательных. Положение на дуге
   определяется пройденным путём s по новой улице, поэтому остановки и уступы не ломают её. Повороты < 17° и развороты > 150° — без дуги.
   Кроме того, курс везде ограничен по угловой скорости (излом полилинии улицы, неудавшаяся дуга) — тоже без скачков. */
const _ta={x:0,z:0,h:0};
function turnArcMake(x0,z0,h0,st,dir,s0){
    try{
        const path=st.path;
        const _pe0=samplePath(path,Math.max(0,Math.min(path.total,s0)),false);
        let _dh0=Math.atan2(_pe0.tx*dir,_pe0.tz*dir)-h0; while(_dh0>Math.PI)_dh0-=Math.PI*2; while(_dh0<-Math.PI)_dh0+=Math.PI*2;
        const _ahead=(_dh0<0)?Math.max(2.0,Math.max(3.5,Math.min(9,path.total*0.45))*0.55):Math.max(3.5,Math.min(9,path.total*0.45));
        const sQ=Math.max(0,Math.min(path.total,s0+dir*_ahead));
        const K=Math.abs(sQ-s0); if(K<2.0) return null;
        const q=samplePath(path,sQ,false), m=laneOffsetMagnitude(st)*dir;
        const qx=q.x+(-q.tz)*m, qz=q.z+q.tx*m, h1=Math.atan2(q.tx*dir,q.tz*dir);
        let dh=h1-h0; while(dh>Math.PI) dh-=Math.PI*2; while(dh<-Math.PI) dh+=Math.PI*2;
        if(Math.abs(dh)<0.3||Math.abs(dh)>2.6) return null;
        const d0x=Math.sin(h0), d0z=Math.cos(h0), d1x=Math.sin(h1), d1z=Math.cos(h1);
        const wx=qx-x0, wz=qz-z0, det=d0x*d1z-d1x*d0z;
        if(Math.abs(det)<0.15) return null;
        const a=(wx*d1z-d1x*wz)/det, b=(d0x*wz-wx*d0z)/det;
        if(a<0.4||b<0.4||a>40||b>40) return null;
        return {st:st,dir:dir,s0:s0,K:K,x0:x0,z0:z0,cx:x0+d0x*a,cz:z0+d0z*a,x1:qx,z1:qz};
    }catch(e){ return null; }
}
function turnArcPose(T,t,o){
    const u=1-t;
    o.x=u*u*T.x0+2*u*t*T.cx+t*t*T.x1; o.z=u*u*T.z0+2*u*t*T.cz+t*t*T.z1;
    const dx=2*u*(T.cx-T.x0)+2*t*(T.x1-T.cx), dz=2*u*(T.cz-T.z0)+2*t*(T.z1-T.cz);
    o.h=Math.atan2(dx,dz);
}
function updateTrafficCar(car,dt){
    let street = car.userData.street, path=street.path;
    let dir = car.userData.direction;
        const snap={st:street,s:car.userData.s,dir:dir};
    car.userData.s += car.userData.speed*dir*dt;
    // v30b: стена впереди по полосе — считаем концом улицы
    if(car.userData.s<0 || car.userData.s>path.total){
        const end=car.userData.s<0?0:1;
        const links=streetLinks(street,end);
        if(links.length){
            let order=links.slice();
            {const _alts=order.filter(c=>c.st._idx!==car.userData.prevStIdx&&c.st._idx!==car.userData.prevStIdx2&&c.st!==street); if(_alts.length) order=_alts;}
            let li=null;
            for(const cand of order){
                const _q=samplePath(cand.st.path,cand.s,false);
                const _m=laneOffsetMagnitude(cand.st)*cand.dir;
                if(!circleHitsBuilding({x:_q.x+(-_q.tz)*_m,z:_q.z+_q.tx*_m},BODY_RADIUS)){ li=cand; break; }
            }
            car.userData.prevStIdx2=car.userData.prevStIdx;
            car.userData.prevStIdx=street._idx;
            if(li){
                car.userData.turn=(li.st!==street)?turnArcMake(car.position.x,car.position.z,car.rotation.y,li.st,li.dir,li.s):null; // P10
                car.userData.street=li.st;
                car.userData.direction=li.dir;
                car.userData.s=li.s;
                street=car.userData.street; path=street.path; dir=li.dir;
            }else{
                const _sp2=samplePath(path,Math.max(0,Math.min(path.total,car.userData.s)),false);
                const _ad2=adoptBridge(street,car.userData.s,dir,car.position.x,car.position.z,Math.atan2(_sp2.tx*dir,_sp2.tz*dir));
                if(_ad2){ car.userData.street=_ad2.st; car.userData.direction=_ad2.dir; car.userData.s=_ad2.s; street=_ad2.st; path=street.path; dir=_ad2.dir; }
                else if(car.userData.s<0){ car.userData.s=0; dir=car.userData.direction=1; }
                else{ car.userData.s=path.total; dir=car.userData.direction=-1; }
            }
        }else{
            if(car.userData.s<0){ car.userData.s=0; dir=car.userData.direction=1; }
            else{ car.userData.s=path.total; dir=car.userData.direction=-1; }
        }
    }

    street=car.userData.street; path=street.path; dir=car.userData.direction; // v30c
    const p = samplePath(path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street,car.userData.lane)*dir;
    let targetX=p.x+rx*mag, targetZ=p.z+rz*mag, _turnH=null;
    { const T=car.userData.turn; // P10
      if(T){ if(T.st!==street){ car.userData.turn=null; }
        else{ const tau=((car.userData.s-T.s0)*T.dir)/T.K; if(tau>=1||tau<0){ car.userData.turn=null; } else { turnArcPose(T,tau,_ta); targetX=_ta.x; targetZ=_ta.z; _turnH=_ta.h; } } } }

    // v30: s не убегает от позиции — иначе телепорты/невидимки на стыках
    const tdx=targetX-car.position.x, tdz=targetZ-car.position.z;
    const _hd2=Math.atan2(p.tx*dir,p.tz*dir);
    const _rush2=bridgeRush(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car.position.y,car.userData.street);
    const _be2=bridgeEndNear(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2));
    const _bl2=laneBlockedAhead(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car), _yd2=yieldToRight(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car), _bc2=bridgeCommitAhead(street,car.userData.s,dir), _tram2=tramBlocking(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2));/*v186*/
    if((!_rush2&&!_be2&&!_bc2&&_yd2)||(!_rush2&&!_be2&&_bl2)||(!_rush2&&!_be2&&_tram2)){ car.userData.s=snap.s; }/*v186*/
    else if(Math.hypot(tdx,tdz)>25){ car.userData.street=snap.st; car.userData.direction=snap.dir; car.userData.s=snap.s; }
    else{
    let tdx2=tdx, tdz2=tdz;
    { const sm=car.userData.speed*dt*2+0.5, fd=Math.hypot(tdx,tdz); if(fd>sm){ tdx2=tdx/fd*sm; tdz2=tdz/fd*sm; } }
    const ox0=car.position.x, oz0=car.position.z;
    let tok=moveWithBuildingCollision(car,tdx2,tdz2,BODY_RADIUS);
    if(!tok) tok=moveWithBuildingCollision(car,-tdz2*.8,tdx2*.8,BODY_RADIUS);
    if(!tok) tok=moveWithBuildingCollision(car,tdz2*.8,-tdx2*.8,BODY_RADIUS);
    { const gd=Math.hypot(car.position.x-ox0,car.position.z-oz0), fd0=Math.hypot(tdx,tdz); if(!tok||(fd0>2&&gd<fd0*0.3)) { car.userData.street=snap.st; car.userData.direction=snap.dir; car.userData.s=snap.s; } }
    if(!tok) tok=moveWithBuildingCollision(car,-tdz*.8,tdx*.8,BODY_RADIUS);
    if(!tok) tok=moveWithBuildingCollision(car,tdz*.8,-tdx*.8,BODY_RADIUS);
    if(!tok){ car.userData.street=snap.st; car.userData.direction=snap.dir; car.userData.s=snap.s; }
    }
    { let _ox=0,_oz=0;
      const _sr=(ox,oz,cy,rad)=>{ if(Math.abs((car.position.y||0)-(cy||0))>2.5) return; const dx=car.position.x-ox,dz=car.position.z-oz; const q=dx*dx+dz*dz; if(q<rad*rad&&q>1e-6){ const d=Math.sqrt(q); _ox+=(dx/d)*(rad-d)*0.5; _oz+=(dz/d)*(rad-d)*0.5; } };
      const _pc2=chunkOf(car.position.x,car.position.z);
      for(let _ax=-1;_ax<=1;_ax++)for(let _az=-1;_az<=1;_az++){ const _pa=parkedByChunk.get(chunkKeyOf(_pc2[0]+_ax,_pc2[1]+_az)); if(_pa) for(const _cc of _pa) _sr(_cc.x,_cc.z,_cc.y,2.0); }
      const _mr2=moversByChunk.get(chunkKeyOf(_pc2[0],_pc2[1])); if(_mr2) for(const _oo of _mr2) _sr(_oo.x,_oo.z,_oo.y,3.0);
      for(const _tc of trafficCars){ if(_tc===car) continue; _sr(_tc.position.x,_tc.position.z,_tc.position.y,3.0); }
      if(typeof policeCars!=='undefined') for(const _pp of policeCars){ const _cc2=_pp.car||_pp; if(_cc2===car) continue; _sr(_cc2.position.x,_cc2.position.z,_cc2.position.y,3.0); }
      if(_ox||_oz){ car.position.x+=_ox; car.position.z+=_oz; }
    }
    { // P10: курс — по дуге поворота; иначе (излом полилинии улицы, неудавшаяся дуга) — с ограничением угловой скорости
      const want=(_turnH!==null)?_turnH:Math.atan2(p.tx*dir, p.tz*dir);
      let dh=want-car.rotation.y; while(dh>Math.PI) dh-=Math.PI*2; while(dh<-Math.PI) dh+=Math.PI*2;
      const lim=Math.max(1.4,(car.userData.speed||8)*0.35)*dt;                 // рад за шаг; ~3.5 рад/с на 10 м/с
      if(_turnH!==null||Math.abs(dh)>2.6||Math.abs(dh)<=lim) car.rotation.y=want; else car.rotation.y+=Math.sign(dh)*lim;
    }
    if(car.userData.lastS===undefined){car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;}
    {const _pm=Math.hypot(car.position.x-car.userData.lastX,car.position.z-car.userData.lastZ);if(Math.abs(car.userData.s-car.userData.lastS)>6||_pm>6){car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;car.userData.esc=0;if(_pm>6)car.userData.escTotal=0;}
    else{car.userData.stuckT=(car.userData.stuckT||0)+dt;
      if(car.userData.stuckT>3){
        car.userData.stuckT=0;
        const nr=Math.min((car.userData.nudgeR||8)+4,24);
        if((car.userData.esc||0)===0){ car.userData.direction=-dir;dir=-dir; car.userData.s=Math.max(0,Math.min(path.total,car.userData.s-dir*3)); car.userData.esc=1; }
        else if(trafficNudgeFree(car,nr)){ car.userData.nudgeR=8; car.userData.escTotal=0; car.userData.esc=0; }
        else{
          car.userData.nudgeR=nr;
          if(!street.oneWay){car.userData.direction=-dir;dir=-dir;}
          car.userData.esc=(car.userData.esc||0)+1;
          if(car.userData.esc>=2){ car.userData.esc=0;
            car.userData.escTotal=(car.userData.escTotal||0)+1;
            const dp=carDistanceTo(playerCar.position.x,playerCar.position.z,car.position.x,car.position.z);
            if(dp>150){ trafficRespawn(car); car.userData.escTotal=0; }
            else if(car.userData.escTotal>=4){ if(trafficRespawnFar(car)){ car.userData.escTotal=0; } }
            else { trafficNudgeFree(car,24); } }
        }
      }}}

    { const u=car.userData;
      u.slowT=(u.slowT||0)+dt;
      if(u.slowT>10){
        u.slowT=0;
        const nx0=car.position.x, nz0=car.position.z;
        if(u.slowX!==undefined&&Math.hypot(nx0-u.slowX,nz0-u.slowZ)<15){
          const nr=24;
          if(!trafficNudgeFree(car,nr)){
            const dp=carDistanceTo(playerCar.position.x,playerCar.position.z,nx0,nz0);
            car.userData.escTotal=(car.userData.escTotal||0)+1;
            if(dp>150){ trafficRespawn(car); car.userData.escTotal=0; }
            else if(car.userData.escTotal>=4){ if(trafficRespawnFar(car)){ car.userData.escTotal=0; } }
            else if(!street.oneWay){car.userData.direction=-dir;dir=-dir;}
          } else { car.userData.escTotal=0; }
        }
        u.slowX=nx0; u.slowZ=nz0;
      } }
    updateTrafficTerrain(car,dt);
    clampAboveTerrain(car, TRAFFIC_RADIUS, 0.05);
    bridgeRailClamp(car, TRAFFIC_RADIUS);
}

// P3: 130 трафик-машин раскиданы по всему городу (~500 км2), почти все далеко от игрока.
//  < 200 м  — полная симуляция каждый кадр
//  200-400 м — каждый 2-й кадр (dt копится и передаётся целиком)
//  > 400 м  — каждый 8-й кадр (dt копится, максимум 0.5 с)
//  > 380 м  — машина скрыта (туман 360 м всё равно закрашивает её, но draw call тратился)
//  > 700 м  — если рядом с игроком мало трафика, машина переносится в кольцо впереди игрока (250-360 м)
const TRAFFIC_FULL2=200*200, TRAFFIC_MID2=400*400, TRAFFIC_HIDE2=380*380, TRAFFIC_RECYCLE2=700*700;
const TRAFFIC_NEAR_TARGET=36;   // сколько машин стараемся держать в радиусе 400 м вокруг игрока
let _trRecT=0;
function trafficRespawnRing(car){
    const px=playerCar.position.x, pz=playerCar.position.z;
    for(let k=0;k<14;k++){
        const h=playerCar.rotation.y+(Math.random()-0.5)*2.6, rr=250+Math.random()*110;
        const qx=px+Math.sin(h)*rr, qz=pz+Math.cos(h)*rr;
        const cands=[];
        for(const st of queryStreets(qx,qz,30)){ if(TRAFFIC_SET.has(st)) cands.push(st); }
        if(!cands.length) continue;
        const st=cands[(Math.random()*cands.length)|0];
        const s=closestS(st.path,qx,qz);
        const p=samplePath(st.path,s,false);
        const dd=Math.hypot(p.x-px,p.z-pz);
        if(dd<200||dd>420) continue;
        if(circleHitsBuilding({x:p.x,z:p.z},TRAFFIC_RADIUS+0.6)) continue;
        if(onRails(p.x,p.z,2.5)) continue;
        const direction=st.oneWay?1:(Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car,st,s,direction);
        const u=car.userData;
        u.lastS=u.s; u.lastX=car.position.x; u.lastZ=car.position.z; u.stuckT=0; u.esc=0; u.escTotal=0; u._acc=0;
        return true;
    }
    return false;
}
function updateTraffic(dt){
    const px=playerCar.position.x, pz=playerCar.position.z;
    _trRecT+=dt;
    let doRecycle=false; if(_trRecT>=1){ _trRecT=0; doRecycle=true; }
    let nearCnt=0;
    if(doRecycle){
        for(let i=0;i<trafficCars.length;i++){ const c=trafficCars[i]; const dx=c.position.x-px, dz=c.position.z-pz; if(dx*dx+dz*dz<TRAFFIC_MID2) nearCnt++; }
    }
    let recycled=0;
    for(let i=0;i<trafficCars.length;i++){
        const car=trafficCars[i], u=car.userData; if(u.taken) continue;/*v181*/
        let dx=car.position.x-px, dz=car.position.z-pz, d2=dx*dx+dz*dz;
        if(doRecycle&&d2>TRAFFIC_RECYCLE2&&nearCnt<TRAFFIC_NEAR_TARGET&&recycled<2){
            if(trafficRespawnRing(car)){ recycled++; nearCnt++; dx=car.position.x-px; dz=car.position.z-pz; d2=dx*dx+dz*dz; }
        }
        const vis=d2<TRAFFIC_HIDE2; if(car.visible!==vis) car.visible=vis;
        u._acc=(u._acc||0)+dt;
        const every=d2<TRAFFIC_FULL2?1:(d2<TRAFFIC_MID2?2:8);
        if(every>1&&((frameNo+i)%every)!==0) continue;
        const step=Math.min(u._acc,0.5); u._acc=0;
        updateTrafficCar(car,step);
    }
}

/* =========================================================
   POLICE
========================================================= */

function findPoliceStart(){
    // v34: сначала ищем улицу РЯДОМ с игроком через индекс (не случайно по карте)
    const near=[];
    for(const st of queryStreets(initPlayerX,initPlayerZ,250)){
        if(st.cls!=='main'||st.bridge) continue;
        if(st.path.total<40) continue;
        near.push(st);
    }
    for(let i=0;i<80&&near.length;i++){
        const st=near[Math.floor(Math.random()*near.length)];
        const s=20+Math.random()*Math.max(1,st.path.total-40);
        const p=samplePath(st.path,s,false);
        if(circleHitsBuilding({x:p.x,z:p.z},POLICE_RADIUS+0.6)) continue;
        const d=carDistanceTo(p.x,p.z,initPlayerX,initPlayerZ);
        if(d>60&&d<250) return {street:st,s:s,p:p};
    }
    for(let i=0;i<60;i++){
        const spot=findClearSpawn(MAIN_STREETS,POLICE_RADIUS,40,0);
        if(!spot) continue;
        const d=carDistanceTo(spot.p.x,spot.p.z,initPlayerX,initPlayerZ);
        if(d<800) return spot;
    }
    return findClearSpawn(MAIN_STREETS,POLICE_RADIUS,200,0);
}
const policeSpawn = findPoliceStart();
const policeStartStreet = policeSpawn.street;
const policeStartP = policeSpawn.p;

// Полиция хранится массивом: за каждый собранный чекпоинт в игру
// добавляется ещё одна патрульная машина рядом с местом предыдущего
// чекпоинта — погоня постепенно усложняется.
const policeCars = [];

function createPoliceCar(x, z, heading){
    const car = createCar(0xc62828);
    car.position.set(x, getRoadY(x,z), z);
    car.rotation.y = heading!==undefined ? heading : Math.PI;

    const lightBar = new THREE.Group();
    lightBar.scale.setScalar(0.671);
    const lightBase = new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.45), new THREE.MeshLambertMaterial({ color:0x202020 }));
    lightBase.position.y=1.5; lightBar.add(lightBase);/*v159*/
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0xff0000 }));
    redLight.position.set(-.48,1.72,0); lightBar.add(redLight);/*v159*/
    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0x222244 }));
    blueLight.position.set(.48,1.72,0); lightBar.add(blueLight);/*v159*/
    car.add(lightBar);
    const redPoint = new THREE.PointLight(0xff0000,0,30); redPoint.position.set(-.32,1.54,0); car.add(redPoint);
    const bluePoint = new THREE.PointLight(0x0066ff,0,30); bluePoint.position.set(.32,1.54,0); car.add(bluePoint);

    const entry = { car, speed:0, redLight, blueLight, redPoint, bluePoint,
        street:null, s:0, dir:1, los:true, losT:0, lastX:x, lastZ:z, stuckT:0, unstuckT:0, roadT:0, prevSt:-1 };
    policeCars.push(entry);
    const _pr0=policeProjectToRoad(x,z); if(_pr0){ entry.street=_pr0.street; entry.s=_pr0.s; }
    return entry;
}

createPoliceCar(policeStartP.x, policeStartP.z, Math.PI);

function updatePoliceTerrain(p, dt){
    const car = p.car;
    const sd=1.48, angle=car.rotation.y;
    const frontX=car.position.x+Math.sin(angle)*sd, frontZ=car.position.z+Math.cos(angle)*sd;
    const backX=car.position.x-Math.sin(angle)*sd, backZ=car.position.z-Math.cos(angle)*sd;
    const targetY = computeDrivingY(car.position.x, car.position.z, angle, car.position.y);
    // v85: наклон по порогу
    if(!p._tc||Math.hypot(car.position.x-p._tc.x,car.position.z-p._tc.z)>1.5||(frameNo-p._tc.n)>30){
        const frontY=computeDrivingY(frontX,frontZ,angle), backY=computeDrivingY(backX,backZ,angle);
        p._tcSlope=-Math.atan2(frontY-backY, sd*2);/*v276*/
        const sideD=1.21;
        const leftX=car.position.x+Math.cos(angle)*sideD, leftZ=car.position.z-Math.sin(angle)*sideD;
        const rightX=car.position.x-Math.cos(angle)*sideD, rightZ=car.position.z+Math.sin(angle)*sideD;
        const leftY=computeDrivingY(leftX,leftZ,angle), rightY=computeDrivingY(rightX,rightZ,angle);
        p._tcSide=onBridgeDeck(car.position.x,car.position.z,car.position.y)?0:Math.max(-0.25,Math.min(0.25,Math.atan2(leftY-rightY, sideD*2)));
        p._tc={x:car.position.x,z:car.position.z,n:frameNo};
    }
    car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, p._tcSlope||0, Math.min(1,8*dt));
    car.rotation.z = THREE.MathUtils.lerp(car.rotation.z, p._tcSide||0, Math.min(1,8*dt));
    car.position.y = THREE.MathUtils.lerp(car.position.y, targetY, Math.min(1,12*dt));
}

function policeProjectToRoad(x,z){
    let best=null,bd=Infinity;
    for(const o of queryStreets(x,z,80)){
        if(o.cls!=='main'&&o.cls!=='service') continue;
        if(o.bridge) continue;
        const d=distanceToPath(o.path,x,z);
        if(d<bd){bd=d;best=o;}
    }
    if(!best) return null;
    return {street:best,s:closestS(best.path,x,z)};
}
function policeHasLOS(x1,z1,x2,z2){
    const dx=x2-x1,dz=z2-z1,dist=Math.sqrt(dx*dx+dz*dz);
    const n=Math.max(2,Math.min(40,Math.round(dist/15)));
    for(let i=1;i<n;i++){
        const tt=i/n;
        if(circleHitsBuilding({x:x1+dx*tt,z:z1+dz*tt},1.5)) return false;
    }
    return true;
}
function policeRespawnSpot(px,pz){
    let fallback=null;
    for(let i=0;i<40;i++){
        const spot=findClearSpawn(MAIN_STREETS,POLICE_RADIUS,40);
        if(!spot) continue;
        if(!fallback) fallback=spot;
        const d=carDistanceTo(spot.p.x,spot.p.z,px,pz);
        if(d>180&&d<320) return spot;
    }
    return fallback;
}
function policeRecoveryPoint(x,z){
    const px=playerCar.position.x, pz=playerCar.position.z;
    let bx=x,bz=z,bd=1e9;
    for(const o of queryStreets(x,z,300)){
        if(o.cls!=='main'&&o.cls!=='service') continue;
        if(o.bridge) continue;
        const s=closestS(o.path,x,z), pp=samplePath(o.path,s,false);
        const dp=Math.hypot(pp.x-px,pp.z-pz);
        if(dp<bd&&policeHasLOS(x,z,pp.x,pp.z)){bd=dp;bx=pp.x;bz=pp.z;}
    }
    if(bd>1e8){
        for(const o of queryStreets(x,z,300)){
            if(o.cls!=='main'&&o.cls!=='service') continue;
            if(o.bridge) continue;
            const s=closestS(o.path,x,z), pp=samplePath(o.path,s,false);
            const d=Math.hypot(pp.x-x,pp.z-z);
            if(d<bd){bd=d;bx=pp.x;bz=pp.z;}
        }
    }
    return {x:bx,z:bz};
}
function policeProjectToRoadWide(x,z){
    let best=null,bd=Infinity;
    for(const o of queryStreets(x,z,300)){
        if(o.cls!=='main'&&o.cls!=='service') continue;
        if(o.bridge) continue;
        const d=distanceToPath(o.path,x,z);
        if(d<bd){bd=d;best=o;}
    }
    if(!best) return null;
    const s=closestS(best.path,x,z), p=samplePath(best.path,s,false);
    return {x:p.x,z:p.z};
}
function policeTargetStreet(){
    let best=null,bd=1e9;
    for(const o of queryStreets(playerCar.position.x,playerCar.position.z,300)){
        if(!TRAFFIC_SET.has(o)) continue;
        if(o.bridge) continue;
        const d=distanceToPath(o.path,playerCar.position.x,playerCar.position.z);
        if(d<bd){bd=d;best=o;}
    }
    return best;
}
function policePlanRoute(p,tgtSt){
    const PX=playerCar.position.x, PZ=playerCar.position.z;
    const endPt=(st,e)=> e===0?samplePath(st.path,0,false):samplePath(st.path,st.path.total,false);
    const hh=(st,e)=>{ const q=endPt(st,e); return Math.hypot(q.x-PX,q.z-PZ); };
    const open=[], best=new Map();
    function push(st,end,g,prev){
        const key=st._idx+':'+end;
        if(best.has(key)&&best.get(key)<=g) return;
        best.set(key,g);
        open.push({key: key, st: st, end: end, g: g, f: g+hh(st,end), prev: prev});
    }
    const tot=p.street.path.total;
    push(p.street,0,Math.max(0,p.s),null);
    push(p.street,1,Math.max(0,tot-p.s),null);
    let goal=null, iter=0;
    while(open.length&&iter<4000){
        iter++;
        let bi=0;
        for(let i=1;i<open.length;i++) if(open[i].f<open[bi].f) bi=i;
        const cur=open.splice(bi,1)[0];
        if(best.get(cur.key)<cur.g) continue;
        if(cur.st===tgtSt){ goal=cur; break; }
        const ce=endPt(cur.st,cur.end);
        if(Math.hypot(ce.x-PX,ce.z-PZ)<40){ goal=cur; break; }
        const links=streetLinks(cur.st,cur.end);
        for(const L of links){
            const e2=(L.dir>0)?1:0;
            const segLen=L.st.path.total;
            const drive=Math.abs((e2===1?segLen:0)-L.s);
            const ng=cur.g+drive+15+(L.score||0)*10;
            if(L.st.oneWay&&L.dir<0) continue;
            push(L.st,e2,ng,cur);
        }
        if(!cur.st.oneWay){
            push(cur.st,1-cur.end,cur.g+cur.st.path.total+30,cur);
        }else if(cur.end===0){
            push(cur.st,1,cur.g+cur.st.path.total,cur);
        }
    }
    if(!goal){ try{p.planDbg={iter:iter,nodes:best.size};}catch(e){} return null; }
    const route=[];
    for(let c=goal;c;c=c.prev) route.unshift({st:c.st,exit:c.end});
    try{p.planDbg={iter:iter,nodes:best.size,len:route.length};}catch(e){}
    return route;
}
function policeNudgeFree(p,rmax){
    rmax=rmax||8;
    const car=p.car, ox=car.position.x, oz=car.position.z;
    for(let r=1;r<=rmax;r+=1){
        for(let a=0;a<8;a++){
            const nx=ox+Math.cos(a/8*Math.PI*2)*r, nz=oz+Math.sin(a/8*Math.PI*2)*r;
            if(circleHitsBuilding({x:nx,z:nz},BODY_RADIUS)) continue;
            const pr=nearestRoadProject(nx,nz);
            if(!pr) continue;
            car.position.set(nx,computeDrivingY(nx,nz,0),nz);
            p.street=pr.street; p.s=pr.s; p.dir=1; p.prevSt=-1; p.roadT=0;
            p.stuckT=0; p.stuckN=0;
            return true;
        }
    }
    return false;
}
function policeOpenHeading(car,wantAng){
    const dirs=[0,0.5,-0.5,1.0,-1.0];
    for(const d of dirs){
        const a=wantAng+d;
        const px=car.position.x+Math.sin(a)*10, pz=car.position.z+Math.cos(a)*10;
        if(!circleHitsBuilding({x:px,z:pz},BODY_RADIUS)) return a;
    }
    return null;
}
function policeDriveTo(p,dt,tx,tz,cruise){
    const car=p.car;
    const wantH=Math.atan2(tx-car.position.x,tz-car.position.z);
    const openH=policeOpenHeading(car,wantH);
    p.speed=THREE.MathUtils.lerp(p.speed,cruise,2*dt);
    if(openH!==null){
        let dh=openH-car.rotation.y;
        while(dh>Math.PI)dh-=Math.PI*2;
        while(dh<-Math.PI)dh+=Math.PI*2;
        car.rotation.y+=dh*Math.min(1,5*dt);
        const mv=p.speed*dt;
        moveWithBuildingCollision(car,Math.sin(car.rotation.y)*mv,Math.cos(car.rotation.y)*mv,BODY_RADIUS);
    }else{
        car.rotation.y+=2.2*dt;
        const mv=p.speed*0.6*dt;
        moveWithBuildingCollision(car,-Math.sin(car.rotation.y)*mv,-Math.cos(car.rotation.y)*mv,BODY_RADIUS);
        p.speed=Math.max(6,p.speed-4*dt);
    }
}
function updateOnePolice(p, dt){
    const car = p.car;
    const flashTime=performance.now()/1000;
    const flash=Math.floor(flashTime*6)%2;
    if(flash){ p.redLight.material.color.set(0xff0000); p.blueLight.material.color.set(0x222244); p.redPoint.intensity=2.5; p.bluePoint.intensity=0; }
    else{ p.redLight.material.color.set(0x330000); p.blueLight.material.color.set(0x0066ff); p.redPoint.intensity=0; p.bluePoint.intensity=2.5; }

    const dx=playerCar.position.x-car.position.x, dz=playerCar.position.z-car.position.z;
    const distance=Math.sqrt(dx*dx+dz*dz);
    const pursuit=(typeof wanted!=='undefined'&&wanted>=1); // v26: погоня только со звездой
    if(pursuit&&p.mode!=='chase'){ p.mode='chase'; p.prevSt=-1; p.roadT=0; }
    if(!pursuit&&p.mode!=='patrol'){ p.mode='patrol'; p.prevSt=-1; p.roadT=0; p.route=null; }

    // зрение: прямая видимость 2 раза в секунду
    p.losT-=dt;
    if(p.losT<=0){ p.losT=0.5; p.los = distance<30 || (distance<600 && policeHasLOS(car.position.x,car.position.z,playerCar.position.x,playerCar.position.z)); }

    // застревание: едем, но стоим
    const moved=Math.hypot(car.position.x-p.lastX,car.position.z-p.lastZ);
    const expect=Math.max(0.001,p.speed*dt);
    if(p.unstuckT>0){ p.unstuckT-=dt; }
    else if(p.speed>4 && moved<expect*0.3){ p.stuckN=(p.stuckN||0)+1; p.stuckT+=dt;
        if(p.stuckN>8||p.stuckT>2){ p.unstuckT=1.2; p.stuckT=0; p.stuckN=0; p.street=null; p.roadT=0; p.grind=(p.grind||0)+1; if(p.grind>=3){ p.directT=6; p.grind=0; } } }
    else { p.stuckT=Math.max(0,p.stuckT-dt); p.stuckN=0; }
    p.lastX=car.position.x; p.lastZ=car.position.z;
    p.watchT=(p.watchT||0)+dt; if(p.lastPold===undefined)p.lastPold=distance;
    if(p.watchT>20){ p.watchT=0;
        if(p.lastPold-distance<50&&distance>150)p.shuffleLink=true;
        p.lastPold=distance; }

    // v26: без телепортов — встряли надолго, перевыбираем маршрут
    if(p.stuckT>8){ p.stuckT=0; p.prevSt=-1; p.roadT=0; }

    // v32b: стоим на месте 12с — сброс с перепроекцией и рывком напрямую
    p.anchorT=(p.anchorT||0)+dt;
    {
        const ax=(p.anchorX!==undefined)?p.anchorX:car.position.x, az=(p.anchorZ!==undefined)?p.anchorZ:car.position.z;
        const ad=Math.hypot(car.position.x-ax,car.position.z-az);
        if(ad>(p.anchorR||0)) p.anchorR=ad;
    }
    if(p.anchorT>12){
        p.anchorT=0;
        if((p.anchorR||0)<25 && distance>100){ const pnr=Math.min((p.nudgeR||8)+4,24); if(!policeNudgeFree(p,pnr)){ p.nudgeR=pnr; p.anchorFails=(p.anchorFails||0)+1; if(p.anchorFails>=5&&distance>500){ p.anchorFails=0; const rsp=policeRespawnSpot(playerCar.position.x,playerCar.position.z); if(rsp){ car.position.set(rsp.p.x,computeDrivingY(rsp.p.x,rsp.p.z,0),rsp.p.z); p.speed=10; p.stuckT=0; p.stuckN=0; p.prevSt=-1; p.route=null; const prx=policeProjectToRoad(rsp.p.x,rsp.p.z); p.street=prx?prx.street:null; p.s=prx?prx.s:0; p.dir=1; } } else { p.street=null; p.roadT=0; p.directT=6; p.prevSt=-1; } } else { p.nudgeR=8; p.anchorFails=0; p.roadT=0; p.route=null; } }
        p.anchorX=car.position.x; p.anchorZ=car.position.z; p.anchorR=0;
    }

    if(p.unstuckT>0){
        // манёвр: отъезд назад с поворотом
        car.rotation.y+=1.8*dt;
        const mv=p.speed*0.6*dt;
        moveWithBuildingCollision(car,-Math.sin(car.rotation.y)*mv,-Math.cos(car.rotation.y)*mv,BODY_RADIUS);
        p.speed=Math.max(6,p.speed-4*dt);
    }else if(pursuit&&(p.directT>0||p.los||distance<30||(roadClearance(playerCar.position.x,playerCar.position.z)>1.0&&distance<150))){
        if(p.directT>0)p.directT-=dt;
        policeDriveTo(p,dt,playerCar.position.x,playerCar.position.z,34); // v26/v29: напрямую только в погоне
        // игрок в прямой видимости — напрямую

    }else{
        // видимости нет — едем по дорогам к игроку
        p.roadT-=dt;
        if(p.roadT<=0){
            p.roadT=2.0;
            if(!p.street||distanceToPath(p.street.path,car.position.x,car.position.z)>25){
                const pr=policeProjectToRoad(car.position.x,car.position.z);
                if(pr){ p.street=pr.street; p.s=pr.s; }
                else p.street=null;
            }else{
                p.s=closestS(p.street.path,car.position.x,car.position.z);
            }
            if(p.street){
                p.crumbX=car.position.x; p.crumbZ=car.position.z;
                if(pursuit){
                    p.planT=(p.planT||0)-2;
                    const tgt=policeTargetStreet();
                    if(!p.route||!p.route.length||p.planT<=0||(tgt&&p.routeTgt!==tgt._idx)||(!tgt&&p.routeTgt!==null)){
                        p.planT=6;
                        p.route=(tgt&&policePlanRoute(p,tgt))||null;
                        p.routeTgt=tgt?tgt._idx:null;
                    }
                    let seg=null;
                    if(p.route&&p.route.length){
                        const kpos=p.route.findIndex(r=>r.st===p.street);
                        if(kpos<0){ p.route=null; }
                        else{ if(kpos>0)p.route.splice(0,kpos); seg=p.route[0]; }
                    }
                    if(seg&&!(p.route.length===1&&seg.exit===-1)){
                        p.dir=p.street.oneWay?1:((seg.exit===1)?1:-1);
                    }else if(seg){
                        const ts=closestS(p.street.path,playerCar.position.x,playerCar.position.z);
                        p.dir=p.street.oneWay?1:((ts>=p.s)?1:-1);
                    }else{
                        const a=samplePath(p.street.path,0,false);
                        const b=samplePath(p.street.path,p.street.path.total,false);
                        const da=Math.hypot(a.x-playerCar.position.x,a.z-playerCar.position.z);
                        const db=Math.hypot(b.x-playerCar.position.x,b.z-playerCar.position.z);
                        p.dir=(db<=da)?1:-1;
                        if(p.street.oneWay) p.dir=1;
                    }
                }else{
                    const a=samplePath(p.street.path,0,false);
                    const b=samplePath(p.street.path,p.street.path.total,false);
                    const da=Math.hypot(a.x-playerCar.position.x,a.z-playerCar.position.z);
                    const db=Math.hypot(b.x-playerCar.position.x,b.z-playerCar.position.z);
                    p.dir=(db<=da)?1:-1;
                    if(p.street.oneWay) p.dir=1;
                }
            }
        }
        if(p.street){
            const psnap={st:p.street,s:p.s,dir:p.dir};
            p.s+=p.speed*p.dir*dt;
            const tot=p.street.path.total;
            if(p.s<0||p.s>tot){
                const end=p.s<0?0:1;
                const links=streetLinks(p.street,end);
                let pick=null;
                if(p.shuffleLink&&links.length){ pick={L:links[Math.floor(Math.random()*links.length)],dd:0}; p.shuffleLink=false; }
                if(!pick&&p.route&&p.route.length>1){
                    const nx=p.route[1].st;
                    for(const L of links){ if(L.st===nx){ pick={L,dd:0}; break; } }
                }
                if(!pick&&pursuit){
                    for(const L of links){
                        if(L.st._idx===p.prevSt) continue;
                        const lp=samplePath(L.st.path,L.s,false);
                        const dd=Math.hypot(lp.x-playerCar.position.x,lp.z-playerCar.position.z);
                        if(!pick||dd<pick.dd) pick={L,dd};
                    }
                    if(!pick&&links.length){ const alt=links.find(function(L){ return L.st._idx!==p.prevSt; }); pick=alt?{L:alt,dd:0}:{L:links[0],dd:0}; }
                }else if(!pick){
                    // v26 патруль: разъезжаемся подальше от коллег
                    let bestSc=-1e9;
                    for(const L of links){
                        const lp=samplePath(L.st.path,L.s,false);
                        let md=1e9;
                        for(const q of policeCars){
                            if(q===p) continue;
                            const dd=Math.hypot(lp.x-q.car.position.x,lp.z-q.car.position.z);
                            if(dd<md) md=dd;
                        }
                        const sc=Math.min(md,600)+(L.st._idx===p.prevSt?-100:0)+(Math.random()*20);
                        if(!pick||sc>bestSc){ pick={L,dd:0}; bestSc=sc; }
                    }
                    if(!pick&&links.length){ const alt=links.find(function(L){ return L.st._idx!==p.prevSt; }); pick=alt?{L:alt,dd:0}:{L:links[0],dd:0}; }
                }
                if(pick){
                    p.prevSt=p.street._idx;
                    p.street=pick.L.st; p.dir=pick.L.dir; p.s=pick.L.s;
                    if(p.route&&p.route.length){ const kk=p.route.findIndex(r=>r.st===p.street); if(kk<0)p.route=null; else if(kk>0)p.route.splice(0,kk); }
                }else{
                    if(p.s<0){p.s=0; if(!p.street.oneWay) p.dir=1;}
                    else{p.s=tot; if(!p.street.oneWay) p.dir=-1;}
                }
            }
            const tp=samplePath(p.street.path,Math.max(0,Math.min(p.street.path.total,p.s)),false);
            let tx=tp.x-car.position.x, tz=tp.z-car.position.z;
            if(Math.hypot(tx,tz)>25){ p.street=psnap.st; p.s=psnap.s; p.dir=psnap.dir; tx=0; tz=0; } // v30c
            const wantH=Math.atan2(tp.tx*p.dir,tp.tz*p.dir);
            let dh=wantH-car.rotation.y;
            while(dh>Math.PI)dh-=Math.PI*2;
            while(dh<-Math.PI)dh+=Math.PI*2;
            car.rotation.y+=dh*Math.min(1,4*dt);
            p.speed=THREE.MathUtils.lerp(p.speed,pursuit?33:12,2*dt); // v26: патруль медленно
            { const psm=p.speed*dt*2+0.5, pfd=Math.hypot(tx,tz); if(pfd>psm){ tx=tx/pfd*psm; tz=tz/pfd*psm; } }
            if(!moveWithBuildingCollision(car,tx,tz,BODY_RADIUS)) { p.street=psnap.st; p.s=psnap.s; p.dir=psnap.dir; }
        }else{
            if(typeof WATER_LEVEL!=='undefined'&&getTerrainY(car.position.x,car.position.z)<WATER_LEVEL-0.3){
                const bx=car.position.x, bz=car.position.z;
                let gx2=bx, gz2=bz, found=false;
                for(let a=0;a<12&&!found;a++){
                    const nx=bx+Math.cos(a/12*Math.PI*2)*60, nz=bz+Math.sin(a/12*Math.PI*2)*60;
                    if(getTerrainY(nx,nz)>WATER_LEVEL+0.5){ gx2=nx; gz2=nz; found=true; }
                }
                p.recX=gx2; p.recZ=gz2; p.recT=performance.now();
            }
            else             if(p.recT===undefined||performance.now()-p.recT>4000){
                p.recT=performance.now();
                const rp=policeRecoveryPoint(car.position.x,car.position.z);
                p.recX=rp.x; p.recZ=rp.z;
                if(p.crumbX!==undefined){
                    const dc=Math.hypot(p.crumbX-car.position.x,p.crumbZ-car.position.z);
                    const dr=Math.hypot(p.recX-car.position.x,p.recZ-car.position.z);
                    if(dc<400&&(dr>200||Math.hypot(p.recX-p.crumbX,p.recZ-p.crumbZ)<50)){ p.recX=p.crumbX; p.recZ=p.crumbZ; }
                }
            }
            policeDriveTo(p,dt,p.recX,p.recZ,22);
        }
    }

    // толкаемся с припаркованными и едущими чанка + трафиком
    const phit=collideParked(car.position.x,car.position.z,1.6);
    if(phit){
        const c=phit.c, dd=Math.sqrt(phit.q);
        car.position.x=c.x+phit.ddx/dd*phit.rr;
        car.position.z=c.z+phit.ddz/dd*phit.rr;
        nudgeParked(phit);
        p.speed*=0.5;
    }
    {
        const pc=chunkOf(car.position.x,car.position.z);
        for(let ax=-1;ax<=1;ax++) for(let az=-1;az<=1;az++){
            const arr=moversByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az));
            if(!arr) continue;
            for(const m of arr){
                const mx=car.position.x-m.x, mz=car.position.z-m.z;
                const q=mx*mx+mz*mz;
                if(q<3.2*3.2&&q>1e-6){
                    const dd=Math.sqrt(q);
                    car.position.x=m.x+mx/dd*3.2;
                    car.position.z=m.z+mz/dd*3.2;
                    p.speed*=0.7;
                }
            }
        }
    }
    for(const tc of trafficCars){
        const mx=car.position.x-tc.position.x, mz=car.position.z-tc.position.z;
        const q=mx*mx+mz*mz;
        if(q<3.4*3.4&&q>1e-6){
            const dd=Math.sqrt(q);
            car.position.x=tc.position.x+mx/dd*3.4;
            car.position.z=tc.position.z+mz/dd*3.4;
            p.speed*=0.7;
        }
    }
    if(distance<5&&Math.abs(playerCar.position.y-car.position.y)<3&&orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),(typeof pedKillMode==='function'&&pedKillMode()?0.35:1.48),(typeof pedKillMode==='function'&&pedKillMode()?0.3:0.84),1.5,0.85,0.12)){ // v26/v29/*v182*/: контакт с полицией
        if(typeof pedKillMode==='function'&&pedKillMode()&&(p.speed||0)>2){ if(typeof trafficKill==='function') trafficKill(); } else if(lowSpeed()){ p.speed*=0.95; } else { p.speed*=0.7; if(collisionCooldown<=0){ collisionCooldown=1.0; addDamage311(DMG311.car,DMGICO311.car); addWanted(1); audioCrash('car'); } }/*v190*/
    }

    updatePoliceTerrain(p, dt);
    clampAboveTerrain(car, POLICE_RADIUS, 0.05);
    bridgeRailClamp(car, POLICE_RADIUS);
    if(distance<5&&wanted>=1&&Math.abs(playerCar.position.y-car.position.y)<3){ try{ if(typeof progDemoteAtPlayer==='function') progDemoteAtPlayer(true); }catch(e){} gameOver(t('caught')); }/*v177*/
    return distance;
}

let __litPolice=-1, __litT=0;
function updatePolice(dt){
    let minDist = Infinity, _ni=0;
    for(let _pi=0;_pi<policeCars.length;_pi++){
        const p=policeCars[_pi]; if(p.taken) continue;/*v181*/
        const d = updateOnePolice(p, dt);
        if(d<minDist){ minDist=d; _ni=_pi; }
    }
    // v84: реальные PointLight только у ближайшей машины (шейдер в разы дешевле);
    // смена не чаще раза в 2с чтобы не перекомпилировать шейдер
    __litT-=dt;
    if(_ni!==__litPolice&&__litT<=0){
        __litPolice=_ni; __litT=2;
        for(let _pi=0;_pi<policeCars.length;_pi++){
            try{
                const _on=(_pi===_ni);
                if(policeCars[_pi].redPoint){ policeCars[_pi].redPoint.visible=_on; policeCars[_pi].bluePoint.visible=_on; }
            }catch(e){}
        }
    }
    return minDist;
}

/* =========================================================
   CHECKPOINTS
========================================================= */

const CHECKPOINT_RADIUS=5.2, CHECKPOINT_TRIGGER_RADIUS=7.5, CHECKPOINT_HOVER=1.3;
let currentCheckpoint=0, lap=1;

function fillRouteLocal(route,usedStreets,dd){
    try{
        if(!route||route.length>=CHECKPOINT_COUNT||!dd||!dd.p||!dd.p.length) return;
        var ccx=0,ccz=0,ccn=0,cch=250;
        try{
            if(dd.name==='@coord'&&isFinite(dd.cx)&&isFinite(dd.cz)){ ccx=dd.cx; ccz=dd.cz; }
            else{ var r0=dd.p[0]; for(var qi=0;qi+1<r0.length;qi+=2){ ccx+=r0[qi]; ccz+=r0[qi+1]; ccn++; } if(ccn>0){ ccx/=ccn; ccz/=ccn; } }
            if(dd.name==='@coord'&&(typeof window.__coordHalf!=='undefined'&&window.__coordHalf>0)){ cch=window.__coordHalf; }
        }catch(e){}
        var t2=0;
        while(route.length<CHECKPOINT_COUNT&&t2<800){
            t2++;
            var rx=ccx+(Math.random()*2-1)*(cch+150),rz=ccz+(Math.random()*2-1)*(cch+150);
            var inside=false;
            try{ for(var ri=0;ri<dd.p.length;ri++){ if(inFlatPoly(rx,rz,dd.p[ri])){ inside=true; break; } } }catch(e){}
            if(!inside) continue;
            var best=null,bd=1e12,bs=0;
            try{
                var qs=queryStreets(rx,rz,300);
                for(var si=0;si<qs.length;si++){
                    var st=qs[si],ss=closestS(st.path,rx,rz),pp=samplePath(st.path,ss,false);
                    var d=(pp.x-rx)*(pp.x-rx)+(pp.z-rz)*(pp.z-rz);
                    if(d<bd){ bd=d; best=st; bs=ss; }
                }
            }catch(e){}
            if(!best) continue;
            var fp=samplePath(best.path,bs,false);
            var in2=false;
            try{ for(var rj=0;rj<dd.p.length;rj++){ if(inFlatPoly(fp.x,fp.z,dd.p[rj])){ in2=true; break; } } }catch(e){}
            if(!in2) continue;
            if(circleHitsBuilding({x:fp.x,z:fp.z},CHECKPOINT_RADIUS+0.6)) continue;
            if(onRails(fp.x,fp.z,2.5)) continue;
            if(usedStreets.has(best)&&MAIN_STREETS.length>CHECKPOINT_COUNT) continue;
            usedStreets.add(best);
            route.push({x:fp.x,z:fp.z});
        }
    }catch(e){}
}
function buildCheckpointRoute(){
    const route=[]; const usedStreets=new Set(); let tries=0;
    let dd=null;
    try{ const dn=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district'))); if(dn) dd=(OSM_DATA.districts||[]).find(d=>d.name===dn||(d.name||'').replace(' район','')===dn); }catch(e){}
    while(route.length<CHECKPOINT_COUNT && tries<600){
        tries++;
        const spot = findClearSpawn(MAIN_STREETS, CHECKPOINT_RADIUS, 1);
        if(!spot) continue;
        if(dd){
            let inside=false;
            for(const ring of dd.p){ if(inFlatPoly(spot.p.x,spot.p.z,ring)){ inside=true; break; } }
            if(!inside) continue;
        }
        if(usedStreets.has(spot.street) && MAIN_STREETS.length>CHECKPOINT_COUNT) continue;
        usedStreets.add(spot.street);
        route.push({ x:spot.p.x, z:spot.p.z });
    }
    try{ fillRouteLocal(route,usedStreets,dd); }catch(e){}
    return route;
}
let CHECKPOINT_ROUTE = buildCheckpointRoute();
function getCheckpointPosition(index){ return CHECKPOINT_ROUTE[index % CHECKPOINT_ROUTE.length]; }

function nearestStreetName(x,z){
    let best=null, bd=Infinity;
    // v84: только соседи по сетке вместо всех улиц (тот же результат в радиусе 120м)
    for(const st of queryStreets(x,z,120)){
        if(!st.name) continue;
        const bb=st.bbox;
        if(x<bb.minX-40||x>bb.maxX+40||z<bb.minZ-40||z>bb.maxZ+40) continue;
        const d=distanceToPath(st.path,x,z);
        if(d<bd){ bd=d; best=st; }
    }
    return best? best.name : 'точка маршруту';
}
let CHECKPOINT_NAMES = CHECKPOINT_ROUTE.map(p=>checkpointAddress(p.x,p.z));
const cpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6,3.4,320,12,1,true),
    new THREE.MeshBasicMaterial({color:0x39ff6a, transparent:true, opacity:0.32, side:THREE.DoubleSide, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})
);
cpBeam.renderOrder=999; cpBeam.frustumCulled=false; cpBeam.visible=false;
scene.add(cpBeam);
function placeCpBeam(){
    const cp=checkpoints[currentCheckpoint];
    if(!cp){ cpBeam.visible=false; return; }
    try{ if(SAVE&&SAVE.settings&&SAVE.settings.hint==='hard'){ cpBeam.visible=false; return; } }catch(e){}
    cpBeam.visible=true;
    cpBeam.position.set(cp.position.x, cp.position.y+160, cp.position.z);
}
function createCheckpoints(){
    if(!window.__cpGeo){ window.__cpGeo=new THREE.TorusGeometry(CHECKPOINT_RADIUS,.65,8,20); window.__cpGeo.userData.shared=true; }
    if(!window.__cpMat){ window.__cpMat=new THREE.MeshBasicMaterial({ color:0x00ff66 }); }
    for(let i=0;i<CHECKPOINT_ROUTE.length;i++){
        const checkpoint = new THREE.Mesh(window.__cpGeo, window.__cpMat);
        checkpoint.rotation.x=Math.PI/2;
        const p = getCheckpointPosition(i);
        checkpoint.position.set(p.x, getRoadY(p.x,p.z)+CHECKPOINT_HOVER, p.z);
        checkpoint.userData.active=false; checkpoint.userData.index=i;
        scene.add(checkpoint);
        checkpoints.push(checkpoint);
    }
    activateCheckpoint();
}

function activateCheckpoint(){
    checkpoints.forEach((cp,i)=>{ cp.userData.active=(i===currentCheckpoint); cp.visible=(i===currentCheckpoint); });
    if(typeof placeCpBeam==='function') placeCpBeam();
}

const MAX_POLICE_CARS = 8;

function policeSnapToRoad(x,z){
  try{
    var pr=null;
    try{ pr=policeProjectToRoad(x,z); }catch(e){}
    if(!pr||!pr.street||!pr.street.path||!pr.street.path.segs) return null;
    var bx=x,bz=z,bd=Infinity;
    for(const sg of pr.street.path.segs){
      var dx=sg.x2-sg.x1,dz=sg.z2-sg.z1;
      var l2=dx*dx+dz*dz||1;
      var t=((x-sg.x1)*dx+(z-sg.z1)*dz)/l2;
      t=Math.max(0,Math.min(1,t));
      var px=sg.x1+dx*t,pz=sg.z1+dz*t;
      var d=Math.hypot(x-px,z-pz);
      if(d<bd){bd=d;bx=px;bz=pz;}
    }
    return {x:bx,z:bz,street:pr.street,s:pr.s};
  }catch(e){ return null; }
}/*v165 police spawns on road, never in yards*/
function spawnPoliceNear(x, z){
    if(policeCars.length >= MAX_POLICE_CARS) return;
    const cp = checkpoints[currentCheckpoint];
    let px=x, pz=z, ok=false;
    for(let i=0;i<24;i++){
        const a=Math.random()*Math.PI*2, r=130+Math.random()*70;
        const tx=playerCar.position.x+Math.cos(a)*r, tz=playerCar.position.z+Math.sin(a)*r;
        if(!withinSelectedDistrict(tx,tz,10)) continue;
        if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
        if(bridgeHeadroom(tx,tz)<2.6) continue;
                if(stairBlockAt(tx,tz)) continue;
                if(onRails(tx,tz,1.5)) continue;
                if(signNear(tx,tz,2.0)) continue;
        if(stopBlockedAt(tx,tz,2.0)) continue;/*v157*/
        if(cp && Math.hypot(tx-cp.position.x,tz-cp.position.z)<70) continue;
        var _psn=null; try{ _psn=policeSnapToRoad(tx,tz); }catch(e){}
        if(!_psn) continue;
        px=_psn.x; pz=_psn.z; ok=true; break;
    }
    if(!ok) return;
    createPoliceCar(px, pz, Math.random()*Math.PI*2);
}

let __cdOn=false, __cdLeft=0;
function startCountdown(){
    __cdOn=true; __cdLeft=30; window.__hit10=true;
    try{
        let el=document.getElementById('countdown');
        if(!el){ el=document.createElement('div'); el.id='countdown';
            el.style.cssText='position:fixed;top:26%;left:50%;transform:translateX(-50%);z-index:1500;pointer-events:none;font:bold 92px Arial;color:#ff2a2a;text-shadow:0 0 26px #ff2222,0 3px 0 #000;opacity:0.5;text-align:center;';
            document.body.appendChild(el); }
        el.style.display='block'; el.textContent='30';
    }catch(e){}
}
function stopCountdown(){
    __cdOn=false; window.__hit10=false;
    try{ const el=document.getElementById('countdown'); if(el) el.style.display='none'; }catch(e){}
}
function updateCheckpoint(){
    const cp = checkpoints[currentCheckpoint];
    if(!cp) return;
    const dx=playerCar.position.x-cp.position.x, dz=playerCar.position.z-cp.position.z;
    const distance=Math.sqrt(dx*dx+dz*dz);
    if(distance<CHECKPOINT_TRIGGER_RADIUS){
        score+=500;
        try{achCheckpoint();audioChime();}catch(e){}
        try{ if(typeof progOnCheckpointAt==='function') progOnCheckpointAt(cp.position.x,cp.position.z); }catch(e){}/*v177*/
        // За каждый собранный чекпоинт в погоню добавляется ещё одна
        // патрульная машина рядом с местом ТОЛЬКО ЧТО собранного
        // чекпоинта — усложняет игру по мере продвижения.
        spawnPoliceNear(cp.position.x, cp.position.z);
        currentCheckpoint++;
        if(currentCheckpoint>=checkpoints.length){ currentCheckpoint=0; lap++; score+=2000; try{ if(typeof progOnLap==='function') progOnLap(); }catch(e){}/*v177*/
      try{achLap();}catch(e){}
      CHECKPOINT_ROUTE=buildCheckpointRoute();
      for(const cp of checkpoints){ scene.remove(cp); }
      checkpoints.length=0;
      createCheckpoints();
      CHECKPOINT_NAMES=CHECKPOINT_ROUTE.map(p=>checkpointAddress(p.x,p.z)); }
        activateCheckpoint();
    }
}

/* =========================================================
   СТОЛКНОВЕНИЯ ИГРОКА С ТРАФИКОМ
========================================================= */

let collisionCooldown=0, buildingCollisionCooldown=0;

function sweptHit(px,pz,fx,fz,ox,oz,ofx,ofz,hl1,hw1,hl2,hw2,m){
    const step=Math.min(3,Math.max(1,Math.round(Math.abs(playerSpeed)*0.05/1.5)));
    for(let k=0;k<=step;k++){
        const bx=px-fx*playerSpeed*0.05*k/step, bz=pz-fz*playerSpeed*0.05*k/step;
        if(orientedHit(bx,bz,fx,fz,ox,oz,ofx,ofz,hl1,hw1,hl2,hw2,m)) return true;
    }
    return false;
}
function orientedHit(px,pz,fx,fz,ox,oz,ofx,ofz,hl1,hw1,hl2,hw2,m){
    const dx=ox-px,dz=oz-pz;
    const a1=dx*fx+dz*fz, b1=-dx*fz+dz*fx;
    const a2=dx*ofx+dz*ofz, b2=-dx*ofz+dz*ofx;
    return Math.abs(a1)<hl1+hl2+m&&Math.abs(b1)<hw1+hw2+m&&Math.abs(a2)<hl1+hl2+m&&Math.abs(b2)<hw1+hw2+m;
}
// v58: тихий ход <30 км/ч — контакты мягкие: без аварий, звезд, падений
function lowSpeed(){ try{ return Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0)*3.6<30; }catch(e){ return false; } }
function __railBlock(){ // v26
    /*v275 heli-only gate removed: per-unit height gate below covers heli/cessna/boeing/train/bridge*/ // v102: вертолет выше — мимо поездов: боты объезжают стоячего
    if(typeof railVehicles!=='undefined') for(const rv of railVehicles){
        const _us2=rv.units;
        for(let _ui2=0;_ui2<_us2.length;_ui2++){
            const u=_us2[_ui2];
            const _uy=Math.sin(u.yaw||0), _uz=Math.cos(u.yaw||0);
            var _rdy275=(u.y!==undefined)?u.y:0; try{ if(u.y===undefined) _rdy275=getRoadY(u.x,u.z); }catch(e){} if(Math.abs(playerCar.position.y-_rdy275)>((rv&&rv.kind==='train')?4.2:3.4)) continue;/*v275 height gate: air and bridges pass over rail*/
            if(!orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),u.x,u.z,_uy,_uz,(typeof pedKillMode==='function'&&pedKillMode()?0.35:1.48),(typeof pedKillMode==='function'&&pedKillMode()?0.3:0.84),u.hl||4.0,u.hw||1.2,0.3)) continue;/*v182*/
            if(typeof pedKillMode==='function'&&pedKillMode()){ if(typeof trafficKill==='function') trafficKill(); } else if(lowSpeed()){ playerSpeed*=0.6; }/*v187*/
            else if((u&&(u.visible===false||(u.grp&&!u.grp.parent)))){ playerSpeed*=0.85; }/*v266 invisible rail: no penalty*/
            else { if((window.__railCD||0)<=0){ collisionCooldown=1.0; addDamage311(DMG311.car,DMGICO311.car); addWanted(1); window.__railCD=1.0; } playerSpeed*=0.35; audioCrash('car'); }
            const ddx=playerCar.position.x-u.x, ddz=playerCar.position.z-u.z;
            const _l=Math.hypot(ddx,ddz)||1;
            shovePlayer(playerCar.position.x+ddx/_l*1.3,playerCar.position.z+ddz/_l*1.3);
            break;
        }
    }
}
function updateTrafficCollisions(){
    if(window.__ride) return;/*v186*/
    try{ __railBlock(); }catch(e){}
    if(collisionCooldown>0) return;
    const pfx=Math.sin(playerCar.rotation.y), pfz=Math.cos(playerCar.rotation.y);
    const pspm=0.12;
    for(const car of trafficCars){
        const distance = carDistanceTo(playerCar.position.x,playerCar.position.z, car.position.x,car.position.z);
        if(distance<5&&Math.abs(playerCar.position.y-car.position.y)<2.5&&sweptHit(playerCar.position.x,playerCar.position.z,pfx,pfz,car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),(typeof pedKillMode==='function'&&pedKillMode()?0.35:1.48),(typeof pedKillMode==='function'&&pedKillMode()?0.3:0.84),1.5,0.85,pspm)){/*v182*/
            if(typeof pedKillMode==='function'&&pedKillMode()){ if(typeof trafficKill==='function') trafficKill(); } else if(lowSpeed()){ playerSpeed*=0.85; } else { collisionCooldown=1.0; playerSpeed*=0.35; addDamage311(DMG311.car,DMGICO311.car); addWanted(1); audioCrash('car'); }
            const dx=playerCar.position.x-car.position.x, dz=playerCar.position.z-car.position.z;
            const len=Math.sqrt(dx*dx+dz*dz)||1;
            shovePlayer(playerCar.position.x+dx/len*1.3,playerCar.position.z+dz/len*1.3);
            playerCar.position.y = getRoadY(playerCar.position.x, playerCar.position.z);
            break;
        }
    }
}

/* =========================================================
   CONTROLS
========================================================= */

const keys={};
window.addEventListener('keydown', e=>{
    keys[e.key]=true; keys[e.code]=true;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
});
window.addEventListener('keydown', e=>{ try{ if(e.repeat) return; var k=e.code||e.key; if(k==='KeyF'||k==='Enter'){ if(typeof tryEnterExit==='function') tryEnterExit(); } }catch(err){} });/*v179*/
try{ var _fb=document.getElementById('fbtn'); if(_fb&&!_fb.__w){ _fb.__w=true; var _go=function(e){ try{ if(e&&e.preventDefault) e.preventDefault(); if(typeof tryEnterExit==='function') tryEnterExit(); }catch(e){} }; _fb.addEventListener('touchstart',_go,{passive:false}); _fb.addEventListener('mousedown',_go); } }catch(e){} try{ if(!window.__fbtnDeleg){ window.__fbtnDeleg=true; document.addEventListener('click',function(e){ try{ if(e.target&&e.target.closest&&e.target.closest('#fbtn')){ if(typeof tryEnterExit==='function') tryEnterExit(); } }catch(e){} }); document.addEventListener('touchend',function(e){ try{ if(e.target&&e.target.closest&&e.target.closest('#fbtn')){ if(typeof tryEnterExit==='function') tryEnterExit(); } }catch(e){} }); } }catch(e){}/*v188*//*v189*/
window.addEventListener('keyup', e=>{ keys[e.key]=false; keys[e.code]=false; });

let wanted=0, wantedMilestone=0;
const wantedDiv=document.createElement('div');
wantedDiv.id='wanted';
wantedDiv.style.cssText='margin-top:0;line-height:1.1;letter-spacing:1px;';/*v190*/
for(let _si=0;_si<10;_si++){ const _sp=document.createElement('span'); _sp.textContent='\u2606'; _sp.style.cssText='font:normal 14px Arial;color:#9a9a9a;text-shadow:none;'; wantedDiv.appendChild(_sp); }
try{ dmgDiv311=document.createElement('div'); dmgDiv311.id='dmg311'; dmgDiv311.style.cssText='font:normal 12px Arial;color:#ffb347;text-shadow:0 0 4px #000;'; wantedDiv.appendChild(dmgDiv311); }catch(e){}/*v311*/
const toastDiv=document.createElement('div');
toastDiv.id='toast';
toastDiv.style.cssText='position:absolute;left:50%;top:18%;transform:translateX(-50%);color:#fff;font:bold 22px Arial;text-shadow:0 0 8px #000,0 2px 2px #000;display:none;pointer-events:none;z-index:50;white-space:pre-line;max-width:96vw;';
(function(){ if(document.body) document.body.appendChild(toastDiv); })();
const districtDiv=document.createElement('div');
districtDiv.id='districtToast';
districtDiv.style.cssText='position:absolute;left:50%;top:18%;transform:translateX(-50%);color:#ffd43c;font:bold 30px Arial;text-shadow:0 0 18px #ffffff,0 2px 0 #000;display:none;pointer-events:none;z-index:49;white-space:nowrap;max-width:96vw;';
(function(){ if(document.body) document.body.appendChild(districtDiv); })();
function distTopFor(hudB,toastB,toastOn,vh){
  try{
    var base=(+hudB||0)+10;
    if(toastOn) base=(+toastB||0)+8;
    var mx=(+vh||800)-80;
    if(!(mx>40))mx=40;
    if(!(base>0))base=0;
    return Math.min(base,mx);
  }catch(e){ return 200; }
}
function showDistrict(txt){
  try{
    if(typeof districtDiv==='undefined'||!districtDiv) return;
    districtDiv.textContent=txt;
    districtDiv.style.fontSize=toastFitSize(txt,34)+'px';
    districtDiv.style.display='block';
    window.__distHoldUntil=performance.now()+3200;
    var _tOn=false,_tB=0;
    try{ _tOn=(typeof toastDiv!=='undefined'&&toastDiv&&toastDiv.style.display==='block'); if(_tOn&&toastDiv.getBoundingClientRect) _tB=toastDiv.getBoundingClientRect().bottom; }catch(e){}
    var _pp=false;
    try{ _pp=(window.innerHeight>window.innerWidth)&&(window.innerWidth<=600); }catch(e){}
    if(_pp){
      var _hb=0;
      try{ var _he=document.getElementById('hud'); if(_he&&_he.getBoundingClientRect) _hb=_he.getBoundingClientRect().bottom; }catch(e){}
      districtDiv.style.top=distTopFor(_hb,_tB,_tOn,window.innerHeight)+'px';
    } else { districtDiv.style.top='18%'; }
  }catch(e){}
}/*v164 district alert below hud, toast untouched*/
let toastT=0;
function toastFitSize(txt,base){
  try{
    var s=String(txt||'');
    var n=s.length||1;
    var w=window.innerWidth||800;
    var h=window.innerHeight||600;
    var por=h>w;
    var mx=por?30:44;
    var fit=Math.floor(w*0.94/(n*0.62));
    if(!(fit>0))fit=12;
    return Math.max(12,Math.min(base,mx,fit));
  }catch(e){ return base; }
}/*v162 one-line toast, portrait max 30, landscape max 44*/
function toastTopFor(hudB,vw,vh){
  try{
    var t=(+hudB||0)+10;
    var mx=(+vh||800)-120;
    if(!(mx>40))mx=40;
    if(!(t>0))t=0;
    return Math.min(t,mx);
  }catch(e){ return 140; }
}/*v163 toast below hud in portrait*/
function showToast(txt,kind){ try{audioBlip((kind==='good'||kind==='warn')?'good':'bad');}catch(e){} if(typeof toastDiv==='undefined'||!toastDiv) return; try{ var _tb=false; try{ _tb=(toastDiv.style.display==='block'&&(performance.now()-(toastT||0))<1800); }catch(e){} if(_tb){ try{ if(typeof window.__toastQ==='undefined'||!window.__toastQ) window.__toastQ=[]; if(window.__toastQ.length>2) window.__toastQ.shift(); window.__toastQ.push([txt,kind]); }catch(e){} return; } }catch(e){}/*v235*/ toastDiv.textContent=txt; toastDiv.style.display='block'; toastT=performance.now(); if(kind==='good'){ toastDiv.style.color='#2b5eff'; toastDiv.style.fontSize=toastFitSize(txt,40)+'px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; try{ var _pp297=false; try{ _pp297=(window.innerHeight>window.innerWidth)&&(window.innerWidth<=600); }catch(e){} if(_pp297){ var _hb297=0; try{ var _he297=document.getElementById('hud'); if(_he297&&_he297.getBoundingClientRect) _hb297=_he297.getBoundingClientRect().bottom; }catch(e){} toastDiv.style.top=toastTopFor(_hb297,window.innerWidth,window.innerHeight)+'px'; } else { toastDiv.style.top='18%'; } }catch(e){}/*v297 popup below hud*/ } else if(kind==='warn'){ toastDiv.style.color='#ffd43c'; toastDiv.style.fontSize=toastFitSize(txt,34)+'px'; toastDiv.style.textShadow='0 0 18px #ffffff,0 2px 0 #000'; try{ var _pp297=false; try{ _pp297=(window.innerHeight>window.innerWidth)&&(window.innerWidth<=600); }catch(e){} if(_pp297){ var _hb297=0; try{ var _he297=document.getElementById('hud'); if(_he297&&_he297.getBoundingClientRect) _hb297=_he297.getBoundingClientRect().bottom; }catch(e){} toastDiv.style.top=toastTopFor(_hb297,window.innerWidth,window.innerHeight)+'px'; } else { toastDiv.style.top='18%'; } }catch(e){}/*v297 popup below hud*/ } else { toastDiv.style.color='#ff2a2a'; toastDiv.style.fontSize=toastFitSize(txt,40)+'px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; try{ var _pp=false; try{ _pp=(window.innerHeight>window.innerWidth)&&(window.innerWidth<=600); }catch(e){} if(_pp){ var _hb=0; try{ var _he=document.getElementById('hud'); if(_he&&_he.getBoundingClientRect) _hb=_he.getBoundingClientRect().bottom; }catch(e){} toastDiv.style.top=toastTopFor(_hb,window.innerWidth,window.innerHeight)+'px'; } else { toastDiv.style.top='18%'; } }catch(e){} } }
(function(){ const _se=document.getElementById('score'); if(_se&&_se.parentNode&&_se.parentNode.insertBefore) _se.parentNode.insertBefore(wantedDiv,_se.nextSibling); else if(document.body) document.body.appendChild(wantedDiv); })();
function updateStarsUI(){ if(typeof wantedDiv==='undefined'||!wantedDiv) return; const kids=wantedDiv.children||[]; for(let i=0;i<kids.length&&i<10;i++){ const on=i<wanted; kids[i].textContent=on?'\u2605':'\u2606'; kids[i].style.cssText=on? 'font:bold 20px Arial;color:#ff2222;text-shadow:0 0 6px #ff2222,0 0 12px #ff5500;': 'font:normal 14px Arial;color:#9a9a9a;text-shadow:none;'; } try{ if(typeof dmg311!=='undefined'&&wanted===0&&dmg311!==0){ dmg311=0; } }catch(e){} try{ if(typeof updateDmgUI311==='function') updateDmgUI311(); }catch(e){} }
var dmg311=0;/*v311*/
var roundStart311=0;/*v314*/
var stageStart316=0;/*v316*/
var DMG311={tree:500,parking:1000,car:2000,house:1000,light:1500,sign:100};/*v311*/
var DMGICO311={tree:'🌳',parking:'🅿',car:'🚗',house:'🏠',light:'🚦',sign:'⚠'};/*v311*/
var dmgDiv311=null;/*v311*/
function updateDmgUI311(){ try{ var dd=null; try{ dd=document.getElementById('dmg311'); }catch(e){} if(!dd){ try{ dd=document.createElement('div'); dd.id='dmg311'; if(typeof wantedDiv!=='undefined'&&wantedDiv) wantedDiv.appendChild(dd); else if(document.body) document.body.appendChild(dd); }catch(e){} } try{ if(typeof dmgDiv311==='undefined'||!dmgDiv311) dmgDiv311=dd; }catch(e){} if(!dd) return; var lbl='dmg311'; try{ lbl=t('dmg311'); if(typeof lbl!=='string'||!lbl) lbl='dmg311'; }catch(e){} var nn=0; try{ nn=(typeof dmg311==='number')?dmg311:0; }catch(e){} var cw=''; try{ cw=scoreWord(nn); }catch(e){} dd.textContent=lbl+': '+nn+' '+cw; dd.style.cssText='font:normal 12px Arial;color:#ffb347;text-shadow:0 0 4px #000;display:block;'; }catch(e){} }/*v313*/
function addDamage311(n,ico){ try{ dmg311+=n; updateDmgUI311(); try{ window.__dmgToast311='\n'+ico+' -'+n+' '+scoreWord(n); }catch(e){} }catch(e){} }/*v311*/
function addWanted(n){ if(window.__ghost) return;
    if(wanted>=10){ try{ if(typeof progDemoteAtPlayer==='function') progDemoteAtPlayer(true); }catch(e){} gameOver(t('license')); return; } if(typeof gameEnded!=='undefined'&&gameEnded) return; if(typeof playerSpeed!=='undefined'&&Math.abs(playerSpeed)<0.5) return; wanted=Math.min(10,wanted+n); updateStarsUI();
    if(wanted>=10&&!__cdOn){ try{startCountdown();}catch(e){} }
    try{curStats().stars+=n; if(wanted>curStats().maxW)curStats().maxW=wanted; checkAch();}catch(e){} showToast(t('starPlus')+((typeof window.__dmgToast311==='string'&&window.__dmgToast311)?window.__dmgToast311:''),'bad'); window.__dmgToast311=null;  }
// v53: три джойстика (слева/центр/справа) с разным откликом для сравнения на смартфоне.
// 1 — стандарт (как было), 2 — плавный, 3 — точный. Клавиатура не меняется.
const JOY_CFG=[
 {dz:0.0, expo:1.0, thr:1.0, steer:1.0, damp:0.0, boost:0.0, tdz:0.0},
 {dz:0.22, expo:1.8, thr:0.7, steer:0.85, damp:0.045, boost:0.3, tdz:0.12},
 {dz:0.10, expo:1.1, thr:0.9, steer:1.0, damp:0.02, boost:0.5, tdz:0.08},
];
let joystickActive=false;
const joystickState={x:0,y:0};
let joyActiveId=-1;
const joySticks=[];
function joyShape(v,dz,expo){
    const a=Math.abs(v);
    if(a<dz) return 0;
    const n=(a-dz)/(1-dz);
    return Math.sign(v)*Math.min(1,Math.pow(n,expo));
}
function joyPublish(j){
    try{
        const A=JOY_CFG[0], B=JOY_CFG[1]||JOY_CFG[0];
        const sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0);
        const _w=Math.max(0,Math.min(1,(sp-10)/6.67));
        const _L=(a,b)=>a+(b-a)*_w;
        const cfg={dz:_L(A.dz,B.dz),expo:_L(A.expo,B.expo),thr:_L(A.thr,B.thr),steer:_L(A.steer,B.steer),damp:_L(A.damp,B.damp),boost:_L(A.boost,B.boost),tdz:_L(A.tdz||0,B.tdz||0)};
        let x=joyShape(j.nx,cfg.dz,cfg.expo)*cfg.steer;
        let y=joyShape(j.ny,cfg.tdz||0,cfg.expo)*cfg.thr;
        const slowB=1+cfg.boost*Math.max(0,1-sp/15);
        const dampD=1+sp*cfg.damp;
        x=x*slowB/dampD;
        joystickState.x=Math.max(-1,Math.min(1,x));
        joystickState.y=Math.max(-1,Math.min(1,y));
    }catch(e){}
}
function joyMove(j,clientX,clientY){
    const rect=j.el.getBoundingClientRect();
    const centerX=rect.left+rect.width/2, centerY=rect.top+rect.height/2;
    let sx=clientX-centerX, sy=clientY-centerY;
    const max=rect.width/2-26;
    const length=Math.sqrt(sx*sx+sy*sy);
    if(length>max){ sx=sx/length*max; sy=sy/length*max; }
    j.nx=-sx/max; j.ny=sy/max;
    j.knob.style.left=`calc(50% + ${sx}px)`; j.knob.style.top=`calc(50% + ${sy}px)`;
    joyActiveId=j.vi; joystickActive=true; joyPublish(j);
}
function joyDecayTick(dt){ try{ for(var _jd=0;_jd<joySticks.length;_jd++){ var _jj=joySticks[_jd]; if(!_jj||_jj.held||!_jj.ret) continue; var _df=Math.pow(0.0001,dt); _jj.nx*=_df; _jj.ny*=_df; if(Math.abs(_jj.nx)<0.05&&Math.abs(_jj.ny)<0.05){ _jj.nx=0; _jj.ny=0; _jj.ret=false; _jj.knob.style.left='50%'; _jj.knob.style.top='50%'; if(joyActiveId===_jj.vi){ joyActiveId=-1; joystickActive=false; joystickState.x=0; joystickState.y=0; for(const o of joySticks){ if(o.held&&o!==_jj){ joyActiveId=o.vi; joystickActive=true; joyPublish(o); break; } } } continue; } try{ var _rct=_jj.el.getBoundingClientRect(),_mx=_rct.width/2-26,_sx=-_jj.nx*_mx,_sy=_jj.ny*_mx; _jj.knob.style.left='calc(50% + '+_sx+'px)'; _jj.knob.style.top='calc(50% + '+_sy+'px)'; }catch(e){} try{ joyPublish(_jj); }catch(e){} } }catch(e){} }
function joyReset(j){
    j.held=false; j.ret=true;
    try{ var _fd=false; for(const o of joySticks){ if(o.held){ joyActiveId=o.vi; _fd=true; break; } } if(!_fd){ joystickActive=false; }/*v275 orbit frees on stick release*/ }catch(e){}
}
try{
    for(let vi=0;vi<3;vi++){
        const el=document.getElementById('joy'+vi);
        if(!el) continue;
        const j={vi:vi,el:el,knob:document.getElementById('stick'+vi),nx:0,ny:0,held:false};
        joySticks.push(j);
        el.addEventListener('pointerdown',((jj)=> (e)=>{ jj.held=true; try{jj.el.setPointerCapture(e.pointerId);}catch(err){} joyMove(jj,e.clientX,e.clientY); })(j));
        el.addEventListener('pointermove',((jj)=> (e)=>{ if(jj.held) joyMove(jj,e.clientX,e.clientY); })(j));
        el.addEventListener('pointerup',((jj)=> ()=>joyReset(jj))(j));
        el.addEventListener('pointercancel',((jj)=> ()=>joyReset(jj))(j));
    }
}catch(e){}

/* =========================================================
   PLAYER PHYSICS
========================================================= */

// v57: запас высоты над точкой (для парковок/спавнов под мостами)
function bridgeHeadroom(x,z){
    let m=Infinity;
    try{
        for(const br of BRIDGES){
            const _bb3=brBbox(br);
            if(x<_bb3.minX-10||x>_bb3.maxX+10||z<_bb3.minZ-10||z>_bb3.maxZ+10) continue;
            const halfW=Math.max(br.width||6,6)/2;
            if(distanceToPath(br.path,x,z)<halfW+1.5){
                const dy=bridgeDeckYAt(br,x,z)-getRoadY(x,z);
                if(dy<m) m=dy;
            }
        }
    }catch(e){}
    return m;
}
// v57: пешеходный пролет, накрытый большим мостом (двойная геометрия — «зажевывание»)
function pedCoveredByBridge(x,z,selfPath){
    try{
        for(const br of BRIDGES){
            if(br.path===selfPath) continue;
            let _cls=null;
            try{ if(br.roadIdx!==undefined&&STREETS[br.roadIdx]) _cls=STREETS[br.roadIdx].cls; }catch(e){}
            if(_cls!=='main'&&_cls!=='service') continue;
            const bw=Math.max(br.width||6,6)/2;
            if(distanceToPath(br.path,x,z)<bw+0.4) return true;
        }
    }catch(e){}
    return false;
}
// v72: хвост дороги под низким пролетом рисуется на высоте палубы (шов невидим, путь целый)
function bridgeMouthNear(br,x,z,rad){
    try{
        const segs=(br.path&&br.path.segs)||[];
        if(!segs.length) return true;
        const a=segs[0], c=segs[segs.length-1];
        const r=(rad||16);
        const d0x=x-a.x1, d0z=z-a.z1, d1x=x-c.x2, d1z=z-c.z2;
        return (d0x*d0x+d0z*d0z<r*r)||(d1x*d1x+d1z*d1z<r*r);
    }catch(e){ return true; }
}
function deckSnapY(x,z,tx,tz){
    try{
        const gy=getRoadY(x,z);
        let best=null, bd=1e9;
        for(const br of BRIDGES){
            const halfW=Math.max(br.width||6,6)/2;
            /*A3 bbox reject before O(segs) distanceToPath*/
            { const _bq=brBbox(br); if(x<_bq.minX-halfW-2||x>_bq.maxX+halfW+2||z<_bq.minZ-halfW-2||z>_bq.maxZ+halfW+2) continue; }
            if(distanceToPath(br.path,x,z)>halfW+1.0) continue;
            if(tx!==undefined){
                const _bb4=brBbox(br);
                if(x<_bb4.minX-10||x>_bb4.maxX+10||z<_bb4.minZ-10||z>_bb4.maxZ+10) continue;
                const s=closestS(br.path,x,z);
                const pp=samplePath(br.path,s,false);
                if(Math.abs(pp.tx*tx+pp.tz*tz)<0.7) continue;
            }
            if(!bridgeMouthNear(br,x,z,16)) continue;
            const dy=bridgeDeckYAt(br,x,z)-gy;
            if(dy>=0&&dy<2.5&&dy<bd){ bd=dy; best=bridgeDeckYAt(br,x,z); }
        }
        return best;
    }catch(e){ return null; }
}
let bridgeEnds=null;
function bridgeEndsList(){
    if(bridgeEnds) return bridgeEnds;
    bridgeEnds=[];
    try{
        for(const br of BRIDGES){
            const tot=br.path.total;
            if(!(tot>1)) continue;
            const p0=samplePath(br.path,0,false), p1=samplePath(br.path,tot,false);
            const hw=Math.max(br.width||6,6)/2;
            bridgeEnds.push({x:p0.x,z:p0.z,tx:-p0.tx,tz:-p0.tz,y:bridgeDeckYAt(br,p0.x,p0.z),hw});
            bridgeEnds.push({x:p1.x,z:p1.z,tx:p1.tx,tz:p1.tz,y:bridgeDeckYAt(br,p1.x,p1.z),hw});
        }
    }catch(e){}
    return bridgeEnds;
}
function deckApproachY(x,z,fx,fz){
    try{
        const gy=getRoadY(x,z);
        let bestY=null, bestW=0;
        for(const e of bridgeEndsList()){
            const rx=x-e.x, rz=z-e.z;
            const q2=rx*rx+rz*rz;
            if(q2>625) continue;
            const along=rx*e.tx+rz*e.tz;
            if(along<0||along>25) continue;
            const lat=Math.abs(rx*(-e.tz)+rz*e.tx);
            if(lat>e.hw+2.5) continue;
            if(fx!==undefined&&(e.tx*fx+e.tz*fz)<0.7) continue;
            if(fx!==undefined&&(e.tx*fx+e.tz*fz)<0.7) continue;
            const w=1-along/25;
            if(w>bestW){ bestW=w; bestY=e.y; }
        }
        if(bestY===null) return null;
        return gy+(bestY-gy)*bestW;
    }catch(e){ return null; }
}
function brBbox(br){
    if(!br._bb){
        let a=1e9,b=-1e9,c=1e9,d=-1e9;
        try{
            const segs=(br.path&&br.path.segs)||[];
            for(const sg of segs){
                if(sg.x1<a)a=sg.x1; if(sg.x2<a)a=sg.x2;
                if(sg.x1>b)b=sg.x1; if(sg.x2>b)b=sg.x2;
                if(sg.z1<c)c=sg.z1; if(sg.z2<c)c=sg.z2;
                if(sg.z1>d)d=sg.z1; if(sg.z2>d)d=sg.z2;
            }
        }catch(e){}
        br._bb={minX:a,maxX:b,minZ:c,maxZ:d};
    }
    return br._bb;
}
function bridgeRailClamp(obj, radius){
    for(const br of BRIDGES){
        const _bb2=brBbox(br);
        if(obj.position.x<_bb2.minX-10||obj.position.x>_bb2.maxX+10||obj.position.z<_bb2.minZ-10||obj.position.z>_bb2.maxZ+10) continue;
        const halfW=br.width/2;
        const dx=obj.position.x, dz=obj.position.z;
        if(distanceToPath(br.path, dx, dz) > halfW+radius) continue;
        const deckY=bridgeDeckYAt(br, dx, dz);
        if(Math.abs(obj.position.y-deckY) > 1.8) continue;
        const s=closestS(br.path, dx, dz);
        const p=samplePath(br.path, s, false);
        const lat=(dx-p.x)*(-p.tz)+(dz-p.z)*(p.tx);
        const maxLat=halfW-radius*0.55;
        if(Math.abs(lat)>maxLat){
            const push=Math.abs(lat)-maxLat, sg=lat>0?1:-1;
            obj.position.x-=(-p.tz)*sg*push;
            obj.position.z-=(p.tx)*sg*push;
        }
    }
}
function shovePlayer(nx,nz){
    if(!circleHitsBuilding({x:nx,z:nz},1.0)){ playerCar.position.x=nx; playerCar.position.z=nz; return; }
    const ox=playerCar.position.x, oz=playerCar.position.z;
    const hx=ox+(nx-ox)*0.5, hz=oz+(nz-oz)*0.5;
    if(!circleHitsBuilding({x:hx,z:hz},1.0)){ playerCar.position.x=hx; playerCar.position.z=hz; }
}
function snapPlayerSlope263(){/*v263 instant pitch/roll at spawns*/
 try{
  var sd263=1.48, yw263=playerCar.rotation.y;
  var fx263=playerCar.position.x+Math.sin(yw263)*sd263, fz263=playerCar.position.z+Math.cos(yw263)*sd263;
  var bx263=playerCar.position.x-Math.sin(yw263)*sd263, bz263=playerCar.position.z-Math.cos(yw263)*sd263;
  playerCar.rotation.order='YXZ';
  playerCar.rotation.x=Math.max(-0.4,Math.min(0.4,-Math.atan2(computeDrivingY(fx263,fz263,yw263)-computeDrivingY(bx263,bz263,yw263),sd263*2)/*v276*/));
  var sD263=0.85/*v275 on-car*/, c263=Math.cos(yw263), s263=Math.sin(yw263);
  playerCar.rotation.z=Math.max(-0.4,Math.min(0.4,Math.atan2(computeDrivingY(playerCar.position.x+c263*sD263,playerCar.position.z-s263*sD263,yw263)-computeDrivingY(playerCar.position.x-c263*sD263,playerCar.position.z+s263*sD263,yw263),sD263*2)));
 }catch(e){}
}
function buildChuteMesh(){ try{ var g=new THREE.Group(); var cm=new THREE.MeshLambertMaterial({color:0xff5b3c,side:THREE.DoubleSide}); var dome=new THREE.Mesh(new THREE.SphereGeometry(2.3,14,7,0,Math.PI*2,0.18,Math.PI/2-0.18),cm); dome.scale.y=0.75; var vent=new THREE.Mesh(new THREE.TorusGeometry(0.41,0.05,6,14),cm); vent.rotation.x=Math.PI/2; vent.position.y=1.70; vent.userData.ped=true;/*v294 apex vent*/ dome.userData.ped=true; g.add(dome); g.add(vent); var lm=new THREE.MeshLambertMaterial({color:0x222831}); var up=new THREE.Vector3(0,1,0); for(var k=0;k<4;k++){ var a=k*Math.PI/2+Math.PI/4; var x1=Math.cos(a)*1.63,z1=Math.sin(a)*1.63; var x2=Math.cos(a)*0.16,z2=Math.sin(a)*0.16; var dx=x2-x1,dy=-1.76,dz=z2-z1;/*v283 lines to belt, hands meet*//*v281 lines from belt*/ var len=Math.sqrt(dx*dx+dy*dy+dz*dz)||0.001; var m=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,len,5),lm); m.position.set((x1+x2)/2,-0.88,(z1+z2)/2); m.quaternion.setFromUnitVectors(up,new THREE.Vector3(dx/len,dy/len,dz/len)); m.userData.ped=true; g.add(m); } g.visible=true; return g; }catch(e){ return null; } }/*v280*/
function ffTick280(dt){ try{ var G281=window.__ghost281; if(G281&&G281.mesh){ G281.x+=Math.sin(G281.yaw)*G281.speed*dt; G281.z+=Math.cos(G281.yaw)*G281.speed*dt; try{ G281.mesh.position.set(G281.x,G281.y,G281.z); }catch(e){} if(Math.hypot(G281.x-playerCar.position.x,G281.z-playerCar.position.z)>400){ try{ if(G281.mesh.parent) G281.mesh.parent.remove(G281.mesh); }catch(e){} window.__ghost281=null; } } }catch(e){}/*v281*/ try{ var F=window.__ff280; if(!F) return; F.t+=dt; var px=playerCar.position.x,pz=playerCar.position.z,py=playerCar.position.y; if(!F.chute){ F.vy=Math.max(-20,(F.vy||0)-30*dt);/*v281 slower fall*/ var _go281=false; try{ _go281=!!(keys.g||keys.G||keys.KeyG||keys.f||keys.F||keys.KeyF); }catch(e){} if(F.t>2||_go281){ F.chute=true;/*v281 2s or G/F (GTA uses F)*/ F.vy=-3; try{ window.__swim278=false; }catch(e){} try{ if(window.__chuteM&&window.__chuteM.parent) window.__chuteM.parent.remove(window.__chuteM); }catch(e){} window.__chuteM=null; try{ if(typeof buildChuteMesh==='function'){ window.__chuteM=buildChuteMesh(); if(window.__chuteM&&playerCar.parent) playerCar.parent.add(window.__chuteM); } }catch(e){} } } else { var st=0; try{ st=(typeof joystickState!=='undefined'?joystickState.x:0)||0; }catch(e){} try{ if(keys.a||keys.A||keys.KeyA||keys.ArrowLeft) st+=1; }catch(e){}/*v283 like cars*/ try{ if(keys.d||keys.D||keys.KeyD||keys.ArrowRight) st-=1; }catch(e){} st=Math.max(-1,Math.min(1,st)); playerCar.rotation.y+=st*1.6*dt; var sk=3; try{ if(keys.w||keys.W||keys.KeyW||keys.ArrowUp||((typeof joystickActive!=='undefined'&&joystickActive)&&(typeof joystickState!=='undefined'&&joystickState.y<-0.2))) sk=5.5; }catch(e){}/*v283 W fast descent*/ try{ if(keys.s||keys.S||keys.KeyS||keys.ArrowDown||((typeof joystickActive!=='undefined'&&joystickActive)&&(typeof joystickState!=='undefined'&&joystickState.y>0.2))) sk=1.5; }catch(e){} F.vy+=(-sk-F.vy)*Math.min(1,2*dt); F.vx=0; F.vz=0;/*v281 vertical descent*/ } px+=F.vx*dt; pz+=F.vz*dt; py+=F.vy*dt; playerCar.position.x=px; playerCar.position.z=pz; playerCar.position.y=py; try{ if(window.__chuteM){ window.__chuteM.position.set(px,py+2.7,pz); window.__chuteM.rotation.y=playerCar.rotation.y; playerCar.rotation.x=0; playerCar.rotation.z=0;/*v295 level ride*/ } }catch(e){} var L=null; try{ L=pedSupportY(px,pz,py); }catch(e){} if(L===null||L===undefined||L<-1e8){ try{ L=getTerrainY(px,pz); }catch(e){} } var wet=false; try{ wet=(typeof getTerrainY==='function'&&typeof WATER_LEVEL!=='undefined'&&getTerrainY(px,pz)<WATER_LEVEL); }catch(e){} if(wet){ L=WATER_LEVEL+0.1; } if(L!==null&&L!==undefined&&L>-1e8&&py<=L+0.15){ var hard=!F.chute&&(F.vy<-12)&&!wet; playerCar.position.y=L+0.05; try{ if(window.__chuteM&&window.__chuteM.parent) window.__chuteM.parent.remove(window.__chuteM); }catch(e){} window.__chuteM=null; window.__ff280=null; try{ playerSpeed=0; }catch(e){} if(hard){ try{ addWanted(1); }catch(e){} try{ audioCrash('house'); }catch(e){} } } }catch(e){} }/*v280*/
function updatePlayer(dt){
    try{ if(window.__ride&&typeof railRideTick==='function'){ if(railRideTick(dt)) return; } }catch(e){}/*v179*/
    if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar==='heli'||SAVE.inv.curCar==='heliLow'){ updateHeli(dt); return; }if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&(SAVE.inv.curCar==='cessna'||SAVE.inv.curCar==='boeing')){ updatePlane(dt); return; }if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&(SAVE.inv.curCar==='boat'||SAVE.inv.curCar==='ship'||SAVE.inv.curCar==='cabinboat'||SAVE.inv.curCar==='yacht')){ updateBoat(dt); return; }/*v104*/ // v102: полет
    try{ if(window.__spawnXY&&!window.__spawnDone&&typeof applyCoordSpawn==='function'&&typeof playerCar!=='undefined'&&playerCar){ window.__spawnDone=true; applyCoordSpawn(); } }catch(e){} // v95
    if(typeof window!=='undefined'&&(window.__ff280||window.__ghost281)&&typeof ffTick280==='function'){ try{ ffTick280(dt); }catch(e){} if(window.__ff280) return; }/*v281 ghost flies on*/ const _rr294=(function(){ try{ var m=SAVE&&SAVE.inv&&SAVE.inv.curCar; return m==='run'||m==='rollers'; }catch(e){ return false; } })();/*v294 turn-to-drive 10/20*/
    const forward = keys.w||keys.W||keys.KeyW||keys.ArrowUp||joystickState.y<-0.2||(_rr294&&!(keys.s||keys.S||keys.KeyS||keys.ArrowDown||joystickState.y>0.2)&&((keys.a||keys.A||keys.KeyA||keys.ArrowLeft||keys.d||keys.D||keys.KeyD||keys.ArrowRight)||Math.abs(joystickState.x)>0.15));
    const reverse = keys.s||keys.S||keys.KeyS||keys.ArrowDown||joystickState.y>0.2;
    const keyboardSteer = (keys.a||keys.A||keys.KeyA||keys.ArrowLeft?1:0) - (keys.d||keys.D||keys.KeyD||keys.ArrowRight?1:0);
    const joystickSteer = Math.abs(joystickState.x)>0.15?joystickState.x:0;
    const steeringInput = keyboardSteer!==0?keyboardSteer:joystickSteer;

    if(typeof pedKillMode==='function'&&pedKillMode()){ if(forward) playerSpeed=Math.min(60,playerSpeed+(playerSpeed<0?160:90)*dt); else if(reverse) playerSpeed=Math.max(-60,playerSpeed-(playerSpeed>0?160:90)*dt); else playerSpeed*=Math.pow(0.02,dt); }/*v255*/
    else if(forward) playerSpeed += 34*dt;
    else if(reverse) playerSpeed -= 40*dt;
    else playerSpeed *= Math.pow(0.35,dt);

    playerSpeed = THREE.MathUtils.clamp(playerSpeed,(typeof progTopLo==='function'?progTopLo():-60),(typeof progTopHi==='function'?progTopHi():60));/*v181*/
    const speedFactor = Math.min(1, Math.abs(playerSpeed)/15);

    /*v255 steer*/ const _pk=(typeof pedKillMode==='function'&&pedKillMode());
    const _asp=Math.abs(playerSpeed);
    const _lim=0.78*(_pk?(1/(1+_asp*0.045)):1); /* меньше угол руля на скорости */
    const _tgt=THREE.MathUtils.clamp(steeringInput,-1,1)*_lim;
    const _rate=(Math.abs(_tgt)>Math.abs(steering)&&Math.abs(steeringInput)>0.01)?(_rr294?12.0:(_pk?3.2:5.0)):(_rr294?12.0:(_pk?7.0:6.0)); /* плавный набор, быстрый возврат */
    steering += (_tgt-steering)*Math.min(1,_rate*dt);
    if(Math.abs(steeringInput)<=0.01&&Math.abs(steering)<0.003) steering=0;
    steering = THREE.MathUtils.clamp(steering,-0.78,0.78);

    playerCar.rotation.y += (_pk?steering*(_rr294?Math.max(1.0,2.2-_asp*0.12):Math.min(1,0.35+_asp/10))*dt*2.4*(playerSpeed<0?-1:1):steering*speedFactor*dt*2.3*(playerSpeed<0?-1:1));/*v179*//*v222*/ // v32: назад руль наоборот

    const move=playerSpeed*dt;
    const dx=Math.sin(playerCar.rotation.y)*move, dz=Math.cos(playerCar.rotation.y)*move;

    var _boatBlock=false; try{ var _bwx=playerCar.position.x+dx,_bwz=playerCar.position.z+dz; if(getTerrainY(_bwx,_bwz)<WATER_LEVEL&&typeof boatBlocksAt==='function'&&boatBlocksAt(_bwx,_bwz)){ _boatBlock=true; playerSpeed*=0.5; } }catch(e){}/*v190*/ const moved = playerMoveWithCollision(dx,dz);/*v201*/
    if(_boatBlock||!moved){
        playerSpeed*=0.15;
        if(_boatBlock||(typeof pedKillMode==='function'&&pedKillMode())||lowSpeed()){ buildingCollisionCooldown=0.3; } else if(buildingCollisionCooldown<=0){ buildingCollisionCooldown=1.0; addDamage311(DMG311.house,DMGICO311.house); addWanted(1); audioCrash('house'); }
    }
    // Припаркованные авто — твёрдые для игрока: сдвиг + половина скорости
    (function(){
        const px=playerCar.position.x, pz=playerCar.position.z;
        const hit=collideParked(px, pz, 1.6);
        if(hit&&Math.abs(playerCar.position.y-hit.c.y)>2.5){ /* другой уровень (мост) — проезда нет */ }
        else if(hit){
            const c=hit.c, dd=Math.sqrt(hit.q);
            const _cfx=Math.sin(c.facing), _cfz=Math.cos(c.facing);
            if(orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),c.x,c.z,_cfx,_cfz,(typeof pedKillMode==='function'&&pedKillMode()?0.35:1.48),(typeof pedKillMode==='function'&&pedKillMode()?0.3:0.84),2.3,0.9,0.12)){/*v182*/
            if(typeof pedKillMode==='function'&&pedKillMode()){ try{ if(dd>1e-4){ playerCar.position.x+=hit.ddx/dd*0.5; playerCar.position.z+=hit.ddz/dd*0.5; } }catch(e){} if((window.__pedHitT||0)<performance.now()){ window.__pedHitT=performance.now()+1000; try{ playerSpeed*=0.5; }catch(e){} } }/*v226*/
            else { shovePlayer(c.x+hit.ddx/dd*hit.rr,c.z+hit.ddz/dd*hit.rr); nudgeParked(hit); if(lowSpeed()){ playerSpeed*=0.9; } else { playerSpeed*=0.5; if(collisionCooldown<=0){ collisionCooldown=1.0; addDamage311(DMG311.car,DMGICO311.car); addWanted(1); audioCrash('car'); } } }/*v190*/
            }
        }
        // Лестницы — не для машин
        for(const st of stairColliders){
            if(st.drive) continue;
            const dx=st.bx-st.ax, dz=st.bz-st.az, L2=dx*dx+dz*dz||1e-9;
            const t=Math.max(0,Math.min(1,((px-st.ax)*dx+(pz-st.az)*dz)/L2));
            const qx=st.ax+dx*t, qz=st.az+dz*t;
            const ddx=px-qx, ddz=pz-qz, rr=st.hw+0.9, q=ddx*ddx+ddz*ddz;
            if(q<rr*rr&&q>1e-6){
                const dd=Math.sqrt(q);
                playerCar.position.x=qx+ddx/dd*rr;
                playerCar.position.z=qz+ddz/dd*rr;
            }
        }
    })();

    playerCar.position.x = THREE.MathUtils.clamp(playerCar.position.x, DIST_MIN_X+3, DIST_MAX_X-3);
    playerCar.position.z = THREE.MathUtils.clamp(playerCar.position.z, DIST_MIN_Z+3, DIST_MAX_Z-3);

    const _pc0b=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'';
    const _pped=(typeof isPedModel==='function'&&isPedModel(_pc0b));
    var _psup=null; try{ if(_pped&&typeof pedSupportY==='function'){ _psup=pedSupportY(playerCar.position.x,playerCar.position.z,playerCar.position.y); } }catch(e){}
    let targetY = (_pped&&_psup!==null&&_psup!==undefined&&_psup>-1e8&&_psup<=playerCar.position.y+1.0)?_psup:computeDrivingY(playerCar.position.x, playerCar.position.z, playerCar.rotation.y, playerCar.position.y);
    try{ window.__swim278=false; if(_pped&&typeof getTerrainY==='function'&&typeof WATER_LEVEL!=='undefined'){ var _dep279=WATER_LEVEL-getTerrainY(playerCar.position.x,playerCar.position.z); if(_dep279>0.6){ targetY=WATER_LEVEL+0.1+Math.sin(performance.now()/1000*2.2)*0.07; if(playerSpeed>4) playerSpeed=4; else if(playerSpeed<-2) playerSpeed=-2; window.__swim278=true; } } }catch(e){}/*v279 swim needs 0.6 depth*/
    /*v271 y set below from max axle*/
    try{ var _pc0=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(typeof isPedModel==='function'&&isPedModel(_pc0)&&typeof pedFallTick==='function'){ pedFallTick(dt); } else { try{ window.__fallV=0; window.__fallFrom=null; }catch(e){} } }catch(e){}/*v204*/

    const sd=1.48;
    const frontX=playerCar.position.x+Math.sin(playerCar.rotation.y)*sd, frontZ=playerCar.position.z+Math.cos(playerCar.rotation.y)*sd;
    const backX=playerCar.position.x-Math.sin(playerCar.rotation.y)*sd, backZ=playerCar.position.z-Math.cos(playerCar.rotation.y)*sd;
    const frontY=computeDrivingY(frontX,frontZ,playerCar.rotation.y), backY=computeDrivingY(backX,backZ,playerCar.rotation.y);
    const slope=-Math.atan2(frontY-backY, sd*2);/*v276 nose+Z, minus like parked/movers*/
    playerCar.rotation.order='YXZ';/*v263 pitch visible at all headings*/
    playerCar.rotation.x = THREE.MathUtils.lerp(playerCar.rotation.x, (window.__swim278||window.__ff280?0:slope), Math.min(1,8*dt));
    playerCar.rotation.x = Math.max(-0.4,Math.min(0.4,playerCar.rotation.x));
    playerCar.rotation.z = Math.max(-0.4,Math.min(0.4,playerCar.rotation.z));

    const sideD=0.85;/*v275 on-car roll probes, car hw 0.84*/
    const leftX=playerCar.position.x+Math.cos(playerCar.rotation.y)*sideD, leftZ=playerCar.position.z-Math.sin(playerCar.rotation.y)*sideD;
    const rightX=playerCar.position.x-Math.cos(playerCar.rotation.y)*sideD, rightZ=playerCar.position.z+Math.sin(playerCar.rotation.y)*sideD;
    const leftY=computeDrivingY(leftX,leftZ,playerCar.rotation.y), rightY=computeDrivingY(rightX,rightZ,playerCar.rotation.y);
    const sideSlope=onBridgeDeck(playerCar.position.x,playerCar.position.z,playerCar.position.y)?0:Math.max(-0.25,Math.min(0.25,Math.atan2(leftY-rightY, sideD*2)));
    playerCar.rotation.z = THREE.MathUtils.lerp(playerCar.rotation.z, (window.__swim278||window.__ff280?0:sideSlope), Math.min(1,8*dt));
    if(typeof window==='undefined'||!window.__ff280){ playerCar.position.y = THREE.MathUtils.lerp(playerCar.position.y, targetY, Math.min(1,12*dt)); }/*v280 ff owns y*//*v275 center height, max hovered on slopes*/

    clampAboveTerrain(playerCar, PLAYER_RADIUS, 0.05);
    bridgeRailClamp(playerCar, PLAYER_RADIUS);

    if(collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
    if(window.__railCD>0){ window.__railCD-=dt; if(window.__railCD<0) window.__railCD=0; }
    if(buildingCollisionCooldown>0){ buildingCollisionCooldown-=dt; if(buildingCollisionCooldown<0) buildingCollisionCooldown=0; }
    if(!updatePlayer._st) updatePlayer._st={x:playerCar.position.x,z:playerCar.position.z,t:0};
    const _pst=updatePlayer._st;
    if((forward||reverse)&&Math.abs(playerSpeed)>4){
        _pst.t+=dt;
        if(_pst.t>2){
            _pst.t=0;
            if(Math.hypot(playerCar.position.x-_pst.x,playerCar.position.z-_pst.z)<2){
                for(let r=1;r<=10;r+=1){
                    let done=false;
                    for(let a=0;a<8;a++){
                        const nx=playerCar.position.x+Math.cos(a/8*Math.PI*2)*r, nz=playerCar.position.z+Math.sin(a/8*Math.PI*2)*r;
                        if(!circleHitsBuilding({x:nx,z:nz},1.0)){ playerCar.position.set(nx,computeDrivingY(nx,nz,0),nz); done=true; break; }
                    }
                    if(done) break;
                }
            }
            _pst.x=playerCar.position.x; _pst.z=playerCar.position.z;
        }
    }else{ _pst.t=0; _pst.x=playerCar.position.x; _pst.z=playerCar.position.z; }
}

/* =========================================================
   SCORE, CAMERA, MINIMAP, HUD, GAME STATE
========================================================= */

let score=0;

// Когда машина стоит и клавиши не нажаты — простое перемещение мыши
// вращает камеру вокруг машины, не трогая её саму. Удобно, если камера
// "залипла" в текстуре дома — можно осмотреться и найти дорогу.
let mouseNX = 0;
window.addEventListener('mousemove', e=>{
    mouseNX = (e.clientX/innerWidth)*2 - 1;
});

let freeLookYaw = 0;
function cameraBlocked(x,z,camY){
    const cands = queryGrid(x,z,3.2);
    for(const idx of cands){
        const b = buildings[idx];
        if(x<b.minX-1.2||x>b.maxX+1.2||z<b.minZ-1.2||z>b.maxZ+1.2) continue;
        if(!pointInPolygon(x,z,b.polygon)) continue;
        const bd=OSM_DATA.buildings[idx];
        const top=(b.baseY||0)+(bd&&bd.h?bd.h:9);
        if(top>camY+0.5) return true;
    }
    return false;
}
function setCam(m){ camMode=((m|0)%3+3)%3; if(typeof SAVE!=='undefined'&&SAVE){ SAVE.settings.cam=m; writeSave(); } }
function toggleCam(){ setCam((camMode+1)%3); try{audioBlip('good');}catch(e){} }
function toggleSettings(){
    try{
        const p=document.getElementById('settings');
        const sp=document.getElementById('splash');
        const playing=!sp||sp.style.display==='none';
        if(p&&p.style.display==='flex'){ hideSettings(); if(!gameEnded&&playing) paused=false; }
        else if(playing){ try{audioBlip('good');}catch(e){} openSettings(); }
    }catch(e){}
}
window.mmZoom=window.mmZoom||0;
function cycleMinimapZoom(){ window.mmZoom=((window.mmZoom||0)+1)%4; try{audioBlip('good');}catch(e){} }
window.__orb={yaw:0,pitch:0,dist:1};/*v188*/
function orbClamp(){ try{ var _pl=((window.__idleT247||0)>0.3)?2.0:0.9; __orb.pitch=Math.max(-_pl,Math.min(_pl,__orb.pitch)); __orb.dist=Math.max(0.15,Math.min(4,__orb.dist)); }catch(e){} }/*v222*/
function railCamPose(){ try{ var r=window.__ride; if(!r||!r.rv||!r.rv.units) return null; var un=r.rv.units[Math.max(0,Math.min(r.ui||0,r.rv.units.length-1))]; if(!un||un.x===undefined) return null; var y0=un.yaw||0; var hl=(un.hl||5.5); return {x:un.x+Math.sin(y0)*(hl+0.8),y:(un.y||0)+2.3,z:un.z+Math.cos(y0)*(hl+0.8),fx:Math.sin(y0),fz:Math.cos(y0)}; }catch(e){ return null; } }
try{(function(){ var g=document.getElementById('game'); if(!g||g.__orbInit) return; g.__orbInit=true; try{ g.style.touchAction='none'; var _cv=g.querySelector('canvas'); if(_cv) _cv.style.touchAction='none'; }catch(e){}/*v188*/
var drag=null,pinch0=0,dist0=1;
g.addEventListener('mousedown',function(e){ try{ if(e.target&&e.target.tagName!=='CANVAS') return; try{ if(typeof joystickActive!=='undefined'&&joystickActive) return; }catch(_e247){} drag={x:e.clientX,y:e.clientY}; }catch(e){} });
window.addEventListener('mousemove',function(e){ try{ try{ if(typeof e.buttons!=='undefined'&&!e.buttons){ drag=null; } }catch(_e247){} if(!drag){ if((window.__idleT247||0)>0.3) return; __orb.pitch=Math.max(-0.9,Math.min(0.9,(e.clientY/Math.max(1,window.innerHeight||800)-0.5)*1.4)); orbClamp(); return; } try{ if(typeof joystickActive!=='undefined'&&joystickActive){ drag=null; return; } }catch(_e247){} var _im=((window.__idleT247||0)>0.3)?1.6:1; __orb.yaw-=(e.clientX-drag.x)*0.005*_im; __orb.pitch-=(e.clientY-drag.y)*0.004*_im;/*v284 mouse pitch like touch*/ drag={x:e.clientX,y:e.clientY}; try{window.__orbT=performance.now();}catch(e){} orbClamp(); }catch(e){} });/*v189*/
window.addEventListener('mouseup',function(){ drag=null; }); document.documentElement.addEventListener('mouseleave',function(){ try{ drag=null; }catch(e){} }); window.addEventListener('blur',function(){ try{ drag=null; }catch(e){} });
g.addEventListener('wheel',function(e){ try{ if(e.target&&e.target.tagName!=='CANVAS') return; e.preventDefault(); __orb.dist*=1-e.deltaY*0.001; try{window.__orbT=performance.now();}catch(e){} orbClamp();/*v207*/ }catch(e){} },{passive:false});
g.addEventListener('dblclick',function(e){ try{ __orb.yaw=0; __orb.pitch=0; __orb.dist=1; }catch(e){} });
g.addEventListener('touchstart',function(e){ try{ var t=e.touches; try{ if(typeof joystickActive!=='undefined'&&joystickActive) return; }catch(_e247){} if(t.length===1){ var o=t[0]; drag={x:o.clientX,y:o.clientY}; } else if(t.length===2){ pinch0=Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY); dist0=__orb.dist; drag=null; } }catch(e){} },{passive:true});
g.addEventListener('touchmove',function(e){ try{ var t=e.touches; if(t.length===1&&drag&&!(typeof joystickActive!=='undefined'&&joystickActive)){ var o=t[0]; var _im=((window.__idleT247||0)>0.3)?2:1; __orb.yaw-=(o.clientX-drag.x)*0.004*_im; __orb.pitch-=(o.clientY-drag.y)*0.004*_im;/*v190*/ try{window.__orbT=performance.now();}catch(e){} drag={x:o.clientX,y:o.clientY}; orbClamp(); } else if(t.length===2&&pinch0>0){ var pr=Math.hypot(t[0].clientX-t[1].clientX,t[0].clientY-t[1].clientY); __orb.dist=dist0*pinch0/Math.max(20,pr); try{window.__orbT=performance.now();}catch(e){} orbClamp(); } }catch(e){} },{passive:true});
g.addEventListener('touchend',function(e){ try{ if(e.touches.length<2) pinch0=0; if(e.touches.length===0) drag=null; }catch(e){} });
})();}catch(e){}
/*v187*/
function updateCamera(dt){ try{ if(typeof joyDecayTick==='function') joyDecayTick(dt); }catch(e){}
    if(camMode===1){
        try{ var _rc=(typeof railCamPose==='function')?railCamPose():null; if(_rc){ var _oy2=((window.__orb&&window.__orb.yaw)||0),_op2=((window.__orb&&window.__orb.pitch)||0),_cy2=Math.cos(_op2),_ya2=Math.atan2(_rc.fx,_rc.fz)+_oy2; camera.position.set(_rc.x,_rc.y,_rc.z); camera.lookAt(_rc.x+Math.sin(_ya2)*_cy2*20,_rc.y-0.3+Math.sin(_op2)*20,_rc.z+Math.cos(_ya2)*_cy2*20); if(camera.fov!==80){ camera.fov=80; camera.updateProjectionMatrix(); } playerCar.visible=false; return; } }catch(e){}/*v187*/
        const fx=Math.sin(playerCar.rotation.y), fz=Math.cos(playerCar.rotation.y);
        camera.position.set(playerCar.position.x+fx*0.4,playerCar.position.y+1.25,playerCar.position.z+fz*0.4);
        var _oy=((window.__orb&&window.__orb.yaw)||0),_op=((window.__orb&&window.__orb.pitch)||0),_cy=Math.cos(_op),_ya=Math.atan2(fx,fz)+_oy; camera.lookAt(playerCar.position.x+Math.sin(_ya)*_cy*20,playerCar.position.y+1.1+Math.sin(_op)*20,playerCar.position.z+Math.cos(_ya)*_cy*20);/*v187*/
        if(camera.fov!==80){ camera.fov=80; camera.updateProjectionMatrix(); }
        playerCar.visible=false;
        return;
    }else{
        if(camera.fov!==65){ camera.fov=65; camera.updateProjectionMatrix(); }
        playerCar.visible=true;
    }
    const forwardKey = keys.w||keys.W||keys.KeyW||keys.ArrowUp;
    const reverseKey = keys.s||keys.S||keys.KeyS||keys.ArrowDown;
    const steerKey = keys.a||keys.A||keys.KeyA||keys.ArrowLeft||keys.d||keys.D||keys.KeyD||keys.ArrowRight;
    const noInput = !forwardKey && !reverseKey && !steerKey && !joystickActive;
    const stationary = Math.abs(playerSpeed) < 0.5;

    try{ if(stationary&&noInput){ window.__idleT247=((window.__idleT247||0)+dt); } else { window.__idleT247=0; } }catch(_e247){} const _manO=(performance.now()-(window.__orbT||0))<6000; const targetFreeLook = ((window.__idleT247||0)>0.8&&!_manO&&Math.abs((window.__orb&&window.__orb.yaw)||0)<0.05 ? mouseNX*2.6 : 0); if(_manO&&freeLookYaw!==0){ try{ __orb.yaw+=freeLookYaw; }catch(e){} freeLookYaw=0; }
    freeLookYaw = THREE.MathUtils.lerp(freeLookYaw, targetFreeLook, Math.min(1, 4*dt));

    /*v255 camera*/
    const _vy=playerCar.rotation.y;
    if(window.__ch===undefined||isNaN(window.__ch)) window.__ch=_vy;
    { const _sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0);
      let _d=Math.atan2(Math.sin(_vy-window.__ch),Math.cos(_vy-window.__ch));
      const _rt=(_sp<0.5?0.0:Math.min(4.5,1.2+_sp*0.12))*(((window.__orbT||0)+6000>performance.now())?0:1);/*v266 orbit sticks*/; /* GTA: подтягивается к курсу, сильнее на скорости; ручной поворот блокирует */
      if(_sp<0.5){ window.__ch+=_d*Math.min(1,0.5*dt); } else window.__ch+=_d*Math.min(1,_rt*dt);
    }
    const camYaw = window.__ch + freeLookYaw + ((window.__orb&&window.__orb.yaw)||0) + ((window.__revT||0)*Math.PI);
    const _isShip=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&(SAVE.inv.curCar==='ship'||SAVE.inv.curCar==='shipLow'||SAVE.inv.curCar==='boeing'));
    const _isPed=(typeof isPedModel==='function'&&typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&isPedModel(SAVE.inv.curCar));
    var _mv=false; try{ _mv=!!(keys.w||keys.W||keys.KeyW||keys.ArrowUp||keys.s||keys.S||keys.KeyS||keys.ArrowDown); if(joystickState.y<-0.2||joystickState.y>0.2||Math.abs(joystickState.x)>0.15) _mv=true; if(Math.abs(playerSpeed)>0.8) _mv=true; }catch(e){}
    var _man=false; try{ _man=(performance.now()-(window.__orbT||0))<1500; }catch(e){}
    if(_mv&&!_man){ try{ __orb.pitch+=(0-__orb.pitch)*Math.min(1,2.5*dt); }catch(e){} try{ __orb.yaw+=(0-__orb.yaw)*Math.min(1,1.8*dt); }catch(e){} }/*v276 orbit aligns on gas: yaw decays while driving, sticks when parked*/ /* dist НЕ сбрасываем — зум остаётся */
    try{ var _spd245=playerSpeed||0; var _rq245=!!(keys.s||keys.S||keys.KeyS||keys.ArrowDown||(joystickActive&&joystickState.y>0.2)); var _rt245=(_spd245<-0.8&&_rq245)?1:((_spd245>-0.8)?0:(window.__revT||0)); window.__revT=(window.__revT||0)+(_rt245-(window.__revT||0))*Math.min(1,3*dt); }catch(_e245){}
    /* сферическая орбита: R — расстояние, phi — угол вверх; зум меняет ТОЛЬКО R, камера скользит к игроку по лучу */
    const _R0=(camMode===2?(_isShip?15:8.5):(_isPed?5.2:(_isShip?36:16)));
    const _bph=(camMode===2?0.30:(_isPed?0.28:(_isShip?0.34:0.40)));
    const _idle=(window.__idleT247||0)>0.3; let _phi=_bph+(((window.__orb&&window.__orb.pitch)||0)*(_idle?0.9:0.55)); _phi=_idle?Math.max(-1.5,Math.min(1.5,_phi)):Math.max(0.06,Math.min(1.25,_phi)); window.__phiS=(window.__phiS===undefined)?_phi:window.__phiS+(_phi-window.__phiS)*Math.min(1,10*dt); _phi=window.__phiS;
    const _od=(window.__orb&&window.__orb.dist)||1;
    const _Rmin=(_isPed?1.6:2.6);
    let R=Math.max(_Rmin,_R0*_od);
    const _pivY=playerCar.position.y+(_isPed?1.5:1.2);
    const _ce=Math.cos(_phi), _se=Math.sin(_phi);
    const _ux=-Math.sin(camYaw)*_ce, _uy=_se, _uz=-Math.cos(camYaw)*_ce; /* единичный луч от игрока к камере */
    let k=1; /* доля R, доступная без стен/земли */
    for(let tt=1;tt>0.12;tt-=0.06){
        const cx=playerCar.position.x+_ux*R*tt, cz=playerCar.position.z+_uz*R*tt, cy=_pivY+_uy*R*tt;
        let bad=cy<getTerrainY(cx,cz)+0.4||cameraBlocked(cx,cz,cy);
        if(!bad){ for(let f=0.33;f<1;f+=0.33){ const sx=playerCar.position.x+_ux*R*tt*f, sz=playerCar.position.z+_uz*R*tt*f, sy=_pivY+_uy*R*tt*f; if(cameraBlocked(sx,sz,sy)){ bad=true; break; } } }
        if(!bad){ k=tt; break; } k=tt;
    }
    k=Math.max(k,Math.min(1,_Rmin/R));
    const _desired=window.__camK===undefined?k:window.__camK;
    window.__camK=_desired+(k-_desired)*Math.min(1,(k<_desired?14:2.5)*dt); /* прижимаемся быстро, отъезжаем плавно */
    R*=window.__camK;
    _camOff.set(_ux*R,_uy*R,_uz*R);
    const target = _camTgt.set(playerCar.position.x,_pivY,playerCar.position.z).add(_camOff);
    const _fl=1-Math.pow(0.0004,dt); /* позиция следует чуть мягче */
    camera.position.lerp(target,_fl);
    const lookAt = _camLook.set(playerCar.position.x,_pivY,playerCar.position.z); lookAt.y+=_isPed?0.45:0.9;/*v245*//*v189*/
    try{ for(var _cp=0;_cp<8;_cp++){ if(!cameraBlocked(camera.position.x,camera.position.z,camera.position.y)) break; camera.position.x+=(playerCar.position.x-camera.position.x)*0.25; camera.position.y+=(playerCar.position.y+1.5-camera.position.y)*0.25; camera.position.z+=(playerCar.position.z-camera.position.z)*0.25; } }catch(e){}/*v190*/ try{ var _gn=_isPed?0.15:0.5; if(camera.near!==_gn){ camera.near=_gn; camera.updateProjectionMatrix(); } var _gg=getTerrainY(camera.position.x,camera.position.z)+(_isPed?0.22:0.5); if(camera.position.y<_gg) camera.position.y=_gg; }catch(e){}/*v208*/ camera.lookAt(lookAt);
}

function drawMinimapZoomed(){
    try{
        const H=window.mmZoom===2?500:(window.mmZoom===3?150:2500);
        const cx=playerCar.position.x, cz=playerCar.position.z;
        const sc=MINIMAP_SIZE/(H*2);
        const _mq=window.mmZoom===3?25:250; const key=window.mmZoom+':'+Math.round(cx/_mq)+':'+Math.round(cz/_mq);
        if(!window.__mmCache||window.__mmCache.key!==key){
            const cv=document.createElement('canvas'); cv.width=MINIMAP_SIZE; cv.height=MINIMAP_SIZE;
            const g=cv.getContext('2d');
            const PX=function(x){ return (x-cx)*sc+MINIMAP_SIZE/2; }, PZ=function(z){ return (z-cz)*sc+MINIMAP_SIZE/2; };
            g.fillStyle='#16201a'; g.fillRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);
            g.lineCap='round'; g.lineJoin='round';
            g.strokeStyle='rgba(140,200,255,.25)'; g.lineWidth=1;
            const _mgs=H<=500?100:1000;
            for(let gx=Math.ceil((cx-H*1.5)/_mgs)*_mgs; gx<=cx+H*1.5; gx+=_mgs){ g.beginPath(); g.moveTo(PX(gx),PZ(cz-H*1.5)); g.lineTo(PX(gx),PZ(cz+H*1.5)); g.stroke(); }/*v198*/ g.strokeStyle='rgba(140,200,255,.4)'; g.lineWidth=2; for(let gx5=Math.ceil((cx-H*1.5)/5000)*5000; gx5<=cx+H*1.5; gx5+=5000){ g.beginPath(); g.moveTo(PX(gx5),PZ(cz-H*1.5)); g.lineTo(PX(gx5),PZ(cz+H*1.5)); g.stroke(); }/*v198*/ g.strokeStyle='rgba(140,200,255,.25)'; g.lineWidth=1;/*v191*/
            for(let gz=Math.ceil((cz-H)/_mgs)*_mgs; gz<=cz+H; gz+=_mgs){ g.beginPath(); g.moveTo(PX(cx-H*1.5),PZ(gz)); g.lineTo(PX(cx+H*1.5),PZ(gz)); g.stroke(); }/*v198*/ g.strokeStyle='rgba(140,200,255,.4)'; g.lineWidth=2; for(let gz5=Math.ceil((cz-H)/5000)*5000; gz5<=cz+H; gz5+=5000){ g.beginPath(); g.moveTo(PX(cx-H*1.5),PZ(gz5)); g.lineTo(PX(cx+H*1.5),PZ(gz5)); g.stroke(); }/*v198*/ g.strokeStyle='rgba(140,200,255,.25)'; g.lineWidth=1;/*v191*/
            g.strokeStyle='rgba(255,220,60,.9)'; try{ g.globalAlpha=0.16; for(const dd3 of OSM_DATA.districts){ if(!dd3.p||dd3.name==='@coord') continue; g.fillStyle=((typeof DISTC==='function')?DISTC(dd3.name):'#888888'); for(const ring of dd3.p){ g.beginPath(); for(let k=0;k<ring.length;k+=2){ const mx=PX(ring[k]),my=PZ(ring[k+1]); if(k===0)g.moveTo(mx,my); else g.lineTo(mx,my); } g.closePath(); g.fill(); } } g.globalAlpha=1; }catch(e){}/*v190*/
            for(const dd of OSM_DATA.districts){
                if(!dd.p||dd.name==='@coord') continue;
                for(const ring of dd.p){
                    g.beginPath();
                    for(let k=0;k<ring.length;k+=2){ const mx=PX(ring[k]),my=PZ(ring[k+1]); if(k===0)g.moveTo(mx,my); else g.lineTo(mx,my); }
                    g.closePath(); g.stroke();
                }
            }
            for(const st of queryStreets(cx,cz,H*1.4)){
                if(st.cls==='ped') continue;
                g.lineWidth=Math.max(0.7,st.width*sc*(st.cls==='service'?0.55:1));
                g.strokeStyle=st.bridge?'#8a7a55':(st.cls==='service'?'#4a4d46':'#3a3d40');
                g.beginPath();
                let started=false;
                for(const p of st.points){
                    const mx=PX(p[0]),my=PZ(p[1]);
                    if(mx<-20||mx>MINIMAP_SIZE+20||my<-20||my>MINIMAP_SIZE+20){ started=false; continue; }
                    if(!started){ g.moveTo(mx,my); started=true; } else g.lineTo(mx,my);
                }
                g.stroke();
            }
            g.fillStyle='#5b5147';
            const c0=chunkOf(cx-H,cz-H), c1=chunkOf(cx+H,cz+H);
            for(let ax=c0[0];ax<=c1[0];ax++) for(let az=c0[1];az<=c1[1];az++){
                const arr=buildingsByChunk.get(chunkKeyOf(ax,az));
                if(!arr) continue;
                for(const bi of arr){
                    const bld=buildings[bi]; if(!bld||!bld.polygon) continue;
                    g.beginPath();
                    let started=false;
                    for(const q of bld.polygon){
                        const mx=PX(q[0]),my=PZ(q[1]);
                        if(!started){ g.moveTo(mx,my); started=true; } else g.lineTo(mx,my);
                    }
                    g.closePath(); g.fill();
                }
            }
            window.__mmCache={key:key,cv:cv};
        }
        ctx.drawImage(window.__mmCache.cv,0,0);
        const PX2=function(x){ return (x-cx)*sc+MINIMAP_SIZE/2; }, PZ2=function(z){ return (z-cz)*sc+MINIMAP_SIZE/2; };
        try{
            const cp=checkpoints[currentCheckpoint];
            if(cp){ const mx=PX2(cp.position.x),my=PZ2(cp.position.z); ctx.beginPath(); ctx.arc(mx,my,5,0,Math.PI*2); ctx.strokeStyle='#00ff66'; ctx.lineWidth=2; ctx.stroke(); }
        }catch(e){}
        for(const p of policeCars){
            const mx=PX2(p.car.position.x),my=PZ2(p.car.position.z);
            ctx.beginPath(); ctx.arc(mx,my,3.5,0,Math.PI*2); ctx.fillStyle='#ff3030'; ctx.fill();
        }
        ctx.save(); ctx.translate(MINIMAP_SIZE/2,MINIMAP_SIZE/2); ctx.rotate(-playerCar.rotation.y);
        ctx.beginPath(); ctx.moveTo(0,7); ctx.lineTo(4.5,-5); ctx.lineTo(0,-3); ctx.lineTo(-4.5,-5); ctx.closePath();
        ctx.fillStyle='#42a5ff'; ctx.fill(); ctx.restore();
    }catch(e){}
}
function buildDistrictBorders(){
    if(window.__distBorders) return;
    try{
        const pos=[], col=[];
        const R=0.18, G=0.15, B=0.03, H=10;
        for(const dd of OSM_DATA.districts){
            if(!dd.p||dd.name==='@coord') continue;
            for(const ring of dd.p){
                const v=[];
                for(let k=0;k<ring.length;k+=2) v.push([ring[k],ring[k+1]]);
                if(v.length<2) continue;
                v.push([v[0][0],v[0][1]]);
                for(let k=0;k<v.length-1;k++){
                    const ax=v[k][0], az=v[k][1], bx=v[k+1][0], bz=v[k+1][1];
                    const L=Math.hypot(bx-ax,bz-az);
                    if(!(L>0.01)) continue;
                    const steps=Math.max(1,Math.min(8,Math.round(L/15)));
                    for(let s2=0;s2<steps;s2++){
                        const px=ax+(bx-ax)*s2/steps, pz=az+(bz-az)*s2/steps;
                        const qx=ax+(bx-ax)*(s2+1)/steps, qz=az+(bz-az)*(s2+1)/steps;
                        let py=0, qy=0;
                        try{ py=getTerrainY(px,pz); qy=getTerrainY(qx,qz); }catch(e){ continue; }
                        pos.push(px,py,pz, px,py+H,pz, qx,qy,qz, px,py+H,pz, qx,qy,qz, qx,qy+H,qz);
                        col.push(R,G,B, 0,0,0, R,G,B, 0,0,0, R,G,B, 0,0,0);
                    }
                }
            }
        }
        if(!pos.length) return;
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
        const m=new THREE.LineBasicMaterial({color:0xffffff,vertexColors:true,transparent:true,opacity:0.85,blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide});
        const mesh=new THREE.Mesh(g,m);
        mesh.frustumCulled=false;
        mesh.renderOrder=5;
        scene.add(mesh);
        window.__distBorders=mesh;
    }catch(e){}
}

const minimap = document.getElementById('minimap');
const ctx = minimap.getContext('2d');
minimap.addEventListener('click',function(){ try{cycleMinimapZoom();}catch(e){} });
const MINIMAP_SIZE = 145;
const DIST_W=DIST_MAX_X-DIST_MIN_X, DIST_D=DIST_MAX_Z-DIST_MIN_Z;
const MINIMAP_SCALE = MINIMAP_SIZE/Math.max(DIST_W,DIST_D);
const MINIMAP_OFFSET_X = (MINIMAP_SIZE-DIST_W*MINIMAP_SCALE)/2;
const MINIMAP_OFFSET_Y = (MINIMAP_SIZE-DIST_D*MINIMAP_SCALE)/2;

function worldToMap(x,z){
    return { x:(x-DIST_MIN_X)*MINIMAP_SCALE+MINIMAP_OFFSET_X, y:(z-DIST_MIN_Z)*MINIMAP_SCALE+MINIMAP_OFFSET_Y };
}

// Миникарта строится из тех же ГЛОБАЛЬНЫХ данных (STREETS/buildings[]),
// что не зависят от того, какие чанки сейчас визуально прогружены —
// на миникарте всегда видна вся территория.
let minimapStatic = null;
function buildMinimapStatic(){
    minimapStatic = document.createElement('canvas');
    minimapStatic.width = MINIMAP_SIZE; minimapStatic.height = MINIMAP_SIZE;
    const sctx = minimapStatic.getContext('2d');
    sctx.fillStyle='#16201a'; sctx.fillRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);

    sctx.lineCap='round'; sctx.lineJoin='round';
    for(const street of STREETS){
        if(street.cls==='ped') continue;
        sctx.lineWidth = Math.max(0.5, street.width*MINIMAP_SCALE*(street.cls==='service'?0.55:1));
        sctx.strokeStyle = street.bridge ? '#8a7a55' : (street.cls==='service' ? '#4a4d46' : '#3a3d40');
        sctx.beginPath();
        street.points.forEach((p,i)=>{
            const m = worldToMap(p[0],p[1]);
            if(i===0) sctx.moveTo(m.x,m.y); else sctx.lineTo(m.x,m.y);
        });
        sctx.stroke();
    }

    sctx.fillStyle='#5b5147';
    for(const b of buildings){
        sctx.beginPath();
        b.polygon.forEach(([x,z],i)=>{
            const m = worldToMap(x,z);
            if(i===0) sctx.moveTo(m.x,m.y); else sctx.lineTo(m.x,m.y);
        });
        sctx.closePath();
        sctx.fill();
    }
    sctx.strokeStyle='rgba(140,200,255,.13)'; sctx.lineWidth=1;
for(let _gx=Math.ceil(DIST_MIN_X/1000)*1000-20000; _gx<=DIST_MAX_X+20000; _gx+=1000){ const _m0=worldToMap(_gx,DIST_MIN_Z-20000), _m1=worldToMap(_gx,DIST_MAX_Z+20000); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
for(let _gz=Math.ceil(DIST_MIN_Z/1000)*1000-8000; _gz<=DIST_MAX_Z+8000; _gz+=1000){ const _m0=worldToMap(DIST_MIN_X-20000,_gz), _m1=worldToMap(DIST_MAX_X+20000,_gz); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
sctx.strokeStyle='rgba(140,200,255,.30)'; sctx.lineWidth=2;/*v196*/
for(let _gx=Math.ceil(DIST_MIN_X/5000)*5000-20000; _gx<=DIST_MAX_X+20000; _gx+=5000){ const _m0=worldToMap(_gx,DIST_MIN_Z-20000), _m1=worldToMap(_gx,DIST_MAX_Z+20000); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
for(let _gz=Math.ceil(DIST_MIN_Z/5000)*5000-8000; _gz<=DIST_MAX_Z+8000; _gz+=5000){ const _m0=worldToMap(DIST_MIN_X-20000,_gz), _m1=worldToMap(DIST_MAX_X+20000,_gz); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
sctx.strokeStyle='rgba(255,220,60,.85)'; sctx.lineWidth=1;
for(const dd of OSM_DATA.districts){ if(!dd.p||dd.name==='@coord') continue; for(const ring of dd.p){ sctx.beginPath(); for(let k=0;k<ring.length;k+=2){ const m=worldToMap(ring[k],ring[k+1]); if(k===0)sctx.moveTo(m.x,m.y); else sctx.lineTo(m.x,m.y); } sctx.closePath(); sctx.stroke(); } };try{ sctx.globalAlpha=0.16; for(const dd2 of OSM_DATA.districts){ if(!dd2.p||dd2.name==='@coord') continue; sctx.fillStyle=((typeof DISTC==='function')?DISTC(dd2.name):'#888888'); for(const ring of dd2.p){ sctx.beginPath(); for(let k=0;k<ring.length;k+=2){ const m=worldToMap(ring[k],ring[k+1]); if(k===0)sctx.moveTo(m.x,m.y); else sctx.lineTo(m.x,m.y); } sctx.closePath(); sctx.fill(); } } sctx.globalAlpha=1; }catch(e){}/*v190*/
sctx.strokeStyle='rgba(255,255,255,.25)'; sctx.lineWidth=1;
    sctx.strokeRect(.5,.5,MINIMAP_SIZE-1,MINIMAP_SIZE-1);
    try{buildDistrictBorders();}catch(e){}
}

var __dwTick=0;
const MARITIME_M=22224;
function distDisplay(ukName){
    try{
        var s=String(ukName||'');
        if(!s) return s;
        var L='uk';
        try{ L=SAVE.settings.lang; }catch(e){}
        var out=s;
        try{ if(typeof trName==='function') out=trName(s); }catch(e){} try{ if(s==='\u0427\u043E\u0440\u043D\u0435 \u043C\u043E\u0440\u0435'){ try{ out=t('sea'); }catch(e){} } }catch(e){}/*v190*/
        if(L!=='ru'){try{var _ru={'Киевский':1,'Киевский район':1,'Приморский':1,'Приморский район':1,'Пересыпский':1,'Пересыпский район':1,'Хаджибейский':1,'Хаджибейский район':1};if(_ru[out])out=s;}catch(e){}}
        return out;
    }catch(e){ return ukName; }
}
function nearWater(x,z){ try{ var r=60; var pts=[[x,z],[x+r,z],[x-r,z],[x,z+r],[x,z-r]]; for(var i=0;i<pts.length;i++){ var h=null; try{ h=getTerrainY(pts[i][0],pts[i][1]); }catch(e){} if(h!==null&&h<WATER_LEVEL) return true; } }catch(e){} return false; }
function districtAt(x,z){
    try{
        for(const dd of OSM_DATA.districts){
            if(!dd.p||dd.name==='@coord') continue;
            for(const ring of dd.p){ if(inFlatPoly(x,z,ring)) return dd.name; }
        }
        var _wl=0.35;
        try{ if(typeof WATER_LEVEL!=='undefined') _wl=WATER_LEVEL; }catch(e){}
        var _h=null;
        try{ _h=getTerrainY(x,z); }catch(e){}
        if(_h!==null&&_h<_wl){
            var _best=null,_bd=MARITIME_M*MARITIME_M;
            for(const dd of OSM_DATA.districts){
                if(!dd.p||dd.name==='@coord') continue;
                for(const ring of dd.p){
                    for(let k=0;k<ring.length;k+=8){
                        const dx=x-ring[k],dz=z-ring[k+1],dd2=dx*dx+dz*dz;
                        if(dd2<_bd){_bd=dd2;_best=dd.name;}
                    }
                }
            }
            if(_best) return _best; try{ if(getTerrainY(x,z)<WATER_LEVEL) return '\u0427\u043E\u0440\u043D\u0435 \u043C\u043E\u0440\u0435'; }catch(e){}/*v190*/
        }
    }catch(e){}
    try{ if(nearWater(x,z)) return '\u0427\u043E\u0440\u043D\u0435 \u043C\u043E\u0440\u0435'; }catch(e){}
    return 'Одеська область';/*v194*/
}

function __spawnVerify(){
    var dn=null;
    try{dn=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district')));}catch(e){return;}
    if(!dn) return;
    var dd=null;
    try{dd=(OSM_DATA.districts||[]).find(function(d){return d.name===dn;});}catch(e){return;}
    if(!dd||!dd.p||!dd.p.length) return;
    var inside=false;
    try{for(var ri=0;ri<dd.p.length;ri++){if(inFlatPoly(playerCar.position.x,playerCar.position.z,dd.p[ri])){inside=true;break;}}}catch(e){return;}
    if(inside) return;
    var cx=0,cz=0,cn=0;
    try{var r0=dd.p[0];for(var qi=0;qi+1<r0.length;qi+=2){cx+=r0[qi];cz+=r0[qi+1];cn++;}}catch(e){return;}
    if(cn<=0) return;
    try{placePlayerAt(cx/cn,cz/cn);}catch(e){return;}
}
function districtWatch(){
    if((__dwTick=(__dwTick+1)%20)!==0) return;
    try{
        const nm=districtAt(playerCar.position.x,playerCar.position.z);
        const now=(typeof performance!==undefined&&performance.now)?performance.now():0;
        window.__lastDistT=window.__lastDistT||{};
        if(nm&&nm!==window.__lastDist){
            const lastT=window.__lastDistT[nm]||0;
            if(!lastT||now-lastT>3000){
                try{showDistrict(distDisplay(nm));}catch(e){}
                window.__lastDistT[nm]=now; window.__toastHoldUntil=now+3200;
            }
        }
        window.__lastDist=nm;
    }catch(e){}
}

function toggleDataPanel(){
    try{
        let el=document.getElementById('datapanel');
        if(!el){
            el=document.createElement('div'); el.id='datapanel';
            el.style.cssText='position:absolute;left:12px;bottom:12px;z-index:40;pointer-events:none;background:rgba(0,40,0,.55);border:1px solid rgba(60,255,120,.5);color:#b6ffb6;font:12px monospace;padding:6px 9px;border-radius:8px;display:none;white-space:pre;';
            document.getElementById('ui').appendChild(el);
        }
        el.style.display=(el.style.display==='none')?'block':'none';
    }catch(e){}
}
function updateDataPanel(){
    try{
        const el=document.getElementById('datapanel');
        if(!el||el.style.display==='none') return;
        if((__dwTick%10)!==0) return;
        let st='',ds='-';
        try{ st=nearestStreetName(playerCar.position.x,playerCar.position.z); }catch(e){}
        try{ const d0=districtAt(playerCar.position.x,playerCar.position.z); ds=d0?distDisplay(d0):'-'; }catch(e){}
        const px=playerCar.position.x,pz=playerCar.position.z;
        let ch='-',fp='-';
        try{ const c=chunkOf(px,pz); ch=c[0]+':'+c[1]; }catch(e){}
        try{ fp=(typeof fpsSmoothed!=='undefined'&&fpsSmoothed)?Math.round(fpsSmoothed):'-'; }catch(e){}
        let ray='LAY -',ovr='';
        try{
            const yaw=playerCar.rotation.y;
            const tx=px-Math.sin(yaw)*8, tz=pz-Math.cos(yaw)*8;
            const gy=getTerrainY(tx,tz), rd=getRoadY(tx,tz);
            const rc=new THREE.Raycaster(new THREE.Vector3(tx,gy+6,tz),new THREE.Vector3(0,-1,0),0,12);
            const hits=rc.intersectObjects(scene.children,true)||[];
            let over=0,first=null,ovlist=[];
            for(let k=0;k<hits.length;k++){
                const h=hits[k];
                const hy=(h&&h.point)?h.point.y:null;
                if(hy===null) continue;
                if(!first) first=h;
                if(hy>rd+0.15){
                    over++;
                    if(ovlist.length<3){
                        let cn='-',nm2=h.object?(h.object.name||h.object.type):'?';
                        try{
                            const m2=h.object.material;
                            const mm=Array.isArray(m2)?m2[0]:m2;
                            if(mm&&mm.color) cn='#'+mm.color.getHexString();
                        }catch(e){}
                        ovlist.push(hy.toFixed(2)+' '+cn+' '+nm2);
                    }
                }
            }
            if(first){
                let col='-',nm=first.object?(first.object.name||first.object.type):'?';
                try{
                    const m=first.object.material;
                    const mm=Array.isArray(m)?m[0]:m;
                    if(mm&&mm.color) col='#'+mm.color.getHexString();
                }catch(e){}
                const dy=first.point.y-rd;
                let dt=(dy>=0?'+':'')+dy.toFixed(2);
                if(dy>0.15||over>0) dt+='!!';
                ray='LAY g:'+gy.toFixed(2)+' r:'+rd.toFixed(2)+' top:'+first.point.y.toFixed(2)+' d:'+dt+' '+col+' '+nm+' over:'+over+' n:'+hits.length;
                if(ovlist.length) ovr='OVR '+ovlist.join(' | ');
            }else{
                ray='LAY g:'+gy.toFixed(2)+' r:'+rd.toFixed(2)+' top:miss n:'+hits.length;
            }
        }catch(e){ ray='LAY err:'+(e&&e.message?e.message:e); }
        el.textContent='X:'+Math.round(px)+' Y:'+Math.round(pz)+' ch:'+ch+' fps:'+fp+'\n'+st+'\n'+ds+'\n'+ray+(ovr?'\n'+ovr:'');
    }catch(e){}
}/*v320 tech-info on I: chunk/fps/raycast layers over road*/
function drawMinimap(){
    if(!minimapStatic) buildMinimapStatic();
    ctx.clearRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);
    try{districtWatch();}catch(e){} try{updateDataPanel();}catch(e){}
    if(window.mmZoom){ drawMinimapZoomed(); return; }
    ctx.drawImage(minimapStatic,0,0);

    try{ if(!(SAVE&&SAVE.settings&&SAVE.settings.hint==='hard')){
    const cp = checkpoints[currentCheckpoint];
    if(cp){
        const p = worldToMap(cp.position.x,cp.position.z);
        ctx.beginPath(); ctx.arc(p.x,p.y,5,0,Math.PI*2);
        ctx.strokeStyle='#00ff66'; ctx.lineWidth=2; ctx.stroke();
    }
    } }catch(e){}

    for(const p of policeCars){
        const pm = worldToMap(p.car.position.x,p.car.position.z);
        ctx.beginPath(); ctx.arc(pm.x,pm.y,3.5,0,Math.PI*2); ctx.fillStyle='#ff3030'; ctx.fill();
    }

    const pl = worldToMap(playerCar.position.x,playerCar.position.z);
    ctx.save(); ctx.translate(pl.x,pl.y); ctx.rotate(-playerCar.rotation.y);
    // Наконечник должен смотреть в сторону мира +Z при rotation.y=0 —
    // раньше стрелка была развёрнута на 180° (указывала назад по ходу).
    ctx.beginPath(); ctx.moveTo(0,7); ctx.lineTo(4.5,-5); ctx.lineTo(0,-3); ctx.lineTo(-4.5,-5); ctx.closePath();
    ctx.fillStyle='#42a5ff'; ctx.fill(); ctx.restore();
}

function inFlatPoly(x,z,flat){
    let ins=false;
    const n=flat.length/2;
    for(let i=0;i<n;i++){
        const x1=flat[2*i], z1=flat[2*i+1], x2=flat[(2*i+2)%(2*n)], z2=flat[(2*i+3)%(2*n)];
        if(((z1>z)!==(z2>z))&&(x<(x2-x1)*(z-z1)/(z2-z1)+x1)) ins=!ins;
    }
    return ins;
}
function getMicrodistrict(x,z){
    // Ближайший пригород/топоним OSM (101 точка + сёла); дальше 3км — околиця.
    let best=null, bd=Infinity;
    const subs=OSM_DATA.suburbs||[];
    for(const s of subs){
        const dx=x-s.x, dz=z-s.z, d=dx*dx+dz*dz;
        if(d<bd){ bd=d; best=s; }
    }
    if(best&&bd<3000*3000) return best.name;
    return 'околиця';
}
function getDistrictName(x,z){
    const ds=OSM_DATA.districts||[];
    for(const d of ds){
        if(!d.p||d.name==='@coord') continue;
        for(const ring of d.p){
            if(inFlatPoly(x,z,ring)) return d.name;
        }
    }
    var _wl=0.35;
    try{ if(typeof WATER_LEVEL!=='undefined') _wl=WATER_LEVEL; }catch(e){}
    var _h=null;
    try{ _h=getTerrainY(x,z); }catch(e){}
    var _sea=(_h!==null&&_h<_wl);
    let best=null, bd=Infinity;
    for(const d of ds){
        if(!d.p||d.name==='@coord') continue;
        for(const ring of d.p){
            for(let k=0;k<ring.length;k+=8){
                const dx=x-ring[k], dz=z-ring[k+1], dd=dx*dx+dz*dz;
                if(dd<bd){ bd=dd; best=d.name; }
            }
        }
    }
    if(bd>MARITIME_M*MARITIME_M){ if(_sea) return '\u0427\u043E\u0440\u043D\u0435 \u043C\u043E\u0440\u0435'; return '\u041E\u0434\u0435\u0441\u044C\u043A\u0430 \u043E\u0431\u043B\u0430\u0441\u0442\u044C'; }/*v192*//*v190*/
    try{ if(nearWater(x,z)) return '\u0427\u043E\u0440\u043D\u0435 \u043C\u043E\u0440\u0435'; }catch(e){} return best||'—';/*v194*/
}

const _hudCache={};
function setHudText(id,v){ v=String(v); if(_hudCache[id]!==v){ _hudCache[id]=v; document.getElementById(id).textContent=v; } }
function qcapFor(m){ m=(m===undefined||m===null)?3:m; return Math.min(devicePixelRatio,1.5)*([0.55,1.0,0.7,1.0][m]||1.0); }
function volScaled(v,def){ v=(v===undefined||v===null)?def:v; v=Math.max(0,Math.min(100,v))/100; return v*v; }
var __addrCache={x:1e18,z:1e18,txt:''};
function playerAddressAt(x,z){
  try{
    var dx=x-__addrCache.x, dz=z-__addrCache.z;
    if(__addrCache.txt&&dx*dx+dz*dz<400) return __addrCache.txt;
    var s='';
    try{ s=checkpointAddress(x,z)||''; }catch(e){ s=''; }
    if(!s){ try{ s=nearestStreetName(x,z)||''; }catch(e){} }
    __addrCache={x:x,z:z,txt:s};
    return s;
  }catch(e){ try{ return nearestStreetName(x,z); }catch(e2){ return ''; } }
}/*v163 R35: precise address with house number, 20m cache*/
function updateHUD(){
    const speed = Math.round(Math.abs(playerSpeed)*3.6);
    if(typeof toastDiv!=='undefined'&&toastDiv&&toastDiv.style.display==='block'&&performance.now()-toastT>2200&&performance.now()>((window.__toastHoldUntil)||0)) toastDiv.style.display='none'; try{ var _nq235=null; try{ if(window.__toastQ&&window.__toastQ.length) _nq235=window.__toastQ.shift(); }catch(e){} if(_nq235){ try{ showToast(_nq235[0],_nq235[1]); }catch(e){} } }catch(e){}/*v235*/ try{ if(typeof districtDiv!=='undefined'&&districtDiv&&districtDiv.style.display==='block'&&performance.now()>((window.__distHoldUntil)||0)) districtDiv.style.display='none'; }catch(e){}
    setHudText('speed',speed); try{ var _ca247=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; var _aa247=(_ca247==='heli'||_ca247==='heliLow'||_ca247==='cessna'||_ca247==='boeing'||((typeof window!=='undefined')&&(window.__ff280||window.__chuteM)));/*v283 chute altitude*/ var _ar247=null; try{ _ar247=document.getElementById('altRow'); }catch(_e247){} if(_ar247){ try{ _ar247.style.display=_aa247?'inline':'none'; }catch(_e247){} } if(_aa247){ if(!updateHUD._altT||(performance.now()-updateHUD._altT>200)){ updateHUD._altT=performance.now(); var _sf247=0; try{ _sf247=heliFloorAt(playerCar.position.x,playerCar.position.z); }catch(_e247){} try{ if((typeof window!=='undefined')&&(window.__ff280||window.__chuteM)){ var _sg283=null; try{ _sg283=pedSupportY(playerCar.position.x,playerCar.position.z,playerCar.position.y); }catch(e){} if(_sg283===null||_sg283===undefined||_sg283<-1e8){ try{ _sg283=getTerrainY(playerCar.position.x,playerCar.position.z); }catch(e){} } try{ if(typeof getTerrainY==='function'&&typeof WATER_LEVEL!=='undefined'&&getTerrainY(playerCar.position.x,playerCar.position.z)<WATER_LEVEL) _sg283=WATER_LEVEL; }catch(e){} if(_sg283!==null&&_sg283!==undefined&&_sg283>-1e8) _sf247=_sg283; } }catch(e){}/*v283*/ var _al247=Math.max(0,Math.round(playerCar.position.y-_sf247)); try{ setHudText('alt',_al247+t('m')); }catch(_e247){} } } }catch(_e247){}/*v247*/
    setHudText('score',score);
    setHudText('checkpoint',`${currentCheckpoint} / ${checkpoints.length}`);
    try{ if(typeof progHudLimits==='function') progHudLimits(); }catch(e){}/*v190*/
    let dist = Infinity;
    for(const p of policeCars){
        const d = carDistanceTo(playerCar.position.x,playerCar.position.z, p.car.position.x,p.car.position.z);
        if(d<dist) dist=d;
    }
    const _tcp=checkpoints[currentCheckpoint];
    if(_tcp){
        const _dd=Math.round(Math.hypot(playerCar.position.x-_tcp.position.x, playerCar.position.z-_tcp.position.z));
        try{ if(SAVE&&SAVE.settings&&SAVE.settings.hint==='hard'){ setHudText('target','\u25C9 '+(trName(CHECKPOINT_NAMES[currentCheckpoint]||''))); }
        else { setHudText('target','\u25C9 '+(trName(CHECKPOINT_NAMES[currentCheckpoint]||''))+' \u2022 '+_dd+t('m')); } }catch(e){ setHudText('target','\u25C9 '+(trName(CHECKPOINT_NAMES[currentCheckpoint]||''))+' \u2022 '+_dd+t('m')); }
    }
    // Приглушённая строка: где машина сейчас (улица + микрорайон).
    // Обновляем не каждый кадр, а ~2 раза в секунду — дешевле и не мерцает.
    if(!updateHUD._t || (performance.now()-updateHUD._t>1000)){
        updateHUD._t = performance.now();
        try{ const _ce=document.getElementById('coords');
        if(_ce) _ce.innerHTML='X: '+Math.round(playerCar.position.x)+'<br>Y: '+Math.round(playerCar.position.z)+'<br>v321';/*v321 version in HUD*/ }catch(e){}
        function distShort(s){
  var full = distDisplay(s);
  try{
    var r = String(full)
      .replace(/(^|[\s\-\u2013\u2014(])(\u0440\u0430\u0439\u043e\u043d|\u0440\u0430\u0457\u043e\u043d|\u0440\u0430\u0451\u043d|rayon|rajon|ra\u00edon|ray\u00f3n|district|distrito|distretto|distrikt|arrondissement|bezirk|\u0645\u0646\u0637\u0642\u0629|\u091c\u093f\u0932\u093e|\u091c\u093c\u093f\u0932\u093e|\u091c\u093f\u0932\u0947)(?=$|[\s\-\u2013\u2014)])/gi, '$1')
      .replace(/(\u533a|\u5340)$/, '')
      .replace(/\s{2,}/g, ' ')
      .trim();
    return r || full;
  }catch(e){ return full; }
}/*v319 short district via distDisplay+strip, no uk fallback*/
const curName = playerAddressAt(playerCar.position.x, playerCar.position.z);
        const micro = getMicrodistrict(playerCar.position.x, playerCar.position.z);
        const distr = getDistrictName(playerCar.position.x, playerCar.position.z);
        const el = document.getElementById('subtarget');
        if(el) el.textContent =t('here')+': '+(trName(curName)||'\u2014')+' • '+trName(micro)+' ('+distShort(distr)+')';
        // Поверхность под машиной: мост / вода / парк / песок (временно, заметно)
        (function(){
            const px=playerCar.position.x, pz=playerCar.position.z;
            let s='';
            for(const br of BRIDGES){
                const bb=br.path.bbox;
                if(bb&&(px<bb.minX-br.width-60||px>bb.maxX+br.width+60||pz<bb.minZ-br.width-60||pz>bb.maxZ+br.width+60)) continue;
                const d=distanceToPath(br.path,px,pz);
                if(d<br.width/2+2){
                    let nm=br.name;
                    if(!nm&&STREETS[br.roadIdx]) nm=STREETS[br.roadIdx].name;
                    s='міст'+(nm?(' · '+nm):'');
                    break;
                }
            }
            if(!s){
                const y=getTerrainY(px,pz);
                if(y<WATER_LEVEL){
                    let wn=null;
                    const wts=OSM_DATA.waters||[];
                    for(const w of wts){ if(inFlatPoly(px,pz,w.p)){ wn=w.name; break; } }
                    if(wn) s='· '+wn;
                    else s=(px>800)?'Чорне море':'лиман';
                }else{
                    let pn=null;
                    const pks=OSM_DATA.parks||[];
                    for(const pk of pks){ if(inFlatPoly(px,pz,pk.p)){ pn=pk.name; break; } }
                    if(pn) s='парк · '+pn;
                    else if(y<WATER_LEVEL+1.5){
                        if(getTerrainY(px+25,pz)<WATER_LEVEL||getTerrainY(px-25,pz)<WATER_LEVEL||getTerrainY(px,pz+25)<WATER_LEVEL||getTerrainY(px,pz-25)<WATER_LEVEL) s='пісок · пляж';
                    }
                }
            }
            const el2=document.getElementById('surface');
            if(el2){
                if(s&&s!==updateHUD._surf){ updateHUD._surf=s; el2.textContent=s; el2.style.display='block'; updateHUD._surft=performance.now(); }
                else if(!s){ updateHUD._surf=''; el2.style.display='none'; }
                else if(performance.now()-updateHUD._surft>4000){ el2.style.display='none'; }
            }
        })();
    }
    setHudText('police',isFinite(dist) ? Math.round(dist)+t('m') : '—'); // v34
}

let paused=false, gameEnded=false;


const QUIZ_CATS=["general","signs_and_signals","regulator","speed_limits","overtaking","parking","intersections","priority_vehicles","technical_state","special_conditions"];
const QUIZ_LANG={uk:{take:'Повернути права й оплатити шкоду',payexam:'Оплатити {N} шкоди і скласти іспит на права',title:'Іспит ПДР',skip:'Пропустити',next:'Далі',saved:'Права збережено!',fail:'Не складено',q:'Питання',err:'Помилки'},ru:{take:'Вернуть права и оплатить ущерб',payexam:'Оплатить {N} ущерба и сдать экзамен на права',title:'Экзамен ПДД',skip:'Пропустить',next:'Далее',saved:'Права сохранены!',fail:'Не сдан',q:'Вопрос',err:'Ошибки'},en:{take:'Get licence back and pay damage',payexam:'Pay {N} damage and take the licence exam',title:'Traffic exam',skip:'Skip',next:'Next',saved:'License kept!',fail:'Failed',q:'Question',err:'Mistakes'},fr:{take:'Récupérer le permis et payer les dégâts',payexam:'Payer {N} de dégâts et passer l’examen du permis',title:'Examen du code',skip:'Passer',next:'Suite',saved:'Permis gardé!',fail:'Raté',q:'Question',err:'Fautes'},de:{take:'Führerschein zurück und Schaden zahlen',payexam:'{N} Schaden zahlen und Führerscheinprüfung ablegen',title:'Verkehrsprüfung',skip:'Weiter',next:'Weiter',saved:'Führerschein behalten!',fail:'Nicht bestanden',q:'Frage',err:'Fehler'},es:{take:'Recuperar el permiso y pagar los daños',payexam:'Pagar {N} de daños y hacer el examen del permiso',title:'Examen vial',skip:'Omitir',next:'Siguiente',saved:'¡Permiso salvado!',fail:'Suspendido',q:'Pregunta',err:'Fallos'},it:{take:'Riprendi la patente e paga i danni',payexam:'Paga {N} di danni e fai l’esame per la patente',title:'Esame stradale',skip:'Salta',next:'Avanti',saved:'Patente salva!',fail:'Bocciato',q:'Domanda',err:'Errori'},zh:{take:'拿回驾照并支付损失',payexam:'支付{N}损失并参加驾照考试',title:'交规考试',skip:'跳过',next:'下一题',saved:'驾照保住!',fail:'没通过',q:'题目',err:'错误'},ja:{take:'免許を取り戻して損害を支払う',payexam:'{N}の損害を支払って免許試験を受ける',title:'交通試験',skip:'スキップ',next:'次へ',saved:'免許維持!',fail:'不合格',q:'問題',err:'ミス'},ar:{take:'استعادة الرخصة ودفع الضرر',payexam:'ادفع {N} من الضرر واجتز اختبار الرخصة',title:'امتحان المرور',skip:'تخطي',next:'التالي',saved:'تم الاحتفاظ بالرخصة!',fail:'راسب',q:'سؤال',err:'أخطاء'},hi:{take:'लाइसेंस वापस लो और नुकसान चुकाओ',payexam:'{N} नुकसान चुकाओ और लाइसेंस परीक्षा दो',title:'यातायात परीक्षा',skip:'छोड़ो',next:'आगे',saved:'लाइसेंस बचा!',fail:'फेल',q:'प्रश्न',err:'गलतियाँ'}};
/*@XINLINE:quiz_help*/
function quizLangApply(){ try{ if(typeof LANG==='undefined') return; var L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; if(!LANG[L]) L='en'; var q=QUIZ_LANG[L]||QUIZ_LANG.en||{}; var ks=['take','title','skip','next','saved','fail','q','err']; for(var i=0;i<ks.length;i++){ var k=ks[i]; if(q[k]!==undefined) LANG[L][k]=q[k]; } var h=(typeof QUIZ_HELP!=='undefined')?(QUIZ_HELP[L]||QUIZ_HELP.en):null; if(h) LANG[L].helpText=h; }catch(e){} }
function quizBankFor(L){ try{ if(L==='uk') return (typeof PDD_UK!=='undefined')?PDD_UK:null; if(L==='ru') return (typeof PDD_RU!=='undefined')?PDD_RU:null; if(L==='en') return (typeof PDD_EN!=='undefined')?PDD_EN:null; if(L==='fr') return (typeof PDD_FR!=='undefined')?PDD_FR:null; if(L==='de') return (typeof PDD_DE!=='undefined')?PDD_DE:null; if(L==='es') return (typeof PDD_ES!=='undefined')?PDD_ES:null; if(L==='it') return (typeof PDD_IT!=='undefined')?PDD_IT:null; if(L==='zh') return (typeof PDD_ZH!=='undefined')?PDD_ZH:null; if(L==='ja') return (typeof PDD_JA!=='undefined')?PDD_JA:null; if(L==='ar') return (typeof PDD_AR!=='undefined')?PDD_AR:null; if(L==='hi') return (typeof PDD_HI!=='undefined')?PDD_HI:null; }catch(e){} return null; }
function quizPrepQ(B){ try{ var byCat={},i; for(i=0;i<B.length;i++){ var c=B[i][1]; (byCat[c]=byCat[c]||[]).push(B[i]); } var Q=[]; for(var k=0;k<QUIZ_CATS.length;k++){ var arr=byCat[QUIZ_CATS[k]]; if(!arr||!arr.length) return null; Q.push(arr[(Math.random()*arr.length)|0]); } for(var s=Q.length-1;s>0;s--){ var j=(Math.random()*(s+1))|0,t=Q[s]; Q[s]=Q[j]; Q[j]=t; } var out=[]; for(var q=0;q<Q.length;q++){ var it=Q[q],idx=[0,1,2,3]; for(var a=idx.length-1;a>0;a--){ var b=(Math.random()*(a+1))|0,tp=idx[a]; idx[a]=idx[b]; idx[b]=tp; } var no=[],nci=0; for(var o=0;o<4;o++){ no.push(it[3][idx[o]]); if(idx[o]===it[4]) nci=o; } out.push({id:it[0],t:it[2],o:no,ci:nci,ex:it[5]}); } return (out.length>=10)?out:null; }catch(e){ return null; } }
function quizModalEl(){ var m=document.getElementById('quizModal'); if(!m){ m=document.createElement('div'); m.id='quizModal'; m.style.cssText='position:fixed;left:50%;top:50%;transform:translate(-50%,-50%);z-index:5000;background:rgba(10,14,24,.96);border:2px solid #ffd34d;border-radius:12px;padding:16px;width:min(480px,92vw);max-height:88vh;overflow:auto;display:none;color:#fff;'; document.body.appendChild(m); try{ if(!document.getElementById('qzcss')){ var _st=document.createElement('style'); _st.id='qzcss'; _st.textContent='@keyframes qzPG{0%,100%{box-shadow:0 0 0 0 rgba(0,255,120,0);}50%{box-shadow:0 0 22px 6px rgba(0,255,120,.95);}}@keyframes qzPR{0%,100%{box-shadow:0 0 0 0 rgba(255,60,60,0);}50%{box-shadow:0 0 22px 6px rgba(255,60,60,.95);}}.qzG{animation:qzPG 1s ease-in-out 2;background:#1d5c2e !important;border-color:#7dff9a !important;}.qzR{animation:qzPR 1s ease-in-out 2;background:#6e1b1b !important;border-color:#ff6b6b !important;}'; document.head.appendChild(_st); } }catch(e){} } return m; }
function quizOpen(){ try{ if(window.__quizDone313) return; if(window.__quizOpen) return; try{ if(window.__dmgPaid311!==true&&typeof dmg311==='number'&&dmg311>0){ score=Math.max(0,score-dmg311); window.__dmgPaid311=true; dmg311=0; if(typeof updateDmgUI311==='function') updateDmgUI311(); } }catch(e){} var L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; var B=quizBankFor(L); if(!B) B=quizBankFor('en'); if(!B) return; var Q=quizPrepQ(B); if(!Q) return; var _qn309=10; try{ _qn309=Math.max(1,Math.min(10,typeof wanted!=='undefined'?wanted:10)); }catch(e){} Q=Q.slice(0,_qn309); window.__quiz={q:Q,i:0,err:0,max:(_qn309>=6)?1:0,lock:false,showEx:null}; window.__quizOpen=true; quizRender(); }catch(e){} }
function quizRender(){ try{ var S=window.__quiz; if(!S) return; var L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; var T=(QUIZ_LANG[L]||QUIZ_LANG.en); var m=quizModalEl(); m.style.display='block'; if(L==='ar') m.dir='rtl'; m.innerHTML=''; S.btns=[]; var h=document.createElement('div'); h.style.cssText='font-weight:bold;margin-bottom:8px;color:#ffd34d;'; h.textContent=T.title+'  '+(S.i+1)+'/'+S.q.length+'  ('+T.err+' '+S.err+'/'+S.max+')'; m.appendChild(h); try{ var _sg=(typeof SIGN_ICON!=='undefined')?SIGN_ICON[S.q[S.i].id]:null; if(_sg!==null&&_sg!==undefined){ var _im=document.createElement('img'); try{ _im.src=makeRoadSignTexture(_sg).image.toDataURL(); }catch(e){} _im.style.cssText='display:block;width:96px;height:96px;margin:4px auto;'; m.appendChild(_im); } }catch(e){} var q=document.createElement('div'); q.style.cssText='font-size:16px;margin:8px 0 12px;'; q.textContent=S.q[S.i].t; m.appendChild(q); for(var k=0;k<4;k++){ (function(k){ var b=document.createElement('button'); b.style.cssText='display:block;width:100%;margin:6px 0;padding:12px 10px;font-size:15px;text-align:left;background:#2a2f4a;color:#fff;border:1px solid #5a4f8f;border-radius:8px;cursor:pointer;min-height:44px;'; b.textContent=(k+1)+'. '+S.q[S.i].o[k]; if(S.lock){ b.onclick=null; } else { b.onclick=function(){ quizAnswer(k); }; } S.btns.push(b); m.appendChild(b); })(k); } if(S.showEx){ var e=document.createElement('div'); e.style.cssText='margin-top:10px;color:#7dff9a;font-size:14px;'; e.textContent=S.showEx; m.appendChild(e); } if(S.showEx&&S.err<2){ var nx=document.createElement('button'); nx.style.cssText='margin-top:10px;padding:10px 18px;font-size:15px;background:#1d5c2e;color:#fff;border:1px solid #7dff9a;border-radius:8px;cursor:pointer;'; nx.textContent=T.next; nx.onclick=function(){ try{ var S2=window.__quiz; if(!S2) return; S2.lock=false; S2.i++; S2.showEx=null; if(S2.i>=S2.q.length){ quizFinish(true); } else { quizRender(); } }catch(e){} }; m.appendChild(nx); } var sk=document.createElement('button'); sk.style.cssText='margin-top:10px;margin-left:8px;padding:10px 18px;font-size:15px;background:#7a1f1f;color:#fff;border:1px solid #ff6b6b;border-radius:8px;cursor:pointer;'; sk.textContent=T.skip; sk.onclick=function(){ quizClose(); }; m.appendChild(sk); }catch(e){} }
function paintQButtons(S,picked){ try{ if(!S||!S.btns) return; for(var k=0;k<S.btns.length;k++){ var b=S.btns[k]; if(!b) continue; try{ b.onclick=null; }catch(e){} if(k===S.q[S.i].ci){ b.className=(b.className||'')+' qzG'; } else if(k===picked){ b.className=(b.className||'')+' qzR'; } } }catch(e){} }
function quizAnswer(p){ try{ var S=window.__quiz; if(!S||!window.__quizOpen||S.lock) return; var it=S.q[S.i]; var m=document.getElementById('quizModal'); if(p===it.ci){ S.lock=true; paintQButtons(S,p); setTimeout(function(){ try{ var S2=window.__quiz; if(!S2) return; S2.lock=false; S2.i++; S2.showEx=null; if(S2.i>=S2.q.length){ quizFinish(true); } else { quizRender(); } }catch(e){} },2000); } else { S.err++; S.lock=true; paintQButtons(S,p); S.showEx=it.ex; if(S.err>S.max){ if(m){ var e=document.createElement('div'); e.style.cssText='margin-top:10px;color:#7dff9a;font-size:14px;'; e.textContent=S.showEx; m.appendChild(e); } setTimeout(function(){ try{ quizFinish(false); }catch(e){} },2200); } else { quizRender(); } } }catch(e){} }
function quizFinish(pass){ try{ var L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; var T=(QUIZ_LANG[L]||QUIZ_LANG.en); window.__quizOpen=false; var box=document.getElementById('quizModal'); if(box) box.style.display='none'; var qb=document.getElementById('quizTake'); if(qb) qb.style.display='none'; window.__quizOk=false; var mt=document.getElementById('message-text'); if(pass){ try{ if(window.__preDemote){ SAVE.prog=window.__preDemote; writeSave(); } }catch(e){} try{ if(typeof progApplyVehicle==='function') progApplyVehicle(); }catch(e){} try{ if(mt) mt.textContent=''; }catch(e){} try{ window.__quizDone313=true; }catch(e){} try{ var _mt2=document.getElementById('message-title'); if(_mt2){ try{ _mt2.textContent=String(T.saved).replace(/!$/,''); }catch(e){} } }catch(e){} try{ var _qc=document.getElementById('quizTake'); if(_qc){ _qc.style.display='block'; _qc.style.cssText='display:block;width:100%;box-sizing:border-box;margin:0 0 8px;border:0;border-radius:10px;padding:11px 20px;font-size:16px;background:#1d7a2e;color:#fff;'; try{ _qc.textContent=t('continue311'); }catch(e){} _qc.onclick=function(){ try{ if(typeof continueAfterQuiz313==='function') continueAfterQuiz313(); }catch(e){} }; } }catch(e){} try{ var _rs3=document.getElementById('restart'); if(_rs3) _rs3.style.display='none'; }catch(e){} } else { try{ if(mt) mt.textContent=T.fail; }catch(e){} } window.__preDemote=null; }catch(e){} }
function continueAfterQuiz313(){ try{ try{ document.getElementById('message').style.display='none'; }catch(e){} try{ var _qm=document.getElementById('quizModal'); if(_qm) _qm.style.display='none'; }catch(e){} try{ gameEnded=false; }catch(e){} try{ paused=false; }catch(e){} try{ currentCheckpoint=0; }catch(e){} try{ roundStart311=(typeof score==='number')?score:0; }catch(e){} try{ stageStart316=(typeof score==='number')?score:0; }catch(e){} try{ if(typeof activateCheckpoint==='function') activateCheckpoint(); }catch(e){} try{ wanted=0; if(typeof updateStarsUI==='function') updateStarsUI(); }catch(e){} try{ window.__quizDone313=false; window.__quizOk=false; window.__preDemote=null; }catch(e){} try{ var _qb=document.getElementById('quizTake'); if(_qb){ _qb.style.display='none'; _qb.onclick=null; } }catch(e){} try{ var _rs=document.getElementById('restart'); if(_rs){ _rs.style.cssText=''; try{ _rs.textContent=t('retry'); }catch(e){} } }catch(e){} }catch(e){} }/*v313*/
function quizClose(){ try{ window.__quizOpen=false; var m=document.getElementById('quizModal'); if(m) m.style.display='none'; }catch(e){} }
try{ if(!window.__quizKeys){ window.__quizKeys=true; document.addEventListener('keydown',function(e){ try{ if(!window.__quizOpen) return; if(e.key>='1'&&e.key<='4'){ quizAnswer(+e.key-1); } }catch(x){} }); } }catch(e){}

function gameOver(reason){
    window.__hit10=false; window.__dmgPaid311=false;
    try{stopCountdown();}catch(e){}
    try{audioGO();}catch(e){}
    if(gameEnded) return;
    gameEnded=true;
    document.getElementById('message-title').textContent=t('gameover');
    document.getElementById('message-text').textContent=reason+' '+t('scoreIs')+' '+score+' '+scoreWord(score)+' ('+t('round311')+': +'+Math.max(0,score-((typeof roundStart311==='number')?roundStart311:0))+')';
    try{ quizLangApply(); var _qb=document.getElementById('quizTake'); if(_qb){ if(window.__quizOk&&window.__preDemote){ _qb.style.display='block'; _qb.style.cssText='display:block;width:100%;box-sizing:border-box;margin:0 0 8px;border:0;border-radius:10px;padding:11px 20px;font-size:16px;background:#1d7a2e;color:#fff;'; try{ var _ql309=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; try{ var _qt=((QUIZ_LANG[_ql309]||QUIZ_LANG.en)||{}).take||'quizTake'; try{ var _pd=(typeof dmg311==='number')?dmg311:0; if(_pd>0){ var _px=((QUIZ_LANG[_ql309]||QUIZ_LANG.en)||{}).payexam; if(_px){ _qt=String(_px).split('{N}').join(String(_pd)); } } }catch(e){} _qb.textContent=_qt; }catch(e){} try{ var _pd2=(typeof dmg311==='number')?dmg311:0; var _sc=(typeof score==='number')?score:0; if(_pd2>0&&_sc<_pd2){ _qb.disabled=true; _qb.style.background='#6b6b6b'; _qb.style.filter='grayscale(1)'; } else { _qb.disabled=false; } }catch(e){} try{ var _rs=document.getElementById('restart'); if(_rs){ _rs.style.cssText='display:block;width:100%;box-sizing:border-box;margin:0;border:0;border-radius:10px;padding:11px 20px;font-size:16px;background:#a31f1f;color:#fff;'; try{ _rs.textContent=t('backDemoted'); }catch(e){} } }catch(e){} }catch(e){} } else { _qb.style.display='none'; try{ var _rs2=document.getElementById('restart'); if(_rs2){ _rs2.style.cssText=''; try{ _rs2.textContent=t('retry'); }catch(e){} } }catch(e){} } } }catch(e){}/*v307 quiz button*/
    document.getElementById('message').style.display='block';
}

function restartGame(){
    playerCar.position.set(initPlayerX, getRoadY(initPlayerX,initPlayerZ), initPlayerZ);
    try{ snapPlayerSlope263(); }catch(e){}/*v263*/
    playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);
    try{ try{if(dn==='@coord'&&window.__startMode&&window.__startMode.type==='coord'&&isFinite(window.__startMode.x)&&isFinite(window.__startMode.z)&&typeof ensureVirtualDistrict==='function')ensureVirtualDistrict(window.__startMode.x,window.__startMode.z);}catch(e){} if(typeof applyDistrictSpawn==='function') applyDistrictSpawn(); }catch(e){}
    playerSpeed=0; steering=0; try{ if(typeof progApplyVehicle==='function') progApplyVehicle(); }catch(e){} try{ window.__ride=null; try{ playerCar.visible=true; }catch(e){} }catch(e){} try{ var _tt=window.__taken; window.__taken=null; window.__streetCar=false; if(_tt&&_tt.kind==='rec'&&_tt.rec){ try{ delete _tt.rec.taken; }catch(e){} } for(var _tk=0;_tk<trafficCars.length;_tk++){ try{ trafficCars[_tk].userData.taken=false; }catch(e){} try{ trafficCars[_tk].visible=true; }catch(e){} } if(typeof policeCars!=='undefined'){ for(var _pk=0;_pk<policeCars.length;_pk++){ try{ policeCars[_pk].taken=false; }catch(e){} } } }catch(e){}/*v177*//*v179*//*v181*/

    // убираем всех "лишних" полицейских, добавленных за чекпоинты,
    // оставляем только первую машину и возвращаем её на старт
    for(let i=policeCars.length-1;i>0;i--){
        try{ policeCars[i].car.traverse(o=>{ try{ if(o.geometry&&!o.geometry.userData.shared) o.geometry.dispose(); }catch(e){} }); }catch(e){}
        scene.remove(policeCars[i].car);
        policeCars.pop();
    }
    const p0 = policeCars[0];
    p0.car.position.set(policeStartP.x, getRoadY(policeStartP.x,policeStartP.z), policeStartP.z);
    p0.car.rotation.y = Math.PI; p0.speed=0;
    try{
        for(let i=0;i<24;i++){
            const a=Math.random()*Math.PI*2, r=130+Math.random()*70;
            const tx=playerCar.position.x+Math.cos(a)*r, tz=playerCar.position.z+Math.sin(a)*r;
            if(!withinSelectedDistrict(tx,tz,10)) continue;
            if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
            if(bridgeHeadroom(tx,tz)<2.6) continue;
                if(stairBlockAt(tx,tz)) continue;
                if(onRails(tx,tz,1.5)) continue;
                if(signNear(tx,tz,2.0)) continue;
            var _ps0=null; try{ _ps0=policeSnapToRoad(tx,tz); }catch(e){}
            if(!_ps0) continue;
            p0.car.position.set(_ps0.x, getRoadY(_ps0.x,_ps0.z), _ps0.z);
            p0.street=_ps0.street; p0.s=_ps0.s;
            p0.lastX=_ps0.x; p0.lastZ=_ps0.z; p0.speed=0; p0.stuckT=0;
            break;
        }
    }catch(e){}

    currentCheckpoint=0; lap=1; wanted=0; try{ roundStart311=(typeof score==='number')?score:0; }catch(e){} try{ stageStart316=(typeof score==='number')?score:0; }catch(e){} wantedMilestone=0; window.__hit10=false; try{stopCountdown();}catch(e){} updateStarsUI();
    activateCheckpoint();

    for(const car of trafficCars){
        const spot = findClearSpawnWeighted(TRAFFIC_RADIUS, 90);
        if(!spot) continue;
        const direction = spot.street.oneWay ? 1 : (Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car, spot.street, spot.s, direction);
    }

    gameEnded=false; paused=false;
    try{ if(window.__spawnXY&&typeof applyCoordSpawn==='function') applyCoordSpawn(); }catch(e){} // v97
    document.getElementById('message').style.display='none';
    try{ var _qb2=document.getElementById('quizTake'); if(_qb2) _qb2.style.display='none'; var _qm=document.getElementById('quizModal'); if(_qm) _qm.style.display='none'; window.__quizOk=false; window.__preDemote=null; window.__quizOpen=false; window.__quizDone313=false; }catch(e){}/*v307 quiz reset*/
    document.getElementById('pause').textContent='⚙';

    updateChunkStreaming(0, true);
}

document.getElementById('pause').addEventListener('click',()=>{
    if(gameEnded) return;
    paused=!paused;
    document.getElementById('pause').textContent = paused?'▶':'Ⅱ';
});
document.getElementById('restart').addEventListener('click', restartGame);
try{ document.getElementById('quizTake').addEventListener('click', quizOpen); }catch(e){}

window.addEventListener('resize',()=>{
    camera.aspect=innerWidth/innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(innerWidth,innerHeight);
});

/* =========================================================
   INIT & LOOP
========================================================= */

await __tick(88,'Квартали');
applyDistrictSpawn();
updateChunkStreaming(0, true); // прогружаем чанки вокруг стартовой точки СРАЗУ, до первого кадра
try{ createRailVehicles(); }catch(e){}
createTraffic();
createCheckpoints();
buildMinimapStatic();

let lastTime = performance.now();
/* =========================================================
   DEBUG MODE — клавиша I: панель с ID/адресом/chunk ближайшего
   здания, числом загруженных чанков, трафиком, FPS
========================================================= */

let debugMode = false, debugPanel = null;
function ensureDebugPanel(){
    if(debugPanel) return debugPanel;
    debugPanel = document.createElement('div');
    debugPanel.style.cssText = 'position:fixed;left:8px;bottom:8px;background:rgba(0,0,0,.78);'+
        'color:#8fef9a;font:12px/1.5 monospace;padding:8px 11px;border-radius:6px;z-index:9999;'+
        'white-space:pre;pointer-events:none;display:none;max-width:340px;';
    document.body.appendChild(debugPanel);
    return debugPanel;
}
window.addEventListener('keydown', e=>{
    if(e.key==='i' || e.key==='I'){
        debugMode = !debugMode;
        const p = ensureDebugPanel();
        p.style.display = debugMode ? 'block' : 'none';
    }
});

let fpsSmoothed = 60;
function updateDebugPanel(dt){
    fpsSmoothed = fpsSmoothed*0.9 + (dt>0 ? (1/dt) : fpsSmoothed)*0.1;
    if(!debugMode || !debugPanel) return;

    const [pcx,pcz] = chunkOf(playerCar.position.x, playerCar.position.z);
    let line2 = 'найближча будівля: —';
    const cand = queryGrid(playerCar.position.x, playerCar.position.z, 25);
    let bestD=Infinity, bestBi=null;
    for(const idx of cand){
        const d = distPointToPolygon(playerCar.position.x, playerCar.position.z, buildings[idx].polygon);
        if(d<bestD){ bestD=d; bestBi=idx; }
    }
    if(bestBi!==null){
        const b = OSM_DATA.buildings[bestBi];
        const addr = b.street ? (b.street+', '+(b.addr||'?')) : (b.addr ? '№'+b.addr : 'адреса невід.');
        line2 = `${b.id}  ${addr}\n` +
                `${b.h}м / ${b.lvl||'?'} пов.  тип:${b.kind||'-'}  conf:${b.conf!==undefined?b.conf:'-'}`;
    }

    let _stN=0, _stX=0, _stZ=0, _stD=1e9;
    try{
        for(const _e of moversByChunk){ for(const _r of _e[1]){ if((_r.waitT||0)>4){ _stN++; const _dd=Math.hypot(_r.x-playerCar.position.x,_r.z-playerCar.position.z); if(_dd<_stD){ _stD=_dd; _stX=Math.round(_r.x); _stZ=Math.round(_r.z); } } } }
        for(const _c of trafficCars){ if((_c.userData.stuckT||0)>2){ _stN++; const _dd=Math.hypot(_c.position.x-playerCar.position.x,_c.position.z-playerCar.position.z); if(_dd<_stD){ _stD=_dd; _stX=Math.round(_c.position.x); _stZ=Math.round(_c.position.z); } } }
    }catch(e){}
    debugPanel.textContent =
        `chunk ${pcx}:${pcz}   завантажено чанків: ${loadedChunks.size}\n` +
        line2 + '\n' +
        `трафік: ${trafficCars.length}   рейки: ${((typeof railVehicles!=='undefined')?railVehicles.length:0)}   FPS: ${Math.round(fpsSmoothed)}`+'\nзатор: '+_stN+(_stN?' '+_stX+','+_stZ:'');
}

function animate(now){
    requestAnimationFrame(animate);
    let dt=(now-lastTime)/1000; lastTime=now; dt=Math.min(dt,0.05);

    if(!paused && !gameEnded){
        updatePlayer(dt);
        try{ if(typeof animatePed==='function') animatePed(dt); }catch(e){}/*v177*/
        try{statTick(dt);}catch(e){}
        try{saveTick(dt);}catch(e){}
        updateChunkStreaming(dt, false);
        try{ processChunkJobs(); }catch(e){} // P1
        try{ processBuildJobs(6); }catch(e){} // v87: здания без фризов
        updateTraffic(dt);
        updatePolice(dt);
        updateCheckpoint();
        updateTrafficCollisions();
        updateChunkMovers(dt);
        try{ updateRailVehicles(dt); }catch(e){}
        updateDestructibles(dt);
        try{if(typeof updatePatrolBoats==='function')updatePatrolBoats(dt);}catch(e){}/*v156*/
        try{if(typeof updateWaterTraffic==='function')updateWaterTraffic(dt);}catch(e){}/*v159*/
        try{ updateSignHits(dt); updateStreetSignHits(dt); }catch(e){}
        if(Math.abs(playerSpeed)>10){ score+=Math.floor(Math.abs(playerSpeed)*dt); const _ms=Math.floor(score/1000); if(_ms>wantedMilestone){ wantedMilestone=_ms; if(wanted>0){ {wanted--; updateStarsUI();
    try{curStats().lost++; if(wanted===0&&window.__hit10){curStats().esc10=1; window.__hit10=false;} checkAch();}catch(e){}} showToast(t('starMinus'),'good'); } } }
    }

    updateCamera(dt);
    try{audioEngine();audioSiren();}catch(e){}
    if(skyDome){ skyDome.position.set(camera.position.x,0,camera.position.z); if(skyDome.material.map) skyDome.material.map.offset.x+=dt*0.0006; }
    updateHUD();
    if(cpBeam.visible){ cpBeam.material.opacity=0.26+0.12*Math.sin(now*0.004); cpBeam.rotation.y+=dt*0.4; }
    updateDebugPanel(dt);
    frameNo++; // v84
    if((mmFrame=(mmFrame+1)%(window.mmZoom===3?1:(window.mmZoom?2:3)))===0){ try{ if(window.mmZoom===3){ var _mzn=performance.now(); if(!window.__mmZT||_mzn-window.__mmZT>1000){ window.__mmZT=_mzn; window.__mmCache=null; } } }catch(e){} drawMinimap(); }/*v198*//*v201*/
    perfT+=dt; if(perfHold>0) perfHold-=dt;
    if(perfT>1){
        perfT=0;
        const curPR=renderer.getPixelRatio();
        const _cap=Math.min(devicePixelRatio,(typeof QCAP!=='undefined'?QCAP:1.5));
        // P4: раньше при FPS<30 сразу PR=1, а при FPS>55 сразу обратно к максимуму -> смена буфера каждую секунду-две (видимые подлагивания)
        if(fpsSmoothed<30&&curPR>0.75){ renderer.setPixelRatio(Math.max(0.75,curPR-0.25)); perfHold=25; perfT=-2; }
        else if(fpsSmoothed>57&&perfHold<=0&&curPR<_cap-0.01){ renderer.setPixelRatio(Math.min(_cap,curPR+0.25)); perfHold=25; perfT=-2; }
    }
    renderer.render(scene,camera);
}

// P1: ниже — код стартового экрана/спавна. Раньше он стоял ВНУТРИ animate(): функции были недоступны снаружи,
// window.__coordOk появлялся только после первого кадра, а window.__spawnXY=null и addEventListener выполнялись каждый кадр.
// v96: видимые ошибки сплэша + тройной путь координат + перехват кликов по любому #startBtn
// v97: чтение всех дублей полей + журнал следа
function readSpawnInputs(){
    const xs=[], ys=[];
    try{
        const qx=document.querySelectorAll('#spawnX'), qy=document.querySelectorAll('#spawnY');
        for(let i=0;i<qx.length;i++) xs.push(qx[i]);
        for(let i=0;i<qy.length;i++) ys.push(qy[i]);
    }catch(e){}
    const val=(arr)=>{
        let fallback='';
        for(const el of arr){
            let v='';
            try{ v=String(el.value).trim(); }catch(e){}
            if(!v) continue;
            if(!fallback) fallback=v;
            try{ if(el.offsetParent!==null) return v; }catch(e){}
        }
        return fallback;
    };
    return [val(xs),val(ys)];
}
function slog(m){
    try{
        window.__spawnLog=window.__spawnLog||[];
        window.__spawnLog.push(m);
        if(window.__spawnLog.length>30) window.__spawnLog.shift();
    }catch(e){}
}
function coordBorder(bad){
    try{ document.querySelectorAll('#spawnX,#spawnY,#spawnSide').forEach(function(el){ el.style.borderColor=bad?'#ff2222':'#555'; }); }catch(e){}
}
// v101: виртуальный район координат — едет по проверенной механике районов
const VDIST_HALF=250;
function ensureVirtualDistrict(cx,cz){
    try{
        if(typeof OSM_DATA==='undefined'||!OSM_DATA.districts) return null;
        let vd=null;
        for(const d of OSM_DATA.districts){ if(d.name==='@coord'){ vd=d; break; } }
        if(!vd){ vd={name:'@coord',cx:0,cz:0,p:[]}; OSM_DATA.districts.push(vd); }
        vd.cx=cx; vd.cz=cz;
        var _hh=(typeof window.__coordHalf!=='undefined'&&window.__coordHalf>0)?window.__coordHalf:VDIST_HALF;vd.p=[[cx-_hh,cz-_hh,cx+_hh,cz-_hh,cx+_hh,cz+_hh,cx-_hh,cz+_hh]];
        return vd;
    }catch(e){ return null; }
}
function activateVirtual(sx,sy){
    try{
        try{var _se=document.getElementById('spawnSide');var _sv=_se?parseFloat(String(_se.value).replace(',','.')):NaN;if(!isFinite(_sv))_sv=500;_sv=Math.max(450,Math.min(2000,_sv));if(_se)_se.value=String(Math.round(_sv));window.__coordHalf=_sv/2;}catch(e){}ensureVirtualDistrict(sx,sy);
        try{ localStorage.setItem('cc_district','@coord'); }catch(e){}window.__selDistrict='@coord';try{var _m_ann=window.__startMode||{};window.__startMode={type:'coord',district:'@coord',x:sx,z:sy,side:(window.__coordHalf||500)};}catch(e){}
        try{ document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); }); }catch(e){}
        try{
            const nm=document.getElementById('distName');
            if(nm){
                let s='X:'+Math.round(sx)+' Y:'+Math.round(sy);
                try{
                    const _T=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; };
                    s=_T('distStart')+' - X:'+Math.round(sx)+' Y:'+Math.round(sy);
                }catch(e2){}
                nm.textContent=s;
            }
        }catch(e){}
        try{ const cr=document.getElementById('coordRow'); if(cr){ cr.style.borderColor='#ffd34d'; cr.style.boxShadow='0 0 10px #ff8800'; } }catch(e){}
    }catch(e){}
}
function deactivateVirtualCard(){
    try{ const cr=document.getElementById('coordRow'); if(cr){ cr.style.borderColor='#444'; cr.style.boxShadow='none'; } }catch(e){}
}
function coordMsg(t,ok){
    try{
        const e=document.getElementById('coordErr');
        if(e){ e.textContent=t||''; e.style.color=ok?'#39ff6a':'#ff5b5b'; }
    }catch(_){}
    try{ if(t) showToast(t,ok?'good':'bad'); }catch(_){}
}
document.addEventListener('click',function(e){
    try{
        const t=e.target;
        const b=(t&&t.closest)?t.closest('#startBtn'):null;
        if(!b) return;
        if(typeof window.__coordOk==='function'&&!window.__coordOk()){ e.preventDefault(); e.stopImmediatePropagation(); }
    }catch(_){}
},true);
// v98: отчет о прошлом спавне + предзаполнение полей (самодиагностика)
function lastSpawnText(pl){/*v160*/
    try{
        const L=(typeof SAVE!=='undefined'&&SAVE&&SAVE.settings&&SAVE.settings.lang)||'uk';
        const M={uk:'\u041e\u0441\u0442\u0430\u043d\u043d\u0456\u0439 \u0441\u043f\u0430\u0432\u043d \u0431\u0443\u0432 \u0443',en:'Last spawn was at',ru:'\u041f\u043e\u0441\u043b\u0435\u0434\u043d\u0438\u0439 \u0441\u043f\u0430\u0432\u043d \u0431\u044b\u043b \u0432',fr:'Dernier spawn :',de:'Letzter Spawn:',es:'\u00daltimo spawn:',it:'Ultimo spawn:',zh:'\u4e0a\u6b21\u51fa\u751f\u70b9\uff1a',ja:'\u524d\u56de\u306e\u30b9\u30dd\u30fc\u30f3\uff1a',ar:'\u0622\u062e\u0631 \u0638\u0647\u0648\u0631:',hi:'\u092a\u093f\u091b\u0932\u093e \u0938\u092a\u0949\u0928:'};
        return (M[L]||M.uk)+' '+pl+'.';
    }catch(e){ return pl; }
}
function renderSpawnReport(){
    try{
        const s=JSON.parse(localStorage.getItem('cc_spawn_report')||'null');
        if(!s) return;
        const e=document.getElementById('coordErr');
        if(e){ e.style.color='#39ff6a'; e.textContent=lastSpawnText(s.placed); }
    }catch(_){}
}
function prefillSpawn(){
    try{
        const s=JSON.parse(localStorage.getItem('cc_spawn')||'null');
        if(!s) return;
        const ex=document.getElementById('spawnX'), ey=document.getElementById('spawnY');
        if(ex&&!String(ex.value).trim()) ex.value=s.x;
        if(ey&&!String(ey.value).trim()) ey.value=s.z;
    }catch(_){}
}
try{ prefillSpawn(); renderSpawnReport(); }catch(_){}
// v94: проверка полей X/Y при нажатии старт; координаты запоминаются сразу
window.__spawnXY=null;
function validateSpawn(xs,ys,ss,mnX,mxX,mnZ,mxZ){
    try{
        var t=function(v){ try{ return String(v).trim().replace(',','.'); }catch(e){ return ''; } };
        var X=t(xs), Y=t(ys), S=t(ss);
        if(!X&&!Y&&!S) return {ok:true,empty:true,badX:false,badY:false,badS:false};
        var sx=parseFloat(X), sy=parseFloat(Y);
        var badX=(!X||!isFinite(sx)||sx<mnX||sx>mxX);
        var badY=(!Y||!isFinite(sy)||sy<mnZ||sy>mxZ);
        var badS=false;
        if(S){ var sv=parseFloat(S); badS=(!isFinite(sv)||sv<450||sv>2000); }
        return {ok:!(badX||badY||badS),empty:false,badX:badX,badY:badY,badS:badS,sx:sx,sy:sy};
    }catch(e){ return {ok:false,empty:false,badX:true,badY:true,badS:false}; }
}
function coordBorder3(bx,by,bs){
    try{
        var qx=document.querySelectorAll('#spawnX'),qy=document.querySelectorAll('#spawnY'),qs=document.querySelectorAll('#spawnSide');
        var i;
        for(i=0;i<qx.length;i++){ try{ qx[i].style.borderColor=bx?'#ff2222':'#555'; }catch(e){} }
        for(i=0;i<qy.length;i++){ try{ qy[i].style.borderColor=by?'#ff2222':'#555'; }catch(e){} }
        for(i=0;i<qs.length;i++){ try{ qs[i].style.borderColor=bs?'#ff2222':'#555'; }catch(e){} }
    }catch(e){}
}
window.__coordOk=function(){
    try{
        const ex=document.getElementById('spawnX'), ey=document.getElementById('spawnY');
        let vx='', vy='', vs='';
        try{ const rr=readSpawnInputs(); vx=rr[0]; vy=rr[1]; }catch(e){}
        if(!vx&&!vy){
            try{
                const ex=document.getElementById('spawnX'), ey=document.getElementById('spawnY');
                vx=ex?String(ex.value).trim():''; vy=ey?String(ey.value).trim():'';
            }catch(e){}
        }
        try{ slog('click read: ['+vx+'] ['+vy+']'); }catch(e){}
        try{ const _es=document.getElementById('spawnSide'); vs=_es?String(_es.value).trim():''; }catch(e){}
        if(!vx&&!vy&&!vs){ window.__spawnXY=null; window.__spawnDone=true; try{ localStorage.removeItem('cc_spawn'); }catch(e){} try{ if(typeof window!=='undefined') window.__coordDirty=false; }catch(e){} coordMsg('',true); try{ coordBorder(false); }catch(e){} try{ if(window.__startMode&&window.__startMode.type==='coord'){ window.__startMode={type:'all',district:null,x:0,z:0,side:500}; } }catch(e){} try{ if(typeof deactivateVirtualCard==='function') deactivateVirtualCard(); }catch(e){} return true; }
        const _vr=validateSpawn(vx,vy,vs,DIST_MIN_X,DIST_MAX_X,DIST_MIN_Z,DIST_MAX_Z);
        if(!_vr.ok){ let _pb='X/Y: '; try{ if(typeof t==='function') _pb=t('coordBad'); }catch(e){} coordMsg(_pb+'X:'+vx+' Y:'+vy+' S:'+vs,false); try{ coordBorder3(_vr.badX,_vr.badY,_vr.badS); }catch(e){} try{ slog('click blocked'); }catch(e){} return false; }
        const sx=_vr.sx, sy=_vr.sy;
        window.__spawnXY={x:sx,z:sy}; window.__spawnDone=false; try{ activateVirtual(sx,sy); }catch(e){} try{ localStorage.setItem('cc_spawn',JSON.stringify({x:sx,z:sy})); }catch(e){} coordMsg('',true); try{ coordBorder3(false,false,false); }catch(e){}
        /*v100: без рефреша — старт сразу в точку*/ try{ coordBorder(false); }catch(e){}
        return true;
    }catch(e){ return true; }
};
// v93: старт по координатам X/Y со стартового экрана (для тестов точек карты)
function applyCoordSpawn(){
    try{
        // P1: раньше при пустом __spawnXY функция читала старые значения из localStorage ('cc_spawn') и из DOM и
        // перебрасывала игрока на прошлую точку даже в режиме «вся карта». Теперь — только при type==='coord'.
        const m=window.__startMode;
        if(!(m&&m.type==='coord')) return;
        let sx=NaN, sy=NaN;
        if(window.__spawnXY&&isFinite(window.__spawnXY.x)&&isFinite(window.__spawnXY.z)){ sx=window.__spawnXY.x; sy=window.__spawnXY.z; }
        else if(isFinite(m.x)&&isFinite(m.z)){ sx=m.x; sy=m.z; }
        if(!isFinite(sx)||!isFinite(sy)) return;
        try{ slog('spawn entry: '+sx+','+sy); }catch(e){}
        placePlayerAt(sx,sy);
    }catch(e){}
}
function spawnToastText(ax,az,fx,fz,sd,w){
    try{
        var px=Math.round(fx),pz2=Math.round(fz),qx=Math.round(ax),qz=Math.round(az),ss=Math.round(sd||500),ww=(w||'START');
        var s=ww+': X:'+px+' Y:'+pz2+' S:'+ss;
        if(px!==qx||pz2!==qz){ s+=' ('+qx+','+qz+')'; }
        return s;
    }catch(e){ return 'X:'+fx+' Y:'+fz; }
}
// P1: ближайшая проезжая улица (поиск до ~700 м) и свободная точка на ней; возвращает {x,z,head} или null
function snapSpawnToRoad(x,z){
    const R=(typeof BODY_RADIUS!=='undefined'?BODY_RADIUS:1.5)+0.6;
    const okPt=(px,pz)=>{
        try{ if(getTerrainY(px,pz)<WATER_LEVEL+0.2) return false; }catch(e){}
        try{ if(circleHitsBuilding({x:px,z:pz},R)) return false; }catch(e){ return false; }
        try{ if(bridgeHeadroom(px,pz)<2.6) return false; }catch(e){}
        try{ if(stairBlockAt(px,pz)) return false; }catch(e){}
        try{ if(onRails(px,pz,1.5)) return false; }catch(e){}
        try{ if(signNear(px,pz,2.0)) return false; }catch(e){}
        return true;
    };
    for(const rad of [25,60,140,300,700]){
        const cand=[];
        for(const st of queryStreets(x,z,rad)){
            if(st.cls!=='main'&&st.cls!=='service') continue;
            if(st.bridge||st.path.total<12) continue;
            const d=distanceToPath(st.path,x,z);
            if(d<=rad) cand.push({st,d});
        }
        cand.sort((a,b)=>a.d-b.d);
        for(const c of cand.slice(0,6)){
            const s0=closestS(c.st.path,x,z);
            for(let k=0;k<40;k++){
                const sgn=(k&1)?1:-1, ds=Math.ceil(k/2)*4;
                const s=Math.max(0,Math.min(c.st.path.total,s0+sgn*ds));
                const p=samplePath(c.st.path,s,false);
                if(okPt(p.x,p.z)) return {x:p.x,z:p.z,head:Math.atan2(p.tx,p.tz)};
            }
        }
    }
    return null;
}
function placePlayerAt(tx0,tz0){ // v101: посадка игрока+полиции (спавн и виртуальный район)
    try{
        let tx=tx0, tz=tz0;

        try{
            tx=Math.max(DIST_MIN_X+5,Math.min(DIST_MAX_X-5,tx0));
            tz=Math.max(DIST_MIN_Z+5,Math.min(DIST_MAX_Z-5,tz0));
        }catch(e){}
        const R=(typeof BODY_RADIUS!=='undefined'?BODY_RADIUS:1.5)+0.6;
        const free=(x,z)=>{
            try{ if(circleHitsBuilding({x:x,z:z},R)) return false; }catch(e){ return false; }
            try{ if(bridgeHeadroom(x,z)<2.6) return false; }catch(e){}
            try{ if(stairBlockAt(x,z)) return false; }catch(e){}
            try{ if(onRails(x,z,1.5)) return false; }catch(e){}
            try{ if(stopBlockedAt(x,z,2.1)) return false; }catch(e){}/*v157*/
            try{ if(signNear(x,z,2.0)) return false; }catch(e){} try{ if(typeof isOnRoad==='function'&&isOnRoad(x,z)) return false; }catch(e){}/*v293 spawn off road*/
            return true;
        };
        let fx=tx, fz=tz, _snapHead=null;
        if(!free(tx,tz)){
            for(let r=3;r<=60;r+=3){
                let done=false;
                for(let k=0;k<8;k++){
                    const a=k/8*Math.PI*2;
                    const cxp=tx+Math.cos(a)*r, czp=tz+Math.sin(a)*r;
                    if(free(cxp,czp)){ fx=cxp; fz=czp; done=true; break; }
                }
                if(done) break;
            }
        }
        // P1: точка должна быть на суше и рядом с проезжей дорогой; иначе — ближайшая свободная точка на дороге
        try{
            let _dRoad=Infinity; try{ const _nr=nearestRoadProject(fx,fz); if(_nr){ const _pp=samplePath(_nr.street.path,_nr.s,false); _dRoad=Math.hypot(fx-_pp.x,fz-_pp.z); } }catch(e){}
            const _land=(function(){ try{ return getTerrainY(fx,fz)>=WATER_LEVEL+0.2; }catch(e){ return true; } })();
            if(!_land||_dRoad>12){ const _sn=snapSpawnToRoad(fx,fz); if(_sn){ fx=_sn.x; fz=_sn.z; _snapHead=_sn.head; } }
            else { try{ const _nr2=nearestRoadProject(fx,fz); const _p2=samplePath(_nr2.street.path,_nr2.s,false); _snapHead=Math.atan2(_p2.tx,_p2.tz); }catch(e){} }
        }catch(e){}
        var _sy2=0; try{ _sy2=getRoadY(fx,fz); if(!isFinite(_sy2)) _sy2=0; }catch(e){ _sy2=0; } playerCar.position.set(fx, _sy2, fz); try{ if(typeof progFixEnvVehicle==='function') progFixEnvVehicle(); }catch(e){}/*v190*/
        try{ if(typeof pedSidewalkAdjust==='function') pedSidewalkAdjust(); }catch(e){}/*v178*/
        try{ var _T140s=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; }; var _S140s=(typeof window.__coordHalf!=='undefined'&&window.__coordHalf>0)?window.__coordHalf*2:500; showToast(spawnToastText(tx0,tz0,fx,fz,_S140s,_T140s('distStart')),'good'); try{ window.__toastHoldUntil=performance.now()+5000; }catch(e){}/*v186*/ }catch(e){}
        try{ window.__spawnLog=window.__spawnLog||[]; window.__spawnLog.push('spawn '+Math.round(fx)+','+Math.round(fz)); if(window.__spawnLog.length>20) window.__spawnLog.shift(); }catch(e){} // v96
        try{ localStorage.setItem('cc_spawn_report',JSON.stringify({asked:[Math.round(tx0),Math.round(tz0)],placed:[Math.round(fx),Math.round(fz)],src:'place'})); }catch(e){}
        try{ window.__spawnXY={x:fx,z:fz}; }catch(e){}
        try{ playerCar.rotation.y=(_snapHead!==null)?_snapHead:0; }catch(e){} // P1: курс вдоль дороги
        try{ if(typeof playerSpeed!=='undefined') playerSpeed=0; }catch(e){}
        try{
            for(const p of policeCars){
                for(let i=0;i<24;i++){
                    const a=Math.random()*Math.PI*2, rr=130+Math.random()*70;
                    const qx=fx+Math.cos(a)*rr, qz=fz+Math.sin(a)*rr;
                    if(circleHitsBuilding({x:qx,z:qz}, POLICE_RADIUS+0.6)) continue;
                    if(bridgeHeadroom(qx,qz)<2.6) continue;
                    if(stairBlockAt(qx,qz)) continue;
                    if(onRails(qx,qz,1.5)) continue;
                    if(signNear(qx,qz,2.0)) continue;
                    p.car.position.set(qx, getRoadY(qx,qz), qz);
                    const pr=policeProjectToRoad(qx,qz); if(pr){ p.street=pr.street; p.s=pr.s; }
                    p.lastX=qx; p.lastZ=qz; p.speed=0; p.stuckT=0;
                    break;
                }
            }
        }catch(e){}
        try{ if(typeof updateChunkStreaming==='function') updateChunkStreaming(0,true); }catch(e){}
    
        return [fx,fz];
    }catch(e){ return null; }
}
// P1: экспорт для скрипта стартового экрана (он лежит в отдельном блоке script и не видит приватные функции async-обёртки)
window.deactivateVirtualCard=deactivateVirtualCard; window.coordBorder3=coordBorder3; window.coordMsg=coordMsg;
window.activateVirtual=activateVirtual; window.coordBorder=coordBorder;
window.__startGame=function(){
    const sp=document.getElementById('splash'); if(sp) sp.style.display='none';
    try{
        let dn=null; try{var _mm=window.__startMode||null;if(_mm&&_mm.type==='district'&&_mm.district)dn=_mm.district;else if(_mm&&_mm.type==='coord')dn='@coord';else if(_mm&&_mm.type==='all')dn=null;else dn=(typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district');}catch(e){ try{dn=localStorage.getItem('cc_district');}catch(e2){} }
        if(dn&&typeof buildCheckpointRoute==='function'){
            try{if(dn==='@coord'&&window.__startMode&&window.__startMode.type==='coord'&&isFinite(window.__startMode.x)&&isFinite(window.__startMode.z)&&typeof ensureVirtualDistrict==='function')ensureVirtualDistrict(window.__startMode.x,window.__startMode.z);}catch(e){} if(typeof applyDistrictSpawn==='function') applyDistrictSpawn();
            CHECKPOINT_ROUTE=buildCheckpointRoute();
            for(const cp of checkpoints){ scene.remove(cp); }
            checkpoints.length=0; currentCheckpoint=0; lap=1; try{ roundStart311=(typeof score==='number')?score:0; }catch(e){} try{ stageStart316=(typeof score==='number')?score:0; }catch(e){}
            createCheckpoints();
            CHECKPOINT_NAMES=CHECKPOINT_ROUTE.map(p=>checkpointAddress(p.x,p.z));
            for(const p of policeCars){
                for(let i=0;i<24;i++){
                    const a=Math.random()*Math.PI*2, r=130+Math.random()*70;
                    const tx=playerCar.position.x+Math.cos(a)*r, tz=playerCar.position.z+Math.sin(a)*r;
                    if(!withinSelectedDistrict(tx,tz,10)) continue;
                    if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
                    if(bridgeHeadroom(tx,tz)<2.6) continue;
                if(stairBlockAt(tx,tz)) continue;
                if(onRails(tx,tz,1.5)) continue;
                if(signNear(tx,tz,2.0)) continue;
                    p.car.position.set(tx, getRoadY(tx,tz), tz);
                    const pr=policeProjectToRoad(tx,tz); if(pr){ p.street=pr.street; p.s=pr.s; }
                    p.lastX=tx; p.lastZ=tz; p.speed=0; p.stuckT=0;
                    break;
                }
            }
        }
    }catch(e){}
    try{ if(typeof gameEnded!=='undefined'&&gameEnded&&typeof restartGame==='function') restartGame(); }catch(e){}
    
    if(!window.__animOn){ window.__animOn=true; requestAnimationFrame(animate); }
};
const SKIN_HEX={blue:0x1976d2,red:0xc02828,gold:0xd4af37,black:0x141416,chrome:0xc9ccd2};
const BONUS={ODESA2026:{skin:'gold'},NIGHT:{skin:'black'},CHROME:{skin:'chrome'},TURBO:{turbo:1},GHOST:{ghost:1}};
function applySkin(name){
    const hex=SKIN_HEX[name]; if(hex===undefined) return;
    const cur=window.__skinCur||0x1976d2;
    try{
        playerCar.traverse(o=>{
            if(o.isMesh&&o.material&&o.material.color&&((o.userData&&o.userData.paint)||o.material.color.getHex()===cur)) o.material.color.setHex(hex);
        });
    }catch(e){}
    window.__skinCur=hex;
    if(typeof SAVE!=='undefined'&&SAVE){ SAVE.inv.cur=name; writeSave(); }
}
function redeemCode(raw){
    const code=String(raw||'').trim().toUpperCase();
    try{ if(typeof progRedeem==='function'){ if(progRedeem(code)) return; } }catch(e){}/*v177*/
    const b=BONUS[code];
    if(!b){ showToast(t('badCode'),'bad'); return; }
    if(SAVE.inv.codes.includes(code)){ showToast(t('badCode'),'bad'); return; }
    SAVE.inv.codes.push(code);
    if(b.skin&&!SAVE.inv.skins.includes(b.skin)){ SAVE.inv.skins.push(b.skin); applySkin(b.skin); showToast(t('newSkin')+t('skin_'+b.skin),'good'); }
    if(b.turbo){ SAVE.inv.turbo=true; P_FWDMAX=78; showToast(t('turbo316'),'good'); }
    if(b.ghost){ SAVE.inv.ghost=true; window.__ghost=1; showToast(t('ghost316'),'good'); }
    try{audioChime();}catch(e){}
    writeSave();
}
function trName(s){
    if(!s) return s;
    let L='uk'; try{ L=SAVE.settings.lang; }catch(e){}
    if(L==='uk') return s;
    s=String(s);
    try{
        try{if(s==='Одеська область'){var _om={ru:'Одесская область',en:'Odesa Oblast',de:'Oblast Odessa',fr:'Oblast d’Odesa',es:'Óblast de Odesa',it:'Oblast di Odessa',zh:'敖德萨州',ja:'オデーサ州',ar:'مقاطعة أوديسا',hi:'ओडेसा ओब्लास्ट'}[L];if(_om)return _om;}}catch(e){}
        if(L==='ru'){try{var _rp={'Київський район':'Киевский район','Київський':'Киевский','Приморський район':'Приморский район','Приморський':'Приморский','Пересипський район':'Пересыпский район','Пересипський':'Пересыпский','Хаджибейський район':'Хаджибейский район','Хаджибейський':'Хаджибейский'}[s];if(_rp)return _rp;}catch(e){}}
        if(typeof DISTR!=='undefined'&&DISTR){ const _dd=DISTR[L]||null; if(_dd&&_dd[s]!==undefined) return _dd[s]; }
        try{var _nk='';try{_nk=String(s).replace(/ +район$/,'').trim();}catch(e){}if(_nk&&_nk!==s){try{if(L==='ru'){var _rp2={'Київський':'Киевский','Приморський':'Приморский','Пересипський':'Пересыпский','Хаджибейський':'Хаджибейский'}[_nk];if(_rp2)return _rp2;}}catch(e){}try{if(typeof DISTR!=='undefined'&&DISTR){var _dd2=DISTR[L]||null;if(_dd2&&_dd2[_nk]!==undefined)return _dd2[_nk];}}catch(e){}}}catch(e){}
        if(s==='Одеса'&&typeof CITYN!=='undefined'&&CITYN&&CITYN[L]) return CITYN[L];
    }catch(e){}
    if(L==='ru'){ return s.replace(/[\u0456\u0457\u0454\u0491\u0406\u0407\u0404\u0490]/g,ch=>({'\u0456':'\u0438','\u0406':'\u0418','\u0457':'\u0439\u0438','\u0407':'\u0419\u0438','\u0454':'\u0435','\u0404':'\u0415','\u0491':'\u0433','\u0490':'\u0413'}[ch]||ch)); }
    const M={
    en:{'а':'a','б':'b','в':'v','г':'h','ґ':'g','д':'d','е':'e','є':'ye','ж':'zh','з':'z','и':'y','і':'i','ї':'yi','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ю':'yu','я':'ya','ь':"'",'-':'-'},
    fr:{'а':'a','б':'b','в':'v','г':'h','ґ':'g','д':'d','е':'e','є':'ie','ж':'j','з':'z','и':'y','і':'i','ї':'yi','й':'y','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'ou','ф':'f','х':'kh','ц':'ts','ч':'tch','ш':'ch','щ':'chtch','ю':'iou','я':'ia','ь':"'",'-':'-'},
    de:{'а':'a','б':'b','в':'w','г':'h','ґ':'g','д':'d','е':'e','є':'je','ж':'sh','з':'s','и':'y','і':'i','ї':'ji','й':'j','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'ch','ц':'z','ч':'tsch','ш':'sch','щ':'schtsch','ю':'ju','я':'ja','ь':"'",'-':'-'},
    es:{'а':'a','б':'b','в':'v','г':'h','ґ':'g','д':'d','е':'e','є':'ie','ж':'zh','з':'z','и':'i','і':'i','ї':'ii','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'j','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ю':'iu','я':'ia','ь':"'",'-':'-'},
    it:{'а':'a','б':'b','в':'v','г':'h','ґ':'g','д':'d','е':'e','є':'ie','ж':'zh','з':'z','и':'i','і':'i','ї':'ii','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'kh','ц':'ts','ч':'ch','ш':'sh','щ':'shch','ю':'iu','я':'ia','ь':"'",'-':'-'},
    zh:{'а':'阿','б':'布','в':'夫','г':'哈','ґ':'格','д':'德','е':'叶','ж':'日','з':'兹','и':'伊','і':'伊','ї':'伊','й':'伊','к':'克','л':'拉','м':'马','н':'纳','о':'奥','п':'帕','р':'拉','с':'斯','т':'特','у':'乌','ф':'夫','х':'赫','ц':'茨','ч':'奇','ш':'什','щ':'先','ю':'尤','я':'亚','ь':'','-':'·'},
    ja:{'а':'ア','б':'ブ','в':'ヴ','г':'ハ','ґ':'グ','д':'ド','е':'エ','ж':'ジュ','з':'ズ','и':'イ','і':'イ','ї':'イ','й':'イ','к':'ク','л':'ル','м':'ム','н':'ヌ','о':'オ','п':'プ','р':'ル','с':'ス','т':'ト','у':'ウ','ф':'フ','х':'フ','ц':'ツ','ч':'チ','ш':'シュ','щ':'シチ','ю':'ユ','я':'ヤ','ь':'','-':'・'},
    ar:{'а':'ا','б':'ب','в':'ف','г':'ه','ґ':'غ','д':'د','е':'ي','ж':'ج','з':'ز','и':'ي','і':'ي','ї':'يي','й':'ي','к':'к','л':'ل','м':'م','н':'ن','о':'او','п':'ب','р':'ر','с':'س','т':'ت','у':'او','ф':'ف','х':'خ','ц':'تس','ч':'تش','ш':'ش','щ':'شتش','ю':'يو','я':'يا','ь':'','-':'-'},
    hi:{'а':'अ','б':'ब','в':'व','г':'ह','ґ':'ग','д':'द','е':'ए','ж':'झ','з':'ज़','и':'इ','і':'इ','ї':'इ','й':'य','к':'क','л':'ल','м':'म','н':'न','о':'ओ','п':'प','р':'र','с':'स','т':'त','у':'उ','ф':'फ','х':'ख','ц':'त्स','ч':'च','ш':'श','щ':'श्च','ю':'यू','я':'या','ь':'','-':'-'}};
    const mp=M[L]||M.en;
    return s.split('').map(ch=>{
        const lo=ch.toLowerCase();
        if(mp[lo]===undefined) return ch;
        const m=mp[lo];
        if(ch===lo) return m;
        return m.charAt(0).toUpperCase()+m.slice(1);
    }).join('');
}

function drawCarThumb(cv,mn){
    try{
        const c=cv.getContext('2d');
        c.clearRect(0,0,64,44);
        c.fillStyle=(mn==='heli')?'#f5f0dc':((mn==='boat'||mn==='ship')?'#1a4d8f':'#23262b'); c.fillRect(0,0,64,44);if(mn==='heli'||mn==='heliLow'){c.strokeStyle='#101216';c.lineWidth=2;c.beginPath();c.moveTo(6,9);c.lineTo(58,9);c.stroke();c.fillStyle='#101216';c.fillRect(30,9,4,7);c.fillStyle='#8fa3bf';c.beginPath();c.ellipse(38,26,12,8,0,0,Math.PI*2);c.fill();c.fillStyle='rgba(159,208,255,0.55)';c.beginPath();c.ellipse(44,24,5,4,0,0,Math.PI*2);c.fill();c.fillStyle='#8fa3bf';c.fillRect(8,22,22,4);c.fillStyle='#101216';c.fillRect(6,13,3,12);c.fillRect(28,34,3,5);c.fillRect(44,34,3,5);c.fillStyle='#3a4048';c.fillRect(24,39,30,2);return;}/*v106*/ // v103
        const wheels=(x0,yB,w)=>{
            c.fillStyle='#101216';
            c.beginPath(); c.arc(x0+w*0.22,yB,w*0.10,0,Math.PI*2); c.fill();
            c.beginPath(); c.arc(x0+w*0.78,yB,w*0.10,0,Math.PI*2); c.fill();
            c.fillStyle='#3a4048';
            c.beginPath(); c.arc(x0+w*0.22,yB,w*0.045,0,Math.PI*2); c.fill();
            c.beginPath(); c.arc(x0+w*0.78,yB,w*0.045,0,Math.PI*2); c.fill();
        };
        let pts=null;
        try{
            if(mn&&mn!=='old'&&typeof MODELS!=='undefined'&&MODELS.cars[mn]){
                const g=carGeos(mn);
                const p=g.paint.attributes.position.array;
                pts=[];
                for(let i=0;i<p.length;i+=9) pts.push([p[i+2],p[i+1]]);
            }
        }catch(e){ pts=null; }
        if(!pts||pts.length<3){
            c.fillStyle='#8fa3bf';
            c.beginPath();
            c.moveTo(8,30); c.lineTo(10,22); c.lineTo(20,20); c.lineTo(26,13);
            c.lineTo(40,13); c.lineTo(46,20); c.lineTo(56,22); c.lineTo(56,30);
            c.closePath(); c.fill();
            c.fillStyle='rgba(159,208,255,0.55)';
            c.fillRect(27,15,12,4);
            wheels(8,30,48);
            return;
        }
        pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
        const cross=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
        const lo=[],hi=[];
        for(const pt of pts){ while(lo.length>=2&&cross(lo[lo.length-2],lo[lo.length-1],pt)<=0) lo.pop(); lo.push(pt); }
        for(let i=pts.length-1;i>=0;i--){ const pt=pts[i]; while(hi.length>=2&&cross(hi[hi.length-2],hi[hi.length-1],pt)<=0) hi.pop(); hi.push(pt); }
        lo.pop(); hi.pop();
        const hull=lo.concat(hi);
        let mnx=1e9,mxx=-1e9,mny=1e9,mxy=-1e9;
        for(const q of hull){ if(q[0]<mnx)mnx=q[0]; if(q[0]>mxx)mxx=q[0]; if(q[1]<mny)mny=q[1]; if(q[1]>mxy)mxy=q[1]; }
        const W=Math.max(0.1,mxx-mnx), H=Math.max(0.1,mxy-mny);
        const k=Math.min(54/W,20/H);
        const ox=32-(mnx+mxx)/2*k, oy=20+(mny+mxy)/2*k;
        c.fillStyle='#8fa3bf';
        c.beginPath();
        hull.forEach((p,i)=>{ const X=ox+p[0]*k, Y=oy-p[1]*k; if(i)c.lineTo(X,Y); else c.moveTo(X,Y); });
        c.closePath(); c.fill();
        c.strokeStyle='rgba(0,0,0,0.55)'; c.lineWidth=1; c.stroke();
        if(mn==='boat'){c.fillStyle='#eef2f7';c.beginPath();c.moveTo(4,29);c.lineTo(46,25);c.lineTo(59,29);c.lineTo(50,36);c.lineTo(10,37);c.closePath();c.fill();c.fillStyle='#c62828';c.fillRect(4,29,50,2);c.fillStyle='#263038';c.fillRect(30,19,12,6);c.fillStyle='rgba(159,208,255,0.85)';c.fillRect(32,20,8,3);c.fillStyle='#111';c.fillRect(3,26,5,9);c.fillRect(1,34,7,2);c.strokeStyle='rgba(255,255,255,0.7)';c.lineWidth=1;c.beginPath();c.moveTo(2,33);c.lineTo(12,33);c.moveTo(0,36);c.lineTo(9,36);c.stroke();c.fillStyle='rgba(255,255,255,0.5)';c.fillRect(2,40,60,2);return;}/*v119*/if(mn==='ship'){c.fillStyle='#1c2733';c.fillRect(4,30,56,8);c.fillStyle='#f2f2f2';c.fillRect(14,18,34,12);c.fillRect(22,10,18,8);c.fillStyle='#c62828';c.fillRect(30,3,8,7);c.fillStyle='#ffd34d';c.fillRect(18,22,3,3);c.fillRect(26,22,3,3);c.fillRect(34,22,3,3);c.fillStyle='rgba(255,255,255,0.5)';c.fillRect(2,39,60,2);return;}/*v112*/
    }catch(e){}
}

function vehKindWord(kind){/*v161*/
    try{
        const L=(typeof SAVE!=='undefined'&&SAVE&&SAVE.settings&&SAVE.settings.lang)||'uk';
        const W={uk:{road:'\u0414\u043e\u0440\u043e\u0433\u0430',water:'\u0412\u043e\u0434\u0430',air:'\u041f\u043e\u0432\u0456\u0442\u0440\u044f'},en:{road:'Road',water:'Water',air:'Air'},ru:{road:'\u0414\u043e\u0440\u043e\u0433\u0430',water:'\u0412\u043e\u0434\u0430',air:'\u0412\u043e\u0437\u0434\u0443\u0445'},fr:{road:'Route',water:'Eau',air:'Air'},de:{road:'Stra\u00dfe',water:'Wasser',air:'Luft'},es:{road:'Carretera',water:'Agua',air:'Aire'},it:{road:'Strada',water:'Acqua',air:'Aria'},zh:{road:'\u9646\u8def',water:'\u6c34\u8def',air:'\u7a7a\u4e2d'},ja:{road:'\u9678\u8def',water:'\u6c34\u8def',air:'\u7a7a'},ar:{road:'\u0628\u0631\u064a',water:'\u0645\u0627\u0626\u064a',air:'\u062c\u0648\u064a'},hi:{road:'\u0938\u0921\u0915',water:'\u091c\u0932',air:'\u0935\u093e\u092f\u0941'}};
        const _w=W[L]||W.uk;
        return _w[kind]||kind;
    }catch(e){ return kind; }
}
function VEH_ROSTER(){/*v161*/
    return [
        {m:'run',kind:'road',speed:10,icon:'run',on:true},
        {m:'rollers',kind:'road',speed:20,icon:'rollers',on:true},
        {m:'scoot30',kind:'road',speed:30,icon:'scooter',on:true},
        {m:'bicyc40',kind:'road',speed:40,icon:'bicycle',on:true},
        {m:'scoot50',kind:'road',speed:50,icon:'scooter',on:true},
        {m:'mobil',kind:'road',speed:60,icon:'mobil',on:true},
        {m:'coupe',kind:'road',speed:70,icon:'coupe',on:true},
        {m:'boat',kind:'water',speed:80,icon:'boat',on:true},
        {m:'jeep',kind:'road',speed:90,icon:'jeep',on:true},
        {m:'italia',kind:'road',speed:100,icon:'italia',on:true},
        {m:'heliLow',kind:'air',speed:110,icon:'chopper',on:true},
        {m:'police',kind:'road',speed:120,icon:'police',on:true},
        {m:'van',kind:'road',speed:130,icon:'van',on:true},
        {m:'cabinboat',kind:'water',speed:140,icon:'cabinboat',on:false},
        {m:'armor',kind:'road',speed:150,icon:'armor',on:true},
        {m:'moto',kind:'road',speed:160,icon:'moto',on:false},
        {m:'kamaro',kind:'road',speed:170,icon:'kamaro',on:true},
        {m:'yacht',kind:'water',speed:180,icon:'yacht',on:false},
        {m:'fenyr',kind:'road',speed:190,icon:'fenyr',on:true},
        {m:'rally',kind:'road',speed:200,icon:'rally',on:true},
        {m:'heli',kind:'air',speed:210,icon:'heli',on:true},
        {m:'ghini',kind:'road',speed:220,icon:'ghini',on:true},
        {m:'lamb',kind:'road',speed:240,icon:'lamb',on:true},
        {m:'ship',kind:'water',speed:250,icon:'ship',on:true},
        {m:'cessna',kind:'air',speed:310,icon:'cessna',on:false},
        {m:'boeing',kind:'air',speed:410,icon:'boeing',on:false}
    ];
}
function modelTopSpeed(mn){/*v161*/
    try{
        const _rs=VEH_ROSTER();
        for(const _it of _rs){ if(_it.m&&_it.m===mn) return _it.speed/3.6; }/*v216*/
    }catch(e){}
    return null;
}
function heliAltMult(){/*v161*/
    try{ const _c=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_c==='heli') return 2; }catch(e){}
    return 1;
}
function drawVehIcon(cv,it){/*v161*/
    try{
        if(it.m&&(it.m==='old'||(typeof MODELS!=='undefined'&&MODELS.cars&&MODELS.cars[it.m]))){ drawCarThumb(cv,it.m); return; }
        const c=cv.getContext('2d');
        c.clearRect(0,0,64,44); c.fillStyle='#23262b'; c.fillRect(0,0,64,44);
        c.strokeStyle='#8fa3bf'; c.fillStyle='#8fa3bf'; c.lineWidth=2;
        const ic=it.icon||'box';
        if(ic==='run'){ c.beginPath(); c.arc(32,10,4,0,Math.PI*2); c.stroke(); c.beginPath(); c.moveTo(32,14); c.lineTo(30,26); c.moveTo(32,18); c.lineTo(24,22); c.moveTo(32,18); c.lineTo(40,22); c.moveTo(30,26); c.lineTo(24,36); c.moveTo(30,26); c.lineTo(38,34); c.stroke(); }
        else if(ic==='rollers'){ c.strokeRect(20,26,24,6); for(const wx of [24,32,40]){ c.beginPath(); c.arc(wx,36,3,0,Math.PI*2); c.stroke(); } }
        else if(ic==='scooter'){ c.beginPath(); c.moveTo(18,36); c.lineTo(44,36); c.moveTo(44,36); c.lineTo(44,12); c.moveTo(38,12); c.lineTo(50,12); c.stroke(); c.beginPath(); c.arc(18,38,3,0,Math.PI*2); c.stroke(); }
        else if(ic==='bicycle'){ c.beginPath(); c.arc(20,30,8,0,Math.PI*2); c.stroke(); c.beginPath(); c.arc(44,30,8,0,Math.PI*2); c.stroke(); c.beginPath(); c.moveTo(20,30); c.lineTo(30,18); c.lineTo(44,30); c.moveTo(30,18); c.lineTo(30,30); c.stroke(); }
        else if(ic==='moto'){ c.beginPath(); c.arc(20,32,7,0,Math.PI*2); c.stroke(); c.beginPath(); c.arc(44,32,7,0,Math.PI*2); c.stroke(); c.strokeRect(26,22,14,8); }
        else if(ic==='yacht'){ c.beginPath(); c.moveTo(10,32); c.lineTo(54,32); c.lineTo(46,40); c.lineTo(18,40); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(32,32); c.lineTo(32,8); c.lineTo(48,32); c.closePath(); c.stroke(); }
        else if(ic==='cabinboat'){ c.strokeRect(14,26,36,10); c.strokeRect(24,16,16,10); }
        else if(ic==='cessna'){ c.beginPath(); c.moveTo(6,26); c.lineTo(58,26); c.moveTo(20,26); c.lineTo(20,16); c.lineTo(44,16); c.stroke(); c.strokeRect(28,22,12,6); }
        else if(ic==='boeing'){ c.beginPath(); c.moveTo(4,28); c.lineTo(60,20); c.moveTo(14,28); c.lineTo(10,12); c.lineTo(30,14); c.stroke(); c.fillRect(24,22,20,5); }
        else if(ic==='tram'){ c.strokeRect(14,18,36,14); c.beginPath(); c.moveTo(32,18); c.lineTo(32,8); c.moveTo(24,8); c.lineTo(40,8); c.stroke(); c.beginPath(); c.arc(22,34,3,0,Math.PI*2); c.stroke(); c.beginPath(); c.arc(42,34,3,0,Math.PI*2); c.stroke(); } else if(ic==='train'){ c.strokeRect(8,20,48,10); c.strokeRect(20,12,16,8); c.beginPath(); c.arc(18,32,3,0,Math.PI*2); c.stroke(); c.beginPath(); c.arc(46,32,3,0,Math.PI*2); c.stroke(); } else if(ic==='bus'){ c.strokeRect(12,18,40,12); c.strokeRect(16,21,8,5); c.strokeRect(28,21,8,5); c.beginPath(); c.arc(20,33,3,0,Math.PI*2); c.stroke(); c.beginPath(); c.arc(44,33,3,0,Math.PI*2); c.stroke(); } else { c.strokeRect(18,14,28,18); }/*v190*/
    }catch(e){}
}
function selectVehicleSpawn(it){/*v161*/
    try{
        if(!it||!it.m) return; if(typeof progIsUnlockedM==='function'){ if(!progIsUnlockedM(it.m)) return; } else if(!it.on) return;/*v177*/
        const cur=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'old';
        const curKind=(cur==='boat'||cur==='ship'||cur==='boatLow'||cur==='shipLow')?'water':((cur==='heli'||cur==='heliLow')?'air':'road');
        try{
            if(playerCar){
                if(curKind==='water'){ try{ if(getTerrainY(playerCar.position.x,playerCar.position.z)<WATER_LEVEL) window.__lastWater={x:playerCar.position.x,z:playerCar.position.z}; }catch(e){} }
                else { try{ if(getTerrainY(playerCar.position.x,playerCar.position.z)>=WATER_LEVEL+0.2) window.__lastLand={x:playerCar.position.x,z:playerCar.position.z}; }catch(e){} }
            }
        }catch(e){}
        SAVE.inv.curCar=it.m; window.__streetCar=false; try{ if(window.__leftCar&&window.__leftCar.mesh&&window.__leftCar.mesh.parent) window.__leftCar.mesh.parent.remove(window.__leftCar.mesh); }catch(e){} try{ window.__leftCar=null; }catch(e){}/*v203*/ try{ if(typeof releaseTaken==='function') releaseTaken(); }catch(e){} writeSave(); rebuildPlayerMesh();
        let px=null,pz=null;
        try{
            if(it.kind==='water'){
                const lw=window.__lastWater;
                if(lw){ try{ if(getTerrainY(lw.x,lw.z)<WATER_LEVEL){ px=lw.x; pz=lw.z; } }catch(e){} }
                if(px===null){ try{ if(getTerrainY(0,-1600)<WATER_LEVEL){ px=0; pz=-1600; } }catch(e){} }
                if(px===null){ try{ const s=portWaterSpot(); px=s.x; pz=s.z; }catch(e){} }
            }else if(it.kind==='road'){
                let onLand=false;
                try{ onLand=playerCar&&getTerrainY(playerCar.position.x,playerCar.position.z)>=WATER_LEVEL+0.2; }catch(e){}
                if(!onLand){
                    const ll=window.__lastLand;
                    if(ll){ try{ if(getTerrainY(ll.x,ll.z)>=WATER_LEVEL+0.2){ px=ll.x; pz=ll.z; } }catch(e){} }
                    if(px===null){ try{ const sn=(typeof snapSpawnToRoad==='function'&&playerCar)?snapSpawnToRoad(playerCar.position.x,playerCar.position.z):null; if(sn){ px=sn.x; pz=sn.z; } }catch(e){} }
                }
            }
        }catch(e){}
        if(px!==null&&playerCar){ try{ playerCar.position.x=px; playerCar.position.z=pz; playerCar.position.y=WATER_LEVEL+1.0; if(typeof playerSpeed!=='undefined') playerSpeed=0; }catch(e){} }
        try{ snapPlayerSlope263(); }catch(e){}/*v263*/
        try{ var _cm247=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; var _rk247b=false; try{ var _rs247b=VEH_ROSTER(); for(var _j247=0;_j247<_rs247b.length;_j247++){ if(_rs247b[_j247].m===_cm247&&_rs247b[_j247].kind==='road'){ _rk247b=true; break; } } }catch(_e247){} if(_rk247b&&typeof playerCar!=='undefined'&&playerCar){ var _px247=playerCar.position.x,_pz247=playerCar.position.z,_gy247=0,_rf247=-1e9; try{ _gy247=getTerrainY(_px247,_pz247); }catch(_e247){} try{ if(typeof roofShapeYAt==='function'){ _rf247=roofShapeYAt(_px247,_pz247); } }catch(_e247){} if(_rf247>-1e8&&_rf247>_gy247+2.5){ var _ny247=_gy247; try{ _ny247=getRoadY(_px247,_pz247); }catch(_e247){} try{ playerCar.position.set(_px247,_ny247,_pz247); }catch(_e247){} } if(typeof playerSpeed==='undefined'||Math.abs(playerSpeed)<3){ try{ if(typeof pedSidewalkAdjust==='function') pedSidewalkAdjust(); }catch(_e247){} } } }catch(_e247){}/*v247*/ try{ renderGarage(); }catch(e){}
    }catch(e){}
}
/*@XINLINE:veh_img*/
/*@XINLINE:veh_frame_sel*/
/*@XINLINE:veh_fbtn*/
function renderGarage(){
    const gr=document.getElementById('garageRow');
    if(!gr) return;
    gr.innerHTML='';
    const lb1=document.createElement('div');
    lb1.style.cssText='font-size:12px;color:#9fd0ff;margin:6px 0 4px;';
    lb1.textContent=t('color')+':';
    gr.appendChild(lb1);
    const sc=document.createElement('div');
    for(const sk of SAVE.inv.skins){
        const btn=document.createElement('button');
        const hx=('000000'+SKIN_HEX[sk].toString(16)).slice(-6);
        btn.style.cssText='width:34px;height:22px;border-radius:6px;border:2px solid '+(SAVE.inv.cur===sk?'#ffd34d':'#555')+';background:#'+hx+';margin-right:6px;cursor:pointer;';
        btn.title=t('skin_'+sk);
        btn.addEventListener('click',()=>{ applySkin(sk); renderGarage(); });
        sc.appendChild(btn);
    }
    gr.appendChild(sc);
    const lb2=document.createElement('div');
    lb2.style.cssText='font-size:12px;color:#9fd0ff;margin:6px 0 4px;';
    lb2.textContent=t('model')+':';
    gr.appendChild(lb2);
    const mc=document.createElement('div');
    mc.style.cssText='display:flex;flex-wrap:wrap;align-items:flex-start;';/*v202*/
    const models=VEH_ROSTER();
    for(const mn of models){ try{ if(typeof progIsUnlockedM==='function') mn.on=progIsUnlockedM(mn.m); }catch(e){} }/*v177*//*v161*/ // v102: вертолет в ангаре
    for(const mn of models){
        const b=document.createElement('button');
        b.style.cssText='margin:0 4px 6px 0;padding:4px;border-radius:8px;border:2px solid '+(SAVE.inv.curCar===mn.m?'#ffd34d':'rgba(0,0,0,0)')+';background:#1d232a;color:#f2f2f2;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;';
        const _imk=(mn.m&&typeof VEH_IMG!=='undefined'&&VEH_IMG[mn.m])?mn.m:(mn.icon||mn.m);
        const _url=(typeof VEH_IMG!=='undefined'&&VEH_IMG[_imk])?VEH_IMG[_imk]:null;
        if(_url){ const _wrap=document.createElement('div'); _wrap.style.cssText='position:relative;width:84px;height:78px;';/*v202*/ const _im=document.createElement('img'); _im.src=_url; _im.style.cssText='position:absolute;left:0;top:0;width:84px;height:78px;object-fit:cover;border-radius:6px;display:block;'; if(SAVE.inv.curCar===mn.m){} else if(!mn.on){ _im.style.filter='grayscale(1) brightness(.72)'; } else { _im.style.filter='saturate(1.25) brightness(1.06)'; _wrap.style.boxShadow='0 0 12px rgba(53,200,255,.55)'; _wrap.style.borderRadius='8px'; }/*v221*/ _wrap.appendChild(_im); if(SAVE.inv.curCar===mn.m&&(typeof VEH_FRAME_SEL!=='undefined')&&VEH_FRAME_SEL){ const _fr=document.createElement('img'); _fr.src=VEH_FRAME_SEL; _fr.style.cssText='position:absolute;left:0;top:0;width:84px;height:78px;object-fit:cover;pointer-events:none;display:block;'; _wrap.appendChild(_fr); } b.appendChild(_wrap); b.style.position='relative'; }
        else { const cv=document.createElement('canvas'); cv.width=64; cv.height=44; drawVehIcon(cv,mn); if(SAVE.inv.curCar!==mn.m){ if(!mn.on){ cv.style.filter='grayscale(1) brightness(.72)'; } else { cv.style.filter='saturate(1.25) brightness(1.06)'; b.style.boxShadow='0 0 12px rgba(53,200,255,.55)'; } } b.appendChild(cv); }/*v221*/
        if(!mn.on){ b.style.opacity='0.45'; b.style.cursor='default'; }/*v161*/
        const lb=document.createElement('div');
        lb.textContent=vehKindWord(mn.kind)+' '+mn.speed;/*v161*/
        if(_url){ lb.style.cssText='position:absolute;left:0;right:0;bottom:6px;text-align:center;font-size:10px;font-weight:bold;color:#ffffff;text-shadow:0 1px 2px #000000;pointer-events:none;';/*v202*/ b.appendChild(lb); }
        else { lb.style.cssText='font-size:10px;margin-top:2px;'; b.appendChild(lb); }
        b.addEventListener('click',()=>{ selectVehicleSpawn(mn); });/*v161*/
        mc.appendChild(b);
    }
    gr.appendChild(mc);
}
function b64F32(b){ const s=atob(b); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return new Float32Array(u.buffer); }
function b64U32(b){ const s=atob(b); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return new Uint32Array(u.buffer); }
function b64U16(b){ const s=atob(b); const u=new Uint8Array(s.length); for(let i=0;i<s.length;i++) u[i]=s.charCodeAt(i); return new Uint16Array(u.buffer); }
MODELS.stop={"p":"k9b6PzlmHj5Kj32/Tg37P+BMwD+Y+ny/CYP6PzfvIj6Eh1O/8kL6P6MBDz6ATxW+bN/6P1bK+D4GrX6/vL/6PzkC0D9Df0y/YcD6PwwA0D8+JSm+tZXtP7U94z1xnEi/AoPuP4mjsD0yNSy+F+jqP04w+D65EX+/rXXqP27jvz/Hc32/9/HqP9+yHD4b5n2/6DPrP+Yb0D8wuky/7S/rP2Ab0D9ycii+Jer6PxhyMz5vcnI9dhD7P4MIwT8cFUY9DPL6P85s/z4bsIQ9tg/7P1mhwj/e4mO/9hnmP6JRAT9VFLM9YePjP7ZtvT9k5rE92NnkP2AAUT6oFq89WB/qP5Mtwj+SsWO/Yaz6P/Sgzz9dYn6//1DrP2u1zz+Mk36/tq/6P7izzz/KVaE9J03rP3TIzz8w5KI989/6PwZVYD+Jan6/Cxz6P/quDz560vS+osH6P2Pxzz9a/ua+EM7tP32itT1FVvm+wtbqPwZVYD8l3H6/viTrPwsR0D9b/ua+Je76P690YD8kY4Q92Qr7P08fxD/i2QW/KBjmPwuHXT/c4rI9PCbqP7YmxD8saAa/KDvqPw94xD9/BwO+hQ37P3CCxD+UvQS+z9/6P09HlD+yZn6/39bqP2w0lD8M2H6/Be76P+A7kz+5R4Q9whfmP4H3jz/p17I9Guj6P84oBT/ISmm/QUTqP4iIBT9kRWm/zN/6P73OYD9CnGm/ZD7qP4W7YD8+i2m/t9/6P8iDkT/cmWm/dT7qP1gzkT/IiGm/+Nf5P3dvBT/RyQ2++Nf5PwvZYT/RyQ2++Nf5P3ZvBT+bcgu/+Nf5PwrZYT+bcgu/+Nf5P69+kT/RyQ2++Nf5P69+kT+bcgu/3GvpP3ZvBT/RyQ2+22vpPwrZYT/SyQ2+3GvpP3ZvBT+bcgu/3GvpPwrZYT+bcgu/22vpP69+kT/SyQ2+22vpP69+kT+bcgu/keLxP9SvDDrK9/a+kOLxP7SVEjrgnYi+XRQGwFzZA0CZ4Ys/NzMGwMsUC0Caslc/DkcGwHiSFEDA2/U+uzwGwNYtF0B/4ha+DkcGwHaSFEDeuPW+NzMGwFYUC0CGpFe/XBQGwPfYA0BS2ou/uxQGQFvZA0Cb4Ys/bjMGQMkUC0Cfslc/FEcGQHeSFEDI2/U+4DwGQNYtF0Bs4ha+FEcGQHaSFEDXuPW+bjMGQFcUC0CApFe/uxQGQPjYA0BQ2ou/OOC2v2a/C0BEYF2/N+S2v4F9FEDAy/m+N+S2v9LVF0AEWxe+OOS2v6Z9FECR7Pk+OuC2v1TIC0B/Ll0/aJm4v4weA0DjGo+/aZm4v+AgA0DjGo8/ZYy4P4oeA0DiGo+/XnW2P2O/C0A8YF2/33y2P4B9FEC+y/m+4Hy2P9HVF0AEWxe+43y2P6Z9FECP7Pk+YnW2P1PIC0B/Ll0/ZYy4P+AgA0DjGo8/ujwGwJT/FkCGf0k+4TwGQJT/FkCYf0k+vF+JvF9oCkDOE1C/UKyYvCWNEkAp5PS+y8aPvC5BFUClGRi+IU+cvDyIEkCRzvQ+OOS2v16oF0A2IEo+g6CIvE5gCkDubFA/jrlevB4lA0CqRIc/gvVjvI1VA0Bak4i/4ny2P12oF0A0IEo+sT6RvKwQFUAPqkk+RtXov2e/C0BGYF2/hFIGwKQXEUAQuTY/hFIGwIIXEUCPqDa/hFIGQKMXEUASuTY/hFIGQIMXEUCNqDa/SdXov1PIC0B/Ll0/79nov6Z9FECR7Pk+8Nnov9LVF0AFWxe+79nov4F9FEDAy/m+p6pHv2W/C0BCYF2/vLxGP2O/C0A9YF2/c+rpv60mA0BlEI+/hK1Hv4B9FEDAy/m+Z8dGP4B9FEC+y/m+3+q2v2uhEEAKBDW/hK1Hv9LVF0AEWxe+aMdGP9HVF0AEWxe+ha1Hv6Z9FECR7Pk+a8dGP6Z9FECQ7Pk+qapHv1TIC0B/Ll0/wrxGP1PIC0B/Ll0/4Oq2v+WkEEBa+zQ/JXOFv/JtAECysY0/9XSFP/JtAECzsY0/4oVKv9EmA0BtEI+/WWFKP9AmA0BrEI+/durpvycpA0DQD48/5IVKv00pA0DZD48/WmFKP00pA0DZD48/9nSFP5pyAEDPmY2/LHOFv5pyAEDPmY2/1dzpP6omA0BiEI+/mH7oP2K/C0A6YF2/HYboP4F9FEC9y/m+YYm2P2mhEEAFBDW/H4boP9LVF0AEWxe+IYboP6Z9FECP7Pk+n37oP1PIC0B/Ll0/ZYm2P+SkEEBZ+zQ/1dzpPycpA0DQD48/IYboP12oF0AzIEo+8Nnov16oF0A2IEo+1NiovAfcD0Bjby6/ha1Hv16oF0A3IEo+asdGP12oF0A1IEo+AjuyvC7cD0BYii4/qpLoP+SkEEBZ+zQ/pJLoP2ihEEAEBDW/suHov2uhEEAKBDW/s+Hov+WkEEBa+zQ/LNlGP2mhEEAGBDW/S7JHv2uhEEAJBDW/SrJHv+WkEEBZ+zQ/MtlGP+WkEEBZ+zQ/b3OFvwSrBkBLzFo/bnOFv9x0EkAf0vQ+e3OFv8d0EkD+xPS+f3OFvzSuBkBzqlq/enOFv2XaDUBSUQg/fHOFv7jaDUCqPgi/fHOFv+e1D0DGMi2/e3OFvzu1D0C7QS0/qvEFwBt6DkA13gc/rPEFwBl6DkDEzAe/lDCSPHpiCkCUCVA/YDmhPHd6EkALFvU+8KWSPPYVFUCZ+xW+akmlPJ50EkAZ5PS+o1uRPPtlCkBsB1C/ZS5vPGtDA0DzFYk/cmtpPIAtA0CDQoe/85gXPIPcDUDoXgg/VCeRPHTrFEADn0k+j5gXPNbcDUA/TAi/7PcJvHTYDUDYRAg/WfYJvMrYDUA6Mgi/HWPGPFq2D0DaQi0/t5vTPLe0D0D7MS2/mXWFPwWrBkBMzFo/lXWFP9x0EkAf0vQ+lHWFP8Z0EkD/xPS+mXWFPzSuBkB0qlq/lXWFP2baDUBTUQg/lHWFP7jaDUCrPgi/lXWFP+i1D0DGMi2/lXWFPzy1D0C8QS0/t/IFQBt6DkC3zAe/uPIFQBl6DkBB3gc/Ap5uvwUTyD6PXSa+I1OtvwUTyD4tPkK+BqBuvwUTyD71PKS+PFWtPwUTyD4tPkK+NaJuPwUTyD6PXSa+OKRuPwUTyD71PKS+iGIGOAUTyD4ESCa+Z14GOAUTyD6ha6S+hGmovwUTyD6f26O+nmuoPwQTyD6f26O+zRsCvwUTyD5nTSa+ACACPwUTyD5nTSa+mxwCvwUTyD72X6S+ziACPwUTyD72X6S+7AKSvwkw4j5zsQG+k/eXvwUTyD4sIaS+BLKRPxIN4z7CMv+9rPmXPwQTyD4sIaS+QwyTP5kBTj+2MZS9VFWTv1LFTT+aQZa9dsyFvyseiT0vUhm97aqFvwAAAAB2IQC9+TmFv/0YTzdYLQY979yKv86UCj6DM4g9wdOFv6Otuz8hghi9hHOFv5473D9A1Bq9hHOFv2NJ3D8iNhA9C/OPv/P7vj/DJ7o9U3CHvzuqXj9CoDE9EdSFv2QHmT9k6Ri99miJvzgyCj8yFUU9a3CHv4T8lz/4gDE9g3OFv6xi9D/0sYC/g3OFv1kx5z++n+u+g3OFvzON8D8KmFO/g3OFv6ti9D+7uoA/g3OFv1gx5z/bwus+g3OFvzON8D+YqVM/SUCMPws8Cz4vjIo9fYyFP3RQTjeSsQk9q2CFP2+ktjRfD/q83EqFP3COjD0txRW9O9CRP68Gvz+g4rs9nXWFP5473D8i7Rs9nXWFP2NJ3D8/HQ+9nXWFP6Otuz9QOBG93Z2HP6amXj/nDjo9EmaJP7QfCj+zoE093Z2HP8/vlz8f7jk9nnWFP2UHmT+nmhG9nXWFP6xi9D+7uoA/nXWFP1kx5z/bwus+nXWFPzON8D+YqVM/nXWFP6xi9D/0sYC/nXWFP1gx5z++n+u+nXWFPzON8D8KmFO/E43NvbSWuj/0Oo090+zdvbsfvT/c1hG8s1jAPU0Duz8xBJE9LgzMPS4lvT8E0xW8V7Dmv1m2WD5ynvC+sLDmv+FWAj+XlkG/pbDmvyctXj5zYT6/qrDmv8IlvT/6wD6/V7Dmvwbuvz/p4vC+tNHjv0R4vT95XaU98K/mv49OwD91Wve9+cTjv49zXT6TOaU9Sk/kv4exBD96Pac97a/mv+7LVj4w+ve9lLDmv5q+Wz8KnkG/llvkv2y9Wz8c3ac9lLDmv6IMjj+1nEG/CFvkvxhYjT8S1Kc9NK+HPa1saz6fOM49fORav+mZcD58ys49qZ5aP2jwbj7aOM49mhYLv2ThYD6Zlck9Dmy9v1fPWT4VOM49BuS/P13FWT6KNc49C4tbvy+Buz9evc49Z0dbP1W6uz/xOM49qxYLv8mcvz+Ylck9cq69vzACwD8fOM49+QnAP1sDwD+fNc49VLDmvxKvAT/SiN29VLDmvxOvAT94s/m+VLDmv3+oWz/SiN29VLDmv3+oWz94s/m+VbDmv8qTjT/SiN29VLDmv8qTjT94s/m+zRsNvUuwBj/eOc49b4WcvTctcz7dOc49FV8FvT7YWz/eOc49TCDKv4XgAT/fOc49nC1jvyjjBj/eOc49AyxjP7PaBj/eOc49KSjHP4XgAT/fOc49TCDKv9S5Wz/fOc49KSjHP9S5Wz/fOc49dahjP+LOWz/eOc49pKtjvwPbWz/eOc49NAUGvTJJkj/eOc49TSDKv8KPjT/fOc49KSjHP8KPjT/fOc49rKtjv+F+kj/eOc49bKhjP9B4kj/eOc49SQACPcjdWz/eOc49UaUCPY+0kj/eOc496BINPZUXBz/eOc49","i":"HQAbAAIAHQACAAcAAwAbAB0AAwAdAAgAEQAhABwAEQAcAAUAHAAhACUAHAAlAAYABAAaAB4ABAAeAAkAJgABAAoAJgAKACcAHgAaACYAHgAmACcABQAcAB8ABQAfAAwAHwAcAAYAHwAGAA0AHwAjABUAHwAVAAwAJAAjAB8AJAAfAA0AIgAgABAAIgAQABIAEwAPACgAEwAoACkAKAAgACIAKAAiACkAAgAAAAsAAgALAAcAAAAEAAkAAAAJAAsAAQAWABcAAQAXAAoAFwAWAAUAFwAFAAwAEQAWAAEABQAWABEAFwAVAAoAFQAXAAwAEgAQAA4AEgAOABQADgADAAgADgAIABQADQAGABgADQAYABkAGQAYAA8AGQAPABMAGAAGACUAGAAlAA8AJAANABkAJAAZABMAKgAsABoAKgAaAAQAGgAsAC4AGgAuACYALgARAAEALgABACYAHgAtACsAHgArAAkACgAVAC8ACgAvACcALwAtAB4ALwAeACcAIQARABUAIQAVACMAJQAhACMAJQAjACQAFQARAC4AFQAuAC8ALgAsAC0ALgAtAC8ALQAsACoALQAqACsABwACABsABwAbAB0AHQAbAAMAHQADAAgAKAAPABMAKAATACkAIgAgACgAIgAoACkAEAAgACIAEAAiABIAKwAqAAIAKwACAAcAAgAqAAQAAgAEAAAACgABABYACgAWABcACQArAAcACQAHAAsACAADAA4ACAAOABQADgAQABIADgASABQAGAAPABMAGAATABkADwAlACQADwAkABMAAQARABYAFgARAAUABgAlAA8ABgAPABgAEwAkAA0AEwANABkAMQAgACgAMQAoADQAKAAPACUAKAAlADQAEAAgADEAEAAxADAAMAAyABsAMAAbAAMAMgAqAAIAMgACABsADgAQADAADgAwAAMAMQAzADIAMQAyADAAJQAhADUAJQA1ADQANQAzADEANQAxADQAIQARAC4AIQAuADUALgAsADMALgAzADUAMwAsACoAMwAqADIANgASABQANgAUAAgAOAA5ADcAOAA3ADYAKwAtADkAKwA5ADgALwAVACMALwAjADsAOQAtAC8AOQAvADsANwA5ADsANwA7ADoAOwAjACQAOwAkADoANwAiABIANwASADYAJAATACkAJAApADoAKQAiADcAKQA3ADoAHQA4ADYAHQA2AAgABwArADgABwA4AB0ACAADABsACAAbAB0AGwACAAcAGwAHAB0APAAIAD0APQAIADwAPAAIAB0ABwAdADwAPAAdAAcACAA8AB0AjABYAIsAjACLAJQAiwBGAGkAiwBpAJQAaQBHAIoAaQCKAJQAigBXAIwAigCMAJQAZABXAIoAZACKAI4AigBHAFsAigBbAI4AiQBWAGQAiQBkAI4AWwBIAIkAWwCJAI4AhwBVAFYAhwBWAIkASABJAIcASACHAIkAhgBUAIgAhgCIAJUAiABVAIcAiACHAJUAhwBJAGoAhwBqAJUAagBKAIYAagCGAJUARQBGAIsARQCLAI0AiwBYAFkAiwBZAI0AdABMAGYAdABmAJYAZgBDAGgAZgBoAJYAaABCAG4AaABuAJYAbgBNAHQAbgB0AJYATgBNAG4ATgBuAG0AbgBCAEEAbgBBAG0AbABPAGAAbABgAI8AWgBAAGwAWgBsAI8AYABOAG0AYABtAI8AbQBBAFoAbQBaAI8AawBQAHsAawB7AJcAewBPAGwAewBsAJcAbABAAGcAbABnAJcAZwA/AGsAZwBrAJcAUgBQAGsAUgBrAIAAawA/AD4AawA+AIAARABDAGYARABmAHEAZgBMAFEAZgBRAHEAUwBUAIYAUwCGAIUAhgBKAEsAhgBLAIUAhQBLAIMAhQCDAH8AgwBjAH8AfwBTAIUAhABEAHEAhABxAH4AcQBRAH4AYwCEAH4AYwBcAHAAYwBwAH8AcABUAFMAcABTAH8AUQBMAG8AUQBvAH4AbwBcAGMAbwBjAH4AiABUAHAAiABwAJgAcABcAJAAcACQAJgAkABdAHMAkABzAJgAcwBVAIgAcwCIAJgAbwBMAHQAbwB0AJkAdABNAHIAdAByAJkAcgBdAJAAcgCQAJkAkABcAG8AkABvAJkAVgBVAHMAVgBzAHYAcwBdAF4AcwBeAHYAcgBNAE4AcgBOAHUAXgBdAHIAXgByAHUAYABPAHcAYAB3AJEAdwBfAGUAdwBlAJEAeABXAGQAeABkAJIAZQBfAHgAZQB4AJIAZABWAHYAZAB2AJIAdgBeAGUAdgBlAJIAdQBOAGAAdQBgAJEAZQBeAHUAZQB1AJEAewBQAHkAewB5AJoAeQBhAJMAeQCTAJoAkwBfAHcAkwB3AJoAdwBPAHsAdwB7AJoAegBYAIwAegCMAJsAjABXAHgAjAB4AJsAeABfAJMAeACTAJsAkwBhAHoAkwB6AJsAYgBhAHkAYgB5AIEAeQBQAFIAeQBSAIEAWQBYAHoAWQB6AIIAegBhAGIAegBiAIIAgAA+AHwAgAB8AIEAfABiAIEAgQBSAIAAfQBFAI0AfQCNAIIAjQBZAIIAYgB9AIIAkwBfAHgAkwB4AJsAeABXAIwAeACMAJsAewBPAHcAewB3AJoAdwBfAJMAdwCTAJoAYABOAHUAYAB1AJEAdQBeAGUAdQBlAJEAdgBWAGQAdgBkAJIAZQBeAHYAZQB2AJIAZABXAHgAZAB4AJIAeABfAGUAeABlAJIAdwBPAGAAdwBgAJEAZQBfAHcAZQB3AJEATgBNAHIATgByAHUAcgBdAF4AcgBeAHUAcwBVAFYAcwBWAHYAXgBdAHMAXgBzAHYAkABdAHIAkAByAJkAcgBNAHQAcgB0AJkAiABVAHMAiABzAJgAcwBdAJAAcwCQAJgAjQBFAH0AjQB9AIIAfQBiAIIAggBZAI0AfAA+AIAAfACAAIEAgABSAIEAYgB8AIEAYwBcAG8AYwBvAH4AbwBMAFEAbwBRAH4AUwBUAHAAUwBwAH8AcABcAGMAcABjAH8AVACIAJgAVACYAHAAmACQAFwAmABcAHAAmQB0AEwAmQBMAG8AXACQAJkAXACZAG8AZwBAAGwAZwBsAJcAbABPAHsAbAB7AJcAbQBOAGAAbQBgAI8AWgBBAG0AWgBtAI8AYABPAGwAYABsAI8AbABAAFoAbABaAI8AbgBNAE4AbgBOAG0AQQBCAG4AQQBuAG0AdABNAG4AdABuAJYAbgBCAGgAbgBoAJYAUQBMAGYAUQBmAHEAZgBDAEQAZgBEAHEATAB0AJYATACWAGYAlgBoAEMAlgBDAGYAcQBEAIQAcQCEAH4AhABjAH4AfgBRAHEAgwBLAIUAgwCFAH8AhQBTAH8AYwCDAH8AlwB7AFAAlwBQAGsAPwBnAJcAPwCXAGsAPgA/AGsAPgBrAIAAawBQAFIAawBSAIAAUgBQAHkAUgB5AIEAeQBhAGIAeQBiAIEAUAB7AJoAUACaAHkAmgCTAGEAmgBhAHkAmwCMAFgAmwBYAHoAYQCTAJsAYQCbAHoAYgBhAHoAYgB6AIIAegBYAFkAegBZAIIASwBKAIYASwCGAIUAhgBUAFMAhgBTAIUAlQCIAFQAlQBUAIYASgBqAJUASgCVAIYAagBJAIcAagCHAJUAhwBVAIgAhwCIAJUAVgBVAIcAVgCHAIkAhwBJAEgAhwBIAIkAZABWAIkAZACJAI4AiQBIAFsAiQBbAI4AigBXAGQAigBkAI4AWwBHAIoAWwCKAI4AjABXAIoAjACKAJQAigBHAGkAigBpAJQAWQBYAIsAWQCLAI0AiwBGAEUAiwBFAI0AWACMAJQAWACUAIsAlABpAEYAlABGAIsAnACgAJ0AngChAJ8AnQCgAJwAnwChAJ4AngCfAKIAnACdAKMAnQCcAKMAnwCeAKIAQABnAD8ApABAAD8AQwBCAKUAaABCAEMAQACkAD8AQAA/AGcAQwBCAGgAQwClAEIAYQCwAF8AXQCxAFwApwCtAKYAqgCvAKkApwBfALAApwCwAK0ArQCwAGEArQBhAKYArgCoAF4ArgBeAGUAXwCuAGUArgBfAKcAqQBdAKgAqABdAF4AXACxAK8AXACvAKoAsQBdAKkAsQCpAK8ApgBhAGIApgBiAKsAYwBcAKoAYwCqAKwArACqAFwArABcAGMAqQBdAJAAqQCQALMAkABcAKoAkACqALMAXgBdAKkAXgCpAKgArgCnAF8ArgBfAGUAXgCoAK4AXgCuAGUApgBhALIAXwCnALIAXwCyAJMAsgBhAJMAYgBhAKYAYgCmAKsAXQBcAJAAYQBfAJMApwCmALIAqgCpALMAtAC4ALUAtgC5ALcAtQC4ALQAtwC5ALYAtgC3ALoAtAC1ALsAtQC0ALsAtwC2ALoArABjAH4AfwBjAKwAfgCsAGMAYwCsAH8AfwCsAGMAYwCsAH4AfgBjAKwArABjAH8ASQBqAEoAvABJAEoARgBHAL0AaQBHAEYASQC8AEoASQBKAGoARgBHAGkARgC9AEcAgQCrAGIAYgCrAIIAggBiAKsAqwBiAIEAgQBiAKsAqwBiAIIAxADFAMsAxADLAMkAywDDAMIAywDCAMkAvgDAAMoAvgDKAMgAygDFAMQAygDEAMgAxADFAMoAxADKAMgAygDAAL4AygC+AMgAwgDDAMsAwgDLAMkAywDFAMQAywDEAMkAwADMAM0AzAC/AM0AvwDGAM0AzADAAL4AzwDHAMEAwQDOAM8AzgDDAM8AwgDDAM4AwwDOAM8AzgDBAM8AwQDHAM8AzgDDAMIAzQDGAL8AvwDMAM0AzADAAM0AvgDAAMwA0QDaAN0A0QDdANsA3QDZANYA3QDWANsA0gDVANwA0gDcAMwA3ADaANEA3ADRAMwA2gDRANsA2gDbAN0A2wDWANkA2wDZAN0A1QDSAMwA1QDMANwAzADRANoAzADaANwA0wDUANUA0wDVANIA1ADTANIA1ADSANUA1gDZANgA1gDYANcA2QDWANgA2ADWANcA4ACEAN4A3gCEAOAA4ACEAJ8A3wDgAJ8AhADgAJ8A4ADfAJ8A4wB8AOEA4QB8AOMA4wB8AJwA4gDjAJwAfADjAJwA4wDiAJwA7ADQAO8A7ADvAO4A7wDrAOgA7wDoAO4A5ADnAM4A5ADOAO0AzgDQAOwAzgDsAO0A7ADQAM4A7ADOAO0AzgDnAOQAzgDkAO0A6ADrAO8A6ADvAO4A7wDQAOwA7wDsAO4A5QDmAOcA5QDnAOQA5gDlAOQA5gDkAOcA6ADrAOoA6ADqAOkA6gDrAOgA6gDoAOkA8gB9APAA8AB9APIA8gB9ALQA8QDyALQAfQDyALQA8gDxALQA9QCDAPMA8wCDAPUA9QCDALcA9AD1ALcAgwD1ALcA9QD0ALcA+QD4APYA+QD2APcA+QD3APYA+QD2APgACAELAQkBCwHVAAkB1QALAQkBCwEIAQkB2QAQAQ4BEAH4AA4B+AAQAQ4BEAHZAA4B/QD+ABgB/QAYAQYBGAEWAQQBGAEEAQYBBAEWARQBBAEUAfsAAwETAQIBAwECAQEB+gAUARMB+gATAQMB+wAUAfoA+wD6APwAEwEVAQUBEwEFAQIBFwEAAf8AFwH/AAcBBQEVARcBBQEXAQcBFQEWARgBFQEYARcBGAH+AAABGAEAARcBFAEWARUBFAEVARMB+gAUAfsA+gD7APwABQEVARMBBQETAQIB/wAAARcB/wAXAQcBFwEVAQUBFwEFAQcBFQEWARQBFQEUARMBAAH+ABgBAAEYARcBGAEWARUBGAEVARcBFAEWAQQBFAEEAfsAGAH+AP0AGAH9AAYBBAEWARgBBAEYAQYBAgETAQMBAgEDAQEBEwEUAfoAEwH6AAMBEQHZAN0AEQHdACUB3QDaACAB3QAgASUBIAEFAQcBIAEHASUBBwH/ABEBBwERASUBAgEFASABAgEgARwBIAHaANwAIAHcABwB/wARAdkA/wDZABEB1QDcAB0B1QAdAQkBHQEZARoBHQEaAQkBCQEMAdUAHgHtAOQAHgHkAAoBGgEZAR4BGgEeAQoBDQEUAAoBCgHkAA0BCQEBAQwBHAHcANUAHAHVAAwB1QAMAQEB1QABAQwBAQECARwBAQEcAQwB7QDsACEB7QAhAR8BIQEiABIAIQESAB8B7gDoABIB7gASASYBEgETACkAEgEpACYBKQAiACEBKQAhASYBIQHsAO4AIQHuACYB2QARAQ4BEQH/AA4BDwETABIBEgHoAA8B5ADtAB8B5AAfAQ0BHwESABQAHwEUAA0BGQEbASIBGQEiAR4BIgHsAO0AIgHtAB4B3ADaACMB3AAjAR0BIwEbARkBIwEZAR0B3QDZAA4B3QAOAScBDgH2ACQBDgEkAScBJAEbASMBJAEjAScBIwHaAN0AIwHdACcBDwHoAO4ADwHuACgB7gDsACIB7gAiASgBIgEbASQBIgEkASgBJAH2AA8BJAEPASgB1QDcABwB1QAcAQwBHAECAQEBHAEBAQwBAQEMAdUAAQHVAAwB2QARAf8A2QD/ABEBGQEbASMBGQEjAR0BIwHaANwAIwHcAB0B7QDsACIB7QAiAR4BIgEbARkBIgEZAR4B7gDoAA8B7gAPASgBDwH2ACQBDwEkASgBJAEbASIBJAEiASgBIgHsAO4AIgHuACgBDgHZAN0ADgHdACcB3QDaACMB3QAjAScBIwEbASQBIwEkAScBJAH2AA4BJAEOAScBDgERAdkAEgETAA8BDwHoABIBDgH/ABEB3ADaACAB3AAgARwBIAEFAQIBIAECARwB3QDZABEB3QARASUBEQH/AAcBEQEHASUBBwEFASABBwEgASUBIAHaAN0AIAHdACUBHwHtAOQAHwHkAA0BFAASAB8BFAAfAQ0BEgAiACEBEgAhAR8BIQHsAO0AIQHtAB8BEgHoAO4AEgHuACYB7gDsACEB7gAhASYBIQEiACkAIQEpACYBKQATABIBKQASASYB5ADtAB4B5AAeAQoBHgEZARoBHgEaAQoBHQHcANUAHQHVAAkB1QAMAQkBGgEZAR0BGgEdAQkBDAEBAQkBCgEUAA0BDQHkAAoBGwEpASsBGwErARkBKwEIARoBKwEaARkB9gD4ACoB9gAqASQBKgEpARsBKgEbASQBGwEpASoBGwEqASQBKgH4APYAKgH2ACQBGgEIASsBGgErARkBKwEpARsBKwEbARkB"};
/*@XINLINE:models_trains*/
/*@XINLINE:models_cars_heli*/
const MODEL_FLIP={};
const carGeoCache={};
// P5: модели катера и корабля были упрощены так, что у 26% (катер) и 50% (корабль) треугольников обмотка (winding) перевёрнута:
// computeVertexNormals() даёт им нормали ВНУТРЬ, освещение инвертируется -> борта «проваливаются», палуба выглядит перевёрнутой.
// Здесь грани разворачиваются наружу относительно осевой точки корпуса на той же станции по длине, затем считаются сглаженные нормали.
// P5: РЫЧАГ ОРИЕНТАЦИИ. Если на вашем устройстве катер/корабль всё ещё показан «на боку» или вверх дном, задайте поворот модели в радианах
// [вокруг X, вокруг Y, вокруг Z], например катер лежит на правом борту -> [0,0,Math.PI/2] или [0,0,-Math.PI/2]; вверх дном -> [Math.PI,0,0].
const WATER_MODEL_ROT={boat:[0,0,0],boatLow:[0,0,0],ship:[0,0,0],shipLow:[0,0,0]};
function fixWaterMesh(pos,col,creaseDeg){
    const nT=Math.floor(pos.length/9), P=new Float32Array(nT*9); P.set(pos.subarray?pos.subarray(0,nT*9):pos.slice(0,nT*9));
    const C=col?new Float32Array(nT*9):null; if(C) C.set(col.subarray(0,nT*9));
    let minZ=1e9,maxZ=-1e9; for(let i=2;i<nT*9;i+=3){ const z=P[i]; if(z<minZ)minZ=z; if(z>maxZ)maxZ=z; }
    const L=Math.max(1e-6,maxZ-minZ), BINS=48, bz=(z)=>Math.max(0,Math.min(BINS-1,Math.floor((z-minZ)/L*BINS)));
    const bx0=new Array(BINS).fill(1e9), bx1=new Array(BINS).fill(-1e9), bys=[]; for(let b=0;b<BINS;b++) bys.push([]);
    for(let i=0;i<nT*9;i+=3){ const b=bz(P[i+2]); if(P[i]<bx0[b])bx0[b]=P[i]; if(P[i]>bx1[b])bx1[b]=P[i]; bys[b].push(P[i+1]); }
    const xc=new Float32Array(BINS), yc=new Float32Array(BINS);
    for(let b=0;b<BINS;b++){ const ys=bys[b]; if(!ys.length){ xc[b]=0; yc[b]=0; continue; } ys.sort((p,q)=>p-q);
        const y0=ys[0], y90=ys[Math.floor((ys.length-1)*0.9)]; xc[b]=(bx0[b]+bx1[b])/2; yc[b]=y0+0.5*(y90-y0); }
    for(let t=0;t<nT;t++){
        const o=t*9; const ax=P[o],ay=P[o+1],az=P[o+2],bx=P[o+3],by=P[o+4],bz2=P[o+5],cx=P[o+6],cy=P[o+7],cz=P[o+8];
        const mx=(ax+bx+cx)/3, my=(ay+by+cy)/3, mz=(az+bz2+cz)/3, b=bz(mz);
        const zr=Math.max(minZ+0.2*L,Math.min(maxZ-0.2*L,mz));
        const ox=mx-xc[b], oy=my-yc[b], oz=mz-zr;
        const ux=bx-ax,uy=by-ay,uz=bz2-az, vx=cx-ax,vy=cy-ay,vz=cz-az;
        const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
        if(nx*ox+ny*oy+nz*oz<0){            // меняем местами вершины 2 и 3 (и их цвета)
            for(let k=0;k<3;k++){ let tmp=P[o+3+k]; P[o+3+k]=P[o+6+k]; P[o+6+k]=tmp; if(C){ tmp=C[o+3+k]; C[o+3+k]=C[o+6+k]; C[o+6+k]=tmp; } }
        }
    }
    // сглаженные нормали с порогом угла (creaseDeg): усредняем нормали соседних граней, лежащих в пределах угла
    const cosT=Math.cos((creaseDeg||50)*Math.PI/180), FN=new Float32Array(nT*3), UN=new Float32Array(nT*3);
    for(let t=0;t<nT;t++){ const o=t*9;
        const ux=P[o+3]-P[o],uy=P[o+4]-P[o+1],uz=P[o+5]-P[o+2], vx=P[o+6]-P[o],vy=P[o+7]-P[o+1],vz=P[o+8]-P[o+2];
        const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx, l=Math.hypot(nx,ny,nz)||1;
        FN[t*3]=nx;FN[t*3+1]=ny;FN[t*3+2]=nz; UN[t*3]=nx/l;UN[t*3+1]=ny/l;UN[t*3+2]=nz/l; }
    const map=new Map(); const key=(i)=>Math.round(P[i]*50)+','+Math.round(P[i+1]*50)+','+Math.round(P[i+2]*50);
    for(let t=0;t<nT;t++) for(let k=0;k<3;k++){ const kk=key(t*9+k*3); let a=map.get(kk); if(!a){ a=[]; map.set(kk,a); } if(a.indexOf(t)<0) a.push(t); }
    const N=new Float32Array(nT*9);
    for(let t=0;t<nT;t++) for(let k=0;k<3;k++){
        const a=map.get(key(t*9+k*3)); let sx=0,sy=0,sz=0;
        for(const f of a){ if(UN[f*3]*UN[t*3]+UN[f*3+1]*UN[t*3+1]+UN[f*3+2]*UN[t*3+2]>=cosT){ sx+=FN[f*3]; sy+=FN[f*3+1]; sz+=FN[f*3+2]; } }
        const l=Math.hypot(sx,sy,sz)||1; const o=t*9+k*3; N[o]=sx/l; N[o+1]=sy/l; N[o+2]=sz/l;
    }
    return {pos:P,col:C,nor:N};
}
function carGeos(name){
    if(carGeoCache[name]) return carGeoCache[name];
    const c=MODELS.cars[name];
    const pg=new THREE.BufferGeometry();
    const _wm=(name==='boat'||name==='boatLow'||name==='ship'||name==='shipLow'); // P5
    if(_wm){ const _f=fixWaterMesh(b64F32(c.paint),null,50); pg.setAttribute('position',new THREE.Float32BufferAttribute(_f.pos,3)); pg.setAttribute('normal',new THREE.Float32BufferAttribute(_f.nor,3));
        try{ const _r=WATER_MODEL_ROT[name]; if(_r&&(_r[0]||_r[1]||_r[2])){ if(_r[0]) pg.rotateX(_r[0]); if(_r[1]) pg.rotateY(_r[1]); if(_r[2]) pg.rotateZ(_r[2]); } }catch(e){} }
    else{ pg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(c.paint),3));
    pg.computeVertexNormals(); }
    const dg=new THREE.BufferGeometry();
    dg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(c.dark),3));
    const _dc=b64F32(c.darkCol||c.darkColU);const _dp=b64F32(c.dark);dg.setAttribute('position',new THREE.Float32BufferAttribute(_dp,3));let _col=_dc;if(c.darkColU&&_dc.length<9){_col=new Float32Array((_dp.length/3)*3);for(let _i=0;_i<_col.length;_i+=3){_col[_i]=_dc[0];_col[_i+1]=_dc[1];_col[_i+2]=_dc[2];}}if(_wm){ const _f2=fixWaterMesh(_dp,_col,50); dg.setAttribute('position',new THREE.Float32BufferAttribute(_f2.pos,3)); dg.setAttribute('color',new THREE.Float32BufferAttribute(_f2.col,3)); dg.setAttribute('normal',new THREE.Float32BufferAttribute(_f2.nor,3));
        try{ const _r=WATER_MODEL_ROT[name]; if(_r&&(_r[0]||_r[1]||_r[2])){ if(_r[0]) dg.rotateX(_r[0]); if(_r[1]) dg.rotateY(_r[1]); if(_r[2]) dg.rotateZ(_r[2]); } }catch(e){} } // P5
    else{ dg.setAttribute('color',new THREE.Float32BufferAttribute(_col,3));/*v104*/
    dg.computeVertexNormals(); }
    pg.userData.shared=true; dg.userData.shared=true;
    const g={paint:pg,dark:dg};
    carGeoCache[name]=g; return g;
}
const detailDarkMat=new THREE.MeshLambertMaterial({vertexColors:true});const rotorMat=new THREE.MeshLambertMaterial({color:0x15181d,side:THREE.DoubleSide});/*v107*//*v114*/const waterDarkMat=new THREE.MeshLambertMaterial({vertexColors:true,side:THREE.DoubleSide});/*v111*/
function buildDetailCarMeshes(name,paintHex){
    const g=carGeos(name);
    const _wWater=(name==='boat'||name==='boatLow'||name==='ship'||name==='shipLow');
    const _wDS=(name==='ship'||name==='shipLow')?0.35:0.67;
    const pm=new THREE.Mesh(g.paint,new THREE.MeshLambertMaterial({color:paintHex,side:_wWater?THREE.DoubleSide:THREE.FrontSide}));/*v111*/
    pm.userData.paint=true;
    const dm=new THREE.Mesh(g.dark,_wWater?waterDarkMat:detailDarkMat);
    pm.scale.setScalar(_wDS); dm.scale.setScalar(_wDS);
    try{ if(_wWater&&(name==='ship'||name==='shipLow')){ const _wg=shipWinGeo(); if(_wg){ const _wm=new THREE.Mesh(_wg,shipWinMat()); _wm.userData.detail=true; pm.add(_wm); } } }catch(e){}/*v158*/
    pm.userData.detail=true; dm.userData.detail=true;
    return [pm,dm];
}
function isBodyMesh(o){ return o.isMesh&&(o.geometry===carBodyGeo||o.geometry===carDarkGeo||(o.userData&&(o.userData.detail||o.userData.ped))); }
function swapCarVisual(group,useDetail,modelName,paintHex){
    try{
        for(const ch of [...group.children]){ if(isBodyMesh(ch)) group.remove(ch); } for(const ch of [...group.children]){ if(ch.userData&&(ch.userData.runner||ch.userData.ride)) group.remove(ch); }/*v201*//*v216*/
        if(modelName&&typeof isPedModel==='function'&&isPedModel(modelName)){ try{ group.add(buildPedMesh(modelName)); try{ if(typeof buildRideMesh==='function'){ var _rm=buildRideMesh(modelName,paintHex); if(_rm) group.add(_rm); } }catch(e){} }catch(e){} return; }/*v177*/
        if(modelName&&typeof buildRideMesh==='function'){ try{ var _rm0=buildRideMesh(modelName,paintHex); if(_rm0){ group.add(_rm0); if(modelName!=='cessna'&&modelName!=='boeing'&&modelName!=='yacht'){ try{ group.add(buildPedMesh(modelName)); }catch(e){} }/*v225*/ return; } }catch(e){} }/*v214*/
        if((modelName==='boat'||modelName==='boatLow'||modelName==='cabinboat'||modelName==='yacht')&&typeof buildPedMesh==='function'){ try{ if(typeof playerCar!=='undefined'&&group===playerCar){ group.add(buildPedMesh((modelName==='cabinboat'||modelName==='yacht')?modelName:'boat')); } }catch(e){} }/*v281 driver in cabinboat/yacht too*//*v223*/ /*v161 heli stays heli on all qualities*/if(modelName==='boat'&&!useDetail&&MODELS.cars.boatLow) modelName='boatLow';if(modelName==='ship'&&!useDetail&&MODELS.cars.shipLow) modelName='shipLow';/*v104*/ // v102: упрощенный вертолет
        if((modelName==='heli'||modelName==='heliLow')&&MODELS.cars[modelName]&&MODELS.cars[modelName].rotor){ // v103: винт отдельно
            try{
                const _rc=MODELS.cars[modelName];
                if(!carGeoCache[modelName+'R']){
                    const _rg=new THREE.BufferGeometry();
                    _rg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(_rc.rotor),3));
                    _rg.computeVertexNormals(); _rg.userData.shared=true;
                    carGeoCache[modelName+'R']={rotor:_rg};
                }
                const rm=new THREE.Mesh(carGeoCache[modelName+'R'].rotor,(typeof rotorMat!='undefined')?rotorMat:detailDarkMat);
                const _hb=_rc.hub||[0,0,0];
                rm.position.set(_hb[0]*0.67,_hb[1]*0.67,_hb[2]*0.67);
                rm.scale.setScalar(0.67);
                rm.userData.detail=true; rm.userData.rotor=true;
                group.add(rm);try{const _rr=(modelName==='heli')?4.9:2.8;/*v112*/const _bg=new THREE.CircleGeometry(_rr,20);_bg.rotateX(-Math.PI/2);const _bm=new THREE.MeshBasicMaterial({color:0x11141a,transparent:true,opacity:0.1,side:THREE.DoubleSide,depthWrite:false});const _bd=new THREE.Mesh(_bg,_bm);_bd.position.set(_hb[0]*0.67,_hb[1]*0.67+0.05,_hb[2]*0.67);_bd.scale.setScalar(0.67);_bd.userData.detail=true;_bd.userData.blur=true;group.add(_bd);}catch(e){}/*v107*/
            }catch(e){}
        }
        if((useDetail||modelName==='heli'||modelName==='heliLow'||modelName==='boatLow'||modelName==='shipLow')&&modelName&&modelName!=='old'&&MODELS.cars[modelName]){/*v105*/
            for(const m of buildDetailCarMeshes(modelName,paintHex)) group.add(m);
            if(modelName==='boat'||modelName==='boatLow'||modelName==='ship'||modelName==='shipLow'){group.rotation.x=0;group.rotation.z=0;}/*v156*/
        }else{
            group.add(new THREE.Mesh(carBodyGeo,new THREE.MeshLambertMaterial({color:paintHex})));
            group.add(new THREE.Mesh(carDarkGeo,carDarkMat));
        }
    }catch(e){}
}
function rebuildPlayerMesh(){
    try{
        let hex=window.__skinCur||0x1976d2;
        for(const ch of playerCar.children){ if(ch.isMesh&&(ch.geometry===carBodyGeo||(ch.userData&&ch.userData.paint))&&ch.material&&ch.material.color){ hex=ch.material.color.getHex(); break; } }
        const _mc=(SAVE.inv.curCar&&SAVE.inv.curCar!=='old')?SAVE.inv.curCar:'run';
        if(typeof isPedModel==='function'&&isPedModel(_mc)){ swapCarVisual(playerCar,false,_mc,hex); window.__skinCur=hex; return; }/*v177*/
        const useD=!!MODELS.cars[_mc];/*v161 player always detailed*/
        var _rm=false; try{ _rm=(_mc==='scoot30')||(_mc==='scoot50'&&typeof RIDE_VESPA!=='undefined')||(_mc==='bicyc40'&&typeof RIDE_BICYCLE!=='undefined')||(_mc==='cabinboat'&&typeof RIDE_DUCKY!=='undefined')||(_mc==='moto'&&typeof RIDE_MOTO!=='undefined')||(_mc==='yacht'&&typeof RIDE_FASTBOAT!=='undefined')||(_mc==='cessna'&&typeof RIDE_CESSNA!=='undefined')||(_mc==='boeing'&&typeof RIDE_BOEING!=='undefined'); }catch(e){}
        try{ if(_rm){ swapCarVisual(playerCar,true,_mc,hex); return; } }catch(e){}/*v215*/
        swapCarVisual(playerCar,!!useD,(useD?_mc:(MODELS.cars[_mc]?_mc:'old')),hex); // v103: heliLow вместо old
        window.__skinCur=hex;
    }catch(e){}
}
function applyCarDetail(){
    try{
        try{rebuildPlayerMesh();}catch(e){}
        for(const p2 of policeCars){ if(!p2||!p2.car) continue;
            for(const ch of p2.car.children){ if(ch.type==='Group') ch.scale.setScalar(detailedModels?0.45:0.671); } }
        const models=Object.keys(MODELS.cars).filter(n=>n!=='police'&&n!=='heli'&&n!=='heliLow'&&n!=='boat'&&n!=='boatLow'&&n!=='ship'&&n!=='shipLow')/*v104*/ // v102;
        for(const p of policeCars){
            if(!p||!p.car) continue;
            let hex=0xc62828;
            for(const ch of p.car.children){ if(ch.isMesh&&(ch.geometry===carBodyGeo||(ch.userData&&ch.userData.paint))&&ch.material&&ch.material.color){ hex=ch.material.color.getHex(); break; } }
            swapCarVisual(p.car,detailedModels,'police',hex);
        }
        for(const car of trafficCars){
            if(!car.userData.model) car.userData.model=models[(Math.random()*models.length)|0];
            let hex=0xf2f2f2;
            for(const ch of car.children){ if(ch.isMesh&&(ch.geometry===carBodyGeo||(ch.userData&&ch.userData.paint))&&ch.material&&ch.material.color){ hex=ch.material.color.getHex(); break; } }
            swapCarVisual(car,detailedModels,car.userData.model,hex);
        }
    }catch(e){}
}
var detailedModels=true;
function applyQualityDetail(){
    try{
        const want=(SAVE.settings.quality===undefined||SAVE.settings.quality===null)?true:SAVE.settings.quality>=2;
        if(window.__carDetailInit&&want===detailedModels) return;
        detailedModels=want;
        window.__carDetailInit=true;
        applyCarDetail();
        try{ buildDetailTrains(); applyTrainDetail(); }catch(e){} // v81
        try{
            const keys=[...loadedChunks.keys()];
            if(keys.length){
                for(const key of keys){ const cc=key.split(','); unloadChunk(parseInt(cc[0]),parseInt(cc[1])); }
                updateChunkStreaming(0,true);
            }
        }catch(e){}
    }catch(e){}
}
const treeGeoCache=[];
function treeGeo(i){
    if(treeGeoCache[i]) return treeGeoCache[i];
    const tr=MODELS.trees[i];
    const tg=new THREE.BufferGeometry();
    tg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(tr.trunk[0]),3));
    tg.setAttribute('normal',new THREE.Float32BufferAttribute(b64F32(tr.trunk[2]),3));
    tg.setIndex(Array.from(b64U32(tr.trunk[1])));
    const lg=new THREE.BufferGeometry();
    lg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(tr.leaf[0]),3));
    lg.setAttribute('normal',new THREE.Float32BufferAttribute(b64F32(tr.leaf[2]),3));
    lg.setIndex(Array.from(b64U32(tr.leaf[1])));
    const g={trunk:tg,leaf:lg};
    treeGeoCache[i]=g; return g;
}
function treeGeosReady(){ return typeof MODELS!=='undefined'&&MODELS.trees&&MODELS.trees.length>0; }
function buildDetailTrees(group,treeList,chunkKey,destructibles){
    const byV=new Map();
    for(const tp of treeList){
        const v=Math.abs((tp.x*13+tp.z*7)|0)%MODELS.trees.length;
        if(!byV.has(v)) byV.set(v,[]);
        byV.get(v).push(tp);
    }
    for(const entry of byV){
        const v=entry[0], arr=entry[1];
        const tg=treeGeo(v);
        const tIM=makeInstanced(tg.trunk,trunkMatShared,arr.length);
        const lIM=makeInstanced(tg.leaf,crownMatShared,arr.length*4);
        tIM.frustumCulled=false; lIM.frustumCulled=false;
        arr.forEach((tp,idx)=>{
            const bm=treeBaseMatrices(tp);
            const TK=[0.107,0.099,0.090,0.083,0.115,0.115,0.100,0.151,0.137,0.146][v]||0.1;
            try{ bm[0].scale(new THREE.Vector3(TK,TK,TK)); }catch(e){}
            tIM.setMatrixAt(idx,bm[0]);
            for(let k=0;k<4;k++){ lIM.setMatrixAt(idx*4+k,bm[0]); lIM.setColorAt(idx*4+k,tp.fol); }
            destructibles.push({kind:'tree',x:tp.x,z:tp.z,y:tp.y,radius:1.0,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{trunk:tIM,crown:lIM},iid:idx,tp});
        });
        tIM.instanceMatrix.needsUpdate=true; lIM.instanceMatrix.needsUpdate=true;
        if(lIM.instanceColor) lIM.instanceColor.needsUpdate=true;
        group.add(tIM); group.add(lIM);
    }
}
const _sg0=window.__startGame;
window.__startGame=function(){ try{audioInit();}catch(e){} try{ musicLevel(); }catch(e){}
    try{showToast(t('fsHint'),'good');}catch(e){}
    try{gameEnded=true;}catch(e){}
    try{
        const de=document.documentElement;
        if(de.requestFullscreen&&!document.fullscreenElement){ const r=de.requestFullscreen(); if(r&&r.catch)r.catch(()=>{}); }
        if(screen.orientation&&screen.orientation.lock){ try{ const lr=screen.orientation.lock('landscape'); if(lr&&lr.catch)lr.catch(()=>{}); }catch(e){} }
    }catch(e){}
    try{
        const de=document.documentElement;
        if(de.requestFullscreen&&!document.fullscreenElement){ const r=de.requestFullscreen(); if(r&&r.catch)r.catch(()=>{}); }
        if(screen.orientation&&screen.orientation.lock){ try{ const lr=screen.orientation.lock('landscape'); if(lr&&lr.catch)lr.catch(()=>{}); }catch(e){} }
    }catch(e){} try{hideSettings();}catch(e){} try{window.__hit10=false; stopCountdown();}catch(e){} try{statDistrict();}catch(e){} _sg0(); try{var _gd=null;try{_gd=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district')));}catch(e){}if(!(_gd&&_gd!=='@coord')&&typeof applyCoordSpawn==='function')applyCoordSpawn();}catch(e){} paused=false; /* P1: повторная посадка через 600 мс убрана */
    try{__spawnVerify();}catch(e){}
    try{writeSave();}catch(e){} }; /*v94*/

// ================= stats & achievements =================
function statTick(dt){
    if(paused||gameEnded) return;
    if(__cdOn){
        if(wanted<10){ stopCountdown(); }
        else { __cdLeft-=dt;
            try{ const el=document.getElementById('countdown'); if(el&&el.style.display!=='none'){ const s=Math.ceil(__cdLeft); if(el.textContent!=String(s)) el.textContent=String(s); } }catch(e){}
            if(__cdLeft<=0){ stopCountdown(); try{ if(typeof progDemoteAtPlayer==='function') progDemoteAtPlayer(true); }catch(e){} gameOver(t('license')); return; }
        }
    }
    try{
        const sp=Math.abs(playerSpeed||0);
        try{ const _cs=curStats(); _cs.dist+=sp*dt; if(sp>_cs.top) _cs.top=sp; _cs.time+=dt; if(typeof score!=='undefined'&&score>_cs.best) _cs.best=score; }catch(e){}
    }catch(e){}
}
function statDistrict(){
    try{
        const dn=localStorage.getItem('cc_district');
        const k=dn||'all';
        if(!curStats().distr.includes(k)){ curStats().distr.push(k); checkAch(); }
    }catch(e){}
}
function achCheckpoint(){
    try{
        curStats().cp++;
        if(curStats().cp%5===0){
            score+=500; showToast(t('bonus500'),'good');
            const locked=['gold','chrome','black'].filter(s=>!SAVE.inv.skins.includes(s));
            if(locked.length){
                const sk=locked[(Math.random()*locked.length)|0];
                SAVE.inv.skins.push(sk);
                showToast(t('newSkin')+t('skin_'+sk),'good');
                renderGarage();
            }
        }
        checkAch(); writeSave();
    }catch(e){}
}
function achLap(){ try{ curStats().laps++; checkAch(); writeSave(); }catch(e){} }
const ACH=[
 {id:'cp1',st:'cp',tg:1,skin:'red',nm:{uk:'Перша мітка',en:'First mark',ru:'Первая метка',fr:'Première marque',de:'Erste Markierung',es:'Primera marca',it:'Primo segno',zh:'首个标记',ja:'最初のマーク',ar:'أول علامة',hi:'पहला निशान'},ds:{uk:'Візьми перший чекпоінт',en:'Take the first checkpoint',ru:'Возьми первый чекпоинт',fr:'Prends le premier checkpoint',de:'Nimm den ersten Checkpoint',es:'Toma el primer checkpoint',it:'Prendi il primo checkpoint',zh:'拿下第一个检查点',ja:'最初のチェックポイントを取れ',ar:'خذ أول نقطة تفتيش',hi:'पहला चेकपॉइंट लो'}},
 {id:'cp25',st:'cp',tg:25,nm:{uk:"Кур'єр",en:'Courier',ru:'Курьер',fr:'Courrier',de:'Kurier',es:'Mensajero',it:'Corriere',zh:'快递员',ja:'配達人',ar:'ساعي',hi:'कूरियर'},ds:{uk:'25 чекпоінтів',en:'25 checkpoints',ru:'25 чекпоинтов',fr:'25 checkpoints',de:'25 Checkpoints',es:'25 checkpoints',it:'25 checkpoint',zh:'25个检查点',ja:'25チェックポイント',ar:'25 نقطة تفتيش',hi:'25 चेकपॉइंट'}},
 {id:'cp100',st:'cp',tg:100,nm:{uk:'Легенда доставки',en:'Delivery legend',ru:'Легенда доставки',fr:'Légende de livraison',de:'Lieferlegende',es:'Leyenda del reparto',it:'Leggenda delle consegne',zh:'运送传奇',ja:'配送の伝説',ar:'أسطورة التوصيل',hi:'डिलीवरी लेजेंड'},ds:{uk:'100 чекпоінтів',en:'100 checkpoints',ru:'100 чекпоинтов',fr:'100 checkpoints',de:'100 Checkpoints',es:'100 checkpoints',it:'100 checkpoint',zh:'100个检查点',ja:'100チェックポイント',ar:'100 نقطة تفتيش',hi:'100 चेकपॉइंट'}},
 {id:'lap1',st:'laps',tg:1,nm:{uk:'Перше коло',en:'First lap',ru:'Первый круг',fr:'Premier tour',de:'Erste Runde',es:'Primera vuelta',it:'Primo giro',zh:'首圈',ja:'初ラップ',ar:'أول لفة',hi:'पहला चक्कर'},ds:{uk:'Заверши коло',en:'Finish a lap',ru:'Заверши круг',fr:'Termine un tour',de:'Beende eine Runde',es:'Termina una vuelta',it:'Completa un giro',zh:'完成一圈',ja:'1周走れ',ar:'أنهِ لفة',hi:'एक चक्कर पूरा करो'}},
 {id:'lap3',st:'laps',tg:3,nm:{uk:'Кільцевий',en:'Racer',ru:'Кольцевой',fr:'Pilote',de:'Rennfahrer',es:'Corredor',it:'Pilota',zh:'赛车手',ja:'レーサー',ar:'متسابق',hi:'रेसर'},ds:{uk:'3 кола',en:'3 laps',ru:'3 круга',fr:'3 tours',de:'3 Runden',es:'3 vueltas',it:'3 giri',zh:'3圈',ja:'3周',ar:'3 لفات',hi:'3 चक्कर'}},
 {id:'speed200',st:'top',tg:55.6,nm:{uk:'200 км/год',en:'200 km/h',ru:'200 км/ч',fr:'200 km/h',de:'200 km/h',es:'200 km/h',it:'200 km/h',zh:'200公里/时',ja:'200km/h',ar:'200 كم/س',hi:'200 किमी/घं'},ds:{uk:'Розженись до 200',en:'Hit 200 km/h',ru:'Разгонись до 200',fr:'Atteins 200 km/h',de:'Erreiche 200 km/h',es:'Alcanza 200 km/h',it:'Raggiungi 200 km/h',zh:'达到200公里/时',ja:'200km/hを出せ',ar:'اصل إلى 200 كم/س',hi:'200 किमी/घं की स्पीड पकड़ो'}},
 {id:'dist50',st:'dist',tg:50000,skin:'chrome',nm:{uk:'Марафон',en:'Marathon',ru:'Марафон',fr:'Marathon',de:'Marathon',es:'Maratón',it:'Maratona',zh:'马拉松',ja:'マラソン',ar:'ماراثون',hi:'मैराथन'},ds:{uk:'Проїдь 50 км',en:'Drive 50 km',ru:'Проедь 50 км',fr:'Parcours 50 km',de:'Fahre 50 km',es:'Conduce 50 km',it:'Guida per 50 km',zh:'行驶50公里',ja:'50km走れ',ar:'اقطع 50 كم',hi:'50 किमी चलो'}},
 {id:'stars10',st:'maxW',tg:10,nm:{uk:'Гроза міста',en:'Most Wanted',ru:'Гроза города',fr:'Recherché',de:'Meistgesucht',es:'Buscado',it:'Ricercato',zh:'头号通缉',ja:'最重要指名手配',ar:'المطلوب الأول',hi:'मोस्ट वांटेड'},ds:{uk:'10 зірок розшуку',en:'10 wanted stars',ru:'10 звёзд розыска',fr:'10 étoiles de recherche',de:'10 Fahndungssterne',es:'10 estrellas de búsqueda',it:'10 stelle di ricerca',zh:'10颗通缉星',ja:'手配星10',ar:'10 نجوم بحث',hi:'10 तलाश सितारे'}},
 {id:'survivor',st:'esc10',tg:1,skin:'black',nm:{uk:'Невидимка',en:'Ghost',ru:'Невидимка',fr:'Fantôme',de:'Geist',es:'Fantasma',it:'Fantasma',zh:'幽灵',ja:'ゴースト',ar:'شبح',hi:'भूत'},ds:{uk:'Скинь погоню з 10 зірок до нуля',en:'Drop pursuit from 10 stars to zero',ru:'Сбрось погоню с 10 звёзд до нуля',fr:'Passe de 10 étoiles à zéro',de:'Von 10 Sternen auf null',es:'De 10 estrellas a cero',it:'Da 10 stelle a zero',zh:'从10星摆脱追捕清零',ja:'星10からゼロへ逃げ切れ',ar:'من 10 نجوم إلى الصفر',hi:'10 सितारों से जीरो पर आओ'}},
 {id:'explorer',st:'distr',tg:4,skin:'gold',nm:{uk:'Дослідник',en:'Explorer',ru:'Исследователь',fr:'Explorateur',de:'Forscher',es:'Explorador',it:'Esploratore',zh:'探险家',ja:'探検家',ar:'مستكشف',hi:'खोजी'},ds:{uk:'Стартуй в усіх районах',en:'Start in every district',ru:'Стартуй во всех районах',fr:'Démarre dans chaque quartier',de:'Starte in jedem Bezirk',es:'Empieza en cada distrito',it:'Parti da ogni quartiere',zh:'在每个区起步',ja:'全区でスタート',ar:'ابدأ في كل حي',hi:'हर जिले में शुरुआत करो'}},
 {id:'veteran',st:'time',tg:1800,nm:{uk:'Ветеран',en:'Veteran',ru:'Ветеран',fr:'Vétéran',de:'Veteran',es:'Veterano',it:'Veterano',zh:'老手',ja:'ベテラン',ar:'مخضرم',hi:'अनुभवी'},ds:{uk:'30 хвилин за кермом',en:'30 minutes driving',ru:'30 минут за рулём',fr:'30 minutes de conduite',de:'30 Minuten Fahrt',es:'30 minutos conduciendo',it:'30 minuti di guida',zh:'驾驶30分钟',ja:'30分運転',ar:'30 دقيقة قيادة',hi:'30 मिनट ड्राइव'}},
 {id:'scorer',st:'best',tg:8000,nm:{uk:'Рекордсмен',en:'Record',ru:'Рекордсмен',fr:'Record',de:'Rekord',es:'Récord',it:'Record',zh:'纪录',ja:'記録',ar:'رقم قياسي',hi:'रिकॉर्ड'},ds:{uk:'Рахунок 8000 за заїзд',en:'Score 8000 in a run',ru:'Счёт 8000 за заезд',fr:'8000 points en une course',de:'8000 Punkte in einer Fahrt',es:'8000 puntos en una carrera',it:'8000 punti in una corsa',zh:'单局8000分',ja:'1走行で8000点',ar:'8000 نقطة في جولة',hi:'एक रेस में 8000 स्कोर'}}
];
function achVal(a){ const v=curStats()[a.st]; return Array.isArray(v)?v.length:(v||0); }
function checkAch(){
    try{
        const L=SAVE.settings.lang;
        for(const a of ACH){
            if(curAch()[a.id]) continue;
            if(achVal(a)>=a.tg){
                curAch()[a.id]=1; score+=1000;
                if(a.skin&&!SAVE.inv.skins.includes(a.skin)) SAVE.inv.skins.push(a.skin);
                showToast(t('achUnlock')+(a.nm[L]||a.nm.en||a.nm.uk||''),'good');
                try{audioChime();}catch(e){}
                renderGarage();
            }
        }
        if(typeof renderAch==='function') renderAch();
        writeSave();
    }catch(e){}
}
function achFillColor(pc){
  try{
    var t=Math.max(0,Math.min(100,+pc||0))/100;
    var r=Math.round(43+(245-43)*t), g=Math.round(94+(185-94)*t), b2=Math.round(255+(66-255)*t);
    return 'rgb('+r+','+g+','+b2+')';
  }catch(e){ return '#2b5eff'; }
}/*v170 bars: level color blue->yellow*/
function renderAch(){
    const el=document.getElementById('achTable');
    if(!el) return;
    const L=SAVE.settings.lang;
    let h='';
    for(const a of ACH){
        const v=achVal(a), done=!!curAch()[a.id];
        const pc=Math.min(100,Math.round(v/a.tg*100));
        const vv=a.st==='dist'?Math.round(v/1000)+' km':(a.st==='time'?Math.round(v/60)+' min':Math.round(v*10)/10);
        h+='<div style="margin:6px 0;font-size:13px;"><div>'+(done?'★ ':'')+'<b>'+(a.nm[L]||a.nm.en||a.nm.uk||'')+'</b> <span style="color:#9fd0ff">'+vv+'/'+a.tg+'</span><br><span style="color:#bbb">'+(a.ds[L]||a.ds.en||a.ds.uk||'')+'</span></div>'+
        '<div style="height:8px;background:#1c2540;border-radius:4px;margin-top:3px;"><div style="height:100%;width:'+pc+'%;border-radius:4px;background:'+achFillColor(pc)+';box-shadow:inset 0 1px 0 rgba(255,255,255,.35);"></div></div></div>';
    }
    el.innerHTML=h;
}
function exportSave(){
    try{
        var _ec=null; try{ if(window.__streetCar&&SAVE&&SAVE.inv){ _ec=SAVE.inv.curCar; SAVE.inv.curCar='run'; } }catch(e){}
        const blob=new Blob([JSON.stringify(SAVE)],{type:'application/json'});
        try{ if(_ec!==null) SAVE.inv.curCar=_ec; }catch(e){}
        const a=document.createElement('a');
        a.href=URL.createObjectURL(blob); a.download='carchase-save.json'; a.click();
        setTimeout(()=>URL.revokeObjectURL(a.href),2000);
    }catch(e){}
}
function importSave(f){
    if(!f) return;
    try{
        const r=new FileReader();
        r.onload=()=>{ try{
            const s=JSON.parse(r.result);
            if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; try{ if(typeof SAVE.coins!=='number') SAVE.coins=0; score=SAVE.coins|0; try{ roundStart311=score|0; }catch(e){} try{ stageStart316=score|0; }catch(e){} }catch(e){} try{ensureModeStats();}catch(e){} applyAll(); writeSave(); showToast(t('ready'),'good'); }
            else showToast(t('badCode'),'bad');
        }catch(e){ showToast(t('badCode'),'bad'); } };
        r.readAsText(f);
    }catch(e){}
}
function applyAll(){
    try{ applyLang(SAVE.settings.lang); }catch(e){}
    try{ QCAP=qcapFor(SAVE.settings.quality); renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(e){}
    try{ camMode=SAVE.settings.cam||0; }catch(e){}
    try{ if(SAVE.inv.turbo)P_FWDMAX=78; else P_FWDMAX=60; }catch(e){}
    try{ window.__ghost=!!SAVE.inv.ghost; }catch(e){}
    try{ if(SAVE.inv.cur)applySkin(SAVE.inv.cur); }catch(e){}
    try{ applyVolumes(); }catch(e){}
    try{ buildSettings(); }catch(e){}
}

function gameInit(){
// ================= init =================
loadSave();
try{ if(!SAVE.settings.lang) SAVE.settings.lang='uk'; }catch(e){}
applyLang(SAVE.settings.lang);
camMode=SAVE.settings.cam||0;
QCAP=qcapFor(SAVE.settings.quality);
try{ renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(e){}
if(SAVE.inv.turbo) P_FWDMAX=78;
if(SAVE.inv.ghost) window.__ghost=1;
if(SAVE.inv.cur&&SAVE.inv.cur!=='blue'){ try{applySkin(SAVE.inv.cur);}catch(e){} }
initGear();
try{initSplashLangs();}catch(e){}
try{applyQualityDetail();}catch(e){}
window.addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')) return;
    if(e.code==='KeyC'&&!e.repeat){ try{toggleCam();}catch(err){} }
    if(e.code==='KeyI'&&!e.repeat){ try{toggleDataPanel();}catch(err){} }
    if(e.code==='KeyM'&&!e.repeat){ try{cycleMinimapZoom();}catch(err){} }
    if(e.code==='Escape'&&!e.repeat){
        try{
            const p=document.getElementById('settings');
            const sp=document.getElementById('splash');
            const playing=!sp||sp.style.display==='none';
            if(p&&p.style.display==='flex'){ hideSettings(); if(!gameEnded&&playing) paused=false; }
            else if(playing){ openSettings(); }
        }catch(err){}
    }
});
}
window.__gameReady=true;
{ const _sb=document.getElementById('startBtn'); if(_sb){ _sb.disabled=false; _sb.textContent=t('play'); } const _lt=document.getElementById('loadtxt'); if(_lt) _lt.textContent=t('ready'); const _lb=document.getElementById('loadbar'); if(_lb) _lb.style.width='100%'; }

// ================= SAVE =================
/*v177 PROG ladder + pedestrian. ASCII only.*/
var PROG_ORDER=[0,1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20,21,22,23,24,25];
var PROG4=['\u041a\u0438\u0457\u0432\u0441\u044c\u043a\u0438\u0439 \u0440\u0430\u0439\u043e\u043d','\u041f\u0435\u0440\u0435\u0441\u0438\u043f\u0441\u044c\u043a\u0438\u0439 \u0440\u0430\u0439\u043e\u043d','\u041f\u0440\u0438\u043c\u043e\u0440\u0441\u044c\u043a\u0438\u0439 \u0440\u0430\u0439\u043e\u043d','\u0425\u0430\u0434\u0436\u0438\u0431\u0435\u0439\u0441\u044c\u043a\u0438\u0439 \u0440\u0430\u0439\u043e\u043d'];
var PROG_CP_NEED=10;
var PED_MS=['run','rollers','scoot30','bicyc40','scoot50'];
function progDef(){ return {g:0,d:{},allOdesa:false,bonusPct:0}; }
function progDist(n){ try{ if(!SAVE||!SAVE.prog) return null; if(!SAVE.prog.d) SAVE.prog.d={}; if(!SAVE.prog.d[n]) SAVE.prog.d[n]={s:0,cp:0}; return SAVE.prog.d[n]; }catch(e){ return null; } }
function rosterIdxOf(m){ try{ var r=VEH_ROSTER(); for(var i=0;i<r.length;i++){ if(r[i].m===m) return i; } }catch(e){} return -1; }
function progVehStage(){ try{ var m=SAVE&&SAVE.inv&&SAVE.inv.curCar; var ri=rosterIdxOf(m); if(ri<0){ if(m==='old') return 5; return -1; } return PROG_ORDER.indexOf(ri); }catch(e){ return -1; } }
function stageMps(si){ try{ var r=VEH_ROSTER(); var ri=PROG_ORDER[si]; if(ri===undefined) return 0; return r[ri].speed/3.6; }catch(e){ return 0; } }
function isPedModel(m){ try{ return PED_MS.indexOf(m)>=0; }catch(e){ return false; } }
function pedKillMode(){ try{ var m=SAVE&&SAVE.inv&&SAVE.inv.curCar; if(!isPedModel(m)) return false; var r=VEH_ROSTER(); for(var i=0;i<r.length;i++){ if(r[i].m===m) return r[i].speed<=40; } return false; }catch(e){ return false; } }
var _capC={k:'',v:0};
function progCapMps(){ try{ var x=playerCar.position.x,z=playerCar.position.z; var k=Math.round(x/50)+':'+Math.round(z/50); if(k===_capC.k) return _capC.v; var dn=districtAt(x,z); var dd=progDist(dn); var v=1e9; if(PROG4.indexOf(dn)<0){ var mx=PROG_ORDER.length-1; for(var i=0;i<PROG4.length;i++){ var q=progDist(PROG4[i]); var ss=Math.max(0,Math.min(mx,(q&&q.s)||0)); var sv=0; try{ sv=stageMps(ss); }catch(e){} if(sv<v) v=sv; } }/*v238 oblast=min district, bonus in EffTop*/ else if(dd) v=stageMps(Math.max(0,Math.min(dd.s,PROG_ORDER.length-1))); _capC={k:k,v:v}; return v; }catch(e){ return 1e9; } }
function progEffTopMps(fb){ try{ var t=Math.min((+fb||0),progCapMps()); var b=1+((SAVE&&SAVE.prog&&SAVE.prog.bonusPct||0)/100); return t*b; }catch(e){ return fb; } }
function progDistStage(){ try{ var dn=null; try{ dn=districtAt(playerCar.position.x,playerCar.position.z); }catch(e){ return null; } if(PROG4.indexOf(dn)<0) return null; var dd=null; try{ dd=progDist(dn); }catch(e){ return null; } if(dd&&typeof dd.s==='number') return Math.max(0,Math.min(PROG_ORDER.length-1,dd.s)); }catch(e){} return null; }/*v241*/
function progIsUnlockedM(m){ try{ var ri=rosterIdxOf(m); if(ri<0) return m==='old'; var si=PROG_ORDER.indexOf(ri); if(si<0) return true; var _ds241=progDistStage(); var g=(_ds241===null)?((SAVE&&SAVE.prog&&typeof SAVE.prog.g==='number')?SAVE.prog.g:99):_ds241; return si<=g;/*v241*/ }catch(e){ return true; } }
function progApplyVehicle(){ try{ if(window.__keepCar){ window.__keepCar=false; try{ rebuildPlayerMesh(); }catch(e){} try{ if(typeof renderGarage==='function') renderGarage(); }catch(e){} return; }/*v236*/ var _ds241a=progDistStage(); var g=(_ds241a===null)?((SAVE&&SAVE.prog&&typeof SAVE.prog.g==='number')?SAVE.prog.g:0):_ds241a;/*v241*/ var ri=PROG_ORDER[Math.max(0,Math.min(g,PROG_ORDER.length-1))]; try{ var _rs292=VEH_ROSTER(); while(ri>0&&_rs292[ri]&&_rs292[ri].kind!=='road'){ ri--; } }catch(e){}/*v292 spawn best road; water/air via garage*/ var m=VEH_ROSTER()[ri].m||'run'; SAVE.inv.curCar=m; window.__streetCar=false; try{ playerSpeed=0; }catch(e){} try{ if(typeof releaseTaken==='function') releaseTaken(); }catch(e){} writeSave(); rebuildPlayerMesh(); if(typeof renderGarage==='function') renderGarage(); }catch(e){} }
function progDemoteAtPlayer(q){ try{ window.__quizOk=!!q; try{ window.__preDemote=JSON.parse(JSON.stringify(SAVE.prog)); }catch(e){ window.__preDemote=null; } }catch(e){} try{ var dn=districtAt(playerCar.position.x,playerCar.position.z); var p=SAVE&&SAVE.prog; if(p){ if(PROG4.indexOf(dn)<0){ p.bonusPct=Math.max(0,(p.bonusPct||0)-5); }/*v238*/ else { p.g=Math.max(0,(p.g||0)-1); var dd=progDist(dn); if(dd){ dd.s=Math.max(0,(dd.s||0)-1); dd.cp=0; } if(p.allOdesa){ p.allOdesa=false; } }/*v235*/ writeSave(); } }catch(e){} }
function progOnCheckpointAt(x,z){ try{ if(!SAVE||!SAVE.prog) return; var dn=districtAt(x,z); try{ var _mm237=(window.__startMode||null); if(_mm237&&_mm237.type==='district'&&_mm237.district) dn=_mm237.district; }catch(e){} if(PROG4.indexOf(dn)<0){ try{ SAVE.prog.obCp=(SAVE.prog.obCp||0)+1; if(SAVE.prog.obCp>=PROG_CP_NEED){ SAVE.prog.obCp=0; SAVE.prog.bonusPct=Math.min(200,(SAVE.prog.bonusPct||0)+5); } writeSave(); }catch(e){} return; }/*v238*/ var dd=progDist(dn); if(!dd) return; dd.cp=(dd.cp||0)+1;/*v237 every checkpoint counts*/ if(dd.cp>=PROG_CP_NEED){ dd.cp=0; var mx=PROG_ORDER.length-1; dd.s=Math.min(mx,dd.s+1); if(dd.s>SAVE.prog.g) SAVE.prog.g=dd.s; var all=true; for(var i=0;i<PROG4.length;i++){ var q=progDist(PROG4[i]); if(!q||q.s<mx){ all=false; break; } } if(all&&!SAVE.prog.allOdesa){ SAVE.prog.allOdesa=true; try{ showToast(t('allOdesa316'),'good'); }catch(e){} } writeSave(); progApplyVehicle(); try{ var _m237=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; var _kd237=''; try{ var _rs237=VEH_ROSTER(); for(var _i237=0;_i237<_rs237.length;_i237++){ if(_rs237[_i237].m===_m237){ _kd237=_rs237[_i237].kind; break; } } }catch(e){} if(_kd237==='water'){ try{ var _wy237=0; try{ _wy237=getTerrainY(playerCar.position.x,playerCar.position.z); }catch(e){} if(!(_wy237<WATER_LEVEL)){ try{ if(typeof portTeleport==='function') portTeleport(); }catch(e){} } }catch(e){} } else if(_kd237===''||_kd237==='road'){ try{ var _ry237=0; try{ _ry237=getTerrainY(playerCar.position.x,playerCar.position.z); }catch(e){} if(_ry237<WATER_LEVEL){ try{ if(typeof snapSpawnToRoad==='function'){ var _np237=snapSpawnToRoad(playerCar.position.x,playerCar.position.z); if(_np237&&isFinite(_np237.x)){ playerCar.position.x=_np237.x; playerCar.position.z=_np237.z; } } }catch(e){} } }catch(e){} } }catch(e){}/*v237*/ try{ var _earn316=Math.max(0,score-((typeof stageStart316==='number')?stageStart316:0)); showToast(t('levelup316')+'\n+'+_earn316+' '+scoreWord(_earn316),'good'); try{ window.__toastHoldUntil=performance.now()+1000; }catch(e){} try{ stageStart316=(typeof score==='number')?score:0; }catch(e){} }catch(e){} } else { writeSave(); } }catch(e){} }
function progOnLap(){ try{ if(SAVE&&SAVE.prog&&SAVE.prog.allOdesa){ SAVE.prog.bonusPct=Math.min(200,(SAVE.prog.bonusPct||0)+5); writeSave(); } }catch(e){} }
function progRedeem(code){ try{ if(code==='OPEN-ALL'){ var mx=PROG_ORDER.length-1; SAVE.prog.g=mx; for(var i=0;i<PROG4.length;i++){ SAVE.prog.d[PROG4[i]]={s:mx,cp:0}; } SAVE.prog.allOdesa=true; writeSave(); progApplyVehicle(); try{ showToast(t('allopen316'),'good'); }catch(e){} return true; } if(code==='RESET'){ SAVE.prog=progDef(); writeSave(); progApplyVehicle(); try{ showToast(t('reset316'),'good'); }catch(e){} return true; } if(code.indexOf('OPEN-')===0){ var sp=parseInt(code.slice(5),10); if(isFinite(sp)){ var rs=VEH_ROSTER(); for(var k=0;k<rs.length;k++){ if(rs[k].speed===sp){ var si=PROG_ORDER.indexOf(k); if(si>=0){ if(si>SAVE.prog.g) SAVE.prog.g=si; var dn2=''; try{ dn2=districtAt(playerCar.position.x,playerCar.position.z); }catch(e){} var dd2=progDist(dn2); if(dd2&&si>dd2.s){ dd2.s=si; dd2.cp=0; } writeSave(); progApplyVehicle(); try{ showToast(t('open316')+' '+sp,'good'); }catch(e){} return true; } } } } return false; } }catch(e){} return false; }
function pedSidewalkAdjust(){ try{ var _m247=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; var _rk247=false; try{ var _rs247=VEH_ROSTER(); for(var _i247=0;_i247<_rs247.length;_i247++){ if(_rs247[_i247].m===_m247&&_rs247[_i247].kind==='road'){ _rk247=true; break; } } }catch(_e247){} if(!_rk247) return; var x=playerCar.position.x,z=playerCar.position.z; try{ if((typeof isOnRoad==='function')&&!isOnRoad(x,z)&&(typeof pedSidewalkFree==='function')&&pedSidewalkFree(x,z)) return; }catch(e){} var pr=null; try{ pr=nearestRoadProject(x,z); }catch(e){} if(!pr||!pr.street||pr.street.bridge) return; var p0=null; try{ p0=samplePath(pr.street.path,pr.s,false); }catch(e){} if(!p0) return; var w=pr.street.width||6; var offs=[w/2+1.8,w/2+3.4,w/2+5.2]; var bx=0,bz=0,bc=0.5; for(var o=0;o<offs.length;o++){ for(var s=-1;s<=1;s+=2){ var nx=p0.x+(-p0.tz)*s*offs[o],nz=p0.z+p0.tx*s*offs[o]; var cl=-1; try{ cl=roadClearance(nx,nz); }catch(e){} if(cl>bc&&pedSidewalkFree(nx,nz)){ bx=nx; bz=nz; bc=cl; } } } if(bc>0.5){ var y=playerCar.position.y; try{ y=getRoadY(bx,bz); }catch(e){} playerCar.position.set(bx,y,bz); return; } for(var o2=0;o2<offs.length;o2++){ for(var s2=-1;s2<=1;s2+=2){ var fx2=p0.x+(-p0.tz)*s2*offs[o2],fz2=p0.z+p0.tx*s2*offs[o2]; if(pedSidewalkFree(fx2,fz2)){ var y2=playerCar.position.y; try{ y2=getRoadY(fx2,fz2); }catch(e){} playerCar.position.set(fx2,y2,fz2); return; } } } }catch(e){} }/*v181*/
function progTopHi(){ try{ var fb=(typeof modelTopSpeed==='function'&&modelTopSpeed(SAVE&&SAVE.inv&&SAVE.inv.curCar))||P_FWDMAX; if(window.__streetCar) return fb; if(typeof progEffTopMps==='function') return progEffTopMps(fb); return fb; }catch(e){ return 60; } }
function progTopLo(){ try{ return -progTopHi(); }catch(e){ return -60; } }
function reposeRec(rec){ try{ if(rec.street){ moverPose(rec,0); } else { var sc=rec.detail?0.67:1; _pkE.set(rec.pitch||0,rec.facing||0,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(rec.x,rec.y,rec.z); _pkS.set(sc,sc,sc); _pkM.compose(_pkP,_pkQ,_pkS); rec.bodyIM.setMatrixAt(rec.iid,_pkM); rec.darkIM.setMatrixAt(rec.iid,_pkM); } rec.bodyIM.instanceMatrix.needsUpdate=true; rec.darkIM.instanceMatrix.needsUpdate=true; }catch(e){} }
function releaseTaken(){ try{ var t=window.__taken; if(!t) return; window.__taken=null; if(t.kind==='rec'&&t.rec){ try{ t.rec.taken=false; }catch(e){} try{ reposeRec(t.rec); }catch(e){} } else if((t.kind==='traf'||t.kind==='pol')&&t.car){ try{ if(t.car.userData) t.car.userData.taken=false; }catch(e){} try{ if(t.pp) t.pp.taken=false; }catch(e){} try{ t.car.visible=true; }catch(e){} } }catch(e){} }
function restoreTakenAt(x,z,yaw){ try{ var t=window.__taken; if(!t) return; window.__taken=null;
if(t.kind==='rec'){ var rec=t.rec; if(!rec||!rec.bodyIM) return;
var home=null; try{ var ha=moversByChunk.get(rec.ck); if(ha&&ha.indexOf(rec)>=0) home=ha; }catch(e){}
try{ if(!home){ var hb=parkedByChunk.get(rec.ck); if(hb&&hb.indexOf(rec)>=0) home=hb; } }catch(e){}
if(!home) return;
try{ var _ix=home.indexOf(rec); if(_ix>=0) home.splice(_ix,1); }catch(e){}
var onRoad=false; try{ onRoad=(typeof isOnRoad==='function')?isOnRoad(x,z):false; }catch(e){}
if(onRoad){ var pr=null; try{ pr=nearestRoadProject(x,z); }catch(e){}
if(pr&&pr.street&&!pr.street.bridge){ var p0=null; try{ p0=samplePath(pr.street.path,pr.s,false); }catch(e){}
var dir=1; try{ if(!pr.street.oneWay&&p0){ var hx=Math.sin(yaw),hz=Math.cos(yaw); dir=(p0.tx*hx+p0.tz*hz)>=0?1:-1; } }catch(e){}
var mag=0; try{ mag=laneOffsetMagnitude(pr.street)*dir; }catch(e){}
var lx=p0?p0.x+(-p0.tz)*mag:x,lz=p0?p0.z+p0.tx*mag:z;
var ck=chunkKeyOf(chunkOf(lx,lz)); var marr=null; try{ marr=moversByChunk.get(ck); if(!marr){ marr=[]; moversByChunk.set(ck,marr); } }catch(e){}
rec.street=pr.street; rec.s=pr.s; rec.dir=dir; rec.ox=0; rec.oz=0; rec.x=lx; rec.z=lz; rec.ck=ck; rec.waitT=0; rec.taken=false;
try{ rec.y=computeDrivingY(lx,lz,yaw); }catch(e){}
try{ if(marr) marr.push(rec); }catch(e){} try{ moverPose(rec,0); }catch(e){}
try{ rec.bodyIM.instanceMatrix.needsUpdate=true; rec.darkIM.instanceMatrix.needsUpdate=true; }catch(e){} return; } }
var ck2=chunkKeyOf(chunkOf(x,z)); var parr=null; try{ parr=parkedByChunk.get(ck2); if(!parr){ parr=[]; parkedByChunk.set(ck2,parr); } }catch(e){}
rec.street=null; rec.x=x; rec.z=z; rec.ck=ck2; rec.facing=yaw; rec.pitch=0; rec.taken=false; rec.left=true;
try{ rec.y=getRoadY(x,z); }catch(e){} try{ if(parr) parr.push(rec); }catch(e){} try{ reposeRec(rec); }catch(e){} return; }
if(t.kind==='traf'||t.kind==='pol'){ var car=t.car; if(!car) return;
var onR=false; try{ onR=(typeof isOnRoad==='function')?isOnRoad(x,z):false; }catch(e){}
try{ car.position.set(x,car.position.y,z); }catch(e){} try{ car.rotation.y=yaw; }catch(e){} try{ car.visible=true; }catch(e){}
if(onR){ try{ if(car.userData) car.userData.taken=false; }catch(e){} try{ if(t.pp) t.pp.taken=false; }catch(e){}
var q=null; try{ q=nearestRoadProject(x,z); }catch(e){}
if(q&&q.street){ try{ if(car.userData){ car.userData.street=q.street; car.userData.s=q.s; if(q.street.oneWay) car.userData.direction=1; } }catch(e){} }
} else { try{ if(car.userData) car.userData.taken=true; }catch(e){} try{ if(t.pp) t.pp.taken=true; }catch(e){} } return; }
}catch(e){} }
function pedSidewalkFree(nx,nz){ try{ if(circleHitsBuilding({x:nx,z:nz},1.0)) return false; }catch(e){ return false; }
try{ if(bridgeHeadroom(nx,nz)<2.6) return false; }catch(e){}
try{ if(stairBlockAt(nx,nz)) return false; }catch(e){}
try{ if(onRails(nx,nz,1.5)) return false; }catch(e){}
try{ if(stopBlockedAt(nx,nz,2.1)) return false; }catch(e){}
try{ if(signNear(nx,nz,2.0)) return false; }catch(e){}
try{ if((typeof isOnRoad==='function')&&isOnRoad(nx,nz)) return false; }catch(e){}
try{ for(var i=0;i<trafficCars.length;i++){ var cf=trafficCars[i]; var dx=cf.position.x-nx,dz=cf.position.z-nz; if(dx*dx+dz*dz<4.84) return false; } }catch(e){}
try{ if(typeof policeCars!=='undefined'){ for(var j=0;j<policeCars.length;j++){ var pp=policeCars[j]; var cc=(pp&&pp.car)||pp; if(!cc||!cc.position) continue; var ex=cc.position.x-nx,ez=cc.position.z-nz; if(ex*ex+ez*ez<4.84) return false; } } }catch(e){}
try{ var ckf=chunkOf(nx,nz); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var kk=chunkKeyOf(ckf[0]+ax,ckf[1]+az); var pa=parkedByChunk.get(kk); if(pa){ for(var pi=0;pi<pa.length;pi++){ var qx=pa[pi].x-nx,qz=pa[pi].z-nz; if(qx*qx+qz*qz<4.84) return false; } } var ma=moversByChunk.get(kk); if(ma){ for(var mq=0;mq<ma.length;mq++){ var wx=ma[mq].x-nx,wz=ma[mq].z-nz; if(wx*wx+wz*wz<4.84) return false; } } } }catch(e){}
return true; }
/*v181*/
var _gsM=null;
function gsM(){ if(!_gsM){ try{ _gsM=new THREE.Matrix4(); }catch(e){ return null; } } return _gsM; }
function instXZ(im,iid){ try{ if(!im||!im.instanceMatrix||iid===undefined||iid<0||iid>=im.count) return null; var m=gsM(); if(!m) return null; im.getMatrixAt(iid,m); return [m.elements[12],m.elements[13],m.elements[14]]; }catch(e){ return null; } }
function ghostSweep(){ try{ if(typeof playerCar==='undefined'||!playerCar) return; var px=playerCar.position.x,pz=playerCar.position.z; var pools=new Map();
function reg(rec){ try{ if(!rec||!rec.bodyIM||rec.iid===undefined||rec.iid<0) return; var im=rec.bodyIM; var e=pools.get(im); if(!e){ e={dark:rec.darkIM,ids:{},n:im.count||0}; pools.set(im,e); } if(rec.darkIM) e.dark=rec.darkIM; e.ids[rec.iid]=1; }catch(e){} }
var pc=chunkOf(px,pz); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var k=chunkKeyOf(pc[0]+ax,pc[1]+az); var pa=null,mr=null; try{ pa=parkedByChunk.get(k); }catch(e){} try{ mr=moversByChunk.get(k); }catch(e){} if(pa) for(var i=0;i<pa.length;i++) reg(pa[i]); if(mr) for(var j=0;j<mr.length;j++) reg(mr[j]); }
pools.forEach(function(e,im){ try{ for(var k2=0;k2<e.n;k2++){ if(!e.ids[k2]){ try{ hideInstance(im,e.dark||im,k2); }catch(e2){} } } }catch(e){} });
}catch(e){} }
/*v184*/
function tramBlocking(x,z,fx,fz){ try{ if(typeof railVehicles==='undefined') return false; var nx=-fz,nz=fx;
for(var i=0;i<railVehicles.length;i++){ var rv=railVehicles[i]; if(!rv||!rv.units) continue;
for(var u=0;u<rv.units.length;u++){ var un=rv.units[u]; if(!un||un.x===undefined) continue;
var dx=un.x-x,dz=un.z-z; var lon=dx*fx+dz*fz,lat=dx*nx+dz*nz;
if(lon>-2&&lon<14&&lat>-4&&lat<4) return true;
if(dx*dx+dz*dz<36) return true; } } }catch(e){} return false; }
function tramRam(u){ try{ var hl=u.hl||5.5,hw=u.hw||1.0; var y0=u.yaw||0; var fx=Math.sin(y0),fz=Math.cos(y0); var nx=-fz,nz=fx;
function sd(ox,oz){ var dx=ox-u.x,dz=oz-u.z; return ((dx*nx+dz*nz)>=0?1:-1); }
try{ var pc=chunkOf(u.x,u.z); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var arr=moversByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az)); if(!arr) continue;
for(var i=0;i<arr.length;i++){ var r=arr[i]; if(r.taken) continue; var dx=r.x-u.x,dz=r.z-u.z; var lon=dx*fx+dz*fz,lat=dx*nx+dz*nz;
if(Math.abs(lon)<hl+2.5&&Math.abs(lat)<hw+1.8){ var s=sd(r.x,r.z)||1; r.ox=Math.max(-8,Math.min(8,(r.ox||0)+nx*s*4)); r.oz=Math.max(-8,Math.min(8,(r.oz||0)+nz*s*4)); try{ moverPose(r,0); r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true; }catch(e){} } } } }catch(e){}
try{ for(var t=0;t<trafficCars.length;t++){ var c=trafficCars[t]; if(c.userData.taken) continue; var dx2=c.position.x-u.x,dz2=c.position.z-u.z; var lon2=dx2*fx+dz2*fz,lat2=dx2*nx+dz2*nz;
if(Math.abs(lon2)<hl+2.5&&Math.abs(lat2)<hw+1.8){ var s2=sd(c.position.x,c.position.z)||1; c.position.x+=nx*s2*3; c.position.z+=nz*s2*3; } } }catch(e){} try{ if(typeof policeCars!=='undefined'){ for(var p3=0;p3<policeCars.length;p3++){ var pp=policeCars[p3]; if(pp.taken) continue; var cc=(pp&&pp.car)||pp; if(!cc||!cc.position) continue; var dx3=cc.position.x-u.x,dz3=cc.position.z-u.z; var lon3=dx3*fx+dz3*fz,lat3=dx3*nx+dz3*nz; if(Math.abs(lon3)<hl+2.5&&Math.abs(lat3)<hw+1.8){ var s3=sd(cc.position.x,cc.position.z)||1; cc.position.x+=nx*s3*3; cc.position.z+=nz*s3*3; } } } }catch(e){}/*v187*/
}catch(e){} }
/*v186*/
function DISTC(nm){ try{ var m={'\u041A\u0438\u0457\u0432\u0441\u044C\u043A\u0438\u0439 \u0440\u0430\u0439\u043E\u043D':'#ff8c1a','\u041F\u0435\u0440\u0435\u0441\u0438\u043F\u0441\u044C\u043A\u0438\u0439 \u0440\u0430\u0439\u043E\u043D':'#9b5de5','\u041F\u0440\u0438\u043C\u043E\u0440\u0441\u044C\u043A\u0438\u0439 \u0440\u0430\u0439\u043E\u043D':'#ffd34d','\u0425\u0430\u0434\u0436\u0438\u0431\u0435\u0439\u0441\u044C\u043A\u0438\u0439 \u0440\u0430\u0439\u043E\u043D':'#c05a2e'}; if(m[nm]!==undefined) return m[nm]; }catch(e){} return '#cccccc'; }
function boatBlocksAt(x,z){ try{
if(typeof __boatTraffic!=='undefined'){ for(var i=0;i<__boatTraffic.length;i++){ var b=__boatTraffic[i]; if(!b) continue; var dx=x-b.x,dz=z-b.z; if(dx*dx+dz*dz<9) return true; } }
if(typeof __patrolState!=='undefined'){ for(var j=0;j<__patrolState.length;j++){ var p=__patrolState[j]; if(!p||!isFinite(p.x)||Math.abs(p.x)>1e17) continue; var ex=x-p.x,ez=z-p.z; if(ex*ex+ez*ez<9) return true; } }
if(typeof boatSpotsFor==='function'&&typeof chunkOf==='function'){ var cc=chunkOf(x,z); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var arr=boatSpotsFor(cc[0]+ax,cc[1]+az); if(!arr) continue; for(var k=0;k<arr.length;k++){ var s=arr[k]; var fx=x-s.x,fz=z-s.z; if(fx*fx+fz*fz<9) return true; } } }
if(typeof shipSpotFor==='function'){ var c2=chunkOf(x,z); for(var bx=-1;bx<=1;bx++) for(var bz=-1;bz<=1;bz++){ var sh=shipSpotFor(c2[0]+bx,c2[1]+bz); if(!sh) continue; var yw=0; try{ yw=shipYawFor(c2[0]+bx,c2[1]+bz,sh); }catch(e){} try{ if(shipRectHit(sh,yw,x,z,1.0,3.4,22,0,0)) return true; }catch(e){} } }
}catch(e){} return false; }
function progFixEnvVehicle(){ try{ var x=playerCar.position.x,z=playerCar.position.z; var wet=false; try{ wet=getTerrainY(x,z)<WATER_LEVEL+0.2; }catch(e){} var cur=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'run'; var ck=(cur==='boat'||cur==='ship'||cur==='boatLow'||cur==='shipLow')?'water':((cur==='heli'||cur==='heliLow')?'air':'road'); var want=wet?'water':'road'; if(ck===want) return; var rs=null; try{ rs=VEH_ROSTER(); }catch(e){ return; } var _ds241b=progDistStage(); var g=(_ds241b===null)?((SAVE&&SAVE.prog&&typeof SAVE.prog.g==='number')?SAVE.prog.g:0):_ds241b;/*v241*/ var best=-1,bestSp=-1; for(var si=0;si<PROG_ORDER.length&&si<=g;si++){ var ri=PROG_ORDER[si]; var it=rs[ri]; if(it&&it.kind===want&&it.m&&it.speed>bestSp){ best=si; bestSp=it.speed; } } if(best>=0){ SAVE.inv.curCar=rs[PROG_ORDER[best]].m; try{ playerSpeed=0; }catch(e){} writeSave(); rebuildPlayerMesh(); if(typeof renderGarage==='function') renderGarage(); } }catch(e){} }
function modelIcon(m){ try{ var rs=VEH_ROSTER(); for(var i=0;i<rs.length;i++){ if(rs[i].m===m) return rs[i].icon||'box'; } }catch(e){} return 'box'; }
function fbtnState(){ try{
if(window.__ride){ var _rr=window.__ride.rv; return {icon:'run',ok:!!(_rr&&(_rr.dwell||0)>0)}; }
var cur=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'old'; var foot=false; try{ foot=(typeof isPedModel==='function'&&isPedModel(cur)); }catch(e){}
if(!foot){ return {icon:'run',ok:(Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0)<0.5)}; }
var px=playerCar.position.x,pz=playerCar.position.z; var best=null,bd=4.0;
try{ if(typeof railVehicles!=='undefined'){ for(var i=0;i<railVehicles.length;i++){ var rv=railVehicles[i]; if(!rv||!rv.units) continue; for(var u=0;u<rv.units.length;u++){ var un=rv.units[u]; if(!un||un.x===undefined) continue; var dx=un.x-px,dz=un.z-pz; var q=Math.sqrt(dx*dx+dz*dz); if(q<3.0&&q<bd){ bd=q; best={icon:(rv.kind==='train'?'train':'tram'),ok:true}; } } } } }catch(e){}
try{ var pc=chunkOf(px,pz); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var arr=parkedByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az)); if(!arr) continue; for(var pi=0;pi<arr.length;pi++){ var c=arr[pi]; if(c.taken) continue; var vx=c.x,vy=c.y,vz=c.z; try{ var iv=instXZ(c.bodyIM,c.iid); if(iv){ vx=iv[0]; vy=iv[1]; vz=iv[2]; } }catch(e){} var ddx=vx-px,ddz=vz-pz,qq=Math.sqrt(ddx*ddx+ddz*ddz); if(qq<bd){ bd=qq; best={icon:modelIcon(c.model),ok:true}; } } } }catch(e){}
try{ var mc=chunkOf(px,pz); for(var mx=-1;mx<=1;mx++) for(var mz=-1;mz<=1;mz++){ var mr2=moversByChunk.get(chunkKeyOf(mc[0]+mx,mc[1]+mz)); if(!mr2) continue; for(var mi2=0;mi2<mr2.length;mi2++){ var mr=mr2[mi2]; if(mr.taken) continue; if((mr.waitT||0)<1) continue; var wx=mr.x,wy=mr.y,wz=mr.z; try{ var iw=instXZ(mr.bodyIM,mr.iid); if(iw){ wx=iw[0]; wy=iw[1]; wz=iw[2]; } }catch(e){} var mdx=wx-px,mdz=wz-pz,mq=Math.sqrt(mdx*mdx+mdz*mdz); if(mq<bd){ bd=mq; best={icon:modelIcon(mr.model),ok:true}; } } } }catch(e){}
try{ for(var ti=0;ti<trafficCars.length;ti++){ var tc=trafficCars[ti]; if(tc.userData.taken) continue; var tdx=tc.position.x-px,tdz=tc.position.z-pz,tq=Math.sqrt(tdx*tdx+tdz*tdz); if(tq<bd&&vehStill(ti,tc.position.x,tc.position.z,false)){ bd=tq; best={icon:modelIcon(tc.userData.model),ok:true}; } } }catch(e){}
try{ if(typeof policeCars!=='undefined'&&policeCars.length>1){ for(var pj=0;pj<policeCars.length;pj++){ var pp=policeCars[pj]; if(pp.taken) continue; var cc=(pp&&pp.car)||pp; if(!cc||!cc.position) continue; var pdx=cc.position.x-px,pdz=cc.position.z-pz,pq=Math.sqrt(pdx*pdx+pdz*pdz); if(pq<bd&&vehStill(pj,cc.position.x,cc.position.z,true)){ bd=pq; best={icon:'box',ok:true}; } } } }catch(e){}
try{ var _lf2=window.__leftCar; if(_lf2&&_lf2.mesh){ var _gdx=_lf2.x-px,_gdz=_lf2.z-pz; if(_gdx*_gdx+_gdz*_gdz<16.0){ return {icon:modelIcon(_lf2.model),ok:true}; } } }catch(e){}/*v203*/ try{ if(typeof __boatTraffic!=='undefined'){ for(var _bj279=0;_bj279<__boatTraffic.length;_bj279++){ var _tj279=__boatTraffic[_bj279]; if(!_tj279||!isFinite(_tj279.x)||Math.abs(_tj279.x)>1e17) continue; if(Math.abs(_tj279.speed||0)>0.5) continue; var _edx279=_tj279.x-px,_edz279=_tj279.z-pz; var _eq279=Math.sqrt(_edx279*_edx279+_edz279*_edz279); if(_eq279<6.0&&(!best||_eq279<bd)){/*v283*/ bd=_eq279; best={icon:'boat',ok:true}; } } } }catch(e){}/*v279*/ try{ if(typeof mooredBoatsNear==='function'){ var _mb2280=mooredBoatsNear(px,pz); for(var _mk280=0;_mk280<_mb2280.length;_mk280++){ var _mo2280=_mb2280[_mk280]; var _ddx280=_mo2280.x-px,_ddz280=_mo2280.z-pz; var _dq280=Math.sqrt(_ddx280*_ddx280+_ddz280*_ddz280); if(_mo2280.model==='ship'){ if(_dq280<20&&bd>=4.0){ bd=_dq280; best={icon:'ship',ok:true}; } } else if(_dq280<6.0&&(!best||_dq280<bd)){/*v283*/ bd=_dq280; best={icon:'boat',ok:true}; } } } }catch(e){}/*v280*/ if(best) return best; return {icon:'run',ok:false};
}catch(e){ return {icon:'run',ok:false}; } }
var __fbtnT=0, __fbtnCv=null;
function fbtnRefresh(){ try{ var st=fbtnState(); var btn=document.getElementById('fbtn'); if(!btn) return; if(!__fbtnCv){ __fbtnCv=document.createElement('canvas'); __fbtnCv.width=48; __fbtnCv.height=44; __fbtnCv.style.cssText='width:44px;height:40px;'; btn.textContent=''; btn.appendChild(__fbtnCv); } if(btn._ic!==st.icon){ btn._ic=st.icon; try{ const _fu=((typeof VEH_FBTN!=='undefined')&&VEH_FBTN[st.icon])?VEH_FBTN[st.icon]:((typeof VEH_IMG!=='undefined')?VEH_IMG[st.icon]:null); if(_fu){ let _fi=document.getElementById('__fbtnImg'); if(!_fi){ _fi=document.createElement('div'); _fi.id='__fbtnImg'; _fi.style.cssText='width:60px;height:60px;border-radius:50%;overflow:hidden;flex:none;background:#0d1b29;'; var _fc=document.createElement('div'); _fc.id='__fbtnCrop'; _fc.style.cssText='width:60px;height:60px;margin-top:0px;margin-left:0px;overflow:hidden;border-radius:50%;'; var _fp=document.createElement('img'); _fp.id='__fbtnPic'; _fp.style.cssText='width:60px;height:60px;margin-left:0px;margin-top:0px;object-fit:contain;display:block;/*v279 circle fits art*/'; _fc.appendChild(_fp); _fi.appendChild(_fc); btn.appendChild(_fi); try{ btn.style.overflow='hidden'; }catch(e){} }/*v204*/ var _fp2=document.getElementById('__fbtnPic'); if(_fp2) _fp2.src=_fu; _fi.style.display='block'; __fbtnCv.style.display='none'; } else { const _fo=document.getElementById('__fbtnImg'); if(_fo) _fo.style.display='none'; __fbtnCv.style.display='block'; drawVehIcon(__fbtnCv,{icon:st.icon,m:null}); } }catch(e){} }/*v202*/ var ok=!!st.ok; if(btn._ok!==ok){ btn._ok=ok; btn.style.borderColor=ok?'#ffffff':'#ff2a2a'; btn.style.boxShadow=ok?'0 0 10px #ffffff':'0 0 10px #ff2a2a'; } }catch(e){} }
var _limCache='';
function progHudLimits(){ try{ var _nwt235=0; try{ _nwt235=performance.now(); }catch(e){} if(window.__limT&&_nwt235-window.__limT<500) return; window.__limT=_nwt235; try{ if(!document.getElementById('limPulseCss')){ var _st235=document.createElement('style'); _st235.id='limPulseCss'; _st235.textContent='@keyframes limPulse235{0%,100%{background:rgba(255,255,255,.55);}50%{background:rgba(255,255,255,.12);}}/*v242*/ .limPulse{background:rgba(255,255,255,.30);border-radius:4px;padding:0 3px;animation:limPulse235 1.2s infinite;}/*v242*/ .limPulseW{background:rgba(255,255,255,.22);border-radius:4px;padding:0 3px;animation:limPulse235 1.2s infinite;}'; document.head.appendChild(_st235); } }catch(e){} var p=SAVE&&SAVE.prog; if(!p) return; var el=document.getElementById('limits'); if(!el) return; var mx=PROG_ORDER.length-1; var _pdn=''; try{ _pdn=districtAt(playerCar.position.x,playerCar.position.z); }catch(e){} var _allm=false; try{ _allm=(window.__startMode&&window.__startMode.type==='all'); }catch(e){} var _out=(PROG4.indexOf(_pdn)<0)||_allm;/*v240*/ var _minSp=1000000; var _minDone=false; var _sps=[];/*v241*/ for(var i=0;i<PROG4.length;i++){ var dd=(p.d&&p.d[PROG4[i]])||{s:0}; var si=Math.max(0,Math.min(mx,dd.s||0)); var sp=0; try{ sp=VEH_ROSTER()[PROG_ORDER[si]].speed; }catch(e){} _sps.push(sp); if(sp<_minSp) _minSp=sp; } var html=''; for(var j=0;j<PROG4.length;j++){ var _sty='color:'+DISTC(PROG4[j]); if(!_out&&PROG4[j]===_pdn){ _sty+=';background:rgba(255,255,255,.30);border-radius:4px;padding:0 3px;animation:limPulse235 1.2s infinite;'/*v242*/; } if(_out&&!_minDone&&_sps[j]===_minSp){ _minDone=true; _sty='color:#ffffff;background:rgba(255,255,255,.22);border-radius:4px;padding:0 3px;animation:limPulse235 1.2s infinite;'; } html+='<span style="'+_sty+'">'+_sps[j]+'</span>'; if(j<PROG4.length-1) html+=' '; } var _bon=''; if(_out){ _bon='background:rgba(255,255,255,.22);border-radius:4px;padding:0 3px;animation:limPulse235 1.2s infinite;'; } html+=' <span style="color:#ffffff;'+_bon+'">'+(p.bonusPct||0)+'%</span>';/*v237 chip retired: lap counter is exact 10/10 */ if(_limCache!==html){ _limCache=html; el.innerHTML=html; } try{ var cpEl=document.getElementById('checkpoint'); if(cpEl){ var _pdn237='#ffffff'; try{ var _mmd237=null; try{ _mmd237=window.__startMode||null; }catch(e){} if(!(_mmd237&&_mmd237.type==='all')){ var _dn237=districtAt(playerCar.position.x,playerCar.position.z); if(PROG4.indexOf(_dn237)>=0){ _pdn237=DISTC(_dn237); } } }catch(e){} if(cpEl._cc!==_pdn237){ cpEl._cc=_pdn237; cpEl.style.color=_pdn237; try{ var _lc237=document.getElementById('L_cp'); if(_lc237) _lc237.style.color=_pdn237; }catch(e){} } } }catch(e){} }catch(e){} }/*v237*/
/*v190*/
function vehStill(idx,x,z,isPol){ try{ var s=window.__still; if(!s) return false; var p=isPol?s._pol[idx]:s[idx]; if(!p) return false; var dx=x-p[0],dz=z-p[1]; return dx*dx+dz*dz<1.44; }catch(e){ return false; } }
function takeHexOf(t){ try{ if(!t) return null;
if(t.kind==='rec'&&t.rec){ var r=t.rec;
try{ if(r.bodyIM&&r.bodyIM.instanceColor){ var cc=new THREE.Color(); r.bodyIM.getColorAt(r.iid,cc); return cc.getHex(); } }catch(e){}
try{ if(r.bodyIM&&r.bodyIM.material&&r.bodyIM.material.color&&r.bodyIM.material.color.getHex) return r.bodyIM.material.color.getHex(); }catch(e){}
return null; }
var car=(t.kind==='pol')?((t.pp&&t.pp.car)||t.car):t.car;
if(car){ var hx=null; try{ car.traverse(function(o){ try{ if(hx===null&&o.isMesh&&o.material&&o.material.color&&((o.userData&&o.userData.paint)||(typeof carBodyGeo!=='undefined'&&o.geometry===carBodyGeo))) hx=o.material.color.getHex(); }catch(e){} }); }catch(e){} return hx; }
}catch(e){} return null; }
function paintPlayerHex(hex){ try{ playerCar.traverse(function(o){ try{ if(o.isMesh&&o.material&&o.material.color&&((o.userData&&o.userData.paint)||(typeof carBodyGeo!=='undefined'&&o.geometry===carBodyGeo))) o.material.color.setHex(hex); }catch(e){} }); }catch(e){} }
/*v183*/
function roadEnter(model,x,y,z,lbl){ try{ if(window.__leftCar&&window.__leftCar.mesh&&window.__leftCar.mesh.parent) window.__leftCar.mesh.parent.remove(window.__leftCar.mesh); }catch(e){} try{ window.__leftCar=null; }catch(e){}/*v203*/ try{ window.__streetCar=true; try{ window.__lastCar={model:model,x:x,y:y,z:z}; }catch(e){} SAVE.inv.curCar=model; try{ playerSpeed=0; }catch(e){} try{ window.__ride=null; playerCar.visible=true; }catch(e){} try{ if(window.__taken&&typeof window.__taken.hy==='number') playerCar.rotation.y=window.__taken.hy; }catch(e){} playerCar.position.set(x,y,z); writeSave(); rebuildPlayerMesh(); try{ try{ var _rm281=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_rm281!=='boat'&&_rm281!=='boatLow'&&_rm281!=='cabinboat'&&_rm281!=='yacht'&&_rm281!=='ship'&&_rm281!=='shipLow'){ for(var _ri=playerCar.children.length-1;_ri>=0;_ri--){ var _rch=playerCar.children[_ri]; if(_rch&&_rch.userData&&_rch.userData.runner) playerCar.remove(_rch); } } }catch(e){}/*v281 boats keep driver*/ }catch(e){} try{ var _th=(typeof takeHexOf==='function')?takeHexOf(window.__taken):null; if(_th!==null&&_th!==undefined&&typeof paintPlayerHex==='function') paintPlayerHex(_th); }catch(e){}/*v182*//*v183*/ if(typeof renderGarage==='function') renderGarage(); try{ showToast(t('entered316')+' '+lbl,'good'); }catch(e){} }catch(e){} }
function pedExitToFoot(){ try{ if(typeof restoreMoorStatic==='function') restoreMoorStatic(); }catch(e){} try{ var yaw=playerCar.rotation.y,fx=Math.sin(yaw),fz=Math.cos(yaw); var px=playerCar.position.x,pz=playerCar.position.z; var opts=[[px+fz*1.6,pz-fx*1.6],[px-fz*1.6,pz+fx*1.6],[px-fx*2,pz-fz*2]]; var door=null; for(var i=0;i<opts.length;i++){ var nx=opts[i][0],nz=opts[i][1]; var bad=false; try{ if(circleHitsBuilding({x:nx,z:nz},1.0)) bad=true; }catch(e){ bad=true; } if(!bad){ door=[nx,nz]; break; } } try{ if(typeof restoreTakenAt==='function') restoreTakenAt(px,pz,yaw); }catch(e){} try{ window.__lastCar={model:(SAVE&&SAVE.inv&&SAVE.inv.curCar)||'mobil',x:px,y:playerCar.position.y,z:pz}; }catch(e){}/*v182*/try{ var _lm=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||null; if(_lm&&!window.__taken&&!(typeof isPedModel==='function'&&isPedModel(_lm))){ try{ if(window.__leftCar&&window.__leftCar.mesh&&window.__leftCar.mesh.parent) window.__leftCar.mesh.parent.remove(window.__leftCar.mesh); }catch(e){} window.__leftCar=null; try{ var _cl=playerCar.clone(true); _cl.position.copy(playerCar.position); _cl.rotation.copy(playerCar.rotation); _cl.visible=true; _cl.traverse(function(o){ try{ o.visible=true; }catch(e){} }); if(playerCar.parent) playerCar.parent.add(_cl); try{ _cl.traverse(function(_o280){ try{ if(_o280!==_cl&&_o280.userData&&(_o280.userData.runner||_o280.userData.girl)) _o280.visible=false; }catch(e){} }); }catch(e){}/*v280 no driver left in boat*/ window.__leftCar={model:_lm,mesh:_cl,x:px,y:playerCar.position.y,z:pz}; }catch(e){} } }catch(e){}/*v203*/ try{ var _hm0=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_hm0==='heli'||_hm0==='heliLow'){ var _hy0=playerCar.position.y,_bd=null,_bs=-1e9; var _cl0=[[px,pz],[px+fz*1.6,pz-fx*1.6],[px-fz*1.6,pz+fx*1.6],[px-fx*2,pz-fz*2],[px+fz*3.2,pz-fx*3.2],[px-fz*3.2,pz+fx*3.2]]; for(var _ci0=0;_ci0<_cl0.length;_ci0++){ var _cx0=_cl0[_ci0][0],_cz0=_cl0[_ci0][1],_cs0=null; try{ _cs0=pedSupportY(_cx0,_cz0,_hy0); }catch(e){} if(_cs0!==null&&_cs0!==undefined&&_cs0>-1e8&&_cs0<=_hy0+1.0&&_cs0>=_hy0-4.0&&_cs0>_bs){ _bs=_cs0; _bd=[_cx0,_cz0]; } } if(_bd){ door=_bd; } else if(!door){ door=[px,pz]; } } }catch(e){}/*v205*/ try{ var _hm280=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_hm280==='heli'||_hm280==='heliLow'||_hm280==='cessna'||_hm280==='boeing'){ var _sup280=null; try{ _sup280=pedSupportY(px,pz,playerCar.position.y); }catch(e){} if(_sup280===null||_sup280===undefined||_sup280<-1e8){ try{ _sup280=getTerrainY(px,pz); }catch(e){} } if(_sup280!==null&&_sup280!==undefined&&_sup280>-1e8&&(playerCar.position.y-_sup280)>8){ var _sp280=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0); var _yw280=playerCar.rotation.y; window.__ff280={t:0,vx:Math.sin(_yw280)*_sp280,vz:Math.cos(_yw280)*_sp280,vy:0,chute:false}; try{ window.__fallV=0; window.__fallFrom=null; }catch(e){} try{ window.__swim278=true; }catch(e){} try{ if(window.__leftCar&&window.__leftCar.mesh){ var _gs281=window.__leftCar; window.__ghost281={mesh:_gs281.mesh,model:_gs281.model,x:playerCar.position.x,y:playerCar.position.y,z:playerCar.position.z,yaw:playerCar.rotation.y,speed:Math.max(_sp280,10)}; window.__leftCar=null; } }catch(e){}/*v281 ghost keeps flying*/ try{ window.__lastCar=null; }catch(e){}/*v282 no reboard to falling aircraft*/ SAVE.inv.curCar='run'; try{ playerSpeed=0; }catch(e){} try{ writeSave(); }catch(e){} try{ rebuildPlayerMesh(); }catch(e){} try{ if(typeof renderGarage==='function') renderGarage(); }catch(e){} return; } } }catch(e){}/*v280 air bailout: 3s fall then canopy*/ if(door){ var yy=playerCar.position.y; try{ yy=getRoadY(door[0],door[1]); }catch(e){} try{ if(typeof getTerrainY==='function'&&typeof WATER_LEVEL!=='undefined'&&getTerrainY(door[0],door[1])<WATER_LEVEL) yy=WATER_LEVEL+0.4; try{ window.__fallV=0; window.__fallFrom=null; }catch(e){}/*v279*/ }catch(e){}/*v278 water exit floats*/ try{ var _hm=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_hm==='heli'||_hm==='heliLow'){ var _hs=null; try{ _hs=pedSupportY(door[0],door[1],playerCar.position.y); }catch(e){} if(_hs!==null&&_hs!==undefined&&_hs>-1e8&&_hs<=playerCar.position.y+1.0&&_hs>=playerCar.position.y-4.0){ yy=_hs; } else { yy=playerCar.position.y; try{ window.__fallFrom=playerCar.position.y; window.__fallV=0; }catch(e){} } } }catch(e){} playerCar.position.set(door[0],yy,door[1]); } window.__streetCar=false; SAVE.inv.curCar='run'; try{ playerSpeed=0; }catch(e){} writeSave(); rebuildPlayerMesh(); if(typeof renderGarage==='function') renderGarage(); try{ showToast(t('onfoot316'),'good'); }catch(e){} }catch(e){} }
function railBoard(rv,ui){ try{ window.__ride={rv:rv,ui:ui||0}; try{ playerCar.visible=false; }catch(e){} try{ playerSpeed=0; }catch(e){} try{ showToast(rv&&rv.kind==='train'?t('train316'):t('tram316'),'good'); }catch(e){} }catch(e){} }
function railRideTick(dt){ try{ var r=window.__ride; if(!r) return false; var rv=r.rv; if(!rv||!rv.units||typeof railVehicles==='undefined'||railVehicles.indexOf(rv)<0){ window.__ride=null; try{ playerCar.visible=true; }catch(e){} return false; } var un=rv.units[Math.max(0,Math.min(r.ui||0,rv.units.length-1))]; if(!un||un.x===undefined) return false; try{ playerCar.position.set(un.x,(un.y||0)+0.5,un.z); }catch(e){} try{ if(un.yaw!==undefined) playerCar.rotation.y=un.yaw; }catch(e){} try{ playerSpeed=Math.abs((window.__ride&&window.__ride.rv&&window.__ride.rv.speed)||0); }catch(e){} return true;/*v187*/ }catch(e){ return false; } }
function railTryAlight(){ try{ var r=window.__ride; if(!r) return; var rv=r.rv; if(!rv||!((rv.dwell||0)>0)){ try{ showToast(t('waitstop316'),'bad'); }catch(e){} return; } var un=rv.units[Math.max(0,Math.min(r.ui||0,rv.units.length-1))]; window.__ride=null; try{ playerCar.visible=true; }catch(e){} if(un&&un.x!==undefined){ var _ux=un.x,_uz=un.z,_uy=(un.y||0)+0.5; var _cands=[[2.5,0],[-2.5,0],[0,2.5],[0,-2.5]]; var _bx=_ux+2,_bz=_uz,_found=false; for(var _ci=0;_ci<_cands.length;_ci++){ var _cx=_ux+_cands[_ci][0],_cz=_uz+_cands[_ci][1]; var _ok=true; try{ if(circleHitsBuilding({x:_cx,z:_cz},1.0)) _ok=false; }catch(e){ _ok=false; } try{ if(_ok&&onRails(_cx,_cz,1.5)) _ok=false; }catch(e){} try{ if(_ok&&(typeof isOnRoad==='function')&&isOnRoad(_cx,_cz)) _ok=false; }catch(e){} if(_ok){ _bx=_cx; _bz=_cz; _found=true; break; } } try{ playerCar.position.set(_bx,_uy,_bz); }catch(e){} }/*v188*/ SAVE.inv.curCar='run'; try{ playerSpeed=0; }catch(e){} writeSave(); rebuildPlayerMesh(); if(typeof renderGarage==='function') renderGarage(); try{ showToast(t('onfoot316'),'good'); }catch(e){} }catch(e){} }
function tryEnterExit(){ try{ if(typeof window!=='undefined'&&window.__ff280) return; var now=performance.now();/*v282 no F in freefall*/ if(window.__eeT&&now-window.__eeT<600) return; window.__eeT=now; try{ if(typeof ghostSweep==='function') ghostSweep(); }catch(e){} if(window.__ride){ railTryAlight(); return; } var sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0); var cur=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar)||'old'; var foot=false; try{ foot=(typeof isPedModel==='function'&&isPedModel(cur)); }catch(e){} if(!foot&&sp>0.5){ try{ var _hm280b=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if((_hm280b==='heli'||_hm280b==='heliLow'||_hm280b==='cessna'||_hm280b==='boeing')&&typeof pedExitToFoot==='function'){ pedExitToFoot(); return; } }catch(e){} try{ showToast(t('stopfirst316'),'bad'); }catch(e){} return; } if(!foot){ pedExitToFoot(); return; } var px=playerCar.position.x,pz=playerCar.position.z; var rRv=null,rUi=0,rBd=3.0; try{ if(typeof railVehicles!=='undefined'){ for(var i=0;i<railVehicles.length;i++){ var rv=railVehicles[i]; if(!rv||!rv.units) continue; for(var u=0;u<rv.units.length;u++){ var un=rv.units[u]; if(!un||un.x===undefined) continue; var dx=un.x-px,dz=un.z-pz; var q=Math.sqrt(dx*dx+dz*dz); if(q<rBd){ rBd=q; rRv=rv; rUi=u; } } } } }catch(e){} var vModel=null,vX=0,vY=0,vZ=0,vBd=4.0,vLbl='',vArr=null,vIx=-1,vMv=null,vMvi=-1,vTi=-1,vPol=-1; try{ var pc=chunkOf(px,pz); for(var ax=-1;ax<=1;ax++) for(var az=-1;az<=1;az++){ var arr=parkedByChunk.get(chunkKeyOf(pc[0]+ax,pc[1]+az)); if(!arr) continue; for(var pi=0;pi<arr.length;pi++){ var c=arr[pi]; if(c.taken) continue; var _vx=c.x,_vy=c.y,_vz=c.z; try{ var _iv=instXZ(c.bodyIM,c.iid); if(_iv){ _vx=_iv[0]; _vy=_iv[1]; _vz=_iv[2]; } }catch(e){} var ddx=_vx-px,ddz=_vz-pz; var qq=Math.sqrt(ddx*ddx+ddz*ddz); if(qq<vBd){ vBd=qq; vModel=c.model||'mobil'; vX=_vx; vY=_vy; vZ=_vz; vLbl='PARKED'; vArr=arr; vIx=pi; vMv=null; vTi=-1; vPol=-1; } } } }catch(e){}
    try{ var mc=chunkOf(px,pz); for(var mx=-1;mx<=1;mx++) for(var mz=-1;mz<=1;mz++){ var mrecs=moversByChunk.get(chunkKeyOf(mc[0]+mx,mc[1]+mz)); if(!mrecs) continue; for(var mi2=0;mi2<mrecs.length;mi2++){ var mr=mrecs[mi2]; if(mr.taken) continue; if((mr.waitT||0)<1) continue; var _wx=mr.x,_wy=mr.y,_wz=mr.z; try{ var _iw=instXZ(mr.bodyIM,mr.iid); if(_iw){ _wx=_iw[0]; _wy=_iw[1]; _wz=_iw[2]; } }catch(e){} var mdx=_wx-px,mdz=_wz-pz; var mq=Math.sqrt(mdx*mdx+mdz*mdz); if(mq<vBd){ vBd=mq; vModel=mr.model||'mobil'; vX=_wx; vY=_wy; vZ=_wz; vLbl='MOVER'; vMv=mrecs; vMvi=mi2; vArr=null; vTi=-1; vPol=-1; } } } }catch(e){}/*v180*/
    try{ for(var ti=0;ti<trafficCars.length;ti++){ var tc=trafficCars[ti]; var tdx=tc.position.x-px,tdz=tc.position.z-pz; var tq=Math.sqrt(tdx*tdx+tdz*tdz); if(tq<vBd&&!tc.userData.taken&&vehStill(ti,tc.position.x,tc.position.z,false)){ vBd=tq; vModel=tc.userData.model||'mobil'; vX=tc.position.x; vY=tc.position.y; vZ=tc.position.z; vLbl='CAR'; vTi=ti; vArr=null; vMv=null; vPol=-1; } } }catch(e){} try{ if(typeof policeCars!=='undefined'){ for(var pj=0;pj<policeCars.length;pj++){ var pp=policeCars[pj]; var cc=(pp&&pp.car)||pp; if(!cc||!cc.position) continue; var pdx=cc.position.x-px,pdz=cc.position.z-pz; var pq=Math.sqrt(pdx*pdx+pdz*pdz); if(pq<vBd&&!pp.taken&&policeCars.length>1&&vehStill(pj,cc.position.x,cc.position.z,true)){ vBd=pq; vModel='police'; vX=cc.position.x; vY=cc.position.y; vZ=cc.position.z; vLbl='POLICE'; vPol=pj; vArr=null; vMv=null; vTi=-1; } } } }catch(e){} try{ if(typeof __boatTraffic!=='undefined'){ for(var _bi279=0;_bi279<__boatTraffic.length;_bi279++){ var _tb279=__boatTraffic[_bi279]; if(!_tb279||!isFinite(_tb279.x)||Math.abs(_tb279.x)>1e17) continue; if(Math.abs(_tb279.speed||0)>0.5) continue; var _bdx279=_tb279.x-px,_bdz279=_tb279.z-pz; var _bq279=Math.sqrt(_bdx279*_bdx279+_bdz279*_bdz279); if(_bq279<6.0&&(!vModel||_bq279<vBd)){/*v283*/ vBd=_bq279; vModel=(_tb279.model||'boat'); vX=_tb279.x; vY=(_tb279.deckY||0)-((typeof BOAT_DECK_H!=='undefined')?BOAT_DECK_H:1.2); vZ=_tb279.z; vLbl='BOAT'; vArr=null; vMv=null; vTi=-1; vPol=-1; window.__boardBi279=_bi279; window.__moFace280=null; try{ if(_tb279.grp&&_tb279.grp.rotation) window.__moFace280=_tb279.grp.rotation.y; }catch(e){} }/*v289*/ } } }catch(e){}/*v279 board any moored boat*/ try{ if(typeof mooredBoatsNear==='function'){ var _mb280=mooredBoatsNear(px,pz); for(var _mj280=0;_mj280<_mb280.length;_mj280++){ var _mo280=_mb280[_mj280]; var _mdx280=_mo280.x-px,_mdz280=_mo280.z-pz; var _mq280=Math.sqrt(_mdx280*_mdx280+_mdz280*_mdz280); if(_mo280.model==='ship'){ if(_mq280<20&&vBd>=4.0){ vBd=_mq280; vModel=_mo280.model; vX=_mo280.x; vY=_mo280.y; vZ=_mo280.z;/*v286 board the world boat*/ vLbl='MOOR'; vArr=null; vMv=null; vTi=-1; vPol=-1; window.__takenStatic={ck:_mo280.ck,ii:-1,ship:true,x:_mo280.x,z:_mo280.z,face:_mo280.face}; try{ hideMoorStatic(window.__takenStatic); }catch(e){} window.__moFace280=_mo280.face; } }/*v289 no phantom, keep facing*/ else if(_mq280<6.0&&(!vModel||_mq280<vBd)){/*v283*/ vBd=_mq280; vModel=_mo280.model; vX=_mo280.x; vY=_mo280.y; vZ=_mo280.z;/*v286 board the world boat*/ vLbl='MOOR'; vArr=null; vMv=null; vTi=-1; vPol=-1; window.__takenStatic={ck:_mo280.ck,ii:_mo280.ii,ship:false,x:_mo280.x,z:_mo280.z,face:_mo280.face}; try{ hideMoorStatic(window.__takenStatic); }catch(e){} window.__moFace280=_mo280.face; }/*v289*/ } } }catch(e){}/*v280*/ if(rRv&&(!vModel||rBd<=vBd)){ railBoard(rRv,rUi); return; } if(vModel){ try{ if(vLbl==='BOAT'&&typeof __boatTraffic!=='undefined'&&window.__boardBi279!==undefined&&__boatTraffic[window.__boardBi279]){ var _rb279=__boatTraffic[window.__boardBi279]; try{ if(_rb279.grp&&_rb279.grp.parent) _rb279.grp.parent.remove(_rb279.grp); }catch(e){} try{ __boatTraffic.splice(window.__boardBi279,1); }catch(e){} window.__boardBi279=undefined; } }catch(e){} try{ if(vArr&&vIx>=0&&vArr[vIx]){ var _vr=vArr[vIx]; try{ _vr.taken=true; _vr.waitT=0; _vr.x=999999; _vr.z=999999; }catch(e){} try{ hideInstance(_vr.bodyIM,_vr.darkIM,_vr.iid); }catch(e){} window.__taken={kind:'rec',rec:_vr,hy:((_vr.facing===undefined)?0:_vr.facing)}; } else if(vMv&&vMvi>=0&&vMv[vMvi]){ var _mr2=vMv[vMvi]; try{ _mr2.taken=true; _mr2.waitT=0; _mr2.x=999999; _mr2.z=999999; }catch(e){} try{ hideInstance(_mr2.bodyIM,_mr2.darkIM,_mr2.iid); }catch(e){} window.__taken={kind:'rec',rec:_mr2,hy:(function(){ try{ var _p0=samplePath(_mr2.street.path,Math.max(0,Math.min(_mr2.street.path.total,_mr2.s)),false); return Math.atan2(_p0.tx*(_mr2.dir||1),_p0.tz*(_mr2.dir||1)); }catch(e){ return 0; } })()}; } else if(vTi>=0&&trafficCars[vTi]){ var _tc2=trafficCars[vTi]; try{ _tc2.userData.taken=true; }catch(e){} try{ _tc2.position.set(0,-100,0); }catch(e){} try{ _tc2.visible=false; }catch(e){} window.__taken={kind:'traf',car:_tc2,hy:((_tc2&&_tc2.rotation&&typeof _tc2.rotation.y==='number')?_tc2.rotation.y:0)}; } else if(vPol>=0&&policeCars[vPol]){ var _pp2=policeCars[vPol]; try{ _pp2.taken=true; }catch(e){} var _cc2=(_pp2&&_pp2.car)||_pp2; try{ if(_cc2&&_cc2.userData) _cc2.userData.taken=true; }catch(e){} try{ if(_cc2&&_cc2.position) _cc2.position.set(0,-100,0); }catch(e){} try{ if(_cc2) _cc2.visible=false; }catch(e){} window.__taken={kind:'pol',pp:_pp2,car:_cc2,hy:((_cc2&&_cc2.rotation&&typeof _cc2.rotation.y==='number')?_cc2.rotation.y:0)}; } }catch(e){} roadEnter(vModel,vX,vY,vZ,vLbl); try{ if((vLbl==='BOAT'||vLbl==='MOOR')&&typeof paintPlayerHex==='function') paintPlayerHex(0xf2f2f2); }catch(e){} try{ if((vLbl==='MOOR'||vLbl==='BOAT')&&typeof window.__moFace280==='number') playerCar.rotation.y=window.__moFace280; }catch(e){}/*v289 facing like parked*/ return; } if(rRv){ railBoard(rRv,rUi); return; } try{ var _lf=window.__leftCar; if(_lf&&_lf.mesh&&foot){ var _fdx=_lf.x-px,_fdz=_lf.z-pz; if(_fdx*_fdx+_fdz*_fdz<16.0){ var _lm2=_lf.model||'mobil'; try{ if(_lf.mesh.parent) _lf.mesh.parent.remove(_lf.mesh); }catch(e){} window.__leftCar=null; roadEnter(_lm2,_lf.x,((_lf.y===undefined)?playerCar.position.y:_lf.y),_lf.z,'LEFT'); return; } } }catch(e){}/*v203*/ try{ var _lc=window.__lastCar; if(_lc&&foot){ var _ldx=_lc.x-px,_ldz=_lc.z-pz; if(_ldx*_ldx+_ldz*_ldz<12.25){ roadEnter(_lc.model,_lc.x,((_lc.y===undefined)?playerCar.position.y:_lc.y),_lc.z,'LAST'); return; } } }catch(e){} try{ showToast(t('notransport316'),'bad'); }catch(e){}/*v182*/ }catch(e){} }
/*v179*/
function trafficKill(){ try{ if(typeof progDemoteAtPlayer==='function') progDemoteAtPlayer(); }catch(e){} try{ if(typeof progApplyVehicle==='function') progApplyVehicle(); }catch(e){} try{ playerSpeed=0; }catch(e){} try{ gameOver(t('runover')); }catch(e){} }
/*@XINLINE:girl_data*/
function buildGirlMesh(kind){ var g=new THREE.Group(); try{
if(!window.__girlGeo){ window.__girlGeo=[]; for(var b=0;b<GIRL_DATA.b.length;b++){ var e=GIRL_DATA.b[b]; var pg=new THREE.BufferGeometry(); pg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(e.p),3)); pg.setAttribute('normal',new THREE.Float32BufferAttribute(b64F32(e.n),3)); pg.setAttribute('skinIndex',new THREE.Float32BufferAttribute(b64F32(e.s),4)); pg.setAttribute('skinWeight',new THREE.Float32BufferAttribute(b64F32(e.w),4)); pg.setIndex(Array.from(b64U16(e.i))); pg.userData.shared=true; var mt=new THREE.MeshLambertMaterial({color:e.c,skinning:true});/*v187*/ window.__girlGeo.push({g:pg,m:mt}); } }
var meshes=[];
for(var k=0;k<window.__girlGeo.length;k++){ var mm=new THREE.SkinnedMesh(window.__girlGeo[k].g,window.__girlGeo[k].m); mm.userData.ped=true; mm.userData.girl=true; mm.frustumCulled=false; g.add(mm); meshes.push(mm); }
var bones=[]; var mp={};
try{ var J=GIRL_DATA.j; for(var bi=0;bi<J.names.length;bi++){ var bo=new THREE.Object3D(); bo.position.set(J.pos[bi][0]-(J.par[bi]>=0?J.pos[J.par[bi]][0]:0),J.pos[bi][1]-(J.par[bi]>=0?J.pos[J.par[bi]][1]:0),J.pos[bi][2]-(J.par[bi]>=0?J.pos[J.par[bi]][2]:0));/*v207*/ bo.name=J.names[bi]; mp[J.names[bi]]=bo; bones.push(bo); } for(var bj=0;bj<J.names.length;bj++){ if(J.par[bj]>=0) mp[J.names[J.par[bj]]].add(mp[J.names[bj]]); } /*v207 bind=T-pose*/ g.add(mp.hips); g.updateMatrixWorld(true); var sk=new THREE.Skeleton(bones); for(var mi=0;mi<meshes.length;mi++){ try{ meshes[mi].bind(sk); }catch(e){} } g.userData.bones=mp; }catch(e){}
if(kind==='rollers'){ try{ mp.hips.position.y+=0.088; }catch(e){}/*v212*/ if(!window.__girlW){ window.__girlW={w:new THREE.CylinderGeometry(0.035,0.035,0.03,10),p:new THREE.BoxGeometry(0.09,0.025,0.24)}; } var wm=new THREE.MeshLambertMaterial({color:0x14171c}); var wh=new THREE.MeshLambertMaterial({color:0x9aa2ad}); for(var s=-1;s<=1;s+=2){ var _sh=mp[s<0?'shinL':'shinR']; var _sw=new THREE.Vector3(0,0,0); try{ _sh.getWorldPosition(_sw); }catch(e){} var pl=new THREE.Mesh(window.__girlW.p,wm); pl.position.set(0.079*s-_sw.x,0.075-_sw.y,0.09-_sw.z);/*v223*/ pl.userData.ped=true; pl.userData.skate=true; _sh.add(pl); for(var w2=0;w2<2;w2++){ for(var s2=-1;s2<=1;s2+=2){ var whm=new THREE.Mesh(window.__girlW.w,wh); whm.rotation.z=Math.PI/2; whm.position.set(0.079*s+s2*0.032-_sw.x,0.035-_sw.y,(0.03+w2*0.12)-_sw.z);/*v223*/ whm.userData.ped=true; whm.userData.skate=true; _sh.add(whm); } }/*v213*/ }/*v209*/ } if(kind==='bicyc40'){ try{ if(!window.__girlP){ window.__girlP=new THREE.BoxGeometry(0.09,0.03,0.16); } var _pdm224=new THREE.MeshLambertMaterial({color:0x1c1c1e}); for(var _s3224=-1;_s3224<=1;_s3224+=2){ var _sh3224=mp[_s3224<0?'shinL':'shinR']; var _sw3224=new THREE.Vector3(0,0,0); try{ _sh3224.getWorldPosition(_sw3224); }catch(e){} var _pd224=new THREE.Mesh(window.__girlP,_pdm224); _pd224.position.set(0.079*_s3224-_sw3224.x,0.035-_sw3224.y,0.09-_sw3224.z); _pd224.userData.ped=true; _sh3224.add(_pd224); } }catch(e){} }/*v224*/
g.userData.runner=true; g.userData.ped=true; g.userData.girl=true; g.userData.kind=kind;
}catch(e){} return g; }
/*@XINLINE:ride_vespa*/
/*@XINLINE:ride_bicycle*/
/*@XINLINE:tex_bicycle*/
function buildEscooter(){ try{ var g=new THREE.Group(); var silver=new THREE.MeshLambertMaterial({color:0xb9c0c7}); var blue=new THREE.MeshLambertMaterial({color:0x1e5fd6}); var dark=new THREE.MeshLambertMaterial({color:0x23262e}); var black=new THREE.MeshLambertMaterial({color:0x14171c}); function bx(w,h,d,mt,x,y,z){ var m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mt); m.position.set(x,y,z); m.userData.ped=true; g.add(m); return m; } function tb(r1,r2,x1,y1,z1,x2,y2,z2,mt){ var dx=x2-x1,dy=y2-y1,dz=z2-z1; var len=Math.sqrt(dx*dx+dy*dy+dz*dz)||0.001; var m=new THREE.Mesh(new THREE.CylinderGeometry(r1,r2,len,10),mt); m.position.set((x1+x2)/2,(y1+y2)/2,(z1+z2)/2); var d=new THREE.Vector3(dx/len,dy/len,dz/len); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d); m.userData.ped=true; g.add(m); return m; } function wh(x,y,z){ var t=new THREE.Mesh(new THREE.CylinderGeometry(0.10,0.10,0.06,14),black); t.rotation.z=Math.PI/2; t.position.set(x,y,z); t.userData.ped=true; g.add(t); var h=new THREE.Mesh(new THREE.CylinderGeometry(0.035,0.035,0.065,10),silver); h.rotation.z=Math.PI/2; h.position.set(x,y,z); h.userData.ped=true; g.add(h); } bx(0.16,0.05,0.66,dark,0,0.085,0.01); bx(0.14,0.012,0.6,blue,0,0.116,0.01); wh(0,0.10,0.42); wh(0,0.10,-0.38); tb(0.02,0.025,0,0.11,0.38,0,0.55,0.335,silver); tb(0.022,0.022,0,0.55,0.335,0,1.0,0.26,silver); var bar=new THREE.Mesh(new THREE.CylinderGeometry(0.016,0.016,0.6,8),silver); bar.rotation.z=Math.PI/2; bar.position.set(0,1.0,0.26); bar.userData.ped=true; g.add(bar); for(var s=-1;s<=1;s+=2){ var gr=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.09,8),black); gr.rotation.z=Math.PI/2; gr.position.set(s*0.30,1.0,0.26); gr.userData.ped=true; g.add(gr); } bx(0.05,0.03,0.16,dark,0,0.16,-0.30); g.userData.ride=true; return g; }catch(e){ return null; } }
function _cessnaPropSplit(geo,mt){/*v244*/ try{
var pa=geo.getAttribute('position'),na=geo.getAttribute('normal'),ua=geo.getAttribute('uv'),ix=geo.getIndex();
if(!pa||!ix||!ix.count) return null;
var X0=-0.95,X1=0.95,Y0=0.90,Y1=1.60,Z0=-3.96,Z1=-3.74;
var inI=[],outI=[];
for(var t=0;t<ix.count;t+=3){
var a=ix.getX(t),b=ix.getX(t+1),c=ix.getX(t+2);
var ax=pa.getX(a),ay=pa.getY(a),az=pa.getZ(a);
var bx=pa.getX(b),by=pa.getY(b),bz=pa.getZ(b);
var cx=pa.getX(c),cy=pa.getY(c),cz=pa.getZ(c);
if(ax>=X0&&ax<=X1&&ay>=Y0&&ay<=Y1&&az>=Z0&&az<=Z1&&bx>=X0&&bx<=X1&&by>=Y0&&by<=Y1&&bz>=Z0&&bz<=Z1&&cx>=X0&&cx<=X1&&cy>=Y0&&cy<=Y1&&cz>=Z0&&cz<=Z1){inI.push(a,b,c);}else{outI.push(a,b,c);}
}
if(!inI.length) return null;
geo.setIndex(outI);
var _map244={},_nv244=0,_t244=0;
for(_t244=0;_t244<inI.length;_t244++){var _vv244=inI[_t244]; if(_map244[_vv244]===undefined){_map244[_vv244]=_nv244++;}}
var _pp244=new Float32Array(_nv244*3),_nn244=na?new Float32Array(_nv244*3):null,_uu244=ua?new Float32Array(_nv244*2):null;
for(var _kk244 in _map244){var _ww244=_map244[_kk244]; _pp244[_ww244*3]=pa.getX(+_kk244); _pp244[_ww244*3+1]=pa.getY(+_kk244); _pp244[_ww244*3+2]=pa.getZ(+_kk244); if(_nn244){_nn244[_ww244*3]=na.getX(+_kk244); _nn244[_ww244*3+1]=na.getY(+_kk244); _nn244[_ww244*3+2]=na.getZ(+_kk244);} if(_uu244){_uu244[_ww244*2]=ua.getX(+_kk244); _uu244[_ww244*2+1]=ua.getY(+_kk244);}}
var _ni244=[]; for(_t244=0;_t244<inI.length;_t244++){_ni244.push(_map244[inI[_t244]]);}
var pg=new THREE.BufferGeometry();
pg.setAttribute('position',new THREE.Float32BufferAttribute(_pp244,3));
if(_nn244) pg.setAttribute('normal',new THREE.Float32BufferAttribute(_nn244,3));
if(_uu244) pg.setAttribute('uv',new THREE.Float32BufferAttribute(_uu244,2));
pg.setIndex(_ni244);
pg.translate(0,-1.25,3.80);
var pm=new THREE.Mesh(pg,mt);
pm.position.set(0,1.25,-3.80);
return pm;
}catch(e){ return null; } }
function buildRideMesh(model,paintHex){/*v224*/ try{ if(model==='scoot30'&&typeof buildEscooter==='function'){ try{ return buildEscooter(); }catch(e){} } var D=null,useTex=false; if(model==='scoot50'&&typeof RIDE_VESPA!=='undefined') D=RIDE_VESPA; else if(model==='bicyc40'&&typeof RIDE_BICYCLE!=='undefined'){ D=RIDE_BICYCLE; useTex=(typeof TEX_BICYCLE!=='undefined'); } else if(model==='cabinboat'&&typeof RIDE_DUCKY!=='undefined') D=RIDE_DUCKY; else if(model==='moto'&&typeof RIDE_MOTO!=='undefined') D=RIDE_MOTO; else if(model==='yacht'&&typeof RIDE_FASTBOAT!=='undefined') D=RIDE_FASTBOAT; else if(model==='cessna'&&typeof RIDE_CESSNA!=='undefined') D=RIDE_CESSNA; else if(model==='boeing'&&typeof RIDE_BOEING!=='undefined') D=RIDE_BOEING; if(!D||!D.parts) return null; var tex=null; if(useTex){ try{ tex=new THREE.TextureLoader().load(TEX_BICYCLE); }catch(e){} } var g=new THREE.Group(); for(var i=0;i<D.parts.length;i++){ var e=D.parts[i]; var geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(e.p),3)); geo.setAttribute('normal',new THREE.Float32BufferAttribute(b64F32(e.n),3)); if(e.u) geo.setAttribute('uv',new THREE.Float32BufferAttribute(b64F32(e.u),2)); geo.setIndex(e.w32?Array.from(b64U32(e.i)):Array.from(b64U16(e.i))); var mt=(tex?new THREE.MeshLambertMaterial({map:tex}):new THREE.MeshLambertMaterial({color:(((model==='scoot50'&&e.c===12592935)||(model==='moto'&&e.c===16711680))&&typeof paintHex==='number'&&paintHex>0)?paintHex:e.c/*v225*/}));/*v224*/ if(model==='bicyc40'&&tex&&typeof paintHex==='number'&&paintHex>0){ try{ mt.color.setHex(paintHex); }catch(e2){} }/*v226*/ if(e.o!==undefined&&e.o<0.99){ try{ mt.transparent=true; mt.opacity=e.o; }catch(e2){} } if(model==='cabinboat'&&e.c===9921061){ try{ var _pa228=geo.getAttribute('position'),_ix228=geo.getIndex(),_kp228=[]; for(var _t3228=0;_t3228<_ix228.count;_t3228+=3){ var _v0228=_ix228.getX(_t3228),_v1228=_ix228.getX(_t3228+1),_v2228=_ix228.getX(_t3228+2); var _n228=0; if(_pa228.getX(_v0228)>0.89&&_pa228.getX(_v0228)<1.59&&_pa228.getY(_v0228)>1.55&&_pa228.getY(_v0228)<2.71&&_pa228.getZ(_v0228)<-6.5) _n228++; if(_pa228.getX(_v1228)>0.89&&_pa228.getX(_v1228)<1.59&&_pa228.getY(_v1228)>1.55&&_pa228.getY(_v1228)<2.71&&_pa228.getZ(_v1228)<-6.5) _n228++; if(_pa228.getX(_v2228)>0.89&&_pa228.getX(_v2228)<1.59&&_pa228.getY(_v2228)>1.55&&_pa228.getY(_v2228)<2.71&&_pa228.getZ(_v2228)<-6.5) _n228++; if(_n228<3){ _kp228.push(_v0228,_v1228,_v2228); } } geo.setIndex(_kp228); }catch(e){} }/*v228*/ if(model==='cabinboat'&&e.c===9534761){ continue; }/*v229*/ if(model==='cessna'&&typeof _cessnaPropSplit==='function'){ try{ var _ps243=_cessnaPropSplit(geo,mt); if(_ps243){ _ps243.userData.ped=true; g.add(_ps243); g.userData.prop=_ps243; } }catch(_e243){} } var mm=new THREE.Mesh(geo,mt); mm.userData.ped=true; if(e.stand){ mm.userData.stand=true; mm.visible=false; } g.add(mm); } if(model==='cabinboat'){ try{ g.scale.setScalar(0.5); }catch(e){} }/*v223*/ if(model==='bicyc40'){ try{ g.rotation.y=Math.PI; }catch(e){} }/*v224*/ if(model==='moto'){ try{ g.rotation.y=Math.PI; }catch(e){} }/*v243*/ if(model==='cessna'){ try{ g.rotation.y=Math.PI; }catch(e){} }/*v225*/ if(model==='cabinboat'){ try{ var _cv226=document.createElement('canvas'); _cv226.width=512; _cv226.height=160; var _cx226=_cv226.getContext('2d'); _cx226.fillStyle='#eab71c'; _cx226.strokeStyle='#6b4e00';/*v228*/ _cx226.lineWidth=6; _cx226.font='bold 68px Arial,sans-serif'; _cx226.textAlign='center'; _cx226.textBaseline='middle'; _cx226.strokeText('ERECTOR',256,52); _cx226.fillText('ERECTOR',256,52); _cx226.strokeText('RECORDS',256,112); _cx226.fillText('RECORDS',256,112); var _tx226=new THREE.CanvasTexture(_cv226); var _dc226=new THREE.Mesh(new THREE.PlaneGeometry(1.5,0.55)/*v229*/,new THREE.MeshBasicMaterial({map:_tx226,transparent:true})); _dc226.position.set(-1.075,2.7,-8.12);/*v229*/ _dc226.rotation.y=Math.PI; _dc226.userData.ped=true; g.add(_dc226); }catch(e){} }/*v226*/ if(model==='scoot50'){ try{ var _tireM=new THREE.MeshLambertMaterial({color:0x151515}); var _rimM=new THREE.MeshLambertMaterial({color:0xb9bec6}); var _seatM=new THREE.MeshLambertMaterial({color:0x1c1c1e}); var _lampM=new THREE.MeshLambertMaterial({color:0xffc93c}); var _trimM=new THREE.MeshLambertMaterial({color:0xf2f2f2}); for(var _w224=0;_w224<2;_w224++){ var _wz224=_w224?0.60:-0.55;/*v225*/ var _tire224=new THREE.Mesh(new THREE.TorusGeometry(0.18,0.07,8,18),_tireM); _tire224.rotation.y=Math.PI/2; _tire224.position.set(0,0.25,_wz224); _tire224.userData.ped=true; g.add(_tire224); var _hub224=new THREE.Mesh(new THREE.CylinderGeometry(0.09,0.09,0.17,12),_rimM); _hub224.rotation.z=Math.PI/2; _hub224.position.set(0,0.25,_wz224); _hub224.userData.ped=true; g.add(_hub224); } var _seat224=new THREE.Mesh(new THREE.BoxGeometry(0.24,0.09,0.45),_seatM); _seat224.position.set(0,0.82,-0.38); _seat224.userData.ped=true; g.add(_seat224); for(var _gr224=-1;_gr224<=1;_gr224+=2){ var _grip224=new THREE.Mesh(new THREE.CylinderGeometry(0.02,0.02,0.09,8),_seatM); _grip224.rotation.z=Math.PI/2; _grip224.position.set(_gr224*0.31,0.95,0.21); _grip224.userData.ped=true; g.add(_grip224); } var _lamp224=new THREE.Mesh(new THREE.SphereGeometry(0.07,10,8),_lampM); _lamp224.position.set(0,0.98,0.28);/*v225*/ _lamp224.userData.ped=true; g.add(_lamp224); var _rim224=new THREE.Mesh(new THREE.TorusGeometry(0.06,0.015,6,16)/*v227*/,_trimM); _rim224.position.set(0,0.98,0.31);/*v227*//*v225*/ _rim224.userData.ped=true; g.add(_rim224); }catch(e){} }/*v224*/ g.userData.ride=true; return g; }catch(e){ return null; } }/*v213*/
/*@XINLINE:ride_ducky*/
/*@XINLINE:ride_moto*/
/*@XINLINE:ride_fastboat*/
/*@XINLINE:ride_cessna*/
/*@XINLINE:ride_boeing*/
function buildPedMesh(kind){ try{ if(typeof GIRL_DATA!=='undefined'&&GIRL_DATA) return buildGirlMesh(kind); }catch(e){} return buildRunnerMesh(kind); }
/*v186*/
function poseGirlBones(g){ try{
try{ var _sp225=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0); var _par225=g.parent; if(_par225&&_par225.children){ for(var _ci225=0;_ci225<_par225.children.length;_ci225++){ var _rg225=_par225.children[_ci225]; if(_rg225&&_rg225.userData&&_rg225.userData.ride&&_rg225.children){ for(var _si225=0;_si225<_rg225.children.length;_si225++){ var _sm225=_rg225.children[_si225]; if(_sm225&&_sm225.userData&&_sm225.userData.stand){ _sm225.visible=_sp225<0.5; } } } } } }catch(e){}/*v225*/
var B=g.userData.bones; if(!B) return;
var sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0);
var t=performance.now()/1000;
var k=g.userData.kind;
B.armL.rotation.z=1.5; B.armR.rotation.z=-1.5; B.foreL.rotation.z=0.15; B.foreR.rotation.z=-0.15; B.foreL.rotation.x=0; B.foreR.rotation.x=0; B.head.rotation.set(0,0,0);/*v207*/
if(k==='scoot30'||k==='yacht'){ if(k==='scoot30'){B.hips.position.y=1.04;/*v291 sim*/}else if(k==='yacht'){B.hips.position.y=1.79;}/*v223*/ if(k==='scoot30'){B.thighL.rotation.x=0.13;B.thighR.rotation.x=-0.22;B.shinL.rotation.x=-0.08;B.shinR.rotation.x=0.27;}/*v218*/else{B.thighL.rotation.x=-0.12;B.thighR.rotation.x=-0.12;B.shinL.rotation.x=0.15;B.shinR.rotation.x=0.15;}/*v217*/ if(k!=='scoot30'){B.foreL.rotation.x=-0.15;B.foreR.rotation.x=-0.15;} if(k==='scoot30'){B.armL.rotation.x=-0.80;B.armR.rotation.x=-0.80;/*v291*/B.armL.rotation.z=1.1;B.armR.rotation.z=-1.1;/*v224*/B.foreL.rotation.x=0.1;B.foreR.rotation.x=0.1;B.foreL.rotation.y=0.5;B.foreR.rotation.y=-0.5;/*v220*/}/*v219*/else{B.armL.rotation.x=-0.6;B.armR.rotation.x=-0.6;B.armL.rotation.z=1.0;B.armR.rotation.z=-1.0;} if(k==='scoot30'){B.hips.position.z=-0.08;B.waist.rotation.set(0.45,0,0);/*v291*//*v224*/B.chest.rotation.set(0.12,0,0);B.neck.rotation.set(-0.32,0,0);}else{B.waist.rotation.set(0.05,0,0);/*v291 gaze fwd-down*/B.chest.rotation.set(0.03,0,0);B.neck.rotation.set(-0.03,0,0);}B.head.rotation.set(0,0,0); g.position.y=Math.abs(Math.sin(t*9))*0.008*Math.min(1,sp); g.rotation.x=0; g.rotation.z=0; return; }/*v213*/
if(k==='cabinboat'||k==='boat'||k==='bicyc40'||k==='scoot50'||k==='moto'){ B.thighL.rotation.x=-1.5;/*v223*/ B.thighR.rotation.x=-1.5; B.shinL.rotation.x=1.45; B.shinR.rotation.x=1.45; if(k==='boat'){ B.thighL.rotation.x=-1.5; B.thighR.rotation.x=-1.5; B.shinL.rotation.x=0.1; B.shinR.rotation.x=0.1; }/*v226*/ if(k==='bicyc40'){ B.hips.position.y=1.02; g.position.z=-0.20;/*v291 sim: butt on saddle*//*v227*/ B.armL.rotation.x=-1.80; B.armR.rotation.x=-1.80;/*v291*//*v227*/ B.armL.rotation.z=1.33; B.armR.rotation.z=-1.33;/*v291*/ B.foreL.rotation.x=-0.65; B.foreR.rotation.x=-0.65; B.waist.rotation.set(0.80,0,0);/*v291*//*v227*/ B.chest.rotation.set(0.15,0,0); B.neck.rotation.set(-0.70,0,0);/*v291*/ B.head.rotation.set(0,0,0); var _pedPh224=t*(3+sp*0.8),_peds1=Math.sin(_pedPh224),_peds2=Math.sin(_pedPh224+Math.PI); B.thighL.rotation.x=-1.05+0.45*_peds1; B.thighR.rotation.x=-1.05+0.45*_peds2; B.shinL.rotation.x=1.05-0.40*_peds1; B.shinR.rotation.x=1.05-0.40*_peds2; }/*v224*/ else { if(k==='scoot50'){ B.hips.position.y=0.89; g.position.z=-0.28;/*v291 sim*/ B.armL.rotation.x=-1.275; B.armR.rotation.x=-1.275;/*v291*/ B.armL.rotation.z=1.217; B.armR.rotation.z=-1.217;/*v291*/ B.foreL.rotation.x=-0.30; B.foreR.rotation.x=-0.30; B.waist.rotation.set(0.40,0,0);/*v291*/ B.chest.rotation.set(0.06,0,0);/*v291*/ B.neck.rotation.set(-0.31,0,0);/*v291*/ B.head.rotation.set(0,0,0); }/*v224*/ else if(k==='moto'){ B.hips.position.y=0.80; g.position.z=-0.15; B.thighL.rotation.x=0.45; B.thighR.rotation.x=0.45; B.shinL.rotation.x=2.00; B.shinR.rotation.x=2.00;/*v227*/ B.armL.rotation.x=-0.95; B.armR.rotation.x=-0.95; B.armL.rotation.z=1.30; B.armR.rotation.z=-1.30;/*v227*/ B.foreL.rotation.x=-0.40; B.foreR.rotation.x=-0.40; B.waist.rotation.set(0.55,0,0); B.chest.rotation.set(0.25,0,0); B.neck.rotation.set(-0.35,0,0);/*v227*/ B.head.rotation.set(0,0,0); }/*v226*/ else if(k==='cabinboat'){ B.hips.position.y=1.70; }/*v226*/ else if(k==='boat'){ B.hips.position.y=0.75; }/*v226*//*v223*/ if(k==='cabinboat'){ B.armL.rotation.x=-0.7; B.armR.rotation.x=-0.7; B.armL.rotation.z=1.2; B.armR.rotation.z=-1.2; B.foreL.rotation.x=-0.15; B.foreR.rotation.x=-0.15; } else if(k==='boat'){ B.armL.rotation.x=-0.6; B.armR.rotation.x=-0.6; B.armL.rotation.z=1.5; B.armR.rotation.z=-1.5; B.foreL.rotation.x=-0.1; B.foreR.rotation.x=-0.1; B.foreL.rotation.y=0.5; B.foreR.rotation.y=-0.5; }/*v225*/ else if(k==='bicyc40'||k==='scoot50'||k==='moto'){ } else { B.armL.rotation.x=-1.0; B.armR.rotation.x=-1.0; B.armL.rotation.z=1.3; B.armR.rotation.z=-1.3; B.foreL.rotation.x=-0.2; B.foreR.rotation.x=-0.2; }/*v224*/ if(k==='cabinboat'){ B.thighL.rotation.z=0.12; B.thighR.rotation.z=-0.12; B.waist.rotation.set(0.30,0,0); B.chest.rotation.set(0.12,0,0); B.neck.rotation.set(-0.10,0,0);/*v226*/ g.position.z=-0.75; g.position.x=-0.55;/*v227*/ } else if(k==='boat'){ B.waist.rotation.set(0.12,0,0); B.chest.rotation.set(0.06,0,0); B.neck.rotation.set(-0.06,0,0); g.position.z=-0.2; } else if(k==='bicyc40'||k==='scoot50'||k==='moto'){ } else { B.waist.rotation.set(0.1,0,0); B.chest.rotation.set(0.05,0,0); B.neck.rotation.set(-0.05,0,0); }/*v224*/ B.head.rotation.set(0,0,0); }/*v213*/ g.position.y=Math.sin(t*9)*0.008*Math.min(1,sp); g.rotation.x=0; g.rotation.z=0; return; }
if(k==='rollers'){ var f=Math.min(1,sp/4),w=t*(2.5+sp*0.9),s=Math.sin(w); B.thighL.rotation.x=-0.18+s*0.25*f; B.thighR.rotation.x=-0.18-s*0.25*f; B.shinL.rotation.x=0.24-s*0.25*f; B.shinR.rotation.x=0.24+s*0.25*f; B.foreL.rotation.x=-0.35; B.foreR.rotation.x=-0.35; B.armL.rotation.x=-0.15-s*0.3*f; B.armR.rotation.x=-0.15+s*0.3*f; B.armL.rotation.z=1.35; B.armR.rotation.z=-1.35; B.waist.rotation.set(0.12,0,0); B.chest.rotation.set(0.06,0,0); B.neck.rotation.set(-0.1,0,0); g.position.y=Math.abs(Math.sin(w))*0.02*f; g.rotation.x=0.05+sp*0.005; g.rotation.z=s*0.015*f; try{ for(var _sd=0;_sd<2;_sd++){ var _sn=_sd?'shinR':'shinL'; var _th=B[_sd?'thighR':'thighL'].rotation.x,_sa=B[_sn].rotation.x; var _ch=B[_sn].children; for(var _si=0;_si<_ch.length;_si++){ var _o=_ch[_si]; if(_o&&_o.userData&&_o.userData.skate) _o.rotation.x=-(_th+_sa)-g.rotation.x; } } }catch(e){} return; }/*v211*/
if(typeof window!=='undefined'&&window.__chuteM){ B.hips.position.y=0.94; g.position.y=0; g.rotation.x=0; g.rotation.z=0; B.waist.rotation.set(0.1,0,0); B.chest.rotation.set(0.05,0,0); B.neck.rotation.set(-0.15,0,0); B.head.rotation.set(0,0,0); B.armL.rotation.x=-1.57; B.armR.rotation.x=-1.57; B.armL.rotation.z=0.94; B.armR.rotation.z=-0.94; B.foreL.rotation.x=-0.35; B.foreR.rotation.x=-0.35;/*v296 grip*/ B.thighL.rotation.x=0.15; B.thighR.rotation.x=0.15; B.shinL.rotation.x=0.25; B.shinR.rotation.x=0.25; return; }/*v281 canopy: hands up on risers*/ if(typeof window!=='undefined'&&window.__swim278){ var wS279=t*7.0,sS279=Math.sin(wS279),cS279=Math.sin(wS279+Math.PI); B.hips.position.y=0.94; g.position.y=-0.02+Math.abs(cS279)*0.04; g.rotation.x=1.45; g.rotation.z=sS279*0.06; B.waist.rotation.set(0.1,0,0); B.chest.rotation.set(0.05,0,0); B.neck.rotation.set(-0.7,0,0); B.head.rotation.set(0,0,0); B.armL.rotation.x=2.6*sS279; B.armR.rotation.x=2.6*cS279; B.foreL.rotation.x=-0.5+0.4*Math.max(0,sS279);/*v280 arms forward windmill, no z-twist*/ B.foreR.rotation.x=-0.5+0.4*Math.max(0,cS279); B.thighL.rotation.x=0.5+0.35*Math.sin(wS279*2.0); B.thighR.rotation.x=0.5+0.35*Math.sin(wS279*2.0+Math.PI); B.shinL.rotation.x=0.5+0.25*sS279; B.shinR.rotation.x=0.5+0.25*cS279; return; }/*v279 freestyle: prone crawl, windmill arms, flutter kick*/ var f3=Math.min(1,sp/2.5),w3=t*(4+sp*2.4),s3=Math.sin(w3);
if(f3<0.05){ B.thighL.rotation.x*=0.9; B.thighR.rotation.x*=0.9; B.shinL.rotation.x*=0.9; B.shinR.rotation.x*=0.9; B.armL.rotation.x*=0.9; B.armR.rotation.x*=0.9; B.foreL.rotation.x*=0.9; B.foreR.rotation.x*=0.9; B.waist.rotation.y*=0.9; B.chest.rotation.y*=0.9; B.neck.rotation.x*=0.9; g.position.y*=0.9; g.rotation.x*=0.9; g.rotation.z*=0.9; B.armL.rotation.z+=(1.5-B.armL.rotation.z)*0.1; B.armR.rotation.z+=(-1.5-B.armR.rotation.z)*0.1; B.chest.rotation.x=Math.sin(t*2)*0.02; B.armL.rotation.x=Math.sin(t*2)*0.03; B.armR.rotation.x=-Math.sin(t*2)*0.03; }/*v201*/
else { B.thighL.rotation.x=s3*0.7*f3; B.thighR.rotation.x=-s3*0.7*f3; B.shinL.rotation.x=Math.max(0,-s3)*1.05*f3+0.03; B.shinR.rotation.x=Math.max(0,s3)*1.05*f3+0.03;/*v227*/ B.armL.rotation.x=-s3*0.55*f3; B.armR.rotation.x=s3*0.55*f3; B.foreL.rotation.x=-0.25-Math.max(0,s3)*0.35*f3; B.foreR.rotation.x=-0.25-Math.max(0,-s3)*0.35*f3; B.waist.rotation.y=s3*0.1*f3; B.chest.rotation.y=-s3*0.12*f3; B.chest.rotation.x=0.06*f3; B.neck.rotation.x=-0.06*f3; B.head.rotation.y=s3*0.05*f3; g.position.y=Math.abs(Math.cos(w3))*0.05*f3;/*v226*/ g.rotation.x=0.04+sp*0.006; g.rotation.z=s3*0.02*f3; }
}catch(e){} }
/*v186*/
function girlAnim(g){ try{ if(g.userData.bones&&typeof poseGirlBones==='function'){ poseGirlBones(g); return; } var sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0); var t=performance.now()/1000; var k=g.userData.kind;
if(k==='rollers'){ var f=Math.min(1,sp/4); var w=t*(2.5+sp*0.9); g.position.y=Math.abs(Math.sin(w))*0.015*f; g.rotation.x=0.1+sp*0.006; g.rotation.z=Math.sin(w)*0.02*f; }
else { var f3=Math.min(1,sp/2.5); if(f3<0.05){ g.position.y*=0.9; g.rotation.x*=0.9; g.rotation.z*=0.9; } else { var w3=t*(4+sp*2.4); g.position.y=Math.abs(Math.sin(w3))*0.04*f3; g.rotation.x=0.05+sp*0.008; g.rotation.z=Math.sin(w3)*0.03*f3; } }
}catch(e){} }
/*v185*/
function buildRunnerMesh(kind){ var g=new THREE.Group(); try{ if(!window.__pedMat){ window.__pedMat={skin:new THREE.MeshLambertMaterial({color:0xd9a066}),shirt:new THREE.MeshLambertMaterial({color:(window.__skinCur||0x1976d2)}),pants:new THREE.MeshLambertMaterial({color:0x2b3440}),shoe:new THREE.MeshLambertMaterial({color:0x14171c}),wheel:new THREE.MeshLambertMaterial({color:0x9aa2ad})}; } if(!window.__pedGeo){ var tg=new THREE.BoxGeometry(0.13,0.5,0.13); tg.translate(0,-0.25,0); var sh=new THREE.BoxGeometry(0.12,0.45,0.12); sh.translate(0,-0.225,0); var am=new THREE.BoxGeometry(0.11,0.55,0.11); am.translate(0,-0.275,0); window.__pedGeo={torso:new THREE.BoxGeometry(0.42,0.55,0.24),head:new THREE.SphereGeometry(0.13,12,10),cap:new THREE.BoxGeometry(0.15,0.07,0.2),thigh:tg,shin:sh,arm:am,shoeB:new THREE.BoxGeometry(0.13,0.1,0.26),bootB:new THREE.BoxGeometry(0.14,0.16,0.3),wheel:new THREE.CylinderGeometry(0.035,0.035,0.03,10)}; } var M=window.__pedMat,G=window.__pedGeo; var sit=(kind==='scoot30'||kind==='bicyc40'||kind==='scoot50'); var roll=(kind==='rollers'); function mk(geo,mat,x,y,z){ var m=new THREE.Mesh(geo,mat); m.position.set(x,y,z); m.userData.ped=true; g.add(m); return m; } var hipY=sit?0.75:(roll?1.04:0.95); var torso=mk(G.torso,M.shirt,0,hipY+0.32,0); var head=mk(G.head,M.skin,0,hipY+0.78,0); var cap=mk(G.cap,M.shirt,0,hipY+0.9,-0.02); var aL=mk(G.arm,M.shirt,-0.28,hipY+0.52,0); var aR=mk(G.arm,M.shirt,0.28,hipY+0.52,0); function leg(side){ var t=new THREE.Mesh(G.thigh,M.pants); t.position.set(0.12*side,hipY,0); t.userData.ped=true; g.add(t); var s=new THREE.Mesh(G.shin,M.pants); s.position.set(0,-0.5,0); s.userData.ped=true; t.add(s); var f; if(roll){ f=new THREE.Mesh(G.bootB,M.shoe); f.position.set(0,-0.46,0.04); f.userData.ped=true; s.add(f); for(var w=0;w<4;w++){ var wh=new THREE.Mesh(G.wheel,M.wheel); wh.rotation.z=Math.PI/2; wh.position.set(0,-0.06,-0.105+w*0.07); wh.userData.ped=true; f.add(wh); } } else { f=new THREE.Mesh(G.shoeB,M.shoe); f.position.set(0,-0.46,0.05); f.userData.ped=true; s.add(f); } return {t:t,s:s}; } var L=leg(-1),R=leg(1); if(sit){ L.t.rotation.x=-1.5; R.t.rotation.x=-1.5; L.s.rotation.x=1.4; R.s.rotation.x=1.4; aL.rotation.x=-0.9; aR.rotation.x=-0.9; torso.rotation.x=0.08; } if(roll){ aL.rotation.x=0.5; aR.rotation.x=0.5; } g.userData.runner=true; g.userData.ped=true; g.userData.kind=kind; g.userData.rig={aL:aL,aR:aR,tL:L.t,tR:R.t,sL:L.s,sR:R.s}; }catch(e){} return g; }
function animatePed(dt){ try{ if(!playerCar||!playerCar.children) return; var g=null; for(var i=0;i<playerCar.children.length;i++){ var c=playerCar.children[i]; if(c&&c.userData&&c.userData.runner){ g=c; }/*v201 last*/ } if(g){ try{ var _nowG=performance.now(); if(!window.__gsT||_nowG-window.__gsT>4000){ window.__gsT=_nowG; if(typeof ghostSweep==='function') ghostSweep(); } }catch(e){} if(g.userData.girl){ try{ girlAnim(g); }catch(e){} } else { var rig=g.userData.rig,kind=g.userData.kind; var sp=Math.abs(typeof playerSpeed!=='undefined'?playerSpeed:0); var t=performance.now()/1000; if(kind==='scoot30'||kind==='bicyc40'||kind==='scoot50'){ g.position.y=Math.sin(t*9)*0.008*Math.min(1,sp); } else if(kind==='rollers'){ var f=Math.min(1,sp/4); var w=t*(2.5+sp*0.9); var s2=Math.sin(w)*0.45*f; rig.tL.rotation.x=s2; rig.tR.rotation.x=-s2; rig.sL.rotation.x=0.15+Math.max(0,-Math.sin(w))*0.5*f; rig.sR.rotation.x=0.15+Math.max(0,Math.sin(w))*0.5*f; rig.aL.rotation.x=0.5-s2*0.5; rig.aR.rotation.x=0.5+s2*0.5; g.rotation.x=0.1+sp*0.006; } else if(typeof window!=='undefined'&&window.__chuteM){ g.rotation.x=0; g.rotation.z=0; g.position.y=0; rig.aL.rotation.x=-1.57; rig.aR.rotation.x=-1.57; rig.aL.rotation.z=0.94; rig.aR.rotation.z=-0.94;/*v283*//*v296 grip*/ rig.tL.rotation.x=0.15; rig.tR.rotation.x=0.15; rig.sL.rotation.x=0.25; rig.sR.rotation.x=0.25; }/*v281*/ else if(typeof window!=='undefined'&&window.__swim278){ var wSr279=t*7.0,sSr279=Math.sin(wSr279); g.rotation.x=1.45; g.rotation.z=sSr279*0.06; g.position.y=-0.02+Math.abs(Math.sin(wSr279+Math.PI))*0.04; rig.tL.rotation.x=0.5+0.35*Math.sin(wSr279*2.0); rig.tR.rotation.x=0.5+0.35*Math.sin(wSr279*2.0+Math.PI); rig.sL.rotation.x=0.5+0.25*sSr279; rig.sR.rotation.x=0.5+0.25*Math.sin(wSr279+Math.PI); rig.aL.rotation.x=2.4*sSr279; rig.aR.rotation.x=2.4*Math.sin(wSr279+Math.PI); }/*v279*/ else { var f3=Math.min(1,sp/2.5); if(f3<0.05){ rig.tL.rotation.x*=0.9; rig.tR.rotation.x*=0.9; rig.sL.rotation.x*=0.9; rig.sR.rotation.x*=0.9; rig.aL.rotation.x*=0.9; rig.aR.rotation.x*=0.9; g.rotation.x*=0.9; } else { var w3=t*(4+sp*2.4); var s3=Math.sin(w3)*0.75*f3; rig.tL.rotation.x=s3; rig.tR.rotation.x=-s3; rig.sL.rotation.x=Math.max(0,-Math.sin(w3))*1.1*f3+0.03; rig.sR.rotation.x=Math.max(0,Math.sin(w3))*1.1*f3+0.03; rig.aL.rotation.x=-s3*0.75; rig.aR.rotation.x=s3*0.75; g.rotation.x=0.05+sp*0.008; } } } }/*v185*/ try{ var _nowS=performance.now(); if(!window.__stillT||_nowS-window.__stillT>800){ window.__stillT=_nowS; var _sp=[]; try{ for(var _si2=0;_si2<trafficCars.length;_si2++){ var _cc2=trafficCars[_si2]; _sp.push([_cc2.position.x,_cc2.position.z]); } }catch(e){} var _pp2=[]; try{ for(var _sj=0;_sj<policeCars.length;_sj++){ var _pc2=policeCars[_sj]; var _c3=(_pc2&&_pc2.car)||_pc2; _pp2.push([_c3.position.x,_c3.position.z]); } }catch(e){} _sp._pol=_pp2; window.__still=_sp; } }catch(e){}/*v179*/
    try{ var _nowF=performance.now(); if(!window.__fbtnT||_nowF-window.__fbtnT>500){ window.__fbtnT=_nowF; if(typeof fbtnRefresh==='function') fbtnRefresh(); } }catch(e){}/*v190*/
    var txt=null; try{ var _phe=document.getElementById('progHud'); if(_phe) _phe.style.display='none'; }catch(e){}/*v187*/ }catch(e){} }
/*v177 end*/
const SAVE_KEY='carChaseSaveV1';
let SAVE=null;
function saveDef(){ return {settings:{music:70,sfx:80,siren:70,engine:70,crash:80,quality:(PERF_LOW?1:3),lang:'uk',cam:0,hint:'easy',musicOn:true,sfxOn:true},stats:{dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,distr:[]},ach:{},inv:{skins:['blue'],codes:[],curCar:'run',turbo:false,ghost:false,cur:'blue'},coins:0,v:3,prog:progDef()}; }
function loadSave(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; try{ if(typeof SAVE.coins!=='number') SAVE.coins=0; score=SAVE.coins|0; try{ roundStart311=score|0; }catch(e){} try{ stageStart316=score|0; }catch(e){} }catch(e){} try{ if(!s.prog||s.v!==3){ var _L=s.settings.lang,_a=s.settings.music,_b=s.settings.sfx,_c=s.settings.siren,_d=s.settings.engine,_e=s.settings.crash,_f=s.settings.musicOn,_g=s.settings.sfxOn,_h=s.settings.hint; SAVE=saveDef(); SAVE.settings.lang=_L||'uk'; SAVE.settings.music=(+_a||0); SAVE.settings.sfx=(+_b||0); SAVE.settings.siren=(_c===undefined?70:_c); SAVE.settings.engine=(_d===undefined?70:_d); SAVE.settings.crash=(_e===undefined?80:_e); SAVE.settings.musicOn=(_f===undefined?true:_f); SAVE.settings.sfxOn=(_g===undefined?true:_g); if(_h) SAVE.settings.hint=_h; SAVE.inv.curCar='run'; } }catch(e){} if(!SAVE.inv.skins.includes('blue'))SAVE.inv.skins.unshift('blue');
        if(!SAVE.inv.curCar)SAVE.inv.curCar='old';
        if(SAVE.settings.siren===undefined)SAVE.settings.siren=70;
        if(SAVE.settings.engine===undefined)SAVE.settings.engine=70;
        if(SAVE.settings.crash===undefined)SAVE.settings.crash=80;
        if(typeof SAVE.settings.quality!=='number'||SAVE.settings.quality>3){ const _q=SAVE.settings.quality; SAVE.settings.quality=(_q>=85?3:(_q>=55?2:(_q>=25?1:0))); }
        if(SAVE.stats.esc5&&!SAVE.stats.esc10)SAVE.stats.esc10=SAVE.stats.esc5;
        if(!SAVE.settings.hint)SAVE.settings.hint='easy';
        if(SAVE.settings.musicOn===undefined)SAVE.settings.musicOn=true;
        if(SAVE.settings.sfxOn===undefined)SAVE.settings.sfxOn=true;
        try{ensureModeStats();}catch(e){}
        return; } }catch(e){} SAVE=saveDef(); }
function writeSave(){ try{ if(typeof SAVE!=='undefined'&&SAVE) SAVE.coins=(typeof score==='number'?score:0)|0; }catch(e){} try{ if(typeof playerCar!=='undefined'&&playerCar&&playerCar.position&&typeof SAVE!=='undefined'&&SAVE&&SAVE.inv){ SAVE.inv.px=+playerCar.position.x.toFixed(1); SAVE.inv.pz=+playerCar.position.z.toFixed(1); try{ SAVE.inv.pry=+playerCar.rotation.y.toFixed(3); }catch(e){} try{ var _mm236=(window.__startMode||{}); SAVE.inv.pmode={t:_mm236.type||'all',d:_mm236.district||null,s:_mm236.side||500}; }catch(e){} } }catch(e){}/*v236*/ try{ if(window.__streetCar&&typeof SAVE!=='undefined'&&SAVE&&SAVE.inv){ var _sc=SAVE.inv.curCar; SAVE.inv.curCar='run'; try{ localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} SAVE.inv.curCar=_sc; return; } }catch(e){} try{ localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} }/*v183*/
try{ if(!window.__svHook){ window.__svHook=true; try{ window.addEventListener('beforeunload',function(){ try{ writeSave(); }catch(e){} }); }catch(e){} try{ if(typeof document!=='undefined'&&document.addEventListener) document.addEventListener('visibilitychange',function(){ try{ if(document.hidden) writeSave(); }catch(e){} }); }catch(e){} } }catch(e){}/*v236*/
function slotKey(i){ try{ return 'carChaseSaveV1_S'+i; }catch(e){ return 'sv'; } }
function slotInfo(i){ try{ var raw=null; try{ raw=localStorage.getItem(slotKey(i)); }catch(e){ return null; } if(!raw) return null; var o=JSON.parse(raw); if(!o||!o.save||!o.save.inv||o.v!==3) return null; return o; }catch(e){ return null; } }
function saveSlot(i){ try{ try{ writeSave(); }catch(e){} var o={t:Date.now(),v:3,save:SAVE}; try{ localStorage.setItem(slotKey(i),JSON.stringify(o)); }catch(e){} try{ renderSlots(); }catch(e){} try{ renderSlotsW(); }catch(e){} }catch(e){} }/*v237*/
function loadSlot(i){ try{ var o=slotInfo(i); if(!o) return; try{ localStorage.setItem(SAVE_KEY,JSON.stringify(o.save)); }catch(e){ return; } try{ location.reload(); }catch(e){} }catch(e){} }
function delSlot(i){ try{ localStorage.removeItem(slotKey(i)); }catch(e){} try{ renderSlots(); }catch(e){} try{ renderSlotsW(); }catch(e){} }/*v237*/
function renderSlots(){ try{ var box=null; try{ box=document.getElementById('slotRows'); }catch(e){} if(!box) return; var h=''; for(var i=1;i<=3;i++){ var o=slotInfo(i); var dt='\u2014'; try{ if(o&&o.t) dt=new Date(o.t).toLocaleString(); }catch(e){} h+='<div style="display:flex;gap:6px;align-items:center;margin:4px 0;"><span style="flex:0 0 auto;">S'+i+'</span><span style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+dt+'</span><button data-slot="'+i+'" data-op="load"'+(o?'':' disabled')+'>'+t('import')+'</button><button data-slot="'+i+'" data-op="save">'+t('export')+'</button><button data-slot="'+i+'" data-op="del"'+(o?'':' disabled')+'>\u00d7</button></div>'; } box.innerHTML=h; var btns=box.querySelectorAll('button[data-op]'); for(var b=0;b<btns.length;b++){ (function(_b){ _b.addEventListener('click',function(){ try{ var _i=+_b.getAttribute('data-slot'),_op=_b.getAttribute('data-op'); if(_op==='save') saveSlot(_i); else if(_op==='load') loadSlot(_i); else delSlot(_i); }catch(e){} }); })(btns[b]); } }catch(e){} }
function continueGame(){ try{ var px=null,pz=null,pry=0,pm=null; try{ px=SAVE.inv.px; pz=SAVE.inv.pz; pry=SAVE.inv.pry||0; pm=SAVE.inv.pmode||null; }catch(e){ return; } if(!isFinite(px)||!isFinite(pz)) return; try{ if(pm&&pm.t){ window.__startMode={type:pm.t,district:pm.d||null,x:0,z:0,side:pm.s||500}; } }catch(e){} try{ window.__keepCar=true; }catch(e){} try{ if(typeof window.__startGame==='function') window.__startGame(); }catch(e){ return; } try{ if(typeof placePlayerAt==='function') placePlayerAt(px,pz); }catch(e){} try{ playerCar.rotation.y=pry; }catch(e){} try{ playerSpeed=0; }catch(e){} }catch(e){} }
function openSlots(){ try{ var w=null; try{ w=document.getElementById('slotsWin'); }catch(e){} if(!w){ try{ w=document.createElement('div'); w.id='slotsWin'; w.style.cssText='position:fixed;inset:0;z-index:9999;background:rgba(5,8,14,.82)/*v239*/;display:flex;align-items:center;justify-content:center;'; w.innerHTML='<div style="background:#141a26;border:1px solid #444;border-radius:12px;padding:14px;max-width:min(440px,92vw);max-height:84vh;overflow-y:auto;"><div style="display:flex;align-items:center;margin-bottom:8px;"><b>'+t('export')+' \u00b7 '+t('import')+'</b><button id="slotsX" style="margin-left:auto;">\u00d7</button></div><div id="slotRowsW"></div><div style="margin-top:8px;"><a href="#" id="slotFile" style="color:#8ab4ff;font-size:13px;">file</a></div></div>'; document.body.appendChild(w); try{ document.getElementById('slotsX').addEventListener('click',function(){ try{ closeSlots(); }catch(e){} }); }catch(e){} try{ w.addEventListener('click',function(e){ try{ if(e.target===w) closeSlots(); }catch(e2){} }); }catch(e){} try{ document.getElementById('slotFile').addEventListener('click',function(e){ try{ e.preventDefault(); var _fi=document.getElementById('fileImp'); if(_fi){ _fi.click(); } }catch(e2){} }); }catch(e){} }catch(e){} } try{ renderSlotsW(); }catch(e){} try{ w.style.display='flex'; }catch(e){} }catch(e){} }
function closeSlots(){ try{ var w=document.getElementById('slotsWin'); if(w) w.style.display='none'; }catch(e){} }
function renderSlotsW(){ try{ var box=null; try{ box=document.getElementById('slotRowsW'); }catch(e){} if(!box) return; var h=''; for(var i=1;i<=10;i++){ var o=null; try{ o=slotInfo(i); }catch(e){} var dt='\u2014'; try{ if(o&&o.t) dt=new Date(o.t).toLocaleString(); }catch(e){} h+='<div style="display:flex;gap:6px;align-items:center;margin:4px 0;"><span style="flex:0 0 auto;">S'+i+'</span><span style="flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">'+dt+'</span><button data-slot="'+i+'" data-op="load"'+(o?'':' disabled')+'>'+t('import')+'</button><button data-slot="'+i+'" data-op="save">'+t('export')+'</button><button data-slot="'+i+'" data-op="del"'+(o?'':' disabled')+'>\u00d7</button></div>'; } box.innerHTML=h; var btns=box.querySelectorAll('button[data-op]'); for(var b=0;b<btns.length;b++){ (function(_b){ _b.addEventListener('click',function(){ try{ var _i=+_b.getAttribute('data-slot'),_op=_b.getAttribute('data-op'); if(_op==='save') saveSlot(_i); else if(_op==='load') loadSlot(_i); else delSlot(_i); try{ renderSlotsW(); }catch(e){} }catch(e){} }); })(btns[b]); } }catch(e){} }
function uiSlotsTick(){/*v237*/ try{ try{ var _sp=null; try{ _sp=document.getElementById('splash'); }catch(e){} var _vis=false;/*v240 retired*/ var _box=null; try{ _box=document.getElementById('continueBox'); }catch(e){} if(_box){ var _has=false; try{ _has=!!(SAVE&&SAVE.inv&&isFinite(SAVE.inv.px)&&isFinite(SAVE.inv.pz)); }catch(e){} var _cb=null; try{ _cb=document.getElementById('btnContinue'); }catch(e){} if(_vis&&_has){ if(!_cb){ try{ _box.innerHTML='<button id="btnContinue" style="background:linear-gradient(180deg,#6aa5e8,#2f5aa8);color:#ffffff;/*v239*/font-weight:bold;padding:10px 26px;font-size:17px;border-radius:12px;border:2px solid #1e3f7a;cursor:pointer;">'+t('resume')+'</button>'; var _nb=document.getElementById('btnContinue'); if(_nb){ _nb.addEventListener('click',function(){ try{ continueGame(); }catch(e){} }); } }catch(e){} } } else if(_cb){ try{ _box.innerHTML=''; }catch(e){} } } }catch(e){} try{ var _st=null; try{ _st=document.getElementById('settings'); }catch(e){} if(_st&&_st.style.display!=='none'){ try{ renderSlots(); }catch(e){} } }catch(e){} }catch(e){} }
try{ setInterval(function(){ try{ uiSlotsTick(); }catch(e){} },1000); }catch(e){}
let saveT=0;
function saveTick(dt){ saveT+=dt; if(saveT>10){ saveT=0; writeSave(); } }
let P_FWDMAX=60;
let camMode=0;
let QCAP=1.5;

// ================= LANG =================
/*v308 PDD bank: 151 items x11 (general 13, signs 20, others 13-15), [id,cat,q,opts,ci,ex]*/
/*@XINLINE:pdd_uk*/
/*@XINLINE:pdd_ru*/
/*@XINLINE:pdd_en*/
/*@XINLINE:pdd_de*/
/*@XINLINE:pdd_fr*/
/*@XINLINE:pdd_es*/
/*@XINLINE:pdd_it*/
const PDD_ZH=[[1,"general",'在市区什么时候可以按喇叭?',["仅夜间","出租可","可以","除避险禁止"],3,"市区不鸣笛。"],[2,"general",'汽车可以在人行道上行驶吗?',["夜间可","可以","禁止","卸货可"],2,"人行道不行车。"],[3,"general",'驾驶员血液酒精含量的上限是多少?',["0.0‰","0.2‰","0.5‰","0.8‰"],1,"超 0.2 违规。"],[4,"general",'车里谁必须系安全带?',["人人必须","自愿","仅司机","仅前排"],0,"司机和乘客。"],[5,"general",'开车时司机可以手持电话吗?',["禁止","仅短信","可以","堵车可以"],0,"手持禁止。"],[6,"general",'12岁以下儿童乘车有什么要求?',["随意","抱着","前座","儿童座椅"],3,"必须约束系统。"],[7,"general",'10月1日到5月1日白天在城外要开什么灯?',["双闪","近光灯","仅示宽灯","不用"],1,"近光灯必须。"],[8,"general",'规则中所说的行人是指谁?',["摩托手","骑车人","车外人员","乘客"],2,"车外人员。"],[9,"general",'每辆车必须携带什么?',["包、灭火器、三角牌","不用","仅急救包","包和三角牌"],0,"三样都要。"],[10,"general",'司机需要有效的保险单吗?',["复印件行","不用","仅夜间","必须"],3,"交强险必须。"],[11,"signs_and_signals",'红色三角形的交通标志表示什么?',["禁止","警告","指示","信息"],1,"三角警告。"],[12,"signs_and_signals",'红色圆形的交通标志表示什么?',["指示","服务","禁止","警告"],2,"圆圈禁止。"],[13,"signs_and_signals",'蓝色圆形的交通标志表示什么?',["指示","优先","禁止","警告"],0,"蓝圈指示。"],[14,"signs_and_signals",'带白色横条的红色圆圈(3.1)禁止什么?',["禁止停放","停车","禁止驶入","禁止超车"],2,"3.1 标志。"],[15,"signs_and_signals",'倒三角形标志表示什么?',["主路","让行","停车","环岛"],1,"2.1 标志。"],[16,"signs_and_signals",'八角形的STOP标志要求什么?',["让行","区域终点","注意","必须停车"],3,"2.2 必须停。"],[17,"signs_and_signals",'带人行横道图案的蓝色方块表示什么?',["自行车道","车站","地下通道","人行横道"],3,"5.35 标志。"],[18,"signs_and_signals",'实线标线1.1表示什么?',["出租可","超车可越","不可越","夜间可"],2,"实线不越。"],[19,"signs_and_signals",'双实线1.3分隔什么?',["分隔对向","加速道","自行车道","停车"],0,"越线禁止。"],[20,"signs_and_signals",'在停止线1.12前司机应该停在哪里?',["停车","线前停","掉头","超车"],1,"红灯停线前。"],[21,"regulator",'交警正面朝向你是什么意思?',["停止","各向","直行","右转"],0,"正对/背对:停。"],[22,"regulator",'交警背对你是什么意思?',["左转","直行","停止","右转"],2,"背对:禁止。"],[23,"regulator",'交警侧立、手臂张开,汽车可以往哪走?',["仅直行","直行右转","仅右转","停止"],1,"无轨:直行右转。"],[24,"regulator",'同样的手势,有轨电车可以往哪走?',["直行右转","左转","停止","仅直行"],3,"电车仅直行。"],[25,"regulator",'交警举起手时司机应该怎么做?',["加速","直行","注意","全部停止"],3,"禁止一切通行。"],[26,"regulator",'交警的哨声表示什么?',["转弯","停止","注意变信号","加速"],2,"引起注意。"],[27,"regulator",'指挥棒指向你的车时该怎么做?',["加速","停车","转弯","超车"],1,"停车命令。"],[28,"regulator",'你从左侧驶来,交警手臂前伸,可以往哪走?',["各向","仅右转","停止","仅直行"],0,"左侧:各向。"],[29,"regulator",'你正对交警胸前、手臂前伸,汽车可以往哪走?',["停止","左转","各向","仅右转"],3,"正前:仅右转。"],[30,"regulator",'你在交警身后、手臂前伸,该怎么做?',["停止","左转","直行","右转"],0,"背后:禁止。"],[31,"speed_limits",'市区小客车的最高时速是多少?',["40","50","60","80"],1,"50 公里/时。"],[32,"speed_limits",'居住区的最高时速是多少?',["50","10","20","30"],2,"20 公里/时。"],[33,"speed_limits",'城外小客车的最高时速是多少?',["90","110","70","80"],0,"90 公里/时。"],[34,"speed_limits",'有5.1标志(见图)的高速公路限速多少?',["150","90","110","130"],3,"130 公里/时。"],[35,"speed_limits",'城外有中央分隔带的道路限速多少?',["90","100","110","130"],2,"110 公里/时。"],[36,"speed_limits",'牵引汽车时最高时速是多少?',["40","50","70","30"],1,"50 公里/时。"],[37,"speed_limits",'驾龄不满2年的司机限速多少?',["70","90","50","60"],0,"最高 70。"],[38,"speed_limits",'经过蓝色居民点标志5.51(见图)后限速多少?',["130","50","70","90"],3,"按 90。"],[39,"speed_limits",'城外道路上摩托车的限速是多少?',["60","70","80","90"],2,"80 公里/时。"],[40,"speed_limits",'圆形“40”标志(图3.29)表示什么?',["最低 40","最高 40","建议 40","区域终点"],1,"限速 40。"],[41,"overtaking",'规则中所说的超车是指什么?',["右侧绕","走路肩","右侧超过","借对向超"],3,"借对向车道。"],[42,"overtaking",'在交叉路口可以超车吗?',["主路可","可以","禁止","夜间可"],2,"路口禁止。"],[43,"overtaking",'在铁路道口及之前可以超车吗?',["禁止及前 100 米","白天可","可以","50 米可"],0,"道口及前 100 米。"],[44,"overtaking",'市区人行横道前多少米内禁止超车?',["30 米","50 米","不限","10 米"],1,"城内 50,城外 100。"],[45,"overtaking",'在桥上、隧道里或高架路上可以超车吗?',["夜间可","慢车可","可以","禁止"],3,"超车禁止。"],[46,"overtaking",'在视线不良的坡顶可以超车吗?',["开灯","可以","禁止","鸣笛"],2,"视线差:不行。"],[47,"overtaking",'允许从右侧超车吗?',["可以","禁止","路肩可","夜间可"],1,"右侧禁止。"],[48,"overtaking",'变道前司机必须做什么?',["打灯","停车","不用","鸣笛"],0,"示意动作。"],[49,"overtaking",'哪些地方禁止掉头?',["主路","夜间","人行道桥铁道","全城"],2,"同超车禁区。"],[50,"overtaking",'在高速公路上可以倒车吗?',["50 米内","双闪可","可以","禁止"],3,"高速禁止。"],[51,"parking",'可以在人行横道上及其附近停车吗?',["可以","禁止及两侧 10 米","夜间可","5 分钟"],1,"道口及 10 米。"],[52,"parking",'可以直接在交叉路口停车吗?',["禁止及边 10 米","夜间可","右侧可","可以"],0,"路口及 10 米。"],[53,"parking",'距离公交站多近禁止停车?',["30 米","50 米","10 米","20 米"],0,"至少 30 米。"],[54,"parking",'可以在有轨电车轨道上停车吗?',["5 分钟","可以","禁止","夜间可"],2,"轨道禁停。"],[55,"parking",'在桥上、隧道里或高架路上可以停车吗?',["可停","禁停","白天可","双闪可"],1,"禁停。"],[56,"parking",'可以在草坪上停车吗?',["夜间可","轿车可","可以","禁止"],3,"草地禁停。"],[57,"parking",'谁可以在人行道上停车,条件是什么?',["货车","都不行","都可","轿车/摩托留 2 米"],3,"轿车摩托留 2 米。"],[58,"parking",'残疾人车位谁可以使用?',["夜间都","都可 5 分","仅他们","出租"],2,"仅专属者。"],[59,"parking",'在市区应该在哪一侧停车?',["左侧","右侧","中间","随意"],1,"靠右停。"],[60,"parking",'标志3.34(见图)禁止什么?',["禁停","禁超","区域终点","可停"],0,"禁止停车。"],[61,"intersections",'无标志的同级交叉路口谁先行?',["直行胜","电车先","快者先","让右方"],3,"让右方。"],[62,"intersections",'在同级交叉路口,有轨电车和汽车谁优先?',["都停","让汽车","有优先","协商"],2,"电车优先。"],[63,"intersections",'从哪条车道可以进入环岛?',["仅右道","任道让圈内","先行","公交后"],1,"圈内优先(2017 起)。"],[64,"intersections",'如何正确驶出环岛?',["任道让圈内","先行","不打灯","仅右道"],0,"任道让圈内。"],[65,"intersections",'红灯处的绿色箭头牌(见图)允许什么?',["仅直行","仅夜间","一直停","让行后走"],3,"让行后转。"],[66,"intersections",'黄灯闪烁表示什么?',["快过","停","无灯路口","主路"],2,"按优先标志。"],[67,"intersections",'如果路口后方堵车,可以进入路口吗?',["进入","不进入","走人行道","鸣笛"],1,"不堵路口。"],[68,"intersections",'左转时司机应该让谁?',["让对向","听信号","右道","先行"],0,"对向优先。"],[69,"intersections",'转弯时行人怎么办?',["鸣笛","绕行","走","让行人"],3,"转弯让行人。"],[70,"intersections",'菱形标志2.3(见图)表示什么?',["环岛","让行","主路","停车"],2,"主路先行。"],[71,"priority_vehicles",'后方有蓝色警灯车辆时该怎么做?',["加速","让行","急停","不理"],1,"让行。"],[72,"priority_vehicles",'遇到开着蓝色警灯和警笛的特种车辆怎么办?',["让行不超","并行","路中停","超车"],0,"让行不超。"],[73,"priority_vehicles",'可以超越有蓝色警灯开道的车队吗?',["插队可","路肩可","可超","禁超"],3,"禁超车队。"],[74,"priority_vehicles",'橙色警灯有优先通行权吗?',["全停","优先","无优先","同蓝灯"],2,"橙灯无优先。"],[75,"priority_vehicles",'市区公交车起步时谁让谁?',["超它","让行","鸣笛","不理"],1,"让公交。"],[76,"priority_vehicles",'普通汽车可以走公交车道吗?',["他车禁行","夜间可","可走","停 5 分"],0,"他车禁行停。"],[77,"priority_vehicles",'特种车辆什么情况下可以闯红灯?',["仅直行","掉头","停","让行后走"],3,"可变通规则。"],[78,"priority_vehicles",'行人听到警笛声应该怎么做?',["拍摄","跑","不上路","躲"],2,"让出路面。"],[79,"priority_vehicles",'消防车出库时谁让行?',["不理","让行","超车","鸣笛"],1,"让特种车。"],[80,"priority_vehicles",'救护车在交叉路口有无条件优先权吗?',["让行后走","等绿灯","掉头","绝对优先"],0,"也先让行。"],[81,"technical_state",'行车制动失灵时可以开车吗?',["去修理可","白天可","慢行","禁行"],3,"刹车坏禁行。"],[82,"technical_state",'转向失灵时可以开车吗?',["白天可","慢行","禁行","抓紧"],2,"禁行。"],[83,"technical_state",'挂车连接装置损坏时可以开车吗?',["慢行","禁行","空车可","白天可"],1,"挂钩坏禁行。"],[84,"technical_state",'夜间一个大灯不亮,可以继续行驶吗?',["禁止","双闪","慢行","走"],0,"夜间灯必须。"],[85,"technical_state",'轿车轮胎花纹深度低于多少禁止上路?',["2.0 停","随意","1.0 停","1.6 停"],3,"低于 1.6 禁行。"],[86,"technical_state",'下雨时雨刮器坏了,可以开车吗?',["慢行","走","禁止","人看路"],2,"无视线禁行。"],[87,"technical_state",'司机疲劳或生病时可以开车吗?',["喝咖啡","禁驾","开窗","乘客帮"],1,"病累禁驾。"],[88,"technical_state",'可以把方向盘交给喝醉的人吗?',["禁止","白天可","1 公里","可以"],0,"给车违规。"],[89,"technical_state",'警告标志应该放在多远处?',["50/100 米","不用","10/20 米","城 20 城外 40"],3,"城 20 城外 40。"],[90,"technical_state",'雨刮区域玻璃有裂纹,可以开车吗?',["白天可","走","禁止","胶带"],2,"视线须清。"],[91,"special_conditions",'行人和自行车可以上高速公路吗?',["路肩可","禁止","夜间可","反光可"],1,"高速禁止。"],[92,"special_conditions",'高速公路上哪里可以停车?',["禁(仅区)","5 分钟","双闪","可以"],0,"仅服务区。"],[93,"special_conditions",'高速公路上可以掉头和倒车吗?',["夜间可","双闪","可以","禁止"],3,"高速禁止。"],[94,"special_conditions",'道口亮红灯(见图),司机应该怎么做?',["慢行","快冲","停","绕杆"],2,"红灯停。"],[95,"special_conditions",'道口前有STOP 2.2标志(见图),有什么要求?',["减速","停车","鸣笛","加速"],1,"STOP 须停。"],[96,"special_conditions",'可以绕过关闭的栏杆吗?',["禁止","单车可","夜间可","小心可"],0,"绕杆禁止。"],[97,"special_conditions",'在小区院内行人有什么权利?',["排队","禁止","等车","有优先"],3,"院内行人先。"],[98,"special_conditions",'可以在院子里怠速停车吗?',["夜间可","可以","禁止","5 分钟"],2,"熄火。"],[99,"special_conditions",'步行区标志5.33(见图)表示什么?',["行人,车禁","单车禁","可走","仅汽车"],0,"行人区。"],[100,"special_conditions",'14岁以下儿童可以骑自行车上路吗?',["可以","禁止","家长陪","头盔可"],1,"14 下禁上路。"],[101,"general",'被迫停车时司机首先应该做什么?',["鸣笛","打电话","下车","双闪"],3,"双闪加三角牌。"],[102,"general",'停车时如何正确打开车门?',["总左侧","猛开","不妨碍","行进开"],2,"不妨碍他人。"],[103,"general",'乘客应该在哪里等车?',["路上","仅站点","可见处","追车"],1,"站点等车。"],[104,"signs_and_signals",'蓝色圆圈箭头标志4.10(见图)表示什么?',["环岛","掉头","右侧绕","环岛终点"],0,"按环行。"],[105,"signs_and_signals",'带公交车图案的蓝色标志(见图)表示什么?',["车站","洗车","出租站","公交道/站"],3,"公交道或站。"],[106,"signs_and_signals",'带行人的三角标志1.14(见图)警告什么?',["前方无灯道口","附近有道","步行区","儿童"],0,"预告道口。"],[107,"signs_and_signals",'红色“3.5吨”圆圈3.27(见图)禁止什么?',["高3.5米","超3.5吨禁","宽3.5米","收费路"],1,"3.27 标志。"],[108,"signs_and_signals",'蓝色向上箭头圆圈4.1(见图)允许往哪走?',["左转","掉头","直行","右转"],2,"4.1:仅直行。"],[109,"signs_and_signals",'蓝色车道箭头方块5.16(见图)表示什么?',["掉头","车道终点","绕行图","车道方向"],3,"5.16 标志。"],[110,"signs_and_signals",'带红色和黑色箭头的标志2.4(见图)要求什么?',["死路","超车","让对向","掉头"],2,"对向优先。"],[111,"signs_and_signals",'带“BUS”字样的蓝色方块5.45.1(见图)表示什么?',["车库","公交站","公交场","调度"],1,"5.45.1 标志。"],[112,"signs_and_signals",'带房子图案的蓝色方块5.34(见图)表示什么?',["居住区","医院","学校","酒店"],0,"5.34 标志。"],[113,"signs_and_signals",'红边倒三角形(见图)要求什么?',["主路","环岛","停车","让行"],3,"2.1 标志。"],[114,"regulator",'信号灯和交警要求不一致时听谁的?',["都无效","灯为主","交警为主","大声为主"],2,"手势优先。"],[115,"regulator",'交警用什么示意停车?',["哨子","指挥棒圆牌喊话器","车灯","帽子"],1,"棒牌喊话器。"],[116,"regulator",'交警背对你、手举起是什么意思?',["停止","左转","直行","右转"],0,"举手全停。"],[117,"regulator",'交警正对你、手举起是什么意思?',["停止","各向","直行","右转"],0,"举手全停。"],[118,"regulator",'助力车按汽车还是有轨电车对待?',["另算","同行人","同汽车","同电车"],2,"同无轨车。"],[119,"speed_limits",'城外带挂车的小客车限速多少?',["70","80","90","130"],1,"带挂:80。"],[120,"speed_limits",'载有儿童的客车限速多少?',["90","60","70","80"],3,"载童:80。"],[121,"speed_limits",'载人货车或助力车的限速是多少?',["70","90","50","60"],3,"这类:60。"],[122,"speed_limits",'城外大客车的限速是多少?',["90","110","70","80"],0,"客车:90。"],[123,"speed_limits",'在雨、雾或结冰天气如何选择车速?',["保持最高","降到安全","远光","路中走"],1,"按条件降速。"],[124,"overtaking",'有人超你的车时你应该怎么做?',["鸣笛","加速","不妨碍","靠左"],2,"不妨碍超车。"],[125,"overtaking",'城外慢速车辆应该怎么做?',["路肩超","等几年","鸣笛","靠右让行"],3,"慢车让行。"],[126,"overtaking",'可以不返回原车道直接进行第二次超车吗?',["仅夜间","回再超","可不回","禁止"],2,"可以不回。"],[127,"overtaking",'前车打了左转向灯,可以超它吗?',["超","禁止超","右侧超","鸣笛走"],1,"左灯不超。"],[128,"overtaking",'什么样的对向车道才能安全超车?',["够超车","50 米","100 米","目测"],0,"留足全程。"],[129,"parking",'黄色标线1.4(见图)禁止什么?',["收费停","出租","可停","禁停禁放"],3,"黄线禁停。"],[130,"parking",'车在禁止停车的地方坏了怎么办?',["鸣笛","等","挪车双闪三角","弃车"],2,"挪车示意。"],[131,"parking",'城外危险弯道可以停车吗?',["可停","禁停","白天可","双闪"],1,"禁停。"],[132,"intersections",'谁先行:主路上的汽车还是次路上的有轨电车?',["主路先","鸣笛先","都停","电车先"],0,"主路胜铁轨。"],[133,"intersections",'车道上方的5.16箭头(见图)表示什么?',["仅直行","掉头","无视","车道方向"],3,"车道守向。"],[134,"intersections",'5.13标志(见图)的潮汐车道是什么意思?',["死路","单行","车道变向","环岛"],2,"方向可变。"],[135,"intersections",'斜穿标志5.39(见图)允许什么?',["通常","灯控斜穿","地下","关闭"],1,"斜穿可。"],[136,"intersections",'标志5.40和5.41(见图)表示什么?',["地下/天桥","隧道","桥梁","站点"],0,"路外通道。"],[137,"priority_vehicles",'学校护学岗拦车时司机应该怎么做?',["鸣笛","绕行","走","停让儿童"],3,"让儿童。"],[138,"priority_vehicles",'盲人拿着白手杖要过马路时该怎么做?',["鸣笛","走","都让行","道口让"],2,"都让行。"],[139,"priority_vehicles",'人行横道后方堵车,可以驶入横道吗?',["进入","不上道口","鸣笛","绕行"],1,"不上道口。"],[140,"priority_vehicles",'有轨电车到站开门时旁边的司机该怎么做?',["停让乘客","鸣笛","右侧过","走"],0,"乘客走:停。"],[141,"priority_vehicles",'带对向公交车道的5.10标志(见图)表示什么?',["路肩","单车道","通常道","公交对向道"],3,"公交对向道。"],[142,"technical_state",'可以给前挡风玻璃贴膜吗?',["许可可","可以","禁止","夜间可"],2,"不挡视线。"],[143,"technical_state",'车上没有后视镜可以开吗?',["走","禁止","一个够","白天可"],1,"后视镜必须。"],[144,"technical_state",'车牌脏得看不清,可以开吗?',["禁止","白天可","后擦","走"],0,"牌须清。"],[145,"technical_state",'同一轴上可以装不同的轮胎吗?',["冬季可","后轴可","可以","禁止"],3,"同轴同胎。"],[146,"technical_state",'方向盘间隙超标可以开吗?',["白天可","走","禁止","抓紧"],2,"超10°停。"],[147,"special_conditions",'行人如何穿过高速公路?',["可见处","仅地下/天桥","快跑","举旗"],1,"仅路外通道。"],[148,"special_conditions",'可以在高速公路上学开车吗?',["禁止","夜间可","教练可","可以"],0,"高速禁学车。"],[149,"special_conditions",'哪里可以穿过铁路轨道?',["走枕木","跟火车","方便处","仅道口"],3,"仅道口。"],[150,"special_conditions",'车在道口熄火了,首先该做什么?',["找朋友","坐等","人撤车挪","推火车"],2,"人撤车挪。"],[151,"special_conditions",'汽车可以走自行车道吗?',["可以","禁止","夜间可","助力可"],1,"禁汽车。"]];;
/*@XINLINE:pdd_ja*/
/*@XINLINE:pdd_ar*/
/*@XINLINE:pdd_hi*/
const SIGN_ICON={"11":15,"12":16,"13":17,"14":4,"15":0,"16":3,"17":2,"18":18,"19":19,"20":20,"34":22,"38":23,"40":24,"60":25,"63":6,"64":6,"65":26,"66":33,"70":1,"94":32,"95":3,"99":27,"104":6,"105":8,"106":9,"107":11,"108":7,"109":12,"110":13,"111":14,"112":10,"113":0,"129":21,"133":12,"134":28,"135":29,"136":30,"141":31};/*v315 qid->sign type*/
const LANG={
uk:{limName:'\u041B\u0456\u043C\u0456\u0442\u0438',sea:'\u0427\u043E\u0440\u043D\u0435\u0020\u043C\u043E\u0440\u0435',obl:'\u041E\u0434\u0435\u0441\u044C\u043A\u0430\u0020\u043E\u0431\u043B\u0430\u0441\u0442\u044C',mapHint:'\u043C\u0456\u043D\u0456\u043A\u0430\u0440\u0442\u0430',vehHint:'\u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442',runover:'\u0417\u0431\u0438\u043B\u0430 \u043C\u0430\u0448\u0438\u043D\u0430! -1',falldie:'\u0412\u043f\u0430\u0432 \u0437 \u0432\u0438\u0441\u043e\u0442\u0438! -1',settings:'Налаштування',music:'Музика',sfx:'Звуки',quality:'Якість графіки',gfx:'Графіка',qLow:'Низька',qMed:'Середня',qHigh:'Висока',qUltra:'Ультра',camera:'Камера',chase:'Ззаду',cockpit:'Від водія',camMid:'Ближче',lang:'Мова гри',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активувати',badCode:'Невірний код',coordBad:'Координати поза картою: ',garage:'Гараж',model:'Модель',color:'Колір',resume:'До гри',exit:'Вийти',export:'Зберегти',import:'Завантажити',achT:'Досягнення',speed:'Швидкість',kmh:'км/год',alt:'\u0412\u0438\u0441\u043e\u0442\u0430',score:'Монети',dmg311:'Шкода',backDemoted:'Повернутися в гру з пониженням',continue311:'Продовжити гру',round311:'за раунд',turbo316:'Турбо',ghost316:'Привид',onfoot316:'Пішки',train316:'Поїздка поїздом',tram316:'Поїздка трамваєм',stopfirst316:'Спочатку зупинись',notransport316:'Поруч нема транспорту',waitstop316:'Чекай зупинки',allopen316:'Усе відкрито',reset316:'Скинуто',open316:'Відкрито',entered316:'Введено',levelup316:'Рівень пройдено',allOdesa316:'Вся Одеса!',cp:'Чекпоінт',lap:'Коло',police:'Поліція',m:' м',here:'ви тут',scoreIs:'Рахунок:',gameover:'Гру закінчено',license:'Позбавлення прав водія',caught:'Поліція спіймала тебе!',medName:'Середня',retry:'Ще раз',loading:'Завантаження…',ready:'Готово! Можна грати',play:'Грати',distStart:'Район старту',allCity:'Вся Одеса',starPlus:'Увага! +1 зірка розшуку.',starMinus:'-1 зірка розшуку.',help:'W/S — газ/гальма, A/D — кермо.<br>Збирай чекпоїнти. Не лови зірок. Тікай від поліції.',tagline:'погоня • розшук • чекпоїнти',fsHint:'Натисни ESC, щоб вийти з повноекранного режиму',bonus500:'Бонус +500 за серію!',newSkin:'Нова машинка: ',achUnlock:'Досягнення: ',skin_blue:'Синя',skin_red:'Червона',skin_gold:'Золота',skin_black:'Чорна',skin_chrome:'Хром'},
en:{limName:'Limits',sea:'Black Sea',obl:'Odesa Oblast',mapHint:'minimap',vehHint:'vehicle',runover:'Run over! -1',falldie:'Fell! -1',settings:'Settings',music:'Music',sfx:'Sounds',quality:'Graphics',gfx:'Graphics',qLow:'Low',qMed:'Medium',qHigh:'High',qUltra:'Ultra',camera:'Camera',chase:'Chase',cockpit:'Driver',camMid:'Near',lang:'Language',bonus:'Bonus code',bonusPh:'Enter code…',redeem:'Redeem',badCode:'Wrong code',coordBad:'Coords out of map: ',garage:'Garage',model:'Model',color:'Color',resume:'Resume',exit:'Exit',export:'Save',import:'Load',achT:'Achievements',speed:'Speed',kmh:'km/h',alt:'Altitude',score:'Coins',dmg311:'Damage',backDemoted:'Back to game, demoted',continue311:'Continue playing',round311:'this run',turbo316:'TURBO',ghost316:'GHOST',onfoot316:'ON FOOT',train316:'TRAIN RIDE',tram316:'TRAM RIDE',stopfirst316:'STOP FIRST',notransport316:'NO TRANSPORT',waitstop316:'WAIT FOR STOP',allopen316:'ALL OPEN',reset316:'RESET',open316:'OPEN',entered316:'ENTERED',levelup316:'LEVEL COMPLETE',allOdesa316:'ALL ODESA!',cp:'Checkpoint',lap:'Lap',police:'Police',m:' m',here:'here',scoreIs:'Score:',gameover:'Game over',license:'License revoked',caught:'Police caught you!',medName:'Medium',retry:'Retry',loading:'Loading…',ready:'Ready! Go play',play:'Play',distStart:'Start district',allCity:'Whole Odesa',starPlus:'Wanted! +1 star.',starMinus:'-1 wanted star.',help:'W/S — gas/brake, A/D — steering.<br>Collect checkpoints. Don\u2019t catch stars. Escape police.',tagline:'chase • wanted • checkpoints',fsHint:'Press ESC to exit fullscreen',bonus500:'Streak bonus +500!',newSkin:'New car: ',achUnlock:'Achievement: ',skin_blue:'Blue',skin_red:'Red',skin_gold:'Gold',skin_black:'Black',skin_chrome:'Chrome'},
ru:{limName:'\u041B\u0438\u043C\u0438\u0442\u044B',sea:'\u0427\u0435\u0440\u043D\u043E\u0435\u0020\u043C\u043E\u0440\u0435',obl:'\u041E\u0434\u0435\u0441\u0441\u043A\u0430\u044F\u0020\u043E\u0431\u043B\u0430\u0441\u0442\u044C',mapHint:'\u043C\u0438\u043D\u0438\u043A\u0430\u0440\u0442\u0430',vehHint:'\u0442\u0440\u0430\u043D\u0441\u043F\u043E\u0440\u0442',runover:'\u0421\u0431\u0438\u043B\u0430 \u043C\u0430\u0448\u0438\u043D\u0430! -1',falldie:'\u0423\u043f\u0430\u043b \u0441 \u0432\u044b\u0441\u043e\u0442\u044b! -1',settings:'Настройки',music:'Музыка',sfx:'Звуки',quality:'Графика',gfx:'Графика',qLow:'Низкая',qMed:'Средняя',qHigh:'Высокая',qUltra:'Ультра',camera:'Камера',chase:'Сзади',cockpit:'От водителя',camMid:'Ближе',lang:'Язык игры',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активировать',badCode:'Неверный код',coordBad:'Координаты вне карты: ',garage:'Гараж',model:'Модель',color:'Цвет',resume:'В игру',exit:'Выйти',export:'Сохранить',import:'Загрузить',achT:'Достижения',speed:'Скорость',kmh:'км/ч',alt:'\u0412\u044b\u0441\u043e\u0442\u0430',score:'Монеты',dmg311:'Ущерб',backDemoted:'Вернуться в игру с понижением',continue311:'Продолжить игру',round311:'за раунд',turbo316:'Турбо',ghost316:'Призрак',onfoot316:'Пешком',train316:'Поездка на поезде',tram316:'Поездка на трамвае',stopfirst316:'Сначала остановись',notransport316:'Рядом нет транспорта',waitstop316:'Жди остановки',allopen316:'Всё открыто',reset316:'Сброшено',open316:'Открыто',entered316:'Введено',levelup316:'Уровень пройден',allOdesa316:'Вся Одесса!',cp:'Чекпоинт',lap:'Круг',police:'Полиция',m:' м',here:'вы тут',scoreIs:'Счёт:',gameover:'Игра окончена',license:'Лишение прав',caught:'Полиция поймала тебя!',medName:'Средняя',retry:'Ещё раз',loading:'Загрузка…',ready:'Готово! Можно играть',play:'Играть',distStart:'Район старта',allCity:'Вся Одесса',starPlus:'Внимание! +1 звезда розыска.',starMinus:'-1 звезда розыска.',help:'W/S — газ/тормоз, A/D — руль.<br>Собирай чекпоинты. Не лови звёзд. Уходи от полиции.',tagline:'погоня • розыск • чекпоинты',fsHint:'Нажми ESC, чтобы выйти из полноэкранного режима',bonus500:'Бонус +500 за серию!',newSkin:'Новая машинка: ',achUnlock:'Достижение: ',skin_blue:'Синяя',skin_red:'Красная',skin_gold:'Золотая',skin_black:'Чёрная',skin_chrome:'Хром',},
fr:{limName:'Limites',sea:'Mer Noire',obl:'Oblast d\u0027Odessa',mapHint:'minicarte',vehHint:'v\u00E9hicule',runover:'Renvers\u00E9! -1',falldie:'Chute mortelle! -1',settings:'Paramètres',music:'Musique',sfx:'Interface',siren:'Sirène',engine:'Moteur',crash:'Collisions',quality:'Graphismes',gfx:'Graphismes',qLow:'Basse',qMed:'Moyenne',qHigh:'Haute',qUltra:'Ultra',camera:'Caméra',chase:'Arrière',cockpit:'Conducteur',camMid:'Proche',lang:'Langue',bonus:'Code bonus',bonusPh:'Code…',redeem:'Valider',badCode:'Code invalide',coordBad:'Coordonnées hors carte : ',garage:'Garage',model:'Modèle',color:'Couleur',resume:'Reprendre',exit:'Quitter',export:'Enregistrer',import:'Charger',achT:'Exploits',speed:'Vitesse',kmh:'km/h',alt:'Altitude',score:'Pièces',dmg311:'Dégâts',backDemoted:'Revenir au jeu, rétrogradé',continue311:'Continuer la partie',round311:'cette partie',turbo316:'TURBO',ghost316:'FANTÔME',onfoot316:'À PIED',train316:'TRAJET EN TRAIN',tram316:'TRAJET EN TRAM',stopfirst316:'ARRÊTE-TOI',notransport316:'PAS DE VÉHICULE',waitstop316:'ATTENDS L’ARRÊT',allopen316:'TOUT OUVERT',reset316:'RÉINITIALISÉ',open316:'OUVERT',entered316:'SAISI',levelup316:'NIVEAU TERMINÉ',allOdesa316:'TOUTE ODESSA !',cp:'Checkpoint',lap:'Tour',police:'Police',m:' m',here:'ici',scoreIs:'Score :',gameover:'Partie terminée',retry:'Rejouer',loading:'Chargement…',ready:'Prêt ! Jouez',play:'Jouer',distStart:'District de départ',allCity:'Tout Odessa',starPlus:'Recherché ! +1 étoile.',starMinus:'-1 étoile.',help:'W/S — gaz/frein, A/D — direction.<br>Ramasse les checkpoints. Ne prends pas d\u2019étoiles. Échappe à la police.',tagline:'poursuite • recherche • checkpoints',fsHint:'ESC pour quitter le plein écran',bonus500:'Bonus série +500 !',newSkin:'Nouvelle voiture : ',achUnlock:'Exploit : ',license:'Permis retiré',caught:'La police vous a attrapé !',medName:'Moyenne',skin_blue:'Bleue',skin_red:'Rouge',skin_gold:'Dorée',skin_black:'Noire',skin_chrome:'Chrome'},
de:{limName:'Limits',sea:'Schwarzes Meer',obl:'Oblast Odessa',mapHint:'Minikarte',vehHint:'Fahrzeug',runover:'\u00DCberfahren! -1',falldie:'Absturz! -1',settings:'Einstellungen',music:'Musik',sfx:'Interface',siren:'Sirene',engine:'Motor',crash:'Kollisionen',quality:'Grafik',gfx:'Grafik',qLow:'Niedrig',qMed:'Mittel',qHigh:'Hoch',qUltra:'Ultra',camera:'Kamera',chase:'Hinten',cockpit:'Fahrer',camMid:'Näher',lang:'Sprache',bonus:'Bonuscode',bonusPh:'Code…',redeem:'Einlösen',badCode:'Falscher Code',coordBad:'Koordinaten außerhalb der Karte: ',garage:'Garage',model:'Modell',color:'Farbe',resume:'Weiter',exit:'Beenden',export:'Speichern',import:'Laden',achT:'Erfolge',speed:'Tempo',kmh:'km/h',alt:'H\u00f6he',score:'Münzen',dmg311:'Schaden',backDemoted:'Zurück ins Spiel mit Herabstufung',continue311:'Weiter spielen',round311:'diese Runde',turbo316:'TURBO',ghost316:'GEIST',onfoot316:'ZU FUSS',train316:'ZUGFAHRT',tram316:'STRASSENBAHNFAHRT',stopfirst316:'ERST ANHALTEN',notransport316:'KEIN FAHRZEUG',waitstop316:'WARTE AUF HALT',allopen316:'ALLES OFFEN',reset316:'ZURÜCKGESETZT',open316:'OFFEN',entered316:'EINGEGEBEN',levelup316:'LEVEL GESCHAFFT',allOdesa316:'GANZ ODESA!',cp:'Checkpoint',lap:'Runde',police:'Polizei',m:' m',here:'hier',scoreIs:'Punkte:',gameover:'Spiel vorbei',retry:'Nochmal',loading:'Laden…',ready:'Fertig! Los',play:'Spielen',distStart:'Startbezirk',allCity:'Ganz Odessa',starPlus:'Gesucht! +1 Stern.',starMinus:'-1 Stern.',help:'W/S — Gas/Bremse, A/D — Lenkung.<br>Sammle Checkpoints. Fange keine Sterne. Flüchte vor der Polizei.',tagline:'Verfolgung • Fahndung • Checkpoints',fsHint:'ESC für Vollbild beenden',bonus500:'Serienbonus +500!',newSkin:'Neues Auto: ',achUnlock:'Erfolg: ',license:'Führerschein weg',caught:'Die Polizei hat dich geschnappt!',medName:'Mittel',skin_blue:'Blau',skin_red:'Rot',skin_gold:'Gold',skin_black:'Schwarz',skin_chrome:'Chrom'},
es:{limName:'L\u00EDmites',sea:'Mar Negro',obl:'\u00D3blast de Odesa',mapHint:'minimapa',vehHint:'veh\u00EDculo',runover:'Atropello! -1',falldie:'Ca\u00edda mortal! -1',settings:'Ajustes',music:'Música',sfx:'Interfaz',siren:'Sirena',engine:'Motor',crash:'Choques',quality:'Gráficos',gfx:'Gráficos',qLow:'Baja',qMed:'Media',qHigh:'Alta',qUltra:'Ultra',camera:'Cámara',chase:'Trasera',cockpit:'Conductor',camMid:'Cerca',lang:'Idioma',bonus:'Código',bonusPh:'Código…',redeem:'Canjear',badCode:'Código inválido',coordBad:'Coordenadas fuera del mapa: ',garage:'Garaje',model:'Modelo',color:'Color',resume:'Seguir',exit:'Salir',export:'Guardar',import:'Cargar',achT:'Logros',speed:'Velocidad',kmh:'km/h',alt:'Altitud',score:'Monedas',dmg311:'Daños',backDemoted:'Volver al juego con degradado',continue311:'Seguir jugando',round311:'esta ronda',turbo316:'TURBO',ghost316:'FANTASMA',onfoot316:'A PIE',train316:'VIAJE EN TREN',tram316:'VIAJE EN TRANVÍA',stopfirst316:'DETENTE PRIMERO',notransport316:'SIN VEHÍCULO',waitstop316:'ESPERA LA PARADA',allopen316:'TODO ABIERTO',reset316:'REINICIADO',open316:'ABIERTO',entered316:'INTRODUCIDO',levelup316:'NIVEL SUPERADO',allOdesa316:'¡TODA ODESA!',cp:'Control',lap:'Vuelta',police:'Policía',m:' m',here:'aquí',scoreIs:'Puntos:',gameover:'Fin del juego',retry:'Otra vez',loading:'Cargando…',ready:'¡Listo! Juega',play:'Jugar',distStart:'Distrito inicial',allCity:'Toda Odesa',starPlus:'¡Buscado! +1 estrella.',starMinus:'-1 estrella.',help:'W/S — gas/freno, A/D — dirección.<br>Recoge checkpoints. No atrapes estrellas. Escapa de la policía.',tagline:'persecución • búsqueda • controles',fsHint:'ESC para salir de pantalla completa',bonus500:'¡Bonus +500!',newSkin:'Coche nuevo: ',achUnlock:'Logro: ',license:'Sin carnet',caught:'¡La policía te atrapó!',medName:'Media',skin_blue:'Azul',skin_red:'Rojo',skin_gold:'Dorado',skin_black:'Negro',skin_chrome:'Cromo'},
it:{limName:'Limiti',sea:'Mar Nero',obl:'Oblast di Odessa',mapHint:'minimappa',vehHint:'veicolo',runover:'Investito! -1',falldie:'Caduta mortale! -1',settings:'Impostazioni',music:'Musica',sfx:'Interfaccia',siren:'Sirena',engine:'Motore',crash:'Urti',quality:'Grafica',gfx:'Grafica',qLow:'Bassa',qMed:'Media',qHigh:'Alta',qUltra:'Ultra',camera:'Telecamera',chase:'Posteriore',cockpit:'Guidatore',camMid:'Vicino',lang:'Lingua',bonus:'Codice',bonusPh:'Codice…',redeem:'Riscatta',badCode:'Codice errato',coordBad:'Coordinate fuori mappa: ',garage:'Garage',model:'Modello',color:'Colore',resume:'Riprendi',exit:'Esci',export:'Salva',import:'Carica',achT:'Obiettivi',speed:'Velocità',kmh:'km/h',alt:'Altitudine',score:'Monete',dmg311:'Danni',backDemoted:'Torna al gioco retrocesso',continue311:'Continua a giocare',round311:'questo giro',turbo316:'TURBO',ghost316:'FANTASMA',onfoot316:'A PIEDI',train316:'VIAGGIO IN TRENO',tram316:'VIAGGIO IN TRAM',stopfirst316:'FERMATI PRIMA',notransport316:'NESSUN VEICOLO',waitstop316:'ASPETTA LA FERMATA',allopen316:'TUTTO APERTO',reset316:'RESETTATO',open316:'APERTO',entered316:'INSERITO',levelup316:'LIVELLO COMPLETATO',allOdesa316:'TUTTA ODESA!',cp:'Checkpoint',lap:'Giro',police:'Polizia',m:' m',here:'qui',scoreIs:'Punti:',gameover:'Fine gioco',retry:'Riprova',loading:'Caricamento…',ready:'Pronto! Gioca',play:'Gioca',distStart:'Quartiere iniziale',allCity:'Tutta Odessa',starPlus:'Ricercato! +1 stella.',starMinus:'-1 stella.',help:'W/S — gas/freno, A/D — sterzo.<br>Raccogli i checkpoint. Non prendere stelle. Scappa dalla polizia.',tagline:'inseguimento • ricerca • checkpoint',fsHint:'ESC per uscire a tutto schermo',bonus500:'Bonus +500!',newSkin:'Nuova auto: ',achUnlock:'Obiettivo: ',license:'Patente ritirata',caught:'La polizia ti ha preso!',medName:'Media',skin_blue:'Blu',skin_red:'Rossa',skin_gold:'Dorata',skin_black:'Nera',skin_chrome:'Cromo'},
zh:{limName:'\u4E0A\u9650',sea:'\u9ED1\u6D77',obl:'\u6556\u5FB7\u8428\u5DDE',mapHint:'\u5C0F\u5730\u56FE',vehHint:'\u8F66\u8F86',runover:'\u649E\u5012\u4E86!-1',falldie:'\u6454\u6b7b\u4e86!-1',settings:'设置',music:'音乐',sfx:'界面',siren:'警笛',engine:'引擎',crash:'碰撞',quality:'画质',gfx:'画质',qLow:'低',qMed:'中',qHigh:'高',qUltra:'超高',camera:'相机',chase:'车尾',cockpit:'驾驶位',camMid:'近景',lang:'语言',bonus:'礼包码',bonusPh:'输入代码…',redeem:'兑换',badCode:'代码错误',coordBad:'坐标超出地图范围：',garage:'车库',model:'车型',color:'颜色',resume:'继续',exit:'退出',export:'保存',import:'读档',achT:'成就',speed:'速度',kmh:'公里/小时',alt:'\u9ad8\u5ea6',score:'金币',dmg311:'损失',backDemoted:'降级返回游戏',continue311:'继续游戏',round311:'本局',turbo316:'涡轮',ghost316:'幽灵',onfoot316:'步行',train316:'乘火车',tram316:'乘电车',stopfirst316:'先停车',notransport316:'附近无载具',waitstop316:'等车停稳',allopen316:'全部解锁',reset316:'已重置',open316:'已开启',entered316:'已输入',levelup316:'本级完成',allOdesa316:'整个敖德萨!',cp:'检查点',lap:'圈',police:'警察',m:' 米',here:'这里',scoreIs:'分数：',gameover:'游戏结束',retry:'重来',loading:'加载中…',ready:'就绪！开始',play:'开始游戏',distStart:'起始区域',allCity:'整个敖德萨',starPlus:'通缉！+1 星。',starMinus:'-1 星。',help:'W/S — 油门/刹车，A/D — 方向。<br>收集检查点。别碰星星。躲避警察。',tagline:'追逐 • 通缉 • 检查点',fsHint:'按 ESC 退出全屏',bonus500:'连击奖励 +500！',newSkin:'新车：',achUnlock:'成就：',license:'吊销驾照',caught:'警察抓住了你！',medName:'中等',skin_blue:'蓝色',skin_red:'红色',skin_gold:'金色',skin_black:'黑色',skin_chrome:'铬色'},
ja:{limName:'\u30EA\u30DF\u30C3\u30C8',sea:'\u9ED2\u6D77',obl:'\u30AA\u30C7\u30FC\u30B5\u5DDE',mapHint:'\u30DF\u30CB\u30DE\u30C3\u30D7',vehHint:'\u4E57\u308A\u7269',runover:'\u8F62\u304B\u308C\u305F!-1',falldie:'\u8ee2\u843d\u6b7b!-1',settings:'設定',music:'音楽',sfx:'UI',siren:'サイレン',engine:'エンジン',crash:'衝突',quality:'画質',gfx:'画質',qLow:'低',qMed:'中',qHigh:'高',qUltra:'最高',camera:'カメラ',chase:'後方',cockpit:'運転席',camMid:'近景',lang:'言語',bonus:'ボーナスコード',bonusPh:'コード…',redeem:'交換',badCode:'コード無効',coordBad:'座標がマップ範囲外です：',garage:'ガレージ',model:'車種',color:'カラー',resume:'続ける',exit:'終了',export:'保存',import:'読込',achT:'実績',speed:'速度',kmh:'km/h',alt:'\u9ad8\u5ea6',score:'コイン',dmg311:'損害',backDemoted:'降格してゲームに戻る',continue311:'ゲームを続ける',round311:'今回',turbo316:'ターボ',ghost316:'ゴースト',onfoot316:'徒歩',train316:'電車に乗る',tram316:'トラムに乗る',stopfirst316:'まず止まれ',notransport316:'近くに乗物なし',waitstop316:'停車を待て',allopen316:'全開放',reset316:'リセット',open316:'開放',entered316:'入力済',levelup316:'レベルクリア',allOdesa316:'オデーサ全域!',cp:'チェックポイント',lap:'ラップ',police:'警察',m:' m',here:'ここ',scoreIs:'スコア：',gameover:'ゲームオーバー',retry:'リトライ',loading:'読込中…',ready:'準備OK！',play:'プレイ',distStart:'開始地区',allCity:'オデーサ全域',starPlus:'指名手配！+1。',starMinus:'-1。',help:'W/S — アクセル/ブレーキ、A/D — ハンドル。<br>チェックポイントを集めて、星を取らずに警察から逃げよう。',tagline:'追跡 • 指名手配 • チェックポイント',fsHint:'ESCで全画面終了',bonus500:'連続ボーナス+500！',newSkin:'新車：',achUnlock:'実績：',license:'免停',caught:'警察に捕まった！',medName:'中級',skin_blue:'青',skin_red:'赤',skin_gold:'金',skin_black:'黒',skin_chrome:'クローム'},
ar:{limName:'\u062D\u062F\u0648\u062F',sea:'\u0627\u0644\u0628\u062D\u0631\u0020\u0627\u0644\u0623\u0633\u0648\u062F',obl:'\u0645\u0642\u0627\u0637\u0639\u0629\u0020\u0623\u0648\u062F\u0633\u0627',mapHint:'\u062E\u0631\u064A\u0637\u0629',vehHint:'\u0645\u0631\u0643\u0628\u0629',runover:'\u062F\u0647\u0633! -1',falldie:'\u0633\u0642\u0648\u0637 \u0645\u0645\u064a\u062a! -1',settings:'الإعدادات',music:'الموسيقى',sfx:'الواجهة',siren:'صفارة',engine:'محرك',crash:'اصطدامات',quality:'جرافيك',gfx:'جرافيك',qLow:'منخفضة',qMed:'متوسطة',qHigh:'عالية',qUltra:'فائقة',camera:'كاميرا',chase:'خلفية',cockpit:'سائق',camMid:'قريب',lang:'اللغة',bonus:'كود',bonusPh:'أدخل الكود…',redeem:'تفعيل',badCode:'كود خاطئ',coordBad:'الإحداثيات خارج الخريطة: ',garage:'مرآب',model:'موديل',color:'لون',resume:'استئناف',exit:'خروج',export:'حفظ',import:'تحميل',achT:'إنجازات',speed:'سرعة',kmh:'كم/س',alt:'\u0627\u0644\u0627\u0631\u062a\u0641\u0627\u0639',score:'عملات',dmg311:'الأضرار',backDemoted:'العودة إلى اللعبة مع التخفيض',continue311:'مواصلة اللعب',round311:'هذه الجولة',turbo316:'تيربو',ghost316:'شبح',onfoot316:'مشيًا',train316:'ركوب القطار',tram316:'ركوب الترام',stopfirst316:'توقف أولا',notransport316:'لا مركبة قريبة',waitstop316:'انتظر التوقف',allopen316:'فتح الكل',reset316:'إعادة تعيين',open316:'فتح',entered316:'تم الإدخال',levelup316:'تم إنهاء المستوى',allOdesa316:'أوديسا كلها!',cp:'نقطة تفتيش',lap:'لفة',police:'شرطة',m:' م',here:'هنا',scoreIs:'النقاط:',gameover:'انتهت اللعبة',retry:'إعادة',loading:'جارٍ التحميل…',ready:'جاهز! العب',play:'العب',distStart:'منطقة البداية',allCity:'أوديسا كلها',starPlus:'مطلوب! +1 نجمة.',starMinus:'-1 نجمة.',help:'W/S — وقود/فرامل، A/D — توجيه.<br>اجمع نقاط التفتيش. لا تلتقط النجوم. اهرب من الشرطة.',tagline:'مطاردة • مطلوب • نقاط تفتيش',fsHint:'ESC للخروج من ملء الشاشة',bonus500:'مكافأة +500!',newSkin:'سيارة جديدة: ',achUnlock:'إنجاز: ',license:'سحب الرخصة',caught:'أمسكت بك الشرطة!',medName:'متوسطة',skin_blue:'أزرق',skin_red:'أحمر',skin_gold:'ذهبي',skin_black:'أسود',skin_chrome:'كروم'},
hi:{limName:'\u0938\u0940\u092E\u093E',sea:'\u0915\u093E\u0932\u093E\u0020\u0938\u093E\u0917\u0930',obl:'\u0913\u0921\u0947\u0938\u093E\u0020\u0913\u092C\u094D\u0932\u093E\u0938\u094D\u091F',mapHint:'\u092E\u093F\u0928\u0940\u092E\u0948\u092A',vehHint:'\u0935\u093E\u0939\u0928',runover:'\u0915\u0941\u091A\u0932 \u0926\u093F\u092F\u093E! -1',falldie:'\u0917\u093f\u0930\u0915\u0930 \u092e\u094c\u0924! -1',settings:'सेटिंग्स',music:'संगीत',sfx:'इंटरफ़ेस',siren:'सायरन',engine:'इंजन',crash:'टक्कर',quality:'ग्राफ़िक्स',gfx:'ग्राफ़िक्स',qLow:'निम्न',qMed:'मध्यम',qHigh:'उच्च',qUltra:'अल्ट्रा',camera:'कैमरा',chase:'पीछे',cockpit:'ड्राइवर',camMid:'नज़दीक',lang:'भाषा',bonus:'बोनस कोड',bonusPh:'कोड…',redeem:'रिडीम',badCode:'गलत कोड',coordBad:'निर्देशांक मानचित्र से बाहर हैं: ',garage:'गैराज',model:'मॉडल',color:'रंग',resume:'जारी रखें',exit:'बाहर निकलें',export:'सहेजें',import:'लोड',achT:'उपलब्धियां',speed:'गति',kmh:'किमी/घं',alt:'\u090a\u0902\u091a\u093e\u0908',score:'सिक्के',dmg311:'नुकसान',backDemoted:'डिमोशन के साथ खेल में वापस',continue311:'खेल जारी रखो',round311:'इस दौर',turbo316:'टर्बो',ghost316:'भूत',onfoot316:'पैदल',train316:'ट्रेन की सवारी',tram316:'ट्राम की सवारी',stopfirst316:'पहले रुको',notransport316:'आसपास कोई वाहन नहीं',waitstop316:'रुकने का इंतज़ार करो',allopen316:'सब खुला',reset316:'रीसेट',open316:'खुला',entered316:'दर्ज',levelup316:'स्तर पूरा',allOdesa316:'पूरा ओडेसा!',cp:'चेकपॉइंट',lap:'लैप',police:'पुलिस',m:' मी',here:'यहाँ',scoreIs:'स्कोर:',gameover:'खेल खत्म',retry:'दोबारा',loading:'लोड हो रहा…',ready:'तैयार! खेलें',play:'खेलें',distStart:'शुरुआती जिला',allCity:'पूरा ओडेसा',starPlus:'वांछित! +1 स्टार.',starMinus:'-1 स्टार.',help:'W/S — गैस/ब्रेक, A/D — स्टीयरिंग।<br>चेकपॉइंट लें। स्टार न लें। पुलिस से बचें।',tagline:'पीछा • वांछित • चेकपॉइंट',fsHint:'फ़ुलस्क्रीन से ESC दबाकर निकलें',bonus500:'बोनस +500!',newSkin:'नई गाड़ी: ',achUnlock:'उपलब्धि: ',license:'लाइसेंस रद्द',caught:'पुलिस ने तुम्हें पकड़ लिया!',medName:'मध्यम',skin_blue:'नीली',skin_red:'लाल',skin_gold:'सुनहरी',skin_black:'काली',skin_chrome:'क्रोम',},
};
// ===== v50: extra i18n keys + Result wording =====
try{
const LX={
uk:{gas:'газ',brake:'гальма',steer:'кермо',scoreIs:'Результат:',easyName:'Низька',hardName:'Висока',modeLabel:'Складність',diffTitle:'Різниця складності',diffText:'Низька: чекпоінт підсвічено на мінікарті й променем у небо, видно відстань і точну адресу з номером будинку. Середня: тільки точна адреса, без відстані й променя. Висока (експерт, лише скріншот місця) — скоро. Статистика окрема для кожного рівня.',helpBtn:'Допомога',helpTitle:'Допомога',helpText:'🚗 ОДЕСА: ВІЛЬНЕ ВОДІННЯ<br><br>Ласкаво просимо до великої віртуальної Одеси, де головна мета — не просто їхати швидше, а поступово опанувати все місто.<br><br>Досліджуйте вулиці, знаходьте чекпоінти, відкривайте новий транспорт і вчіться орієнтуватися без підказок. Що краще знаєте місто — то далі пройдете.<br><br>🎯 ГОЛОВНА МЕТА<br><br>Спочатку ваш персонаж іде пішки зі швидкістю 10 км/год. У місті розташовані численні чекпоінти: збирайте їх, щоб відкривати дедалі швидший транспорт. 10 чекпоінтів → новий транспорт → нова максимальна швидкість → нові можливості. Шлях — від звичайного бігу до літака. А коли всі чотири райони буде повністю освоєно, відкриється наступний етап — випробування всією Одесою.<br><br>🗺️ ЧОТИРИ РАЙОНИ<br><br>Місто поділено на чотири райони. Спочатку ви обираєте район старту — там ваші поточні чекпоінти. Кожен район має власну шкалу розвитку. Транспорт відкривається глобально, а швидкість прокачується локально в кожному районі, тож для повного проходження треба освоїти всі чотири.<br><br>🚦 ЧЕКПОІНТИ<br><br>Чекпоінти розкидано містом так, щоб змусити вас досліджувати Одесу, а не їздити одним знайомим маршрутом. На кожному етапі треба подолати певну кількість чекпоінтів на поточному транспорті — і відкриється наступний рівень.<br><br>ЗВИЧАЙНА СКЛАДНІСТЬ<br><br>Режим знайомства з грою: точний адрес, відстань до чекпоінта й добре помітний чекпоінт із яскравим сяйвом, видним здалеку.<br><br>СЕРЕДНЯ СКЛАДНІСТЬ<br><br>Підказок значно менше: тільки точний адрес у межах району. Без відстані, без далекого сяйва, без скріншотів. Орієнтуйтеся вулицями самі — режим змушує запам\'ятовувати місто.<br><br>ЕКСПЕРТНА СКЛАДНІСТЬ<br><br>Випробування для тих, хто вже добре знає місто: ні адреси, ні відстані, ні стрілки, ні сяйва. Тільки скріншот місця біля чекпоінта — подивіться й здогадайтеся, де це, а потім знайдіть самі.<br><br>🚶 ВІД БІГУ ДО ЛІТАКА<br><br>10 км/год — біг<br>20 км/год — ролики<br>30 км/год — електросамокат<br>40 км/год — електровелосипед<br>50 км/год — скутер<br>60 км/год — повільний автомобіль<br>70 км/год — швидкий автомобіль<br>80 км/год — повільний катер<br>90 км/год — автомобіль<br>100 км/год — автомобіль<br>110 км/год — повільний вертоліт<br>120 км/год — автомобіль<br>130 км/год — автомобіль<br>140 км/год — катер<br>150 км/год — автомобіль<br>160 км/год — мотоцикл<br>170 км/год — автомобіль<br>180 км/год — яхта<br>190 км/год — автомобіль<br>200 км/год — автомобіль<br>210 км/год — швидкий вертоліт<br>220 км/год — автомобіль<br>230 км/год — автомобіль<br>240 км/год — автомобіль<br>250 км/год — корабель<br>310 км/год — легкий літак<br>410 км/год — літак<br><br>⭐ СИСТЕМА РОЗШУКУ<br><br>За небезпечні зіткнення й пошкодження міста — зірки розшуку, максимум 10: зіткнення з авто й будівлями на швидкості, збиті світлофори й дерева. До 30 км/год зірок немає — спокійно освоюйте місто на повільних рівнях.<br><br>🚔 ПОЛІЦЕЙСЬКА ПОГОНЯ<br><br>Що більше етапів пройдено — то більше поліцейських машин на карті. Без зірок вони не чіпають, а зі зірками починають переслідування: тікайте або не попадайтесь.<br><br>⚠️ ЯКЩО ПОЛІЦІЯ СПІЙМАЛА<br><br>Догнали з активним розшуком — мінус один рівень транспорту (наприклад, мотоцикл 160 км/год → автомобіль 150 км/год). Транспорт треба не лише відкрити, а й зберегти.<br><br>📝 ІСПИТ І ПОВЕРНЕННЯ ПРАВ<br><br>Не хочеш втрачати рівень — на екрані поразки тисни зелену кнопку «Повернути права й оплатити шкоду» і склади іспит з ПДР: питань стільки, скільки в тебе зірок (N = твої зірки). До 5 зірок — жодної помилки, від 6 зірок — одна помилка дозволена. Склав — рівень твій! Штрафи (монети): дерево — 500, стоянка — 1000, транспорт — 2000, будівля — 1000, світлофор — 1500, знак — 100. Поле «Шкода» під зірками показує суму, поки є хоч одна зірка; зірки згаснуть — лічба почнеться заново. Початок іспиту одразу списує всю шкоду з балансу монет.<br><br>🚦 ДОТРИМУЙТЕСЯ ПРАВИЛ<br><br>Що швидший транспорт — то вища ціна помилки: аварія → зірки → поліція → втрата рівня. Іноді розумніше скинути швидкість на складній ділянці.<br><br>🌆 ЧОМУ ТРЕБА ВИВЧАТИ МІСТО<br><br>Чекпоінти змусять відкривати нові вулиці, перехрестя й короткі шляхи — це знання знадобиться на середній і експертній складності.<br><br>⚡ ГЛОБАЛЬНА ПРОКАЧКА<br><br>За кожне повне коло всією картою +5% до максимальної швидкості: 100% → 105% → … → 200%. Останній літак — не кінець, а початок боротьби за рекорди.<br><br>🏆 ПІСЛЯ ПРОХОДЖЕННЯ<br><br>Рекорди, глобальна швидкість, маршрути всією картою, перевірка знань на складних рівнях, різні види транспорту, їзда без поліції на хвості, вільне дослідження Одеси.<br><br>🎯 КІНЦЕВА МЕТА<br><br>Шлях: біг 10 км/год → автомобілі → мотоцикли → катери й яхти → вертольоти → літаки → чотири райони → вся Одеса → швидкість 200% → власні рекорди. Головне — знати місто так добре, щоб навігація більше не знадобилася. Швидкість дає перевагу, знання міста — напрям, обережність — зберігає транспорт. Успіхів на вулицях Одеси!<br><br>Керування: W/S або стрілки — газ/гальмо, A/D — кермо, C — камера, M — масштаб мінікарти, F \u2014 транспорт, ESC — пауза/налаштування.',fbTitle:"Зворотний зв'язок",fbPh:'Опиши помилку або ідею…',sendBtn:'Надіслати',sentOk:'Дякуємо! Відгук збережено.'},
en:{gas:'gas',brake:'brake',steer:'steering',scoreIs:'Result:',easyName:'Low',hardName:'High',modeLabel:'Difficulty',diffTitle:'Difficulty difference',diffText:'Low: checkpoint highlighted on the minimap and with a sky beam, distance and exact address with house number. Medium: exact address only, no distance or beam. High (expert, place screenshot only) — coming soon. Stats are kept separately per level.',helpBtn:'Help',helpTitle:'Help',helpText:'🚗 ODESA: FREE DRIVING<br><br>Welcome to big virtual Odesa, where the goal is not just to drive faster but to gradually master the whole city.<br><br>Explore streets, find checkpoints, unlock new transport and learn to navigate without hints. The better you know the city, the further you get.<br><br>🎯 MAIN GOAL<br><br>Your character starts on foot at 10 km/h. Checkpoints are scattered around the city: collect them to unlock faster and faster transport. 10 checkpoints → new transport → new top speed → new possibilities. The road leads from running to a plane. And once all four districts are fully mastered, the next stage opens — the whole-Odesa trial.<br><br>🗺️ FOUR DISTRICTS<br><br>The city is split into four districts. First you pick a starting district — your current checkpoints are there. Each district has its own progression. Transport unlocks globally, but speed is leveled locally in each district, so full completion needs all four.<br><br>🚦 CHECKPOINTS<br><br>Checkpoints are placed to make you explore Odesa instead of driving one familiar route. At each stage clear a set number of checkpoints on current transport to unlock the next level.<br><br>LOW DIFFICULTY<br><br>Get-to-know mode: exact address, distance to checkpoint and a bright, far-visible glowing checkpoint.<br><br>MEDIUM DIFFICULTY<br><br>Far fewer hints: exact address within the district only. No distance, no distant glow, no screenshots. Navigate the streets yourself — this mode makes you memorize the city.<br><br>EXPERT DIFFICULTY<br><br>A trial for those who already know the city well: no address, no distance, no arrow, no glow. Only a screenshot of the spot near the checkpoint — look at it, guess where it is, then find it yourself.<br><br>🚶 FROM RUNNING TO PLANE<br><br>10 km/h — running<br>20 km/h — rollerblades<br>30 km/h — e-scooter<br>40 km/h — e-bike<br>50 km/h — moped<br>60 km/h — slow car<br>70 km/h — fast car<br>80 km/h — slow boat<br>90 km/h — car<br>100 km/h — car<br>110 km/h — slow helicopter<br>120 km/h — car<br>130 km/h — car<br>140 km/h — boat<br>150 km/h — car<br>160 km/h — motorcycle<br>170 km/h — car<br>180 km/h — yacht<br>190 km/h — car<br>200 km/h — car<br>210 km/h — fast helicopter<br>220 km/h — car<br>230 km/h — car<br>240 km/h — car<br>250 km/h — ship<br>310 km/h — light plane<br>410 km/h — plane<br><br>⭐ WANTED SYSTEM<br><br>Dangerous crashes and city damage earn wanted stars, max 10: car and building hits at speed, downed traffic lights and trees. Under 30 km/h no stars — learn the city calmly on slow levels.<br><br>🚔 POLICE CHASE<br><br>More stages cleared means more police cars on the map. Without stars they leave you alone, but with stars the chase begins: escape or don\'t get caught.<br><br>⚠️ IF POLICE CATCH YOU<br><br>Caught with an active wanted level costs one transport level (e.g. 160 km/h motorcycle → 150 km/h car). Transport must be kept, not just unlocked.<br><br>📝 EXAM AND LICENCE BACK<br><br>Do not want to lose your level — on the game-over screen press the green button «Get licence back and pay damage» and pass the road-rules exam: as many questions as your stars (N = your stars). Up to 5 stars — zero mistakes, from 6 stars — one mistake allowed. Pass and the level is yours! Fines (coins): tree — 500, parking — 1000, vehicle — 2000, building — 1000, traffic light — 1500, sign — 100. The Damage field under the stars shows the total while at least one star is lit; stars fade — counting restarts. Starting the exam at once deducts all damage from your coin balance.<br><br>🚦 FOLLOW THE RULES<br><br>The faster the transport, the higher the price of error: crash → stars → police → lost level. Sometimes wiser to slow down on a tricky section.<br><br>🌆 WHY LEARN THE CITY<br><br>Checkpoints will open new streets, crossings and shortcuts for you — that knowledge is what medium and expert difficulties demand.<br><br>⚡ GLOBAL UPGRADE<br><br>Every full lap of the whole map gives +5% max speed: 100% → 105% → … → 200%. The last plane is not the end, but the start of the record hunt.<br><br>🏆 AFTER COMPLETION<br><br>Records, global speed, full-map routes, knowledge checks on hard levels, different vehicles, driving fast without police on your tail, free Odesa roaming.<br><br>🎯 FINAL GOAL<br><br>The road: running 10 km/h → cars → motorcycles → boats and yachts → helicopters → planes → four districts → all Odesa → 200% speed → own records. Above all — know the city so well you no longer need navigation. Speed gives advantage, city knowledge gives direction, caution keeps your transport. Good luck on the streets of Odesa!<br><br>Controls: W/S or arrows — gas/brake, A/D — steering, C — camera, M — minimap zoom, F \u2014 vehicle, ESC — pause/settings.',fbTitle:'Feedback',fbPh:'Describe a bug or idea…',sendBtn:'Send',sentOk:'Thanks! Feedback saved.'},
ru:{gas:'газ',brake:'тормоз',steer:'руль',scoreIs:'Результат:',easyName:'Низкая',hardName:'Высокая',modeLabel:'Сложность',diffTitle:'Разница сложности',diffText:'Низкая: чекпоинт подсвечен на миникарте и лучом в небо, видны расстояние и точный адрес с номером дома. Средняя: только точный адрес, без расстояния и луча. Высокая (эксперт, только скриншот места) — скоро. Статистика отдельная для каждого уровня.',helpBtn:'Помощь',helpTitle:'Помощь',helpText:'🚗 ОДЕССА: СВОБОДНОЕ ВОЖДЕНИЕ<br><br>Добро пожаловать в большую виртуальную Одессу, где главная цель — не просто ехать быстрее, а постепенно освоить весь город.<br><br>Исследуйте улицы, находите чекпоинты, открывайте новый транспорт и учитесь ориентироваться без подсказок. Чем лучше вы знаете город — тем дальше сможете продвинуться.<br><br>🎯 ГЛАВНАЯ ЦЕЛЬ<br><br>В начале игры ваш персонаж передвигается пешком со скоростью 10 км/ч. В городе расположены многочисленные чекпоинты: собирайте их, чтобы открывать всё более быстрый транспорт. 10 чекпоинтов → новый транспорт → новая максимальная скорость → новые возможности. Путь — от обычного бега до самолёта. А когда все четыре района будут полностью освоены, откроется следующий этап — испытание всей Одессой.<br><br>🗺️ ЧЕТЫРЕ РАЙОНА<br><br>Город разделён на четыре района. Сначала вы выбираете стартовый район — там ваши текущие чекпоинты. У каждого района своя шкала развития. Транспорт открывается глобально, а скорость прокачивается локально в каждом районе, поэтому для полного прохождения нужно освоить все четыре.<br><br>🚦 ЧЕКПОИНТЫ<br><br>Чекпоинты распределены так, чтобы заставить вас исследовать Одессу, а не ездить одним знакомым маршрутом. На каждом этапе преодолейте нужное число чекпоинтов на текущем транспорте — откроется следующий уровень.<br><br>ОБЫЧНАЯ СЛОЖНОСТЬ<br><br>Режим знакомства: точный адрес, расстояние до чекпоинта и хорошо заметный чекпоинт с ярким свечением, видным издалека.<br><br>СРЕДНЯЯ СЛОЖНОСТЬ<br><br>Подсказок значительно меньше: только точный адрес в пределах района. Без расстояния, без дальнего свечения, без скриншотов. Ориентируйтесь по улицам сами — режим заставляет запоминать город.<br><br>ЭКСПЕРТНАЯ СЛОЖНОСТЬ<br><br>Испытание для тех, кто уже хорошо знает город: ни адреса, ни расстояния, ни стрелки, ни свечения. Только скриншот места возле чекпоинта — посмотрите, догадайтесь где это, и найдите сами.<br><br>🚶 ОТ БЕГА ДО САМОЛЁТА<br><br>10 км/ч — бег<br>20 км/ч — ролики<br>30 км/ч — электросамокат<br>40 км/ч — электровелосипед<br>50 км/ч — скутер<br>60 км/ч — медленный автомобиль<br>70 км/ч — быстрый автомобиль<br>80 км/ч — медленный катер<br>90 км/ч — автомобиль<br>100 км/ч — автомобиль<br>110 км/ч — медленный вертолёт<br>120 км/ч — автомобиль<br>130 км/ч — автомобиль<br>140 км/ч — катер<br>150 км/ч — автомобиль<br>160 км/ч — мотоцикл<br>170 км/ч — автомобиль<br>180 км/ч — яхта<br>190 км/ч — автомобиль<br>200 км/ч — автомобиль<br>210 км/ч — быстрый вертолёт<br>220 км/ч — автомобиль<br>230 км/ч — автомобиль<br>240 км/ч — автомобиль<br>250 км/ч — корабль<br>310 км/ч — лёгкий самолёт<br>410 км/ч — самолёт<br><br>⭐ СИСТЕМА РОЗЫСКА<br><br>За опасные столкновения и повреждение города — звёзды розыска, максимум 10: столкновения с авто и зданиями на скорости, сбитые светофоры и деревья. До 30 км/ч звёзд нет — спокойно осваивайте город на медленных уровнях.<br><br>🚔 ПОЛИЦЕЙСКАЯ ПОГОНЯ<br><br>Чем больше этапов пройдено — тем больше полицейских машин на карте. Без звёзд не трогают, а со звёздами начинается преследование: уходите или не попадитесь.<br><br>⚠️ ЕСЛИ ПОЛИЦИЯ ПОЙМАЕТ ВАС<br><br>Поймали с активным розыском — минус один уровень транспорта (например, мотоцикл 160 км/ч → автомобиль 150 км/ч). Транспорт нужно не только открыть, но и сохранить.<br><br>📝 ЭКЗАМЕН И ВОЗВРАТ ПРАВ<br><br>Не хочешь терять уровень — на экране поражения жми зелёную кнопку «Вернуть права и оплатить ущерб» и сдай экзамен по ПДД: вопросов столько, сколько у тебя звёзд (N = твои звёзды). До 5 звёзд — ни одной ошибки, от 6 звёзд — одна ошибка разрешена. Сдал — уровень твой! Штрафы (монеты): дерево — 500, стоянка — 1000, транспорт — 2000, здание — 1000, светофор — 1500, знак — 100. Поле «Ущерб» под звёздами показывает сумму, пока есть хоть одна звезда; звёзды погаснут — счёт начнётся заново. Начало экзамена сразу списывает весь ущерб с баланса монет.<br><br>🚦 СОБЛЮДАЙТЕ ПРАВИЛА<br><br>Чем быстрее транспорт — тем выше цена ошибки: авария → звёзды → полиция → потеря уровня. Иногда разумнее сбросить скорость на сложном участке.<br><br>🌆 ПОЧЕМУ НУЖНО ИЗУЧАТЬ ГОРОД<br><br>Чекпоинты откроют новые улицы, перекрёстки и короткие пути — это знание и спросят средняя и экспертная сложности.<br><br>⚡ ГЛОБАЛЬНАЯ ПРОКАЧКА<br><br>За каждый полный круг всей картой +5% к максимальной скорости: 100% → 105% → … → 200%. Последний самолёт — не конец, а начало борьбы за рекорды.<br><br>🏆 ПОСЛЕ ПРОХОЖДЕНИЯ<br><br>Рекорды, глобальная скорость, маршруты по всей карте, проверка знаний на сложных уровнях, разный транспорт, быстрая езда без полиции на хвосте, свободное исследование Одессы.<br><br>🎯 КОНЕЧНАЯ ЦЕЛЬ<br><br>Путь: бег 10 км/ч → автомобили → мотоциклы → катера и яхты → вертолёты → самолёты → четыре района → вся Одесса → скорость 200% → собственные рекорды. Главное — знать город так хорошо, чтобы навигация больше не понадобилась. Скорость даёт преимущество, знание города — направление, осторожность — сохраняет транспорт. Удачи на улицах Одессы!<br><br>Управление: W/S или стрелки — газ/тормоз, A/D — руль, C — камера, M — масштаб миникарты, F \u2014 транспорт, ESC — пауза/настройки.',fbTitle:'Обратная связь',fbPh:'Опиши ошибку или идею…',sendBtn:'Отправить',sentOk:'Спасибо! Отзыв сохранён.'},
fr:{gas:'gaz',brake:'frein',steer:'direction',scoreIs:'Résultat :',easyName:'Basse',hardName:'Haute',modeLabel:'Difficulté',diffTitle:'Différence de difficulté',diffText:'Basse : checkpoint sur la mini-carte et faisceau dans le ciel, distance et adresse exacte avec numéro. Moyenne : adresse exacte uniquement, sans distance ni faisceau. Haute (expert, capture du lieu uniquement) — bientôt. Statistiques séparées par niveau.',helpBtn:'Aide',helpTitle:'Aide',helpText:'🚗 ODESSA : CONDUITE LIBRE<br><br>Bienvenue dans la grande Odessa virtuelle, où le but n\'est pas seulement de rouler plus vite, mais de maîtriser peu à peu toute la ville.<br><br>Explorez les rues, trouvez les checkpoints, débloquez de nouveaux véhicules et apprenez à naviguer sans aide. Mieux vous connaissez la ville, plus vous irez loin.<br><br>🎯 OBJECTIF PRINCIPAL<br><br>Votre personnage commence à pied à 10 km/h. Des checkpoints sont dispersés dans la ville : collectez-les pour débloquer des véhicules toujours plus rapides. 10 checkpoints → nouveau véhicule → nouvelle vitesse max → nouvelles possibilités. La route mène de la course à pied à l\'avion. Et quand les quatre quartiers seront maîtrisés, l\'étape suivante s\'ouvre — le défi de toute Odessa.<br><br>🗺️ QUATRE QUARTIERS<br><br>La ville est divisée en quatre quartiers. D\'abord vous choisissez un quartier de départ — vos checkpoints actuels y sont. Chaque quartier a sa progression. Les véhicules se débloquent globalement, mais la vitesse se monte localement dans chaque quartier : il faut donc les quatre pour tout finir.<br><br>🚦 CHECKPOINTS<br><br>Les checkpoints sont placés pour vous faire explorer Odessa plutôt que suivre un seul trajet connu. À chaque étape, validez le nombre requis sur le véhicule actuel pour débloquer le niveau suivant.<br><br>DIFFICULTÉ BASSE<br><br>Mode découverte : adresse exacte, distance du checkpoint et checkpoint bien visible avec un éclat vu de loin.<br><br>DIFFICULTÉ MOYENNE<br><br>Bien moins d\'aides : adresse exacte dans le quartier uniquement. Ni distance, ni éclat lointain, ni captures. Orientez-vous seul — ce mode force à mémoriser la ville.<br><br>DIFFICULTÉ EXPERT<br><br>Défi pour ceux qui connaissent déjà bien la ville : ni adresse, ni distance, ni flèche, ni éclat. Seulement une capture du lieu près du checkpoint — regardez, devinez où c\'est, puis trouvez-le vous-même.<br><br>🚶 DE LA COURSE À L\'AVION<br><br>10 km/h — course<br>20 km/h — rollers<br>30 km/h — trottinette électrique<br>40 km/h — vélo électrique<br>50 km/h — scooter<br>60 km/h — voiture lente<br>70 km/h — voiture rapide<br>80 km/h — bateau lent<br>90 km/h — voiture<br>100 km/h — voiture<br>110 km/h — hélicoptère lent<br>120 km/h — voiture<br>130 km/h — voiture<br>140 km/h — bateau<br>150 km/h — voiture<br>160 km/h — moto<br>170 km/h — voiture<br>180 km/h — yacht<br>190 km/h — voiture<br>200 km/h — voiture<br>210 km/h — hélicoptère rapide<br>220 km/h — voiture<br>230 km/h — voiture<br>240 km/h — voiture<br>250 km/h — navire<br>310 km/h — avion léger<br>410 km/h — avion<br><br>⭐ RECHERCHE<br><br>Collisions dangereuses et dégâts en ville valent des étoiles de recherche, max 10 : voitures et bâtiments percutés à vitesse, feux et arbres renversés. Sous 30 km/h pas d\'étoiles — apprenez la ville tranquille aux niveaux lents.<br><br>🚔 POURSUITE POLICIÈRE<br><br>Plus d\'étapes validées, plus de voitures de police sur la carte. Sans étoiles on vous laisse, avec étoiles la poursuite commence : fuyez ou ne vous faites pas prendre.<br><br>⚠️ SI LA POLICE VOUS ATTRAPE<br><br>Attrapé avec recherche active : moins un niveau de véhicule (ex. moto 160 km/h → voiture 150 km/h). Un véhicule se garde, pas seulement se débloque.<br><br>📝 EXAMEN ET PERMIS RÉCUPÉRÉ<br><br>Bouton «Récupérer le permis et payer les dégâts» : examen de code de N questions (N = tes étoiles) — jusqu\'à 5 étoiles zéro faute, 6+ : 1 faute permise. Réussi et garde ton niveau ! Amendes (pièces) : arbre — 500, parking — 1000, véhicule — 2000, bâtiment — 1000, feu — 1500, panneau — 100. Le champ « Dégâts » sous les étoiles affiche le total tant qu’il reste une étoile ; étoiles éteintes, le compteur repart. Commencer l’examen déduit aussitôt les dégâts du solde.<br><br>🚦 RESPECTEZ LES RÈGLES<br><br>Plus le véhicule est rapide, plus l\'erreur coûte cher : accident → étoiles → police → niveau perdu. Parfois mieux vaut ralentir sur un passage délicat.<br><br>🌆 POURQUOI APPRENDRE LA VILLE<br><br>Les checkpoints ouvriront rues, carrefours et raccourcis — c\'est ce savoir qu\'exigeront les difficultés moyenne et expert.<br><br>⚡ PROGRESSION GLOBALE<br><br>Chaque tour complet de toute la carte donne +5% de vitesse max : 100% → 105% → … → 200%. Le dernier avion n\'est pas la fin, mais le début de la chasse aux records.<br><br>🏆 APRÈS LA FIN<br><br>Records, vitesse globale, trajets sur toute la carte, tests de connaissance aux niveaux durs, véhicules variés, rouler vite sans police aux trousses, Odessa libre.<br><br>🎯 BUT FINAL<br><br>La route : course 10 km/h → voitures → motos → bateaux et yachts → hélicoptères → avions → quatre quartiers → toute Odessa → vitesse 200% → propres records. Surtout — connaître la ville si bien que la navigation devient inutile. La vitesse donne l\'avantage, la ville donne la direction, la prudence garde le véhicule. Bonne chance dans les rues d\'Odessa!<br><br>Contrôles : W/S ou flèches — gaz/frein, A/D — direction, C — caméra, M — zoom mini-carte, F \u2014 v\u00E9hicule, ESC — pause/réglages.',fbTitle:'Retour',fbPh:'Décris un bug ou une idée…',sendBtn:'Envoyer',sentOk:'Merci ! Avis enregistré.'},
de:{gas:'Gas',brake:'Bremse',steer:'Lenkung',scoreIs:'Ergebnis:',easyName:'Niedrig',hardName:'Hoch',modeLabel:'Schwierigkeit',diffTitle:'Unterschied',diffText:'Niedrig: Checkpoint auf Minimap und Himmelsstrahl, Distanz und genaue Adresse mit Hausnummer. Mittel: nur genaue Adresse, keine Distanz, kein Strahl. Hoch (Experte, nur Screenshot des Ortes) — bald. Statistik getrennt pro Stufe.',helpBtn:'Hilfe',helpTitle:'Hilfe',helpText:'🚗 ODESA: FREIES FAHREN<br><br>Willkommen im großen virtuellen Odesa, wo es nicht nur darum geht, schneller zu fahren, sondern die ganze Stadt nach und nach zu beherrschen.<br><br>Erkunde Straßen, finde Checkpoints, schalte neue Fahrzeuge frei und lerne, dich ohne Hilfen zu orientieren. Je besser du die Stadt kennst, desto weiter kommst du.<br><br>🎯 HAUPTZIEL<br><br>Deine Figur startet zu Fuß mit 10 km/h. Checkpoints sind in der Stadt verteilt: sammle sie, um immer schnellere Fahrzeuge freizuschalten. 10 Checkpoints → neues Fahrzeug → neues Topspeed → neue Möglichkeiten. Der Weg führt vom Laufen zum Flugzeug. Und wenn alle vier Bezirke voll gemeistert sind, öffnet sich die nächste Stufe — die Prüfung ganz Odesas.<br><br>🗺️ VIER BEZIRKE<br><br>Die Stadt ist in vier Bezirke geteilt. Zuerst wählst du einen Startbezirk — dort sind deine aktuellen Checkpoints. Jeder Bezirk hat eigene Entwicklung. Fahrzeuge werden global freigeschaltet, Tempo aber lokal in jedem Bezirk gelevelt — für alles brauchst du alle vier.<br><br>🚦 CHECKPOINTS<br><br>Checkpoints liegen so, dass du Odesa erforschen musst statt eine bekannte Route zu fahren. Pro Stufe schaffe die nötige Zahl Checkpoints mit dem aktuellen Fahrzeug — dann öffnet sich das nächste Level.<br><br>NIEDRIG<br><br>Kennenlernmodus: genaue Adresse, Distanz zum Checkpoint und gut sichtbarer, weithin leuchtender Checkpoint.<br><br>MITTEL<br><br>Deutlich weniger Hilfen: nur die genaue Adresse im Bezirk. Keine Distanz, kein fernes Leuchten, keine Screenshots. Orientiere dich selbst — dieser Modus zwingt dich, dir die Stadt zu merken.<br><br>EXPERTE<br><br>Prüfung für alle, die die Stadt schon gut kennen: keine Adresse, keine Distanz, kein Pfeil, kein Leuchten. Nur ein Screenshot der Stelle am Checkpoint — schau ihn an, rate wo das ist, und finde es selbst.<br><br>🚶 VOM LAUFEN ZUM FLUGZEUG<br><br>10 km/h — Laufen<br>20 km/h — Inliner<br>30 km/h — E-Scooter<br>40 km/h — E-Bike<br>50 km/h — Moped<br>60 km/h — langsames Auto<br>70 km/h — schnelles Auto<br>80 km/h — langsames Boot<br>90 km/h — Auto<br>100 km/h — Auto<br>110 km/h — langsamer Hubschrauber<br>120 km/h — Auto<br>130 km/h — Auto<br>140 km/h — Boot<br>150 km/h — Auto<br>160 km/h — Motorrad<br>170 km/h — Auto<br>180 km/h — Yacht<br>190 km/h — Auto<br>200 km/h — Auto<br>210 km/h — schneller Hubschrauber<br>220 km/h — Auto<br>230 km/h — Auto<br>240 km/h — Auto<br>250 km/h — Schiff<br>310 km/h — Leichtflugzeug<br>410 km/h — Flugzeug<br><br>⭐ FAHNDUNG<br><br>Gefährliche Crashs und Stadtschäden geben Fahndungssterne, max 10: Auto- und Gebäudetreffer bei Tempo, umgefahrene Ampeln und Bäume. Unter 30 km/h keine Sterne — lerne die Stadt ruhig auf langsamen Levels.<br><br>🚔 POLIZEIJAGD<br><br>Je mehr Stufen geschafft, desto mehr Polizeiautos auf der Karte. Ohne Sterne lassen sie dich, mit Sternen beginnt die Verfolgung: entkomme oder lass dich nicht erwischen.<br><br>⚠️ WENN DIE POLIZEI DICH SCHNAPPT<br><br>Geschnappt mit aktiver Fahndung kostet ein Fahrzeuglevel (z.B. 160-km/h-Motorrad → 150-km/h-Auto). Fahrzeuge muss man behalten, nicht nur freischalten.<br><br>📝 PRÜFUNG UND FÜHRERSCHEIN ZURÜCK<br><br>Knopf «Führerschein zurück und Schaden zahlen»: Prüfung mit N Fragen (N = deine Sterne) — bis 5 Sterne kein Fehler, ab 6 einer erlaubt. Bestanden und Level behalten! Strafen (Münzen): Baum — 500, Parkplatz — 1000, Fahrzeug — 2000, Gebäude — 1000, Ampel — 1500, Schild — 100. Das Feld «Schaden» unter den Sternen zeigt die Summe, solange ein Stern leuchtet; erlöschen die Sterne, beginnt die Zählung neu. Der Prüfungsstart zieht den Schaden sofort vom Münzkonto ab.<br><br>🚦 HALTE DIE REGELN EIN<br><br>Je schneller das Fahrzeug, desto teurer der Fehler: Unfall → Sterne → Polizei → Level weg. Manchmal klüger, auf heiklen Stellen Tempo rauszunehmen.<br><br>🌆 WARUM DIE STADT LERNEN<br><br>Checkpoints öffnen neue Straßen, Kreuzungen und Abkürzungen — genau dieses Wissen verlangen Mittel und Experte.<br><br>⚡ GLOBALES LEVELN<br><br>Jede volle Runde über die ganze Karte gibt +5% Topspeed: 100% → 105% → … → 200%. Das letzte Flugzeug ist nicht das Ende, sondern der Start der Rekordjagd.<br><br>🏆 NACH DEM ZIEL<br><br>Rekorde, globales Tempo, Routen über die ganze Karte, Wissenstests auf harten Levels, verschiedene Fahrzeuge, schnell fahren ohne Polizei am Heck, freies Odesa.<br><br>🎯 ENDZIEL<br><br>Der Weg: Laufen 10 km/h → Autos → Motorräder → Boote und Yachten → Hubschrauber → Flugzeuge → vier Bezirke → ganz Odesa → 200% Tempo → eigene Rekorde. Vor allem — kenne die Stadt so gut, dass du kein Navi mehr brauchst. Tempo gibt Vorteil, Stadtwissen gibt Richtung, Vorsicht behält das Fahrzeug. Viel Glück auf Odesas Straßen!<br><br>Steuerung: W/S oder Pfeile — Gas/Bremse, A/D — Lenkung, C — Kamera, M — Minimap-Zoom, F \u2014 Fahrzeug, ESC — Pause/Einstellungen.',fbTitle:'Feedback',fbPh:'Fehler oder Idee beschreiben…',sendBtn:'Senden',sentOk:'Danke! Gespeichert.'},
es:{gas:'gas',brake:'freno',steer:'dirección',scoreIs:'Resultado:',easyName:'Baja',hardName:'Alta',modeLabel:'Dificultad',diffTitle:'Diferencia',diffText:'Baja: checkpoint en minimapa y haz al cielo, distancia y dirección exacta con número. Media: solo dirección exacta, sin distancia ni haz. Alta (experto, solo captura del lugar) — próximamente. Estadísticas separadas por nivel.',helpBtn:'Ayuda',helpTitle:'Ayuda',helpText:'🚗 ODESA: CONDUCCIÓN LIBRE<br><br>Bienvenido a la gran Odesa virtual, donde la meta no es solo ir más rápido, sino dominar poco a poco toda la ciudad.<br><br>Explora calles, encuentra checkpoints, desbloquea transporte nuevo y aprende a orientarte sin ayudas. Cuanto mejor conozcas la ciudad, más lejos llegarás.<br><br>🎯 META PRINCIPAL<br><br>Tu personaje empieza a pie a 10 km/h. Hay numerosos checkpoints por la ciudad: recógelos para desbloquear transporte cada vez más rápido. 10 checkpoints → transporte nuevo → nueva velocidad máxima → nuevas posibilidades. El camino va de correr al avión. Y cuando los cuatro distritos estén dominados, se abre la etapa siguiente — el reto de toda Odesa.<br><br>🗺️ CUATRO DISTRITOS<br><br>La ciudad está dividida en cuatro distritos. Primero eliges un distrito inicial — allí están tus checkpoints actuales. Cada distrito tiene su progresión. El transporte se desbloquea globalmente, pero la velocidad se sube localmente en cada distrito: para completarlo todo necesitas los cuatro.<br><br>🚦 CHECKPOINTS<br><br>Los checkpoints están puestos para obligarte a explorar Odesa en vez de repetir una ruta conocida. En cada etapa supera el número necesario con el transporte actual y se abrirá el siguiente nivel.<br><br>DIFICULTAD BAJA<br><br>Modo de contacto: dirección exacta, distancia al checkpoint y un checkpoint bien visible con brillo visto de lejos.<br><br>DIFICULTAD MEDIA<br><br>Muchas menos ayudas: solo la dirección exacta dentro del distrito. Sin distancia, sin brillo lejano, sin capturas. Oriéntate tú por las calles — este modo te obliga a memorizar la ciudad.<br><br>DIFICULTAD EXPERTA<br><br>Prueba para quien ya conoce bien la ciudad: sin dirección, sin distancia, sin flecha, sin brillo. Solo una captura del lugar junto al checkpoint — mírala, adivina dónde es y encuéntralo tú.<br><br>🚶 DE CORRER AL AVIÓN<br><br>10 km/h — correr<br>20 km/h — patines<br>30 km/h — patinete eléctrico<br>40 km/h — bici eléctrica<br>50 km/h — ciclomotor<br>60 km/h — coche lento<br>70 km/h — coche rápido<br>80 km/h — lancha lenta<br>90 km/h — coche<br>100 km/h — coche<br>110 km/h — helicóptero lento<br>120 km/h — coche<br>130 km/h — coche<br>140 km/h — lancha<br>150 km/h — coche<br>160 km/h — moto<br>170 km/h — coche<br>180 km/h — yate<br>190 km/h — coche<br>200 km/h — coche<br>210 km/h — helicóptero rápido<br>220 km/h — coche<br>230 km/h — coche<br>240 km/h — coche<br>250 km/h — barco<br>310 km/h — avioneta<br>410 km/h — avión<br><br>⭐ BÚSQUEDA<br><br>Choques peligrosos y daños a la ciudad dan estrellas de búsqueda, máx 10: choques con coches y edificios a velocidad, semáforos y árboles derribados. Hasta 30 km/h no hay estrellas — aprende la ciudad tranquilo en niveles lentos.<br><br>🚔 PERSECUCIÓN POLICIAL<br><br>Más etapas superadas, más coches de policía en el mapa. Sin estrellas no te molestan, con estrellas empieza la persecución: escapa o no te dejes pillar.<br><br>⚠️ SI LA POLICÍA TE ATRAPA<br><br>Atrapado con búsqueda activa: menos un nivel de transporte (ej. moto 160 km/h → coche 150 km/h). El transporte hay que conservarlo, no solo abrirlo.<br><br>📝 EXAMEN Y RECUPERACIÓN DEL PERMISO<br><br>Botón «Recuperar el permiso y pagar los daños»: examen de N preguntas (N = tus estrellas) — hasta 5 sin fallos, 6+ permite 1. ¡Aprueba y conserva tu nivel! Multas (monedas): árbol — 500, aparcamiento — 1000, vehículo — 2000, edificio — 1000, semáforo — 1500, señal — 100. El campo «Daños» bajo las estrellas muestra el total mientras quede una estrella; apagadas, la cuenta reinicia. Empezar el examen descuenta el daño del saldo al instante.<br><br>🚦 RESPETA LAS NORMAS<br><br>Cuanto más rápido el transporte, más caro el error: accidente → estrellas → policía → nivel perdido. A veces conviene aflojar en un tramo difícil.<br><br>🌆 POR QUÉ ESTUDIAR LA CIUDAD<br><br>Los checkpoints abrirán calles, cruces y atajos nuevos — ese saber lo exigirán las dificultades media y experta.<br><br>⚡ MEJORA GLOBAL<br><br>Cada vuelta completa a todo el mapa da +5% de velocidad máxima: 100% → 105% → … → 200%. El último avión no es el fin, sino el inicio de la caza de récords.<br><br>🏆 DESPUÉS DE LA META<br><br>Récords, velocidad global, rutas por todo el mapa, pruebas de saber en niveles duros, varios transportes, ir rápido sin policía detrás, Odesa libre.<br><br>🎯 META FINAL<br><br>El camino: correr 10 km/h → coches → motos → lanchas y yates → helicópteros → aviones → cuatro distritos → toda Odesa → velocidad 200% → récords propios. Y sobre todo: conoce la ciudad tan bien que ya no necesites navegar. La velocidad da ventaja, la ciudad da dirección, la prudencia guarda el transporte. ¡Suerte en las calles de Odesa!<br><br>Controles: W/S o flechas — gas/freno, A/D — dirección, C — cámara, M — zoom del minimapa, F \u2014 veh\u00EDculo, ESC — pausa/ajustes.',fbTitle:'Contacto',fbPh:'Describe un error o idea…',sendBtn:'Enviar',sentOk:'¡Gracias! Guardado.'},
it:{gas:'gas',brake:'freno',steer:'sterzo',scoreIs:'Risultato:',easyName:'Bassa',hardName:'Alta',modeLabel:'Difficoltà',diffTitle:'Differenza',diffText:'Bassa: checkpoint su minimappa e raggio in cielo, distanza e indirizzo esatto con numero. Media: solo indirizzo esatto, senza distanza né raggio. Alta (esperto, solo screenshot del luogo) — prossimamente. Statistiche separate per livello.',helpBtn:'Aiuto',helpTitle:'Aiuto',helpText:'🚗 ODESA: GUIDA LIBERA<br><br>Benvenuto nella grande Odesa virtuale, dove l\'obiettivo non è solo andare più veloce, ma padroneggiare a poco a poco l\'intera città.<br><br>Esplora le strade, trova i checkpoint, sblocca nuovi veicoli e impara a orientarti senza aiuti. Più conosci la città, più andrai lontano.<br><br>🎯 OBIETTIVO PRINCIPALE<br><br>Il tuo personaggio inizia a piedi a 10 km/h. I checkpoint sono sparsi per la città: raccoglili per sbloccare veicoli sempre più veloci. 10 checkpoint → nuovo veicolo → nuova velocità max → nuove possibilità. La strada va dalla corsa all\'aereo. E quando tutti e quattro i quartieri saranno padroneggiati, si aprirà la fase successiva — la prova di tutta Odesa.<br><br>🗺️ QUATTRO QUARTIERI<br><br>La città è divisa in quattro quartieri. Prima scegli un quartiere di partenza — lì sono i tuoi checkpoint attuali. Ogni quartiere ha la sua progressione. I veicoli si sbloccano globalmente, ma la velocità sale localmente in ogni quartiere: per finire tutto servono tutti e quattro.<br><br>🚦 CHECKPOINT<br><br>I checkpoint sono messi per farti esplorare Odesa invece di ripetere un percorso noto. A ogni tappa supera il numero richiesto col veicolo attuale e si aprirà il livello dopo.<br><br>DIFFICOLTÀ BASSA<br><br>Modalità conoscenza: indirizzo esatto, distanza dal checkpoint e checkpoint ben visibile con bagliore visto da lontano.<br><br>DIFFICOLTÀ MEDIA<br><br>Molti meno aiuti: solo l\'indirizzo esatto nel quartiere. Niente distanza, niente bagliore lontano, niente screenshot. Orientati da solo — questa modalità ti costringe a memorizzare la città.<br><br>DIFFICOLTÀ ESPERTO<br><br>Prova per chi conosce già bene la città: niente indirizzo, niente distanza, niente freccia, niente bagliore. Solo uno screenshot del posto vicino al checkpoint — guardalo, indovina dov\'è e trovalo da solo.<br><br>🚶 DALLA CORSA ALL\'AEREO<br><br>10 km/h — corsa<br>20 km/h — pattini<br>30 km/h — monopattino elettrico<br>40 km/h — bici elettrica<br>50 km/h — motorino<br>60 km/h — auto lenta<br>70 km/h — auto veloce<br>80 km/h — barca lenta<br>90 km/h — auto<br>100 km/h — auto<br>110 km/h — elicottero lento<br>120 km/h — auto<br>130 km/h — auto<br>140 km/h — barca<br>150 km/h — auto<br>160 km/h — moto<br>170 km/h — auto<br>180 km/h — yacht<br>190 km/h — auto<br>200 km/h — auto<br>210 km/h — elicottero veloce<br>220 km/h — auto<br>230 km/h — auto<br>240 km/h — auto<br>250 km/h — nave<br>310 km/h — aereo leggero<br>410 km/h — aereo<br><br>⭐ RICERCA<br><br>Scontri pericolosi e danni in città danno stelle di ricerca, max 10: auto ed edifici colpiti in velocità, semafori e alberi abbattuti. Fino a 30 km/h niente stelle — impara la città calmo ai livelli lenti.<br><br>🚔 INSEGUIMENTO<br><br>Più tappe superate, più volanti sulla mappa. Senza stelle ti lasciano, con le stelle parte l\'inseguimento: scappa o non farti prendere.<br><br>⚠️ SE LA POLIZIA TI PRENDE<br><br>Preso con ricerca attiva: meno un livello di veicolo (es. moto 160 km/h → auto 150 km/h). Il veicolo va conservato, non solo sbloccato.<br><br>📝 ESAME E PATENTE RESTITUITA<br><br>Pulsante «Riprendi la patente e paga i danni»: esame di N domande (N = le tue stelle) — fino a 5 zero errori, da 6 uno permesso. Supera e tieni il livello! Multe (monete): albero — 500, parcheggio — 1000, veicolo — 2000, edificio — 1000, semaforo — 1500, cartello — 100. Il campo «Danni» sotto le stelle mostra il totale finché resta una stella; spente le stelle, il conto riparte. Iniziare l’esame scala subito i danni dal saldo.<br><br>🚦 RISPETTA LE REGOLE<br><br>Più il veicolo è veloce, più l\'errore costa: incidente → stelle → polizia → livello perso. A volte meglio rallentare su un tratto difficile.<br><br>🌆 PERCHÉ STUDIARE LA CITTÀ<br><br>I checkpoint apriranno strade, incroci e scorciatoie — quel sapere lo chiederanno le difficoltà media ed esperto.<br><br>⚡ POTENZIAMENTO GLOBALE<br><br>Ogni giro completo di tutta la mappa dà +5% di velocità max: 100% → 105% → … → 200%. L\'ultimo aereo non è la fine, ma l\'inizio della caccia ai record.<br><br>🏆 DOPO IL TRAGUARDO<br><br>Record, velocità globale, percorsi su tutta la mappa, test di conoscenza ai livelli duri, veicoli vari, andare forte senza polizia dietro, Odesa libera.<br><br>🎯 OBIETTIVO FINALE<br><br>La strada: corsa 10 km/h → auto → moto → barche e yacht → elicotteri → aerei → quattro quartieri → tutta Odesa → velocità 200% → record propri. E soprattutto: conosci la città così bene da non servire più la navigazione. La velocità dà vantaggio, la città dà direzione, la prudenza conserva il veicolo. Buona fortuna per le strade di Odesa!<br><br>Comandi: W/S o frecce — gas/freno, A/D — sterzo, C — camera, M — zoom minimappa, F \u2014 veicolo, ESC — pausa/impostazioni.',fbTitle:'Feedback',fbPh:'Descrivi un bug o idea…',sendBtn:'Invia',sentOk:'Grazie! Salvato.'},
zh:{gas:'油门',brake:'刹车',steer:'方向',scoreIs:'成绩：',easyName:'低',hardName:'高',modeLabel:'难度',diffTitle:'难度区别',diffText:'低难度：小地图和天空光柱高亮显示检查点，并显示距离和带门牌号的准确地址。中难度：仅显示准确地址，无距离和光柱。高难度（专家，仅地点截图）——即将推出。每级统计独立。',helpBtn:'帮助',helpTitle:'帮助',helpText:'🚗 敖德萨：自由驾驶<br><br>欢迎来到庞大的虚拟敖德萨，这里的目标不仅是开得更快，而是逐步掌握整座城市。<br><br>探索街道、寻找检查点、解锁新载具，学会不用提示导航。你越了解城市，就走得越远。<br><br>🎯 主要目标<br><br>角色开局步行10公里/时。城市中布满检查点：收集它们以解锁越来越快的载具。10个检查点→新载具→新极速→新可能。从奔跑到飞机之路。当四个区全部征服后，将开启下一阶段——整个敖德萨的考验。<br><br>🗺️ 四个区<br><br>城市分为四个区。首先选择起始区——当前检查点就在那里。每区有各自进度。载具全局解锁，但速度在每区单独提升，所以全通关必须拿下四区。<br><br>🚦 检查点<br><br>检查点特意分散，逼你去探索敖德萨，而不是只走熟悉路线。每阶段用当前载具拿下指定数量，即可解锁下一级。<br><br>普通难度<br><br>熟悉模式：准确地址、到检查点的距离，以及远处可见的明亮检查点。<br><br>中等难度<br><br>提示少得多：仅限区内准确地址。无距离、无远处光柱、无截图。自己看路——这个模式逼你记住城市。<br><br>专家难度<br><br>给熟悉城市者的考验：无地址、无距离、无箭头、无光柱。只有检查点附近地点的截图——看看、猜猜在哪，然后自己找到。<br><br>🚶 从奔跑到飞机<br><br>10公里/时——奔跑<br>20公里/时——轮滑<br>30公里/时——电动滑板车<br>40公里/时——电单车<br>50公里/时——轻便摩托<br>60公里/时——慢速汽车<br>70公里/时——快速汽车<br>80公里/时——慢速小艇<br>90公里/时——汽车<br>100公里/时——汽车<br>110公里/时——慢速直升机<br>120公里/时——汽车<br>130公里/时——汽车<br>140公里/时——快艇<br>150公里/时——汽车<br>160公里/时——摩托<br>170公里/时——汽车<br>180公里/时——游艇<br>190公里/时——汽车<br>200公里/时——汽车<br>210公里/时——快速直升机<br>220公里/时——汽车<br>230公里/时——汽车<br>240公里/时——汽车<br>250公里/时——大船<br>310公里/时——轻型飞机<br>410公里/时——飞机<br><br>⭐ 通缉系统<br><br>危险碰撞和城市破坏会带来通缉星，最多10颗：高速撞车撞楼、撞倒红绿灯和树木。30公里/时以下无星——在慢速等级安心熟悉城市。<br><br>🚔 警察追捕<br><br>阶段过得越多，地图上警车越多。无星不理你，有星就追捕：甩掉或别被抓。<br><br>⚠️ 被警察抓住<br><br>通缉中被抓到掉一级载具（如160摩托→150汽车）。载具不仅要解锁，更要保住。<br><br>📝 考试与拿回驾照<br><br>按下「拿回驾照并支付损失」绿色按钮参加考试:N 道题(N = 你的星数)——5 星及以下零失误,6 星及以上可错 1。通过即保级! 罚款(金币):树木——500,停车场——1000,车辆——2000,建筑——1000,红绿灯——1500,标志——100。星星下的「损失」栏在有星时显示总额;星星消失后重新计数。开始考试即从金币余额扣除全部损失。<br><br>🚦 遵守交规<br><br>载具越快，失误代价越高：事故→通缉→警察→掉级。难走路段有时减速更明智。<br><br>🌆 为何要熟悉城市<br><br>检查点会带你发现新街道、路口和近道——中、高难度考的正是这些。<br><br>⚡ 全局提升<br><br>整图完整一圈+5%极速：100%→105%→…→200%。最后的飞机不是终点，而是纪录之战的起点。<br><br>🏆 通关之后<br><br>纪录、全局速度、整图路线、高难度城市知识考验、多种载具、无警追逐的狂飙、自由漫游敖德萨。<br><br>🎯 最终目标<br><br>路线：10公里跑→汽车→摩托→快艇游艇→直升机→飞机→四区→全敖德萨→200%速度→个人纪录。最重要的是：把城市摸得滚瓜烂熟，再也不需要导航。速度给优势，熟悉给方向，谨慎保住载具。祝在敖德萨街头好运！<br><br>操作：W/S或方向键——油门/刹车，A/D——转向，C——视角，M——小地图缩放，F——车辆，ESC——暂停/设置。',fbTitle:'反馈',fbPh:'描述错误或建议…',sendBtn:'发送',sentOk:'谢谢！已保存。'},
ja:{gas:'アクセル',brake:'ブレーキ',steer:'ハンドル',scoreIs:'結果：',easyName:'低',hardName:'高',modeLabel:'難易度',diffTitle:'難易度の違い',diffText:'低：ミニマップと空のビームでチェックポイントを表示、距離と番地付きの正確な住所を表示。中：正確な住所のみ、距離もビームもなし。高（エキスパート、場所のスクリーンショットのみ）——近日公開。統計はレベルごとに個別。',helpBtn:'ヘルプ',helpTitle:'ヘルプ',helpText:'🚗 オデーサ：フリードライブ<br><br>広大なバーチャル・オデーサへようこそ。目的は速く走ることだけでなく、街全体を少しずつ制覇すること。<br><br>通りを探索し、チェックポイントを見つけ、新しい乗り物を解放し、ヒントなしで進めるようになろう。街を知るほど遠くへ行ける。<br><br>🎯 メイン目標<br><br>最初は時速10kmの徒歩。街中に多数のチェックポイント：集めてどんどん速い乗り物を解放しよう。10個→新車両→新最高速→新可能性。徒歩から飛行機への道。全4区を完全制覇すると次ステージ——オデーサ全体の試練が開く。<br><br>🗺️ 4つの区<br><br>街は4区に分かれる。まず開始区を選ぶ——今のチェックポイントはそこ。各区に独自の成長あり。車両解放は全体共通、速度育成は各区ローカル。完全制覇には4区が必要。<br><br>🚦 チェックポイント<br><br> checkpointsは見慣れた道ではなくオデーサ探索を強いる配置。今の乗り物で規定数を回れば次レベル解放。<br><br>低難易度<br><br>慣れモード：正確な住所、距離、遠くから見える明るいチェックポイント付き。<br><br>中難易度<br><br>ヒント激減：区内の正確な住所のみ。距離なし、遠方の光なし、スクショなし。自力で道を読め——街を覚えざるを得ないモード。<br><br>エキスパート<br><br>街を知り尽くした者への試練：住所・距離・矢印・光なし。あるのは近くのスクショのみ——見て場所を当て、自力で探せ。<br><br>🚶 徒歩から飛行機へ<br><br>10km/h——徒歩<br>20km/h——ローラー<br>30km/h——電動キックボード<br>40km/h——電動自転車<br>50km/h——スクーター<br>60km/h——遅い車<br>70km/h——速い車<br>80km/h——遅いボート<br>90km/h——車<br>100km/h——車<br>110km/h——遅いヘリ<br>120km/h——車<br>130km/h——車<br>140km/h——ボート<br>150km/h——車<br>160km/h——バイク<br>170km/h——車<br>180km/h——ヨット<br>190km/h——車<br>200km/h——車<br>210km/h——速いヘリ<br>220km/h——車<br>230km/h——車<br>240km/h——車<br>250km/h——船<br>310km/h——軽飛行機<br>410km/h——飛行機<br><br>⭐ 指名手配<br><br>危険な衝突や街の破壊で星、最大10：高速での車・建物衝突、信号・街路樹破壊。時速30km以下は無星——低速で安心して街慣れ。<br><br>🚔 警察の追跡<br><br>進むほど街のパトカー増。星なしは放置、星ありで追跡開始：逃げ切るか捕まるな。<br><br>⚠️ 捕まったら<br><br>手配中に捕獲で車両1レベル降格（例：160km/hバイク→150km/h車）。解放だけでなく維持せよ。<br><br>📝 試験と免許の取り戻し<br><br>「免許を取り戻して損害を支払う」緑ボタンで試験:N問(N=星の数)——5星迄ミス不可、6以上は1ミス可。合格で維持! 罰金(コイン):木——500、駐車場——1000、車両——2000、建物——1000、信号——1500、標識——100。星の下の「損害」欄は星がある間に合計を表示;星が消えるとカウントは最初から。試験開始で損害全額がコイン残高から引かれる。<br><br>🚦 交通ルールを守れ<br><br>速いほどミスの代償大：事故→星→警察→降格。難所は減速が賢明な場合も。<br><br>🌆 なぜ街を学ぶのか<br><br>チェックポイントが新通り・交差点・近道を開く——中・上級で問われる知識。<br><br>⚡ グローバル強化<br><br>全マップ一周ごとに最高速+5%：100%→105%→…→200%。最後の飛行機は終わりでなく記録戦の始まり。<br><br>🏆 制覇後<br><br>記録、全体速度、全図ルート、高難度知識テスト、多彩な車両、警察なし爆走、自由探索。<br><br>🎯 最終目標<br><br>道：徒歩10km→車→バイク→ボート・ヨット→ヘリ→飛行機→4区→全オデーサ→速度200%→自己記録。一番大事——ナビ不要なほど街を知れ。速度は武器、知識は方向、慎重さは車両を守る。オデーサの街に幸あれ！<br><br>操作：W/Sや矢印——アクセル/ブレーキ、A/D——ハンドル、C——カメラ、M——ミニマップズーム、F——乗り物、ESC——ポーズ/設定。',fbTitle:'連絡',fbPh:'バグやアイデアを書く…',sendBtn:'送信',sentOk:'ありがとう！保存しました。'},
ar:{gas:'وقود',brake:'فرامل',steer:'توجيه',scoreIs:'النتيجة:',easyName:'منخفضة',hardName:'عالية',modeLabel:'الصعوبة',diffTitle:'فرق الصعوبة',diffText:'منخفضة: تظهر نقطة التفتيش على الخريطة المصغرة وبشعاع سماوي، مع المسافة والعنوان الدقيق برقم المبنى. متوسطة: العنوان الدقيق فقط، بلا مسافة ولا شعاع. عالية (خبير، لقطة للمكان فقط) — قريبًا. إحصاءات منفصلة لكل مستوى.',helpBtn:'مساعدة',helpTitle:'مساعدة',helpText:'🚗 أوديسا: قيادة حرة<br><br>مرحبًا بك في أوديسا الافتراضية الكبيرة، حيث الهدف ليس السرعة فقط بل إتقان المدينة كلها تدريجيًا.<br><br>استكشف الشوارع، واعثر على نقاط التفتيش، وافتح مركبات جديدة وتعلّم التنقل بلا تلميحات. كلما عرفت المدينة أكثر وصلت أبعد.<br><br>🎯 الهدف الرئيسي<br><br>تبدأ شخصيتك مشيًا بسرعة 10 كم/س. نقاط تفتيش كثيرة في المدينة: اجمعها لتفتح مركبات أسرع فأسرع. 10 نقاط → مركبة جديدة → سرعة قصوى جديدة → إمكانيات جديدة. الطريق من الجري إلى الطائرة. وعند إتقان الأحياء الأربعة إتقانًا كاملًا تُفتح المرحلة التالية — اختبار أوديسا كلها.<br><br>🗺️ الأحياء الأربعة<br><br>المدينة مقسمة إلى أربعة أحياء. أولًا تختار حي البداية — نقاطك الحالية هناك. لكل حي تقدمه الخاص. فتح المركبات عام، لكن السرعة تُطوَّر محليًا في كل حي، لذا يلزم الأحياء الأربعة للإتمام.<br><br>🚦 نقاط التفتيش<br><br>النقاط موزعة لتجبرك على استكشاف أوديسا لا تكرار طريق مألوف. في كل مرحلة اجتز العدد المطلوب بالمركبة الحالية لتفتح المستوى التالي.<br><br>سهلة<br><br>وضع التعارف: عنوان دقيق، ومسافة النقطة، ونقطة واضحة بتوهج يُرى من بعيد.<br><br>متوسطة<br><br>تلميحات أقل بكثير: العنوان الدقيق داخل الحي فقط. بلا مسافة ولا توهج بعيد ولا صور. اهتدِ بنفسك — هذا الوضع يجبرك على حفظ المدينة.<br><br>خبير<br><br>اختبار لمن يعرف المدينة جيدًا: لا عنوان ولا مسافة ولا سهم ولا توهج. فقط صورة للمكان قرب النقطة — انظر وخمّن أين هو ثم جده بنفسك.<br><br>🚶 من الجري إلى الطائرة<br><br>10 كم/س — جري<br>20 كم/س — زلاجات<br>30 كم/س — سكوتر كهربائي<br>40 كم/س — دراجة كهربائية<br>50 كم/س — دراجة نارية صغيرة<br>60 كم/س — سيارة بطيئة<br>70 كم/س — سيارة سريعة<br>80 كم/س — قارب بطيء<br>90 كم/س — سيارة<br>100 كم/س — سيارة<br>110 كم/س — مروحية بطيئة<br>120 كم/س — سيارة<br>130 كم/س — سيارة<br>140 كم/س — قارب<br>150 كم/س — سيارة<br>160 كم/س — دراجة نارية<br>170 كم/س — سيارة<br>180 كم/س — يخت<br>190 كم/س — سيارة<br>200 كم/س — سيارة<br>210 كم/س — مروحية سريعة<br>220 كم/س — سيارة<br>230 كم/س — سيارة<br>240 كم/س — سيارة<br>250 كم/س — سفينة<br>310 كم/س — طائرة خفيفة<br>410 كم/س — طائرة<br><br>⭐ البحث<br><br>الاصطدامات الخطيرة وأضرار المدينة تجلب نجوم البحث، بحد 10: صدم السيارات والمباني بسرعة، وإسقاط الإشارات والأشجار. حتى 30 كم/س لا نجوم — تعلّم المدينة بهدوء في المستويات البطيئة.<br><br>🚔 مطاردة الشرطة<br><br>كلما اجتزت مراحل زادت سيارات الشرطة في الخريطة. بلا نجوم يتركونك، ومع النجوم تبدأ المطاردة: اهرب أو لا تُمسك.<br><br>⚠️ إذا أمسكت بك الشرطة<br><br>الإمساك مع بحث نشط يُنقص مستوى مركبة (مثلًا دراجة 160 كم/س ← سيارة 150 كم/س). المركبة تُحفَظ لا تُفتح فقط.<br><br>📝 الامتحان واستعادة الرخصة<br><br>زر «استعادة الرخصة ودفع الضرر»: اختبار من N أسئلة (N = نجومك) — حتى 5 نجوم دون أخطاء، 6+ يسمح بخطأ واحد. انجح واحتفظ بمستواك! غرامات (عملات): شجرة — 500، موقف — 1000، مركبة — 2000، مبنى — 1000، إشارة — 1500، لافتة — 100. حقل «الأضرار» تحت النجوم يعرض المجموع ما دامت نجمة موجودة؛ عند اختفائها يبدأ العد من جديد. بدء الاختبار يخصم الضرر من الرصيد فورًا.<br><br>🚦 احترم القواعد<br><br>كلما زادت سرعة المركبة غلا ثمن الخطأ: حادث → نجوم → شرطة → خسارة مستوى. أحيانًا الأعقل تخفيف السرعة في المقطع الصعب.<br><br>🌆 لماذا تدرس المدينة<br><br>النقاط ستفتح شوارع وتقاطعات وطرقًا مختصرة — هذا العلم ما تطلبه المتوسطة والخبير.<br><br>⚡ ترقية شاملة<br><br>كل لفة كاملة للخريطة +5% للسرعة القصوى: 100% ← 105% ← … ← 200%. آخر طائرة ليست النهاية بل بداية صراع الأرقام.<br><br>🏆 بعد الإتمام<br><br>أرقام، وسرعة شاملة، ومسارات بكامل الخريطة، واختبارات معرفة في المستويات الصعبة، ومركبات متنوعة، وقيادة سريعة بلا شرطة خلفك، وتجوال حر في أوديسا.<br><br>🎯 الهدف النهائي<br><br>الطريق: جري 10 كم/س ← سيارات ← دراجات ← قوارب ويخوت ← مروحيات ← طائرات ← أربعة أحياء ← أوديسا كلها ← سرعة 200% ← أرقامك الخاصة. والأهم: اعرف المدينة جيدًا حتى لا تحتاج ملاحة. السرعة أفضلية، ومعرفة المدينة اتجاه، والحذر يحفظ المركبة. حظًا في شوارع أوديسا!<br><br>التحكم: W/S أو الأسهم — بنزين/فرامل، A/D — توجيه، C — كاميرا، M — تكبير الخريطة، F — مركبة، ESC — إيقاف/إعدادات.',fbTitle:'تواصل',fbPh:'صف خطأ أو فكرة…',sendBtn:'إرسال',sentOk:'شكرا! تم الحفظ.'},
hi:{gas:'गैस',brake:'ब्रेक',steer:'स्टीयरिंग',scoreIs:'परिणाम:',easyName:'कम',hardName:'उच्च',modeLabel:'कठिनाई',diffTitle:'अंतर',diffText:'निम्न: चेकपॉइंट मिनीमैप और आकाश-बीम में दिखता है, दूरी और मकान नंबर सहित सटीक पता। मध्यम: केवल सटीक पता, दूरी/बीम नहीं। उच्च (एक्सपर्ट, केवल स्थान का स्क्रीनशॉट) — जल्द। आँकड़े हर स्तर के अलग।',helpBtn:'सहायता',helpTitle:'सहायता',helpText:'🚗 ओडेसा: फ्री ड्राइविंग<br><br>बड़े वर्चुअल ओडेसा में स्वागत, जहाँ लक्ष्य सिर्फ तेज़ चलना नहीं बल्कि धीरे-धीरे पूरा शहर जीतना है।<br><br>गलियाँ घूमो, चेकपॉइंट खोजो, नए वाहन खोलो और बिना हिंट चलना सीखो। शहर जितना जानोगे उतना आगे जाओगे।<br><br>🎯 मुख्य लक्ष्य<br><br>शुरुआत में किरदार 10 किमी/घं पैदल चलता है। शहर में कई चेकपॉइंट हैं: इन्हें इकट्ठा करो और तेज़ वाहन खोलो। 10 चेकपॉइंट → नया वाहन → नई टॉप स्पीड → नए मौके। दौड़ से विमान तक का सफर। चारों जिले पूरी तरह जीतने पर अगला चरण — पूरे ओडेसा की परीक्षा।<br><br>🗺️ चार जिले<br><br>शहर चार जिलों में बँटा है। पहले शुरुआती जिला चुनो — मौजूदा चेकपॉइंट वहीं। हर जिले की अपनी प्रगति। वाहन глобली खुलते हैं, पर गति हर जिले में अलग बढ़ती है, इसलिए पूर्ण जीत के लिए चारों चाहिए।<br><br>🚦 चेकपॉइंट<br><br>चेकपॉइंट ऐसे बिछे हैं कि एक ही जानी राह नहीं, ओडेसा घूमना पड़े। हर चरण में मौजूदा वाहन से तय संख्या पूरी करो — अगला स्तर खुलेगा।<br><br>आसान<br><br>जान-पहचान मोड: सटीक पता, चेकपॉइंट की दूरी और दूर से दिखता चमकता चेकपॉइंट।<br><br>मध्यम<br><br>हिंट काफी कम: जिले के अंदर सिर्फ सटीक पता। दूरी नहीं, दूर की चमक नहीं, स्क्रीनशॉट नहीं। खुद रास्ता पढ़ो — यह मोड शहर रटवाता है।<br><br>एक्सपर्ट<br><br>शहर जानने वालों की परीक्षा: न पता, न दूरी, न तीर, न चमक। सिर्फ चेकपॉइंट के पास की जगह का स्क्रीनशॉट — देखो, पहचानो कहाँ है, खुद खोजो।<br><br>🚶 दौड़ से विमान तक<br><br>10 किमी/घं — दौड़<br>20 किमी/घं — स्केट्स<br>30 किमी/घं — ई-स्कूटर<br>40 किमी/घं — ई-बाइक<br>50 किमी/घं — मोपेड<br>60 किमी/घं — धीमी कार<br>70 किमी/घं — तेज़ कार<br>80 किमी/घं — धीमी नाव<br>90 किमी/घं — कार<br>100 किमी/घं — कार<br>110 किमी/घं — धीमा हेलीकॉप्टर<br>120 किमी/घं — कार<br>130 किमी/घं — कार<br>140 किमी/घं — नाव<br>150 किमी/घं — कार<br>160 किमी/घं — बाइक<br>170 किमी/घं — कार<br>180 किमी/घं — यॉट<br>190 किमी/घं — कार<br>200 किमी/घं — कार<br>210 किमी/घं — तेज़ हेलीकॉप्टर<br>220 किमी/घं — कार<br>230 किमी/घं — कार<br>240 किमी/घं — कार<br>250 किमी/घं — जहाज़<br>310 किमी/घं — हल्का विमान<br>410 किमी/घं — विमान<br><br>⭐ तलाश<br><br>खतरनाक टक्करें और शहरी नुकसान तलाश के सितारे लाते हैं, अधिकतम 10: रफ़्तार में कार-इमारत टक्कर, गिरे सिग्नल-पेड़। 30 किमी/घं तक कोई सितारा नहीं — धीमे स्तरों में आराम से शहर सीखो।<br><br>🚔 पुलिस पीछा<br><br>चरण जितने जीते, नक्शे में उतनी पुलिस गाड़ियाँ। सितारों बिना छोड़ देते हैं, सितारों साथ पीछा शुरू: बचो या पकड़े मत जाओ।<br><br>⚠️ पुलिस पकड़े तो<br><br>तलाश में पकड़े गए तो एक वाहन स्तर घटेगा (जैसे 160 बाइक → 150 कार)। वाहन खोलना ही नहीं, बचाना भी है।<br><br>📝 परीक्षा और लाइसेंस वापसी<br><br>«लाइसेंस वापस लो और नुकसान चुकाओ» बटन दबाओ और परीक्षा दो: N प्रश्न (N = तुम्हारे सितारे) — 5 तक शून्य गलती, 6+ पर 1 छूट। पास करो, स्तर बचाओ! जुर्माना (सिक्के): पेड़ — 500, पार्किंग — 1000, वाहन — 2000, इमारत — 1000, सिग्नल — 1500, साइन — 100। सितारों के नीचे «नुकसान» फ़ील्ड तब तक कुल दिखाता है जब तक कोई सितारा है; सितारे बुझते ही गिनती फिर से। परीक्षा शुरू करते ही नुकसान बैलेंस से कट जाता है।<br><br>🚦 नियम मानो<br><br>वाहन जितना तेज़, गलती उतनी महँगी: हादसा → सितारे → पुलिस → स्तर गया। मुश्किल कट पर कभी धीमे होना समझदारी।<br><br>🌆 शहर क्यों सीखो<br><br>चेकपॉइंट नई गलियाँ, चौराहे, शॉर्टकट खोलेंगे — यही ज्ञान मध्यम-एक्सपर्ट माँगेंगे।<br><br>⚡ ग्लोबल बढ़त<br><br>पूरे नक्शे के हर चक्कर पर +5% टॉप स्पीड: 100% → 105% → … → 200%। आखिरी विमान अंत नहीं, रिकॉर्ड-जंग की शुरुआत।<br><br>🏆 जीत के बाद<br><br>रिकॉर्ड, ग्लोबल गति, पूरे नक्शे के रूट, कठिन स्तरों में ज्ञान-परीक्षा, तरह-तरह के वाहन, बिना पुलिस तेज़ ड्राइव, ओडेसा में खुला घूमना।<br><br>🎯 अंतिम लक्ष्य<br><br>सफर: 10 किमी दौड़ → कारें → बाइकें → नावें-यॉट → हेलीकॉप्टर → विमान → चार जिले → पूरा ओडेसा → 200% गति → अपने रिकॉर्ड। सबसे ज़रूरी — शहर इतना जानो कि नेविगेशन चाहिए ही नहीं। गति लाभ देती है, ज्ञान दिशा, सावधानी वाहन बचाती है। ओडेसा की गलियों में शुभकामनाएँ!<br><br>नियंत्रण: W/S या तीर — रेस/ब्रेक, A/D — स्टीयरिंग, C — कैमरा, M — मिनीमैप ज़ूम, F — वाहन, ESC — पॉज़/सेटिंग।',fbTitle:'संपर्क',fbPh:'बग या विचार लिखें…',sendBtn:'भेजें',sentOk:'धन्यवाद! सहेजा गया।'}};
for(const _lng in LX){ if(!LANG[_lng]) continue; const _src=LX[_lng]; for(const _kk in _src){ LANG[_lng][_kk]=_src[_kk]; } }
try{ const LX2={uk:'C \u2014 \u043a\u0430\u043c\u0435\u0440\u0430',en:'C \u2014 camera',ru:'C \u2014 \u043a\u0430\u043c\u0435\u0440\u0430',fr:'C \u2014 cam\u00e9ra',de:'C \u2014 Kamera',es:'C \u2014 c\u00e1mara',it:'C \u2014 camera',zh:'C\u2014\u76f8\u673a',ja:'C\u2014\u30ab\u30e1\u30e9',ar:'C \u2014 \u0643\u0627\u0645\u064a\u0631\u0627',hi:'C \u2014 \u0915\u0948\u092e\u0930\u093e'}; for(const _l2 in LX2){ if(LANG[_l2]) LANG[_l2].camHint=LX2[_l2]; }
try{ const LX3={uk:'Обери район або грай по всій Одесі.',en:'Pick a district or play across Odesa.',ru:'Выбери район или играй по всей Одессе.',fr:'Choisis un district ou joue dans tout Odessa.',de:'Wähle einen Bezirk oder spiele in ganz Odessa.',es:'Elige un distrito o juega en toda Odesa.',it:'Scegli un quartiere o gioca in tutta Odessa.',zh:'选择一个区域，或畅玩整个敖德萨。',ja:'地区を選ぶか、オデーサ全域で遊ぼう。',ar:'اختر منطقة أو العب في أوديسا كلها.',hi:'जिला चुनें या पूरे ओडेसा में खेलें।'}; for(const _l3 in LX3){ if(LANG[_l3]) LANG[_l3].distHint=LX3[_l3]; } }catch(e){} }catch(e){}
// ===== v54: официальные названия районов (источники: решение Одесского горсовета №1198-VIII от 03.05.2023;
// en.wikipedia Odesa: Kyivskyi / Khadzhybeiskyi / Prymorskyi / Peresypskyi Districts;
// de.wikipedia Odessa: Rajon Kyjiwskyj / Khadjibeyskyj / Prymorskyj / Peresypskyj;
// Wikidata: Prymorskyi Raion (Q4378731), Peresypskyi Raion (Q4445200), Khadzhybeiskyi Raion (Q4277948);
// ru.wikipedia: Пересыпский / Хаджибейский районы; zh: 敖德萨 (city); ja: オデーサ (city), プリモルスキー区;
// fr: Odessa, Khadjibeï; city exonyms per language Wikipedia titles) =====
const DISTR={
ru:{'Київський район':'Киевский район','Київський':'Киевский','Приморський район':'Приморский район','Приморський':'Приморский','Пересипський район':'Пересыпский район','Пересипський':'Пересыпский','Хаджибейський район':'Хаджибейский район','Хаджибейський':'Хаджибейский'},
en:{'Київський район':'Kyivskyi District','Київський':'Kyivskyi','Приморський район':'Prymorskyi District','Приморський':'Prymorskyi','Пересипський район':'Peresypskyi District','Пересипський':'Peresypskyi','Хаджибейський район':'Khadzhybeiskyi District','Хаджибейський':'Khadzhybeiskyi'},
de:{'Київський район':'Rajon Kyjiwskyj','Київський':'Kyjiwskyj','Приморський район':'Rajon Prymorskyj','Приморський':'Prymorskyj','Пересипський район':'Rajon Peresypskyj','Пересипський':'Peresypskyj','Хаджибейський район':'Rajon Khadjibeyskyj','Хаджибейський':'Khadjibeyskyj'},
fr:{'Київський район':'Raïon Kyivskyi','Київський':'Kyivskyi','Приморський район':'Raïon Prymorskyi','Приморський':'Prymorskyi','Пересипський район':'Raïon Peresypskyi','Пересипський':'Peresypskyi','Хаджибейський район':'Raïon Khadzhybeiskyi','Хаджибейський':'Khadzhybeiskyi'},
es:{'Київський район':'Distrito Kyivskyi','Київський':'Kyivskyi','Приморський район':'Distrito Prymorskyi','Приморський':'Prymorskyi','Пересипський район':'Distrito Peresypskyi','Пересипський':'Peresypskyi','Хаджибейський район':'Distrito Khadzhybeiskyi','Хаджибейський':'Khadzhybeiskyi'},
it:{'Київський район':'Distretto Kyivskyi','Київський':'Kyivskyi','Приморський район':'Distretto Prymorskyi','Приморський':'Prymorskyi','Пересипський район':'Distretto Peresypskyi','Пересипський':'Peresypskyi','Хаджибейський район':'Distretto Khadzhybeiskyi','Хаджибейський':'Khadzhybeiskyi'},
zh:{'Київський район':'基辅斯基区','Київський':'基辅斯基','Приморський район':'滨海区','Приморський':'滨海','Пересипський район':'佩列西普区','Пересипський':'佩列西普','Хаджибейський район':'哈吉贝区','Хаджибейський':'哈吉贝'},
ja:{'Київський район':'キーウスキー区','Київський':'キーウスキー','Приморський район':'プリモルスキー区','Приморський':'プリモルスキー','Пересипський район':'ペレシプスキー区','Пересипський':'ペレシプスキー','Хаджибейський район':'ハジベイスキー区','Хаджибейський':'ハジベイスキー'},
ar:{'Київський район':'حي كييفسكي','Київський':'كييفسكي','Приморський район':'حي بريمورسكي','Приморський':'بريمورسكي','Пересипський район':'حي بيريسيبسكي','Пересипський':'بيريسيبسكي','Хаджибейський район':'حي خاجيبейسكي','Хаджибейський':'خاجيبейسكي'},
hi:{'Київський район':'कीवस्की जिला','Київський':'कीवस्की','Приморський район':'प्रिमोरस्की जिला','Приморський':'प्रिमोरस्की','Пересипський район':'पेरेसिपस्की जिला','Пересипський':'पेरेसिपस्की','Хаджибейський район':'खाजिबेईस्की जिला','Хаджибейський':'खाजिबेईस्की'}
};
const CITYN={uk:'Одеса',ru:'Одесса',en:'Odesa',de:'Odessa',fr:'Odessa',es:'Odesa',it:'Odessa',zh:'敖德萨',ja:'オデーサ',ar:'أوديسا',hi:'ओडेसा'};

}catch(e){}

function t(k){ try{ const L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; const d=LANG[L]||LANG.en; if(d[k]!==undefined) return d[k]; if(LANG.en[k]!==undefined) return LANG.en[k]; if(LANG.uk[k]!==undefined) return LANG.uk[k]; return k; }catch(e){ return k; } }
function scoreWord(n){ n=Math.abs(Math.round(n))%100; const d=n%10; let L='uk'; try{ L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; }catch(e){}
  if(L==='en'){ if(d===1&&n!==11) return 'coin'; return 'coins'; }
  if(L==='fr') return 'pièces';
  if(L==='de') return 'Münzen';
  if(L==='es') return 'monedas';
  if(L==='it') return 'monete';
  if(L==='zh') return '金币';
  if(L==='ja') return 'コイン';
  if(L==='ar') return 'عملة';
  if(L==='hi') return 'सिक्के';
  if(L==='ru'){ if(n>10&&n<20) return 'монет'; if(d>1&&d<5) return 'монеты'; if(d===1) return 'монета'; return 'монет'; }
  if(n>10&&n<20) return 'монета'; if(d>1&&d<5) return 'монети'; if(d===1) return 'монета'; return 'монет'; }
let AC=null, engOsc=null, engGain=null, musGain=null, sfxGain=null, crashGain=null, sirenGain=null, sirenOsc=null, noiseBuf=null, musTimer=null, musStep=0, musHold=0;
function audioInit(){
    if(AC){ if(AC.state==='suspended') AC.resume(); return; }
    try{
        AC=new (window.AudioContext||window.webkitAudioContext)();
        engOsc=AC.createOscillator(); engOsc.type='sawtooth'; engOsc.frequency.value=60;
        const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=300;
        engGain=AC.createGain(); engGain.gain.value=0;
        engOsc.connect(lp); lp.connect(engGain); engGain.connect(AC.destination); engOsc.start();
        musGain=AC.createGain(); musGain.connect(AC.destination);
        sfxGain=AC.createGain(); sfxGain.connect(AC.destination);
        noiseBuf=AC.createBuffer(1,AC.sampleRate,AC.sampleRate);
        const nd=noiseBuf.getChannelData(0);
        for(let ni=0;ni<nd.length;ni++) nd[ni]=Math.random()*2-1;
        crashGain=AC.createGain(); crashGain.connect(AC.destination);
        sirenOsc=AC.createOscillator(); sirenOsc.type='triangle'; sirenOsc.frequency.value=700;
        const slfo=AC.createOscillator(); slfo.type='sine'; slfo.frequency.value=0.16;
        const slg=AC.createGain(); slg.gain.value=260;
        slfo.connect(slg); slg.connect(sirenOsc.frequency);
        sirenGain=AC.createGain(); sirenGain.gain.value=0;
        sirenOsc.connect(sirenGain); sirenGain.connect(AC.destination);
        sirenOsc.start(); slfo.start();
        applyVolumes();
        musTimer=setInterval(musicStep,200);
        try{ if(SAVE.settings.musicOn===false&&musTimer){ clearInterval(musTimer); musTimer=null; } }catch(e){}
    }catch(e){}
}
function applyVolumes(){
    if(!AC) return;
    try{
        musGain.gain.value=(SAVE.settings.musicOn===false?0:volScaled(SAVE.settings.music,70)*0.3);
        sfxGain.gain.value=(SAVE.settings.sfxOn===false?0:volScaled(SAVE.settings.sfx,80)*0.6);
        if(crashGain) crashGain.gain.value=(SAVE.settings.sfxOn===false?0:volScaled(SAVE.settings.crash,80));
    }catch(e){}
}
window.__MUSIC={menu:['Start-Pro-230-A-Street-light-male_96kbps.mp3'],levels:{'10':['10-Pro-228-A-Street-light-female_96kbps.mp3'],'20':['20-Pro-212-\u0410-Street-light-male_96kbps.mp3'],'30':['30-Pro-057-A-Street-light-female_96kbps.mp3'],'40':['40-Pro-152-A-Street-light-male-ukr_96kbps.mp3'],'50':['50-Pro-196-A-Street-light-female_96kbps.mp3'],'60':['60-Pro-231-A-Street-light-male_96kbps.mp3'],'70':['70-Pro-065-A-Street-light-male_96kbps.mp3'],'80':['80-Pro-094-A-Street-light-female_96kbps.mp3'],'90':['90-Pro-138-A-Street-light-female-male_96kbps.mp3'],'100':['100-Pro-150-A-Street-light-female_96kbps.mp3'],'110':['110-Pro-127-A-Street-light-female-male-ukr_96kbps.mp3'],'120':['120-Pro-100-A-Street-light-male-extend_96kbps.mp3'],'130':['130-Pro-156-A-Street-light-female_96kbps.mp3'],'140':['140-Pro-146-A-Street-light-male_96kbps.mp3'],'150':['150-Pro-265-A-Street-light-male_96kbps.mp3'],'160':['160-Pro-174-A-Street-light-male_96kbps.mp3'],'170':['170-Pro-154-A-Street-light-male_96kbps.mp3'],'180':['180-Pro-192-A-Street-light-male_96kbps.mp3'],'190':['190-Pro-135-A-Street-light-female-male-ukr_96kbps.mp3'],'200':['200-Pro-213-\u0410-Street-light-male_96kbps.mp3'],'210':['210-Pro-188-A-Street-light-female-male_96kbps.mp3'],'220':['220-Pro-056-A-Street-light-female_96kbps.mp3'],'250':['250-Pro-052-A-Street-light-female_96kbps.mp3'],'310':['310-Free-026-A-Street-light-male_96kbps.mp3'],'410':['410-free-025-A-Street-Light-female_96kbps.mp3']}};/*v231*/
var __musEl=[null,null],__musIdx=0,__musCur=null,__musWant=null,__musSt=0,__musT=0;
function musicFiles(k){ try{ var M=window.__MUSIC; if(!M) return null; if(k==='menu') return M.menu; if(M.levels&&M.levels[k]) return M.levels[k]; }catch(e){} return null; }
function musicWant(k){ try{ __musWant=k; }catch(e){} }
function musicEl(i){ try{ if(typeof Audio==='undefined') return null; if(!__musEl[i]){ __musEl[i]=new Audio(); __musEl[i].preload='none'; __musEl[i].loop=true; __musEl[i].volume=0; __musEl[i].addEventListener('error',function(){ try{ __musEl[i].setAttribute('data-err',String(Date.now())); }catch(e){} }); } return __musEl[i]; }catch(e){ return null; } }
function musicLevel(){ try{ var m=''; try{ m=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; }catch(e){} var sp=null; try{ var r=VEH_ROSTER(); for(var i=0;i<r.length;i++){ if(r[i].m===m){ sp=r[i].speed; break; } } }catch(e){} if(sp===null||sp===undefined) return; var files=musicFiles(String(sp)); if(files&&files.length) musicWant(String(sp)); }catch(e){} }
function musicTick(){ try{
 if(typeof Audio==='undefined') return;
 var off=false; try{ off=!!(SAVE&&SAVE.settings&&SAVE.settings.musicOn===false); }catch(e){}/*v232*/
 var now=0; try{ now=performance.now(); }catch(e){ try{ now=Date.now(); }catch(e2){} }
 var _mvol=0.7; try{ _mvol=volScaled(SAVE.settings.music,70); }catch(e){}/*v232*/
 var i;
 if(off){ for(i=0;i<2;i++){ try{ if(__musEl[i]&&!__musEl[i].paused) __musEl[i].pause(); }catch(e){} } __musCur=null; __musSt=0; return; }
 var want=__musWant||'menu';
 if(!__musEl[0]&&!__musEl[1]){ try{ var _ea232=null; try{ _ea232=window.__earlyMus||null; }catch(e){} if(_ea232&&!_ea232.paused){ __musEl[__musIdx]=_ea232; try{ _ea232.setAttribute('data-k','music/Start-Pro-230-A-Street-light-male_96kbps.mp3'); }catch(e){} if(want==='menu'){ __musCur='menu'; __musSt=0; } } try{ window.__earlyMus=null; }catch(e){} }catch(e){} }/*v232*/
 if(want!==__musCur&&__musSt===0){ __musSt=1; __musT=now; }
 if(__musSt===1){
  var el=__musEl[__musIdx],done=true;
  try{ if(el&&!el.paused){ var p=Math.min(1,(now-__musT)/1200); el.volume=Math.max(0,_mvol*(1-p));/*v232*/ if(p>=1){ el.pause(); } else { done=false; } } }catch(e){ done=true; }
  if(done){
   var files=musicFiles(want);
   if(!files||!files.length){ __musCur=want; __musSt=0; return; }
   __musIdx=1-__musIdx;
   var ne=musicEl(__musIdx);
   if(!ne){ __musCur=want; __musSt=0; return; }
   try{
    var src='music/'+files[Math.floor(Math.random()*files.length)];
    if((ne.getAttribute('data-k')||'')!==src){ ne.setAttribute('data-k',src); try{ ne.src=src; }catch(e){} }
    ne.volume=0;
    var pr=null; try{ pr=ne.play(); }catch(e){}
    if(pr&&pr.catch) pr.catch(function(){});
    __musSt=2; __musT=now;
   }catch(e){ __musCur=want; __musSt=0; }
  }
 } else if(__musSt===2){
  var ne2=__musEl[__musIdx],p2=0;
  try{ p2=Math.min(1,(now-__musT)/800); if(ne2&&!ne2.paused) ne2.volume=_mvol*p2;/*v232*/ }catch(e){}
  if(p2>=1){ __musCur=want; __musSt=0; try{ if(ne2) ne2.volume=_mvol; }catch(e){}/*v232*/ }
 } else {
  var ce=musicEl(__musIdx);/*v232*/
  try{
   if(ce&&ce.paused){
    var err=0; try{ err=parseInt(ce.getAttribute('data-err')||'0',10)||0; }catch(e){}
    var datk=ce.getAttribute('data-k')||'';
    if(datk===''||Date.now()-err>10000){
     if(datk===''){ var files2=musicFiles(want); if(files2&&files2.length){ var s2='music/'+files2[Math.floor(Math.random()*files2.length)]; ce.setAttribute('data-k',s2); try{ ce.src=s2; }catch(e){} } }
     if((ce.getAttribute('data-k')||'')!==''){ ce.volume=_mvol;/*v232*/ var pr2=null; try{ pr2=ce.play(); }catch(e){} if(pr2&&pr2.catch) pr2.catch(function(){}); }
    }
   } else if(ce){ try{ var _dv232=_mvol-ce.volume; if(_dv232>0.02||_dv232<-0.02){ ce.volume=ce.volume+(_dv232>0?0.05:-0.05); } }catch(e){} }/*v232*/
  }catch(e){}
  if(!__musCur) __musCur=want;
 }
}catch(e){} }
/*MUS231*/
try{ musicWant('menu'); }catch(e){}
try{ setInterval(function(){ try{ musicTick(); }catch(e){} },250); }catch(e){}
try{ if(typeof document!=='undefined'&&document.addEventListener){ var _mu231=function(){ try{ musicTick(); }catch(e){} }; document.addEventListener('pointerdown',_mu231); document.addEventListener('keydown',_mu231); } }catch(e){}
function audioEngine(){ try{ if(typeof musicTick==='function') musicTick(); }catch(e){} try{ var _mc231=(SAVE&&SAVE.inv&&SAVE.inv.curCar)||''; if(_mc231!==window.__musCar){ window.__musCar=_mc231; try{ musicLevel(); }catch(e){} } }catch(e){}
    if(!AC||!engGain||SAVE.settings.sfxOn===false) return;
    try{
        if(paused||gameEnded){ engGain.gain.setTargetAtTime(0,AC.currentTime,0.1); return; }
        const sp=Math.abs(playerSpeed||0);
        engOsc.frequency.setTargetAtTime(40+sp*1.4,AC.currentTime,0.12);
        const on=(keys.w||keys.W||keys.KeyW||keys.ArrowUp||joystickActive)?1:0.35;
        const eg=volScaled(SAVE.settings.engine,70);
        engGain.gain.setTargetAtTime(Math.min(0.35,0.04+sp*0.004)*on*eg,AC.currentTime,0.12);
    }catch(e){}
}
function audioBlip(kind){
    if(!AC||!sfxGain||SAVE.settings.sfxOn===false) return;
    try{
        const o=AC.createOscillator(), g=AC.createGain();
        o.connect(g); g.connect(sfxGain);
        if(kind==='good'){ o.type='sine'; o.frequency.setValueAtTime(660,AC.currentTime); o.frequency.setValueAtTime(990,AC.currentTime+0.09); }
        else { o.type='sawtooth'; o.frequency.setValueAtTime(180,AC.currentTime); o.frequency.setValueAtTime(110,AC.currentTime+0.16); }
        g.gain.setValueAtTime(0.5,AC.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01,AC.currentTime+0.25);
        o.start(); o.stop(AC.currentTime+0.3);
    }catch(e){}
}
function audioChime(){
    if(!AC||!sfxGain||SAVE.settings.sfxOn===false) return;
    try{
        [660,880,1320].forEach((f,i)=>{
            const o=AC.createOscillator(), g=AC.createGain();
            o.type='sine'; o.frequency.value=f; o.connect(g); g.connect(sfxGain);
            const t0=AC.currentTime+i*0.09;
            g.gain.setValueAtTime(0.4,t0); g.gain.exponentialRampToValueAtTime(0.01,t0+0.22);
            o.start(t0); o.stop(t0+0.25);
        });
    }catch(e){}
}
function audioGO(){
    if(!AC||!sfxGain||SAVE.settings.sfxOn===false) return;
    try{
        const o=AC.createOscillator(), g=AC.createGain();
        o.type='sawtooth'; o.connect(g); g.connect(sfxGain);
        o.frequency.setValueAtTime(400,AC.currentTime);
        o.frequency.exponentialRampToValueAtTime(80,AC.currentTime+0.6);
        g.gain.setValueAtTime(0.5,AC.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01,AC.currentTime+0.65);
        o.start(); o.stop(AC.currentTime+0.7);
    }catch(e){}
}
const MUSSEQ=[[392,3],[392,3],[440,4],[392,4],[523,4],[494,8],[392,3],[392,3],[440,4],[392,4],[587,4],[523,8],[392,3],[392,3],[784,4],[659,4],[523,4],[494,4],[440,8],[698,3],[698,3],[659,4],[523,4],[587,4],[523,8],[0,6]];
function updateMusicTimer(){
    try{
        if(SAVE.settings.musicOn===false){ if(typeof musTimer!=='undefined'&&musTimer){ clearInterval(musTimer); musTimer=null; } if(typeof musGain!=='undefined'&&musGain&&AC) musGain.gain.value=0; }
        else if(typeof musTimer!=='undefined'&&!musTimer){ musTimer=setInterval(musicStep,200); }
    }catch(e){}
}
function musicStep(){
    if(!AC||paused||gameEnded||SAVE.settings.music<=0||SAVE.settings.musicOn===false) return; try{ var _mh232=null; try{ _mh232=window.__MUSIC; }catch(e){} if(_mh232&&((_mh232.menu&&_mh232.menu.length)||(_mh232.levels&&Object.keys(_mh232.levels).length))) return; }catch(e){}/*v232*/
    try{
        if(musHold>0){ musHold--; return; }
        const nt=MUSSEQ[musStep%MUSSEQ.length]; musStep++;
        musHold=nt[1]-1;
        if(nt[0]<=0) return;
        const o=AC.createOscillator(), g=AC.createGain();
        o.type='triangle'; o.frequency.value=nt[0];
        o.connect(g); g.connect(musGain);
        g.gain.setValueAtTime(0.5,AC.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01,AC.currentTime+0.22);
        o.start(); o.stop(AC.currentTime+0.25);
    }catch(e){}
}
function audioCrash(kind){
    if(!AC||!crashGain||SAVE.settings.sfxOn===false) return;
    try{
        const vol=(SAVE.settings.crash===undefined?80:SAVE.settings.crash)/100;
        if(vol<=0) return;
        const play=(o,g,t0,dur)=>{ o.connect(g); g.connect(crashGain); g.gain.setValueAtTime(0.6*vol,t0); g.gain.exponentialRampToValueAtTime(0.01,t0+dur); o.start(t0); o.stop(t0+dur+0.05); };
        const noise=(t0,dur,ff)=>{ const s=AC.createBufferSource(); s.buffer=noiseBuf; const f=AC.createBiquadFilter(); f.type='lowpass'; f.frequency.value=ff; const g=AC.createGain(); s.connect(f); f.connect(g); g.connect(crashGain); g.gain.setValueAtTime(0.5*vol,t0); g.gain.exponentialRampToValueAtTime(0.01,t0+dur); s.start(t0); s.stop(t0+dur+0.05); };
        if(kind==='tree'){ noise(AC.currentTime,0.3,900); const o=AC.createOscillator(),g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(150,AC.currentTime); o.frequency.exponentialRampToValueAtTime(65,AC.currentTime+0.25); play(o,g,AC.currentTime,0.3); }
        else if(kind==='light'){ const o1=AC.createOscillator(),g1=AC.createGain(); o1.type='square'; o1.frequency.value=1318; play(o1,g1,AC.currentTime,0.18); const o2=AC.createOscillator(),g2=AC.createGain(); o2.type='square'; o2.frequency.value=1975; play(o2,g2,AC.currentTime+0.03,0.15); noise(AC.currentTime,0.2,6000); }
        else { const o=AC.createOscillator(),g=AC.createGain(); o.type='sine'; o.frequency.setValueAtTime(100,AC.currentTime); o.frequency.exponentialRampToValueAtTime(45,AC.currentTime+0.3); play(o,g,AC.currentTime,0.32); noise(AC.currentTime,0.25,400); }
    }catch(e){}
}
function audioSiren(){
    if(!AC||!sirenGain||SAVE.settings.sfxOn===false) return;
    try{
        let d=1e9;
        for(const p of policeCars){ const dd=Math.hypot(playerCar.position.x-p.car.position.x,playerCar.position.z-p.car.position.z); if(dd<d)d=dd; }
        const sv=volScaled(SAVE.settings.siren,70);
        const on=!paused&&!gameEnded&&wanted>0&&policeCars.length&&d<300;
        sirenGain.gain.setTargetAtTime(on?Math.min(0.5,(300-d)/300*0.6)*sv:0,AC.currentTime,0.2);
    }catch(e){}
}
function initGear(){
    try{
    const pb=document.getElementById('pause');
    if(!pb||!pb.cloneNode) return;
    const nb=pb.cloneNode(true);
    pb.parentNode.replaceChild(nb,pb);
    nb.textContent='\u2699';
    nb.addEventListener('click',()=>{ try{
            const p=document.getElementById('settings');
            const sp=document.getElementById('splash');
            const playing=!sp||sp.style.display==='none';
            if(p&&p.style.display==='flex'){ hideSettings(); if(!gameEnded&&playing) paused=false; }
            else { audioBlip('good'); openSettings(); }
        }catch(e){} });
    }catch(e){} }
function applyLang(l){
  if(typeof SAVE!=='undefined'&&SAVE) SAVE.settings.lang=l;
  try{ document.documentElement.lang=l; }catch(e){}
  try{ document.documentElement.dir=(l==='ar'?'rtl':'ltr'); }catch(e){}
  try{ document.body.dir=(l==='ar'?'rtl':'ltr'); }catch(e){}
  const set=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
  set('L_speed',t('speed')); set('L_kmh',t('kmh')); set('L_alt',t('alt')); set('L_score',t('score'));
  set('L_cp',t('cp')); set('L_lim',t('limName')); set('L_police',t('police'));
  set('ctrlGas',t('gas')); set('ctrlBrake',t('brake')); set('ctrlSteer',t('steer')); set('ctrlCam',t('camHint')); set('ctrlMap',t('mapHint')); set('ctrlVeh',t('vehHint'));
  const sb=document.getElementById('startBtn'); if(sb&&!sb.disabled) sb.textContent=t('play');
    try{ const lt2=document.getElementById('loadtxt'); if(lt2&&sb&&!sb.disabled) lt2.textContent=t('ready'); }catch(e){}
  const rt=document.getElementById('restart'); if(rt) rt.textContent=t('retry');
  function districtDisplayName(){
    try{
        var cur=null; try{ cur=localStorage.getItem('cc_district'); }catch(e){}
        if(!cur){ try{ return t('allCity'); }catch(e){ return ''; } }
        if(cur==='@coord'){
            try{ var s=JSON.parse(localStorage.getItem('cc_spawn')||'null'); if(s&&isFinite(s.x)&&isFinite(s.z)) return 'X:'+Math.round(s.x)+' Y:'+Math.round(s.z); }catch(e){}
            return cur;
        }
        var sh=cur; try{ sh=String(cur).replace(/ район$/,''); }catch(e){}
        try{ if(typeof trName==='function') return trName(sh); }catch(e){}
        return sh;
    }catch(e){ return ''; }
}
const dn=document.getElementById('distName');
  if(dn){ try{ dn.textContent=t('distStart')+' - '+districtDisplayName(); }catch(e){} }
  try{ const hp=document.querySelector('.sp-help'); if(hp) hp.innerHTML=t('help');
    try{ const ss=document.querySelector('.sp-sub'); if(ss) ss.innerHTML=t('tagline'); }catch(e){}
    try{ const txs=document.querySelectorAll('#distmap text'); for(const el of txs){ const g=el.parentNode; const base=((el.dataset&&el.dataset.n)||(g&&g.dataset&&g.dataset.n)||el.textContent); (function(elm,bb){ var b=String(bb); if(b==='SEA'||b==='OBL'){ try{ elm.textContent=t(b==='SEA'?'sea':'obl'); }catch(e){} return; } elm.textContent=trName(String(bb).replace(/ район$/,'')); })(el,String(base));/*v200*//*v194*//*v193*//*v192*//*v190*/ } }catch(e){}
    try{ renderSplashLangs(); }catch(e){}
    try{ if(typeof updateStarsUI==='function') updateStarsUI(); }catch(e){}/*v317*/
    try{ var _st=document.getElementById('subtarget'); if(_st&&typeof playerCar!=='undefined'&&playerCar&&playerCar.position&&typeof playerAddressAt==='function'&&typeof getMicrodistrict==='function'&&typeof getDistrictName==='function'&&typeof trName==='function'&&typeof distShort==='function'){ var _cn=playerAddressAt(playerCar.position.x,playerCar.position.z); var _mc=getMicrodistrict(playerCar.position.x,playerCar.position.z); var _ds=getDistrictName(playerCar.position.x,playerCar.position.z); _st.textContent=t('here')+': '+(trName(_cn)||'\u2014')+' \u2022 '+trName(_mc)+' ('+distShort(_ds)+')'; } }catch(e){}/*v317*/ }catch(e){}
}
function openSettings(){
    paused=true;
    buildSettings();
    const p=document.getElementById('settings');
    if(p) p.style.display='flex';
}
function hideSettings(){
    const p=document.getElementById('settings');
    if(p) p.style.display='none';
}
function buildSettings(){
    let root=null;
    try{ root=document.getElementById('settings'); }catch(e){}
    if(root){ try{ if(root.remove) root.remove(); else if(root.parentNode) root.parentNode.removeChild(root); }catch(e){} }
    root=document.createElement('div');
    root.id='settings';
    root.style.cssText='position:fixed;inset:0;z-index:2000;display:flex;align-items:center;justify-content:center;';
    const s=SAVE.settings;
    root.innerHTML=
    '<div style="width:min(490px,93vw);max-height:90vh;overflow-y:auto;background:rgba(8,12,20,0.82);backdrop-filter:blur(8px);border:1px solid rgba(255,211,77,.5);border-radius:18px;box-shadow:0 0 34px rgba(255,136,0,.4),inset 0 0 26px rgba(255,136,0,.08);color:#f2f2f2;font-family:Arial;padding:20px 22px;">'+
    '<div style="font-size:22px;font-weight:bold;color:#ffd34d;text-shadow:0 0 14px #ff8800;margin-bottom:12px;text-align:center;">\u2699 '+t('settings')+'</div>'+'<style>#settings button{background:linear-gradient(180deg,#ffe9a8,#f5b942);border:1px solid #ff8800;border-radius:10px;color:#3a2400;font-weight:bold;padding:6px 10px;font-size:13px;cursor:pointer;box-shadow:0 0 12px rgba(255,136,0,.55),inset 0 1px 0 #fff8;letter-spacing:.5px;}#settings button:active{transform:translateY(1px);box-shadow:none;}#settings input[type=range]{accent-color:#ff8800;}#settings #btnResume{padding:12px 26px;font-size:17px;background:linear-gradient(180deg,#ffd0c8,#f06655);border-color:#d23c28;box-shadow:0 0 16px rgba(255,60,40,.6),inset 0 1px 0 #fff8;}#settings #btnResume,#settings #btnExit,#settings #btnExport,#settings #btnImport{flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;background:linear-gradient(180deg,#4a4f7a,#33365a);color:#f2f2f2;border:2px solid #5a4f8f;box-shadow:none;}@keyframes resumePulse{0%,100%{box-shadow:0 0 8px rgba(57,255,106,.35);}50%{box-shadow:0 0 24px rgba(57,255,106,.85);}}#settings #btnResume{animation:resumePulse 2.2s ease-in-out infinite;}#qRow{display:flex;gap:6px;flex-wrap:nowrap;}#qRow>button,#settings #cam0,#settings #camMid,#settings #cam1{flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;}</style>'+'<div style="display:flex;gap:6px;flex-wrap:nowrap;margin:0 0 12px 0;align-items:stretch;"><button id="btnResume">'+t('resume')+'</button><button id="btnExit">'+t('exit')+'</button><button id="btnExport">'+t('export')+'</button><button id="btnImport">'+t('import')+'</button><input id="fileImp" type="file" accept=".json" style="display:none"></div>'+
    '<div style="margin:8px 0;display:flex;gap:8px;align-items:center;"><span style="flex:0 0 132px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+t('music')+' <span id="vMus" style="display:inline-block;min-width:3ch;text-align:right;">'+s.music+'</span></span><span style="display:flex;gap:8px;align-items:center;flex:1 1 auto;min-width:0;"><input id="setMus" type="range" min="0" max="100" value="'+s.music+'"'+(s.musicOn===false?' disabled':'')+' style="flex:1 1 auto;min-width:60px;'+(s.musicOn===false?'opacity:0.35;':'')+'"><input id="setMusOn" type="checkbox"'+(s.musicOn===false?'':' checked')+' style="width:20px;height:20px;accent-color:#ff8800;flex:none;margin-left:auto;"></div>'/*v238*/+
    '<div style="margin:8px 0;display:flex;gap:8px;align-items:center;"><span style="flex:0 0 132px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">'+t('sfx')+' <span id="vSfx" style="display:inline-block;min-width:3ch;text-align:right;">'+s.sfx+'</span></span><span style="display:flex;gap:8px;align-items:center;flex:1 1 auto;min-width:0;"><input id="setSfx" type="range" min="0" max="100" value="'+s.sfx+'"'+(s.sfxOn===false?' disabled':'')+' style="flex:1 1 auto;min-width:60px;'+(s.sfxOn===false?'opacity:0.35;':'')+'"><input id="setSfxOn" type="checkbox"'+(s.sfxOn===false?'':' checked')+' style="width:20px;height:20px;accent-color:#ff8800;flex:none;margin-left:auto;"></div>'/*v238*/+
    '<div style="margin:8px 0;display:flex;gap:6px;align-items:center;flex-wrap:nowrap;"><span style="flex:0 0 auto;white-space:nowrap;">'+t('gfx')+':</span><span id="qRow" style="flex:1 1 0;min-width:0;display:flex;gap:6px;flex-wrap:nowrap;"></span></div>'+
    '<div style="margin:10px 0;display:flex;gap:6px;flex-wrap:nowrap;align-items:stretch;"><span style="flex:0 0 auto;align-self:center;">'+t('camera')+':</span><button id="cam0">'+t('chase')+'</button><button id="camMid">'+t('camMid')+'</button><button id="cam1">'+t('cockpit')+'</button></div>'+
    '<div style="margin:10px 0;display:flex;gap:6px;flex-wrap:nowrap;align-items:stretch;"><span style="flex:0 0 auto;align-self:center;">'+t('modeLabel')+':</span><button id="hintEasy" style="flex:1 1 0;min-width:0;"></button><button id="hintHard" style="flex:1 1 0;min-width:0;"></button><button id="hintHigh" style="flex:1 1 0;min-width:0;" disabled></button><button id="hintInfo">?</button></div>'+'<div style="margin:10px 0;">'+t('lang')+':<br><div id="langRow" style="margin-top:6px;"></div></div>'+
    '<div style="margin:10px 0;">'+t('bonus')+':<br><input id="bonusIn" placeholder="'+t('bonusPh')+'" style="width:60%;padding:6px;border-radius:8px;border:1px solid #555;background:#141a22;color:#fff;"> <button id="bonusGo">'+t('redeem')+'</button></div>'+
    '<div style="margin:10px 0;">'+t('garage')+': <span id="garageRow"></span></div>'+
    ''+
    '<div style="margin:10px 0;font-size:18px;font-weight:bold;color:#ffd34d;">'+t('achT')+' ('+t(SAVE.settings.hint==='hard'?'medName':'easyName')+')</div>'+
    '<div id="achTable"></div>'+'<div style="text-align:center;margin:14px 0 4px;"><button id="btnHelp">'+t('helpBtn')+'</button></div>'+
    '</div>';
    document.body.appendChild(root);
    const gi=(id)=>document.getElementById(id);
    gi('setMus').addEventListener('input',(e)=>{ SAVE.settings.music=+e.target.value; gi('vMus').textContent=e.target.value; applyVolumes(); writeSave(); });
    gi('setSfx').addEventListener('input',(e)=>{ SAVE.settings.sfx=+e.target.value; gi('vSfx').textContent=e.target.value; applyVolumes(); writeSave(); });
    try{ const _mo=gi('setMusOn'); if(_mo) _mo.addEventListener('change',(e)=>{ SAVE.settings.musicOn=!!e.target.checked; const _ms=gi('setMus'); if(_ms){ _ms.disabled=!e.target.checked; _ms.style.opacity=e.target.checked?'':'0.35'; } applyVolumes(); updateMusicTimer(); writeSave(); });
    const _so=gi('setSfxOn'); if(_so) _so.addEventListener('change',(e)=>{ SAVE.settings.sfxOn=!!e.target.checked; const _ss=gi('setSfx'); if(_ss){ _ss.disabled=!e.target.checked; _ss.style.opacity=e.target.checked?'':'0.35'; } applyVolumes(); writeSave(); }); }catch(e){}
        const qnames=[t('qLow'),t('qMed'),t('qHigh'),t('qUltra')];
    const qr=document.getElementById('qRow');
    const qm=(typeof s.quality==='number'&&s.quality<=3)?s.quality:3;
    for(let qi=0;qi<4;qi++){
        const qb=document.createElement('button');
        qb.textContent=qnames[qi];
        qb.style.cssText='margin:0;padding:6px 4px;border-radius:10px;font-size:12px;cursor:pointer;font-weight:bold;flex:1 1 0;min-width:0;white-space:nowrap;letter-spacing:0;border:2px solid '+(qm===qi?'#ffd34d':'#5a4f8f')+';background:'+(qm===qi?'linear-gradient(180deg,#ffe9a8,#f5b942)':'linear-gradient(180deg,#4a4f7a,#33365a)')+';color:'+(qm===qi?'#3a2400':'#f2f2f2')+';';
        qb.addEventListener('click',((v)=>()=>{ SAVE.settings.quality=v; QCAP=qcapFor(v); try{ renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(err){} try{applyQualityDetail();}catch(err){} writeSave(); buildSettings(); })(qi));
        qr.appendChild(qb);
    }
    gi('cam0').addEventListener('click',()=>{ setCam(0); buildSettings(); });
    gi('camMid').addEventListener('click',()=>{ setCam(2); buildSettings(); });
    gi('cam1').addEventListener('click',()=>{ setCam(1); buildSettings(); });
    try{ var _cbs=[['cam0',0],['camMid',2],['cam1',1]]; for(var _ci=0;_ci<_cbs.length;_ci++){ var _ce=gi(_cbs[_ci][0]); if(_ce){ var _on=(camMode===_cbs[_ci][1]); _ce.style.cssText='flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;border-radius:10px;cursor:pointer;font-weight:bold;border:2px solid '+(_on?'#ffd34d':'#5a4f8f')+';background:'+(_on?'linear-gradient(180deg,#ffe9a8,#f5b942)':'linear-gradient(180deg,#4a4f7a,#33365a)')+';color:'+(_on?'#3a2400':'#f2f2f2')+';'; } } }catch(e){}
    renderLangs();
    try{
        const _he=gi('hintEasy'), _hh=gi('hintHard');
        if(_he){ _he.textContent=t('easyName'); _he.style.cssText='flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;border-radius:10px;cursor:pointer;font-weight:bold;border:2px solid '+(SAVE.settings.hint==='hard'?'#5a4f8f':'#ffd34d')+';background:'+(SAVE.settings.hint==='hard'?'linear-gradient(180deg,#4a4f7a,#33365a)':'linear-gradient(180deg,#ffe9a8,#f5b942)')+';color:'+(SAVE.settings.hint==='hard'?'#f2f2f2':'#3a2400')+';'; _he.addEventListener('click',()=>{ setHintMode('easy',true); }); }
        if(_hh){ _hh.textContent=t('medName'); _hh.style.cssText='flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;border-radius:10px;cursor:pointer;font-weight:bold;border:2px solid '+(SAVE.settings.hint==='hard'?'#ffd34d':'#5a4f8f')+';background:'+(SAVE.settings.hint==='hard'?'linear-gradient(180deg,#ffe9a8,#f5b942)':'linear-gradient(180deg,#4a4f7a,#33365a)')+';color:'+(SAVE.settings.hint==='hard'?'#3a2400':'#f2f2f2')+';'; _hh.addEventListener('click',()=>{ setHintMode('hard',true); }); }
        try{ var _hg=gi('hintHigh'); if(_hg){ _hg.textContent=t('hardName'); _hg.disabled=true; _hg.style.cssText='flex:1 1 0;min-width:0;white-space:nowrap;font-size:12px;padding:6px 4px;letter-spacing:0;border-radius:10px;border:2px solid #5a4f8f;background:linear-gradient(180deg,#4a4f7a,#33365a);color:#9a9ab0;opacity:0.45;cursor:not-allowed;'; } }catch(e){}
        const _hi=gi('hintInfo'); if(_hi) _hi.addEventListener('click',()=>{ showDiffInfo(); });
        const _hb=gi('btnHelp'); if(_hb) _hb.addEventListener('click',()=>{ showHelp(); });
    }catch(e){}
    gi('bonusGo').addEventListener('click',()=>{ redeemCode(gi('bonusIn').value); buildSettings(); });
    gi('btnResume').addEventListener('click',()=>{ hideSettings(); if(!gameEnded) paused=false; try{applyVolumes();}catch(e){} });
    gi('btnExit').addEventListener('click',()=>{ hideSettings(); try{restartGame();}catch(e){} try{window.__startMode={type:'all',district:null,x:0,z:0,side:500};window.__selDistrict=null;window.__spawnXY=null;localStorage.removeItem('cc_district');localStorage.removeItem('cc_spawn');document.querySelectorAll('#spawnX,#spawnY,#spawnSide').forEach(function(el){ el.value=''; });document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); });}catch(e){} paused=true; const sp=document.getElementById('splash'); if(sp) sp.style.display='flex'; try{ musicWant('menu'); window.__musCar=''; }catch(e){} try{ prefillSpawn(); renderSpawnReport(); }catch(e){} try{writeSave();}catch(e){} }); /*v98*/
    gi('btnExport').addEventListener('click',()=>{ try{ openSlots(); }catch(e){} });/*v237*/
    gi('btnImport').addEventListener('click',()=>{ try{ openSlots(); }catch(e){} });/*v237*/
    gi('fileImp').addEventListener('change',(e)=>{ importSave(e.target.files[0]); });
    renderGarage();
    if(typeof renderAch==='function') renderAch();
}
// ===== v49 helpers: hint mode, per-mode stats, modals =====
function hintMode(){ try{ return (SAVE&&SAVE.settings&&SAVE.settings.hint==='hard')?'hard':'easy'; }catch(e){ return 'easy'; } }
function curStats(){ try{ if(hintMode()==='hard'){ if(!SAVE.statsHard) SAVE.statsHard={dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,esc10:0,distr:[]}; return SAVE.statsHard; } return SAVE.stats; }catch(e){ try{return SAVE.stats;}catch(e2){return null;} } }
function curAch(){ try{ if(hintMode()==='hard'){ if(!SAVE.achHard) SAVE.achHard={}; return SAVE.achHard; } if(!SAVE.ach) SAVE.ach={}; return SAVE.ach; }catch(e){ return {}; } }
function ensureModeStats(){ try{ if(!SAVE.settings.hint) SAVE.settings.hint='easy'; if(!SAVE.statsHard) SAVE.statsHard={dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,esc10:0,distr:[]}; if(!SAVE.achHard) SAVE.achHard={}; if(!SAVE.ach) SAVE.ach={}; if(!SAVE.stats) SAVE.stats={dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,esc10:0,distr:[]}; }catch(e){} }
function checkpointAddress(x,z){
    try{
        let best=null, bd=Infinity;
        for(const st of STREETS){
            if(!st.name) continue;
            const bb=st.bbox;
            if(!bb) continue;
            if(x<bb.minX-40||x>bb.maxX+40||z<bb.minZ-40||z>bb.maxZ+40) continue;
            const d=distanceToPath(st.path,x,z);
            if(d<bd){ bd=d; best=st; }
        }
        let stName='';
        try{ stName=best?best.name:nearestStreetName(x,z); }catch(e){ stName=best?best.name:''; }
        let bBest=null, bD=160*160;
        const bs=(typeof OSM_DATA!=='undefined'&&OSM_DATA&&OSM_DATA.buildings)?OSM_DATA.buildings:[];
        for(let i=0;i<bs.length;i++){
            const b=bs[i];
            if(!b||!b.p||!b.street) continue;
            if(best&&b.street!==best.name) continue;
            let sx=0,sz=0,n=0;
            for(let k=0;k<b.p.length;k+=2){ sx+=b.p[k]; sz+=b.p[k+1]; n++; }
            if(!n) continue;
            const dx=sx/n-x, dz=sz/n-z, d2=dx*dx+dz*dz;
            if(d2<bD){ bD=d2; bBest=b; }
        }
        if(bBest&&(bBest.addr||bBest.street)) return (bBest.street||stName)+', '+(bBest.addr||'?');
        return stName;
    }catch(e){ try{ return nearestStreetName(x,z); }catch(e2){ return ''; } }
}
function closeModal(id){ try{ const e=document.getElementById(id); if(e&&e.parentNode) e.parentNode.removeChild(e); }catch(e){} }
function setHintMode(m,info){
    try{
        SAVE.settings.hint=(m==='hard'?'hard':'easy');
        try{ensureModeStats();}catch(e){}
        writeSave();
        try{placeCpBeam();}catch(e){}
        try{ if(typeof renderAch==='function') renderAch(); }catch(e){}
        try{buildSettings();}catch(e){}
        if(info) showDiffInfo();
    }catch(e){}
}
function showDiffInfo(){
    try{
        closeModal('diffModal');
        const d=document.createElement('div'); d.id='diffModal';
        d.style.cssText='position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);';
        d.innerHTML='<div style="width:min(430px,90vw);background:#0b1018;border:1px solid #ffd34d;border-radius:14px;padding:18px;color:#f2f2f2;font-family:Arial;"><div style="font-weight:bold;color:#ffd34d;margin-bottom:8px;">'+t('diffTitle')+'</div><div style="font-size:13px;line-height:1.6;">'+t('diffText')+'</div><div style="text-align:center;margin-top:12px;"><button id="diffOk" style="padding:8px 26px;border-radius:10px;border:1px solid #ff8800;background:linear-gradient(180deg,#ffe9a8,#f5b942);font-weight:bold;cursor:pointer;">OK</button></div></div>';
        document.body.appendChild(d);
        document.getElementById('diffOk').addEventListener('click',()=>{ closeModal('diffModal'); });
        d.addEventListener('click',(e)=>{ if(e.target===d) closeModal('diffModal'); });
    }catch(e){}
}
function updateSplashHelp(){ try{ const hb=document.getElementById('splashHelp'); if(hb) hb.textContent=t('helpBtn'); }catch(e){} }
function updateDistHint(){ try{ const e=document.getElementById('distHint'); if(e) e.textContent=t('distHint'); }catch(e){} }
function showHelp(){ try{ quizLangApply(); }catch(e){}
    try{
        closeModal('helpModal');
        const d=document.createElement('div'); d.id='helpModal';
        d.style.cssText='position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);';
        d.innerHTML='<div style="width:min(480px,92vw);max-height:86vh;overflow-y:auto;background:#0b1018;border:1px solid #ffd34d;border-radius:14px;padding:18px;color:#f2f2f2;font-family:Arial;">'+
        '<div style="font-weight:bold;color:#ffd34d;margin-bottom:8px;font-size:18px;">'+t('helpTitle')+'</div>'+
        '<div style="font-size:13px;line-height:1.65;">'+t('helpText')+'</div>'+'<div style="font-size:13px;line-height:1.65;display:none;">W/S \u2014 '+t('gas')+'/'+t('brake')+' \u2022 A/D \u2014 '+t('steer')+' \u2022 C \u2014 '+t('camHint')+' \u2022 M \u2014 '+t('mapHint')+' \u2022 F \u2014 '+t('vehHint')+'</div>'+
        '<div style="font-weight:bold;color:#ffd34d;margin:12px 0 6px;">'+t('fbTitle')+'</div>'+
        '<textarea id="fbText" rows="3" placeholder="'+t('fbPh')+'" style="width:100%;border-radius:8px;border:1px solid #555;background:#141a22;color:#fff;padding:8px;"></textarea>'+
        '<div style="text-align:center;margin-top:10px;display:flex;gap:8px;justify-content:center;"><button id="fbSend" style="padding:8px 20px;border-radius:10px;border:1px solid #ff8800;background:linear-gradient(180deg,#ffe9a8,#f5b942);font-weight:bold;cursor:pointer;">'+t('sendBtn')+'</button>'+
        '<button id="helpOk" style="padding:8px 20px;border-radius:10px;border:1px solid #555;background:#333;color:#fff;cursor:pointer;">OK</button></div></div>';
        document.body.appendChild(d);
        document.getElementById('helpOk').addEventListener('click',()=>{ closeModal('helpModal'); });
        document.getElementById('fbSend').addEventListener('click',()=>{ submitFeedback(); });
        d.addEventListener('click',(e)=>{ if(e.target===d) closeModal('helpModal'); });
    }catch(e){}
}
function submitFeedback(){
    try{
        const ta=document.getElementById('fbText');
        const v=ta?ta.value:'';
        try{ const arr=JSON.parse(localStorage.getItem('cc_feedback')||'[]'); arr.push({t:Date.now(),lang:(SAVE&&SAVE.settings?SAVE.settings.lang:'?'),hint:(SAVE&&SAVE.settings?SAVE.settings.hint:'?'),text:String(v).slice(0,2000)}); localStorage.setItem('cc_feedback',JSON.stringify(arr)); }catch(e){}
        showToast(t('sentOk'),'good');
        closeModal('helpModal');
    }catch(e){}
}

try{ window.__t=t; window.__trName=trName; }catch(e){}
globalThis.__gameEval=function(s){ return eval(s); };
gameInit();
})();


(async()=>{
'use strict';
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
(function smoothElevData(){
    const g=ELEV_DATA, w=g.segX+1, h=g.segZ+1, n=w*h;
    let mn=Infinity;
    for(let i=0;i<n;i++) if(g.values[i]<mn) mn=g.values[i];
    const isWater=v=>v<=mn+0.02;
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
    passMedian(); passMean(); passMean();
})();

/* =========================================================
   CONFIG
========================================================= */

const DIST_MIN_X = OSM_DATA.bounds.minX, DIST_MAX_X = OSM_DATA.bounds.maxX;
const DIST_MIN_Z = OSM_DATA.bounds.minZ, DIST_MAX_Z = OSM_DATA.bounds.maxZ;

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

function getTerrainY(x, z){
    return sampleElevation(x, z);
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
const roadMatPed     = new THREE.MeshLambertMaterial({ color:0x333436, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 });
const roadMatBridge  = new THREE.MeshLambertMaterial({ color:0x333436 });
const sidewalkMat    = new THREE.MeshLambertMaterial({ color:0x84878c, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
const pedEdgeMat     = new THREE.MeshLambertMaterial({ vertexColors:true, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
const markMat        = new THREE.MeshBasicMaterial({ color:0xf4f4f0, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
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
function findClearSpawnWeighted(radius, maxTries){
    for(let attempt=0; attempt<maxTries; attempt++){
        const street=pickWeightedStreet();
        const s=Math.random()*street.path.total;
        const p=samplePath(street.path, s, false);
        if(circleHitsBuilding({x:p.x,z:p.z}, radius+0.6)) continue;
        if(onRails(p.x,p.z,2.5)) continue;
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
        if(distanceToPath(st.path,x,z) < effW/2-0.15) return true;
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
(function initBuildings(){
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

        buildings.push({ polygon:pts, minX,maxX,minZ,maxZ, baseY, lowY });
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

await __tick(48,'Арки');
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
            if(distPointToSegment(x,z,tt.x1,tt.z1,tt.x2,tt.z2)<tt.w/2+0.5) return a.baseY+YARD_LIFT;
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
    let bi=0,bj=1,bd=0;
    for(let i=0;i<n;i++) for(let j=i+1;j<n;j++){
        const d=Math.hypot(poly[i][0]-poly[j][0],poly[i][1]-poly[j][1]);
        if(d>bd){bd=d;bi=i;bj=j;}
    }
    if(bd<2) return false;
    const mx=(poly[bi][0]+poly[bj][0])/2, mz=(poly[bi][1]+poly[bj][1])/2;
    let dx=poly[bj][0]-poly[bi][0], dz=poly[bj][1]-poly[bi][1];
    const L=Math.hypot(dx,dz)||1; dx/=L; dz/=L;
    const hl=(shape==='gabled'?0.5:0.28)*bd;
    const R1=[mx-dx*hl,mz-dz*hl], R2=[mx+dx*hl,mz+dz*hl];
    if(!pointInPolygon(R1[0],R1[1],poly)||!pointInPolygon(R2[0],R2[1],poly)) return false;
    const rh=Math.min(2.8,Math.max(1.5,bd*0.12));
    const yR=yTop+rh;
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
                    if(dot>0.4) continue; // почти перпендикулярно
                    const wA=Math.max(A.width,A.cls==='main'?6:5), wB=Math.max(B.width,B.cls==='main'?6:5);
                    raw.push({x:hit.x,z:hit.z,dx1:dax,dz1:daz,dx2:dbx,dz2:dbz,w1:wA,w2:wB});
                }
            }
        }
    }
    // Кластеризация: точки ближе 12м — один перекрёсток
    const INTERSECTION_CAP=2500;   // P2: прежнее значение. Если в консоли появится предупреждение — поднимите и проверьте визуально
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
(function computeTreePoints(){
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
        const sideOff = halfW + (isMain?4.2:3.4);
        for(let s=10; s<path.total-8 && TREE_POINTS.length<MAX_TREES; s+=stepBase+Math.random()*16){
            const p = samplePath(path,s,false);
            const rx=-p.tz, rz=p.tx;
            const side = Math.random()<0.5?-1:1;
            const tx=p.x+rx*side*sideOff, tz=p.z+rz*side*sideOff;
            if(!withinDistrict(tx,tz,4)) continue;
            if(tooCloseToAnyStreet(tx,tz,2.9,street)) continue;
            if(onRails(tx,tz,1.2)) continue;
            // Раньше проверялось только расстояние до других улиц, но НЕ
            // до зданий — в плотной старой застройке дом мог стоять почти
            // впритык к тротуару, и дерево оказывалось внутри его контура.
            if(circleHitsBuilding({x:tx,z:tz}, 1.6)) continue;
            if(archFloorAt(tx,tz)!==null) continue;
            // Не ставим кучой: минимум 9м до уже принятого дерева
            // (соседние улицы, повторные проходы рядом).
            if(nearTreePoint(tx,tz,9)) continue;
            registerTreePoint(tx,tz);
        }
    }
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
})();

/* ---- таблички с названиями улиц: позиции заранее, с проверкой
   что не попадают на проезжую часть ---- */
const SIGN_POINTS = [];
await __tick(76,'Знаки');
(function computeSignPoints(){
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
})();
const stopsByChunk=new Map();
let stopsBucketsReady=false;
function initStopsBuckets(){
    if(stopsBucketsReady) return;
    stopsBucketsReady=true;
    if(typeof STOP_POINTS==='undefined'||!STOP_POINTS) return;
    for(let i=0;i<STOP_POINTS.length;i++){
        const gx2=Math.floor((STOP_POINTS[i].x-DIST_MIN_X)/CHUNK_SIZE), gz2=Math.floor((STOP_POINTS[i].z-DIST_MIN_Z)/CHUNK_SIZE);
        bucketPush(stopsByChunk, chunkKeyOf(gx2,gz2), i);
    }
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

const PORT_POLY=[[-1350,-2450],[-1350,-1900],[-1000,-1800],[-700,-1550],[-450,-1470],[-100,-1050],[1050,-1050],[1050,-2450]];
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
function stopModelGeo(){
    try{
        if(window.__stopGeo) return window.__stopGeo;
        const M=MODELS.stop;
        const pos=b64F32(M.p);
        const ix=b64U16(M.i);
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        g.setIndex(new THREE.BufferAttribute(ix,1));
        g.computeVertexNormals();
        window.__stopGeo=g; return g;
    }catch(e){ return null; }
}
function stopModelMat(){
    try{
        if(window.__stopMat) return window.__stopMat;
        window.__stopMat=new THREE.MeshLambertMaterial({color:0x2e3238,side:THREE.DoubleSide});
        return window.__stopMat;
    }catch(e){ return null; }
}
function loadChunkStops(cx,cz,chunkKey){
    try{ initStopsBuckets(); }catch(e){} // v102: лениво, т.к. STOP_POINTS ниже по файлу
    const idxList=stopsByChunk.get(chunkKey);
    if(!idxList||!idxList.length) return null;
    const group=new THREE.Group();
    for(const si of idxList){
        const s=STOP_POINTS[si];
        if(tooCloseToAnyStreet(s.x,s.z,0.2,null)) continue;/*v104*/
        if(circleHitsBuilding({x:s.x,z:s.z},1.9)) continue;
        if(archFloorAt(s.x,s.z)!==null) continue;
        if(onRails(s.x,s.z,2.0)) continue;
        let nr=null;
        try{ nr=nearestRoadProject(s.x,s.z); }catch(e){}
        if(!nr||!nr.street) continue;
        const pp=samplePath(nr.street.path,nr.s,false);
        const dx=s.x-pp.x, dz=s.z-pp.z;
        const dd=Math.hypot(dx,dz);
        if(dd>9) continue;
        const hw=Math.max(nr.street.width,nr.street.cls==='main'?6:5)/2;
        if(dd<hw+1.0) continue;
        const yaw=Math.atan2(pp.tx,pp.tz);
        const toRx=pp.x-s.x, toRz=pp.z-s.z;
        const face=Math.atan2(toRx,toRz);
        const y=getTerrainY(s.x,s.z);
        const g=new THREE.Group();
        const add=(geo,mat,px,py,pz)=>{
            const m=new THREE.Mesh(geo,mat);
            m.position.set(px,py,pz);
            g.add(m);
            return m;
        };
        try{ const _sgeo=stopModelGeo(), _smat=stopModelMat(); if(_sgeo&&_smat){ const _smm=new THREE.Mesh(_sgeo,_smat); _smm.position.set(0,0,0); g.add(_smm); } }catch(e){}
        add(stopPoleG,stopFrameM,1.75,0,0.9);
        add(stopSignG,stopSignM,1.75,2.75,0.9);
        const pm=stopPosterMat();
        if(pm){ const ad=new THREE.Mesh(stopAdG,pm); ad.position.set(-1.52,1.45,0); ad.rotation.y=-Math.PI/2; g.add(ad); }
        g.position.set(s.x,y,s.z);
        g.rotation.y=face;
        group.add(g);
        try{
            destructibles.push({kind:'stop',mesh:g,x:s.x,z:s.z,y:y,radius:2.2,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey});
        }catch(e){}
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
            const y = g.values[iz*(g.segX+1)+ix];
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
            const va=g.values[a], vb=g.values[b], vc2=g.values[c], vd=g.values[d];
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

function circleHitsBuilding(position, radius, allowMouth){
    const x=position.x, z=position.z;
    const candidates = queryGrid(x,z,radius+2);
    for(const idx of candidates){
        const b = buildings[idx];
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
function moveWithBuildingCollision(object, dx, dz, radius){
    const oldX=object.position.x, oldZ=object.position.z;
    const mx=oldX+dx/2, mz=oldZ+dz/2;
    try{ if(deckLevelAt(mx,mz,object.position.y)!==null){ object.position.x+=dx; object.position.z+=dz; return true; } }catch(e){}
    if(circleHitsBuilding({x:mx,z:mz},radius*0.7)){
        try{ var _bt1=buildingTopAt(mx,mz); if(!(_bt1>-1e8&&object.position.y>_bt1+1.0)) return false; }catch(e){ return false; }
    }
    object.position.x += dx; object.position.z += dz;
    if(circleHitsBuilding(object.position, radius, true)){
        try{ var _bt2=buildingTopAt(object.position.x,object.position.z); if(_bt2>-1e8&&object.position.y>_bt2+1.0) return true; }catch(e){}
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
        try{ epts = simplifyPoly(pts, 0.35); }catch(e){}
        if(!epts || epts.length < 3) epts = pts;
        {
            const n = epts.length;
            let ccx=0, ccz=0;
            for(const q of epts){ ccx+=q[0]; ccz+=q[1]; }
            ccx/=n; ccz/=n;
            try{ const _cap=bridgeCapY(ccx,ccz,baseY); if(_cap!==null&&_cap<topY) topY=_cap; }catch(e){}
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
    try{ if(typeof playerCar!=='undefined'&&playerCar){ px=playerCar.position.x; pz=playerCar.position.z; } }catch(e){}
    const order=idxList.slice();
    try{
        order.sort((a,b)=>{
            const ra=buildings[a], rb=buildings[b];
            const da=(ra.minX-px)*(ra.minX-px)+(ra.minZ-pz)*(ra.minZ-pz);
            const db=(rb.minX-px)*(rb.minX-px)+(rb.minZ-pz)*(rb.minZ-pz);
            return da-db;
        });
    }catch(e){}
    const group=new THREE.Group();
    buildJobs.set(key,{key,group,merger:createMeshMerger(buildingMat,true),plaques:[],idxList:order,i:0});
    return group;
}
// v87: достройка зданий квантами — горизонт подгружается без замираний
function processBuildJobs(budgetMs){
    if(!buildJobs.size) return;
    const t0=performance.now(), budget=(budgetMs||6);
    for(const job of buildJobs.values()){
        while(job.i<job.idxList.length){
            try{ buildOneBuilding(job.merger,job.plaques,job.idxList[job.i]); }catch(e){}
            job.i++;
            if(job.i%4===0&&(performance.now()-t0)>budget) return;
        }
        try{
            const mesh=job.merger.build();
            if(mesh) job.group.add(mesh);
            for(const pl of job.plaques) job.group.add(pl);
        }catch(e){}
        buildJobs.delete(job.key);
        if(!job.group.children.length){
            // P1: раньше здесь делался loadedChunks.delete(job.key) — чанк оставался в сцене, но считался
            // незагруженным и строился заново каждые 0.35 с (дубли геометрии). Теперь убираем только пустую группу зданий.
            try{ if(job.group.parent) job.group.parent.remove(job.group); }catch(e){}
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
    const verts=[x,getRoadY(x,z)+0.025,z], idx=[], col=[1,1,1];
    const N=16;
    for(let i=0;i<=N;i++){
        const a=i/N*Math.PI*2;
        const vx=x+Math.cos(a)*r, vz=z+Math.sin(a)*r;
        verts.push(vx,getRoadY(vx,vz)+0.025,vz);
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
    if(!street.bridge&&(street.cls==='service'||street.cls==='ped')){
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
    const stepLen = 3.5;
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
    const stepLen = 3.5;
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
    const stepLen = 3.5;
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));
    let prev = null;
    for(let i=0;i<=stepsCount;i++){
        const s = path.total*i/stepsCount;
        const p = samplePath(path, s, false);
        const rx=-p.tz, rz=p.tx;
        const cur = {p, rx, rz};
        if(prev){
            const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
            if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !insideAnyRoad(midX,midZ,street) && !solidBuildingAt(midX,midZ)){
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
                        let yay=(elevate?elevate(pax,paz):getRoadY(pax,paz))+0.09;
                        let yby=(elevate?elevate(pbx,pbz):getRoadY(pbx,pbz))+0.09;
                        let ycy=(elevate?elevate(cax,caz):getRoadY(cax,caz))+0.09;
                        let ydy=(elevate?elevate(cbx,cbz):getRoadY(cbx,cbz))+0.09;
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
    return ((flag&&mRoad(street,cx,cz,pc))||mSolid(cx,cz,pc)||mSolid(ax2,az2,pc)||mSolid(bx2,bz2,pc)||mArch(cx,cz,pc)||mDrive(cx,cz,pc)||mDrive(ax2,az2,pc)||mDrive(bx2,bz2,pc))?true:false;
}
function swStationBlk(P,street,pc,flag){
    const cx=(P.ax+P.bx)/2, cz=(P.az+P.bz)/2;
    return ((flag&&mRoad(street,cx,cz,pc))||mSolid(cx,cz,pc)||mSolid(P.ax,P.az,pc)||mSolid(P.bx,P.bz,pc)||mArch(cx,cz,pc)||mDrive(cx,cz,pc)||mDrive(P.ax,P.az,pc)||mDrive(P.bx,P.bz,pc))?true:false;
}
function roadTestAt(P0,P1,t,street,pc,flag){
    const qx=P0.x+(P1.x-P0.x)*t, qz=P0.z+(P1.z-P0.z)*t;
    return ((flag&&mHiRoad(street.cls,street,qx,qz,pc))||mSolid(qx,qz,pc))?true:false;
}
function roadStationBlk(P,street,pc,flag){
    return ((flag&&mHiRoad(street.cls,street,P.x,P.z,pc))||mSolid(P.x,P.z,pc))?true:false;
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
    const markW=0.14, yOff=0.03, subLen=3.5; // v32: разметка ниже, не прошивает кузов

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
    }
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
        }else{
            targetMerger = mergerMain;
        }

        addRoadRibbonClipped(targetMerger, effStreet, elevateFn, x0,x1,z0,z1, street.bridge?0:(street.cls==='service'?0.08:(street.cls==='ped'?(street.deckFlush?0:0.08):0)));
        if((street.cls==='main'||street.cls==='service') && !street.bridge) addSidewalkRibbonsClipped(mergerSidewalk, street, elevateFn, x0,x1,z0,z1);
        // Тротуары моста: то же полотно, светло-серые полосы 1.2м по бокам.
        if(street.bridge && (street.cls==='main'||street.cls==='service')) addSidewalkRibbonsClipped(mergerSidewalk, effStreet, elevateFn, x0,x1,z0,z1, 1.2);
        if(street.cls==='ped' && !street.bridge) addPedEdgeFadeClipped(mergerPedEdge, street, elevateFn, x0,x1,z0,z1);
        if(street.cls==='main') addMarkingsClipped(mergerMark, effStreet, x0,x1,z0,z1, elevateFn);
    }catch(e){ try{ window.__chunkErr=window.__chunkErr||{}; const ks=Object.keys(window.__chunkErr); if(ks.length<40) window.__chunkErr[(cx+','+cz)+':street:'+street._idx]=String((e&&e.message)||e); }catch(_){} } }

    if(!any) return null;

    const group = new THREE.Group();
    for(const m of [mergerMain,mergerService,mergerPed,mergerBridge,mergerPedBridge,mergerSidewalk,mergerPedEdge,mergerMark]){
        yield; // P1
        const mesh = m.build();
        if(mesh){ mesh.renderOrder = (m===mergerMark)?2:(m===mergerSidewalk?1:1); group.add(mesh); }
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
        var _brPed=false; try{ if(br.cls==='ped'||(br.roadIdx!==undefined&&STREETS[br.roadIdx]&&STREETS[br.roadIdx].cls==='ped')) _brPed=true; }catch(e){}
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
                        try{ let _bc=null; try{ if(br.roadIdx!==undefined&&STREETS[br.roadIdx]) _bc=STREETS[br.roadIdx].cls; }catch(e){} if(_bc==='ped'&&pedCoveredByBridge(midX,midZ,br.path)){ prev=cur; continue; } }catch(e){}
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
            try{ if(br2.cls==='ped'||(br2.roadIdx!==undefined&&STREETS[br2.roadIdx]&&STREETS[br2.roadIdx].cls==='ped')) _ip=true; }catch(e){}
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
    }catch(e){}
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
        const _dzc=deckSnapY(px,pz,tx,tz);
        const y=(_dzc!==null?_dzc:getRoadY(px,pz))+0.025;
        const verts=[
            px-tx*halfL-rx*halfW,y,pz-tz*halfL-rz*halfW, px-tx*halfL+rx*halfW,y,pz-tz*halfL+rz*halfW,
            px+tx*halfL-rx*halfW,y,pz+tz*halfL-rz*halfW, px+tx*halfL+rx*halfW,y,pz+tz*halfL+rz*halfW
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
    let any=false;
    // Зебры между светофорами: по одному переходу через каждую дорогу
    // на каждом почти перпендикулярном перекрёстке (рёбра между углами).
    const interIdx = interByChunk.get(chunkKeyOf(cx,cz));
    if(interIdx){
        for(const ii of interIdx){
            const it = INTERSECTIONS[ii];
            const px1=-it.dz1, pz1=it.dx1, px2=-it.dz2, pz2=it.dx2;
            if(Math.max(it.w1,it.w2)<8.5) continue;
            const o1=it.w1/2+2.0, o2=it.w2/2+2.0;
            const c=[
                [it.x+px1*o1+px2*o2, it.z+pz1*o1+pz2*o2],
                [it.x+px1*o1-px2*o2, it.z+pz1*o1-pz2*o2],
                [it.x-px1*o1+px2*o2, it.z-pz1*o1+pz2*o2],
                [it.x-px1*o1-px2*o2, it.z-pz1*o1-pz2*o2]
            ];
            // 4 ребра; зебра на ребре соединяет пару светофоров: полосы
            // вытянуты ВДОЛЬ движения пересекаемой дороги, т.е. поперёк
            // самого ребра (ребро 0-1 идёт вдоль px2 и пересекает дорогу 2).
            const edges=[[0,1,it.w2,it.dx2,it.dz2],[2,3,it.w2,it.dx2,it.dz2],[0,2,it.w1,it.dx1,it.dz1],[1,3,it.w1,it.dx1,it.dz1]];
            for(const [a,b,w,tx,tz] of edges){
                const mx=(c[a][0]+c[b][0])/2, mz=(c[a][1]+c[b][1])/2;
                const sn=snapZebraToRoad(mx,mz);
                if(!sn) continue;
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
                if(nc<2) continue;
                
                let zdup=false;
                for(const q of drawnZM.arr){ if(Math.hypot(q[0]-sx,q[1]-sz)<7.5){zdup=true;break;} }
                if(zdup) continue;
                drawnZM.arr.push([sx,sz]);
                drawCrosswalk(merger, sx, sz, sn.tx!==null?sn.tx:tx, sn.tz!==null?sn.tz:tz, w);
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
        let dup=false;
        for(const it of INTERSECTIONS){
            if(Math.abs(it.x-c.x)>8||Math.abs(it.z-c.z)>8) continue;
            if(Math.hypot(it.x-c.x,it.z-c.z)<7){ dup=true; break; }
        }
        if(dup) continue;
        const sn2=snapZebraToRoad(c.x,c.z);
        if(!sn2) continue;
        if(circleHitsBuilding({x:sn2.x,z:sn2.z},1.5)) continue;
        let tx,tz,width;
        if(c.t && sn2.tx===null){
            const dot=Math.abs(sn2.rx*c.t[0]+sn2.rz*c.t[1]);
            const ang=Math.acos(Math.max(-1,Math.min(1,dot)))*180/Math.PI;
            const aa=ang%90, skew=Math.min(aa,90-aa);
            if(skew>12){ tx=sn2.rx; tz=sn2.rz; width=sn2.w; }
            else { tx=c.t[0]; tz=c.t[1]; width=c.w; }
        }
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
    if(!any){
        const _m = merger.build();
        if(!_m) return null;
    }
    const mesh = merger.build();
    if(!mesh) return null;
    const group = new THREE.Group();
    group.add(mesh);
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
    const crownY=trunkHeight+1.5;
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
        for(let k=0;k<4;k++) d.ims.crown.setMatrixAt(d.iid*4+k,new THREE.Matrix4().copy(_fTop).multiply(bm[1+k]));
        d.ims.trunk.instanceMatrix.needsUpdate=true; d.ims.crown.instanceMatrix.needsUpdate=true;
    }else{
        const bm=lightBaseMatrices(d.lp);
        d.ims.pole.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[0]));
        d.ims.head.setMatrixAt(d.iid,new THREE.Matrix4().copy(_fTop).multiply(bm[1]));
        for(let k=0;k<3;k++) d.ims.lamp.setMatrixAt(d.iid*3+k,new THREE.Matrix4().copy(_fTop).multiply(bm[2+k].m));
        d.ims.pole.instanceMatrix.needsUpdate=true; d.ims.head.instanceMatrix.needsUpdate=true; d.ims.lamp.instanceMatrix.needsUpdate=true;
    }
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
                if(tooCloseToAnyStreet(ccx,ccz,2.0,null)) continue;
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
            let covered=false;
            for(const it of INTERSECTIONS){
                if(Math.hypot(it.x-x,it.z-z)<20){ covered=true; break; }
            }
            if(covered) continue;
            // Светофор обязан стоять ВНЕ проезжей части ЛЮБОЙ дороги:
            // точка сигнала — центр перекрёстка, поэтому ищем свободные
            // углы вокруг него (8 направлений × радиусы), а не фиксированную
            // диагональ — она часто попадала на полотно пересекающей улицы.
            const placed=[];
            for(let k=0;k<8 && placed.length<2;k++){
                const a=Math.PI/4*k+Math.PI/8;
                for(const r of [7,8.5,10,11.5,6]){
                    let cxp=x+Math.cos(a)*r, czp=z+Math.sin(a)*r;
                    if(!withinDistrict(cxp,czp,4)) continue;
                    if(circleHitsBuilding({x:cxp,z:czp},0.9)) continue;
                    if(archFloorAt(cxp,czp)!==null) continue;
                    if(tooCloseToAnyStreet(cxp,czp,2.5,null)) continue;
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
                    if(tooCloseToAnyStreet(cxp,czp,2.0,null)) continue;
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
        if(st.name!=='вулиця Відважних'||st.bridge) continue;
        const bb=st.bbox;
        if(bb.maxX<x0-30||bb.minX>x1+30||bb.maxZ<z0-30||bb.minZ>z1+30) continue;
        const halfW=Math.max(st.width,6)/2;
        const nAv=Math.max(1,Math.floor(st.path.total/25));
        for(let k=0;k<=nAv;k++){
            const s=(k+0.5)*st.path.total/Math.max(1,nAv);
            const pp=samplePath(st.path,s,false);
            for(const sd of [1,-1]){
                const tx2=pp.x+(-pp.tz)*sd*(halfW+3.2), tz2=pp.z+pp.tx*sd*(halfW+3.2);
                if(tx2<x0||tx2>=x1||tz2<z0||tz2>=z1) continue;
                if(!withinDistrict(tx2,tz2,4)) continue;
                if(tooCloseToAnyStreet(tx2,tz2,1.2,null)) continue;
                if(onRails(tx2,tz2,1.0)) continue;
                if(circleHitsBuilding({x:tx2,z:tz2},1.0)) continue;
                if(archFloorAt(tx2,tz2)!==null) continue;
                if(nearTreePoint(tx2,tz2,7)) continue;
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
            if(tooCloseToAnyStreet(t.x,t.z,1.8,null)) continue;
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
            if(tooCloseToAnyStreet(tx,tz,2.9,null)) return;
            if(onRails(tx,tz,1.2)) return;
            if(circleHitsBuilding({x:tx,z:tz},1.0)) return;
            if(archFloorAt(tx,tz)!==null) return;
            // У арок не кучкуем: ни к уличным деревьям, ни друг к другу
            if(nearTreePoint(tx,tz,7)) return;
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
                putTree(sp.x+vx/vl*(w/2+1.3), sp.z+vz/vl*(w/2+1.3));
            }
        }
    })();

    if(detailedModels&&treeGeosReady()){ try{buildDetailTrees(group,treeList,chunkKey,destructibles);}catch(e){} }
    else if(treeList.length){
        // v103: ели отдельно от шариков (каждая пятая)
        const _firOn=(typeof MODELS!=='undefined'&&MODELS.fir&&typeof detailedModels!=='undefined'&&!detailedModels);
        let _needFir=_firOn, _fgOk=false;
        try{ if(typeof MODELS!=='undefined'&&MODELS&&MODELS.fir){ _fgOk=true; } }catch(e){}
        if(!_needFir){ try{ for(const _ft of treeList){ if(_ft.rf===1&&_ft.fir===1){ _needFir=true; break; } } }catch(e){} }
        _needFir=_needFir&&_fgOk;
        const _norm=[], _firs=[];
        if(_needFir){ try{ firGeos(); }catch(e){} }
        for(const tp of treeList){
            const _h=Math.abs(((tp.x*13+tp.z*7)|0)%5);
            const _wantFir=(tp.rf===1)?(tp.fir===1):(_h===0);
            if(_needFir&&_wantFir) _firs.push(tp); else _norm.push(tp);
        }
        const trunkIM=new THREE.InstancedMesh(trunkGeoUnit,trunkMatShared,Math.max(1,_norm.length));
        const crownIM=new THREE.InstancedMesh(crownGeoUnit,crownMatShared,Math.max(4,_norm.length*4));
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
            const firTrunkIM=new THREE.InstancedMesh(_fg[0],trunkMatShared,_firs.length);
            const firLeafIM=new THREE.InstancedMesh(_fg[1],crownMatShared,_firs.length);
            firTrunkIM.frustumCulled=false; firLeafIM.frustumCulled=false;
            _firs.forEach((tp,idx)=>{
                const bm=treeBaseMatrices(tp);
                firTrunkIM.setMatrixAt(idx,bm[0]);
                firLeafIM.setMatrixAt(idx,bm[1]);
                try{ firLeafIM.setColorAt(idx,tp.fol); }catch(e){}
                destructibles.push({kind:'tree',x:tp.x,z:tp.z,y:tp.y,radius:1.0,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{trunk:firTrunkIM,crown:firLeafIM},iid:idx,tp});
            });
            firTrunkIM.instanceMatrix.needsUpdate=true; firLeafIM.instanceMatrix.needsUpdate=true;
            if(firLeafIM.instanceColor) firLeafIM.instanceColor.needsUpdate=true;
            group.add(firTrunkIM); group.add(firLeafIM);
        } any=true;
    }
    if(lightList.length){
        const nL=lightList.length;
        const poleIM=new THREE.InstancedMesh(poleGeoUnit,poleMatShared,nL);
        const headIM=new THREE.InstancedMesh(headGeoUnit,headMatShared,nL);
        const lampIM=new THREE.InstancedMesh(lampGeoUnit,lampMatShared,nL*3);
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
    const x=p.x+rx*mag+(r.ox||0), z=p.z+rz*mag+(r.oz||0);
    const heading=Math.atan2(p.tx*r.dir,p.tz*r.dir);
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
   let y=0;try{y=getTerrainY(x,z)+(bld.h||0);}catch(e){continue;}
   if(y>top)top=y;
  }
  return top;
 }catch(e){return -1e9;}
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
        if(fwd) playerSpeed=Math.min(28,playerSpeed+14*dt);
        else if(rev) playerSpeed=Math.max(0,playerSpeed-20*dt);
        else playerSpeed*=Math.pow(0.5,dt);
        const surfY=getRoadY(playerCar.position.x,playerCar.position.z);
        const cruise=surfY+2+playerSpeed*1.1;
        const targetY=Math.min(surfY+80,Math.max(surfY+1.2,cruise));
        const stepX=fx*playerSpeed*dt, stepZ=fz*playerSpeed*dt;
        {const _nx=playerCar.position.x+stepX,_nz=playerCar.position.z+stepZ;let _top=-1e9;try{_top=buildingTopAt(_nx,_nz);}catch(e){}if(playerCar.position.y>_top+1.5){playerCar.position.x=_nx;playerCar.position.z=_nz;}else{const moved=moveWithBuildingCollision(playerCar,stepX,stepZ,BODY_RADIUS);if(!moved){playerSpeed*=0.4;if(typeof collisionCooldown!=='undefined'&&collisionCooldown<=0&&typeof lowSpeed==='function'&&!lowSpeed()){collisionCooldown=1.0;try{addWanted(1);audioCrash('car');}catch(e){}}}}}/*v107*/
        playerCar.position.y+=(targetY-playerCar.position.y)*Math.min(1,3*dt);
        const gy=getRoadY(playerCar.position.x,playerCar.position.z);
        try{const _rt=buildingTopAt(playerCar.position.x,playerCar.position.z);const _fl=Math.max(gy+1.2,_rt+1.0);if(playerCar.position.y<_fl){playerCar.position.y=_fl;if(playerSpeed<3)playerSpeed=0;}}catch(e){if(playerCar.position.y<gy+1.2)playerCar.position.y=gy+1.2;}/*v107*/
        if(playerCar.position.y>gy+80) playerCar.position.y=gy+80;
        playerCar.rotation.x=THREE.MathUtils.lerp(playerCar.rotation.x||0,THREE.MathUtils.clamp(-playerSpeed*0.012,-0.35,0.1),Math.min(1,4*dt));
        playerCar.rotation.z=THREE.MathUtils.lerp(playerCar.rotation.z||0,THREE.MathUtils.clamp((sL-sR+jx)*0.3,-0.4,0.4)/*v112*//*v105*/,Math.min(1,4*dt)); // v103: крен правильный
        try{for(const ch of playerCar.children){if(ch.userData){if(ch.userData.rotor){if(playerSpeed>19.6){ch.visible=false;}else{ch.visible=true;if(playerSpeed>0.5){ch.rotation.y+=dt*(20+playerSpeed*1.2);}}}if(ch.userData.blur&&ch.material){if(playerSpeed>0.5){ch.visible=true;try{ch.material.opacity=(playerSpeed>19.6)?0.32:0.10+Math.min(0.22,playerSpeed*0.008);}catch(e){}}else{ch.visible=false;}}}}}catch(e){}/*v109*//*v107*/ // v103: винт крутится
        playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,DIST_MIN_X+3,DIST_MAX_X-3);
        playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,DIST_MIN_Z+3,DIST_MAX_Z-3);
        if(typeof collisionCooldown!=='undefined'&&collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
    }catch(e){}
}

/*v104 water: boat+ship low/high, moored spawn, control*/
const BOAT_CFG={boatSpeed:25,shipSpeed:9,boatY:-0.15,shipY:-3.6};/*v111*//*v113*/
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
  const s=portWaterSpot();
  if(typeof playerCar!=='undefined'&&playerCar){
   playerCar.position.x=s.x;playerCar.position.z=s.z;
   playerCar.position.y=WATER_LEVEL+1.0;
   if(typeof playerSpeed!=='undefined') playerSpeed=0;
  }
 }catch(e){}
}
function updateBoat(dt){
 try{
  const cur=(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar)||'boat';
  const ship=(cur==='ship'||cur==='shipLow');
  const top=ship?BOAT_CFG.shipSpeed:BOAT_CFG.boatSpeed;
  const rideY=WATER_LEVEL+(ship?BOAT_CFG.shipY:BOAT_CFG.boatY);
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
  playerCar.rotation.x=THREE.MathUtils.lerp(playerCar.rotation.x||0,THREE.MathUtils.clamp(-playerSpeed*0.008,-0.2,0.08),Math.min(1,4*dt));
  playerCar.rotation.z=THREE.MathUtils.lerp(playerCar.rotation.z||0,THREE.MathUtils.clamp((sR-sL-jx)*0.2,-0.3,0.3)/*v112*/,Math.min(1,4*dt));
  playerCar.position.x=THREE.MathUtils.clamp(playerCar.position.x,DIST_MIN_X+3,DIST_MAX_X-3);
  playerCar.position.z=THREE.MathUtils.clamp(playerCar.position.z,DIST_MIN_Z+3,DIST_MAX_Z-3);
  if(typeof collisionCooldown!=='undefined'&&collisionCooldown>0){collisionCooldown-=dt;if(collisionCooldown<0)collisionCooldown=0;}
 }catch(e){}
}
function waterShoreFace(px,pz,fallback){try{for(var _rr=6;_rr<=192;_rr*=2){/*v115*/for(var _a=0;_a<8;_a++){var _dx=Math.cos(_a*0.7853982)*_rr,_dz=Math.sin(_a*0.7853982)*_rr,_t=0;try{_t=getTerrainY(px+_dx,pz+_dz);}catch(e){continue;}if(_t>WATER_LEVEL+0.3)return Math.atan2(_dx,_dz)+Math.PI/2;}};}catch(e){}return fallback;}/*v114*/
function loadChunkBoats(cx,cz,chunkKey){
 try{
  const x0=DIST_MIN_X+cx*CHUNK_SIZE, z0=DIST_MIN_Z+cz*CHUNK_SIZE;
  const xc=x0+CHUNK_SIZE/2, zc=z0+CHUNK_SIZE/2;
  const probes=[[xc,zc],[x0+12,z0+12],[x0+CHUNK_SIZE-12,z0+12],[x0+12,z0+CHUNK_SIZE-12],[x0+CHUNK_SIZE-12,z0+CHUNK_SIZE-12]];
  const wet=[];
  for(const q of probes){try{if(getTerrainY(q[0],q[1])<WATER_LEVEL)wet.push(q);}catch(e){}}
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
    const pIM=new THREE.InstancedMesh(g.paint,new THREE.MeshLambertMaterial({color:0xf2f2f2,side:THREE.DoubleSide}),spots.length);
    const dIM=new THREE.InstancedMesh(g.dark,waterDarkMat,spots.length);
    pIM.frustumCulled=false;dIM.frustumCulled=false;
    const M=new THREE.Matrix4(),P=new THREE.Vector3(),Q=new THREE.Quaternion(),E=new THREE.Euler(),S=new THREE.Vector3(0.67,0.67,0.67);
    spots.forEach((s,i)=>{
     E.set(0,s.face,0);Q.setFromEuler(E);P.set(s.x,WATER_LEVEL+BOAT_CFG.boatY,s.z);M.compose(P,Q,S);
     pIM.setMatrixAt(i,M);dIM.setMatrixAt(i,M);
    });
    pIM.instanceMatrix.needsUpdate=true;dIM.instanceMatrix.needsUpdate=true;
    group.add(pIM);group.add(dIM);
   }catch(e){}
  }
  let inPort=false;
  try{if(typeof inPortPoly==='function'){inPort=inPortPoly(xc,zc);}}catch(e){}
  if(inPort&&MODELS.cars.shipLow&&(h%3===0)){
   try{
    const g2=carGeos('shipLow');
    const px=xc+((h>>5)%60)-30, pz=zc+((h>>7)%60)-30;
    const p1=new THREE.Mesh(g2.paint,new THREE.MeshLambertMaterial({color:0xd8d8d8,side:THREE.DoubleSide}));
    const d1=new THREE.Mesh(g2.dark,waterDarkMat);
    p1.scale.setScalar(0.35);d1.scale.setScalar(0.35);/*v111*/
    p1.position.set(px,WATER_LEVEL+BOAT_CFG.shipY,pz);
    d1.position.set(px,WATER_LEVEL+BOAT_CFG.shipY,pz);
    p1.rotation.y=waterShoreFace(px,pz,((h>>9)%628)/100);d1.rotation.y=p1.rotation.y;/*v114*/
    group.add(p1);group.add(d1);
   }catch(e){}
  }
  return group.children.length?group:null;
 }catch(e){return null;}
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
            const _tlines=[];
            RAIL_DATA.tram.forEach((f,li)=>{
                const L=railLen(f);
                if(L<80) return;
                const pts=[];
                for(let q=0;q<f.length;q+=2) pts.push([f[q],f[q+1]]);
                _tlines.push({li,L,pts,used:false,chained:false});
            });
            for(let a=0;a<_tlines.length;a++){
                if(_tlines[a].used) continue;
                for(let b=a+1;b<_tlines.length;b++){
                    if(_tlines[b].used) continue;
                    const A=_tlines[a], B=_tlines[b];
                    if(Math.abs(A.L-B.L)/Math.max(A.L,B.L)>0.4) continue;
                    const sP=(A.pts.length<B.pts.length)?A.pts:B.pts;
                    const lP=(A.pts.length<B.pts.length)?B.pts:A.pts;
                    let ins=0;
                    for(const p of sP){
                        let m=1e9;
                        for(let q=0;q<lP.length-1;q++){
                            const ax=lP[q][0],az=lP[q][1],bx=lP[q+1][0],bz=lP[q+1][1];
                            const dx=bx-ax,dz=bz-az,L2=dx*dx+dz*dz||1e-9;
                            let t=((p[0]-ax)*dx+(p[1]-az)*dz)/L2; t=Math.max(0,Math.min(1,t));
                            const dd=Math.hypot(p[0]-(ax+dx*t),p[1]-(az+dz*t));
                            if(dd<m) m=dd;
                        }
                        if(m<2.5) ins++;
                    }
                    if(ins/sP.length>0.8) (A.L>=B.L?B:A).used=true;
                }
            }
            const _active=_tlines.filter(l=>!l.used);
            const _endP=(ln,w)=>w===0?ln.pts[0]:ln.pts[ln.pts.length-1];
            const _endT=(ln,w)=>{
                const p=ln.pts, n=p.length;
                const a=w===0?p[1]:p[n-1], b=w===0?p[0]:p[n-2];
                const dx=a[0]-b[0], dz=a[1]-b[1], L=Math.hypot(dx,dz)||1;
                return [dx/L,dz/L];
            };
            const _chains=[];
            for(const ln of _active){
                if(ln.chained) continue;
                ln.chained=true;
                const ch={pts:ln.pts.slice(),loop:false};
                let grow=true;
                while(grow){
                    grow=false;
                    const tip=ch.pts[ch.pts.length-1];
                    const qn=ch.pts.length;
                    const pa=ch.pts[qn-1], pb=ch.pts[qn-2];
                    let tx=pa[0]-pb[0], tz=pa[1]-pb[1];
                    const tl=Math.hypot(tx,tz)||1; tx/=tl; tz/=tl;
                    let best=null, bd=8;
                    for(const c of _active){
                        if(c.chained) continue;
                        for(const w of [0,1]){
                            const p2=_endP(c,w);
                            const d=Math.hypot(p2[0]-tip[0],p2[1]-tip[1]);
                            if(d>bd||d<0.01) continue;
                            const ct=_endT(c,w);
                            if(tx*ct[0]+tz*ct[1]<(d<3?Math.cos(1.4):Math.cos(0.9))) continue;
                            bd=d; best={c,w};
                        }
                    }
                    if(best){
                        best.c.chained=true;
                        const add=best.w===0?best.c.pts.slice():best.c.pts.slice().reverse();
                        add.shift();
                        ch.pts=ch.pts.concat(add);
                        grow=true;
                    }
                }
                const f0=ch.pts[0], l0=ch.pts[ch.pts.length-1];
                if(Math.hypot(f0[0]-l0[0],f0[1]-l0[1])<15&&ch.pts.length>6) ch.loop=true;
                _chains.push(ch);
            }
            const _mkRoute=(pts)=>{
                const flat=[];
                for(const p of pts){ flat.push(p[0],p[1]); }
                const cum=[0]; let total=0;
                for(let i2=1;i2<flat.length/2;i2++){ total+=Math.hypot(flat[i2*2]-flat[(i2-1)*2],flat[i2*2+1]-flat[(i2-1)*2+1]); cum.push(total); }
                return {flat,cum,total};
            };
            for(const ch of _chains){
                let route=_mkRoute(ch.pts);
                if(route.total<200) continue;
                route.loop=ch.loop;
                let vote=0;
                for(let k2=0;k2<5;k2++){
                    const idx=Math.min(Math.floor((k2+0.5)*ch.pts.length/5),ch.pts.length-1);
                    const p0=ch.pts[idx], p1=ch.pts[Math.min(idx+1,ch.pts.length-1)];
                    let dx=p1[0]-p0[0], dz=p1[1]-p0[1];
                    const L=Math.hypot(dx,dz);
                    if(L<1) continue;
                    dx/=L; dz/=L;
                    let best2=null, bd2=1e9;
                    try{
                        for(const st of queryStreets(p0[0],p0[1],15)){
                            if(st.cls!=='main'&&st.cls!=='service') continue;
                            const bb=st.bbox;
                            if(p0[0]<bb.minX||p0[0]>bb.maxX||p0[1]<bb.minZ||p0[1]>bb.maxZ) continue;
                            const s2=closestS(st.path,p0[0],p0[1]);
                            const sp=samplePath(st.path,s2,false);
                            const d=Math.hypot(p0[0]-sp.x,p0[1]-sp.z);
                            if(d<bd2){ bd2=d; best2={st,sp}; }
                        }
                    }catch(e){}
                    if(!best2||bd2>15) continue;
                    const st=best2.st;
                    let rdx=best2.sp.tx, rdz=best2.sp.tz;
                    if(Math.abs(rdx*dx+rdz*dz)<0.75) continue;
                    if(rdx*dx+rdz*dz<0){ rdx=-rdx; rdz=-rdz; }
                    const rx=p0[0]-best2.sp.x, rz=p0[1]-best2.sp.z;
                    let D=[rdx,rdz];
                    if((rdx*rz-rdz*rx)<=0) D=[-rdx,-rdz];
                    if(st.oneWay&&(D[0]*best2.sp.tx+D[1]*best2.sp.tz)<0) D=[-D[0],-D[1]];
                    vote+=((D[0]*dx+D[1]*dz)>0?1:-1);
                }
                if(vote<=-2){
                    ch.pts.reverse();
                    route=_mkRoute(ch.pts);
                    route.loop=ch.loop;
                }
                const n=Math.max(1,Math.floor(route.total/400));
                for(let k=0;k<n;k++) _tspots.push({route,s:(k+0.5)*route.total/n,dir:1});
            }
        }catch(e){}
        if(_tspots.length){
            const N=_tspots.length;
            tramBodyIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.0,2.6,11),_tm(0xc62828),N);
            tramWinIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.08,0.9,10.2),_glass,N);
            tramMastIM=new THREE.InstancedMesh(new THREE.BoxGeometry(0.12,2.0,0.12),_dark,N);
            tramBarIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1.8,0.08,0.35),_dark,N);
            const _roofG=new THREE.CylinderGeometry(2.125,2.125,10.6,12,1,true,Math.PI-0.49,0.98); _roofG.rotateX(Math.PI/2);
            tramRoofIM=new THREE.InstancedMesh(_roofG,_tm(0xc62828),N);
            tramEndIM=new THREE.InstancedMesh(new THREE.BoxGeometry(1.7,0.9,0.12),_glass,N*2);
            const _whG=new THREE.CylinderGeometry(0.4,0.4,0.25,10); _whG.rotateZ(Math.PI/2);
            const _nWh=N*4+10*7*4;
            wheelIM=new THREE.InstancedMesh(_whG,_dark,_nWh);
            for(const im of [tramBodyIM,tramWinIM,tramMastIM,tramBarIM,tramRoofIM,tramEndIM,wheelIM]){ im.frustumCulled=false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); scene.add(im); }
            function initTramHQ(N){ try{ // v102: детальный трамвай
                if(typeof MODELS!=='undefined'&&MODELS.tramHQ){
                    const _tg=tramHQGeos();
                    tramHQIM0=new THREE.InstancedMesh(_tg[0],tramHQMat(0),N);
                    tramHQIM1=new THREE.InstancedMesh(_tg[1],tramHQMat(1),N);
                    for(const im of [tramHQIM0,tramHQIM1]){ im.frustumCulled=false; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); im.visible=false; scene.add(im); }
                }
            }catch(e){ try{ if(typeof console!=="undefined"&&console.warn) console.warn("[tramHQ]",(e&&e.message)||e); window.__tramHQErr=String((e&&e.message)||e); }catch(_){} } }/*v115*/
            try{ initTramHQ(N); }catch(e){}_tspots.forEach((sp,i)=>{
                railVehicles.push({kind:'tram',route:sp.route,s:sp.s,dir:sp.dir,speed:12,lat:0,dwell:0,spin:0,idx:i,wheelBase:i*4,wheelZ:3.5,units:[{off:0,x:0,z:0,y:0}],x:0,z:0,fx:0,fz:1});
            });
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
                const route=railRoute('rail',r.i);
                // v81: интервалы по реальным длинам моделей
                const _cons=(r.group==='F')?['cf',...trainMix(),'cf']:TRAIN_CONSISTS[0]; // v82: товарные у морвокзала, скоростные у вокзала
                let _acc=0;
                const units=_cons.map((mn,k)=>{
                    const _inf=(typeof MODELS!=='undefined'&&MODELS.trains&&MODELS.trains[mn])||null;
                    const _len=_inf?_inf.len:((k===0||k===_cons.length-1)?9:7);
                    const _off=-(_acc+_len/2); _acc+=_len+0.6;
                    return {isLoco:(k===0||k===_cons.length-1),off:_off,x:0,z:0,y:0,yawOff:(k===_cons.length-1?Math.PI:0),model:mn,hl:_len/2,hw:_inf?_inf.wid/2:1.15};
                });
                const v={kind:'train',route,s:route.total*(rl.indexOf(r)%2?0.7:0.3),dir:(rl.indexOf(r)%2?-1:1),speed:(r.spd||16),lat:0,dwell:0,spin:0,holdT:0,units,x:0,z:0,fx:0,fz:1};
                railVehicles.push(v);
                for(const u of units){ if(u.isLoco) _locos.push({v,u}); else _wags.push({v,u}); }
            }catch(e){}
        }
        if(_locos.length){
            locoIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.3,2.8,9),_green,_locos.length);
            locoCabIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.34,1.0,2.6),_glass,_locos.length);
            locoIM.frustumCulled=false; locoCabIM.frustumCulled=false;
            locoIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); locoCabIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
            scene.add(locoIM); scene.add(locoCabIM);
            _locos.forEach((o,i)=>{ o.u.locoI=i; o.u.wheelBase=tramBodyIM?((railVehicles.filter(v=>v.kind==='tram').length)*4+i*4):(i*4); o.u.wheelZ=3.0; });
        }
        if(_wags.length){
            wagonIM=new THREE.InstancedMesh(new THREE.BoxGeometry(2.3,2.2,7),_brown,_wags.length);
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
                setRailWheel(wheelIM,base+k,px+lx*cy+lz*sy,gy+0.1,pz-lx*sy+lz*cy,yaw,v.spin||0,_pitch,_roll);
            }
        };
        if(isTram){
            setRailPart(tramBodyIM,v.idx,px,gy+1.45,pz,yaw,_pitch,_roll);
            setRailPart(tramWinIM,v.idx,px,gy+2.05,pz,yaw,_pitch,_roll);
            setRailPart(tramRoofIM,v.idx,px,gy-0.565,pz,yaw,_pitch,_roll);
            setRailPart(tramEndIM,v.idx*2,px+fx*5.45,gy+2.05,pz+fz*5.45,yaw,_pitch,_roll);
            setRailPart(tramEndIM,v.idx*2+1,px-fx*5.45,gy+2.05,pz-fz*5.45,yaw,_pitch,_roll);
            setRailPart(tramMastIM,v.idx,px,gy+3.95,pz,yaw,_pitch,_roll);
            setRailPart(tramBarIM,v.idx,px,gy+5.05,pz,yaw,_pitch,_roll);
            if(typeof tramHQIM0!=='undefined'&&tramHQIM0&&tramHQIM0.visible){ setRailPart(tramHQIM0,v.idx,px,gy,pz,yaw,_pitch,_roll); setRailPart(tramHQIM1,v.idx,px,gy,pz,yaw,_pitch,_roll); tramHQIM0.instanceMatrix.needsUpdate=true; tramHQIM1.instanceMatrix.needsUpdate=true; } // v102
            putWh(v.wheelBase,u.wheelZ||3.5);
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
            const im=new THREE.InstancedMesh(trainUnitGeosMerged(entry[0]),trainVertexMat,entry[1].length);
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
        if(typeof tramHQIM0!=='undefined'&&tramHQIM0){ tramHQIM0.visible=!!det; tramHQIM1.visible=!!det; } // v102
        if(det&&typeof initTramHQ==='function'&&typeof tramHQIM0!=='undefined'&&!tramHQIM0){ try{ initTramHQ((typeof _tspots!=="undefined"&&_tspots&&_tspots.length)||2); }catch(e){} if(typeof tramHQIM0!=='undefined'&&tramHQIM0){ tramHQIM0.visible=true; tramHQIM1.visible=true; } }/*v115*/
        if(typeof tramBodyIM!=='undefined'&&tramBodyIM){ const _sv=!det; tramBodyIM.visible=_sv; tramWinIM.visible=_sv; tramRoofIM.visible=_sv; tramEndIM.visible=_sv; }
    }catch(e){}
}
function updateRailVehicles(dt){
    for(const v of railVehicles){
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
        if(v.route.loop){ v.s=(v.s+v.speed*dt)%v.route.total; }
        else if(v.dwell>0){ v.dwell-=dt; }
        else{
            v.s+=v.speed*v.dir*dt; v.spin=((v.spin||0)+v.speed*dt/0.4);
            const minS=(v.kind==='train')?52:0, maxS=v.route.total-((v.kind==='train')?52:0);
            if(v.s>=maxS){ v.s=maxS; v.dir=-1; v.dwell=(v.kind==='train')?8:0; }
            else if(v.s<=minS){ v.s=minS; v.dir=1; v.dwell=(v.kind==='train')?8:0; }
        }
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
        if(typeof playerCar!=='undefined'&&playerCar&&playerCar!==self){ if(laneHit(playerCar.position.x,playerCar.position.z,playerCar.position.y,2.4)) return true; }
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
                if(parkArr) parkArr.push({x:_nx,z:_nz,x0:_nx,z0:_nz,y:_py,facing:heading,pitch:0,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,detail:!!r.detail,convT:now});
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
        const r2={street:pr.street,s:pr.s,dir,speed:8,bodyIM:c.bodyIM,darkIM:c.darkIM,iid:c.iid,ox:c.x-lx,oz:c.z-lz,x:lx,z:lz,y,ck:c.ck,detail:!!c.detail,convT:now,waitT:0};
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
            for(const c of arr){ const age=(c.convT!==undefined)?(now-c.convT):1e9; if(age>45&&age>bestAge){ bestAge=age; best=c; } }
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
            const r=recs[ri];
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
              _slow=(!_rush&&!_be&&(_bl||_yd)); r._slow=_slow;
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
                if(_li){ r.street=_li.st; r.dir=_li.dir; r.s=_li.s; r.uturn=0; }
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
            if(q<49&&q>1e-6&&Math.abs(playerCar.position.y-r.y)<2.5){
                const _mp=samplePath(r.street.path,r.s,false);
                const _mhd=Math.atan2(_mp.tx*r.dir,_mp.tz*r.dir);
                if(orientedHit(ppx,ppz,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),r.x,r.z,Math.sin(_mhd),Math.cos(_mhd),1.48,0.84,1.5,0.85,0.12)){
                const dd=Math.sqrt(q), push=(rr-dd)*0.9;
                r.ox=Math.max(-8,Math.min(8,(r.ox||0)+dx/dd*push));
                r.oz=Math.max(-8,Math.min(8,(r.oz||0)+dz/dd*push));
                shovePlayer(ppx-dx/dd*rr,ppz-dz/dd*rr);
                if(lowSpeed()){ playerSpeed*=0.9; } else { playerSpeed*=0.5; if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('car'); } }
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
                if(parkArr) parkArr.push({x:r.x,z:r.z,x0:r.x,z0:r.z,y:r.y,facing:heading,pitch,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,detail:!!r.detail,convT:performance.now()/1000});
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
            if(onRails(px,pz,1.0)) continue;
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
            const y0=getRoadY(px,pz)+0.06;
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
    const bodyIM=new THREE.InstancedMesh(carBodyGeo,parkedBodyMat,nS);
    const darkIM=new THREE.InstancedMesh(carDarkGeo,carDarkMat,nS);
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
    parkedByChunk.set(chunkKey,parkSpots.map((s,i)=>({x:s.x,z:s.z,x0:s.x,z0:s.z,y:s.y,facing:s.facing,pitch:s.pitch||0,bodyIM,darkIM,iid:i,ck:chunkKey,detail:false,convT:performance.now()/1000})));
    } else {
      const byM=new Map();
      parkSpots.forEach((sp,idx)=>{ const mi=detIdx(idx); if(!byM.has(mi)) byM.set(mi,[]); byM.get(mi).push({sp,idx}); });
      for(const entry of byM){
        const mi=entry[0], arr=entry[1];
        const g=carGeos(detSub[mi]);
        const pIM=new THREE.InstancedMesh(g.paint,new THREE.MeshLambertMaterial({color:0xffffff}),arr.length);
        const dIM=new THREE.InstancedMesh(g.dark,detailDarkMat,arr.length);
        pIM.frustumCulled=false; dIM.frustumCulled=false;
        arr.forEach((e,k)=>{
          const sp=e.sp;
          _pkE.set(sp.pitch||0,sp.facing,0,'YXZ'); _pkQ.setFromEuler(_pkE);
          _pkP.set(sp.x,sp.y,sp.z); _pkS.set(DS,DS,DS);
          const base=new THREE.Matrix4().compose(_pkP,_pkQ,_pkS);
          pIM.setMatrixAt(k,base);
          pIM.setColorAt(k,new THREE.Color(PARKED_COLORS[(((e.idx*7+cx*3+cz)%ncol)+ncol)%ncol]));
          dIM.setMatrixAt(k,base);
          sp._bim=pIM; sp._dim=dIM; sp._iid=k;
        });
        pIM.instanceMatrix.needsUpdate=true; dIM.instanceMatrix.needsUpdate=true;
        if(pIM.instanceColor) pIM.instanceColor.needsUpdate=true;
        group.add(pIM); group.add(dIM);
      }
      parkedByChunk.set(chunkKey,parkSpots.map((s)=>({x:s.x,z:s.z,x0:s.x,z0:s.z,y:s.y,facing:s.facing,pitch:s.pitch||0,bodyIM:s._bim,darkIM:s._dim,iid:s._iid,ck:chunkKey,detail:true,convT:performance.now()/1000})));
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
                const mB=new THREE.InstancedMesh(g.paint,new THREE.MeshLambertMaterial({color:0xffffff}),arr.length);
                const mD=new THREE.InstancedMesh(g.dark,detailDarkMat,arr.length);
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
            const mBodyIM=new THREE.InstancedMesh(carBodyGeo,parkedBodyMat,mvCands.length);
            const mDarkIM=new THREE.InstancedMesh(carDarkGeo,carDarkMat,mvCands.length);
            mBodyIM.frustumCulled=false; mDarkIM.frustumCulled=false;
            mvCands.forEach((c,idx)=>{
                const r={street:c.street,s:c.s,dir:c.dir,speed:7+Math.random()*3,bodyIM:mBodyIM,darkIM:mDarkIM,iid:idx,x:c.x,z:c.z,y:c.y,ck:chunkKey,ox:0,oz:0,detail:false};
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
            marr.push({street:pr.street,s:pr.s,dir,speed:8,bodyIM:c.bodyIM,darkIM:c.darkIM,iid:c.iid,ox:nx-lx,oz:nz-lz,x:nx,z:nz,y,ck:c.ck,detail:!!c.detail,convT:performance.now()/1000});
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
    }else{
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
const signPlateMats=[0,1,2].map(k=>new THREE.MeshBasicMaterial({map:makeRoadSignTexture(k),transparent:true,side:THREE.DoubleSide}));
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
            const im=document.createElement('img');
            im.src=flagTex(code).image.toDataURL();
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
            const im=document.createElement('img');
            im.src=flagTex(code).image.toDataURL();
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
                    else { r.falling=true; try{ audioCrash('light'); }catch(e){} }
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
                    else { r.falling=true; try{ audioCrash('light'); }catch(e){} }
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
        ok.push(s);
    }
    if(!ok.length) return null;
    const group=new THREE.Group();
    const poleIM=new THREE.InstancedMesh(signPoleGeo,signPoleMat,ok.length);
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
    for(let ty=0;ty<3;ty++){
        const arr=ok.filter(s=>s.type===ty);
        if(!arr.length) continue;
        const im=new THREE.InstancedMesh(signPlateGeo,signPlateMats[ty],arr.length);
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
    ['boats',        (cx,cz,key)=>loadChunkBoats(cx,cz,key)]
];
function runChunkStep(job){
    const st=CHUNK_STEPS[job.i];
    try{
        if(!job.gen){
            const p=st[1](job.cx,job.cz,job.key);
            if(p&&typeof p.next==='function'&&typeof p.throw==='function'){ job.gen=p; }   // шаг вернул генератор — выполняем кусками
            else{ job.i++; if(p) job.group.add(p); }
        }
        if(job.gen){
            const r=job.gen.next();                                   // один «кусок» шага
            if(r.done){ job.gen=null; job.i++; if(r.value) job.group.add(r.value); }
        }
    }catch(e){
        job.gen=null; job.i++;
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
    if(!group) return;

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
    moversByChunk.delete(key); // v23
    signFallByChunk.delete(key); // v57
    streetFallByChunk.delete(key); // v58

    loadedChunks.delete(key);
}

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
            if(dist<(d.kind==='tree'?0.35:(d.kind==='stop'?1.6:0.3))+1.0){ // v28, v102: остановки бьём по стволу, а не по кроне
                d.state='falling'; d.timer=0;
                const awayX=-dx, awayZ=-dz;
                const len=Math.sqrt(awayX*awayX+awayZ*awayZ)||1;
                d.fallAxis.set(awayZ/len,0,-awayX/len);
                if(lowSpeed()){ const _pl=Math.hypot(dx,dz)||1; shovePlayer(playerCar.position.x+dx/_pl*0.6,playerCar.position.z+dz/_pl*0.6); playerSpeed*=0.95; }
                else { playerSpeed*=0.5; score=Math.max(0,score-200); addWanted(1); audioCrash(d.kind); } // v102: остановки без звезд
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
            playerCar.position.set(p.x,getRoadY(p.x,p.z),p.z);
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
playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);

let playerSpeed=0, steering=0;

/* =========================================================
   TRAFFIC
========================================================= */

function laneOffsetMagnitude(street){ const w=Math.max(street.width, street.cls==='main'?6:(street.cls==='service'?5:2.5)); return street.oneWay?0:w*0.27; }

function placeTrafficCarOnStreet(car, street, s, direction){
    car.userData.street=street; car.userData.direction=direction; car.userData.s=s;
    if(!car.userData.speed) car.userData.speed = 6+Math.random()*7;
    for(let _ht=0;_ht<6;_ht++){ try{ const _hp=samplePath(street.path,car.userData.s,false); if(bridgeHeadroom(_hp.x,_hp.z)>2.6&&!onRails(_hp.x,_hp.z,2.0)) break; }catch(e){ break; } car.userData.s+=8*direction; if(car.userData.s<0||car.userData.s>street.path.total){ car.userData.s=s; break; } }
    const p = samplePath(street.path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*direction;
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
        const _rx=-_pp.tz, _rz=_pp.tx, _mag=laneOffsetMagnitude(street)*car.userData.direction;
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
    const slope=Math.atan2(frontY-backY, sd*2);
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
    const mag = laneOffsetMagnitude(street)*dir;
    const targetX=p.x+rx*mag, targetZ=p.z+rz*mag;

    // v30: s не убегает от позиции — иначе телепорты/невидимки на стыках
    const tdx=targetX-car.position.x, tdz=targetZ-car.position.z;
    const _hd2=Math.atan2(p.tx*dir,p.tz*dir);
    const _rush2=bridgeRush(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car.position.y,car.userData.street);
    const _be2=bridgeEndNear(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2));
    const _bl2=laneBlockedAhead(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car), _yd2=yieldToRight(car.position.x,car.position.z,Math.sin(_hd2),Math.cos(_hd2),car), _bc2=bridgeCommitAhead(street,car.userData.s,dir);
    if((!_rush2&&!_be2&&!_bc2&&_yd2)||(!_rush2&&!_be2&&_bl2)){ car.userData.s=snap.s; }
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
    car.rotation.y = Math.atan2(p.tx*dir, p.tz*dir);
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
        const car=trafficCars[i], u=car.userData;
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
    lightBase.position.y=2.1; lightBar.add(lightBase);
    const redLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0xff0000 }));
    redLight.position.set(-.48,2.3,0); lightBar.add(redLight);
    const blueLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0x222244 }));
    blueLight.position.set(.48,2.3,0); lightBar.add(blueLight);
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
        p._tcSlope=Math.atan2(frontY-backY, sd*2);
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
    if(distance<5&&Math.abs(playerCar.position.y-car.position.y)<3&&orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),1.48,0.84,1.5,0.85,0.12)){ // v26/v29: контакт с полицией
        if(lowSpeed()){ p.speed*=0.95; } else { p.speed*=0.7; if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('car'); } }
    }

    updatePoliceTerrain(p, dt);
    clampAboveTerrain(car, POLICE_RADIUS, 0.05);
    bridgeRailClamp(car, POLICE_RADIUS);
    if(distance<5&&wanted>=1&&Math.abs(playerCar.position.y-car.position.y)<3) gameOver('Поліція спіймала тебе!');
    return distance;
}

let __litPolice=-1, __litT=0;
function updatePolice(dt){
    let minDist = Infinity, _ni=0;
    for(let _pi=0;_pi<policeCars.length;_pi++){
        const p=policeCars[_pi];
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
        if(cp && Math.hypot(tx-cp.position.x,tz-cp.position.z)<70) continue;
        px=tx; pz=tz; ok=true; break;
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
        // За каждый собранный чекпоинт в погоню добавляется ещё одна
        // патрульная машина рядом с местом ТОЛЬКО ЧТО собранного
        // чекпоинта — усложняет игру по мере продвижения.
        spawnPoliceNear(cp.position.x, cp.position.z);
        currentCheckpoint++;
        if(currentCheckpoint>=checkpoints.length){ currentCheckpoint=0; lap++; score+=2000;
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
    if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar==='heli'){ try{ if(playerCar.position.y>getRoadY(playerCar.position.x,playerCar.position.z)+3) return; }catch(e){} } // v102: вертолет выше — мимо поездов: боты объезжают стоячего
    if(typeof railVehicles!=='undefined') for(const rv of railVehicles){
        const _us2=rv.units;
        for(let _ui2=0;_ui2<_us2.length;_ui2++){
            const u=_us2[_ui2];
            const _uy=Math.sin(u.yaw||0), _uz=Math.cos(u.yaw||0);
            if(!orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),u.x,u.z,_uy,_uz,1.48,0.84,u.hl||4.0,u.hw||1.2,0.3)) continue;
            if(lowSpeed()){ playerSpeed*=0.6; }
            else { if((window.__railCD||0)<=0){ collisionCooldown=1.0; score=Math.max(0,score-200); addWanted(1); window.__railCD=1.0; } playerSpeed*=0.35; audioCrash('car'); }
            const ddx=playerCar.position.x-u.x, ddz=playerCar.position.z-u.z;
            const _l=Math.hypot(ddx,ddz)||1;
            shovePlayer(playerCar.position.x+ddx/_l*1.3,playerCar.position.z+ddz/_l*1.3);
            break;
        }
    }
}
function updateTrafficCollisions(){
    try{ __railBlock(); }catch(e){}
    if(collisionCooldown>0) return;
    const pfx=Math.sin(playerCar.rotation.y), pfz=Math.cos(playerCar.rotation.y);
    const pspm=0.12;
    for(const car of trafficCars){
        const distance = carDistanceTo(playerCar.position.x,playerCar.position.z, car.position.x,car.position.z);
        if(distance<5&&Math.abs(playerCar.position.y-car.position.y)<2.5&&sweptHit(playerCar.position.x,playerCar.position.z,pfx,pfz,car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),1.48,0.84,1.5,0.85,pspm)){
            if(lowSpeed()){ playerSpeed*=0.85; } else { collisionCooldown=1.0; playerSpeed*=0.35; score=Math.max(0,score-200); addWanted(1); audioCrash('car'); }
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
window.addEventListener('keyup', e=>{ keys[e.key]=false; keys[e.code]=false; });

let wanted=0, wantedMilestone=0;
const wantedDiv=document.createElement('div');
wantedDiv.id='wanted';
wantedDiv.style.cssText='margin-top:4px;letter-spacing:1px;';
for(let _si=0;_si<10;_si++){ const _sp=document.createElement('span'); _sp.textContent='\u2606'; _sp.style.cssText='font:normal 14px Arial;color:#9a9a9a;text-shadow:none;'; wantedDiv.appendChild(_sp); }
const toastDiv=document.createElement('div');
toastDiv.id='toast';
toastDiv.style.cssText='position:absolute;left:50%;top:18%;transform:translateX(-50%);color:#fff;font:bold 22px Arial;text-shadow:0 0 8px #000,0 2px 2px #000;display:none;pointer-events:none;z-index:50;';
(function(){ if(document.body) document.body.appendChild(toastDiv); })();
let toastT=0;
function showToast(txt,kind){ try{audioBlip((kind==='good'||kind==='warn')?'good':'bad');}catch(e){} if(typeof toastDiv==='undefined'||!toastDiv) return; toastDiv.textContent=txt; toastDiv.style.display='block'; toastT=performance.now(); if(kind==='good'){ toastDiv.style.color='#2b5eff'; toastDiv.style.fontSize='40px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; } else if(kind==='warn'){ toastDiv.style.color='#ffd43c'; toastDiv.style.fontSize='34px'; toastDiv.style.textShadow='0 0 18px #ffffff,0 2px 0 #000'; } else { toastDiv.style.color='#ff2a2a'; toastDiv.style.fontSize='40px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; } }
(function(){ const _se=document.getElementById('score'); if(_se&&_se.parentNode&&_se.parentNode.insertBefore) _se.parentNode.insertBefore(wantedDiv,_se.nextSibling); else if(document.body) document.body.appendChild(wantedDiv); })();
function updateStarsUI(){ if(typeof wantedDiv==='undefined'||!wantedDiv) return; const kids=wantedDiv.children||[]; for(let i=0;i<kids.length&&i<10;i++){ const on=i<wanted; kids[i].textContent=on?'\u2605':'\u2606'; kids[i].style.cssText=on? 'font:bold 20px Arial;color:#ff2222;text-shadow:0 0 6px #ff2222,0 0 12px #ff5500;': 'font:normal 14px Arial;color:#9a9a9a;text-shadow:none;'; } }
function addWanted(n){ if(window.__ghost) return;
    if(wanted>=10){ gameOver(t('license')); return; } if(typeof gameEnded!=='undefined'&&gameEnded) return; if(typeof playerSpeed!=='undefined'&&Math.abs(playerSpeed)<0.5) return; wanted=Math.min(10,wanted+n); updateStarsUI();
    if(wanted>=10&&!__cdOn){ try{startCountdown();}catch(e){} }
    try{curStats().stars+=n; if(wanted>curStats().maxW)curStats().maxW=wanted; checkAch();}catch(e){} showToast(t('starPlus'),'bad');  }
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
function joyReset(j){
    j.nx=0; j.ny=0; j.held=false;
    j.knob.style.left='50%'; j.knob.style.top='50%';
    if(joyActiveId===j.vi){
        joyActiveId=-1; joystickActive=false; joystickState.x=0; joystickState.y=0;
        for(const o of joySticks){ if(o.held&&o!==j){ joyActiveId=o.vi; joystickActive=true; joyPublish(o); break; } }
    }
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
function updatePlayer(dt){
    if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&SAVE.inv.curCar==='heli'){ updateHeli(dt); return; }if(typeof SAVE!=='undefined'&&SAVE&&SAVE.inv&&(SAVE.inv.curCar==='boat'||SAVE.inv.curCar==='ship')){ updateBoat(dt); return; }/*v104*/ // v102: полет
    try{ if(window.__spawnXY&&!window.__spawnDone&&typeof applyCoordSpawn==='function'&&typeof playerCar!=='undefined'&&playerCar){ window.__spawnDone=true; applyCoordSpawn(); } }catch(e){} // v95
    const forward = keys.w||keys.W||keys.KeyW||keys.ArrowUp||joystickState.y<-0.2;
    const reverse = keys.s||keys.S||keys.KeyS||keys.ArrowDown||joystickState.y>0.2;
    const keyboardSteer = (keys.a||keys.A||keys.KeyA||keys.ArrowLeft?1:0) - (keys.d||keys.D||keys.KeyD||keys.ArrowRight?1:0);
    const joystickSteer = Math.abs(joystickState.x)>0.15?joystickState.x:0;
    const steeringInput = keyboardSteer!==0?keyboardSteer:joystickSteer;

    if(forward) playerSpeed += 34*dt;
    else if(reverse) playerSpeed -= 40*dt;
    else playerSpeed *= Math.pow(0.35,dt);

    playerSpeed = THREE.MathUtils.clamp(playerSpeed,-60,P_FWDMAX);
    const speedFactor = Math.min(1, Math.abs(playerSpeed)/15);

    if(Math.abs(steeringInput)>0.01) steering += steeringInput*2.5*dt*Math.max(0.25,speedFactor);
    else steering *= Math.pow(0.05,dt);
    steering = THREE.MathUtils.clamp(steering,-0.78,0.78);

    playerCar.rotation.y += steering*speedFactor*dt*2.3*(playerSpeed<0?-1:1); // v32: назад руль наоборот

    const move=playerSpeed*dt;
    const dx=Math.sin(playerCar.rotation.y)*move, dz=Math.cos(playerCar.rotation.y)*move;

    const moved = moveWithBuildingCollision(playerCar,dx,dz,BODY_RADIUS);
    if(!moved){
        playerSpeed*=0.15;
        if(lowSpeed()){ buildingCollisionCooldown=0.3; } else if(buildingCollisionCooldown<=0){ score=Math.max(0,score-200); buildingCollisionCooldown=1.0; addWanted(1); audioCrash('house'); }
    }
    // Припаркованные авто — твёрдые для игрока: сдвиг + половина скорости
    (function(){
        const px=playerCar.position.x, pz=playerCar.position.z;
        const hit=collideParked(px, pz, 1.6);
        if(hit&&Math.abs(playerCar.position.y-hit.c.y)>2.5){ /* другой уровень (мост) — проезда нет */ }
        else if(hit){
            const c=hit.c, dd=Math.sqrt(hit.q);
            const _cfx=Math.sin(c.facing), _cfz=Math.cos(c.facing);
            if(orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),c.x,c.z,_cfx,_cfz,1.48,0.84,2.3,0.9,0.12)){
            shovePlayer(c.x+hit.ddx/dd*hit.rr,c.z+hit.ddz/dd*hit.rr);
            nudgeParked(hit);
            if(lowSpeed()){ playerSpeed*=0.9; } else { playerSpeed*=0.5; if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); audioCrash('car'); } }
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

    const targetY = computeDrivingY(playerCar.position.x, playerCar.position.z, playerCar.rotation.y, playerCar.position.y);
    playerCar.position.y = THREE.MathUtils.lerp(playerCar.position.y, targetY, Math.min(1,12*dt));

    const sd=1.48;
    const frontX=playerCar.position.x+Math.sin(playerCar.rotation.y)*sd, frontZ=playerCar.position.z+Math.cos(playerCar.rotation.y)*sd;
    const backX=playerCar.position.x-Math.sin(playerCar.rotation.y)*sd, backZ=playerCar.position.z-Math.cos(playerCar.rotation.y)*sd;
    const frontY=computeDrivingY(frontX,frontZ,playerCar.rotation.y), backY=computeDrivingY(backX,backZ,playerCar.rotation.y);
    const slope=Math.atan2(frontY-backY, sd*2);
    playerCar.rotation.x = THREE.MathUtils.lerp(playerCar.rotation.x, slope, Math.min(1,8*dt));
    playerCar.rotation.x = Math.max(-0.4,Math.min(0.4,playerCar.rotation.x));
    playerCar.rotation.z = Math.max(-0.4,Math.min(0.4,playerCar.rotation.z));

    const sideD=2.2;
    const leftX=playerCar.position.x+Math.cos(playerCar.rotation.y)*sideD, leftZ=playerCar.position.z-Math.sin(playerCar.rotation.y)*sideD;
    const rightX=playerCar.position.x-Math.cos(playerCar.rotation.y)*sideD, rightZ=playerCar.position.z+Math.sin(playerCar.rotation.y)*sideD;
    const leftY=computeDrivingY(leftX,leftZ,playerCar.rotation.y), rightY=computeDrivingY(rightX,rightZ,playerCar.rotation.y);
    const sideSlope=onBridgeDeck(playerCar.position.x,playerCar.position.z,playerCar.position.y)?0:Math.max(-0.25,Math.min(0.25,Math.atan2(leftY-rightY, sideD*2)));
    playerCar.rotation.z = THREE.MathUtils.lerp(playerCar.rotation.z, sideSlope, Math.min(1,8*dt));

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
function cycleMinimapZoom(){ window.mmZoom=((window.mmZoom||0)+1)%3; try{audioBlip('good');}catch(e){} }
function updateCamera(dt){
    if(camMode===1){
        const fx=Math.sin(playerCar.rotation.y), fz=Math.cos(playerCar.rotation.y);
        camera.position.set(playerCar.position.x+fx*0.4,playerCar.position.y+1.25,playerCar.position.z+fz*0.4);
        camera.lookAt(playerCar.position.x+fx*20,playerCar.position.y+1.1,playerCar.position.z+fz*20);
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

    const targetFreeLook = (stationary && noInput) ? mouseNX*2.6 : 0;
    freeLookYaw = THREE.MathUtils.lerp(freeLookYaw, targetFreeLook, Math.min(1, 4*dt));

    const camYaw = playerCar.rotation.y + freeLookYaw;
    const dirX=-Math.sin(camYaw), dirZ=-Math.cos(camYaw);
    const CD=(camMode===2?7.5:15), CL=(camMode===2?4:7);
    let k=0.15;
    for(let tt=1;tt>=0.15;tt-=0.05){
        const cx=playerCar.position.x+dirX*CD*tt, cz=playerCar.position.z+dirZ*CD*tt;
        const cy=playerCar.position.y+1+CL*tt;
        if(cameraBlocked(cx,cz,cy)) continue;
        let ok=true;
        for(let f=0.25;f<1;f+=0.25){
            const sx=playerCar.position.x+dirX*CD*tt*f, sz=playerCar.position.z+dirZ*CD*tt*f;
            const sy=playerCar.position.y+1+CL*tt*f;
            if(cameraBlocked(sx,sz,sy)){ ok=false; break; }
        }
        if(ok){ k=tt; break; }
    }
    k=Math.max(k,0.15);
    _camOff.set(0,(CL+1)*k,-CD*k);
    _camOff.applyAxisAngle(_camUp, camYaw);
    const target = _camTgt.copy(playerCar.position).add(_camOff);
    camera.position.lerp(target, 1-Math.pow(0.001,dt));
    const lookAt = _camLook.copy(playerCar.position); lookAt.y+=1;
    lookAt.x+=Math.sin(playerCar.rotation.y)*4; lookAt.z+=Math.cos(playerCar.rotation.y)*4;
    camera.lookAt(lookAt);
}

function drawMinimapZoomed(){
    try{
        const H=window.mmZoom===2?500:2500;
        const cx=playerCar.position.x, cz=playerCar.position.z;
        const sc=MINIMAP_SIZE/(H*2);
        const key=window.mmZoom+':'+Math.round(cx/250)+':'+Math.round(cz/250);
        if(!window.__mmCache||window.__mmCache.key!==key){
            const cv=document.createElement('canvas'); cv.width=MINIMAP_SIZE; cv.height=MINIMAP_SIZE;
            const g=cv.getContext('2d');
            const PX=function(x){ return (x-cx)*sc+MINIMAP_SIZE/2; }, PZ=function(z){ return (z-cz)*sc+MINIMAP_SIZE/2; };
            g.fillStyle='#16201a'; g.fillRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);
            g.lineCap='round'; g.lineJoin='round';
            g.strokeStyle='rgba(140,200,255,.25)'; g.lineWidth=1;
            for(let gx=Math.ceil((cx-H)/1000)*1000; gx<=cx+H; gx+=1000){ g.beginPath(); g.moveTo(PX(gx),PZ(cz-H)); g.lineTo(PX(gx),PZ(cz+H)); g.stroke(); }
            for(let gz=Math.ceil((cz-H)/1000)*1000; gz<=cz+H; gz+=1000){ g.beginPath(); g.moveTo(PX(cx-H),PZ(gz)); g.lineTo(PX(cx+H),PZ(gz)); g.stroke(); }
            g.strokeStyle='rgba(255,220,60,.9)';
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
        const R=0.55, G=0.45, B=0.08, H=5;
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
for(let _gx=Math.ceil(DIST_MIN_X/1000)*1000; _gx<=DIST_MAX_X; _gx+=1000){ const _m0=worldToMap(_gx,DIST_MIN_Z), _m1=worldToMap(_gx,DIST_MAX_Z); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
for(let _gz=Math.ceil(DIST_MIN_Z/1000)*1000; _gz<=DIST_MAX_Z; _gz+=1000){ const _m0=worldToMap(DIST_MIN_X,_gz), _m1=worldToMap(DIST_MAX_X,_gz); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
sctx.strokeStyle='rgba(140,200,255,.30)';
for(let _gx=Math.ceil(DIST_MIN_X/5000)*5000; _gx<=DIST_MAX_X; _gx+=5000){ const _m0=worldToMap(_gx,DIST_MIN_Z), _m1=worldToMap(_gx,DIST_MAX_Z); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
for(let _gz=Math.ceil(DIST_MIN_Z/5000)*5000; _gz<=DIST_MAX_Z; _gz+=5000){ const _m0=worldToMap(DIST_MIN_X,_gz), _m1=worldToMap(DIST_MAX_X,_gz); sctx.beginPath(); sctx.moveTo(_m0.x,_m0.y); sctx.lineTo(_m1.x,_m1.y); sctx.stroke(); }
sctx.strokeStyle='rgba(255,220,60,.85)'; sctx.lineWidth=1;
for(const dd of OSM_DATA.districts){ if(!dd.p||dd.name==='@coord') continue; for(const ring of dd.p){ sctx.beginPath(); for(let k=0;k<ring.length;k+=2){ const m=worldToMap(ring[k],ring[k+1]); if(k===0)sctx.moveTo(m.x,m.y); else sctx.lineTo(m.x,m.y); } sctx.closePath(); sctx.stroke(); } }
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
        try{ if(typeof trName==='function') out=trName(s); }catch(e){}
        if(L!=='ru'){try{var _ru={'Киевский':1,'Киевский район':1,'Приморский':1,'Приморский район':1,'Пересыпский':1,'Пересыпский район':1,'Хаджибейский':1,'Хаджибейский район':1};if(_ru[out])out=s;}catch(e){}}
        return out;
    }catch(e){ return ukName; }
}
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
            if(_best) return _best;
        }
    }catch(e){}
    return 'Одеська область';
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
                try{showToast(distDisplay(nm),'warn');}catch(e){}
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
        el.textContent='X:'+Math.round(playerCar.position.x)+' Y:'+Math.round(playerCar.position.z)+'\n'+st+'\n'+ds;
    }catch(e){}
}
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
    if(_sea&&bd>MARITIME_M*MARITIME_M) return 'Одеська область';
    return best||'—';
}

const _hudCache={};
function setHudText(id,v){ v=String(v); if(_hudCache[id]!==v){ _hudCache[id]=v; document.getElementById(id).textContent=v; } }
function qcapFor(m){ m=(m===undefined||m===null)?3:m; return Math.min(devicePixelRatio,1.5)*([0.55,1.0,0.7,1.0][m]||1.0); }
function volScaled(v,def){ v=(v===undefined||v===null)?def:v; v=Math.max(0,Math.min(100,v))/100; return v*v; }
function updateHUD(){
    const speed = Math.round(Math.abs(playerSpeed)*3.6);
    if(typeof toastDiv!=='undefined'&&toastDiv&&toastDiv.style.display==='block'&&performance.now()-toastT>2200&&performance.now()>((window.__toastHoldUntil)||0)) toastDiv.style.display='none';
    setHudText('speed',speed);
    setHudText('score',score);
    setHudText('checkpoint',`${currentCheckpoint+1} / ${checkpoints.length}`);
    setHudText('lap',lap);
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
        if(_ce) _ce.innerHTML='X: '+Math.round(playerCar.position.x)+'<br>Y: '+Math.round(playerCar.position.z); }catch(e){}
        const curName = (typeof nearestStreetName==='function') ? nearestStreetName(playerCar.position.x, playerCar.position.z) : '';
        const micro = getMicrodistrict(playerCar.position.x, playerCar.position.z);
        const distr = getDistrictName(playerCar.position.x, playerCar.position.z);
        const el = document.getElementById('subtarget');
        if(el) el.textContent =t('here')+': '+(trName(curName)||'\u2014')+' • '+trName(micro)+' ('+distDisplay(distr)+')';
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


function gameOver(reason){
    window.__hit10=false;
    try{stopCountdown();}catch(e){}
    try{audioGO();}catch(e){}
    if(gameEnded) return;
    gameEnded=true;
    document.getElementById('message-title').textContent=t('gameover');
    document.getElementById('message-text').textContent=reason+' '+t('scoreIs')+' '+score+' '+scoreWord(score);
    document.getElementById('message').style.display='block';
}

function restartGame(){
    playerCar.position.set(initPlayerX, getRoadY(initPlayerX,initPlayerZ), initPlayerZ);
    playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);
    try{ try{if(dn==='@coord'&&window.__startMode&&window.__startMode.type==='coord'&&isFinite(window.__startMode.x)&&isFinite(window.__startMode.z)&&typeof ensureVirtualDistrict==='function')ensureVirtualDistrict(window.__startMode.x,window.__startMode.z);}catch(e){} if(typeof applyDistrictSpawn==='function') applyDistrictSpawn(); }catch(e){}
    playerSpeed=0; steering=0;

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
            p0.car.position.set(tx, getRoadY(tx,tz), tz);
            const pr=policeProjectToRoad(tx,tz); if(pr){ p0.street=pr.street; p0.s=pr.s; }
            p0.lastX=tx; p0.lastZ=tz; p0.speed=0; p0.stuckT=0;
            break;
        }
    }catch(e){}

    currentCheckpoint=0; lap=1; score=0; wanted=0; wantedMilestone=0; window.__hit10=false; try{stopCountdown();}catch(e){} updateStarsUI();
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
    document.getElementById('pause').textContent='⚙';

    updateChunkStreaming(0, true);
}

document.getElementById('pause').addEventListener('click',()=>{
    if(gameEnded) return;
    paused=!paused;
    document.getElementById('pause').textContent = paused?'▶':'Ⅱ';
});
document.getElementById('restart').addEventListener('click', restartGame);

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
    if((mmFrame=(mmFrame+1)%3)===0) drawMinimap();
    perfT+=dt; if(perfHold>0) perfHold-=dt;
    if(perfT>1){
        perfT=0;
        const curPR=renderer.getPixelRatio();
        const _cap=Math.min(devicePixelRatio,(typeof QCAP!=='undefined'?QCAP:1.5));
        // P4: раньше при FPS<30 сразу PR=1, а при FPS>55 сразу обратно к максимуму -> смена буфера каждую секунду-две (видимые подлагивания)
        if(fpsSmoothed<30&&curPR>0.75){ renderer.setPixelRatio(Math.max(0.75,curPR-0.25)); perfHold=25; perfT=-2; }
        else if(fpsSmoothed>57&&perfHold<=0&&curPR<_cap-0.01){ renderer.setPixelRatio(Math.min(_cap,curPR+0.25)); perfHold=25; perfT=-2; }
    }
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
function renderSpawnReport(){
    try{
        const s=JSON.parse(localStorage.getItem('cc_spawn_report')||'null');
        if(!s) return;
        const e=document.getElementById('coordErr');
        if(e){ e.style.color='#39ff6a'; e.textContent='Был старт: просили '+s.asked+' → поставили '+s.placed+' ('+s.src+')'; }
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
        let sx=NaN, sy=NaN, src='none';
        try{ if(window.__spawnXY){ sx=window.__spawnXY.x; sy=window.__spawnXY.z; src='mem'; } }catch(e){}
        try{ if(!isFinite(sx)||!isFinite(sy)){ const s=JSON.parse(localStorage.getItem('cc_spawn')||'null'); if(s){ sx=s.x; sy=s.z; src='ls'; } } }catch(e){}
        try{ if(!isFinite(sx)||!isFinite(sy)){ const rr=readSpawnInputs(); const a=parseFloat(String(rr[0]).replace(',','.')), b=parseFloat(String(rr[1]).replace(',','.')); if(isFinite(a)&&isFinite(b)){ sx=a; sy=b; src='dom'; } } }catch(e){}
        try{ slog('spawn entry: '+sx+','+sy+' via '+src); }catch(e){}
        if(!isFinite(sx)||!isFinite(sy)){
            const ex=document.getElementById('spawnX'), ey=document.getElementById('spawnY');
            if(!ex||!ey) return;
            sx=parseFloat(String(ex.value).replace(',','.')); sy=parseFloat(String(ey.value).replace(',','.'));
        }
        if(!isFinite(sx)||!isFinite(sy)) return;
        placePlayerAt(sx,sy); // v101: единая посадка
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
            try{ if(signNear(x,z,2.0)) return false; }catch(e){}
            return true;
        };
        let fx=tx, fz=tz;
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
        var _sy2=0; try{ _sy2=getRoadY(fx,fz); if(!isFinite(_sy2)) _sy2=0; }catch(e){ _sy2=0; } playerCar.position.set(fx, _sy2, fz);
        try{ var _T140s=(typeof window!=='undefined'&&window&&typeof window.__t==='function')?window.__t:function(k){ return k; }; var _S140s=(typeof window.__coordHalf!=='undefined'&&window.__coordHalf>0)?window.__coordHalf*2:500; showToast(spawnToastText(tx0,tz0,fx,fz,_S140s,_T140s('distStart')),'good'); }catch(e){}
        try{ window.__spawnLog=window.__spawnLog||[]; window.__spawnLog.push('spawn '+Math.round(fx)+','+Math.round(fz)); if(window.__spawnLog.length>20) window.__spawnLog.shift(); }catch(e){} // v96
        try{ localStorage.setItem('cc_spawn_report',JSON.stringify({asked:[Math.round(tx0),Math.round(tz0)],placed:[Math.round(fx),Math.round(fz)],src:'place'})); }catch(e){}
        try{ localStorage.setItem('cc_spawn',JSON.stringify({x:Math.round(fx),z:Math.round(fz)})); }catch(e){}
        try{ window.__spawnXY={x:fx,z:fz}; }catch(e){}
        try{ playerCar.rotation.y=0; }catch(e){}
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
    renderer.render(scene,camera);
}
window.__startGame=function(){
    const sp=document.getElementById('splash'); if(sp) sp.style.display='none';
    try{
        let dn=null; try{var _mm=window.__startMode||null;if(_mm&&_mm.type==='district'&&_mm.district)dn=_mm.district;else if(_mm&&_mm.type==='coord')dn='@coord';else if(_mm&&_mm.type==='all')dn=null;else dn=(typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district');}catch(e){ try{dn=localStorage.getItem('cc_district');}catch(e2){} }
        if(dn&&typeof buildCheckpointRoute==='function'){
            try{if(dn==='@coord'&&window.__startMode&&window.__startMode.type==='coord'&&isFinite(window.__startMode.x)&&isFinite(window.__startMode.z)&&typeof ensureVirtualDistrict==='function')ensureVirtualDistrict(window.__startMode.x,window.__startMode.z);}catch(e){} if(typeof applyDistrictSpawn==='function') applyDistrictSpawn();
            CHECKPOINT_ROUTE=buildCheckpointRoute();
            for(const cp of checkpoints){ scene.remove(cp); }
            checkpoints.length=0; currentCheckpoint=0; lap=1; score=0;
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
    const b=BONUS[code];
    if(!b){ showToast(t('badCode'),'bad'); return; }
    if(SAVE.inv.codes.includes(code)){ showToast(t('badCode'),'bad'); return; }
    SAVE.inv.codes.push(code);
    if(b.skin&&!SAVE.inv.skins.includes(b.skin)){ SAVE.inv.skins.push(b.skin); applySkin(b.skin); showToast(t('newSkin')+t('skin_'+b.skin),'good'); }
    if(b.turbo){ SAVE.inv.turbo=true; P_FWDMAX=78; showToast('TURBO','good'); }
    if(b.ghost){ SAVE.inv.ghost=true; window.__ghost=1; showToast('GHOST','good'); }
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
    const models=['old'].concat(Object.keys(MODELS.cars).filter(n=>n!=='heliLow'&&n!=='boatLow'&&n!=='shipLow')/*v104*/); // v102: вертолет в ангаре
    for(const mn of models){
        const b=document.createElement('button');
        b.style.cssText='margin:0 4px 6px 0;padding:4px;border-radius:8px;border:2px solid '+(SAVE.inv.curCar===mn?'#ffd34d':'#555')+';background:#1d232a;color:#f2f2f2;cursor:pointer;display:inline-flex;flex-direction:column;align-items:center;';
        const cv=document.createElement('canvas'); cv.width=64; cv.height=44;
        drawCarThumb(cv,mn);
        b.appendChild(cv);
        const lb=document.createElement('div');
        lb.textContent=(mn==='old'?'Old':mn);
        lb.style.cssText='font-size:10px;margin-top:2px;';
        b.appendChild(lb);
        b.addEventListener('click',()=>{ SAVE.inv.curCar=mn; writeSave(); rebuildPlayerMesh(); try{if((mn==='boat'||mn==='ship')&&typeof portTeleport==='function'){portTeleport();}}catch(e){} renderGarage();/*v104*/ });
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
function carGeos(name){
    if(carGeoCache[name]) return carGeoCache[name];
    const c=MODELS.cars[name];
    const pg=new THREE.BufferGeometry();
    pg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(c.paint),3));
    pg.computeVertexNormals();
    const dg=new THREE.BufferGeometry();
    dg.setAttribute('position',new THREE.Float32BufferAttribute(b64F32(c.dark),3));
    const _dc=b64F32(c.darkCol||c.darkColU);const _dp=b64F32(c.dark);dg.setAttribute('position',new THREE.Float32BufferAttribute(_dp,3));let _col=_dc;if(c.darkColU&&_dc.length<9){_col=new Float32Array((_dp.length/3)*3);for(let _i=0;_i<_col.length;_i+=3){_col[_i]=_dc[0];_col[_i+1]=_dc[1];_col[_i+2]=_dc[2];}}dg.setAttribute('color',new THREE.Float32BufferAttribute(_col,3));/*v104*/
    dg.computeVertexNormals();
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
    pm.userData.detail=true; dm.userData.detail=true;
    return [pm,dm];
}
function isBodyMesh(o){ return o.isMesh&&(o.geometry===carBodyGeo||o.geometry===carDarkGeo||(o.userData&&o.userData.detail)); }
function swapCarVisual(group,useDetail,modelName,paintHex){
    try{
        for(const ch of [...group.children]){ if(isBodyMesh(ch)) group.remove(ch); }
        if(modelName==='heli'&&!useDetail&&MODELS.cars.heliLow) modelName='heliLow';if(modelName==='boat'&&!useDetail&&MODELS.cars.boatLow) modelName='boatLow';if(modelName==='ship'&&!useDetail&&MODELS.cars.shipLow) modelName='shipLow';/*v104*/ // v102: упрощенный вертолет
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
        const _mc=(SAVE.inv.curCar&&SAVE.inv.curCar!=='old')?SAVE.inv.curCar:'coupe';
        const useD=detailedModels&&MODELS.cars[_mc];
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
        const tIM=new THREE.InstancedMesh(tg.trunk,trunkMatShared,arr.length);
        const lIM=new THREE.InstancedMesh(tg.leaf,crownMatShared,arr.length*4);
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
window.__startGame=function(){ try{audioInit();}catch(e){}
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
    }catch(e){} try{hideSettings();}catch(e){} try{window.__hit10=false; stopCountdown();}catch(e){} try{statDistrict();}catch(e){} _sg0(); try{var _gd=null;try{_gd=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district')));}catch(e){}if(!(_gd&&_gd!=='@coord')&&typeof applyCoordSpawn==='function')applyCoordSpawn();}catch(e){} paused=false; try{ setTimeout(function(){ try{var _gd=null;try{_gd=(window.__startMode&&window.__startMode.type==='district'&&window.__startMode.district)?window.__startMode.district:((window.__startMode&&window.__startMode.type==='coord')?'@coord':((typeof window.__selDistrict!=='undefined'&&window.__selDistrict!==undefined)?window.__selDistrict:localStorage.getItem('cc_district')));}catch(e){}if(!(_gd&&_gd!=='@coord')&&typeof applyCoordSpawn==='function')applyCoordSpawn();}catch(e){} },600); }catch(e){} /*v100*/
    try{__spawnVerify();}catch(e){}
    try{writeSave();}catch(e){} }; /*v94*/

// ================= stats & achievements =================
function statTick(dt){
    if(paused||gameEnded) return;
    if(__cdOn){
        if(wanted<10){ stopCountdown(); }
        else { __cdLeft-=dt;
            try{ const el=document.getElementById('countdown'); if(el&&el.style.display!=='none'){ const s=Math.ceil(__cdLeft); if(el.textContent!=String(s)) el.textContent=String(s); } }catch(e){}
            if(__cdLeft<=0){ stopCountdown(); gameOver(t('license')); return; }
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
 {id:'cp1',st:'cp',tg:1,skin:'red',nm:{uk:'Перша мітка',en:'First mark',ru:'Первая метка'},ds:{uk:'Візьми перший чекпоінт',en:'Take the first checkpoint',ru:'Возьми первый чекпоинт'}},
 {id:'cp25',st:'cp',tg:25,nm:{uk:"Кур'єр",en:'Courier',ru:'Курьер'},ds:{uk:'25 чекпоінтів',en:'25 checkpoints',ru:'25 чекпоинтов'}},
 {id:'cp100',st:'cp',tg:100,nm:{uk:'Легенда доставки',en:'Delivery legend',ru:'Легенда доставки'},ds:{uk:'100 чекпоінтів',en:'100 checkpoints',ru:'100 чекпоинтов'}},
 {id:'lap1',st:'laps',tg:1,nm:{uk:'Перше коло',en:'First lap',ru:'Первый круг'},ds:{uk:'Заверши коло',en:'Finish a lap',ru:'Заверши круг'}},
 {id:'lap3',st:'laps',tg:3,nm:{uk:'Кільцевий',en:'Racer',ru:'Кольцевой'},ds:{uk:'3 кола',en:'3 laps',ru:'3 круга'}},
 {id:'speed200',st:'top',tg:55.6,nm:{uk:'200 км/год',en:'200 km/h',ru:'200 км/ч'},ds:{uk:'Розженись до 200',en:'Hit 200 km/h',ru:'Разгонись до 200'}},
 {id:'dist50',st:'dist',tg:50000,skin:'chrome',nm:{uk:'Марафон',en:'Marathon',ru:'Марафон'},ds:{uk:'Проїдь 50 км',en:'Drive 50 km',ru:'Проедь 50 км'}},
 {id:'stars10',st:'maxW',tg:10,nm:{uk:'Гроза міста',en:'Most Wanted',ru:'Гроза города'},ds:{uk:'10 зірок розшуку',en:'10 wanted stars',ru:'10 звёзд розыска'}},
 {id:'survivor',st:'esc10',tg:1,skin:'black',nm:{uk:'Невидимка',en:'Ghost',ru:'Невидимка'},ds:{uk:'Скинь погоню з 10 зірок до нуля',en:'Drop pursuit from 10 stars to zero',ru:'Сбрось погоню с 10 звёзд до нуля'}},
 {id:'explorer',st:'distr',tg:4,skin:'gold',nm:{uk:'Дослідник',en:'Explorer',ru:'Исследователь'},ds:{uk:'Стартуй в усіх районах',en:'Start in every district',ru:'Стартуй во всех районах'}},
 {id:'veteran',st:'time',tg:1800,nm:{uk:'Ветеран',en:'Veteran',ru:'Ветеран'},ds:{uk:'30 хвилин за кермом',en:'30 minutes driving',ru:'30 минут за рулём'}},
 {id:'scorer',st:'best',tg:8000,nm:{uk:'Рекордсмен',en:'Record',ru:'Рекордсмен'},ds:{uk:'Рахунок 8000 за заїзд',en:'Score 8000 in a run',ru:'Счёт 8000 за заезд'}}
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
        '<div style="height:8px;background:#222;border-radius:4px;margin-top:3px;"><div style="height:100%;width:'+pc+'%;border-radius:4px;background:linear-gradient(90deg,#2b5eff,#39ff6a);"></div></div></div>';
    }
    el.innerHTML=h;
}
function exportSave(){
    try{
        const blob=new Blob([JSON.stringify(SAVE)],{type:'application/json'});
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
            if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; try{ensureModeStats();}catch(e){} applyAll(); writeSave(); showToast(t('ready'),'good'); }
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
SAVE.settings.lang='uk';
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
const SAVE_KEY='carChaseSaveV1';
let SAVE=null;
function saveDef(){ return {settings:{music:70,sfx:80,siren:70,engine:70,crash:80,quality:(PERF_LOW?1:3),lang:'uk',cam:0,hint:'easy',musicOn:true,sfxOn:true},stats:{dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,distr:[]},ach:{},inv:{skins:['blue'],codes:[],curCar:'old',turbo:false,ghost:false,cur:'blue'}}; }
function loadSave(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; if(!SAVE.inv.skins.includes('blue'))SAVE.inv.skins.unshift('blue');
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
function writeSave(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} }
let saveT=0;
function saveTick(dt){ saveT+=dt; if(saveT>10){ saveT=0; writeSave(); } }
let P_FWDMAX=60;
let camMode=0;
let QCAP=1.5;

// ================= LANG =================
const LANG={
uk:{settings:'Налаштування',music:'Музика',sfx:'Звуки',quality:'Якість графіки',qLow:'Низька',qMed:'Середня',qHigh:'Висока',qUltra:'Ультра',camera:'Камера',chase:'Ззаду',cockpit:'Від водія',camMid:'Ближче',lang:'Мова гри',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активувати',badCode:'Невірний код',coordBad:'Координати поза картою: ',garage:'Гараж',model:'Модель',color:'Колір',resume:'До гри',exit:'Вийти',export:'Зберегти',import:'Завантажити',achT:'Досягнення',speed:'Швидкість',kmh:'км/год',score:'Очки',cp:'Чекпоінт',lap:'Коло',police:'Поліція',m:' м',here:'ви тут',scoreIs:'Рахунок:',gameover:'Гру закінчено',license:'Позбавлення прав водія',retry:'Ще раз',loading:'Завантаження…',ready:'Готово! Можна грати',play:'Грати',distStart:'Район старту',allCity:'Вся Одеса',starPlus:'Увага! +1 зірка розшуку.',starMinus:'-1 зірка розшуку.',help:'W/S — газ/гальма, A/D — кермо.<br>Збирай чекпоїнти. Не лови зірок. Тікай від поліції.',tagline:'погоня • розшук • чекпоїнти',fsHint:'Натисни ESC, щоб вийти з повноекранного режиму',bonus500:'Бонус +500 за серію!',newSkin:'Нова машинка: ',achUnlock:'Досягнення: ',skin_blue:'Синя',skin_red:'Червона',skin_gold:'Золота',skin_black:'Чорна',skin_chrome:'Хром'},
en:{settings:'Settings',music:'Music',sfx:'Sounds',quality:'Graphics',qLow:'Low',qMed:'Medium',qHigh:'High',qUltra:'Ultra',camera:'Camera',chase:'Chase',cockpit:'Driver',camMid:'Near',lang:'Language',bonus:'Bonus code',bonusPh:'Enter code…',redeem:'Redeem',badCode:'Wrong code',coordBad:'Coords out of map: ',garage:'Garage',model:'Model',color:'Color',resume:'Resume',exit:'Exit',export:'Save',import:'Load',achT:'Achievements',speed:'Speed',kmh:'km/h',score:'Score',cp:'Checkpoint',lap:'Lap',police:'Police',m:' m',here:'here',scoreIs:'Score:',gameover:'Game over',license:'License revoked',retry:'Retry',loading:'Loading…',ready:'Ready! Go play',play:'Play',distStart:'Start district',allCity:'Whole Odesa',starPlus:'Wanted! +1 star.',starMinus:'-1 wanted star.',help:'W/S — gas/brake, A/D — steering.<br>Collect checkpoints. Don\u2019t catch stars. Escape police.',tagline:'chase • wanted • checkpoints',fsHint:'Press ESC to exit fullscreen',bonus500:'Streak bonus +500!',newSkin:'New car: ',achUnlock:'Achievement: ',skin_blue:'Blue',skin_red:'Red',skin_gold:'Gold',skin_black:'Black',skin_chrome:'Chrome'},
ru:{settings:'Настройки',music:'Музыка',sfx:'Звуки',quality:'Графика',qLow:'Низкая',qMed:'Средняя',qHigh:'Высокая',qUltra:'Ультра',camera:'Камера',chase:'Сзади',cockpit:'От водителя',camMid:'Ближе',lang:'Язык игры',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активировать',badCode:'Неверный код',coordBad:'Координаты вне карты: ',garage:'Гараж',model:'Модель',color:'Цвет',resume:'В игру',exit:'Выйти',export:'Сохранить',import:'Загрузить',achT:'Достижения',speed:'Скорость',kmh:'км/ч',score:'Очки',cp:'Чекпоинт',lap:'Круг',police:'Полиция',m:' м',here:'вы тут',scoreIs:'Счёт:',gameover:'Игра окончена',license:'Лишение прав',retry:'Ещё раз',loading:'Загрузка…',ready:'Готово! Можно играть',play:'Играть',distStart:'Район старта',allCity:'Вся Одесса',starPlus:'Внимание! +1 звезда розыска.',starMinus:'-1 звезда розыска.',help:'W/S — газ/тормоз, A/D — руль.<br>Собирай чекпоинты. Не лови звёзд. Уходи от полиции.',tagline:'погоня • розыск • чекпоинты',fsHint:'Нажми ESC, чтобы выйти из полноэкранного режима',bonus500:'Бонус +500 за серию!',newSkin:'Новая машинка: ',achUnlock:'Достижение: ',skin_blue:'Синяя',skin_red:'Красная',skin_gold:'Золотая',skin_black:'Чёрная',skin_chrome:'Хром',},
fr:{settings:'Paramètres',music:'Musique',sfx:'Interface',siren:'Sirène',engine:'Moteur',crash:'Collisions',quality:'Graphismes',qLow:'Basse',qMed:'Moyenne',qHigh:'Haute',qUltra:'Ultra',camera:'Caméra',chase:'Arrière',cockpit:'Conducteur',camMid:'Proche',lang:'Langue',bonus:'Code bonus',bonusPh:'Code…',redeem:'Valider',badCode:'Code invalide',coordBad:'Coordonnées hors carte : ',garage:'Garage',model:'Modèle',color:'Couleur',resume:'Reprendre',exit:'Quitter',export:'Enregistrer',import:'Charger',achT:'Exploits',speed:'Vitesse',kmh:'km/h',score:'Score',cp:'Checkpoint',lap:'Tour',police:'Police',m:' m',here:'ici',scoreIs:'Score :',gameover:'Partie terminée',retry:'Rejouer',loading:'Chargement…',ready:'Prêt ! Jouez',play:'Jouer',distStart:'District de départ',allCity:'Tout Odessa',starPlus:'Recherché ! +1 étoile.',starMinus:'-1 étoile.',help:'W/S — gaz/frein, A/D — direction.<br>Ramasse les checkpoints. Ne prends pas d\u2019étoiles. Échappe à la police.',tagline:'poursuite • recherche • checkpoints',fsHint:'ESC pour quitter le plein écran',bonus500:'Bonus série +500 !',newSkin:'Nouvelle voiture : ',achUnlock:'Exploit : ',license:'Permis retiré',skin_blue:'Bleue',skin_red:'Rouge',skin_gold:'Dorée',skin_black:'Noire',skin_chrome:'Chrome'},
de:{settings:'Einstellungen',music:'Musik',sfx:'Interface',siren:'Sirene',engine:'Motor',crash:'Kollisionen',quality:'Grafik',qLow:'Niedrig',qMed:'Mittel',qHigh:'Hoch',qUltra:'Ultra',camera:'Kamera',chase:'Hinten',cockpit:'Fahrer',camMid:'Näher',lang:'Sprache',bonus:'Bonuscode',bonusPh:'Code…',redeem:'Einlösen',badCode:'Falscher Code',coordBad:'Koordinaten außerhalb der Karte: ',garage:'Garage',model:'Modell',color:'Farbe',resume:'Weiter',exit:'Beenden',export:'Speichern',import:'Laden',achT:'Erfolge',speed:'Tempo',kmh:'km/h',score:'Punkte',cp:'Checkpoint',lap:'Runde',police:'Polizei',m:' m',here:'hier',scoreIs:'Punkte:',gameover:'Spiel vorbei',retry:'Nochmal',loading:'Laden…',ready:'Fertig! Los',play:'Spielen',distStart:'Startbezirk',allCity:'Ganz Odessa',starPlus:'Gesucht! +1 Stern.',starMinus:'-1 Stern.',help:'W/S — Gas/Bremse, A/D — Lenkung.<br>Sammle Checkpoints. Fange keine Sterne. Flüchte vor der Polizei.',tagline:'Verfolgung • Fahndung • Checkpoints',fsHint:'ESC für Vollbild beenden',bonus500:'Serienbonus +500!',newSkin:'Neues Auto: ',achUnlock:'Erfolg: ',license:'Führerschein weg',skin_blue:'Blau',skin_red:'Rot',skin_gold:'Gold',skin_black:'Schwarz',skin_chrome:'Chrom'},
es:{settings:'Ajustes',music:'Música',sfx:'Interfaz',siren:'Sirena',engine:'Motor',crash:'Choques',quality:'Gráficos',qLow:'Baja',qMed:'Media',qHigh:'Alta',qUltra:'Ultra',camera:'Cámara',chase:'Trasera',cockpit:'Conductor',camMid:'Cerca',lang:'Idioma',bonus:'Código',bonusPh:'Código…',redeem:'Canjear',badCode:'Código inválido',coordBad:'Coordenadas fuera del mapa: ',garage:'Garaje',model:'Modelo',color:'Color',resume:'Seguir',exit:'Salir',export:'Guardar',import:'Cargar',achT:'Logros',speed:'Velocidad',kmh:'km/h',score:'Puntos',cp:'Control',lap:'Vuelta',police:'Policía',m:' m',here:'aquí',scoreIs:'Puntos:',gameover:'Fin del juego',retry:'Otra vez',loading:'Cargando…',ready:'¡Listo! Juega',play:'Jugar',distStart:'Distrito inicial',allCity:'Toda Odesa',starPlus:'¡Buscado! +1 estrella.',starMinus:'-1 estrella.',help:'W/S — gas/freno, A/D — dirección.<br>Recoge checkpoints. No atrapes estrellas. Escapa de la policía.',tagline:'persecución • búsqueda • controles',fsHint:'ESC para salir de pantalla completa',bonus500:'¡Bonus +500!',newSkin:'Coche nuevo: ',achUnlock:'Logro: ',license:'Sin carnet',skin_blue:'Azul',skin_red:'Rojo',skin_gold:'Dorado',skin_black:'Negro',skin_chrome:'Cromo'},
it:{settings:'Impostazioni',music:'Musica',sfx:'Interfaccia',siren:'Sirena',engine:'Motore',crash:'Urti',quality:'Grafica',qLow:'Bassa',qMed:'Media',qHigh:'Alta',qUltra:'Ultra',camera:'Telecamera',chase:'Posteriore',cockpit:'Guidatore',camMid:'Vicino',lang:'Lingua',bonus:'Codice',bonusPh:'Codice…',redeem:'Riscatta',badCode:'Codice errato',coordBad:'Coordinate fuori mappa: ',garage:'Garage',model:'Modello',color:'Colore',resume:'Riprendi',exit:'Esci',export:'Salva',import:'Carica',achT:'Obiettivi',speed:'Velocità',kmh:'km/h',score:'Punti',cp:'Checkpoint',lap:'Giro',police:'Polizia',m:' m',here:'qui',scoreIs:'Punti:',gameover:'Fine gioco',retry:'Riprova',loading:'Caricamento…',ready:'Pronto! Gioca',play:'Gioca',distStart:'Quartiere iniziale',allCity:'Tutta Odessa',starPlus:'Ricercato! +1 stella.',starMinus:'-1 stella.',help:'W/S — gas/freno, A/D — sterzo.<br>Raccogli i checkpoint. Non prendere stelle. Scappa dalla polizia.',tagline:'inseguimento • ricerca • checkpoint',fsHint:'ESC per uscire a tutto schermo',bonus500:'Bonus +500!',newSkin:'Nuova auto: ',achUnlock:'Obiettivo: ',license:'Patente ritirata',skin_blue:'Blu',skin_red:'Rossa',skin_gold:'Dorata',skin_black:'Nera',skin_chrome:'Cromo'},
zh:{settings:'设置',music:'音乐',sfx:'界面',siren:'警笛',engine:'引擎',crash:'碰撞',quality:'画质',qLow:'低',qMed:'中',qHigh:'高',qUltra:'超高',camera:'相机',chase:'车尾',cockpit:'驾驶位',camMid:'近景',lang:'语言',bonus:'礼包码',bonusPh:'输入代码…',redeem:'兑换',badCode:'代码错误',coordBad:'坐标超出地图范围：',garage:'车库',model:'车型',color:'颜色',resume:'继续',exit:'退出',export:'保存',import:'读档',achT:'成就',speed:'速度',kmh:'公里/小时',score:'分数',cp:'检查点',lap:'圈',police:'警察',m:' 米',here:'这里',scoreIs:'分数：',gameover:'游戏结束',retry:'重来',loading:'加载中…',ready:'就绪！开始',play:'开始游戏',distStart:'起始区域',allCity:'整个敖德萨',starPlus:'通缉！+1 星。',starMinus:'-1 星。',help:'W/S — 油门/刹车，A/D — 方向。<br>收集检查点。别碰星星。躲避警察。',tagline:'追逐 • 通缉 • 检查点',fsHint:'按 ESC 退出全屏',bonus500:'连击奖励 +500！',newSkin:'新车：',achUnlock:'成就：',license:'吊销驾照',skin_blue:'蓝色',skin_red:'红色',skin_gold:'金色',skin_black:'黑色',skin_chrome:'铬色'},
ja:{settings:'設定',music:'音楽',sfx:'UI',siren:'サイレン',engine:'エンジン',crash:'衝突',quality:'画質',qLow:'低',qMed:'中',qHigh:'高',qUltra:'最高',camera:'カメラ',chase:'後方',cockpit:'運転席',camMid:'近景',lang:'言語',bonus:'ボーナスコード',bonusPh:'コード…',redeem:'交換',badCode:'コード無効',coordBad:'座標がマップ範囲外です：',garage:'ガレージ',model:'車種',color:'カラー',resume:'続ける',exit:'終了',export:'保存',import:'読込',achT:'実績',speed:'速度',kmh:'km/h',score:'スコア',cp:'チェックポイント',lap:'ラップ',police:'警察',m:' m',here:'ここ',scoreIs:'スコア：',gameover:'ゲームオーバー',retry:'リトライ',loading:'読込中…',ready:'準備OK！',play:'プレイ',distStart:'開始地区',allCity:'オデーサ全域',starPlus:'指名手配！+1。',starMinus:'-1。',help:'W/S — アクセル/ブレーキ、A/D — ハンドル。<br>チェックポイントを集めて、星を取らずに警察から逃げよう。',tagline:'追跡 • 指名手配 • チェックポイント',fsHint:'ESCで全画面終了',bonus500:'連続ボーナス+500！',newSkin:'新車：',achUnlock:'実績：',license:'免停',skin_blue:'青',skin_red:'赤',skin_gold:'金',skin_black:'黒',skin_chrome:'クローム'},
ar:{settings:'الإعدادات',music:'الموسيقى',sfx:'الواجهة',siren:'صفارة',engine:'محرك',crash:'اصطدامات',quality:'جرافيك',qLow:'منخفضة',qMed:'متوسطة',qHigh:'عالية',qUltra:'فائقة',camera:'كاميرا',chase:'خلفية',cockpit:'سائق',camMid:'قريب',lang:'اللغة',bonus:'كود',bonusPh:'أدخل الكود…',redeem:'تفعيل',badCode:'كود خاطئ',coordBad:'الإحداثيات خارج الخريطة: ',garage:'مرآب',model:'موديل',color:'لون',resume:'استئناف',exit:'خروج',export:'حفظ',import:'تحميل',achT:'إنجازات',speed:'سرعة',kmh:'كم/س',score:'نقاط',cp:'نقطة تفتيش',lap:'لفة',police:'شرطة',m:' م',here:'هنا',scoreIs:'النقاط:',gameover:'انتهت اللعبة',retry:'إعادة',loading:'جارٍ التحميل…',ready:'جاهز! العب',play:'العب',distStart:'منطقة البداية',allCity:'أوديسا كلها',starPlus:'مطلوب! +1 نجمة.',starMinus:'-1 نجمة.',help:'W/S — وقود/فرامل، A/D — توجيه.<br>اجمع نقاط التفتيش. لا تلتقط النجوم. اهرب من الشرطة.',tagline:'مطاردة • مطلوب • نقاط تفتيش',fsHint:'ESC للخروج من ملء الشاشة',bonus500:'مكافأة +500!',newSkin:'سيارة جديدة: ',achUnlock:'إنجاز: ',license:'سحب الرخصة',skin_blue:'أزرق',skin_red:'أحمر',skin_gold:'ذهبي',skin_black:'أسود',skin_chrome:'كروم'},
hi:{settings:'सेटिंग्स',music:'संगीत',sfx:'इंटरफ़ेस',siren:'सायरन',engine:'इंजन',crash:'टक्कर',quality:'ग्राफ़िक्स',qLow:'निम्न',qMed:'मध्यम',qHigh:'उच्च',qUltra:'अल्ट्रा',camera:'कैमरा',chase:'पीछे',cockpit:'ड्राइवर',camMid:'नज़दीक',lang:'भाषा',bonus:'बोनस कोड',bonusPh:'कोड…',redeem:'रिडीम',badCode:'गलत कोड',coordBad:'निर्देशांक मानचित्र से बाहर हैं: ',garage:'गैराज',model:'मॉडल',color:'रंग',resume:'जारी रखें',exit:'बाहर निकलें',export:'सहेजें',import:'लोड',achT:'उपलब्धियां',speed:'गति',kmh:'किमी/घं',score:'स्कोर',cp:'चेकपॉइंट',lap:'लैप',police:'पुलिस',m:' मी',here:'यहाँ',scoreIs:'स्कोर:',gameover:'खेल खत्म',retry:'दोबारा',loading:'लोड हो रहा…',ready:'तैयार! खेलें',play:'खेलें',distStart:'शुरुआती जिला',allCity:'पूरा ओडेसा',starPlus:'वांछित! +1 स्टार.',starMinus:'-1 स्टार.',help:'W/S — गैस/ब्रेक, A/D — स्टीयरिंग।<br>चेकपॉइंट लें। स्टार न लें। पुलिस से बचें।',tagline:'पीछा • वांछित • चेकपॉइंट',fsHint:'फ़ुलस्क्रीन से ESC दबाकर निकलें',bonus500:'बोनस +500!',newSkin:'नई गाड़ी: ',achUnlock:'उपलब्धि: ',license:'लाइसेंस रद्द',skin_blue:'नीली',skin_red:'लाल',skin_gold:'सुनहरी',skin_black:'काली',skin_chrome:'क्रोम',},
};
// ===== v50: extra i18n keys + Result wording =====
try{
const LX={
uk:{gas:'газ',brake:'гальма',steer:'кермо',scoreIs:'Результат:',easyName:'Низька',hardName:'Висока',modeLabel:'Складність',diffTitle:'Різниця складності',diffText:'Низька: чекпоінт підсвічується на мінікарті та променем у небі, видно відстань і точну адресу з номером будинку. Висока: на мінікарті підсвітки немає, у грі лише кільце на землі без променя, відстань не показується — тільки адреса з номером будинку. Статистика ведеться окремо для кожного рівня.',helpBtn:'Допомога',helpTitle:'Допомога',helpText:'Керування: W/S або стрілки — газ/гальмо, A/D — кермо, C — камера, ESC — пауза/налаштування. Мета: збирай чекпоінти по порядку, уникай поліції та зіткнень. Зірки розшуку ростуть за порушення. Налаштування: музика, звуки, якість графіки, камера, мова, складність підсвітки чекпоінта, гараж (модель/колір), бонус-коди, збереження. Адреса чекпоінта завжди містить вулицю та найближчий номер будинку.',fbTitle:"Зворотний зв'язок",fbPh:'Опиши помилку або ідею…',sendBtn:'Надіслати',sentOk:'Дякуємо! Відгук збережено.'},
en:{gas:'gas',brake:'brake',steer:'steering',scoreIs:'Result:',easyName:'Low',hardName:'High',modeLabel:'Difficulty',diffTitle:'Difficulty difference',diffText:'Low: checkpoint is highlighted on the minimap and with a sky beam, distance and exact address with house number are shown. High: no minimap highlight, only a ground ring without sky beam, no distance — only the address with house number. Stats are kept separately per level.',helpBtn:'Help',helpTitle:'Help',helpText:'Controls: W/S or arrows — gas/brake, A/D — steering, C — camera, ESC — pause/settings. Goal: collect checkpoints in order, avoid police and crashes. Wanted stars grow on violations. Settings: music, sounds, graphics quality, camera, language, checkpoint hint difficulty, garage (model/color), bonus codes, save slots. Checkpoint address always includes street and nearest house number.',fbTitle:'Feedback',fbPh:'Describe a bug or idea…',sendBtn:'Send',sentOk:'Thanks! Feedback saved.'},
ru:{gas:'газ',brake:'тормоз',steer:'руль',scoreIs:'Результат:',easyName:'Низкая',hardName:'Высокая',modeLabel:'Сложность',diffTitle:'Разница сложности',diffText:'Низкая: чекпоинт подсвечивается на миникарте и лучом в небо, видны расстояние и точный адрес с номером дома. Высокая: подсветки на миникарте нет, в игре только кольцо на земле без луча, расстояние не показывается — только адрес с номером дома. Статистика ведётся отдельно для каждого уровня.',helpBtn:'Помощь',helpTitle:'Помощь',helpText:'Управление: W/S или стрелки — газ/тормоз, A/D — руль, C — камера, ESC — пауза/настройки. Цель: собирай чекпоинты по порядку, избегай полиции и столкновений. Звёзды розыска растут за нарушения. Настройки: музыка, звуки, качество графики, камера, язык, сложность подсветки чекпоинта, гараж (модель/цвет), бонус-коды, сохранения. Адрес чекпоинта всегда содержит улицу и ближайший номер дома.',fbTitle:'Обратная связь',fbPh:'Опиши ошибку или идею…',sendBtn:'Отправить',sentOk:'Спасибо! Отзыв сохранён.'},
fr:{gas:'gaz',brake:'frein',steer:'direction',scoreIs:'Résultat :',easyName:'Basse',hardName:'Haute',modeLabel:'Difficulté',diffTitle:'Différence de difficulté',diffText:'Basse : checkpoint sur la mini-carte et faisceau dans le ciel, distance et adresse avec numéro affichées. Haute : pas de surlignage mini-carte, seulement un anneau au sol sans faisceau, pas de distance — adresse avec numéro uniquement. Stats séparées par niveau.',helpBtn:'Aide',helpTitle:'Aide',helpText:'Contrôles : W/S — gaz/frein, A/D — direction, C — caméra, ESC — pause. But : collecter les checkpoints, éviter la police. Adresse du checkpoint : rue + numéro le plus proche.',fbTitle:'Retour',fbPh:'Décris un bug ou une idée…',sendBtn:'Envoyer',sentOk:'Merci ! Avis enregistré.'},
de:{gas:'Gas',brake:'Bremse',steer:'Lenkung',scoreIs:'Ergebnis:',easyName:'Niedrig',hardName:'Hoch',modeLabel:'Schwierigkeit',diffTitle:'Unterschied',diffText:'Niedrig: Checkpoint auf Minimap und Himmelsstrahl, Distanz und Adresse mit Hausnummer. Hoch: keine Minimap-Markierung, nur Bodenring ohne Strahl, keine Distanz — nur Adresse mit Hausnummer. Statistik getrennt pro Stufe.',helpBtn:'Hilfe',helpTitle:'Hilfe',helpText:'Steuerung: W/S — Gas/Bremse, A/D — Lenkung, C — Kamera, ESC — Pause. Ziel: Checkpoints sammeln, Polizei meiden. Checkpoint-Adresse: Straße + nächste Hausnummer.',fbTitle:'Feedback',fbPh:'Fehler oder Idee beschreiben…',sendBtn:'Senden',sentOk:'Danke! Gespeichert.'},
es:{gas:'gas',brake:'freno',steer:'dirección',scoreIs:'Resultado:',easyName:'Baja',hardName:'Alta',modeLabel:'Dificultad',diffTitle:'Diferencia',diffText:'Baja: checkpoint en minimapa y haz al cielo, distancia y dirección con número. Alta: sin marca en minimapa, solo anillo en el suelo sin haz, sin distancia — solo dirección con número. Estadísticas separadas.',helpBtn:'Ayuda',helpTitle:'Ayuda',helpText:'Controles: W/S — gas/freno, A/D — dirección, C — cámara, ESC — pausa. Objetivo: recoge checkpoints, evita la policía. Dirección: calle + número más cercano.',fbTitle:'Contacto',fbPh:'Describe un error o idea…',sendBtn:'Enviar',sentOk:'¡Gracias! Guardado.'},
it:{gas:'gas',brake:'freno',steer:'sterzo',scoreIs:'Risultato:',easyName:'Bassa',hardName:'Alta',modeLabel:'Difficoltà',diffTitle:'Differenza',diffText:'Bassa: checkpoint su minimappa e raggio in cielo, distanza e indirizzo con numero. Alta: nessun marker su minimappa, solo anello a terra senza raggio, nessuna distanza — solo indirizzo con numero. Statistiche separate.',helpBtn:'Aiuto',helpTitle:'Aiuto',helpText:'Comandi: W/S — gas/freno, A/D — sterzo, C — camera, ESC — pausa. Obiettivo: raccogli i checkpoint, evita la polizia. Indirizzo: via + numero più vicino.',fbTitle:'Feedback',fbPh:'Descrivi un bug o idea…',sendBtn:'Invia',sentOk:'Grazie! Salvato.'},
zh:{gas:'油门',brake:'刹车',steer:'方向',scoreIs:'成绩：',easyName:'低',hardName:'高',modeLabel:'难度',diffTitle:'难度区别',diffText:'低：在小地图和天空光柱中高亮检查点，显示距离和带门牌号的地址。高：小地图无高亮，地面只有圆环无光柱，不显示距离，只显示带门牌号的地址。两种难度分别统计。',helpBtn:'帮助',helpTitle:'帮助',helpText:'操作：W/S—油门/刹车，A/D—方向，C—相机，ESC—暂停。目标：按顺序收集检查点，避开警察。检查点地址包含街道和最近门牌号。',fbTitle:'反馈',fbPh:'描述错误或建议…',sendBtn:'发送',sentOk:'谢谢！已保存。'},
ja:{gas:'アクセル',brake:'ブレーキ',steer:'ハンドル',scoreIs:'結果：',easyName:'低',hardName:'高',modeLabel:'難易度',diffTitle:'難易度の違い',diffText:'低：ミニマップと空のビームで表示、距離と番地付き住所を表示。高：ミニマップ表示なし、地面のリングのみ（ビームなし）、距離なし、番地付き住所のみ。統計は別々に記録。',helpBtn:'ヘルプ',helpTitle:'ヘルプ',helpText:'操作：W/S—アクセル/ブレーキ、A/D—ハンドル、C—カメラ、ESC—一時停止。目標：チェックポイントを順に集め、警察を避ける。住所は通り＋最寄り番地。',fbTitle:'連絡',fbPh:'バグやアイデアを書く…',sendBtn:'送信',sentOk:'ありがとう！保存しました。'},
ar:{gas:'وقود',brake:'فرامل',steer:'توجيه',scoreIs:'النتيجة:',easyName:'منخفضة',hardName:'عالية',modeLabel:'الصعوبة',diffTitle:'فرق الصعوبة',diffText:'منخفضة: نقطة التفتيش مضيئة على الخريطة المصغرة وشعاع للسماء، مع المسافة والعنوان برقم المبنى. عالية: بدون إضاءة على الخريطة، وحلقة أرضية فقط بدون شعاع، وبدون مسافة — العنوان برقم المبنى فقط. الإحصائيات منفصلة لكل مستوى.',helpBtn:'مساعدة',helpTitle:'مساعدة',helpText:'التحكم: W/S — وقود/فرامل، A/D — توجيه، C — كاميرا، ESC — إيقاف. الهدف: اجمع نقاط التفتيش بالترتيب وتجنب الشرطة. عنوان النقطة: شارع + أقرب رقم مبنى.',fbTitle:'تواصل',fbPh:'صف خطأ أو فكرة…',sendBtn:'إرسال',sentOk:'شكرا! تم الحفظ.'},
hi:{gas:'गैस',brake:'ब्रेक',steer:'स्टीयरिंग',scoreIs:'परिणाम:',easyName:'कम',hardName:'उच्च',modeLabel:'कठिनाई',diffTitle:'अंतर',diffText:'कम: मिनीमैप पर हाइलाइट और आसमान में बीम, दूरी और मकान नंबर सहित पता। उच्च: मिनीमैप पर कोई हाइलाइट नहीं, सिर्फ ज़मीनी घेरा बिना बीम, दूरी नहीं — सिर्फ मकान नंबर सहित पता। आँकड़े अलग-अलग।',helpBtn:'सहायता',helpTitle:'सहायता',helpText:'नियंत्रण: W/S — गैस/ब्रेक, A/D — स्टीयरिंग, C — कैमरा, ESC — विराम। लक्ष्य: क्रम से चेकपॉइंट लें, पुलिस से बचें। पता: गली + निकटतम मकान नंबर।',fbTitle:'संपर्क',fbPh:'बग या विचार लिखें…',sendBtn:'भेजें',sentOk:'धन्यवाद! सहेजा गया।'}};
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
  if(L==='en'){ if(d===1&&n!==11) return 'point'; return 'points'; }
  if(L==='ru'){ if(n>10&&n<20) return 'очков'; if(d>1&&d<5) return 'очка'; if(d===1) return 'очко'; return 'очков'; }
  if(n>10&&n<20) return 'очок'; if(d>1&&d<5) return 'очки'; if(d===1) return 'очко'; return 'очок'; }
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
function audioEngine(){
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
    if(!AC||paused||gameEnded||SAVE.settings.music<=0||SAVE.settings.musicOn===false) return;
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
  set('L_speed',t('speed')); set('L_kmh',t('kmh')); set('L_score',t('score'));
  set('L_cp',t('cp')); set('L_lap',t('lap')); set('L_police',t('police'));
  set('ctrlGas',t('gas')); set('ctrlBrake',t('brake')); set('ctrlSteer',t('steer')); set('ctrlCam',t('camHint'));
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
    try{ const txs=document.querySelectorAll('#distmap text'); for(const el of txs){ const g=el.parentNode; const base=((el.dataset&&el.dataset.n)||(g&&g.dataset&&g.dataset.n)||el.textContent); el.textContent=trName(String(base).replace(/ район$/,'')); } }catch(e){}
    try{ renderSplashLangs(); }catch(e){} }catch(e){}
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
    '<div style="font-size:22px;font-weight:bold;color:#ffd34d;text-shadow:0 0 14px #ff8800;margin-bottom:12px;text-align:center;">\u2699 '+t('settings')+'</div>'+'<style>#settings button{background:linear-gradient(180deg,#ffe9a8,#f5b942);border:1px solid #ff8800;border-radius:10px;color:#3a2400;font-weight:bold;padding:6px 10px;font-size:13px;cursor:pointer;box-shadow:0 0 12px rgba(255,136,0,.55),inset 0 1px 0 #fff8;letter-spacing:.5px;}#settings button:active{transform:translateY(1px);box-shadow:none;}#settings input[type=range]{accent-color:#ff8800;}#settings #btnResume{padding:12px 26px;font-size:17px;background:linear-gradient(180deg,#ffd0c8,#f06655);border-color:#d23c28;box-shadow:0 0 16px rgba(255,60,40,.6),inset 0 1px 0 #fff8;}</style>'+'<div style="display:flex;gap:8px;flex-wrap:wrap;margin:0 0 12px 0;"><button id="btnResume">'+t('resume')+'</button><button id="btnExit">'+t('exit')+'</button><button id="btnExport">'+t('export')+'</button><button id="btnImport">'+t('import')+'</button><input id="fileImp" type="file" accept=".json" style="display:none"></div>'+
    '<div style="margin:8px 0;">'+t('music')+' <span id="vMus">'+s.music+'</span><br><div style="display:flex;gap:8px;align-items:center;"><input id="setMus" type="range" min="0" max="100" value="'+s.music+'"'+(s.musicOn===false?' disabled':'')+' style="flex:1;min-width:0;'+(s.musicOn===false?'opacity:0.35;':'')+'"><input id="setMusOn" type="checkbox"'+(s.musicOn===false?'':' checked')+' style="width:20px;height:20px;accent-color:#ff8800;flex:none;"></div></div>'+
    '<div style="margin:8px 0;">'+t('sfx')+' <span id="vSfx">'+s.sfx+'</span><br><div style="display:flex;gap:8px;align-items:center;"><input id="setSfx" type="range" min="0" max="100" value="'+s.sfx+'"'+(s.sfxOn===false?' disabled':'')+' style="flex:1;min-width:0;'+(s.sfxOn===false?'opacity:0.35;':'')+'"><input id="setSfxOn" type="checkbox"'+(s.sfxOn===false?'':' checked')+' style="width:20px;height:20px;accent-color:#ff8800;flex:none;"></div></div>'+
    '<div style="margin:8px 0;">'+t('quality')+':<br><span id="qRow"></span></div>'+
    '<div style="margin:10px 0;">'+t('camera')+': <button id="cam0">\uD83D\uDCF7 '+t('chase')+'</button> <button id="camMid">\uD83D\uDCF9 '+t('camMid')+'</button> <button id="cam1">\uD83D\uDC64 '+t('cockpit')+'</button></div>'+
    '<div style="margin:10px 0;">'+t('modeLabel')+': <button id="hintEasy"></button> <button id="hintHard"></button> <button id="hintInfo">?</button></div>'+'<div style="margin:10px 0;">'+t('lang')+':<br><div id="langRow" style="margin-top:6px;"></div></div>'+
    '<div style="margin:10px 0;">'+t('bonus')+':<br><input id="bonusIn" placeholder="'+t('bonusPh')+'" style="width:60%;padding:6px;border-radius:8px;border:1px solid #555;background:#141a22;color:#fff;"> <button id="bonusGo">'+t('redeem')+'</button></div>'+
    '<div style="margin:10px 0;">'+t('garage')+': <span id="garageRow"></span></div>'+
    ''+
    '<div style="margin:10px 0;font-size:18px;font-weight:bold;color:#ffd34d;">'+t('achT')+' ('+t(SAVE.settings.hint==='hard'?'hardName':'easyName')+')</div>'+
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
        qb.style.cssText='margin:0 4px 4px 0;padding:5px 9px;border-radius:8px;font-size:12px;cursor:pointer;border:2px solid '+(qm===qi?'#ffd34d':'#5a4f8f')+';background:'+(qm===qi?'linear-gradient(180deg,#ffe9a8,#f5b942)':'linear-gradient(180deg,#4a4f7a,#33365a)')+';color:'+(qm===qi?'#3a2400':'#f2f2f2')+';';
        qb.addEventListener('click',((v)=>()=>{ SAVE.settings.quality=v; QCAP=qcapFor(v); try{ renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(err){} try{applyQualityDetail();}catch(err){} writeSave(); buildSettings(); })(qi));
        qr.appendChild(qb);
    }
    gi('cam0').addEventListener('click',()=>{ setCam(0); buildSettings(); });
    gi('camMid').addEventListener('click',()=>{ setCam(2); buildSettings(); });
    gi('cam1').addEventListener('click',()=>{ setCam(1); buildSettings(); });
    renderLangs();
    try{
        const _he=gi('hintEasy'), _hh=gi('hintHard');
        if(_he){ _he.textContent=t('easyName'); _he.style.cssText='border:2px solid '+(SAVE.settings.hint==='hard'?'#5a4f8f':'#ffd34d'); _he.addEventListener('click',()=>{ setHintMode('easy',true); }); }
        if(_hh){ _hh.textContent=t('hardName'); _hh.style.cssText='border:2px solid '+(SAVE.settings.hint==='hard'?'#ffd34d':'#5a4f8f'); _hh.addEventListener('click',()=>{ setHintMode('hard',true); }); }
        const _hi=gi('hintInfo'); if(_hi) _hi.addEventListener('click',()=>{ showDiffInfo(); });
        const _hb=gi('btnHelp'); if(_hb) _hb.addEventListener('click',()=>{ showHelp(); });
    }catch(e){}
    gi('bonusGo').addEventListener('click',()=>{ redeemCode(gi('bonusIn').value); buildSettings(); });
    gi('btnResume').addEventListener('click',()=>{ hideSettings(); if(!gameEnded) paused=false; try{applyVolumes();}catch(e){} });
    gi('btnExit').addEventListener('click',()=>{ hideSettings(); try{restartGame();}catch(e){} try{window.__startMode={type:'all',district:null,x:0,z:0,side:500};window.__selDistrict=null;window.__spawnXY=null;localStorage.removeItem('cc_district');localStorage.removeItem('cc_spawn');document.querySelectorAll('#spawnX,#spawnY,#spawnSide').forEach(function(el){ el.value=''; });document.querySelectorAll('#distmap .dist.sel').forEach(function(x){ x.classList.remove('sel'); });}catch(e){} paused=true; const sp=document.getElementById('splash'); if(sp) sp.style.display='flex'; try{ prefillSpawn(); renderSpawnReport(); }catch(e){} try{writeSave();}catch(e){} }); /*v98*/
    gi('btnExport').addEventListener('click',()=>{ exportSave(); });
    gi('btnImport').addEventListener('click',()=>{ gi('fileImp').click(); });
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
function showHelp(){
    try{
        closeModal('helpModal');
        const d=document.createElement('div'); d.id='helpModal';
        d.style.cssText='position:fixed;inset:0;z-index:3000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.6);';
        d.innerHTML='<div style="width:min(480px,92vw);max-height:86vh;overflow-y:auto;background:#0b1018;border:1px solid #ffd34d;border-radius:14px;padding:18px;color:#f2f2f2;font-family:Arial;">'+
        '<div style="font-weight:bold;color:#ffd34d;margin-bottom:8px;font-size:18px;">'+t('helpTitle')+'</div>'+
        '<div style="font-size:13px;line-height:1.65;">'+t('helpText')+'</div>'+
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

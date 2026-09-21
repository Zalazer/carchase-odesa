
'use strict';
const __bootT0=Date.now();
function __setProgress(p,label){ const b=document.getElementById('loadbar'); if(b) b.style.width=p+'%'; const x=document.getElementById('loadtxt'); if(x) x.textContent=label+'… '+p+'%'; }
const __tick=(p,label)=>new Promise(__r=>{ __setProgress(p,label); setTimeout(__r,30); });

/*@XINLINE:osm_data*/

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
const CHECKPOINT_COUNT = 12;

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
const LOAD_RADIUS = 2;    // чанков вокруг игрока держим прогруженными
const UNLOAD_RADIUS = 3;  // гистерезис — выгружаем только за этой границей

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
    for(const seg of path.segs){
        if(d <= seg.start+seg.len+1e-6){
            const t = seg.len>0 ? (d-seg.start)/seg.len : 0;
            return {
                x: seg.x1+(seg.x2-seg.x1)*t, z: seg.z1+(seg.z2-seg.z1)*t,
                tx:(seg.x2-seg.x1)/seg.len, tz:(seg.z2-seg.z1)/seg.len
            };
        }
    }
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
const BRIDGE_RISE = 3.4; // v26: +1м запаса под мостом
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
    const t = bridge.path.total>0 ? s/bridge.path.total : 0;
    return getTerrainY(x,z) + archProfile(t)*BRIDGE_RISE + ROAD_HEIGHT_OFFSET;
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
function computeDrivingY(x, z, heading){
    for(const br of BRIDGES){
        const halfW = br.width/2+0.6;
        if(distanceToPath(br.path, x, z) < halfW){
            const s = closestS(br.path, x, z);
            const p = samplePath(br.path, s, false);
            const bridgeAngle = Math.atan2(p.tx, p.tz);
            let diff = heading - bridgeAngle;
            while(diff > Math.PI/2) diff -= Math.PI;
            while(diff < -Math.PI/2) diff += Math.PI;
            if(Math.abs(diff) < 0.9){
                return bridgeDeckYAt(br, x, z);
            }
        }
    }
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
    renderer = new THREE.WebGLRenderer({ antialias:true, powerPreference:'high-performance', logarithmicDepthBuffer:false });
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
const markMat        = new THREE.MeshBasicMaterial({ color:0xf4f4f0, polygonOffset:true, polygonOffsetFactor:-8, polygonOffsetUnits:-8 });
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
        return { street, s, p };
    }
    return null;
}
const streetNodeCache=new Map();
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
        if(!c.bridge&&d<=10) {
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
                if(hit) gaps.push({x:hit.x,z:hit.z,w:w,dx:dx,dz:dz,pi:pi});
            }
        }
        if(!gaps.length) continue;
        const ug=[];
        for(const g of gaps){
            let found=null;
            for(const hh of ug){ if(Math.hypot(g.x-hh.x,g.z-hh.z)<2.2){ found=hh; break; } }
            if(found){ found.w=Math.max(found.w,g.w); }
            else ug.push({x:g.x,z:g.z,w:g.w,dx:g.dx,dz:g.dz,pi:g.pi});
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
                        if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }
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
                    if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }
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
            if(vx*toCx+vz*toCz<0){ vx=-vx; vz=-vz; }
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
        if(Math.hypot(g.x-px,g.z-pz)>1.2) continue;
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
    const endD=Math.max(0.4, dHit-0.15);
    const n=Math.max(1,Math.round(endD/0.6));
    for(let i=0;i<n;i++){
        const d0=endD*i/n, d1=endD*(i+1)/n;
        const x0=mx+odx*d0, z0=mz+odz*d0;
        const x1=mx+odx*d1, z1=mz+odz*d1;
        if(roadClearance(x1,z1)<0.3) break;
        const y0=yWall+(getTerrainY(x0,z0)+0.06-yWall)*(d0/Math.max(endD,0.001))*0.9;
        const y1=yWall+(getTerrainY(x1,z1)+0.06-yWall)*(d1/Math.max(endD,0.001))*0.9;
        merger.add([x0+px*hw,y0,z0+pz*hw, x0-px*hw,y0,z0-pz*hw, x1+px*hw,y1,z1+pz*hw, x1-px*hw,y1,z1-pz*hw],[0,1,2,1,3,2],roadCol);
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
    const yTop=baseY+h, yBot=lowY-0.5, yArch=baseY+ARCH_H;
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
            addArchDeadWall(merger, ss.x2,ss.z2, dx,dz, hw, yF, yF+ARCH_H);
        }else{

        }
        drawGradientDriveway(merger, ss.x1,ss.z1, -dx,-dz, px,pz,hw, yF, 9);
        if(!ss.dead) drawGradientDriveway(merger, ss.x2,ss.z2, dx,dz, px,pz,hw, yF, 9);
    }
    addBuildingWindows(merger, bi, bData, outer, baseY);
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
    const yTop=baseY+h, yBot=lowY-0.5, yArch=baseY+ARCH_H;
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
        const ex2=tt.x2+dx*0.6, ez2=tt.z2+dz*0.6;
        merger.add([ex1+px*hw,yFO,ez1+pz*hw, ex1-px*hw,yFO,ez1-pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex2-px*hw,yFI,ez2-pz*hw],[0,1,2,1,3,2],floorCol);
        merger.add([ex1+px*hw,yCO,ez1+pz*hw, ex1-px*hw,yCO,ez1-pz*hw, ex2+px*hw,yCI,ez2+pz*hw, ex2-px*hw,yCI,ez2-pz*hw],[0,2,1,1,2,3],col);
        merger.add([ex1+px*hw,yFO,ez1+pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex1+px*hw,yCO,ez1+pz*hw, ex2+px*hw,yCI,ez2+pz*hw],[0,1,2,1,3,2],col);
        merger.add([ex1-px*hw,yFO,ez1-pz*hw, ex2-px*hw,yFI,ez2-pz*hw, ex1-px*hw,yCO,ez1-pz*hw, ex2-px*hw,yCI,ez2-pz*hw],[0,2,1,1,2,3],col);
        const yGr=yOutT-0.4;
        merger.add([ex1+px*hw,yGr,ez1+pz*hw, ex1-px*hw,yGr,ez1-pz*hw, ex1+px*hw,yFO,ez1+pz*hw, ex1-px*hw,yFO,ez1-pz*hw],[0,1,2,1,3,2],col);
        merger.add([ex2+px*hw,baseY-0.2,ez2+pz*hw, ex2-px*hw,baseY-0.2,ez2-pz*hw, ex2+px*hw,yFI,ez2+pz*hw, ex2-px*hw,yFI,ez2-pz*hw],[0,1,2,1,3,2],col);
        const apLen=9;

        drawGradientDriveway(merger, tt.x1,tt.z1, -dx,-dz, px,pz,hw, yFO, apLen);
    }
    const yY=baseY+0.05;
    addRoofCap(merger, inner, yY, floorCol);
    // Крыша: единый кап с отверстием под внутренний двор (Shape с дыркой —
    // без швов и зубцов фан-триангуляции).
    addRoofCapHole(merger, outer, inner, yTop, col);
    addBuildingWindows(merger, bi, bData, outer, baseY);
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
    for(const r of raw){
        let found=null;
        for(const c of INTERSECTIONS){
            if(Math.hypot(c.x-r.x,c.z-r.z)<12){ found=c; break; }
        }
        if(found){
            found.x=(found.x+r.x)/2; found.z=(found.z+r.z)/2; found.n++;
        }else{
            if(INTERSECTIONS.length>=2500) continue;
            INTERSECTIONS.push({x:r.x,z:r.z,dx1:r.dx1,dz1:r.dz1,dx2:r.dx2,dz2:r.dz2,w1:r.w1,w2:r.w2,n:1});
        }
    }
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
function registerTreePoint(x,z){
    const i=TREE_POINTS.length;
    TREE_POINTS.push({x,z});
    const k=treeCellKey(Math.floor(x/TREE_CELL),Math.floor(z/TREE_CELL));
    let arr=TREE_GRID.get(k);
    if(!arr){ arr=[]; TREE_GRID.set(k,arr); }
    arr.push(i);
}
await __tick(72,'Дерева');
(function computeTreePoints(){
    const MAX_TREES = 2600;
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
            if(tooCloseToAnyStreet(tx,tz,2.6,street)) continue;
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
    const SIGN_SPACING = 140;
    const MAX_SIGNS = 260;
    for(const st of MAIN_STREETS){
        if(!st.name || SIGN_POINTS.length>=MAX_SIGNS) continue;
        const count = Math.max(1, Math.floor(st.path.total/SIGN_SPACING));
        for(let k=0;k<count && SIGN_POINTS.length<MAX_SIGNS;k++){
            const s = (k+0.5)*st.path.total/count;
            const p = samplePath(st.path, s, false);
            const rx=-p.tz, rz=p.tx;
            const sx = p.x+rx*(st.width/2+2.2), sz = p.z+rz*(st.width/2+2.2);
            if(tooCloseToAnyStreet(sx,sz,1.0,st)) continue;
            // Раньше не проверялось пересечение со зданиями — в переулках
            // указатель мог оказаться внутри текстуры дома.
            if(circleHitsBuilding({x:sx,z:sz}, 1.3)) continue;
            if(archFloorAt(sx,sz)!==null) continue;
            SIGN_POINTS.push({x:sx,z:sz,text:st.name,rot:Math.atan2(p.tx,p.tz)});
        }
    }
    for(let i=0;i<SIGN_POINTS.length;i++){
        const [gx,gz] = chunkOf(SIGN_POINTS[i].x, SIGN_POINTS[i].z);
        bucketPush(signsByChunk, chunkKeyOf(gx,gz), i);
    }
})();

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
{ const _tb=STREETS.find(s=>s._idx===1045);
  if(_tb){ _tb.deckFlush=true;
    if(!BRIDGES.some(b=>b.roadIdx===STREETS.indexOf(_tb))){
      BRIDGES.push({path:_tb.path,width:4,name:'Тещин міст',roadIdx:STREETS.indexOf(_tb),cls:'ped'});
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
function loadChunkRails(cx,cz){
    const x0=DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0=DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    const mergerB=createMeshMerger(ballastMat,false);
    const mergerR=createMeshMerger(railMat,false);
    let any=false;
    const yB=(x,z)=>getTerrainY(x,z)+0.15;
    const yR=(x,z)=>getTerrainY(x,z)+0.30;
    for(const kind of ['tram','rail']){
        const hw=kind==='tram'?1.5:2.25;
        for(const flat of RAIL_DATA[kind]){
            let mnx=1e9,mxx=-1e9,mnz=1e9,mxz=-1e9;
            for(let i=0;i<flat.length;i+=2){ if(flat[i]<mnx)mnx=flat[i]; if(flat[i]>mxx)mxx=flat[i]; if(flat[i+1]<mnz)mnz=flat[i+1]; if(flat[i+1]>mxz)mxz=flat[i+1]; }
            if(mxx<x0-40||mnx>x1+40||mxz<z0-40||mnz>z1+40) continue;
            if(addRailRibbon(mergerB,flat,0,hw,yB,x0,x1,z0,z1)) any=true;
            if(addRailRibbon(mergerR,flat,-0.75,0.09,yR,x0,x1,z0,z1)) any=true;
            if(addRailRibbon(mergerR,flat,0.75,0.09,yR,x0,x1,z0,z1)) any=true;
        }
    }
    if(!any) return null;
    const group=new THREE.Group();
    for(const m of [mergerB,mergerR]){ const mesh=m.build(); if(mesh) group.add(mesh); }
    return group.children.length?group:null;
}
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

function moveWithBuildingCollision(object, dx, dz, radius){
    const oldX=object.position.x, oldZ=object.position.z;
    const mx=oldX+dx/2, mz=oldZ+dz/2;
    if(circleHitsBuilding({x:mx,z:mz},radius*0.7)) return false;
    object.position.x += dx; object.position.z += dz;
    if(circleHitsBuilding(object.position, radius, true)){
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
    const texture = makePlaqueTexture(bData.street, bData.addr);
    const mesh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.4, 1.38),
        new THREE.MeshBasicMaterial({ map:texture, polygonOffset:true, polygonOffsetFactor:-2, polygonOffsetUnits:-2 })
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
function addWindowsStrip(merger, bData, rng, state, x1,z1,x2,z2, nx,nz, baseY, gaps, cap){
    const L=Math.hypot(x2-x1,z2-z1);
    if(!(L>=4)) return;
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
    let cols=Math.floor((L-2)/2.8);
    cols=Math.max(1,Math.min(cols,Math.floor(cap/Math.max(1,nF))));
    const rowW=cols*2.8;
    const start=(L-rowW)/2+1.4;
    const winW=1.3;
    const yArchTop=baseY+ARCH_H+0.35;
    for(let f=0;f<nF && state.n<state.max;f++){
        const yc=baseY+f*fh+Math.max(1.5,fh*0.55);
        if(yc>baseY+h-0.8) continue;
        const winH=Math.min(1.5,fh*0.55);
        const y0=yc-winH/2;
        for(let ci=0;ci<cols && state.n<state.max;ci++){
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
    const state={n:0,max:110};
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
    for(let i=0;i<pts.length && state.n<state.max;i++){
        const p1=pts[i], p2=pts[(i+1)%pts.length];
        const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
        if(L<4) continue;
        let nx=(p2[1]-p1[1])/L, nz=-(p2[0]-p1[0])/L;
        const mx=(p1[0]+p2[0])/2, mz=(p1[1]+p2[1])/2;
        if(nx*(mx-cx)+nz*(mz-cz)<0){ nx=-nx; nz=-nz; }
        addWindowsStrip(merger,bData,rng,state,p1[0],p1[1],p2[0],p2[1],nx,nz,baseY,gaps,40);
    }
    if(a&&a.inner){
        let ccx=0,ccz=0;
        for(const p of a.inner){ ccx+=p[0]; ccz+=p[1]; }
        ccx/=a.inner.length; ccz/=a.inner.length;
        const igaps=a.tunnels.map(tt=>({x:tt.x2,z:tt.z2,w:tt.w}));
        for(let i=0;i<a.inner.length && state.n<state.max;i++){
            const p1=a.inner[i], p2=a.inner[(i+1)%a.inner.length];
            const L=Math.hypot(p2[0]-p1[0],p2[1]-p1[1]);
            if(L<4) continue;
            let nx=(p2[1]-p1[1])/L, nz=-(p2[0]-p1[0])/L;
            const mx=(p1[0]+p2[0])/2, mz=(p1[1]+p2[1])/2;
            if(nx*(ccx-mx)+nz*(ccz-mz)<0){ nx=-nx; nz=-nz; }
            addWindowsStrip(merger,bData,rng,state,p1[0],p1[1],p2[0],p2[1],nx,nz,baseY,igaps,32);
        }
    }
}

function loadChunkBuildings(cx,cz){
    const idxList = buildingsByChunk.get(chunkKeyOf(cx,cz));
    if(!idxList || !idxList.length) return null;

    const merger = createMeshMerger(buildingMat, true);
    const plaques = [];

    for(const bi of idxList){
        const _ad=archData.get(bi);
        if(_ad&&_ad.inner){
            buildArchBuilding(merger,plaques,bi);
            continue;
        }
        // Сквозные арки без двора: отдельный строитель с настоящими
        // отверстиями и крышей-капом (экструд здесь не нужен).
        if(_ad&&_ad.slots&&_ad.slots.length){
            buildSlotBuilding(merger,plaques,bi);
            continue;
        }
        const bData = OSM_DATA.buildings[bi];
        const rec = buildings[bi];
        const pts = rec.polygon;
        const baseY = rec.baseY, lowY = rec.lowY;

        const shape = new THREE.Shape();
        pts.forEach(([x,z],i)=>{ if(i===0) shape.moveTo(x,-z); else shape.lineTo(x,-z); });

        let geometry;
        try{
            geometry = new THREE.ExtrudeGeometry(shape, { depth:bData.h, bevelEnabled:false, curveSegments:1 });
        }catch(e){ continue; }
        geometry.rotateX(-Math.PI/2);

        const posAttr = geometry.attributes.position;
        if(!posAttr) continue;
        const pos = posAttr.array;
        // v25: юбка — низ тянем к земле, дом не висит над склоном
        for(let i=1;i<pos.length;i+=3){
            if(Math.abs(pos[i])<1e-6){
                const gy=getTerrainY(pos[i-1],pos[i+1])-0.2;
                pos[i]=Math.min(baseY,gy);
            }else pos[i]+=baseY;
        }

        const idxAttr = geometry.index;
        let idxArr;
        if(idxAttr){
            idxArr = idxAttr.array;
        }else{
            const n = pos.length/3;
            idxArr = new Uint32Array(n);
            for(let i=0;i<n;i++) idxArr[i]=i;
        }

        const c = buildingColorFor(bData);
        const col = [c.r,c.g,c.b];

        merger.add(pos, idxArr, col);
        if(bData.roof) addRoofShape(merger, pts, baseY+bData.h, col, bData.roof);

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
        addBuildingWindows(merger, bi, bData, pts, baseY);

        if(bData.addr){
            const plaque = createAddressPlaque(bData, baseY, pts);
            if(plaque) plaques.push(plaque);
        }
    }


    const mesh = merger.build();
    const group = new THREE.Group();
    if(mesh) group.add(mesh);
    for(const pl of plaques) group.add(pl);
    if(!group.children.length) return null;
    return group;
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
    const verts=[x,getRoadY(x,z)+0.035,z], idx=[], col=[1,1,1];
    const N=16;
    for(let i=0;i<=N;i++){
        const a=i/N*Math.PI*2;
        const vx=x+Math.cos(a)*r, vz=z+Math.sin(a)*r;
        verts.push(vx,getRoadY(vx,vz)+0.035,vz);
    }
    for(let i=1;i<=N;i++){ idx.push(0,i,i+1); idx.push(0,i+1,i); }
    merger.add(verts,idx,col);
}
function addRoadRibbonClipped(merger, street, elevate, x0,x1,z0,z1, lift){
    const path = street.path;
    if(path.total<0.3) return;
    // Гарантированная ширина для проезда авто: main>=6м, service>=5м
    const effW = Math.max(street.width, street.cls==='main'?6:(street.cls==='service'?5:2.5));
    const halfW = effW/2;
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

    let prev = null;
    for(let i=0;i<=stepsCount;i++){
        const s = path.total*i/stepsCount;
        const p = samplePath(path, s, false);
        const rx=-p.tz, rz=p.tx;
        const dEnd=Math.min(s,path.total-s);
        let hw=halfW;
        if(dEnd<FLARE_LEN){
            const tgt=(s<path.total/2)?flare0:flare1;
            if(tgt>hw) hw=tgt+(hw-tgt)*(dEnd/FLARE_LEN);
        }
        const lx=p.x-rx*hw, lz=p.z-rz*hw;
        const rxp=p.x+rx*hw, rzp=p.z+rz*hw;
        const ly = (elevate ? elevate(lx,lz) : getRoadY(lx,lz)) + liftY;
        const ry = (elevate ? elevate(rxp,rzp) : getRoadY(rxp,rzp)) + liftY;
        const cur = {p, l:{x:lx,y:ly,z:lz}, r:{x:rxp,y:ry,z:rzp}};

        if(prev){
            const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
            if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !(doClip && insideHigherRoad(midX,midZ,street.cls,street))){
                const verts=[prev.l.x,prev.l.y,prev.l.z, prev.r.x,prev.r.y,prev.r.z, cur.l.x,cur.l.y,cur.l.z, cur.r.x,cur.r.y,cur.r.z];
                merger.add(verts, [0,1,2,1,3,2], [1,1,1]);
            }
        }

        if(i===0 && p.x>=x0 && p.x<x1 && p.z>=z0 && p.z<z1 && !(doClip && insideHigherRoad(p.x,p.z,street.cls,street))){
            addEndCap(merger, p, {x:rx,z:rz}, {x:-p.tx,z:-p.tz}, halfW, (ly+ry)/2);
        }
        if(i===stepsCount && p.x>=x0 && p.x<x1 && p.z>=z0 && p.z<z1 && !(doClip && insideHigherRoad(p.x,p.z,street.cls,street))){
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
function addSidewalkRibbonsClipped(merger, street, elevate, x0,x1,z0,z1, forceW){
    if(street.cls!=='main' && street.cls!=='service') return;
    const path = street.path;
    if(path.total<0.3) return;
    const effW = Math.max(street.width, street.cls==='main'?6:5);
    const swW = (forceW!==undefined)?forceW:(street.cls==='main'?2.2:1.6);
    const gap = 0.25;
    // Тротуары моста (пролёт над дорогами) не режем; обычные — режем.
    const doClipSw = !street.bridge;
    const stepLen = 3.5;
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));
    for(const side of [-1,1]){
        let prev = null;
        for(let i=0;i<=stepsCount;i++){
            const s = path.total*i/stepsCount;
            const p = samplePath(path, s, false);
            const rx=-p.tz, rz=p.tx;
            const inOff = side*(effW/2+gap), outOff = side*(effW/2+gap+swW);
            const ax=p.x+rx*inOff, az=p.z+rz*inOff;
            const bx=p.x+rx*outOff, bz=p.z+rz*outOff;
            // Тротуар — бордюр чуть выше проезжей части (+0.08 к дороге)
            const ay=(elevate?elevate(ax,az):getRoadY(ax,az))+0.08;
            const by=(elevate?elevate(bx,bz):getTerrainY(bx,bz))+0.02;
            const cur={p,ax,ay,az,bx,by,bz};
            if(prev){
                const midX=(prev.p.x+cur.p.x)/2, midZ=(prev.p.z+cur.p.z)/2;
                if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !(doClipSw && insideAnyRoad(midX,midZ,street))){
                    const verts=[prev.ax,prev.ay,prev.az, prev.bx,prev.by,prev.bz, cur.ax,cur.ay,cur.az, cur.bx,cur.by,cur.bz];
                    merger.add(verts,side<0?[0,2,1,1,2,3]:[0,1,2,1,3,2],[1,1,1]); // v23: side=-1 был невидим
                }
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
            if(midX>=x0 && midX<x1 && midZ>=z0 && midZ<z1 && !insideAnyRoad(midX,midZ,street)){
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
                        const yay=(elevate?elevate(pax,paz):getRoadY(pax,paz))+0.17;
                        const yby=(elevate?elevate(pbx,pbz):getRoadY(pbx,pbz))+0.17;
                        const ycy=(elevate?elevate(cax,caz):getRoadY(cax,caz))+0.17;
                        const ydy=(elevate?elevate(cbx,cbz):getRoadY(cbx,cbz))+0.17;
                        merger.add([pax,yay,paz, pbx,yby,pbz, cax,ycy,caz, cbx,ydy,cbz],side<0?[0,2,1,1,2,3]:[0,1,2,1,3,2],col); // v23
                    }
                }
            }
        }
        prev = cur;
    }
}

function addMarkingsClipped(merger, street, x0,x1,z0,z1){
    const path = street.path;
    // Реальная ширина дорожной разметки — ~10-15 см, а не почти метр,
    // как было раньше (0.85 выглядело как жирная белая полоса-ошибка).
    const markW=0.14, yOff=0.05, subLen=3.5; // v32: разметка ниже, не прошивает кузов

    function line(perpOffset, dash, gap){
        for(let s=0; s<path.total; s+=dash+gap){
            const sEnd=Math.min(s+dash, path.total);
            const subSteps=Math.max(1, Math.round((sEnd-s)/subLen));
            for(let k=0;k<subSteps;k++){
                const sa=s+(sEnd-s)*k/subSteps, sb=s+(sEnd-s)*(k+1)/subSteps;
                const pa=samplePath(path,sa,false), pb=samplePath(path,sb,false);
                const midX=(pa.x+pb.x)/2, midZ=(pa.z+pb.z)/2;
                if(midX<x0||midX>=x1||midZ<z0||midZ>=z1) continue;
                if(insideAnyRoad(midX,midZ,street)) continue;
                const ra=-pa.tz, rza=pa.tx, rb=-pb.tz, rzb=pb.tx;
                const ax=pa.x+ra*perpOffset, az=pa.z+rza*perpOffset;
                const bx=pb.x+rb*perpOffset, bz=pb.z+rzb*perpOffset;
                const ay=getRoadY(ax,az)+yOff, by=getRoadY(bx,bz)+yOff;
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

const PED_COVERED_BY_STAIRS=new Set([3835,3738,3739,3740,3741,3742,3743,3744,3745,3746,3747,3748,3749,3750,3751,3752,3753,3754,3755,3756,3757]); // v26: дорожку закрывает лестница-объект
function loadChunkRoads(cx,cz){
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


    for(const street of STREETS){
        const bb = street.bbox;
        if(bb.maxX < x0-margin || bb.minX > x1+margin) continue;
        if(bb.maxZ < z0-margin || bb.minZ > z1+margin) continue;
        if(PED_COVERED_BY_STAIRS.has(street._idx)) continue; // v26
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
            const bi = BRIDGES.findIndex(b=>b.roadIdx===STREETS.indexOf(street));
            const br = bi>=0?BRIDGES[bi]:null;
            const bpath = br?br.path:street.path;
            effStreet = {width:street.width, cls:street.cls, path:bpath, bridge:true};
            elevateFn = (x,z)=>bridgeDeckYAt({path:bpath},x,z);
        }else if(street.bridge && street.cls==='ped'){
            targetMerger = mergerPedBridge;
            const brRef = { path: street.path };
            const brIdx = BRIDGES.findIndex(b=>b.roadIdx===STREETS.indexOf(street));
            const brEntry = brIdx>=0?BRIDGES[brIdx]:null;
            elevateFn = (x,z)=>{
                if(brEntry) return bridgeDeckYAt(brEntry,x,z);
                const s = closestS(brRef.path,x,z);
                const t = brRef.path.total>0 ? s/brRef.path.total : 0;
                return getTerrainY(x,z) + archProfile(t)*PED_BRIDGE_RISE + ROAD_HEIGHT_OFFSET;
            };
        }else if(street.cls==='service'){
            targetMerger = mergerService;
        }else if(street.cls==='ped'){
            targetMerger = mergerPed;
        }else{
            targetMerger = mergerMain;
        }

        addRoadRibbonClipped(targetMerger, effStreet, elevateFn, x0,x1,z0,z1, street.cls==='service'?0.08:(street.cls==='ped'?(street.deckFlush?0:0.16):0));
        if((street.cls==='main'||street.cls==='service') && !street.bridge) addSidewalkRibbonsClipped(mergerSidewalk, street, elevateFn, x0,x1,z0,z1);
        // Тротуары моста: то же полотно, светло-серые полосы 1.2м по бокам.
        if(street.bridge && (street.cls==='main'||street.cls==='service')) addSidewalkRibbonsClipped(mergerSidewalk, effStreet, elevateFn, x0,x1,z0,z1, 1.2);
        if(street.cls==='ped' && !street.bridge) addPedEdgeFadeClipped(mergerPedEdge, street, elevateFn, x0,x1,z0,z1);
        if(street.cls==='main' && !street.bridge) addMarkingsClipped(mergerMark, street, x0,x1,z0,z1);
    }

    if(!any) return null;

    const group = new THREE.Group();
    for(const m of [mergerMain,mergerService,mergerPed,mergerBridge,mergerPedBridge,mergerSidewalk,mergerPedEdge,mergerMark]){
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
        const deckHalf = Math.max(br.width,6)/2 + 1.2;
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
        const y=getRoadY(px,pz)+0.13;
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
function treeParams(x,z){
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
    return {x,z,y:getTerrainY(x,z),trunkHeight,mainR,crownY,fol,lobes};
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
                const tx2=pp.x+(-pp.tz)*sd*(halfW+2.5), tz2=pp.z+pp.tx*sd*(halfW+2.5);
                if(tx2<x0||tx2>=x1||tz2<z0||tz2>=z1) continue;
                if(!withinDistrict(tx2,tz2,4)) continue;
                if(tooCloseToAnyStreet(tx2,tz2,1.2,null)) continue;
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
            if(circleHitsBuilding({x:t.x,z:t.z},1.0)) continue;
            treeList.push(treeParams(t.x,t.z));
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
            if(tooCloseToAnyStreet(tx,tz,1.8,null)) return;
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

    if(treeList.length){
        const trunkIM=new THREE.InstancedMesh(trunkGeoUnit,trunkMatShared,treeList.length);
        const crownIM=new THREE.InstancedMesh(crownGeoUnit,crownMatShared,treeList.length*4);
        trunkIM.frustumCulled=false; crownIM.frustumCulled=false;
        treeList.forEach((tp,idx)=>{
            const bm=treeBaseMatrices(tp);
            trunkIM.setMatrixAt(idx,bm[0]);
            for(let k=0;k<4;k++){ crownIM.setMatrixAt(idx*4+k,bm[1+k]); crownIM.setColorAt(idx*4+k,tp.fol); }
            destructibles.push({kind:'tree',x:tp.x,z:tp.z,y:tp.y,radius:1.0,state:'standing',fallAngle:0,fallAxis:new THREE.Vector3(1,0,0),timer:0,chunkKey,ims:{trunk:trunkIM,crown:crownIM},iid:idx,tp});
        });
        trunkIM.instanceMatrix.needsUpdate=true; crownIM.instanceMatrix.needsUpdate=true;
        if(crownIM.instanceColor) crownIM.instanceColor.needsUpdate=true;
        group.add(trunkIM); group.add(crownIM); any=true;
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
    const fY=computeDrivingY(x+fx*1.48,z+fz*1.48,heading), bY=computeDrivingY(x-fx*1.48,z-fz*1.48,heading);
    const pitch=-Math.atan2(fY-bY,2.96);
    const y=computeDrivingY(x,z,heading);
    r.x=x; r.z=z; r.y=y;
    _pkE.set(pitch,heading,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(x,y,z); _pkS.set(1,1,1);
    _pkM.compose(_pkP,_pkQ,_pkS);
}
function parkMoverBack(r,ri,recs,parkArr,ckey){
    const p0=samplePath(r.street.path,Math.max(0,Math.min(r.street.path.total,r.s)),false);
    const heading=Math.atan2(p0.tx*r.dir,p0.tz*r.dir);
    hideInstance(r.bodyIM,r.darkIM,r.iid);
    _pkE.set(0,heading,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(r.x,r.y,r.z); _pkS.set(1,1,1);
    _pkM.compose(_pkP,_pkQ,_pkS);
    r.bodyIM.setMatrixAt(r.iid,_pkM); r.darkIM.setMatrixAt(r.iid,_pkM);
    r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true;
    let _px=r.x, _pz=r.z, _py=r.y;
    { const _rx=-p0.tz, _rz=p0.tx;
      for(const _dd of [3,4,5,6]){
        for(const _sg of [1,-1]){
          const _nx=r.x+_rx*_dd*_sg, _nz=r.z+_rz*_dd*_sg;
          if(isOnRoad(_nx,_nz)) continue;
          if(getTerrainY(_nx,_nz)<WATER_LEVEL+0.2) continue;
          if(circleHitsBuilding({x:_nx,z:_nz},2.0)) continue;
          _px=_nx; _pz=_nz; _py=getRoadY(_nx,_nz); break;
        }
        if(_px!==r.x) break;
      } }
    _pkP.set(_px,_py,_pz);
    _pkM.compose(_pkP,_pkQ,_pkS);
    r.bodyIM.setMatrixAt(r.iid,_pkM); r.darkIM.setMatrixAt(r.iid,_pkM);
    if(parkArr) parkArr.push({x:_px,z:_pz,x0:_px,z0:_pz,y:_py,facing:heading,pitch:0,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,convT:performance.now()/1000});
    recs.splice(ri,1);
}
function updateChunkMovers(dt){
    const ppx=playerCar.position.x, ppz=playerCar.position.z;
    for(const entry of moversByChunk){
        const ckey=entry[0], recs=entry[1];
        const parkArr=parkedByChunk.get(ckey);
        for(let ri=recs.length-1;ri>=0;ri--){
            const r=recs[ri];
            if(r.street.oneWay&&r.dir<0) r.dir=1;
            r.s+=r.speed*r.dir*dt;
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
                if(_li){ r.street=_li.st; r.dir=_li.dir; r.s=_li.s; }
                else if(r.street.oneWay){ parkMoverBack(r,ri,recs,parkArr,ckey); continue; }
                else if(r.s<0){r.s=0; r.dir=1;}
                else{r.s=tot; r.dir=-1;}
            }
            moverPose(r,dt);
            const dx=r.x-ppx, dz=r.z-ppz, rr=3.0, q=dx*dx+dz*dz;
            if(q<49&&q>1e-6){
                const _mp=samplePath(r.street.path,r.s,false);
                const _mhd=Math.atan2(_mp.tx*r.dir,_mp.tz*r.dir);
                if(orientedHit(ppx,ppz,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),r.x,r.z,Math.sin(_mhd),Math.cos(_mhd),1.48,0.84,1.5,0.85,0.15+Math.abs(playerSpeed)*0.02)){
                const dd=Math.sqrt(q), push=(rr-dd)*0.9;
                r.ox=Math.max(-8,Math.min(8,(r.ox||0)+dx/dd*push));
                r.oz=Math.max(-8,Math.min(8,(r.oz||0)+dz/dd*push));
                shovePlayer(ppx-dx/dd*rr,ppz-dz/dd*rr);
                playerSpeed*=0.5;
                if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); }
                moverPose(r,0);
                }
            }
            // v24: выбили на тротуар — останавливается
            if(!isOnRoad(r.x,r.z)&&(r.convT===undefined||performance.now()/1000-r.convT>1.5)){
                const p0=samplePath(r.street.path,r.s,false);
                const heading=Math.atan2(p0.tx*r.dir,p0.tz*r.dir);
                const fx=Math.sin(heading), fz=Math.cos(heading);
                const pitch=-Math.atan2(getRoadY(r.x+fx*1.2,r.z+fz*1.2)-getRoadY(r.x-fx*1.2,r.z-fz*1.2),2.4);
                hideInstance(r.bodyIM,r.darkIM,r.iid);
                _pkE.set(pitch,heading,0,'YXZ'); _pkQ.setFromEuler(_pkE); _pkP.set(r.x,r.y,r.z); _pkS.set(1,1,1);
                _pkM.compose(_pkP,_pkQ,_pkS);
                r.bodyIM.setMatrixAt(r.iid,_pkM); r.darkIM.setMatrixAt(r.iid,_pkM);
                r.bodyIM.instanceMatrix.needsUpdate=true; r.darkIM.instanceMatrix.needsUpdate=true;
                if(parkArr) parkArr.push({x:r.x,z:r.z,x0:r.x,z0:r.z,y:r.y,facing:heading,pitch,bodyIM:r.bodyIM,darkIM:r.darkIM,iid:r.iid,ck:ckey,convT:performance.now()/1000});
                recs.splice(ri,1);
                continue;
            }
            r.bodyIM.setMatrixAt(r.iid,_pkM);
            r.darkIM.setMatrixAt(r.iid,_pkM);
        }
        if(recs.length){
            recs[0].bodyIM.instanceMatrix.needsUpdate=true;
            recs[0].darkIM.instanceMatrix.needsUpdate=true;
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
function loadChunkParked(cx,cz,chunkKey){
    const group = new THREE.Group();
    const x0 = DIST_MIN_X+cx*CHUNK_SIZE, x1=x0+CHUNK_SIZE;
    const z0 = DIST_MIN_Z+cz*CHUNK_SIZE, z1=z0+CHUNK_SIZE;
    const spots=[];
    for(const st of STREETS){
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
            if(archFloorAt(px,pz)!==null) continue;
            const onRoadCand=roadClearance(px,pz)<0.6;
            if(!onRoadCand){
                const _fc=Math.atan2(p.tx,p.tz)+(side<0?Math.PI:0);
                const _fx=Math.sin(_fc), _fz=Math.cos(_fc);
                if(roadClearance(px+_fx*2.3,pz+_fz*2.3)<0.3||roadClearance(px-_fx*2.3,pz-_fz*2.3)<0.3) continue; }
            if(Math.hypot(px-playerCar.position.x,pz-playerCar.position.z)<4) continue;
            let bad=false;
            if(!onRoadCand){
            for(const it of INTERSECTIONS){
                if(Math.abs(it.x-px)>14||Math.abs(it.z-pz)>14) continue;
                if(Math.hypot(it.x-px,it.z-pz)<14){bad=true;break;}
            }
            // У светофоров и переходов стоять запрещено
            if(!bad) for(const sg of OSM_DATA.signals){
                if(Math.abs(sg[0]-px)>12||Math.abs(sg[1]-pz)>12) continue;
                if(Math.hypot(sg[0]-px,sg[1]-pz)<12){bad=true;break;}
            }
            if(!bad) for(const cr of OSM_DATA.crossings){
                if(Math.abs(cr.x-px)>8||Math.abs(cr.z-pz)>8) continue;
                if(Math.hypot(cr.x-px,cr.z-pz)<8){bad=true;break;}
            }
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
    const nS=parkSpots.length;
    const bodyIM=new THREE.InstancedMesh(carBodyGeo,parkedBodyMat,nS);
    const darkIM=new THREE.InstancedMesh(carDarkGeo,carDarkMat,nS);
    carBodyGeo.userData.shared=true; carDarkGeo.userData.shared=true;
    bodyIM.frustumCulled=false; darkIM.frustumCulled=false;
    const ncol=PARKED_COLORS.length;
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
    parkedByChunk.set(chunkKey,parkSpots.map((s,i)=>({x:s.x,z:s.z,x0:s.x,z0:s.z,y:s.y,facing:s.facing,pitch:s.pitch||0,bodyIM,darkIM,iid:i,ck:chunkKey})));
    // v23: нечётные кандидаты — едущие по полосе (инстансинг, матрицы каждый кадр)
    const mvCands=spots.filter((c,i)=>(i%2===1||c.onRoad)&&c.street.path.total>=25); // v27: всё с дороги — едет
    if(mvCands.length){
        const mBodyIM=new THREE.InstancedMesh(carBodyGeo,parkedBodyMat,mvCands.length);
        const mDarkIM=new THREE.InstancedMesh(carDarkGeo,carDarkMat,mvCands.length);
        mBodyIM.frustumCulled=false; mDarkIM.frustumCulled=false;
        const recs=mvCands.map((c)=>({street:c.street,s:c.s,dir:c.dir,speed:7+Math.random()*3,bodyIM:mBodyIM,darkIM:mDarkIM,iid:0,x:c.x,z:c.z,y:c.y,ck:chunkKey,ox:0,oz:0}));
        recs.forEach((r,idx)=>{
            r.iid=idx; moverPose(r);
            mBodyIM.setMatrixAt(idx,_pkM); mDarkIM.setMatrixAt(idx,_pkM);
            mBodyIM.setColorAt(idx,new THREE.Color(PARKED_COLORS[(((idx*5+cx*3+cz*7)%ncol)+ncol)%ncol]));
        });
        mBodyIM.instanceMatrix.needsUpdate=true; mDarkIM.instanceMatrix.needsUpdate=true;
        if(mBodyIM.instanceColor) mBodyIM.instanceColor.needsUpdate=true;
        group.add(mBodyIM); group.add(mDarkIM);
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
    let nx=c.x+hit.ddx/dd*0.35, nz=c.z+hit.ddz/dd*0.35;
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
            marr.push({street:pr.street,s:pr.s,dir,speed:8,bodyIM:c.bodyIM,darkIM:c.darkIM,iid:c.iid,ox:nx-lx,oz:nz-lz,x:nx,z:nz,y,ck:c.ck,convT:performance.now()/1000});
            const r2=marr[marr.length-1];
            moverPose(r2,0);
            c.bodyIM.setMatrixAt(c.iid,_pkM); c.darkIM.setMatrixAt(c.iid,_pkM);
            c.bodyIM.instanceMatrix.needsUpdate=true; c.darkIM.instanceMatrix.needsUpdate=true;
            return;
        }
    }
    c.x=nx; c.z=nz;
    _pkE.set(c.pitch, c.facing, 0, 'YXZ'); _pkQ.setFromEuler(_pkE);
    _pkP.set(c.x, c.y, c.z); _pkS.set(1,1,1);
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

const signPoleGeo=new THREE.CylinderGeometry(0.06,0.06,2.6,6);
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
const ROAD_SIGNS=[];
const roadSignsByChunk=new Map();
(function(){
    const put=(x,z,rot,type)=>{
        if(circleHitsBuilding({x,z},0.7)) return;
        if(archFloorAt(x,z)!==null) return;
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
        _sm4.setPosition(s.x,getTerrainY(s.x,s.z)+1.3,s.z);
        poleIM.setMatrixAt(pi++,_sm4);
    }
    poleIM.instanceMatrix.needsUpdate=true; poleIM.frustumCulled=false;
    group.add(poleIM);
    for(let ty=0;ty<3;ty++){
        const arr=ok.filter(s=>s.type===ty);
        if(!arr.length) continue;
        const im=new THREE.InstancedMesh(signPlateGeo,signPlateMats[ty],arr.length);
        let qi=0;
        for(const s of arr){
            _sm4.makeRotationY(s.rot);
            _sm4.setPosition(s.x,getTerrainY(s.x,s.z)+2.2,s.z);
            im.setMatrixAt(qi++,_sm4);
        }
        im.instanceMatrix.needsUpdate=true; im.frustumCulled=false;
        group.add(im);
    }
    return group;
}
function loadChunkSigns(cx,cz,chunkKey){
    const idxList = signsByChunk.get(chunkKey);
    if(!idxList || !idxList.length) return null;

    const group = new THREE.Group();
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
        const plateH = 1.0, plateCenterY = 2.55;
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
        for(const facing of [0, Math.PI]){
            const plane = new THREE.Mesh(
                new THREE.PlaneGeometry(4.0,plateH),
                new THREE.MeshBasicMaterial({ map:texture, polygonOffset:true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 })
            );
            plane.position.set(s.x, y+plateCenterY, s.z);
            plane.rotation.y = s.rot + facing;
            plane.translateZ(facing===0?0.03:-0.03);
            group.add(plane);
        }
    }
    return group;
}

/* =========================================================
   МЕНЕДЖЕР ЧАНКОВ — загрузка/выгрузка по радиусу вокруг игрока
========================================================= */

const loadedChunks = new Map(); // key -> THREE.Group

function loadChunk(cx,cz){
    if(!chunkInRange(cx,cz)) return;
    const key = chunkKeyOf(cx,cz);
    if(loadedChunks.has(key)) return;

    const group = new THREE.Group();
    scene.add(group);

    const parts = [
        loadChunkGround(cx,cz),
        loadChunkBuildings(cx,cz),
        loadChunkRoads(cx,cz),
        loadChunkBridgeExtras(cx,cz),
        loadChunkPassages(cx,cz),
        loadChunkCrossings(cx,cz),
        loadChunkTreesAndLights(cx,cz,key),
        loadChunkSigns(cx,cz,key),
        loadChunkRoadSigns(cx,cz,key),
        loadChunkParked(cx,cz,key),
        loadChunkRails(cx,cz)
    ];
    for(const p of parts) if(p) group.add(p);

    loadedChunks.set(key, group);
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
    parkedByChunk.delete(key);
    moversByChunk.delete(key); // v23

    loadedChunks.delete(key);
}

let chunkUpdateTimer = 0;
let perfT = 0;
function updateChunkStreaming(dt, force){
    chunkUpdateTimer -= dt;
    if(!force && chunkUpdateTimer>0) return;
    chunkUpdateTimer = 0.35;

    const [pcx,pcz] = chunkOf(playerCar.position.x, playerCar.position.z);

    for(let dx=-LOAD_RADIUS; dx<=LOAD_RADIUS; dx++){
        for(let dz=-LOAD_RADIUS; dz<=LOAD_RADIUS; dz++){
            if(dx*dx+dz*dz > LOAD_RADIUS*LOAD_RADIUS+1) continue;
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
            if(dist<(d.kind==='tree'?0.35:0.3)+1.0){ // v28: бьём по стволу, а не по кроне
                d.state='falling'; d.timer=0;
                const awayX=-dx, awayZ=-dz;
                const len=Math.sqrt(awayX*awayX+awayZ*awayZ)||1;
                d.fallAxis.set(awayZ/len,0,-awayX/len);
                playerSpeed*=0.5; score=Math.max(0,score-200); addWanted(1);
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
    group.add(new THREE.Mesh(carBodyGeo, new THREE.MeshLambertMaterial({ color })));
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
        try{ dn=localStorage.getItem('cc_district'); }catch(e){}
        if(!dn) return;
        const dd=(OSM_DATA.districts||[]).find(d=>d.name===dn||(d.name||'').replace(' район','')===dn);
        if(!dd||!dd.p||!dd.p.length) return;
        for(const ring of dd.p){ if(inFlatPoly(initPlayerX,initPlayerZ,ring)) return; }
        for(let k=0;k<400;k++){
            const st=MAIN_STREETS[Math.floor(Math.random()*MAIN_STREETS.length)];
            const s=Math.random()*st.path.total;
            const p=samplePath(st.path,s,false);
            let inside=false;
            for(const ring of dd.p){ if(inFlatPoly(p.x,p.z,ring)){ inside=true; break; } }
            if(!inside) continue;
            if(circleHitsBuilding({x:p.x,z:p.z},PLAYER_RADIUS+0.6)) continue;
            playerCar.position.set(p.x,getRoadY(p.x,p.z),p.z);
            playerCar.rotation.y=Math.atan2(p.tx,p.tz);
            break;
        }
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
    const p = samplePath(street.path, s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*direction;
    const x=p.x+rx*mag, z=p.z+rz*mag;
    const heading = Math.atan2(p.tx*direction, p.tz*direction);
    car.position.set(x, computeDrivingY(x,z,heading), z);
    car.rotation.y = heading;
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
    const targetY = computeDrivingY(car.position.x, car.position.z, angle);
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
    const idleHold=Math.abs(playerSpeed)<0.5&&carDistanceTo(playerCar.position.x,playerCar.position.z,car.position.x,car.position.z)<9;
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
                if(car.userData.s<0){ car.userData.s=0; if(!street.oneWay) dir=car.userData.direction=1; }
                else{ car.userData.s=path.total; if(!street.oneWay) dir=car.userData.direction=-1; }
            }
        }else{
            if(car.userData.s<0){ car.userData.s=0; if(!street.oneWay) dir=car.userData.direction=1; }
            else{ car.userData.s=path.total; if(!street.oneWay) dir=car.userData.direction=-1; }
        }
    }

    street=car.userData.street; path=street.path; dir=car.userData.direction; // v30c
    const p = samplePath(path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*dir;
    const targetX=p.x+rx*mag, targetZ=p.z+rz*mag;

    // v30: s не убегает от позиции — иначе телепорты/невидимки на стыках
    const tdx=targetX-car.position.x, tdz=targetZ-car.position.z;
    if(Math.hypot(tdx,tdz)>25){ car.userData.street=snap.st; car.userData.direction=snap.dir; car.userData.s=snap.s; }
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
    car.rotation.y = Math.atan2(p.tx*dir, p.tz*dir);
    if(car.userData.lastS===undefined){car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;}
    {const _pm=Math.hypot(car.position.x-car.userData.lastX,car.position.z-car.userData.lastZ);if(Math.abs(car.userData.s-car.userData.lastS)>6||_pm>6){car.userData.lastS=car.userData.s;car.userData.lastX=car.position.x;car.userData.lastZ=car.position.z;car.userData.stuckT=0;car.userData.esc=0;if(_pm>6)car.userData.escTotal=0;}
    else{car.userData.stuckT=(car.userData.stuckT||0)+dt;
      if(car.userData.stuckT>4){
        car.userData.stuckT=0;
        const nr=Math.min((car.userData.nudgeR||8)+4,24);
        if(trafficNudgeFree(car,nr)){ car.userData.nudgeR=8; car.userData.escTotal=0; }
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

function updateTraffic(dt){ for(const car of trafficCars) updateTrafficCar(car,dt); }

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
    const frontY=computeDrivingY(frontX,frontZ,angle), backY=computeDrivingY(backX,backZ,angle);
    const slope=Math.atan2(frontY-backY, sd*2);
    car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, slope, Math.min(1,8*dt));
    const sideD=1.21;
    const leftX=car.position.x+Math.cos(angle)*sideD, leftZ=car.position.z-Math.sin(angle)*sideD;
    const rightX=car.position.x-Math.cos(angle)*sideD, rightZ=car.position.z+Math.sin(angle)*sideD;
    const leftY=computeDrivingY(leftX,leftZ,angle), rightY=computeDrivingY(rightX,rightZ,angle);
    const sideSlope=Math.atan2(rightY-leftY, sideD*2);
    car.rotation.z = THREE.MathUtils.lerp(car.rotation.z, sideSlope, Math.min(1,8*dt));
    const targetY = computeDrivingY(car.position.x, car.position.z, angle);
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
    if(distance<5&&Math.abs(playerCar.position.y-car.position.y)<3&&orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),1.48,0.84,1.5,0.85,0.15+Math.abs(playerSpeed)*0.02)){ // v26/v29: контакт с полицией
        p.speed*=0.7;
        if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); }
    }

    updatePoliceTerrain(p, dt);
    clampAboveTerrain(car, POLICE_RADIUS, 0.05);
    bridgeRailClamp(car, POLICE_RADIUS);
    if(distance<5&&wanted>=1&&Math.abs(playerCar.position.y-car.position.y)<3) gameOver('Поліція спіймала тебе!');
    return distance;
}

function updatePolice(dt){
    let minDist = Infinity;
    for(const p of policeCars){
        const d = updateOnePolice(p, dt);
        if(d<minDist) minDist=d;
    }
    return minDist;
}

/* =========================================================
   CHECKPOINTS
========================================================= */

const CHECKPOINT_RADIUS=5.2, CHECKPOINT_TRIGGER_RADIUS=7.5, CHECKPOINT_HOVER=1.3;
let currentCheckpoint=0, lap=1;

function buildCheckpointRoute(){
    const route=[]; const usedStreets=new Set(); let tries=0;
    let dd=null;
    try{ const dn=localStorage.getItem('cc_district'); if(dn) dd=(OSM_DATA.districts||[]).find(d=>d.name===dn||(d.name||'').replace(' район','')===dn); }catch(e){}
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
    return route;
}
let CHECKPOINT_ROUTE = buildCheckpointRoute();
function getCheckpointPosition(index){ return CHECKPOINT_ROUTE[index % CHECKPOINT_ROUTE.length]; }

function nearestStreetName(x,z){
    let best=null, bd=Infinity;
    for(const st of STREETS){
        if(!st.name) continue;
        const bb=st.bbox;
        if(x<bb.minX-40||x>bb.maxX+40||z<bb.minZ-40||z>bb.maxZ+40) continue;
        const d=distanceToPath(st.path,x,z);
        if(d<bd){ bd=d; best=st; }
    }
    return best? best.name : 'точка маршруту';
}
let CHECKPOINT_NAMES = CHECKPOINT_ROUTE.map(p=>nearestStreetName(p.x,p.z));
const cpBeam = new THREE.Mesh(
    new THREE.CylinderGeometry(2.6,3.4,320,12,1,true),
    new THREE.MeshBasicMaterial({color:0x39ff6a, transparent:true, opacity:0.32, side:THREE.DoubleSide, depthTest:false, depthWrite:false, blending:THREE.AdditiveBlending, fog:false})
);
cpBeam.renderOrder=999; cpBeam.frustumCulled=false; cpBeam.visible=false;
scene.add(cpBeam);
function placeCpBeam(){
    const cp=checkpoints[currentCheckpoint];
    if(!cp){ cpBeam.visible=false; return; }
    cpBeam.visible=true;
    cpBeam.position.set(cp.position.x, cp.position.y+160, cp.position.z);
}
function createCheckpoints(){
    const geometry = new THREE.TorusGeometry(CHECKPOINT_RADIUS,.65,8,20);
    for(let i=0;i<CHECKPOINT_ROUTE.length;i++){
        const material = new THREE.MeshBasicMaterial({ color:0x00ff66 });
        const checkpoint = new THREE.Mesh(geometry, material);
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
        if(!withinDistrict(tx,tz,10)) continue;
        if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
        if(cp && Math.hypot(tx-cp.position.x,tz-cp.position.z)<70) continue;
        px=tx; pz=tz; ok=true; break;
    }
    if(!ok) return;
    createPoliceCar(px, pz, Math.random()*Math.PI*2);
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
      CHECKPOINT_NAMES=CHECKPOINT_ROUTE.map(p=>nearestStreetName(p.x,p.z)); }
        activateCheckpoint();
    }
}

/* =========================================================
   СТОЛКНОВЕНИЯ ИГРОКА С ТРАФИКОМ
========================================================= */

let collisionCooldown=0, buildingCollisionCooldown=0;

function orientedHit(px,pz,fx,fz,ox,oz,ofx,ofz,hl1,hw1,hl2,hw2,m){
    const dx=ox-px,dz=oz-pz;
    const a1=dx*fx+dz*fz, b1=-dx*fz+dz*fx;
    const a2=dx*ofx+dz*ofz, b2=-dx*ofz+dz*ofx;
    return Math.abs(a1)<hl1+hl2+m&&Math.abs(b1)<hw1+hw2+m&&Math.abs(a2)<hl1+hl2+m&&Math.abs(b2)<hw1+hw2+m;
}
function updateTrafficCollisions(){
    if(collisionCooldown>0) return; // v26: боты объезжают стоячего
    const pfx=Math.sin(playerCar.rotation.y), pfz=Math.cos(playerCar.rotation.y);
    const pspm=0.15+Math.abs(playerSpeed)*0.02;
    for(const car of trafficCars){
        const distance = carDistanceTo(playerCar.position.x,playerCar.position.z, car.position.x,car.position.z);
        if(distance<5&&orientedHit(playerCar.position.x,playerCar.position.z,pfx,pfz,car.position.x,car.position.z,Math.sin(car.rotation.y),Math.cos(car.rotation.y),1.48,0.84,1.5,0.85,pspm)){
            collisionCooldown=1.0; playerSpeed*=0.35; score=Math.max(0,score-200); addWanted(1);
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
function showToast(txt,kind){ try{audioBlip(kind==='good'?'good':'bad');}catch(e){} if(typeof toastDiv==='undefined'||!toastDiv) return; toastDiv.textContent=txt; toastDiv.style.display='block'; toastT=performance.now(); if(kind==='good'){ toastDiv.style.color='#2b5eff'; toastDiv.style.fontSize='40px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; } else { toastDiv.style.color='#ff2a2a'; toastDiv.style.fontSize='40px'; toastDiv.style.textShadow='0 0 22px #ffffff,0 2px 0 #000'; } }
(function(){ const _se=document.getElementById('score'); if(_se&&_se.parentNode&&_se.parentNode.insertBefore) _se.parentNode.insertBefore(wantedDiv,_se.nextSibling); else if(document.body) document.body.appendChild(wantedDiv); })();
function updateStarsUI(){ if(typeof wantedDiv==='undefined'||!wantedDiv) return; const kids=wantedDiv.children||[]; for(let i=0;i<kids.length&&i<10;i++){ const on=i<wanted; kids[i].textContent=on?'\u2605':'\u2606'; kids[i].style.cssText=on? 'font:bold 20px Arial;color:#ff2222;text-shadow:0 0 6px #ff2222,0 0 12px #ff5500;': 'font:normal 14px Arial;color:#9a9a9a;text-shadow:none;'; } }
function addWanted(n){ if(window.__ghost) return; if(typeof gameEnded!=='undefined'&&gameEnded) return; if(typeof playerSpeed!=='undefined'&&Math.abs(playerSpeed)<0.5) return; wanted=Math.min(10,wanted+n); updateStarsUI();
    try{SAVE.stats.stars+=n; if(wanted>SAVE.stats.maxW)SAVE.stats.maxW=wanted; checkAch();}catch(e){} showToast(t('starPlus'),'bad'); if(wanted>=10) gameOver('Забрали права! 10 зірок розшуку.'); }
const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
let joystickActive=false;
const joystickState={x:0,y:0};

function joystickMove(clientX,clientY){
    const rect=joystick.getBoundingClientRect();
    const centerX=rect.left+rect.width/2, centerY=rect.top+rect.height/2;
    let sx=clientX-centerX, sy=clientY-centerY;
    const max=rect.width/2-30;
    const length=Math.sqrt(sx*sx+sy*sy);
    if(length>max){ sx=sx/length*max; sy=sy/length*max; }
    joystickState.x=-sx/max; joystickState.y=sy/max;
    stick.style.left=`calc(50% + ${sx}px)`; stick.style.top=`calc(50% + ${sy}px)`;
}
function resetJoystick(){ joystickActive=false; joystickState.x=0; joystickState.y=0; stick.style.left='50%'; stick.style.top='50%'; }
joystick.addEventListener('pointerdown', e=>{ joystickActive=true; joystick.setPointerCapture(e.pointerId); joystickMove(e.clientX,e.clientY); });
joystick.addEventListener('pointermove', e=>{ if(joystickActive) joystickMove(e.clientX,e.clientY); });
joystick.addEventListener('pointerup', resetJoystick);
joystick.addEventListener('pointercancel', resetJoystick);

/* =========================================================
   PLAYER PHYSICS
========================================================= */

function bridgeRailClamp(obj, radius){
    for(const br of BRIDGES){
        const halfW=br.width/2;
        const dx=obj.position.x, dz=obj.position.z;
        if(distanceToPath(br.path, dx, dz) > halfW+radius) continue;
        const deckY=bridgeDeckYAt(br, dx, dz);
        if(Math.abs(obj.position.y-deckY) > 2.5) continue;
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
        if(buildingCollisionCooldown<=0){ score=Math.max(0,score-200); buildingCollisionCooldown=1.0; addWanted(1); }
    }
    // Припаркованные авто — твёрдые для игрока: сдвиг + половина скорости
    (function(){
        const px=playerCar.position.x, pz=playerCar.position.z;
        const hit=collideParked(px, pz, 1.6);
        if(hit){
            const c=hit.c, dd=Math.sqrt(hit.q);
            const _cfx=Math.sin(c.facing), _cfz=Math.cos(c.facing);
            if(orientedHit(playerCar.position.x,playerCar.position.z,Math.sin(playerCar.rotation.y),Math.cos(playerCar.rotation.y),c.x,c.z,_cfx,_cfz,1.48,0.84,2.3,0.9,0.15+Math.abs(playerSpeed)*0.02)){
            shovePlayer(c.x+hit.ddx/dd*hit.rr,c.z+hit.ddz/dd*hit.rr);
            nudgeParked(hit);
            playerSpeed*=0.5;
            if(collisionCooldown<=0){ collisionCooldown=1.0; addWanted(1); }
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

    const targetY = computeDrivingY(playerCar.position.x, playerCar.position.z, playerCar.rotation.y);
    playerCar.position.y = THREE.MathUtils.lerp(playerCar.position.y, targetY, Math.min(1,12*dt));

    const sd=1.48;
    const frontX=playerCar.position.x+Math.sin(playerCar.rotation.y)*sd, frontZ=playerCar.position.z+Math.cos(playerCar.rotation.y)*sd;
    const backX=playerCar.position.x-Math.sin(playerCar.rotation.y)*sd, backZ=playerCar.position.z-Math.cos(playerCar.rotation.y)*sd;
    const frontY=computeDrivingY(frontX,frontZ,playerCar.rotation.y), backY=computeDrivingY(backX,backZ,playerCar.rotation.y);
    const slope=Math.atan2(frontY-backY, sd*2);
    playerCar.rotation.x = THREE.MathUtils.lerp(playerCar.rotation.x, slope, Math.min(1,8*dt));

    const sideD=2.2;
    const leftX=playerCar.position.x+Math.cos(playerCar.rotation.y)*sideD, leftZ=playerCar.position.z-Math.sin(playerCar.rotation.y)*sideD;
    const rightX=playerCar.position.x-Math.cos(playerCar.rotation.y)*sideD, rightZ=playerCar.position.z+Math.sin(playerCar.rotation.y)*sideD;
    const leftY=computeDrivingY(leftX,leftZ,playerCar.rotation.y), rightY=computeDrivingY(rightX,rightZ,playerCar.rotation.y);
    const sideSlope=Math.atan2(leftY-rightY, sideD*2);
    playerCar.rotation.z = THREE.MathUtils.lerp(playerCar.rotation.z, sideSlope, Math.min(1,8*dt));

    clampAboveTerrain(playerCar, PLAYER_RADIUS, 0.05);
    bridgeRailClamp(playerCar, PLAYER_RADIUS);

    if(collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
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
function setCam(m){ camMode=m; if(typeof SAVE!=='undefined'&&SAVE){ SAVE.settings.cam=m; writeSave(); } }
function toggleCam(){ setCam(camMode===1?0:1); try{audioBlip('good');}catch(e){} }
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
    let k=1;
    for(let tt=1;tt>=0.2;tt-=0.2){
        const cx=playerCar.position.x+dirX*15*tt, cz=playerCar.position.z+dirZ*15*tt;
        const cy=playerCar.position.y+1+7*tt;
        if(!cameraBlocked(cx,cz,cy)){ k=tt; break; }
    }
    k=Math.max(k,0.15);
    const offset = new THREE.Vector3(0,8*k,-15*k);
    offset.applyAxisAngle(new THREE.Vector3(0,1,0), camYaw);
    const target = playerCar.position.clone().add(offset);
    camera.position.lerp(target, 1-Math.pow(0.001,dt));
    const lookAt = playerCar.position.clone(); lookAt.y+=1;
    lookAt.x+=Math.sin(playerCar.rotation.y)*4; lookAt.z+=Math.cos(playerCar.rotation.y)*4;
    camera.lookAt(lookAt);
}

const minimap = document.getElementById('minimap');
const ctx = minimap.getContext('2d');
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
    sctx.strokeStyle='rgba(255,255,255,.25)'; sctx.lineWidth=1;
    sctx.strokeRect(.5,.5,MINIMAP_SIZE-1,MINIMAP_SIZE-1);
}

function drawMinimap(){
    if(!minimapStatic) buildMinimapStatic();
    ctx.clearRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);
    ctx.drawImage(minimapStatic,0,0);

    const cp = checkpoints[currentCheckpoint];
    if(cp){
        const p = worldToMap(cp.position.x,cp.position.z);
        ctx.beginPath(); ctx.arc(p.x,p.y,5,0,Math.PI*2);
        ctx.strokeStyle='#00ff66'; ctx.lineWidth=2; ctx.stroke();
    }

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
    // Настоящие границы районов из OSM (4 шт.); вне их — ближайший.
    const ds=OSM_DATA.districts||[];
    for(const d of ds){
        for(const ring of d.p){
            if(inFlatPoly(x,z,ring)) return d.name;
        }
    }
    let best=null, bd=Infinity;
    for(const d of ds){
        for(const ring of d.p){
            for(let k=0;k<ring.length;k+=8){
                const dx=x-ring[k], dz=z-ring[k+1], dd=dx*dx+dz*dz;
                if(dd<bd){ bd=dd; best=d.name; }
            }
        }
    }
    return best||'—';
}
const _hudCache={};
function setHudText(id,v){ v=String(v); if(_hudCache[id]!==v){ _hudCache[id]=v; document.getElementById(id).textContent=v; } }
function updateHUD(){
    const speed = Math.round(Math.abs(playerSpeed)*3.6);
    if(typeof toastDiv!=='undefined'&&toastDiv&&toastDiv.style.display==='block'&&performance.now()-toastT>2200) toastDiv.style.display='none';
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
        setHudText('target','\u25C9 '+(CHECKPOINT_NAMES[currentCheckpoint]||'')+' \u2022 '+_dd+t('m'));
    }
    // Приглушённая строка: где машина сейчас (улица + микрорайон).
    // Обновляем не каждый кадр, а ~2 раза в секунду — дешевле и не мерцает.
    if(!updateHUD._t || (performance.now()-updateHUD._t>1000)){
        updateHUD._t = performance.now();
        try{ const _ce=document.getElementById('coords');
        if(_ce) _ce.innerHTML='X: '+Math.round(playerCar.position.x)+'<br>Z: '+Math.round(playerCar.position.z); }catch(e){}
        const curName = (typeof nearestStreetName==='function') ? nearestStreetName(playerCar.position.x, playerCar.position.z) : '';
        const micro = getMicrodistrict(playerCar.position.x, playerCar.position.z);
        const distr = getDistrictName(playerCar.position.x, playerCar.position.z);
        const el = document.getElementById('subtarget');
        if(el) el.textContent =t('here')+': '+(curName||'—')+' • '+micro+' ('+distr+')';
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
    setHudText('police',isFinite(dist) ? Math.round(dist)+' м' : '—'); // v34
}

let paused=false, gameEnded=false;


function gameOver(reason){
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
    try{ if(typeof applyDistrictSpawn==='function') applyDistrictSpawn(); }catch(e){}
    playerSpeed=0; steering=0;

    // убираем всех "лишних" полицейских, добавленных за чекпоинты,
    // оставляем только первую машину и возвращаем её на старт
    for(let i=policeCars.length-1;i>0;i--){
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
            if(!withinDistrict(tx,tz,10)) continue;
            if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
            p0.car.position.set(tx, getRoadY(tx,tz), tz);
            const pr=policeProjectToRoad(tx,tz); if(pr){ p0.street=pr.street; p0.s=pr.s; }
            p0.lastX=tx; p0.lastZ=tz; p0.speed=0; p0.stuckT=0;
            break;
        }
    }catch(e){}

    currentCheckpoint=0; lap=1; score=0; wanted=0; wantedMilestone=0; updateStarsUI();
    activateCheckpoint();

    for(const car of trafficCars){
        const spot = findClearSpawnWeighted(TRAFFIC_RADIUS, 90);
        if(!spot) continue;
        const direction = spot.street.oneWay ? 1 : (Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car, spot.street, spot.s, direction);
    }

    gameEnded=false; paused=false;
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

    debugPanel.textContent =
        `chunk ${pcx}:${pcz}   завантажено чанків: ${loadedChunks.size}\n` +
        line2 + '\n' +
        `трафік: ${trafficCars.length}   FPS: ${Math.round(fpsSmoothed)}`;
}

function animate(now){
    requestAnimationFrame(animate);
    let dt=(now-lastTime)/1000; lastTime=now; dt=Math.min(dt,0.05);

    if(!paused && !gameEnded){
        updatePlayer(dt);
        try{audioEngine();}catch(e){}
        try{statTick(dt);}catch(e){}
        try{saveTick(dt);}catch(e){}
        updateChunkStreaming(dt, false);
        updateTraffic(dt);
        updatePolice(dt);
        updateCheckpoint();
        updateTrafficCollisions();
        updateChunkMovers(dt);
        updateDestructibles(dt);
        if(Math.abs(playerSpeed)>10){ score+=Math.floor(Math.abs(playerSpeed)*dt); const _ms=Math.floor(score/1000); if(_ms>wantedMilestone){ wantedMilestone=_ms; if(wanted>0){ {const _pw=wanted; wanted--; updateStarsUI();
    try{SAVE.stats.lost++; if(_pw>=3&&wanted===0)SAVE.stats.esc5=1; checkAch();}catch(e){}} showToast(t('starMinus'),'good'); } } }
    }

    updateCamera(dt);
    if(skyDome){ skyDome.position.set(camera.position.x,0,camera.position.z); if(skyDome.material.map) skyDome.material.map.offset.x+=dt*0.0006; }
    updateHUD();
    if(cpBeam.visible){ cpBeam.material.opacity=0.26+0.12*Math.sin(now*0.004); cpBeam.rotation.y+=dt*0.4; }
    updateDebugPanel(dt);
    drawMinimap();
    perfT+=dt;
    if(perfT>1){
        perfT=0;
        const curPR=renderer.getPixelRatio();
        if(fpsSmoothed<30&&curPR>1){ renderer.setPixelRatio(1); }
        else if(fpsSmoothed>55){ const cap=Math.min(devicePixelRatio,(typeof QCAP!=='undefined'?QCAP:1.5)); if(curPR<cap) renderer.setPixelRatio(cap); }
    }
    renderer.render(scene,camera);
}
window.__startGame=function(){
    const sp=document.getElementById('splash'); if(sp) sp.style.display='none';
    try{
        let dn=null; try{dn=localStorage.getItem('cc_district');}catch(e){}
        if(dn&&typeof buildCheckpointRoute==='function'){
            if(typeof applyDistrictSpawn==='function') applyDistrictSpawn();
            CHECKPOINT_ROUTE=buildCheckpointRoute();
            for(const cp of checkpoints){ scene.remove(cp); }
            checkpoints.length=0; currentCheckpoint=0; lap=1; score=0;
            createCheckpoints();
            CHECKPOINT_NAMES=CHECKPOINT_ROUTE.map(p=>nearestStreetName(p.x,p.z));
            for(const p of policeCars){
                for(let i=0;i<24;i++){
                    const a=Math.random()*Math.PI*2, r=130+Math.random()*70;
                    const tx=playerCar.position.x+Math.cos(a)*r, tz=playerCar.position.z+Math.sin(a)*r;
                    if(!withinDistrict(tx,tz,10)) continue;
                    if(circleHitsBuilding({x:tx,z:tz}, POLICE_RADIUS+0.6)) continue;
                    p.car.position.set(tx, getRoadY(tx,tz), tz);
                    const pr=policeProjectToRoad(tx,tz); if(pr){ p.street=pr.street; p.s=pr.s; }
                    p.lastX=tx; p.lastZ=tz; p.speed=0; p.stuckT=0;
                    break;
                }
            }
        }
    }catch(e){}
    try{ if(typeof gameEnded!=='undefined'&&gameEnded&&typeof restartGame==='function') restartGame(); }catch(e){}
    requestAnimationFrame(animate);
};
const SKIN_HEX={blue:0x1976d2,red:0xc02828,gold:0xd4af37,black:0x141416,chrome:0xc9ccd2};
const BONUS={ODESA2026:{skin:'gold'},NIGHT:{skin:'black'},CHROME:{skin:'chrome'},TURBO:{turbo:1},GHOST:{ghost:1}};
function applySkin(name){
    const hex=SKIN_HEX[name]; if(hex===undefined) return;
    const cur=window.__skinCur||0x1976d2;
    try{
        playerCar.traverse(o=>{
            if(o.isMesh&&o.material&&o.material.color&&o.material.color.getHex()===cur) o.material.color.setHex(hex);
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
function renderGarage(){
    const gr=document.getElementById('garageRow');
    if(!gr) return;
    gr.innerHTML='';
    for(const sk of SAVE.inv.skins){
        const btn=document.createElement('button');
        const hx=('000000'+SKIN_HEX[sk].toString(16)).slice(-6);
        btn.style.cssText='width:34px;height:22px;border-radius:6px;border:2px solid '+(SAVE.inv.cur===sk?'#ffd34d':'#555')+';background:#'+hx+';margin-right:6px;cursor:pointer;';
        btn.title=t('skin_'+sk);
        btn.addEventListener('click',()=>{ applySkin(sk); renderGarage(); });
        gr.appendChild(btn);
    }
}
const _sg0=window.__startGame;
window.__startGame=function(){ try{audioInit();}catch(e){} try{hideSettings();}catch(e){} try{statDistrict();}catch(e){} _sg0(); paused=false; try{writeSave();}catch(e){} };

// ================= stats & achievements =================
function statTick(dt){
    if(paused||gameEnded) return;
    try{
        const sp=Math.abs(playerSpeed||0);
        SAVE.stats.dist+=sp*dt;
        if(sp>SAVE.stats.top) SAVE.stats.top=sp;
        SAVE.stats.time+=dt;
        if(typeof score!=='undefined'&&score>SAVE.stats.best) SAVE.stats.best=score;
    }catch(e){}
}
function statDistrict(){
    try{
        const dn=localStorage.getItem('cc_district');
        const k=dn||'all';
        if(!SAVE.stats.distr.includes(k)){ SAVE.stats.distr.push(k); checkAch(); }
    }catch(e){}
}
function achCheckpoint(){
    try{
        SAVE.stats.cp++;
        if(SAVE.stats.cp%5===0){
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
function achLap(){ try{ SAVE.stats.laps++; checkAch(); writeSave(); }catch(e){} }
const ACH=[
 {id:'cp1',st:'cp',tg:1,skin:'red',nm:{uk:'Перша мітка',en:'First mark',ru:'Первая метка'},ds:{uk:'Візьми перший чекпоінт',en:'Take the first checkpoint',ru:'Возьми первый чекпоинт'}},
 {id:'cp25',st:'cp',tg:25,nm:{uk:"Кур'єр",en:'Courier',ru:'Курьер'},ds:{uk:'25 чекпоінтів',en:'25 checkpoints',ru:'25 чекпоинтов'}},
 {id:'cp100',st:'cp',tg:100,nm:{uk:'Легенда доставки',en:'Delivery legend',ru:'Легенда доставки'},ds:{uk:'100 чекпоінтів',en:'100 checkpoints',ru:'100 чекпоинтов'}},
 {id:'lap1',st:'laps',tg:1,nm:{uk:'Перше коло',en:'First lap',ru:'Первый круг'},ds:{uk:'Заверши коло',en:'Finish a lap',ru:'Заверши круг'}},
 {id:'lap3',st:'laps',tg:3,nm:{uk:'Кільцевий',en:'Racer',ru:'Кольцевой'},ds:{uk:'3 кола',en:'3 laps',ru:'3 круга'}},
 {id:'speed200',st:'top',tg:55.6,nm:{uk:'200 км/год',en:'200 km/h',ru:'200 км/ч'},ds:{uk:'Розженись до 200',en:'Hit 200 km/h',ru:'Разгонись до 200'}},
 {id:'dist50',st:'dist',tg:50000,skin:'chrome',nm:{uk:'Марафон',en:'Marathon',ru:'Марафон'},ds:{uk:'Проїдь 50 км',en:'Drive 50 km',ru:'Проедь 50 км'}},
 {id:'stars5',st:'maxW',tg:5,nm:{uk:'Ворог міста',en:'Menace',ru:'Враг города'},ds:{uk:'5 зірок розшуку',en:'5 wanted stars',ru:'5 звёзд розыска'}},
 {id:'survivor',st:'esc5',tg:1,skin:'black',nm:{uk:'Невидимка',en:'Ghost',ru:'Невидимка'},ds:{uk:'Скинь погоню з 5 зірок до нуля',en:'Drop pursuit from 5 stars to zero',ru:'Сбрось погоню с 5 звёзд до нуля'}},
 {id:'explorer',st:'distr',tg:4,skin:'gold',nm:{uk:'Дослідник',en:'Explorer',ru:'Исследователь'},ds:{uk:'Стартуй в усіх районах',en:'Start in every district',ru:'Стартуй во всех районах'}},
 {id:'veteran',st:'time',tg:1800,nm:{uk:'Ветеран',en:'Veteran',ru:'Ветеран'},ds:{uk:'30 хвилин за кермом',en:'30 minutes driving',ru:'30 минут за рулём'}},
 {id:'scorer',st:'best',tg:8000,nm:{uk:'Рекордсмен',en:'Record',ru:'Рекордсмен'},ds:{uk:'Рахунок 8000 за заїзд',en:'Score 8000 in a run',ru:'Счёт 8000 за заезд'}}
];
function achVal(a){ const v=SAVE.stats[a.st]; return Array.isArray(v)?v.length:(v||0); }
function checkAch(){
    try{
        const L=SAVE.settings.lang;
        for(const a of ACH){
            if(SAVE.ach[a.id]) continue;
            if(achVal(a)>=a.tg){
                SAVE.ach[a.id]=1; score+=1000;
                if(a.skin&&!SAVE.inv.skins.includes(a.skin)) SAVE.inv.skins.push(a.skin);
                showToast(t('achUnlock')+a.nm[L],'good');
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
        const v=achVal(a), done=!!SAVE.ach[a.id];
        const pc=Math.min(100,Math.round(v/a.tg*100));
        const vv=a.st==='dist'?Math.round(v/1000)+'км':(a.st==='time'?Math.round(v/60)+'хв':Math.round(v*10)/10);
        h+='<div style="margin:6px 0;font-size:13px;"><div>'+(done?'★ ':'')+'<b>'+a.nm[L]+'</b> <span style="color:#9fd0ff">'+vv+'/'+a.tg+'</span><br><span style="color:#bbb">'+a.ds[L]+'</span></div>'+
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
            if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; applyAll(); writeSave(); showToast(t('ready'),'good'); }
            else showToast(t('badCode'),'bad');
        }catch(e){ showToast(t('badCode'),'bad'); } };
        r.readAsText(f);
    }catch(e){}
}
function applyAll(){
    try{ applyLang(SAVE.settings.lang); }catch(e){}
    try{ QCAP=1+SAVE.settings.quality/100*0.5; renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(e){}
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
applyLang(SAVE.settings.lang);
camMode=SAVE.settings.cam||0;
QCAP=1+SAVE.settings.quality/100*0.5;
try{ renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(e){}
if(SAVE.inv.turbo) P_FWDMAX=78;
if(SAVE.inv.ghost) window.__ghost=1;
if(SAVE.inv.cur&&SAVE.inv.cur!=='blue'){ try{applySkin(SAVE.inv.cur);}catch(e){} }
initGear();
window.addEventListener('keydown',e=>{
    if(e.target&&(e.target.tagName==='INPUT'||e.target.tagName==='TEXTAREA')) return;
    if(e.code==='KeyC'&&!e.repeat){ try{toggleCam();}catch(err){} }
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
function saveDef(){ return {settings:{music:70,sfx:80,quality:100,lang:'uk',cam:0},stats:{dist:0,top:0,time:0,cp:0,laps:0,stars:0,lost:0,maxW:0,best:0,esc5:0,distr:[]},ach:{},inv:{skins:['blue'],codes:[],turbo:false,ghost:false,cur:'blue'}}; }
function loadSave(){ try{ const s=JSON.parse(localStorage.getItem(SAVE_KEY)); if(s&&s.settings&&s.stats&&s.inv){ SAVE=s; if(!SAVE.inv.skins.includes('blue'))SAVE.inv.skins.unshift('blue'); return; } }catch(e){} SAVE=saveDef(); }
function writeSave(){ try{ localStorage.setItem(SAVE_KEY,JSON.stringify(SAVE)); }catch(e){} }
let saveT=0;
function saveTick(dt){ saveT+=dt; if(saveT>10){ saveT=0; writeSave(); } }
let P_FWDMAX=60;
let camMode=0;
let QCAP=1.5;

// ================= LANG =================
const LANG={
uk:{settings:'Налаштування',music:'Музика',sfx:'Звуки',quality:'Якість графіки',camera:'Камера',chase:'Ззаду',cockpit:'Від водія',lang:'Мова гри',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активувати',badCode:'Невірний код',garage:'Гараж',resume:'До гри',exit:'Вийти',export:'Зберегти файл',import:'Завантажити',achT:'Досягнення',speed:'Швидкість',kmh:'км/год',score:'Очки',cp:'Чекпоінт',lap:'Коло',police:'Поліція',m:' м',here:'ви тут',scoreIs:'Рахунок:',gameover:'Гру закінчено',retry:'Ще раз',ready:'Готово! Можна грати',play:'Грати',distStart:'Район старту',allCity:'Вся Одеса',starPlus:'Увага! +1 зірка розшуку.',starMinus:'-1 зірка розшуку.',help:'W/S — газ/гальма, A/D — кермо. Обери район або грай по всій Одесі. Збирай чекпоінти, тікай від поліції.',bonus500:'Бонус +500 за серію!',newSkin:'Нова машинка: ',achUnlock:'Досягнення: ',skin_blue:'Синя',skin_red:'Червона',skin_gold:'Золота',skin_black:'Чорна',skin_chrome:'Хром'},
en:{settings:'Settings',music:'Music',sfx:'Sounds',quality:'Graphics',camera:'Camera',chase:'Chase',cockpit:'Driver',lang:'Language',bonus:'Bonus code',bonusPh:'Enter code…',redeem:'Redeem',badCode:'Wrong code',garage:'Garage',resume:'Resume',exit:'Exit',export:'Save file',import:'Load',achT:'Achievements',speed:'Speed',kmh:'km/h',score:'Score',cp:'Checkpoint',lap:'Lap',police:'Police',m:' m',here:'here',scoreIs:'Score:',gameover:'Game over',retry:'Retry',ready:'Ready! Go play',play:'Play',distStart:'Start district',allCity:'Whole Odessa',starPlus:'Wanted! +1 star.',starMinus:'-1 wanted star.',help:'W/S — gas/brake, A/D — steering. Pick a district or play whole Odessa. Collect checkpoints, escape police.',bonus500:'Streak bonus +500!',newSkin:'New car: ',achUnlock:'Achievement: ',skin_blue:'Blue',skin_red:'Red',skin_gold:'Gold',skin_black:'Black',skin_chrome:'Chrome'},
ru:{settings:'Настройки',music:'Музыка',sfx:'Звуки',quality:'Графика',camera:'Камера',chase:'Сзади',cockpit:'От водителя',lang:'Язык игры',bonus:'Бонус-код',bonusPh:'Введи код…',redeem:'Активировать',badCode:'Неверный код',garage:'Гараж',resume:'В игру',exit:'Выйти',export:'Сохранить файл',import:'Загрузить',achT:'Достижения',speed:'Скорость',kmh:'км/ч',score:'Очки',cp:'Чекпоинт',lap:'Круг',police:'Полиция',m:' м',here:'вы тут',scoreIs:'Счёт:',gameover:'Игра окончена',retry:'Ещё раз',ready:'Готово! Можно играть',play:'Играть',distStart:'Район старта',allCity:'Вся Одесса',starPlus:'Внимание! +1 звезда розыска.',starMinus:'-1 звезда розыска.',help:'W/S — газ/тормоз, A/D — руль. Выбери район или играй по всей Одессе. Собирай чекпоинты, уходи от полиции.',bonus500:'Бонус +500 за серию!',newSkin:'Новая машинка: ',achUnlock:'Достижение: ',skin_blue:'Синяя',skin_red:'Красная',skin_gold:'Золотая',skin_black:'Чёрная',skin_chrome:'Хром',}
};
function t(k){ try{ const L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; const d=LANG[L]||LANG.uk; return (d[k]!==undefined)?d[k]:((LANG.uk[k]!==undefined)?LANG.uk[k]:k); }catch(e){ return k; } }
function scoreWord(n){ n=Math.abs(Math.round(n))%100; const d=n%10; let L='uk'; try{ L=(SAVE&&SAVE.settings)?SAVE.settings.lang:'uk'; }catch(e){}
  if(L==='en'){ if(d===1&&n!==11) return 'point'; return 'points'; }
  if(L==='ru'){ if(n>10&&n<20) return 'очков'; if(d>1&&d<5) return 'очка'; if(d===1) return 'очко'; return 'очков'; }
  if(n>10&&n<20) return 'очок'; if(d>1&&d<5) return 'очки'; if(d===1) return 'очко'; return 'очок'; }
let AC=null, engOsc=null, engGain=null, musGain=null, sfxGain=null, musTimer=null, musStep=0;
function audioInit(){
    if(AC){ if(AC.state==='suspended') AC.resume(); return; }
    try{
        AC=new (window.AudioContext||window.webkitAudioContext)();
        engOsc=AC.createOscillator(); engOsc.type='sawtooth'; engOsc.frequency.value=60;
        const lp=AC.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=420;
        engGain=AC.createGain(); engGain.gain.value=0;
        engOsc.connect(lp); lp.connect(engGain); engGain.connect(AC.destination); engOsc.start();
        musGain=AC.createGain(); musGain.connect(AC.destination);
        sfxGain=AC.createGain(); sfxGain.connect(AC.destination);
        applyVolumes();
        musTimer=setInterval(musicStep,240);
    }catch(e){}
}
function applyVolumes(){
    if(!AC) return;
    try{
        musGain.gain.value=SAVE.settings.music/100*0.22;
        sfxGain.gain.value=SAVE.settings.sfx/100*0.5;
    }catch(e){}
}
function audioEngine(){
    if(!AC||!engGain) return;
    try{
        if(paused||gameEnded){ engGain.gain.setTargetAtTime(0,AC.currentTime,0.1); return; }
        const sp=Math.abs(playerSpeed||0);
        engOsc.frequency.setTargetAtTime(55+sp*2.2,AC.currentTime,0.05);
        const on=(keys.w||keys.W||keys.KeyW||keys.ArrowUp||joystickActive)?1:0.35;
        engGain.gain.setTargetAtTime(Math.min(0.4,0.05+sp*0.005)*on,AC.currentTime,0.08);
    }catch(e){}
}
function audioBlip(kind){
    if(!AC||!sfxGain) return;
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
    if(!AC||!sfxGain) return;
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
    if(!AC||!sfxGain) return;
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
const MUSNOTES=[110,130.8,146.8,164.8,196,164.8,146.8,130.8];
function musicStep(){
    if(!AC||paused||gameEnded||SAVE.settings.music<=0) return;
    try{
        const o=AC.createOscillator(), g=AC.createGain();
        o.type='triangle'; o.frequency.value=MUSNOTES[musStep%MUSNOTES.length]; musStep++;
        o.connect(g); g.connect(musGain);
        g.gain.setValueAtTime(0.55,AC.currentTime);
        g.gain.exponentialRampToValueAtTime(0.01,AC.currentTime+0.22);
        o.start(); o.stop(AC.currentTime+0.25);
    }catch(e){}
}
function initGear(){
    try{
    const pb=document.getElementById('pause');
    if(!pb||!pb.cloneNode) return;
    const nb=pb.cloneNode(true);
    pb.parentNode.replaceChild(nb,pb);
    nb.textContent='\u2699';
    nb.addEventListener('click',()=>{ try{audioBlip('good');}catch(e){} openSettings(); });
    }catch(e){} }
function applyLang(l){
  if(typeof SAVE!=='undefined'&&SAVE) SAVE.settings.lang=l;
  try{ document.documentElement.lang=l; }catch(e){}
  const set=(id,v)=>{ const e=document.getElementById(id); if(e) e.textContent=v; };
  set('L_speed',t('speed')); set('L_kmh',t('kmh')); set('L_score',t('score'));
  set('L_cp',t('cp')); set('L_lap',t('lap')); set('L_police',t('police'));
  const sb=document.getElementById('startBtn'); if(sb&&!sb.disabled) sb.textContent=t('play');
  const rt=document.getElementById('restart'); if(rt) rt.textContent=t('retry');
  const dn=document.getElementById('distName');
  if(dn){ try{ const cur=localStorage.getItem('cc_district'); dn.textContent=t('distStart')+' - '+(cur?cur.replace(' район',''):t('allCity')); }catch(e){} }
  try{ const hp=document.querySelector('.sp-help'); if(hp) hp.innerHTML=t('help'); }catch(e){}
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
    '<div style="font-size:22px;font-weight:bold;color:#ffd34d;text-shadow:0 0 14px #ff8800;margin-bottom:12px;text-align:center;">\u2699 '+t('settings')+'</div>'+
    '<div style="margin:8px 0;">'+t('music')+' <span id="vMus">'+s.music+'</span><br><input id="setMus" type="range" min="0" max="100" value="'+s.music+'" style="width:100%"></div>'+
    '<div style="margin:8px 0;">'+t('sfx')+' <span id="vSfx">'+s.sfx+'</span><br><input id="setSfx" type="range" min="0" max="100" value="'+s.sfx+'" style="width:100%"></div>'+
    '<div style="margin:8px 0;">'+t('quality')+' <span id="vQ">'+s.quality+'</span><br><input id="setQ" type="range" min="0" max="100" value="'+s.quality+'" style="width:100%"></div>'+
    '<div style="margin:10px 0;">'+t('camera')+': <button id="cam0">\uD83D\uDCF7 '+t('chase')+'</button> <button id="cam1">\uD83D\uDC64 '+t('cockpit')+'</button></div>'+
    '<div style="margin:10px 0;">'+t('lang')+': <button id="langUk">Українська</button> <button id="langEn">English</button> <button id="langRu">Русский</button></div>'+
    '<div style="margin:10px 0;">'+t('bonus')+':<br><input id="bonusIn" placeholder="'+t('bonusPh')+'" style="width:60%;padding:6px;border-radius:8px;border:1px solid #555;background:#141a22;color:#fff;"> <button id="bonusGo">'+t('redeem')+'</button></div>'+
    '<div style="margin:10px 0;">'+t('garage')+': <span id="garageRow"></span></div>'+
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:12px 0;"><button id="btnResume">'+t('resume')+'</button><button id="btnExit">'+t('exit')+'</button><button id="btnExport">'+t('export')+'</button><button id="btnImport">'+t('import')+'</button><input id="fileImp" type="file" accept=".json" style="display:none"></div>'+
    '<div style="margin:10px 0;font-size:18px;font-weight:bold;color:#ffd34d;">'+t('achT')+'</div>'+
    '<div id="achTable"></div>'+
    '</div>';
    document.body.appendChild(root);
    const gi=(id)=>document.getElementById(id);
    gi('setMus').addEventListener('input',(e)=>{ SAVE.settings.music=+e.target.value; gi('vMus').textContent=e.target.value; applyVolumes(); writeSave(); });
    gi('setSfx').addEventListener('input',(e)=>{ SAVE.settings.sfx=+e.target.value; gi('vSfx').textContent=e.target.value; applyVolumes(); writeSave(); });
    gi('setQ').addEventListener('input',(e)=>{ SAVE.settings.quality=+e.target.value; gi('vQ').textContent=e.target.value; QCAP=1+SAVE.settings.quality/100*0.5; try{ renderer.setPixelRatio(Math.min(devicePixelRatio,QCAP)); }catch(err){} writeSave(); });
    gi('cam0').addEventListener('click',()=>{ setCam(0); buildSettings(); });
    gi('cam1').addEventListener('click',()=>{ setCam(1); buildSettings(); });
    gi('langUk').addEventListener('click',()=>{ applyLang('uk'); writeSave(); buildSettings(); });
    gi('langEn').addEventListener('click',()=>{ applyLang('en'); writeSave(); buildSettings(); });
    gi('langRu').addEventListener('click',()=>{ applyLang('ru'); writeSave(); buildSettings(); });
    gi('bonusGo').addEventListener('click',()=>{ redeemCode(gi('bonusIn').value); buildSettings(); });
    gi('btnResume').addEventListener('click',()=>{ hideSettings(); if(!gameEnded) paused=false; });
    gi('btnExit').addEventListener('click',()=>{ hideSettings(); writeSave(); const sp=document.getElementById('splash'); if(sp) sp.style.display='flex'; paused=true; });
    gi('btnExport').addEventListener('click',()=>{ exportSave(); });
    gi('btnImport').addEventListener('click',()=>{ gi('fileImp').click(); });
    gi('fileImp').addEventListener('change',(e)=>{ importSave(e.target.files[0]); });
    renderGarage();
    if(typeof renderAch==='function') renderAch();
}
gameInit();

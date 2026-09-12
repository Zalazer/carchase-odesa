
'use strict';

/*@XINLINE:osm_data*/

/* =========================================================
   CONFIG — полная реальная выгрузка OSM (map.osm), площадь
   ~4.15 x 2.29 км. Координаты — метры от локального начала
   отсчёта (см. build_osm_data2.py), не GPS.
========================================================= */

const DIST_MIN_X = OSM_DATA.bounds.minX, DIST_MAX_X = OSM_DATA.bounds.maxX;
const DIST_MIN_Z = OSM_DATA.bounds.minZ, DIST_MAX_Z = OSM_DATA.bounds.maxZ;

const TRAFFIC_COUNT = 26;
const CHECKPOINT_COUNT = 12;

const CAR_SCALE = 0.76;
const PLAYER_RADIUS = 2.6;
const TRAFFIC_RADIUS = 2.25;
const POLICE_RADIUS = 2.4;

function withinDistrict(x, z, margin){
    margin = margin || 0;
    return x > DIST_MIN_X+margin && x < DIST_MAX_X-margin &&
           z > DIST_MIN_Z+margin && z < DIST_MAX_Z-margin;
}

/* =========================================================
   ПУТИ (ломаные) — общие утилиты для улиц/уклонов/мостов
========================================================= */

function buildPath(points){
    // защитная дедупликация почти совпадающих точек — реальные OSM-way
    // иногда содержат дублирующиеся узлы, из-за которых касательная
    // направления обнулялась и машины «разворачивало» поперёк дороги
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

function smoothstep01(a,b,x){
    const t = Math.max(0, Math.min(1, (x-a)/(b-a)));
    return t*t*(3-2*t);
}

/* =========================================================
   РЕЛЬЕФ — плоское плато с реальными уклонами (по тегу incline
   на настоящих спусках-«узвозах») и просевшими балками под
   реальными мостами (по тегу bridge=yes)
========================================================= */

function getBaseRipple(x,z){
    return Math.sin(x*0.02)*0.15 + Math.sin(z*0.023)*0.15;
}

const TERRAIN_FEATURES = []; // {path, influence, profile(t)}
const BRIDGES = [];          // {path, width, name}

const BRIDGE_RISE = 3.4;    // насколько полотно моста приподнимается над обычным уровнем в середине пролёта
const RAVINE_DEPTH = 3.0;   // насколько проседает земля/балка под мостом в середине пролёта

// Дуга: 0 на обоих концах моста (плавный стык с обычной дорогой),
// максимум в середине пролёта — так реальный мост и выглядит.
function archProfile(t){
    t = Math.max(0, Math.min(1, t));
    return Math.sin(t*Math.PI);
}

(function buildTerrainFeatures(){
    for(const r of OSM_DATA.roads){
        if(!r.incline && !r.bridge) continue;
        const points = [];
        for(let i=0;i<r.p.length;i+=2) points.push([r.p[i], r.p[i+1]]);
        const path = buildPath(points);
        if(path.total < 0.5) continue;

        if(r.bridge){
            TERRAIN_FEATURES.push({ path, influence:22, profile:(t)=> -RAVINE_DEPTH*archProfile(t) });
            BRIDGES.push({ path, width:r.w, name:r.name||null });
        }else if(r.incline){
            const grade = 0.11; // ~11% уклон — типично для одесских узвозов/спусков
            const drop = Math.min(20, path.total*grade);
            const down = r.incline === 'down';
            TERRAIN_FEATURES.push({
                path, influence:13,
                profile:(t)=> down ? -drop*t : -drop*(1-t)
            });
        }
    }
})();

function getTerrainY(x, z){
    let extra = 0;
    for(const f of TERRAIN_FEATURES){
        const d = distanceToPath(f.path, x, z);
        if(d < f.influence){
            const s = closestS(f.path, x, z);
            const t = f.path.total>0 ? s/f.path.total : 0;
            const blend = 1 - smoothstep01(0, f.influence, d);
            extra += f.profile(t)*blend;
        }
    }
    // страховка: несколько соседних мостов/уклонов не должны складываться
    // в неправдоподобно глубокий провал
    extra = THREE.MathUtils.clamp(extra, -8.5, 6);
    return getBaseRipple(x,z) + extra;
}

const ROAD_HEIGHT_OFFSET = 0.12;
function getRoadY(x, z){
    return getTerrainY(x, z) + ROAD_HEIGHT_OFFSET;
}

// Высота полотна конкретного моста в точке (x,z): плавно поднимается
// от уровня обычной дороги на въезде до максимума в середине пролёта —
// именно по ЭТОЙ функции едут машины, когда они физически на мосту.
function bridgeDeckYAt(bridge, x, z){
    const s = closestS(bridge.path, x, z);
    const t = bridge.path.total>0 ? s/bridge.path.total : 0;
    return getBaseRipple(x,z) + archProfile(t)*BRIDGE_RISE + ROAD_HEIGHT_OFFSET;
}

// Высота, по которой должна двигаться машина в точке (x,z) с учётом
// текущего курса heading (рад): если машина едет ВДОЛЬ полотна моста —
// поднимаем её на палубу; если пересекает ту же зону ПОПЕРЁК (едет по
// дороге, проходящей под мостом понизу) — оставляем на обычной земле.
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
    scene.fog = new THREE.Fog(0x87a6bd, 170, 640);
    camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, 0.1, 1800);
    renderer = new THREE.WebGLRenderer({ antialias:false, powerPreference:'high-performance', logarithmicDepthBuffer:true });
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = false;
    document.getElementById('game').appendChild(renderer.domElement);
}catch(e){
    document.getElementById('game').innerHTML =
        '<div style="color:white;padding:30px;font-family:Arial"><h2>Не удалось загрузить 3D-движок</h2>' +
        '<p>Проверь подключение к интернету и перезагрузи страницу.</p></div>';
    throw e;
}

scene.add(new THREE.HemisphereLight(0xbfdcff, 0x39402e, 1.4));
const sun = new THREE.DirectionalLight(0xffffff, 1.2);
sun.position.set(150,220,110);
scene.add(sun);

/* =========================================================
   MATERIALS
========================================================= */

const groundMat      = new THREE.MeshLambertMaterial({ color:0x33422f });
const roadMatMain    = new THREE.MeshLambertMaterial({ color:0x2c2f32, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
const roadMatService = new THREE.MeshLambertMaterial({ color:0x51544e, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
const roadMatPed     = new THREE.MeshLambertMaterial({ color:0xb9a97e, polygonOffset:true, polygonOffsetFactor:-4, polygonOffsetUnits:-4 });
const roadMatBridge  = new THREE.MeshLambertMaterial({ color:0x44403a });
const markMat        = new THREE.MeshBasicMaterial({ color:0xf4f4f0, polygonOffset:true, polygonOffsetFactor:-8, polygonOffsetUnits:-8 });
const buildingMat     = new THREE.MeshLambertMaterial({ vertexColors:true, side:THREE.DoubleSide });
const passageOpenMat = new THREE.MeshBasicMaterial({ color:0x0b0b0a });
const passageFrameMat= new THREE.MeshLambertMaterial({ color:0xe7dcc2 });

function roadMaterialFor(cls){
    if(cls==='service') return roadMatService;
    if(cls==='ped') return roadMatPed;
    return roadMatMain;
}

/* =========================================================
   МЕЛКОЗЕРНИСТЫЙ БАТЧЕР ГЕОМЕТРИИ — при тысячах объектов
   (зданий, дорог, арок) нельзя создавать по отдельному Mesh
   на каждый: это тысячи draw call'ов. Собираем всё в несколько
   больших BufferGeometry.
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
            const mesh = new THREE.Mesh(geometry, material);
            mesh.frustumCulled = false;
            scene.add(mesh);
            return mesh;
        }
    };
}

/* =========================================================
   WORLD DATA
========================================================= */

const buildings = [];       // {polygon, minX,maxX,minZ,maxZ} — только для коллизий
const trafficCars = [];
const checkpoints = [];
const destructibles = [];

/* =========================================================
   ПРОСТРАНСТВЕННАЯ СЕТКА ДЛЯ ЗДАНИЙ (коллизии на ~5000 домов)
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
   УЛИЦЫ — построены из полного реального экспорта OSM
========================================================= */

const STREETS = OSM_DATA.roads.map(r=>{
    const points=[];
    for(let i=0;i<r.p.length;i+=2) points.push([r.p[i], r.p[i+1]]);
    return { name:r.name||null, width:r.w, oneWay:!!r.o, cls:r.cls, bridge:!!r.bridge, points };
});
for(const st of STREETS) st.path = buildPath(st.points);

const DRIVABLE_STREETS = STREETS.filter(s => (s.cls==='main'||s.cls==='service') && s.path.total>10);
const MAIN_STREETS = STREETS.filter(s => s.cls==='main' && s.path.total>10);

/* =========================================================
   GROUND — крупный участок, поэтому сетка заметно крупнее шагом
========================================================= */

const GROUND_STEP = 15;
const GROUND_SEG_X = Math.max(4, Math.round((DIST_MAX_X-DIST_MIN_X)/GROUND_STEP));
const GROUND_SEG_Z = Math.max(4, Math.round((DIST_MAX_Z-DIST_MIN_Z)/GROUND_STEP));

function createGround(){
    const vertsPerRow = GROUND_SEG_X+1;
    const vertices=[], uvs=[], indices=[];
    for(let iz=0; iz<=GROUND_SEG_Z; iz++){
        const z = DIST_MIN_Z + (DIST_MAX_Z-DIST_MIN_Z)*iz/GROUND_SEG_Z;
        for(let ix=0; ix<=GROUND_SEG_X; ix++){
            const x = DIST_MIN_X + (DIST_MAX_X-DIST_MIN_X)*ix/GROUND_SEG_X;
            vertices.push(x, getTerrainY(x,z), z);
            uvs.push(ix/GROUND_SEG_X, iz/GROUND_SEG_Z);
        }
    }
    for(let iz=0; iz<GROUND_SEG_Z; iz++){
        for(let ix=0; ix<GROUND_SEG_X; ix++){
            const a=iz*vertsPerRow+ix, b=a+1, c=a+vertsPerRow, d=c+1;
            indices.push(a,c,b, b,c,d);
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs,2));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, groundMat);
    scene.add(mesh);
    return mesh;
}
const ground = createGround();

/* =========================================================
   ЗДАНИЯ — реальные контуры, выдавленные на реальную высоту,
   объединённые в один меш (иначе ~5000 draw call'ов)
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

function createBuildings(){
    const merger = createMeshMerger(buildingMat, true);

    for(const b of OSM_DATA.buildings){
        const pts = [];
        for(let i=0;i<b.p.length;i+=2) pts.push([b.p[i], b.p[i+1]]);

        const shape = new THREE.Shape();
        pts.forEach(([x,z],i)=>{ if(i===0) shape.moveTo(x,-z); else shape.lineTo(x,-z); });

        let geometry;
        try{
            geometry = new THREE.ExtrudeGeometry(shape, { depth:b.h, bevelEnabled:false, curveSegments:1 });
        }catch(e){ continue; }
        geometry.rotateX(-Math.PI/2);

        const posAttr = geometry.attributes.position;
        if(!posAttr) continue;
        const pos = posAttr.array;

        let baseY=-Infinity, minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
        for(const [x,z] of pts){
            const y=getTerrainY(x,z);
            if(y>baseY) baseY=y;
            if(x<minX)minX=x; if(x>maxX)maxX=x;
            if(z<minZ)minZ=z; if(z>maxZ)maxZ=z;
        }
        for(let i=1;i<pos.length;i+=3) pos[i]+=baseY;

        const idxAttr = geometry.index;
        let idxArr;
        if(idxAttr){
            idxArr = idxAttr.array;
        }else{
            // THREE.ExtrudeGeometry обычно НЕ индексирована — без этой
            // ветки idxArr оставался пустым и здание не получало НИ
            // ОДНОГО треугольника (при этом коллизия строится отдельно
            // от геометрии и продолжала работать) — именно поэтому дома
            // были полностью невидимы, а невидимая стена оставалась.
            const n = pos.length/3;
            idxArr = new Uint32Array(n);
            for(let i=0;i<n;i++) idxArr[i]=i;
        }

        const isLandmark = !!b.landmark;
        const hue = isLandmark?0.12:0.09+Math.random()*0.05;
        const sat = isLandmark?0.10:0.20+Math.random()*0.10;
        const light = isLandmark?0.74:0.42+Math.random()*0.14;
        const c = new THREE.Color().setHSL(hue,sat,light);

        merger.add(pos, idxArr, [c.r!==undefined?c.r:0.6, c.g!==undefined?c.g:0.5, c.b!==undefined?c.b:0.4]);

        const bIndex = buildings.length;
        buildings.push({ polygon:pts, minX,maxX,minZ,maxZ });
        addToGrid(bIndex, buildings[bIndex]);
    }

    merger.build();
}

/* =========================================================
   КОЛЛИЗИИ СО ЗДАНИЯМИ — с «дверным проёмом» на месте реальных
   арок (tunnel=building_passage), иначе машина не заедет во двор
========================================================= */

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

function circleHitsBuilding(position, radius){
    const x=position.x, z=position.z;
    if(nearAnyPassage(x,z)) return false;

    const candidates = queryGrid(x,z,radius+2);
    for(const idx of candidates){
        const b = buildings[idx];
        if(x < b.minX-radius || x > b.maxX+radius || z < b.minZ-radius || z > b.maxZ+radius) continue;
        if(pointInPolygon(x,z,b.polygon)) return true;
        if(distPointToPolygon(x,z,b.polygon) < radius) return true;
    }
    return false;
}

function moveWithBuildingCollision(object, dx, dz, radius){
    const oldX=object.position.x, oldZ=object.position.z;
    object.position.x += dx; object.position.z += dz;
    if(circleHitsBuilding(object.position, radius)){
        object.position.x=oldX; object.position.z=oldZ;
        return false;
    }
    return true;
}

/* =========================================================
   ДОРОЖНОЕ ПОЛОТНО — объединённые меши по классам + отдельно
   мосты (приподняты над реальной просевшей балкой)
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

function addRoadRibbon(merger, street, elevate){
    const path = street.path;
    if(path.total<0.3) return;
    const halfW = street.width/2;
    const stepLen = 3.5;
    const stepsCount = Math.max(2, Math.min(400, Math.round(path.total/stepLen)));

    const verts=[], idx=[];
    let firstEdge=null,lastEdge=null;

    for(let i=0;i<=stepsCount;i++){
        const s = path.total*i/stepsCount;
        const p = samplePath(path, s, false);
        const rx=-p.tz, rz=p.tx;
        const lx=p.x-rx*halfW, lz=p.z-rz*halfW;
        const rxp=p.x+rx*halfW, rzp=p.z+rz*halfW;

        const ly = elevate ? elevate(lx,lz) : getRoadY(lx,lz);
        const ry = elevate ? elevate(rxp,rzp) : getRoadY(rxp,rzp);

        verts.push(lx,ly,lz, rxp,ry,rzp);
        if(i===0) firstEdge={p,r:{x:rx,z:rz},y:(ly+ry)/2};
        if(i===stepsCount) lastEdge={p,r:{x:rx,z:rz},y:(ly+ry)/2};

        if(i<stepsCount){
            const n=i*2;
            idx.push(n,n+1,n+2, n+1,n+3,n+2);
        }
    }
    merger.add(verts, idx, [1,1,1]);

    if(firstEdge) addEndCap(merger, firstEdge.p, firstEdge.r, {x:-firstEdge.p.tx,z:-firstEdge.p.tz}, halfW, firstEdge.y);
    if(lastEdge) addEndCap(merger, lastEdge.p, lastEdge.r, {x:lastEdge.p.tx,z:lastEdge.p.tz}, halfW, lastEdge.y);
}

function createWorld(){
    const mergerMain = createMeshMerger(roadMatMain, false);
    const mergerService = createMeshMerger(roadMatService, false);
    const mergerPed = createMeshMerger(roadMatPed, false);
    const mergerBridge = createMeshMerger(roadMatBridge, false);
    const mergerMark = createMeshMerger(markMat, false);

    for(const street of STREETS){
        if(street.bridge){
            const bridgeRef = { path: street.path };
            addRoadRibbon(mergerBridge, street, (x,z)=>bridgeDeckYAt(bridgeRef,x,z));
        }else if(street.cls==='service'){
            addRoadRibbon(mergerService, street);
        }else if(street.cls==='ped'){
            addRoadRibbon(mergerPed, street);
        }else{
            addRoadRibbon(mergerMain, street);
        }

        if(street.cls==='main' && !street.bridge) addMarkings(mergerMark, street);
    }

    mergerMain.build();
    mergerService.build();
    mergerPed.build();
    mergerBridge.build();
    mergerMark.build();

    createBridgePiers();
}

function addMarkings(merger, street){
    const path = street.path;
    const markW=0.85, yOff=0.03, subLen=3.5;

    function line(perpOffset, dash, gap){
        for(let s=0; s<path.total; s+=dash+gap){
            const sEnd=Math.min(s+dash, path.total);
            const subSteps=Math.max(1, Math.round((sEnd-s)/subLen));
            for(let k=0;k<subSteps;k++){
                const sa=s+(sEnd-s)*k/subSteps, sb=s+(sEnd-s)*(k+1)/subSteps;
                const pa=samplePath(path,sa,false), pb=samplePath(path,sb,false);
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

function createBridgePiers(){
    for(const br of BRIDGES){
        const n = Math.max(1, Math.floor(br.path.total/14));
        for(let i=1;i<n;i++){
            const s = br.path.total*i/n;
            const p = samplePath(br.path, s, false);
            const y0 = bridgeDeckYAt(br, p.x, p.z);
            const yGround = getTerrainY(p.x,p.z);
            const h = Math.max(0.6, y0-yGround);
            const pier = new THREE.Mesh(
                new THREE.BoxGeometry(0.7, h, 0.7),
                new THREE.MeshLambertMaterial({ color:0x5a564c })
            );
            pier.position.set(p.x, yGround+h/2, p.z);
            scene.add(pier);
        }
        // перила по краям моста
        const railGeom = [];
        const steps = Math.max(2, Math.round(br.path.total/4));
        for(const side of [-1,1]){
            const verts=[], idx=[];
            for(let i=0;i<=steps;i++){
                const s = br.path.total*i/steps;
                const p = samplePath(br.path, s, false);
                const rx=-p.tz, rz=p.tx;
                const x = p.x+rx*side*(br.width/2);
                const z = p.z+rz*side*(br.width/2);
                const yBase = bridgeDeckYAt(br, x, z);
                verts.push(x,yBase,z, x,yBase+0.55,z);
                if(i<steps){ const n2=i*2; idx.push(n2,n2+1,n2+2, n2+1,n2+3,n2+2); }
            }
            const geometry = new THREE.BufferGeometry();
            geometry.setAttribute('position', new THREE.Float32BufferAttribute(verts,3));
            geometry.setIndex(idx);
            geometry.computeVertexNormals();
            const mesh = new THREE.Mesh(geometry, new THREE.MeshLambertMaterial({ color:0x2b2b28, side:THREE.DoubleSide }));
            mesh.frustumCulled=false;
            scene.add(mesh);
        }
    }
}

/* =========================================================
   АРКИ-ПРОХОДЫ СКВОЗЬ ЗДАНИЯ — по реальным tunnel=building_passage:
   тёмный проём + рама, ориентированные строго по направлению
   настоящего прохода (а не абстрактная «палка»)
========================================================= */

function createBuildingPassages(){
    const openMerger = createMeshMerger(passageOpenMat, false);
    const frameMerger = createMeshMerger(passageFrameMat, false);

    for(const p of OSM_DATA.passages){
        const dx=p.x2-p.x1, dz=p.z2-p.z1;
        const len=Math.hypot(dx,dz)||1;
        const tx=dx/len, tz=dz/len, rx=-tz, rz=tx;
        const midX=(p.x1+p.x2)/2, midZ=(p.z1+p.z2)/2;
        const w = p.w, h=3.3;
        const y = getTerrainY(midX,midZ);

        // тёмный проём — тонкая вертикальная пластина поперёк прохода
        {
            const hx = rx*w/2, hz = rz*w/2;
            const verts = [
                midX-hx, y, midZ-hz,
                midX+hx, y, midZ+hz,
                midX-hx, y+h, midZ-hz,
                midX+hx, y+h, midZ+hz
            ];
            openMerger.add(verts, [0,1,2,1,3,2], [0,0,0]);
        }

        // перемычка сверху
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

        // боковые "косяки"
        for(const side of [-1,1]){
            const cx = midX+rx*side*w/2, cz = midZ+rz*side*w/2;
            const hx = tx*0.3, hz = tz*0.3;
            const verts=[
                cx-hx,y,cz-hz, cx+hx,y,cz+hz,
                cx-hx,y+h,cz-hz, cx+hx,y+h,cz+hz
            ];
            frameMerger.add(verts, [0,1,2,1,3,2], [1,1,1]);
        }
    }

    openMerger.build();
    frameMerger.build();
}

/* =========================================================
   ТАБЛИЧКИ С НАЗВАНИЯМИ УЛИЦ — реальные названия из OSM,
   несколько штук вдоль каждой достаточно длинной улицы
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
function createStreetSign(x,z,text,rotY){
    const y = getTerrainY(x,z);
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08,0.08,2.7,6),
        new THREE.MeshLambertMaterial({ color:0x3a3a3a })
    );
    pole.position.set(x,y+1.35,z);
    scene.add(pole);

    let texture = signTextureCache.get(text);
    if(!texture){ texture = makeSignTexture(text); signTextureCache.set(text,texture); }
    const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.0,1.0),
        new THREE.MeshBasicMaterial({ map:texture, side:THREE.DoubleSide })
    );
    plane.position.set(x,y+2.55,z);
    plane.rotation.y = rotY;
    scene.add(plane);
}

function createStreetSigns(){
    const SIGN_SPACING = 140;
    let placed = 0;
    const MAX_SIGNS = 260;
    for(const st of MAIN_STREETS){
        if(!st.name) continue;
        const count = Math.max(1, Math.floor(st.path.total/SIGN_SPACING));
        for(let k=0;k<count && placed<MAX_SIGNS;k++){
            const s = (k+0.5)*st.path.total/count;
            const p = samplePath(st.path, s, false);
            const rx=-p.tz, rz=p.tx;
            const sx = p.x+rx*(st.width/2+2.0);
            const sz = p.z+rz*(st.width/2+2.0);
            if(circleHitsBuilding({x:sx,z:sz},1.2)) continue;
            createStreetSign(sx, sz, st.name, Math.atan2(p.tx,p.tz));
            placed++;
        }
    }
}

/* =========================================================
   ПЕШЕХОДНЫЕ ПЕРЕХОДЫ — по реальным точкам crossing, с
   направлением, привязанным к дороге ТОПОЛОГИЧЕСКИ (через
   общий узел OSM), а не через поиск ближайшей линии — иначе
   на плотных перекрёстках зебра иногда цеплялась не за ту
   улицу и рисовалась поперёк
========================================================= */

function createCrossings(){
    const merger = createMeshMerger(markMat, false);
    for(const c of OSM_DATA.crossings){
        let tx,tz,width;
        if(c.t){
            tx=c.t[0]; tz=c.t[1]; width=c.w;
        }else{
            let best=null, bestD=Infinity;
            for(const st of MAIN_STREETS){
                const d = distanceToPath(st.path, c.x, c.z);
                if(d<bestD){ bestD=d; best=st; }
            }
            if(!best || bestD>8) continue;
            const s = closestS(best.path, c.x, c.z);
            const p = samplePath(best.path, s, false);
            tx=p.tx; tz=p.tz; width=best.width;
        }
        drawCrosswalk(merger, c.x, c.z, tx, tz, width);
    }
    merger.build();
}

function drawCrosswalk(merger, cx, cz, tx, tz, roadWidth){
    const rx=-tz, rz=tx;
    const stripeCount=5;
    for(let i=0;i<stripeCount;i++){
        const off=(i-(stripeCount-1)/2)*1.05;
        const px=cx+tx*off, pz=cz+tz*off;
        const halfLen=roadWidth*0.42, halfW=0.32;
        const x1=px+rx*halfLen, z1=pz+rz*halfLen;
        const x2=px-rx*halfLen, z2=pz-rz*halfLen;
        const y=getRoadY(px,pz)+0.035;
        const verts=[
            x1-tx*halfW,y,z1-tz*halfW, x1+tx*halfW,y,z1+tz*halfW,
            x2-tx*halfW,y,z2-tz*halfW, x2+tx*halfW,y,z2+tz*halfW
        ];
        merger.add(verts, [0,1,2,1,3,2], [1,1,1]);
    }
}

/* =========================================================
   СВЕТОФОРЫ — по реальным точкам traffic_signals
========================================================= */

function createTrafficLight(x,z,facing){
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
    scene.add(group);
    destructibles.push({ mesh:group, radius:0.5, state:'standing', fallAngle:0, fallAxis:new THREE.Vector3(1,0,0), timer:0 });
}

function createTrafficLights(){
    const MAX_SIGNALS = 120;
    let n=0;
    for(const [x,z] of OSM_DATA.signals){
        if(n>=MAX_SIGNALS) break;
        createTrafficLight(x-2.2,z-2.2, Math.PI*0.75);
        createTrafficLight(x+2.2,z+2.2, -Math.PI*0.25);
        n++;
    }
}

/* =========================================================
   ДЕРЕВЬЯ
========================================================= */

function createTree(x,z){
    const group = new THREE.Group();
    const trunkHeight=2.0+Math.random()*1.2;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.15,0.22,trunkHeight,6), new THREE.MeshLambertMaterial({ color:0x5b3a22 }));
    trunk.position.y=trunkHeight/2; group.add(trunk);
    const foliageColor = new THREE.Color().setHSL(0.33+Math.random()*0.05,0.45,0.28+Math.random()*0.08);
    const tiers=2+Math.floor(Math.random()*2);
    for(let t=0;t<tiers;t++){
        const r=1.5-t*0.35;
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(r,1.5,7), new THREE.MeshLambertMaterial({ color:foliageColor }));
        foliage.position.y=trunkHeight+t*1.0+0.8;
        group.add(foliage);
    }
    group.position.set(x, getTerrainY(x,z), z);
    scene.add(group);
    destructibles.push({ mesh:group, radius:1.0, state:'standing', fallAngle:0, fallAxis:new THREE.Vector3(1,0,0), timer:0 });
}

function createScenery(){
    const MAX_TREES = 420;
    let n=0;
    for(const street of STREETS){
        if(n>=MAX_TREES) break;
        if(street.cls==='main') continue;
        const path = street.path;
        const halfW = street.width/2;
        for(let s=10; s<path.total-8 && n<MAX_TREES; s+=26+Math.random()*16){
            const p = samplePath(path,s,false);
            const rx=-p.tz, rz=p.tx;
            const side = Math.random()<0.5?-1:1;
            const tx=p.x+rx*side*(halfW+2.2), tz=p.z+rz*side*(halfW+2.2);
            if(!withinDistrict(tx,tz,4)) continue;
            if(circleHitsBuilding({x:tx,z:tz},1.3)) continue;
            createTree(tx,tz);
            n++;
        }
    }
    createTrafficLights();
    createCrossings();
    createBuildingPassages();
    createStreetSigns();
}

/* =========================================================
   РАЗРУШЕНИЕ ДЕКОРАЦИЙ
========================================================= */

const FALL_DURATION=0.55, VANISH_DELAY=0.9, VANISH_DURATION=0.5;

function updateDestructibles(dt){
    for(const d of destructibles){
        if(d.state==='gone') continue;
        if(d.state==='standing'){
            const dx=playerCar.position.x-d.mesh.position.x, dz=playerCar.position.z-d.mesh.position.z;
            const dist=Math.sqrt(dx*dx+dz*dz);
            if(dist<d.radius+PLAYER_RADIUS){
                d.state='falling'; d.timer=0;
                const awayX=-dx, awayZ=-dz;
                const len=Math.sqrt(awayX*awayX+awayZ*awayZ)||1;
                d.fallAxis.set(awayZ/len,0,-awayX/len);
                playerSpeed*=0.5; score=Math.max(0,score-200);
            }
            continue;
        }
        if(d.state==='falling'){
            d.timer+=dt;
            const t=Math.min(1,d.timer/FALL_DURATION);
            d.fallAngle=t*t*(3-2*t)*(Math.PI/2*1.05);
            d.mesh.quaternion.setFromAxisAngle(d.fallAxis, d.fallAngle);
            if(t>=1){ d.state='fallen'; d.timer=0; }
        }else if(d.state==='fallen'){
            d.timer+=dt;
            if(d.timer>=VANISH_DELAY){ d.state='vanishing'; d.timer=0; }
        }else if(d.state==='vanishing'){
            d.timer+=dt;
            const t=Math.min(1,d.timer/VANISH_DURATION);
            d.mesh.scale.setScalar(Math.max(0.001,1-t));
            if(t>=1){ d.state='gone'; scene.remove(d.mesh); }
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

function createCar(color){
    const group = new THREE.Group();
    group.userData.terrainVehicle = true;
    const s = CAR_SCALE;
    const body = createRoundedBoxMesh(3.3*s,1.15*s,5.8*s,0.5*s, new THREE.MeshLambertMaterial({ color }));
    body.position.y=0.78*s; group.add(body);
    const cabin = createRoundedBoxMesh(2.5*s,0.95*s,2.9*s,0.4*s, new THREE.MeshLambertMaterial({ color:0x202830 }));
    cabin.position.set(0,1.48*s,-0.35*s); group.add(cabin);
    const wheelGeometry = new THREE.CylinderGeometry(.55*s,.55*s,.35*s,10);
    const wheelMaterial = new THREE.MeshLambertMaterial({ color:0x111111 });
    const wheelPositions=[[-1.7*s,.55*s,-2*s],[1.7*s,.55*s,-2*s],[-1.7*s,.55*s,2*s],[1.7*s,.55*s,2*s]];
    for(const p of wheelPositions){
        const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
        wheel.rotation.z=Math.PI/2;
        wheel.position.set(p[0],p[1],p[2]);
        group.add(wheel);
    }
    scene.add(group);
    return group;
}

/* =========================================================
   ПОИСК БЕЗОПАСНОЙ ТОЧКИ НА ДОРОГЕ
========================================================= */

function findClearSpawn(streetList, radius, maxTries){
    for(let attempt=0; attempt<maxTries; attempt++){
        const street = streetList[Math.floor(Math.random()*streetList.length)];
        const s = Math.random()*street.path.total;
        const p = samplePath(street.path, s, false);
        if(circleHitsBuilding({x:p.x,z:p.z}, radius+0.6)) continue;
        return { street, s, p };
    }
    return null;
}

/* =========================================================
   PLAYER
========================================================= */

const playerCar = createCar(0x1976d2);

const playerStartStreet = MAIN_STREETS.reduce((best,st)=> !best||st.path.total>best.path.total?st:best, null);
const playerStartP = samplePath(playerStartStreet.path, playerStartStreet.path.total*0.15, false);

const initPlayerX = playerStartP.x, initPlayerZ = playerStartP.z;
playerCar.position.set(initPlayerX, getRoadY(initPlayerX,initPlayerZ), initPlayerZ);
playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);

let playerSpeed=0, steering=0;

/* =========================================================
   TRAFFIC
========================================================= */

function laneOffsetMagnitude(street){ return street.oneWay?0:street.width*0.27; }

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
        const car = createCar([0xc62828,0xf9a825,0xeeeeee,0x43a047,0x8e24aa,0xfb8c00][i%6]);
        const spot = findClearSpawn(DRIVABLE_STREETS, TRAFFIC_RADIUS, 60);
        if(!spot) continue;
        const direction = spot.street.oneWay ? 1 : (Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car, spot.street, spot.s, direction);
        trafficCars.push(car);
    }
}

function carDistanceTo(x1,z1,x2,z2){ const dx=x1-x2,dz=z1-z2; return Math.sqrt(dx*dx+dz*dz); }

function updateTrafficTerrain(car,dt){
    const sd=2.2, angle=car.rotation.y;
    const frontX=car.position.x+Math.sin(angle)*sd, frontZ=car.position.z+Math.cos(angle)*sd;
    const backX=car.position.x-Math.sin(angle)*sd, backZ=car.position.z-Math.cos(angle)*sd;
    const frontY=computeDrivingY(frontX,frontZ,angle), backY=computeDrivingY(backX,backZ,angle);
    const slope=Math.atan2(frontY-backY, sd*2);
    car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, slope, Math.min(1,8*dt));
    const targetY = computeDrivingY(car.position.x, car.position.z, angle);
    car.position.y = THREE.MathUtils.lerp(car.position.y, targetY, Math.min(1,12*dt));
}

function updateTrafficCar(car,dt){
    const street = car.userData.street, path=street.path;
    let dir = car.userData.direction;
    car.userData.s += car.userData.speed*dir*dt;
    if(car.userData.s<0){ car.userData.s=0; if(!street.oneWay) dir=car.userData.direction=1; }
    if(car.userData.s>path.total){ car.userData.s=path.total; if(!street.oneWay) dir=car.userData.direction=-1; }

    const p = samplePath(path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*dir;
    const targetX=p.x+rx*mag, targetZ=p.z+rz*mag;

    moveWithBuildingCollision(car, targetX-car.position.x, targetZ-car.position.z, TRAFFIC_RADIUS);
    car.rotation.y = Math.atan2(p.tx*dir, p.tz*dir);

    updateTrafficTerrain(car,dt);
    clampAboveTerrain(car, TRAFFIC_RADIUS, 0.05);
}

function updateTraffic(dt){ for(const car of trafficCars) updateTrafficCar(car,dt); }

/* =========================================================
   POLICE
========================================================= */

const policeStartStreet = MAIN_STREETS.reduce((best,st)=> !best||st.path.total>best.path.total?st:best, null);
const policeStartP = samplePath(policeStartStreet.path, policeStartStreet.path.total*0.85, false);

const policeCar = createCar(0xc62828);
policeCar.position.set(policeStartP.x, getRoadY(policeStartP.x,policeStartP.z), policeStartP.z);
let policeSpeed=0;

const policeLightBar = new THREE.Group();
const policeLightBase = new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.45), new THREE.MeshLambertMaterial({ color:0x202020 }));
policeLightBase.position.y=2.1; policeLightBar.add(policeLightBase);
const policeRedLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0xff0000 }));
policeRedLight.position.set(-.48,2.3,0); policeLightBar.add(policeRedLight);
const policeBlueLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0x222244 }));
policeBlueLight.position.set(.48,2.3,0); policeLightBar.add(policeBlueLight);
policeCar.add(policeLightBar);
const policeRedPoint = new THREE.PointLight(0xff0000,0,30); policeRedPoint.position.set(-.48,2.3,0); policeCar.add(policeRedPoint);
const policeBluePoint = new THREE.PointLight(0x0066ff,0,30); policeBluePoint.position.set(.48,2.3,0); policeCar.add(policeBluePoint);

function updatePoliceTerrain(dt){
    const sd=2.2, angle=policeCar.rotation.y;
    const frontX=policeCar.position.x+Math.sin(angle)*sd, frontZ=policeCar.position.z+Math.cos(angle)*sd;
    const backX=policeCar.position.x-Math.sin(angle)*sd, backZ=policeCar.position.z-Math.cos(angle)*sd;
    const frontY=computeDrivingY(frontX,frontZ,angle), backY=computeDrivingY(backX,backZ,angle);
    const slope=Math.atan2(frontY-backY, sd*2);
    policeCar.rotation.x = THREE.MathUtils.lerp(policeCar.rotation.x, slope, Math.min(1,8*dt));
    const sideD=1.8;
    const leftX=policeCar.position.x+Math.cos(angle)*sideD, leftZ=policeCar.position.z-Math.sin(angle)*sideD;
    const rightX=policeCar.position.x-Math.cos(angle)*sideD, rightZ=policeCar.position.z+Math.sin(angle)*sideD;
    const leftY=computeDrivingY(leftX,leftZ,angle), rightY=computeDrivingY(rightX,rightZ,angle);
    const sideSlope=Math.atan2(rightY-leftY, sideD*2);
    policeCar.rotation.z = THREE.MathUtils.lerp(policeCar.rotation.z, sideSlope, Math.min(1,8*dt));
    const targetY = computeDrivingY(policeCar.position.x, policeCar.position.z, angle);
    policeCar.position.y = THREE.MathUtils.lerp(policeCar.position.y, targetY, Math.min(1,12*dt));
}

function updatePolice(dt){
    const flashTime=performance.now()/1000;
    const flash=Math.floor(flashTime*6)%2;
    if(flash){ policeRedLight.material.color.set(0xff0000); policeBlueLight.material.color.set(0x222244); policeRedPoint.intensity=2.5; policeBluePoint.intensity=0; }
    else{ policeRedLight.material.color.set(0x330000); policeBlueLight.material.color.set(0x0066ff); policeRedPoint.intensity=0; policeBluePoint.intensity=2.5; }

    const dx=playerCar.position.x-policeCar.position.x, dz=playerCar.position.z-policeCar.position.z;
    const distance=Math.sqrt(dx*dx+dz*dz);

    if(distance<200){
        const targetAngle=Math.atan2(dx,dz);
        let diff=targetAngle-policeCar.rotation.y;
        while(diff>Math.PI) diff-=Math.PI*2;
        while(diff<-Math.PI) diff+=Math.PI*2;
        policeCar.rotation.y += diff*Math.min(1,5*dt);
        policeSpeed = THREE.MathUtils.lerp(policeSpeed,34,2*dt);
        const move=policeSpeed*dt;
        const dxMove=Math.sin(policeCar.rotation.y)*move, dzMove=Math.cos(policeCar.rotation.y)*move;
        if(!moveWithBuildingCollision(policeCar,dxMove,dzMove,POLICE_RADIUS)){
            const side1=moveWithBuildingCollision(policeCar,-dzMove*.8,dxMove*.8,POLICE_RADIUS);
            if(!side1) moveWithBuildingCollision(policeCar,dzMove*.8,-dxMove*.8,POLICE_RADIUS);
        }
    }else{
        policeSpeed=Math.max(0,policeSpeed-20*dt);
    }

    updatePoliceTerrain(dt);
    clampAboveTerrain(policeCar, POLICE_RADIUS, 0.05);
    if(distance<5) gameOver('Полиция поймала тебя!');
}

/* =========================================================
   CHECKPOINTS
========================================================= */

const CHECKPOINT_RADIUS=5.2, CHECKPOINT_TRIGGER_RADIUS=7.5, CHECKPOINT_HOVER=1.3;
let currentCheckpoint=0, lap=1;

function buildCheckpointRoute(){
    const route=[]; const usedStreets=new Set(); let tries=0;
    while(route.length<CHECKPOINT_COUNT && tries<600){
        tries++;
        const spot = findClearSpawn(MAIN_STREETS, CHECKPOINT_RADIUS, 1);
        if(!spot) continue;
        if(usedStreets.has(spot.street) && MAIN_STREETS.length>CHECKPOINT_COUNT) continue;
        usedStreets.add(spot.street);
        route.push({ x:spot.p.x, z:spot.p.z });
    }
    return route;
}
const CHECKPOINT_ROUTE = buildCheckpointRoute();
function getCheckpointPosition(index){ return CHECKPOINT_ROUTE[index % CHECKPOINT_ROUTE.length]; }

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
}

function updateCheckpoint(){
    const cp = checkpoints[currentCheckpoint];
    if(!cp) return;
    const dx=playerCar.position.x-cp.position.x, dz=playerCar.position.z-cp.position.z;
    const distance=Math.sqrt(dx*dx+dz*dz);
    if(distance<CHECKPOINT_TRIGGER_RADIUS){
        score+=500; currentCheckpoint++;
        if(currentCheckpoint>=checkpoints.length){ currentCheckpoint=0; lap++; score+=2000; }
        activateCheckpoint();
    }
}

/* =========================================================
   СТОЛКНОВЕНИЯ ИГРОКА С ТРАФИКОМ
========================================================= */

let collisionCooldown=0, buildingCollisionCooldown=0;

function updateTrafficCollisions(){
    if(collisionCooldown>0) return;
    for(const car of trafficCars){
        const distance = carDistanceTo(playerCar.position.x,playerCar.position.z, car.position.x,car.position.z);
        if(distance<4.4){
            collisionCooldown=1.0; playerSpeed*=0.35; score=Math.max(0,score-200);
            const dx=playerCar.position.x-car.position.x, dz=playerCar.position.z-car.position.z;
            const len=Math.sqrt(dx*dx+dz*dz)||1;
            playerCar.position.x += dx/len*1.3; playerCar.position.z += dz/len*1.3;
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

function updatePlayer(dt){
    const forward = keys.w||keys.W||keys.KeyW||keys.ArrowUp||joystickState.y<-0.2;
    const reverse = keys.s||keys.S||keys.KeyS||keys.ArrowDown||joystickState.y>0.2;
    const keyboardSteer = (keys.a||keys.A||keys.KeyA||keys.ArrowLeft?1:0) - (keys.d||keys.D||keys.KeyD||keys.ArrowRight?1:0);
    const joystickSteer = Math.abs(joystickState.x)>0.15?joystickState.x:0;
    const steeringInput = keyboardSteer!==0?keyboardSteer:joystickSteer;

    if(forward) playerSpeed += 34*dt;
    else if(reverse) playerSpeed -= 40*dt;
    else playerSpeed *= Math.pow(0.35,dt);

    playerSpeed = THREE.MathUtils.clamp(playerSpeed,-16,60);
    const speedFactor = Math.min(1, Math.abs(playerSpeed)/15);

    if(Math.abs(steeringInput)>0.01) steering += steeringInput*2.5*dt*Math.max(0.25,speedFactor);
    else steering *= Math.pow(0.05,dt);
    steering = THREE.MathUtils.clamp(steering,-0.78,0.78);

    playerCar.rotation.y += steering*speedFactor*dt*2.3;

    const move=playerSpeed*dt;
    const dx=Math.sin(playerCar.rotation.y)*move, dz=Math.cos(playerCar.rotation.y)*move;

    const moved = moveWithBuildingCollision(playerCar,dx,dz,PLAYER_RADIUS);
    if(!moved){
        playerSpeed*=0.15;
        if(buildingCollisionCooldown<=0){ score=Math.max(0,score-200); buildingCollisionCooldown=1.0; }
    }

    playerCar.position.x = THREE.MathUtils.clamp(playerCar.position.x, DIST_MIN_X+3, DIST_MAX_X-3);
    playerCar.position.z = THREE.MathUtils.clamp(playerCar.position.z, DIST_MIN_Z+3, DIST_MAX_Z-3);

    const targetY = computeDrivingY(playerCar.position.x, playerCar.position.z, playerCar.rotation.y);
    playerCar.position.y = THREE.MathUtils.lerp(playerCar.position.y, targetY, Math.min(1,12*dt));

    const sd=2.2;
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

    if(collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
    if(buildingCollisionCooldown>0){ buildingCollisionCooldown-=dt; if(buildingCollisionCooldown<0) buildingCollisionCooldown=0; }
}

/* =========================================================
   SCORE, CAMERA, MINIMAP (с кэшированной статической подложкой —
   при ~5000 зданий перерисовывать её каждый кадр слишком дорого),
   HUD, GAME STATE
========================================================= */

let score=0;

function updateCamera(dt){
    const offset = new THREE.Vector3(0,8,-15);
    offset.applyAxisAngle(new THREE.Vector3(0,1,0), playerCar.rotation.y);
    const target = playerCar.position.clone().add(offset);
    camera.position.lerp(target, 1-Math.pow(0.001,dt));
    const lookAt = playerCar.position.clone(); lookAt.y+=1;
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

    const pm = worldToMap(policeCar.position.x,policeCar.position.z);
    ctx.beginPath(); ctx.arc(pm.x,pm.y,3.5,0,Math.PI*2); ctx.fillStyle='#ff3030'; ctx.fill();

    const pl = worldToMap(playerCar.position.x,playerCar.position.z);
    ctx.save(); ctx.translate(pl.x,pl.y); ctx.rotate(-playerCar.rotation.y);
    ctx.beginPath(); ctx.moveTo(0,-7); ctx.lineTo(4.5,5); ctx.lineTo(0,3); ctx.lineTo(-4.5,5); ctx.closePath();
    ctx.fillStyle='#42a5ff'; ctx.fill(); ctx.restore();
}

function updateHUD(){
    const speed = Math.round(Math.abs(playerSpeed)*3.6);
    document.getElementById('speed').textContent = speed;
    document.getElementById('score').textContent = score;
    document.getElementById('checkpoint').textContent = `${currentCheckpoint+1} / ${checkpoints.length}`;
    document.getElementById('lap').textContent = lap;
    const dist = carDistanceTo(playerCar.position.x,playerCar.position.z, policeCar.position.x,policeCar.position.z);
    document.getElementById('police').textContent = dist<80 ? Math.round(dist)+' м' : 'далеко';
}

let paused=false, gameEnded=false;

function gameOver(reason){
    if(gameEnded) return;
    gameEnded=true;
    document.getElementById('message-title').textContent='Погоня окончена';
    document.getElementById('message-text').textContent=reason+' Очки: '+score;
    document.getElementById('message').style.display='block';
}

function restartGame(){
    playerCar.position.set(initPlayerX, getRoadY(initPlayerX,initPlayerZ), initPlayerZ);
    playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);
    playerSpeed=0; steering=0;

    policeCar.position.set(policeStartP.x, getRoadY(policeStartP.x,policeStartP.z), policeStartP.z);
    policeCar.rotation.y = Math.PI; policeSpeed=0;

    currentCheckpoint=0; lap=1; score=0;
    activateCheckpoint();

    for(const car of trafficCars){
        const spot = findClearSpawn(DRIVABLE_STREETS, TRAFFIC_RADIUS, 60);
        if(!spot) continue;
        const direction = spot.street.oneWay ? 1 : (Math.random()<0.5?1:-1);
        placeTrafficCarOnStreet(car, spot.street, spot.s, direction);
    }

    gameEnded=false; paused=false;
    document.getElementById('message').style.display='none';
    document.getElementById('pause').textContent='Ⅱ';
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

createBuildings();
createWorld();
createScenery();
createTraffic();
createCheckpoints();
buildMinimapStatic();

let lastTime = performance.now();
function animate(now){
    requestAnimationFrame(animate);
    let dt=(now-lastTime)/1000; lastTime=now; dt=Math.min(dt,0.05);

    if(!paused && !gameEnded){
        updatePlayer(dt);
        updateTraffic(dt);
        updatePolice(dt);
        updateCheckpoint();
        updateTrafficCollisions();
        updateDestructibles(dt);
        if(Math.abs(playerSpeed)>10) score+=Math.floor(Math.abs(playerSpeed)*dt);
    }

    updateCamera(dt);
    updateHUD();
    drawMinimap();
    renderer.render(scene,camera);
}
requestAnimationFrame(animate);


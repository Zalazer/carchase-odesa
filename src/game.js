
'use strict';

/*@XINLINE:osm_data*/

/* =========================================================
   CONFIG — реальные геоданные центра Одессы (OSM/Overpass),
   встроенные в OSM_DATA. Координаты — метры от локального
   начала отсчёта (см. build_osm_data.py), не GPS.
========================================================= */

const DIST_MIN_X = OSM_DATA.bounds.minX, DIST_MAX_X = OSM_DATA.bounds.maxX;
const DIST_MIN_Z = OSM_DATA.bounds.minZ, DIST_MAX_Z = OSM_DATA.bounds.maxZ;

const TRAFFIC_COUNT = 18;
const CHECKPOINT_COUNT = 10;

// Машины уменьшены, чтобы уверенно помещаться на настоящих узких
// улицах истоцентра — реальные дома не подгонялись под игру.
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
   РЕЛЬЕФ — этот конкретный участок исторического центра
   Одессы почти идеально плоский (плато), поэтому рельеф —
   едва заметная рябь, а не выдуманные холмы.
========================================================= */

function getTerrainY(x, z){
    return Math.sin(x*0.02)*0.15 + Math.sin(z*0.023)*0.15;
}

const ROAD_HEIGHT_OFFSET = 0.12;
function getRoadY(x, z){
    return getTerrainY(x, z) + ROAD_HEIGHT_OFFSET;
}

/* =========================================================
   ПРАВИЛО: ОБЪЕКТЫ СТРОГО НАД ЗЕМЛЁЙ
========================================================= */

function clampAboveTerrain(object, radius, minClearance){
    const x = object.position.x, z = object.position.z;
    const samples = [
        [x, z], [x+radius*0.7,z], [x-radius*0.7,z], [x,z+radius*0.7], [x,z-radius*0.7]
    ];
    let maxTerrainY = -Infinity;
    for(const [sx,sz] of samples){
        const ty = getTerrainY(sx,sz);
        if(ty>maxTerrainY) maxTerrainY = ty;
    }
    const minYAllowed = maxTerrainY + minClearance;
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
    scene.fog = new THREE.Fog(0x87a6bd, 180, 720);

    camera = new THREE.PerspectiveCamera(65, innerWidth/innerHeight, 0.1, 1800);

    renderer = new THREE.WebGLRenderer({
        antialias:false, powerPreference:'high-performance', logarithmicDepthBuffer:true
    });
    renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
    renderer.setSize(innerWidth, innerHeight);
    renderer.shadowMap.enabled = false;

    document.getElementById('game').appendChild(renderer.domElement);
}catch(e){
    document.getElementById('game').innerHTML =
        '<div style="color:white;padding:30px;font-family:Arial">' +
        '<h2>Не удалось загрузить 3D-движок</h2>' +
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
const markMat        = new THREE.MeshBasicMaterial({ color:0xf4f4f0, polygonOffset:true, polygonOffsetFactor:-8, polygonOffsetUnits:-8 });

function roadMaterialFor(cls){
    if(cls==='service') return roadMatService;
    if(cls==='ped') return roadMatPed;
    return roadMatMain;
}

/* =========================================================
   WORLD DATA
========================================================= */

const buildings = [];
const trafficCars = [];
const checkpoints = [];
const destructibles = [];

/* =========================================================
   ПУТИ (ломаные) — улицы как полилинии, а не сетка
========================================================= */

function buildPath(points){
    const segs = []; let total = 0;
    for(let i=0;i<points.length-1;i++){
        const [x1,z1]=points[i], [x2,z2]=points[i+1];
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
            const t = (d-seg.start)/seg.len;
            return {
                x: seg.x1+(seg.x2-seg.x1)*t, z: seg.z1+(seg.z2-seg.z1)*t,
                tx:(seg.x2-seg.x1)/seg.len, tz:(seg.z2-seg.z1)/seg.len
            };
        }
    }
    const last = path.segs[path.segs.length-1];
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

/* =========================================================
   УЛИЦЫ — построены из реального экспорта OpenStreetMap
========================================================= */

const STREETS = OSM_DATA.roads.map(r=>{
    const points = [];
    for(let i=0;i<r.p.length;i+=2) points.push([r.p[i], r.p[i+1]]);
    return {
        name: r.name || null,
        width: r.w,
        oneWay: !!r.o,
        cls: r.cls,
        isLoop:false,
        points
    };
});
for(const st of STREETS) st.path = buildPath(st.points);

const DRIVABLE_STREETS = STREETS.filter(s => s.cls==='main' || s.cls==='service');
const MAIN_STREETS = STREETS.filter(s => s.cls==='main');

/* =========================================================
   GROUND
========================================================= */

const GROUND_STEP = 7;
const GROUND_SEG_X = Math.max(4, Math.round((DIST_MAX_X-DIST_MIN_X)/GROUND_STEP));
const GROUND_SEG_Z = Math.max(4, Math.round((DIST_MAX_Z-DIST_MIN_Z)/GROUND_STEP));

function createGround(){
    const vertsPerRow = GROUND_SEG_X + 1;
    const vertices = [], uvs = [], indices = [];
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
            const a = iz*vertsPerRow+ix, b=a+1, c=a+vertsPerRow, d=c+1;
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
   ЗДАНИЯ — реальные контуры (полигоны) из OSM, выдавленные
   на реальную высоту (по тегам height / building:levels)
========================================================= */

function pointInPolygon(x, z, poly){
    let inside = false;
    for(let i=0, j=poly.length-1; i<poly.length; j=i++){
        const xi=poly[i][0], zi=poly[i][1];
        const xj=poly[j][0], zj=poly[j][1];
        const intersect = ((zi>z) !== (zj>z)) &&
            (x < (xj-xi)*(z-zi)/(zj-zi)+xi);
        if(intersect) inside = !inside;
    }
    return inside;
}

function distPointToPolygon(x, z, poly){
    let best = Infinity;
    const n = poly.length;
    for(let i=0;i<n;i++){
        const [x1,z1] = poly[i], [x2,z2] = poly[(i+1)%n];
        const dx=x2-x1, dz=z2-z1;
        const len2 = dx*dx+dz*dz || 1e-9;
        let t = ((x-x1)*dx+(z-z1)*dz)/len2;
        t = Math.max(0,Math.min(1,t));
        const px=x1+dx*t, pz=z1+dz*t;
        const d = Math.hypot(x-px,z-pz);
        if(d<best) best=d;
    }
    return best;
}

function createBuildingMesh(pts, height, isLandmark){
    const shape = new THREE.Shape();
    pts.forEach(([x,z], i)=>{
        if(i===0) shape.moveTo(x,-z); else shape.lineTo(x,-z);
    });

    let geometry;
    try{
        geometry = new THREE.ExtrudeGeometry(shape, { depth:height, bevelEnabled:false, curveSegments:1 });
    }catch(e){
        return; // на случай вырожденного/самопересекающегося контура — пропускаем
    }
    geometry.rotateX(-Math.PI/2);

    const hue = isLandmark ? 0.12 : 0.09+Math.random()*0.05;
    const sat = isLandmark ? 0.10 : 0.20+Math.random()*0.10;
    const light = isLandmark ? 0.74 : 0.42+Math.random()*0.14;
    const material = new THREE.MeshLambertMaterial({
        color: new THREE.Color().setHSL(hue,sat,light),
        side: THREE.DoubleSide
    });

    const mesh = new THREE.Mesh(geometry, material);

    let baseY = -Infinity, minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;
    for(const [x,z] of pts){
        const y = getTerrainY(x,z);
        if(y>baseY) baseY=y;
        if(x<minX)minX=x; if(x>maxX)maxX=x;
        if(z<minZ)minZ=z; if(z>maxZ)maxZ=z;
    }
    mesh.position.y = baseY;
    scene.add(mesh);

    buildings.push({ polygon: pts, minX,maxX,minZ,maxZ });
}

function createBuildings(){
    for(const b of OSM_DATA.buildings){
        const pts = [];
        for(let i=0;i<b.p.length;i+=2) pts.push([b.p[i], b.p[i+1]]);
        createBuildingMesh(pts, b.h, !!b.landmark);
    }
}

/* =========================================================
   КОЛЛИЗИИ СО ЗДАНИЯМИ — с «дверным проёмом» на месте
   реальных ворот арочных въездов во двор (OSM barrier=gate),
   иначе машина не смогла бы попасть ни в один двор.
========================================================= */

const GATE_PASS_RADIUS = 3.4;
function nearAnyGate(x, z){
    const r2 = GATE_PASS_RADIUS*GATE_PASS_RADIUS;
    for(const g of OSM_DATA.gates){
        const dx=x-g[0], dz=z-g[1];
        if(dx*dx+dz*dz < r2) return true;
    }
    return false;
}

function circleHitsBuilding(position, radius){
    const x = position.x, z = position.z;
    if(nearAnyGate(x,z)) return false;

    for(const b of buildings){
        if(x < b.minX-radius || x > b.maxX+radius ||
           z < b.minZ-radius || z > b.maxZ+radius) continue;
        if(pointInPolygon(x,z,b.polygon)) return true;
        if(distPointToPolygon(x,z,b.polygon) < radius) return true;
    }
    return false;
}

function moveWithBuildingCollision(object, dx, dz, radius){
    const oldX=object.position.x, oldZ=object.position.z;
    object.position.x += dx; object.position.z += dz;
    if(circleHitsBuilding(object.position, radius)){
        object.position.x = oldX; object.position.z = oldZ;
        return false;
    }
    return true;
}

/* =========================================================
   ДОРОЖНОЕ ПОЛОТНО — плотно по рельефу, с аккуратным скруглённым
   торцом на тупиках (а не «кривым треугольником»), разными
   цветами для проезжей части / дворового проезда / пешеходных
========================================================= */

function addEndCap(vertices, indices, point, r, outward, halfWidth, y){
    const segs = 8;
    const base = vertices.length/3;
    vertices.push(point.x, y, point.z);
    for(let i=0;i<=segs;i++){
        const a = Math.PI*i/segs;
        const px = point.x + r.x*(-halfWidth*Math.cos(a)) + outward.x*(halfWidth*Math.sin(a));
        const pz = point.z + r.z*(-halfWidth*Math.cos(a)) + outward.z*(halfWidth*Math.sin(a));
        vertices.push(px, y, pz);
    }
    for(let i=0;i<segs;i++){
        indices.push(base, base+2+i, base+1+i);
    }
}

function buildRoadMesh(street){
    const path = street.path;
    const halfW = street.width/2;
    const stepLen = 3.5;
    const stepsCount = Math.max(2, Math.round(path.total/stepLen));

    const vertices = [], indices = [];
    let firstEdge=null, lastEdge=null;

    for(let i=0;i<=stepsCount;i++){
        const s = path.total*i/stepsCount;
        const p = samplePath(path, s, false);
        const rx=-p.tz, rz=p.tx;

        const lx=p.x-rx*halfW, lz=p.z-rz*halfW;
        const rxp=p.x+rx*halfW, rzp=p.z+rz*halfW;
        const ly=getRoadY(lx,lz), ry=getRoadY(rxp,rzp);

        vertices.push(lx,ly,lz, rxp,ry,rzp);
        if(i===0) firstEdge = {p, r:{x:rx,z:rz}, y:(ly+ry)/2};
        if(i===stepsCount) lastEdge = {p, r:{x:rx,z:rz}, y:(ly+ry)/2};

        if(i<stepsCount){
            const n=i*2;
            indices.push(n,n+1,n+2);
            indices.push(n+1,n+3,n+2);
        }
    }

    // Аккуратные скруглённые торцы на концах — без «кривых треугольников»
    if(firstEdge){
        addEndCap(vertices, indices, firstEdge.p, firstEdge.r,
            {x:-firstEdge.p.tx, z:-firstEdge.p.tz}, halfW, firstEdge.y);
    }
    if(lastEdge){
        addEndCap(vertices, indices, lastEdge.p, lastEdge.r,
            {x:lastEdge.p.tx, z:lastEdge.p.tz}, halfW, lastEdge.y);
    }

    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();

    const material = roadMaterialFor(street.cls).clone();
    material.side = THREE.DoubleSide;
    const mesh = new THREE.Mesh(geometry, material);
    mesh.frustumCulled = false;
    scene.add(mesh);
}

function buildMarkingLine(street, perpOffset, dash, gap){
    const path = street.path;
    const markW=0.85, yOff=0.03, subLen=3;
    const vertices=[], indices=[]; let idx=0;

    for(let s=0; s<path.total; s+=dash+gap){
        const sEnd = Math.min(s+dash, path.total);
        const subSteps = Math.max(1, Math.round((sEnd-s)/subLen));
        for(let k=0;k<subSteps;k++){
            const sa=s+(sEnd-s)*k/subSteps, sb=s+(sEnd-s)*(k+1)/subSteps;
            const pa=samplePath(path,sa,false), pb=samplePath(path,sb,false);
            const ra=-pa.tz, rza=pa.tx, rb=-pb.tz, rzb=pb.tx;
            const ax=pa.x+ra*perpOffset, az=pa.z+rza*perpOffset;
            const bx=pb.x+rb*perpOffset, bz=pb.z+rzb*perpOffset;
            const ay=getRoadY(ax,az)+yOff, by=getRoadY(bx,bz)+yOff;
            const wxA=ra*markW/2, wzA=rza*markW/2, wxB=rb*markW/2, wzB=rzb*markW/2;
            vertices.push(ax-wxA,ay,az-wzA, ax+wxA,ay,az+wzA, bx-wxB,by,bz-wzB, bx+wxB,by,bz+wzB);
            indices.push(idx,idx+1,idx+2, idx+1,idx+3,idx+2);
            idx+=4;
        }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, markMat);
    mesh.frustumCulled=false;
    scene.add(mesh);
}

function createStreetMarkings(street){
    if(street.cls !== 'main') return; // дворовые/пешеходные — без разметки, различие только цветом
    if(street.oneWay){
        const edge = street.width/2 - 1.3;
        buildMarkingLine(street, -edge, street.path.total*2+10, 0);
        buildMarkingLine(street,  edge, street.path.total*2+10, 0);
    }else{
        buildMarkingLine(street, 0, 6, 6);
    }
}

function createWorld(){
    for(const street of STREETS){
        buildRoadMesh(street);
        createStreetMarkings(street);
    }
}

/* =========================================================
   ТАБЛИЧКИ С НАЗВАНИЯМИ УЛИЦ (реальные названия из OSM)
========================================================= */

function makeSignTexture(text){
    const canvas = document.createElement('canvas');
    canvas.width = 512; canvas.height = 128;
    const c = canvas.getContext('2d');
    c.fillStyle = '#f4f4ef'; c.fillRect(0,0,512,128);
    c.strokeStyle = '#1f3d24'; c.lineWidth = 8; c.strokeRect(5,5,502,118);
    c.fillStyle = '#16281a';
    c.font = 'bold 44px Arial';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    let fontSize = 44;
    while(c.measureText(text).width > 470 && fontSize>20){
        fontSize -= 2;
        c.font = 'bold '+fontSize+'px Arial';
    }
    c.fillText(text, 256, 64);
    return new THREE.CanvasTexture(canvas);
}

function createStreetSign(x, z, text, rotY){
    const y = getTerrainY(x,z);

    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.08,0.08,2.7,6),
        new THREE.MeshLambertMaterial({ color:0x3a3a3a })
    );
    pole.position.set(x, y+1.35, z);
    scene.add(pole);

    const texture = makeSignTexture(text);
    const plane = new THREE.Mesh(
        new THREE.PlaneGeometry(4.0, 1.0),
        new THREE.MeshBasicMaterial({ map:texture, side:THREE.DoubleSide })
    );
    plane.position.set(x, y+2.55, z);
    plane.rotation.y = rotY;
    scene.add(plane);
}

function createStreetSigns(){
    const byName = new Map();
    for(const st of MAIN_STREETS){
        if(!st.name) continue;
        const cur = byName.get(st.name);
        if(!cur || st.path.total > cur.path.total) byName.set(st.name, st);
    }
    for(const [name, st] of byName){
        const p = samplePath(st.path, st.path.total*0.5, false);
        const rx=-p.tz, rz=p.tx;
        const sx = p.x + rx*(st.width/2+2.0);
        const sz = p.z + rz*(st.width/2+2.0);
        if(circleHitsBuilding({x:sx,z:sz}, 1.2)) continue;
        createStreetSign(sx, sz, name, Math.atan2(p.tx,p.tz));
    }
}

/* =========================================================
   ПЕШЕХОДНЫЕ ПЕРЕХОДЫ — по реальным точкам crossing из OSM
========================================================= */

function drawCrosswalk(p, roadWidth){
    const rx=-p.tz, rz=p.tx;
    const stripeCount=5;
    const vertices=[], indices=[]; let idx=0;
    for(let i=0;i<stripeCount;i++){
        const off = (i-(stripeCount-1)/2)*1.05;
        const cx=p.x+p.tx*off, cz=p.z+p.tz*off;
        const halfLen=roadWidth*0.42, halfW=0.32;
        const x1=cx+rx*halfLen, z1=cz+rz*halfLen;
        const x2=cx-rx*halfLen, z2=cz-rz*halfLen;
        const y=getRoadY(cx,cz)+0.035;
        vertices.push(
            x1-p.tx*halfW,y,z1-p.tz*halfW, x1+p.tx*halfW,y,z1+p.tz*halfW,
            x2-p.tx*halfW,y,z2-p.tz*halfW, x2+p.tx*halfW,y,z2+p.tz*halfW
        );
        indices.push(idx,idx+1,idx+2, idx+1,idx+3,idx+2);
        idx+=4;
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(indices);
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, markMat);
    mesh.frustumCulled=false;
    scene.add(mesh);
}

function createCrossings(){
    for(const [cx,cz] of OSM_DATA.crossings){
        let best=null, bestD=Infinity;
        for(const st of MAIN_STREETS){
            const d = distanceToPath(st.path, cx, cz);
            if(d<bestD){ bestD=d; best=st; }
        }
        if(!best || bestD>9) continue;

        let bestS=0, bestSD=Infinity;
        for(let s=0; s<=best.path.total; s+=1.5){
            const p = samplePath(best.path, s, false);
            const d = Math.hypot(p.x-cx,p.z-cz);
            if(d<bestSD){ bestSD=d; bestS=s; }
        }
        drawCrosswalk(samplePath(best.path,bestS,false), best.width);
    }
}

/* =========================================================
   АРКИ-ВОРОТА ВО ДВОРЫ — по реальным точкам barrier=gate
========================================================= */

function createGateArches(){
    for(const [x,z] of OSM_DATA.gates){
        const y = getTerrainY(x,z);
        const lintel = new THREE.Mesh(
            new THREE.BoxGeometry(3.4, 0.45, 0.45),
            new THREE.MeshLambertMaterial({ color:0x2b2b28 })
        );
        lintel.position.set(x, y+3.1, z);
        scene.add(lintel);
    }
}

/* =========================================================
   СВЕТОФОРЫ — по реальным точкам traffic_signals из OSM
========================================================= */

function createTrafficLight(x, z, facing){
    const group = new THREE.Group();
    const poleHeight = 5.6;
    const pole = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11,0.14,poleHeight,8),
        new THREE.MeshLambertMaterial({ color:0x3a3d40 })
    );
    pole.position.y = poleHeight/2;
    group.add(pole);

    const head = new THREE.Mesh(
        new THREE.BoxGeometry(0.55,1.5,0.5),
        new THREE.MeshLambertMaterial({ color:0x1c1e20 })
    );
    head.position.y = poleHeight+0.55;
    group.add(head);

    const lightGeom = new THREE.CircleGeometry(0.17,12);
    const colors=[0xff2b2b,0xffd23f,0x2bff6a];
    for(let i=0;i<3;i++){
        const light = new THREE.Mesh(lightGeom, new THREE.MeshBasicMaterial({ color:colors[i] }));
        light.position.set(0, poleHeight+1.05-i*0.5, 0.26);
        group.add(light);
    }

    group.rotation.y = facing;
    group.position.set(x, getTerrainY(x,z), z);
    scene.add(group);

    destructibles.push({ mesh:group, radius:0.5, state:'standing', fallAngle:0, fallAxis:new THREE.Vector3(1,0,0), timer:0 });
    return group;
}

function createTrafficLights(){
    for(const [x,z] of OSM_DATA.signals){
        createTrafficLight(x-2.2, z-2.2, Math.PI*0.75);
        createTrafficLight(x+2.2, z+2.2, -Math.PI*0.25);
    }
}

/* =========================================================
   ДЕРЕВЬЯ ВДОЛЬ ПЕШЕХОДНЫХ И ДВОРОВЫХ УЧАСТКОВ
========================================================= */

function createTree(x, z){
    const group = new THREE.Group();
    const trunkHeight = 2.0+Math.random()*1.2;
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.15,0.22,trunkHeight,6),
        new THREE.MeshLambertMaterial({ color:0x5b3a22 })
    );
    trunk.position.y = trunkHeight/2;
    group.add(trunk);

    const foliageColor = new THREE.Color().setHSL(0.33+Math.random()*0.05,0.45,0.28+Math.random()*0.08);
    const tiers = 2+Math.floor(Math.random()*2);
    for(let t=0;t<tiers;t++){
        const r = 1.5-t*0.35;
        const foliage = new THREE.Mesh(new THREE.ConeGeometry(r,1.5,7), new THREE.MeshLambertMaterial({ color:foliageColor }));
        foliage.position.y = trunkHeight+t*1.0+0.8;
        group.add(foliage);
    }

    group.position.set(x, getTerrainY(x,z), z);
    scene.add(group);
    destructibles.push({ mesh:group, radius:1.0, state:'standing', fallAngle:0, fallAxis:new THREE.Vector3(1,0,0), timer:0 });
    return group;
}

function createScenery(){
    for(const street of STREETS){
        if(street.cls === 'main') continue; // деревья — вдоль дворов и пешеходных зон
        const path = street.path;
        const halfW = street.width/2;
        for(let s=10; s<path.total-8; s+=22+Math.random()*14){
            const p = samplePath(path, s, false);
            const rx=-p.tz, rz=p.tx;
            const side = Math.random()<0.5?-1:1;
            const tx = p.x+rx*side*(halfW+2.2);
            const tz = p.z+rz*side*(halfW+2.2);
            if(!withinDistrict(tx,tz,4)) continue;
            if(circleHitsBuilding({x:tx,z:tz}, 1.3)) continue;
            createTree(tx,tz);
        }
    }
    createTrafficLights();
    createCrossings();
    createGateArches();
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
            if(dist < d.radius+PLAYER_RADIUS){
                d.state='falling'; d.timer=0;
                const awayX=-dx, awayZ=-dz;
                const len=Math.sqrt(awayX*awayX+awayZ*awayZ)||1;
                d.fallAxis.set(awayZ/len,0,-awayX/len);
                playerSpeed *= 0.5;
                score = Math.max(0, score-200);
            }
            continue;
        }
        if(d.state==='falling'){
            d.timer+=dt;
            const t=Math.min(1,d.timer/FALL_DURATION);
            d.fallAngle = t*t*(3-2*t)*(Math.PI/2*1.05);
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

function createRoundedBoxMesh(width, height, depth, cornerRadius, material){
    const group = new THREE.Group();
    const r = Math.max(0.01, Math.min(cornerRadius, width/2-0.05, depth/2-0.05));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(Math.max(0.02,width-r*2), height, depth), material));
    group.add(new THREE.Mesh(new THREE.BoxGeometry(width, height, Math.max(0.02,depth-r*2)), material));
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

    const body = createRoundedBoxMesh(3.3*s, 1.15*s, 5.8*s, 0.5*s, new THREE.MeshLambertMaterial({ color }));
    body.position.y = 0.78*s;
    group.add(body);

    const cabin = createRoundedBoxMesh(2.5*s, 0.95*s, 2.9*s, 0.4*s, new THREE.MeshLambertMaterial({ color:0x202830 }));
    cabin.position.set(0, 1.48*s, -0.35*s);
    group.add(cabin);

    const wheelGeometry = new THREE.CylinderGeometry(.55*s,.55*s,.35*s,10);
    const wheelMaterial = new THREE.MeshLambertMaterial({ color:0x111111 });
    const wheelPositions = [
        [-1.7*s,.55*s,-2*s],[1.7*s,.55*s,-2*s],[-1.7*s,.55*s,2*s],[1.7*s,.55*s,2*s]
    ];
    for(const p of wheelPositions){
        const wheel = new THREE.Mesh(wheelGeometry, wheelMaterial);
        wheel.rotation.z = Math.PI/2;
        wheel.position.set(p[0],p[1],p[2]);
        group.add(wheel);
    }

    scene.add(group);
    return group;
}

/* =========================================================
   ПОИСК БЕЗОПАСНОЙ ТОЧКИ НА ДОРОГЕ (не внутри здания)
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

const playerStartStreet = MAIN_STREETS.reduce((best,st)=> !best || st.path.total>best.path.total ? st : best, null);
const playerStartP = samplePath(playerStartStreet.path, playerStartStreet.path.total*0.15, false);

const initPlayerX = playerStartP.x;
const initPlayerZ = playerStartP.z;
const initPlayerY = getRoadY(initPlayerX, initPlayerZ);

playerCar.position.set(initPlayerX, initPlayerY, initPlayerZ);
playerCar.rotation.y = Math.atan2(playerStartP.tx, playerStartP.tz);

let playerSpeed = 0;
let steering = 0;

/* =========================================================
   TRAFFIC — движение по своей полосе вдоль реальных улиц
========================================================= */

function laneOffsetMagnitude(street){
    return street.oneWay ? 0 : street.width*0.27;
}

function placeTrafficCarOnStreet(car, street, s, direction){
    car.userData.street = street;
    car.userData.direction = direction;
    car.userData.s = s;
    if(!car.userData.speed) car.userData.speed = 6+Math.random()*7;

    const p = samplePath(street.path, s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*direction;
    const x=p.x+rx*mag, z=p.z+rz*mag;

    car.position.set(x, getRoadY(x,z), z);
    car.rotation.y = Math.atan2(p.tx*direction, p.tz*direction);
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

function carDistanceTo(x1,z1,x2,z2){
    const dx=x1-x2, dz=z1-z2;
    return Math.sqrt(dx*dx+dz*dz);
}

function updateTrafficTerrain(car, dt){
    const sampleDistance=2.2;
    const angle = car.rotation.y;
    const frontX=car.position.x+Math.sin(angle)*sampleDistance, frontZ=car.position.z+Math.cos(angle)*sampleDistance;
    const backX=car.position.x-Math.sin(angle)*sampleDistance, backZ=car.position.z-Math.cos(angle)*sampleDistance;
    const frontY=getRoadY(frontX,frontZ), backY=getRoadY(backX,backZ);
    const slope = Math.atan2(frontY-backY, sampleDistance*2);
    car.rotation.x = THREE.MathUtils.lerp(car.rotation.x, slope, Math.min(1,8*dt));
    const targetY = getRoadY(car.position.x, car.position.z);
    car.position.y = THREE.MathUtils.lerp(car.position.y, targetY, Math.min(1,12*dt));
}

function updateTrafficCar(car, dt){
    const street = car.userData.street;
    const path = street.path;
    let dir = car.userData.direction;

    car.userData.s += car.userData.speed*dir*dt;
    if(car.userData.s < 0){
        car.userData.s = 0;
        if(!street.oneWay) dir = car.userData.direction = 1;
    }
    if(car.userData.s > path.total){
        car.userData.s = path.total;
        if(!street.oneWay) dir = car.userData.direction = -1;
    }

    const p = samplePath(path, car.userData.s, false);
    const rx=-p.tz, rz=p.tx;
    const mag = laneOffsetMagnitude(street)*dir;
    const targetX = p.x+rx*mag, targetZ = p.z+rz*mag;

    moveWithBuildingCollision(car, targetX-car.position.x, targetZ-car.position.z, TRAFFIC_RADIUS);
    car.rotation.y = Math.atan2(p.tx*dir, p.tz*dir);

    updateTrafficTerrain(car, dt);
    clampAboveTerrain(car, TRAFFIC_RADIUS, 0.05);
}

function updateTraffic(dt){
    for(const car of trafficCars) updateTrafficCar(car, dt);
}

/* =========================================================
   POLICE
========================================================= */

const policeStartStreet = MAIN_STREETS.reduce((best,st)=> !best || st.path.total>best.path.total ? st : best, null);
const policeStartP = samplePath(policeStartStreet.path, policeStartStreet.path.total*0.85, false);

const policeCar = createCar(0xc62828);
policeCar.position.set(policeStartP.x, getRoadY(policeStartP.x,policeStartP.z), policeStartP.z);
policeCar.visible = true;
let policeSpeed = 0;

const policeLightBar = new THREE.Group();
const policeLightBase = new THREE.Mesh(new THREE.BoxGeometry(1.8,.18,.45), new THREE.MeshLambertMaterial({ color:0x202020 }));
policeLightBase.position.y = 2.1;
policeLightBar.add(policeLightBase);
const policeRedLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0xff0000 }));
policeRedLight.position.set(-.48,2.3,0);
policeLightBar.add(policeRedLight);
const policeBlueLight = new THREE.Mesh(new THREE.BoxGeometry(.75,.25,.4), new THREE.MeshBasicMaterial({ color:0x222244 }));
policeBlueLight.position.set(.48,2.3,0);
policeLightBar.add(policeBlueLight);
policeCar.add(policeLightBar);

const policeRedPoint = new THREE.PointLight(0xff0000,0,30);
policeRedPoint.position.set(-.48,2.3,0);
policeCar.add(policeRedPoint);
const policeBluePoint = new THREE.PointLight(0x0066ff,0,30);
policeBluePoint.position.set(.48,2.3,0);
policeCar.add(policeBluePoint);

function updatePoliceTerrain(dt){
    const sampleDistance=2.2;
    const angle = policeCar.rotation.y;
    const frontX=policeCar.position.x+Math.sin(angle)*sampleDistance, frontZ=policeCar.position.z+Math.cos(angle)*sampleDistance;
    const backX=policeCar.position.x-Math.sin(angle)*sampleDistance, backZ=policeCar.position.z-Math.cos(angle)*sampleDistance;
    const frontY=getRoadY(frontX,frontZ), backY=getRoadY(backX,backZ);
    const slope = Math.atan2(frontY-backY, sampleDistance*2);
    policeCar.rotation.x = THREE.MathUtils.lerp(policeCar.rotation.x, slope, Math.min(1,8*dt));

    const sideDistance=1.8;
    const leftX=policeCar.position.x+Math.cos(angle)*sideDistance, leftZ=policeCar.position.z-Math.sin(angle)*sideDistance;
    const rightX=policeCar.position.x-Math.cos(angle)*sideDistance, rightZ=policeCar.position.z+Math.sin(angle)*sideDistance;
    const leftY=getRoadY(leftX,leftZ), rightY=getRoadY(rightX,rightZ);
    const sideSlope = Math.atan2(rightY-leftY, sideDistance*2);
    policeCar.rotation.z = THREE.MathUtils.lerp(policeCar.rotation.z, sideSlope, Math.min(1,8*dt));

    const targetY = getRoadY(policeCar.position.x, policeCar.position.z);
    policeCar.position.y = THREE.MathUtils.lerp(policeCar.position.y, targetY, Math.min(1,12*dt));
}

function updatePolice(dt){
    const flashTime = performance.now()/1000;
    const flash = Math.floor(flashTime*6)%2;
    if(flash){
        policeRedLight.material.color.set(0xff0000); policeBlueLight.material.color.set(0x222244);
        policeRedPoint.intensity=2.5; policeBluePoint.intensity=0;
    }else{
        policeRedLight.material.color.set(0x330000); policeBlueLight.material.color.set(0x0066ff);
        policeRedPoint.intensity=0; policeBluePoint.intensity=2.5;
    }

    const dx=playerCar.position.x-policeCar.position.x, dz=playerCar.position.z-policeCar.position.z;
    const distance = Math.sqrt(dx*dx+dz*dz);

    if(distance < 200){
        const targetAngle = Math.atan2(dx,dz);
        let diff = targetAngle-policeCar.rotation.y;
        while(diff>Math.PI) diff-=Math.PI*2;
        while(diff<-Math.PI) diff+=Math.PI*2;
        policeCar.rotation.y += diff*Math.min(1,5*dt);
        policeSpeed = THREE.MathUtils.lerp(policeSpeed,34,2*dt);

        const move = policeSpeed*dt;
        const dxMove=Math.sin(policeCar.rotation.y)*move, dzMove=Math.cos(policeCar.rotation.y)*move;
        if(!moveWithBuildingCollision(policeCar,dxMove,dzMove,POLICE_RADIUS)){
            const side1 = moveWithBuildingCollision(policeCar,-dzMove*.8,dxMove*.8,POLICE_RADIUS);
            if(!side1) moveWithBuildingCollision(policeCar,dzMove*.8,-dxMove*.8,POLICE_RADIUS);
        }
    }else{
        policeSpeed = Math.max(0, policeSpeed-20*dt);
    }

    updatePoliceTerrain(dt);
    clampAboveTerrain(policeCar, POLICE_RADIUS, 0.05);

    if(distance < 5) gameOver('Полиция поймала тебя!');
}

/* =========================================================
   CHECKPOINTS — только на настоящих проезжих улицах,
   вдали от зданий
========================================================= */

const CHECKPOINT_RADIUS = 5.2;
const CHECKPOINT_TRIGGER_RADIUS = 7.5;
const CHECKPOINT_HOVER = 1.3;
let currentCheckpoint=0, lap=1;

function buildCheckpointRoute(){
    const route = [];
    const usedStreets = new Set();
    let tries = 0;
    while(route.length < CHECKPOINT_COUNT && tries < 400){
        tries++;
        const spot = findClearSpawn(MAIN_STREETS, CHECKPOINT_RADIUS, 1);
        if(!spot) continue;
        if(usedStreets.has(spot.street) && MAIN_STREETS.length > CHECKPOINT_COUNT) continue;
        usedStreets.add(spot.street);
        route.push({ x:spot.p.x, z:spot.p.z });
    }
    return route;
}

const CHECKPOINT_ROUTE = buildCheckpointRoute();

function getCheckpointPosition(index){
    return CHECKPOINT_ROUTE[index % CHECKPOINT_ROUTE.length];
}

function createCheckpoints(){
    const geometry = new THREE.TorusGeometry(CHECKPOINT_RADIUS,.65,8,20);
    for(let i=0;i<CHECKPOINT_ROUTE.length;i++){
        const material = new THREE.MeshBasicMaterial({ color:0x00ff66 });
        const checkpoint = new THREE.Mesh(geometry, material);
        checkpoint.rotation.x = Math.PI/2;
        const p = getCheckpointPosition(i);
        checkpoint.position.set(p.x, getRoadY(p.x,p.z)+CHECKPOINT_HOVER, p.z);
        checkpoint.userData.active=false; checkpoint.userData.index=i;
        scene.add(checkpoint);
        checkpoints.push(checkpoint);
    }
    activateCheckpoint();
}

function activateCheckpoint(){
    checkpoints.forEach((cp,i)=>{
        cp.userData.active = (i===currentCheckpoint);
        cp.visible = (i===currentCheckpoint);
    });
}

function updateCheckpoint(){
    const cp = checkpoints[currentCheckpoint];
    if(!cp) return;
    const dx=playerCar.position.x-cp.position.x, dz=playerCar.position.z-cp.position.z;
    const distance = Math.sqrt(dx*dx+dz*dz);
    if(distance < CHECKPOINT_TRIGGER_RADIUS){
        score += 500;
        currentCheckpoint++;
        if(currentCheckpoint >= checkpoints.length){ currentCheckpoint=0; lap++; score+=2000; }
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
        if(distance < 4.4){
            collisionCooldown=1.0;
            playerSpeed *= 0.35;
            score = Math.max(0, score-200);
            const dx=playerCar.position.x-car.position.x, dz=playerCar.position.z-car.position.z;
            const len=Math.sqrt(dx*dx+dz*dz)||1;
            playerCar.position.x += dx/len*1.3;
            playerCar.position.z += dz/len*1.3;
            playerCar.position.y = getRoadY(playerCar.position.x, playerCar.position.z);
            break;
        }
    }
}

/* =========================================================
   CONTROLS
========================================================= */

const keys = {};
window.addEventListener('keydown', e=>{
    keys[e.key]=true; keys[e.code]=true;
    if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' '].includes(e.key)) e.preventDefault();
});
window.addEventListener('keyup', e=>{ keys[e.key]=false; keys[e.code]=false; });

const joystick = document.getElementById('joystick');
const stick = document.getElementById('stick');
let joystickActive=false;
const joystickState = { x:0, y:0 };

function joystickMove(clientX, clientY){
    const rect = joystick.getBoundingClientRect();
    const centerX = rect.left+rect.width/2, centerY = rect.top+rect.height/2;
    let sx=clientX-centerX, sy=clientY-centerY;
    const max = rect.width/2-30;
    const length = Math.sqrt(sx*sx+sy*sy);
    if(length>max){ sx=sx/length*max; sy=sy/length*max; }
    joystickState.x = -sx/max; joystickState.y = sy/max;
    stick.style.left = `calc(50% + ${sx}px)`;
    stick.style.top  = `calc(50% + ${sy}px)`;
}
function resetJoystick(){
    joystickActive=false; joystickState.x=0; joystickState.y=0;
    stick.style.left='50%'; stick.style.top='50%';
}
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
    const joystickSteer = Math.abs(joystickState.x)>0.15 ? joystickState.x : 0;
    const steeringInput = keyboardSteer!==0 ? keyboardSteer : joystickSteer;

    if(forward) playerSpeed += 34*dt;
    else if(reverse) playerSpeed -= 40*dt;
    else playerSpeed *= Math.pow(0.35,dt);

    playerSpeed = THREE.MathUtils.clamp(playerSpeed,-16,60);
    const speedFactor = Math.min(1, Math.abs(playerSpeed)/15);

    if(Math.abs(steeringInput)>0.01) steering += steeringInput*2.5*dt*Math.max(0.25,speedFactor);
    else steering *= Math.pow(0.05,dt);
    steering = THREE.MathUtils.clamp(steering,-0.78,0.78);

    playerCar.rotation.y += steering*speedFactor*dt*2.3;

    const move = playerSpeed*dt;
    const dx = Math.sin(playerCar.rotation.y)*move, dz = Math.cos(playerCar.rotation.y)*move;

    const moved = moveWithBuildingCollision(playerCar,dx,dz,PLAYER_RADIUS);
    if(!moved){
        playerSpeed *= 0.15;
        if(buildingCollisionCooldown<=0){ score=Math.max(0,score-200); buildingCollisionCooldown=1.0; }
    }

    playerCar.position.x = THREE.MathUtils.clamp(playerCar.position.x, DIST_MIN_X+3, DIST_MAX_X-3);
    playerCar.position.z = THREE.MathUtils.clamp(playerCar.position.z, DIST_MIN_Z+3, DIST_MAX_Z-3);

    const targetY = getRoadY(playerCar.position.x, playerCar.position.z);
    playerCar.position.y = THREE.MathUtils.lerp(playerCar.position.y, targetY, Math.min(1,12*dt));

    const sd=2.2;
    const frontX=playerCar.position.x+Math.sin(playerCar.rotation.y)*sd, frontZ=playerCar.position.z+Math.cos(playerCar.rotation.y)*sd;
    const backX=playerCar.position.x-Math.sin(playerCar.rotation.y)*sd, backZ=playerCar.position.z-Math.cos(playerCar.rotation.y)*sd;
    const frontY=getRoadY(frontX,frontZ), backY=getRoadY(backX,backZ);
    const slope = Math.atan2(frontY-backY, sd*2);
    playerCar.rotation.x = THREE.MathUtils.lerp(playerCar.rotation.x, slope, Math.min(1,8*dt));

    const sideD=2.2;
    const leftX=playerCar.position.x+Math.cos(playerCar.rotation.y)*sideD, leftZ=playerCar.position.z-Math.sin(playerCar.rotation.y)*sideD;
    const rightX=playerCar.position.x-Math.cos(playerCar.rotation.y)*sideD, rightZ=playerCar.position.z+Math.sin(playerCar.rotation.y)*sideD;
    const leftY=getRoadY(leftX,leftZ), rightY=getRoadY(rightX,rightZ);
    const sideSlope = Math.atan2(leftY-rightY, sideD*2);
    playerCar.rotation.z = THREE.MathUtils.lerp(playerCar.rotation.z, sideSlope, Math.min(1,8*dt));

    clampAboveTerrain(playerCar, PLAYER_RADIUS, 0.05);

    if(collisionCooldown>0){ collisionCooldown-=dt; if(collisionCooldown<0) collisionCooldown=0; }
    if(buildingCollisionCooldown>0){ buildingCollisionCooldown-=dt; if(buildingCollisionCooldown<0) buildingCollisionCooldown=0; }
}

/* =========================================================
   SCORE, CAMERA, MINIMAP, HUD, GAME STATE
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
const DIST_W = DIST_MAX_X-DIST_MIN_X, DIST_D = DIST_MAX_Z-DIST_MIN_Z;
const MINIMAP_SCALE = MINIMAP_SIZE/Math.max(DIST_W,DIST_D);
const MINIMAP_OFFSET_X = (MINIMAP_SIZE-DIST_W*MINIMAP_SCALE)/2;
const MINIMAP_OFFSET_Y = (MINIMAP_SIZE-DIST_D*MINIMAP_SCALE)/2;

function worldToMap(x,z){
    return { x:(x-DIST_MIN_X)*MINIMAP_SCALE+MINIMAP_OFFSET_X, y:(z-DIST_MIN_Z)*MINIMAP_SCALE+MINIMAP_OFFSET_Y };
}

function drawMinimap(){
    ctx.clearRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);
    ctx.fillStyle='#16201a'; ctx.fillRect(0,0,MINIMAP_SIZE,MINIMAP_SIZE);

    ctx.strokeStyle='#3a3d40'; ctx.lineCap='round'; ctx.lineJoin='round';
    for(const street of STREETS){
        if(street.cls==='ped') continue;
        ctx.lineWidth = Math.max(0.6, street.width*MINIMAP_SCALE*(street.cls==='service'?0.6:1));
        ctx.strokeStyle = street.cls==='service' ? '#4a4d46' : '#3a3d40';
        ctx.beginPath();
        street.points.forEach((p,i)=>{
            const m = worldToMap(p[0],p[1]);
            if(i===0) ctx.moveTo(m.x,m.y); else ctx.lineTo(m.x,m.y);
        });
        ctx.stroke();
    }

    ctx.fillStyle='#5b5147';
    for(const b of buildings){
        ctx.beginPath();
        b.polygon.forEach(([x,z],i)=>{
            const m = worldToMap(x,z);
            if(i===0) ctx.moveTo(m.x,m.y); else ctx.lineTo(m.x,m.y);
        });
        ctx.closePath();
        ctx.fill();
    }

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

    ctx.strokeStyle='rgba(255,255,255,.25)'; ctx.lineWidth=1;
    ctx.strokeRect(.5,.5,MINIMAP_SIZE-1,MINIMAP_SIZE-1);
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
    camera.aspect = innerWidth/innerHeight;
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

let lastTime = performance.now();
function animate(now){
    requestAnimationFrame(animate);
    let dt = (now-lastTime)/1000; lastTime=now; dt=Math.min(dt,0.05);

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


'use strict';
/* lib/sys_police_craft.js — полицейские КАТЕРА и ВЕРТОЛЁТЫ (подсистема GameSystems, v323).
 *
 * Правило владельца: если игрок на водном транспорте — полиция появляется на катерах с мигалками; если на воздушном
 * (вертолёт/самолёт) — на вертолётах с мигалками; на земле — обычные машины (это делает сама игра, src/18_police.js).
 * +1 полицейский за каждый чекпоинт и за каждую новую звезду розыска; общий потолок 20 на все виды считает игра
 * (policeTotal323 = машины + катера + вертолёты), здесь он дублируется как страховка.
 *
 * Берёт из игры только ключи api (контракт — шапка lib/systems.js): THREE, scene, getPlayer, getSpeed, getSave, getGroundY, waterLevel,
 * getWanted, isPaused, catchPlayer, setPoliceCraftList. Событие, которое слушает: spawnPolice {medium:'water'|'air'}.
 * Поимка — как у машин: ближе 6 м по горизонтали и разница высот < 3,5 м (борта крупнее машин и держатся кольцом) при розыске ≥ 1 → api.catchPlayer().
 * Подход фронтом: при двух и более бортах каждый получает свою «полосу» сбоку от линии на игрока (мешает проскочить мимо).
 * Модели — процедурные (боксы), без ассетов; мигалки — смена цвета раз в 0,22 с (без динамических источников света).
 */
GameSystems.register({
  name: 'police_craft',
  needs: ['THREE', 'scene', 'getPlayer', 'getSpeed', 'getSave', 'getGroundY', 'waterLevel', 'getWanted', 'isPaused', 'catchPlayer', 'setPoliceCraftList'],

  init(api) {
    this.list = [];
    this.t = 0;
    this.catchCD = 0;
    api.setPoliceCraftList(this.list);     // игра показывает их в HUD (расстояние, число) и на миникарте
    window.__policeCraft = this.list;
  },

  frame(dt, paused, api) {
    if (paused || !this.list.length) return;
    const player = api.getPlayer();
    if (!player) return;
    this.t += dt;
    this.catchCD = Math.max(0, this.catchCD - dt);
    const px = player.position.x, pz = player.position.z, py = player.position.y;
    const ps = Math.abs(api.getSpeed() || 0);
    const flash = (Math.floor(this.t / 0.22) % 2) === 0;
    const n = this.list.length;
    for (let i = 0; i < n; i++) {
      const c = this.list[i];
      if (c.kind === 'boat') this._stepBoat(c, dt, api, px, pz, ps, i, n);
      else this._stepHeli(c, dt, api, px, pz, py, ps, i, n);
      c.red.material.color.setHex(flash ? 0xff0000 : 0x330000);
      c.blue.material.color.setHex(flash ? 0x111133 : 0x3355ff);
    }
    // разъезд: борта не накладываются друг на друга
    for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) {
      const a = this.list[i].mesh.position, b = this.list[j].mesh.position;
      const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz);
      const min = (this.list[i].kind === 'heli' ? 5.5 : 6);
      if (d < min && Math.abs(a.y - b.y) < 4) {
        const k = (min - d) * 0.5 / (d || 1);
        this._moveSafe(this.list[i], api, a.x - dx * k, a.z - dz * k);
        this._moveSafe(this.list[j], api, b.x + dx * k, b.z + dz * k);
      }
    }
    // поимка
    if (this.catchCD <= 0 && api.getWanted() >= 1) {
      for (const c of this.list) {
        const p = c.mesh.position;
        if (Math.hypot(px - p.x, pz - p.z) < 6 && Math.abs(py - p.y) < 3.5) { this.catchCD = 3; api.catchPlayer(); break; }
      }
    }
  },

  on: {
    spawnPolice(e, api) {
      if (this.list.length >= 20) return;
      const player = api.getPlayer(); if (!player) return;
      if (e.medium === 'water') this._spawnBoat(api, player);
      else if (e.medium === 'air') this._spawnHeli(api, player);
    },
  },

  /* ---------- вспомогательное ---------- */
  _isWater(api, x, z) { return api.getGroundY(x, z) < api.waterLevel - 0.15; },

  _moveSafe(c, api, x, z) {       // толчок разъезда не должен выкинуть катер на сушу
    if (c.kind === 'boat' && !this._isWater(api, x, z)) return;
    c.mesh.position.x = x; c.mesh.position.z = z;
  },

  _target(c, api, px, pz, i, n) {  // цель с боковым смещением («фронтом»)
    const m = c.mesh.position;
    let tx = px, tz = pz;
    const dx = px - m.x, dz = pz - m.z, L = Math.hypot(dx, dz) || 1;
    if (n >= 2 && L > 25) {
      const nx = -dz / L, nz = dx / L, lane = (i % 3) - 1, off = lane * Math.min(14, L * 0.12);
      tx += nx * off; tz += nz * off;
    }
    return [tx, tz];
  },

  _turn(cur, want, maxStep) {
    let d = want - cur;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return cur + Math.max(-maxStep, Math.min(maxStep, d));
  },

  _stepBoat(c, dt, api, px, pz, ps, i, n) {
    const m = c.mesh, [tx, tz] = this._target(c, api, px, pz, i, n);
    const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz);
    let h = this._turn(m.rotation.y, want, 1.6 * dt);
    const target = dist > 40 ? Math.min(30, Math.max(16, ps * 0.9 + 8)) : Math.max(5, Math.min(ps * 0.9 + 3, dist * 0.6));
    c.speed += Math.max(-12 * dt, Math.min(8 * dt, target - c.speed));
    // проверка воды впереди; если берег — пробуем обогнуть
    const look = Math.max(6, c.speed * 0.6);
    let ok = this._isWater(api, m.position.x + Math.sin(h) * look, m.position.z + Math.cos(h) * look);
    if (!ok) {
      for (const off of [0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
        const hh = h + off;
        if (this._isWater(api, m.position.x + Math.sin(hh) * look, m.position.z + Math.cos(hh) * look)) { h = this._turn(h, hh, 2.4 * dt); ok = true; break; }
      }
    }
    m.rotation.y = h;
    if (ok) {
      const nx = m.position.x + Math.sin(h) * c.speed * dt, nz = m.position.z + Math.cos(h) * c.speed * dt;
      if (this._isWater(api, nx, nz)) { m.position.x = nx; m.position.z = nz; } else c.speed *= 0.5;
    } else { c.speed *= 0.6; m.rotation.y += 1.2 * dt; }
    m.position.y = api.waterLevel + 0.05 + Math.sin(this.t * 2.2 + i) * 0.06;
    m.rotation.z = Math.sin(this.t * 1.7 + i * 2) * 0.03;
  },

  _stepHeli(c, dt, api, px, pz, py, ps, i, n) {
    const m = c.mesh, [tx, tz] = this._target(c, api, px, pz, i, n);
    const dx = tx - m.position.x, dz = tz - m.position.z, dist = Math.hypot(dx, dz);
    const want = Math.atan2(dx, dz);
    m.rotation.y = this._turn(m.rotation.y, want, 1.8 * dt);
    const target = dist > 40 ? Math.min(30, Math.max(14, ps + 10)) : Math.max(0, Math.min(ps + 3, dist * 0.7));
    c.speed += Math.max(-14 * dt, Math.min(10 * dt, target - c.speed));
    m.position.x += Math.sin(m.rotation.y) * c.speed * dt;
    m.position.z += Math.cos(m.rotation.y) * c.speed * dt;
    const ground = Math.max(api.getGroundY(m.position.x, m.position.z), api.waterLevel);
    const wantY = Math.max(py + 1.5 + (i % 3) * 0.5, ground + 3);       // на высоте игрока (+1,5…2,5 м): иначе порог поимки по высоте (<3 м) недостижим
    m.position.y += (wantY - m.position.y) * Math.min(1, 1.4 * dt);
    c.rotor.rotation.y += dt * 38;
    c.tail.rotation.x += dt * 45;
    m.rotation.x = Math.max(-0.12, Math.min(0.12, c.speed * 0.004));   // лёгкий наклон носом вперёд на скорости
  },

  /* ---------- появление ---------- */
  _spawnBoat(api, player) {
    for (let k = 0; k < 40; k++) {
      const a = Math.random() * Math.PI * 2, r = 100 + Math.random() * 60;
      const x = player.position.x + Math.cos(a) * r, z = player.position.z + Math.sin(a) * r;
      if (!this._isWater(api, x, z) || !this._isWater(api, x + (player.position.x - x) * 0.12, z + (player.position.z - z) * 0.12)) continue;
      const c = this._makeBoat(api.THREE);
      c.mesh.position.set(x, api.waterLevel + 0.05, z);
      c.mesh.rotation.y = Math.atan2(player.position.x - x, player.position.z - z);
      api.scene.add(c.mesh); this.list.push(c); return c;
    }
    return null;
  },

  _spawnHeli(api, player) {
    const a = Math.random() * Math.PI * 2, r = 90 + Math.random() * 50;
    const x = player.position.x + Math.cos(a) * r, z = player.position.z + Math.sin(a) * r;
    const ground = Math.max(api.getGroundY(x, z), api.waterLevel);
    const c = this._makeHeli(api.THREE);
    c.mesh.position.set(x, Math.max(player.position.y + 6, ground + 12), z);
    c.mesh.rotation.y = Math.atan2(player.position.x - x, player.position.z - z);
    api.scene.add(c.mesh); this.list.push(c); return c;
  },

  /* ---------- модели ---------- */
  _mats(THREE) {
    if (!this._m) this._m = {
      blue: new THREE.MeshLambertMaterial({ color: 0x1b3f8f }), white: new THREE.MeshLambertMaterial({ color: 0xf2f4f8 }),
      dark: new THREE.MeshLambertMaterial({ color: 0x1a1d24 }), glass: new THREE.MeshLambertMaterial({ color: 0x20303f }),
    };
    return this._m;
  },
  _lights(THREE, g, y, z, w) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.14, 0.34), this._mats(THREE).dark); bar.position.set(0, y, z); g.add(bar);
    const red = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.2, 0.32), new THREE.MeshBasicMaterial({ color: 0xff0000 })); red.position.set(-w * 0.27, y + 0.13, z); g.add(red);
    const blue = new THREE.Mesh(new THREE.BoxGeometry(w * 0.42, 0.2, 0.32), new THREE.MeshBasicMaterial({ color: 0x111133 })); blue.position.set(w * 0.27, y + 0.13, z); g.add(blue);
    return [red, blue];
  },
  _makeBoat(THREE) {
    const M = this._mats(THREE), g = new THREE.Group();
    const add = (geo, mat, x, y, z) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); g.add(o); return o; };
    add(new THREE.BoxGeometry(2.4, 0.9, 6.0), M.blue, 0, 0.45, 0);
    add(new THREE.BoxGeometry(1.5, 0.8, 1.8), M.blue, 0, 0.5, 3.6);          // нос
    add(new THREE.BoxGeometry(2.3, 0.3, 5.4), M.white, 0, 1.0, -0.1);        // палуба
    add(new THREE.BoxGeometry(1.7, 1.0, 2.2), M.white, 0, 1.65, 0.3);        // рубка
    add(new THREE.BoxGeometry(1.72, 0.42, 0.6), M.glass, 0, 1.8, 1.2);       // стекло
    const [red, blue] = this._lights(THREE, g, 2.3, 0.3, 1.5);
    return { kind: 'boat', mesh: g, red, blue, speed: 0 };
  },
  _makeHeli(THREE) {
    const M = this._mats(THREE), g = new THREE.Group();
    const add = (geo, mat, x, y, z, p) => { const o = new THREE.Mesh(geo, mat); o.position.set(x, y, z); (p || g).add(o); return o; };
    add(new THREE.BoxGeometry(1.8, 1.5, 3.4), M.blue, 0, 0, 0);               // кабина
    add(new THREE.BoxGeometry(1.7, 0.7, 1.3), M.glass, 0, 0.25, 1.9);         // остекление носа
    add(new THREE.BoxGeometry(1.1, 1.0, 1.6), M.white, 0, 0.1, -2.4);         // хвостовая часть
    add(new THREE.BoxGeometry(0.4, 0.4, 3.4), M.white, 0, 0.3, -4.2);         // хвостовая балка
    add(new THREE.BoxGeometry(0.1, 1.1, 0.8), M.blue, 0, 0.9, -5.8);          // киль
    add(new THREE.BoxGeometry(0.1, 0.1, 3.8), M.dark, -0.85, -1.05, 0.2);     // полозья
    add(new THREE.BoxGeometry(0.1, 0.1, 3.8), M.dark, 0.85, -1.05, 0.2);
    add(new THREE.BoxGeometry(0.1, 0.3, 0.1), M.dark, -0.85, -0.9, 1.2); add(new THREE.BoxGeometry(0.1, 0.3, 0.1), M.dark, 0.85, -0.9, 1.2);
    const mast = add(new THREE.BoxGeometry(0.18, 0.5, 0.18), M.dark, 0, 1.0, 0);
    const rotor = new THREE.Group(); rotor.position.set(0, 1.28, 0); g.add(rotor);
    add(new THREE.BoxGeometry(9.2, 0.05, 0.34), M.dark, 0, 0, 0, rotor);
    add(new THREE.BoxGeometry(0.34, 0.05, 9.2), M.dark, 0, 0.001, 0, rotor);
    const tail = new THREE.Group(); tail.position.set(0.25, 0.9, -5.8); g.add(tail);
    add(new THREE.BoxGeometry(0.06, 1.5, 0.22), M.dark, 0, 0, 0, tail);
    const [red, blue] = this._lights(THREE, g, 0.95, 0.3, 1.5);
    return { kind: 'heli', mesh: g, red, blue, rotor, tail, speed: 0 };
  },
});

//# sourceURL=lib/sys_police_craft.js

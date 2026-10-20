'use strict';
/* lib/sys_heartbeat.js — эталонная (минимальная) подсистема и самопроверка проводки M0.
 * Считает кадры и события; результат — GameSystems.status() и window.__sysHeartbeat. Можно удалить из project.json → libs, когда появятся рабочие подсистемы.
 * Требует от игры: THREE, scene, getPlayer. Ничего не меняет в игре. */
GameSystems.register({
  name: 'heartbeat',
  needs: ['THREE', 'scene', 'getPlayer'],
  init(api) { this.counts = { frames: 0, checkpoint: 0, damage: 0 }; window.__sysHeartbeat = this.counts; },
  frame(dt, paused, api) { if (!paused) this.counts.frames++; },
  on: {
    checkpoint(e) { this.counts.checkpoint++; this.counts.lastCheckpoint = e; },
    damage(e) { this.counts.damage++; },
  },
});

//# sourceURL=lib/sys_heartbeat.js

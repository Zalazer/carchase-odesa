'use strict';
/* lib/systems.js — реестр подсистем игры (этап M0 модульности).
 *
 * ЗАЧЕМ. Новые возможности (время суток, море, частицы, звук, тени…) пишутся ОТДЕЛЬНЫМИ самодостаточными файлами lib/sys_*.js
 * и не лезут в переменные замыкания игры. Они общаются с игрой только через узкий явный интерфейс `api` (см. __gameApi() в src/24)
 * и через события. Так при усложнении игры не нужно разбирать старый код: контракт подсистемы виден в одном месте — в её файле.
 *
 * КОНТРАКТ ПОДСИСТЕМЫ:
 *   GameSystems.register({
 *     name: 'timeofday',                 // уникальное имя
 *     needs: ['scene','sun','THREE'],     // ключи api, без которых подсистема не стартует (проверяется при start)
 *     init(api) {...},                    // один раз после загрузки игры (сцена и игрок уже созданы)
 *     frame(dt, paused, api) {...},       // каждый кадр (dt в секундах, <=0.05); paused=true на паузе/после конца игры
 *     on: { checkpoint(e, api){...}, damage(e, api){...} }   // события игры
 *   });
 * Ошибки подсистемы изолированы: исключение логируется ([SYS-ERR] имя), после 5 ошибок подсистема отключается; игра продолжает работать.
 *
 * СОБЫТИЯ, которые игра шлёт сейчас (GameSystems.emit): 'checkpoint' {collected,total,lap}, 'damage' {amount,icon}.
 * Новое событие = одна строка в нужном месте игры: if(typeof GameSystems!=='undefined') GameSystems.emit('имя', {…});
 *
 * Файл грузится ДО game.js; игра обращается к реестру только через проверку typeof, без реестра игра работает как раньше.
 */
const GameSystems = (function () {
  const MAX_ERR = 5;
  const list = [];
  let api = null, started = false;
  const log = (sys, where, e) => { try { console.error('[SYS-ERR] ' + sys.name + ' ' + where + ':', e && e.message ? e.message : e); } catch (_) {} };
  function guard(sys, where, fn) {
    if (sys.state !== 'ready') return;
    try { fn(); } catch (e) { sys.errors++; log(sys, where, e); if (sys.errors >= MAX_ERR) { sys.state = 'disabled'; try { console.error('[SYS-ERR] ' + sys.name + ' отключена после ' + MAX_ERR + ' ошибок'); } catch (_) {} } }
  }
  function register(def) {
    if (!def || typeof def.name !== 'string' || !def.name) throw new Error('GameSystems.register: нужно поле name');
    if (list.some((s) => s.name === def.name)) throw new Error('GameSystems.register: подсистема «' + def.name + '» уже зарегистрирована');
    const sys = { name: def.name, needs: def.needs || [], def, state: 'registered', errors: 0, frames: 0 };
    list.push(sys);
    if (started) initOne(sys);                        // регистрация после старта игры — сразу инициализируем
    return sys;
  }
  function initOne(sys) {
    const missing = sys.needs.filter((k) => !(k in api) || api[k] === undefined || api[k] === null);
    if (missing.length) { sys.state = 'failed'; sys.missing = missing; try { console.error('[SYS-ERR] ' + sys.name + ' не стартовала: в api нет ' + missing.join(', ')); } catch (_) {} return; }
    sys.state = 'ready';
    if (typeof sys.def.init === 'function') guard(sys, 'init', () => sys.def.init(api));
  }
  function start(gameApi) {
    if (started) return;
    api = gameApi || {}; started = true;
    for (const s of list) initOne(s);
  }
  function frame(dt, paused) {
    if (!started) return;
    for (const s of list) if (s.state === 'ready' && typeof s.def.frame === 'function') { s.frames++; guard(s, 'frame', () => s.def.frame(dt, !!paused, api)); }
  }
  function emit(name, payload) {
    if (!started) return;
    for (const s of list) { const h = s.def.on && s.def.on[name]; if (s.state === 'ready' && typeof h === 'function') guard(s, 'on.' + name, () => h.call(s.def, payload || {}, api)); }
  }
  const status = () => list.map((s) => ({ name: s.name, state: s.state, errors: s.errors, frames: s.frames, missing: s.missing || null }));
  return { register, start, frame, emit, status, get started() { return started; } };
})();

//# sourceURL=lib/systems.js

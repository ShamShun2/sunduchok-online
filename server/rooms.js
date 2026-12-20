/* Сундучок — серверная логика комнат для игры по сети.
   Одинаково работает в Supabase Edge Function (Deno) и в Node (локальные тесты).
   Состояние комнаты хранится целиком в одной строке таблицы rooms; карты соперников
   наружу не отдаются — каждый игрок получает только свой вид стола. */
(function (root) {
  'use strict';
  const S = (typeof module !== 'undefined' && module.exports && typeof require === 'function') ? require('./engine.js') : root.Sunduchok;
  const { Game, AI, SERVICES } = S;

  const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const BOT_NAMES = ['Асель', 'Ерлан', 'Дана', 'Тимур', 'Айгерим', 'Нурлан', 'Мадина', 'Арман', 'Жанна', 'Бауыржан'];
  const LEVELS = ['easy', 'normal', 'hard'];
  const err = (error, status) => ({ status: status || 400, json: { ok: false, error } });

  function newCode() { let c = ''; for (let i = 0; i < 5; i++) c += ALPH[Math.floor(Math.random() * ALPH.length)]; return c; }
  function cleanName(n) { return String(n || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 16) || 'Игрок'; }
  const tokOk = t => typeof t === 'string' && /^[A-Za-z0-9_-]{16,64}$/.test(t);
  const codeOk = c => typeof c === 'string' && /^[A-Z0-9]{5}$/.test(c);

  function view(room, token, v) {
    const me = room.seats.findIndex(s => s.token === token);
    const out = {
      code: room.code, phase: room.phase, v, me, host: room.host === token, level: room.level, round: room.round || 0,
      seats: room.seats.map((s, i) => ({ name: s.name, kind: s.kind, level: s.level, you: i === me, host: s.token === room.host })),
      game: null,
    };
    if (room.game) {
      const g = JSON.parse(JSON.stringify(room.game));
      delete g.aiPlan;
      for (const p of g.players) if (p.id !== me) p.hand = p.hand.map(() => 'XX');
      out.game = g;
    }
    return out;
  }

  function seatOf(room, token) { return room.seats.findIndex(s => s.token === token); }

  function startGame(room) {
    if (room.seats.length < 3) return { error: 'Нужно минимум 3 игрока' };
    const players = room.seats.map((s, i) => ({ name: s.name, kind: s.kind, level: s.level || room.level, color: i, coins: s.kind === 'human' ? 100 : 0 }));
    const g = new Game({ players });
    room.game = g.toJSON(); room.phase = 'game'; room.round = (room.round || 0) + 1;
    return {};
  }

  function tickGap(g) {
    const s = g.s;
    if (s.lastMiss != null && s.turn.step === 'rank') {
      const p = g.p(s.lastMiss);
      if (p.kind === 'human' && g.serviceState(p.id, 'retry').ok) return 4500;
    }
    return s.turn.step === 'rank' ? 900 : 650;
  }

  /* store: { get(code) -> {state, version}|null, create(code, state) -> bool,
              update(code, state, version) -> bool, notify(code, version), cleanup() } */
  async function handle(body, store, now) {
    now = now || Date.now();
    body = body || {};
    const { action, token } = body;
    if (!tokOk(token)) return err('Нет ключа игрока');

    if (action === 'create') {
      try { await store.cleanup(); } catch (e) { /* не важно */ }
      const level = LEVELS.includes(body.level) ? body.level : 'normal';
      for (let i = 0; i < 6; i++) {
        const code = newCode();
        const room = { code, host: token, phase: 'lobby', level, seats: [{ token, name: cleanName(body.name), kind: 'human' }], game: null, last: now, created: now, round: 0 };
        if (await store.create(code, room)) return { status: 200, json: { ok: true, view: view(room, token, 0) } };
      }
      return err('Не удалось создать комнату', 500);
    }

    const code = String(body.code || '').toUpperCase();
    if (!codeOk(code)) return err('Неверный код комнаты');

    if (action === 'state') {
      const row = await store.get(code);
      if (!row) return err('Комната не найдена', 404);
      return { status: 200, json: { ok: true, view: view(row.state, token, row.version) } };
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const row = await store.get(code);
      if (!row) return err('Комната не найдена', 404);
      const room = JSON.parse(JSON.stringify(row.state));
      const r = apply(room, action, body, token, now, row.version);
      if (r.error) return { status: 200, json: { ok: false, error: r.error, wait: r.wait, view: view(row.state, token, row.version) } };
      if (r.noop) return { status: 200, json: { ok: true, view: view(row.state, token, row.version) } };
      room.last = now;
      if (await store.update(code, room, row.version)) {
        try { await store.notify(code, row.version + 1); } catch (e) { /* клиенты всё равно опрашивают */ }
        return { status: 200, json: Object.assign({ ok: true, view: view(room, token, row.version + 1) }, r.out || {}) };
      }
    }
    return err('Сервер занят, попробуйте ещё раз', 409);
  }

  function apply(room, action, b, token, now, version) {
    const me = seatOf(room, token);
    const isHost = room.host === token;
    const lobby = room.phase === 'lobby';
    const g = room.game ? Game.fromJSON(room.game) : null;
    const save = () => { room.game = g.toJSON(); };

    switch (action) {
      case 'join': {
        const name = cleanName(b.name);
        if (me >= 0) { if (room.seats[me].name === name) return { noop: true }; room.seats[me].name = name; if (g) { g.p(me).name = name; save(); } return {}; }
        if (!lobby) return { error: 'Игра уже идёт — дождитесь следующей партии' };
        if (room.seats.length >= 8) return { error: 'В комнате уже 8 игроков' };
        room.seats.push({ token, name, kind: 'human' });
        return {};
      }
      case 'leave': {
        if (me < 0) return { noop: true };
        if (!lobby) {
          // в игре: место переходит компьютеру, чтобы партия не встала
          room.seats[me].kind = 'ai'; room.seats[me].token = null; room.seats[me].level = room.level;
          g.p(me).kind = 'ai'; g.p(me).level = room.level; save();
        } else room.seats.splice(me, 1);
        if (isHost) { const h = room.seats.find(s => s.kind === 'human' && s.token); room.host = h ? h.token : null; }
        return {};
      }
      case 'bot': {
        if (!isHost) return { error: 'Это может только создатель комнаты' };
        if (!lobby) return { error: 'Партия уже идёт' };
        if (b.add) {
          if (room.seats.length >= 8) return { error: 'Мест больше нет' };
          const used = new Set(room.seats.map(s => s.name));
          const name = BOT_NAMES.find(n => !used.has(n)) || 'Бот ' + (room.seats.length + 1);
          room.seats.push({ token: null, name, kind: 'ai', level: room.level });
        } else {
          const i = typeof b.seat === 'number' ? b.seat : room.seats.map(s => s.kind).lastIndexOf('ai');
          if (i < 0 || !room.seats[i] || room.seats[i].token === token) return { error: 'Некого убрать' };
          room.seats.splice(i, 1);
        }
        return {};
      }
      case 'level': {
        if (!isHost || !lobby) return { error: 'Это может только создатель комнаты' };
        if (!LEVELS.includes(b.level)) return { error: 'Нет такого уровня' };
        room.level = b.level; room.seats.forEach(s => { if (s.kind === 'ai') s.level = b.level; });
        return {};
      }
      case 'start':
      case 'again': {
        if (!isHost) return { error: 'Начать может только создатель комнаты' };
        if (action === 'start' && !lobby) return { noop: true };
        if (action === 'again' && !(g && g.over)) return { noop: true };
        return startGame(room);
      }
      case 'botify': {
        if (!isHost || lobby || !g) return { error: 'Это может только создатель комнаты' };
        const i = b.seat;
        if (!room.seats[i] || room.seats[i].kind !== 'human' || room.seats[i].token === token) return { error: 'Нельзя' };
        room.seats[i].kind = 'ai'; room.seats[i].token = null; room.seats[i].level = room.level;
        g.p(i).kind = 'ai'; g.p(i).level = room.level; save();
        return {};
      }
      case 'askRank': case 'askCount': case 'askSuits': case 'service': {
        if (!g || me < 0) return { error: 'Вы не в этой партии' };
        if (g.p(me).kind !== 'human') return { error: 'За вас уже играет компьютер' };
        let r;
        if (action === 'askRank') r = g.askRank(me, +b.target, String(b.rank));
        if (action === 'askCount') r = g.askCount(me, +b.count);
        if (action === 'askSuits') r = g.askSuits(me, Array.isArray(b.suits) ? b.suits.map(String) : []);
        if (action === 'service') {
          if (!SERVICES[b.key]) return { error: 'Нет такой услуги' };
          r = g.useService(me, b.key, { target: b.target == null ? null : +b.target, rank: b.rank });
          if (r.ok) { save(); return { out: { priv: r.priv } }; }
        }
        if (!r.ok) return { error: r.error };
        save();
        return {};
      }
      case 'tick': {
        if (!g || g.over) return { noop: true };
        if (typeof b.v === 'number' && b.v !== version) return { noop: true };
        const pid = g.s.cur;
        if (g.p(pid).kind !== 'ai') return { noop: true };
        const gap = tickGap(g), passed = now - (room.last || 0);
        if (passed < gap) return { error: 'рано', wait: gap - passed };
        const st = g.s.turn;
        if (st.step === 'rank' || !g.s.aiPlan) {
          const m = AI.choose(g, pid);
          if (!m) g.passTurn();
          else { g.s.aiPlan = m; g.askRank(pid, m.target, m.rank); }
        } else if (st.step === 'count') g.askCount(pid, g.s.aiPlan.suits.length);
        else g.askSuits(pid, g.s.aiPlan.suits);
        save();
        return {};
      }
      default:
        return { error: 'Неизвестное действие' };
    }
  }

  const api = { handle, view };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.SunduchokRooms = api;
})(typeof window !== 'undefined' ? window : globalThis);

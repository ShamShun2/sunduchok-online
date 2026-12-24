/* Сундучок — игровой движок (правила, ИИ, магазин).
   Работает и в браузере (window.Sunduchok), и в Node (module.exports) для тестов. */
(function (root) {
  'use strict';

  const RANKS = ['2', '3', '4', '5', '6', '7', '8', '9', '10', 'J', 'Q', 'K', 'A'];
  const RANK_SHORT = { J: 'В', Q: 'Д', K: 'К', A: 'Т' };
  const RANK_NAME = { J: 'Валет', Q: 'Дама', K: 'Король', A: 'Туз' };
  const SUITS = ['S', 'H', 'D', 'C'];
  const SUIT_SYM = { S: '♠', H: '♥', D: '♦', C: '♣' };
  const RED = { H: 1, D: 1 };

  const short = r => RANK_SHORT[r] || r;
  const rname = r => RANK_NAME[r] || r;
  const cid = (r, s) => r + s;
  const crank = c => c.slice(0, -1);
  const csuit = c => c.slice(-1);
  const pretty = c => short(crank(c)) + SUIT_SYM[csuit(c)];
  const suitsStr = arr => arr.map(s => SUIT_SYM[s]).join('');

  const SERVICES = {
    peek1:   { title: 'Подсмотреть 1 карту',  price: 20,  need: 'target', once: false, desc: 'Случайная карта из руки соперника — видишь только ты' },
    askRank: { title: 'Есть ли карта?',       price: 30,  need: 'target+rank', once: false, desc: 'Сколько карт нужного достоинства у соперника' },
    hint:    { title: 'Подсказка хода',       price: 30,  need: '', once: false, desc: 'Лучший ход по всему, что известно за столом' },
    swap:    { title: 'Обмен вслепую',         price: 60,  need: 'target', once: false, desc: 'Меняешься случайной картой с соперником' },
    retry:   { title: 'Повтор хода',           price: 50,  need: '', once: false, desc: 'Сразу после своего промаха — ходишь ещё раз' },
    peekAll: { title: 'Вся рука соперника',    price: 100, need: 'target', once: false, desc: 'Видишь все карты выбранного игрока' },
    shield:  { title: 'Щит',                   price: 40,  need: '', once: true,  desc: 'Раз за игру: если твои карты угадают, они останутся у тебя' },
    bonus:   { title: 'Бонус-ход',             price: 70,  need: '', once: true,  desc: 'Раз за игру: ходишь сразу, вне очереди' },
  };

  function shuffle(a, rnd) {
    for (let i = a.length - 1; i > 0; i--) {
      const j = Math.floor(rnd() * (i + 1));
      [a[i], a[j]] = [a[j], a[i]];
    }
    return a;
  }

  // ------------------------------------------------------------------ //
  //                               ИГРА                                  //
  // ------------------------------------------------------------------ //

  class Game {
    /* players: [{name, kind:'human'|'ai', level:'easy'|'normal'|'hard', coins}] */
    constructor(opts, rnd) {
      this.rnd = rnd || Math.random;
      if (!opts) return; // для fromJSON
      const n = opts.players.length;
      if (n < 3 || n > 8) throw new Error('Нужно от 3 до 8 игроков');
      const s = (this.s = {
        players: opts.players.map((p, i) => ({
          id: i, name: p.name, kind: p.kind, level: p.level || 'normal',
          color: p.color || i, coins: p.coins || 0, coinsStart: p.coins || 0,
          hand: [], chests: [], shield: false, shieldUsed: false, bonusUsed: false,
          stats: { asks: 0, hits: 0, taken: 0 },
        })),
        cur: 0, over: false, turn: emptyTurn(),
        known: {},      // публично известное: карта -> у кого
        facts: {},      // facts[pid][rank] = {none, min, not:[], exact, notSets:[]}
        usedThisTurn: {}, lastMiss: null, pendingBonus: null, turnNo: 1,
        events: [], seq: 0, winners: null,
      });
      // раздача
      const deck = shuffle(RANKS.flatMap(r => SUITS.map(x => cid(r, x))), this.rnd);
      const order = shuffle(s.players.map((_, i) => i), this.rnd);
      deck.forEach((c, i) => s.players[order[i % n]].hand.push(c));
      s.cur = order[0];
      this.emit('start', `Игра началась! Каждому раздали по ${Math.floor(52 / n)}${52 % n ? '–' + Math.ceil(52 / n) : ''} карт.`);
      for (const p of s.players) this.collectChests(p);
      this.emit('turn', `Ходит ${this.p(s.cur).name}`, { pid: s.cur });
      this.ensurePlayable();
    }

    static fromJSON(obj, rnd) { const g = new Game(null, rnd); g.s = obj; return g; }
    toJSON() { return this.s; }

    p(id) { return this.s.players[id]; }
    get cur() { return this.p(this.s.cur); }
    get over() { return this.s.over; }

    emit(type, text, extra) {
      const ev = Object.assign({ id: ++this.s.seq, type, text, turnNo: this.s.turnNo }, extra || {});
      this.s.events.push(ev);
      if (this.s.events.length > 400) this.s.events.splice(0, this.s.events.length - 400);
      return ev;
    }

    countRank(pid, r) { return this.p(pid).hand.filter(c => crank(c) === r).length; }
    targets(pid) { return this.s.players.filter(p => p.id !== pid && p.hand.length); }

    fact(pid, r) {
      const f = (this.s.facts[pid] = this.s.facts[pid] || {});
      return (f[r] = f[r] || { none: false, min: 0, not: [], exact: null, notSets: [] });
    }
    clearFacts(pid, r) { if (this.s.facts[pid]) delete this.s.facts[pid][r]; }
    knownAt(pid, r) {
      return Object.keys(this.s.known).filter(c => this.s.known[c] === pid && crank(c) === r);
    }

    collectChests(p) {
      const made = [];
      for (const r of RANKS) {
        if (p.hand.filter(c => crank(c) === r).length === 4) {
          p.hand = p.hand.filter(c => crank(c) !== r);
          p.chests.push(r);
          made.push(r);
          for (const x of SUITS) delete this.s.known[cid(r, x)];
          for (const q of this.s.players) this.clearFacts(q.id, r);
          this.emit('chest', `${p.name} собирает сундучок: ${rname(r)}!`, { pid: p.id, rank: r });
        }
      }
      return made;
    }

    /* ---------- ход по шагам (так же, как в Telegram-боте) ---------- */

    canAct(pid) { return !this.s.over && this.s.cur === pid; }

    askRank(pid, target, r) {
      const s = this.s;
      if (!this.canAct(pid)) return { ok: false, error: 'Сейчас не ваш ход' };
      const t = this.p(target);
      if (!t || target === pid || !t.hand.length) return { ok: false, error: 'Нельзя спросить этого игрока' };
      if (!RANKS.includes(r)) return { ok: false, error: 'Нет такого достоинства' };
      s.turn = { target, rank: r, count: null, step: 'count' };
      this.cur.stats.asks++;
      this.emit('ask', `${this.cur.name} → ${t.name}: «Есть ${rname(r)}?»`, { pid, target, rank: r });
      if (!this.countRank(target, r)) {
        const f = this.fact(target, r);
        f.none = true; f.min = 0; f.not = []; f.exact = null; f.notSets = [];
        return this.miss(pid, `${t.name} — нет ни одной «${rname(r)}»`, 'rank');
      }
      return { ok: true, step: 'count' };
    }

    askCount(pid, count) {
      const s = this.s, tr = s.turn;
      if (!this.canAct(pid) || tr.step !== 'count') return { ok: false, error: 'Сначала выберите достоинство' };
      if (![1, 2, 3].includes(count)) return { ok: false, error: 'От 1 до 3' };
      const t = this.p(tr.target), r = tr.rank;
      tr.count = count; tr.step = 'suits';
      this.emit('ask2', `${this.cur.name}: «${count} шт.»`, { pid, target: t.id, rank: r, count });
      const actual = this.countRank(t.id, r);
      if (actual !== count) {
        const kn = this.knownAt(t.id, r).length, f = this.fact(t.id, r);
        f.min = Math.max(f.min, 1 - kn);
        if (count - kn >= 0 && !f.not.includes(count - kn)) f.not.push(count - kn);
        return this.miss(pid, `${t.name} — другое количество «${rname(r)}»`, 'count');
      }
      return { ok: true, step: 'suits' };
    }

    askSuits(pid, suits) {
      const s = this.s, tr = s.turn;
      if (!this.canAct(pid) || tr.step !== 'suits') return { ok: false, error: 'Сначала выберите количество' };
      suits = [...new Set(suits)].filter(x => SUITS.includes(x));
      if (suits.length !== tr.count) return { ok: false, error: `Выберите ровно ${tr.count}` };
      const cur = this.cur, t = this.p(tr.target), r = tr.rank;
      this.emit('ask3', `${cur.name}: «${suitsStr(suits)}»`, { pid, target: t.id, rank: r, suits });
      const real = t.hand.filter(c => crank(c) === r).map(csuit).sort().join('');
      const want = suits.slice().sort().join('');
      if (real !== want) {
        // публичный факт: у цели ровно count карт этого достоинства, но не этот набор мастей
        const known = this.knownAt(t.id, r).map(csuit), f = this.fact(t.id, r);
        f.exact = tr.count - known.length; f.min = 0; f.not = [];
        if (known.every(x => suits.includes(x))) {
          const rest = suits.filter(x => !known.includes(x)).sort().join('');
          if (!f.notSets.includes(rest)) f.notSets.push(rest);
        }
        return this.miss(pid, `масти «${rname(r)}» не совпали`, 'suits');
      }
      const cards = suits.map(x => cid(r, x));
      if (t.shield) {
        t.shield = false;
        for (const c of cards) s.known[c] = t.id;
        const f = this.fact(t.id, r); f.none = true; f.min = 0; f.not = []; f.exact = null; f.notSets = [];
        this.emit('shield', `${cur.name} угадал ${cards.map(pretty).join(' ')}, но ${t.name} под щитом — карты остаются!`, { pid, target: t.id, cards });
        cur.stats.hits++;
        s.lastMiss = null;
        this.passTurn();
        return { ok: true, result: 'shield', cards };
      }
      t.hand = t.hand.filter(c => !cards.includes(c));
      cur.hand.push(...cards);
      for (const c of cards) s.known[c] = cur.id;
      const f = this.fact(t.id, r); f.none = true; f.min = 0; f.not = []; f.exact = null; f.notSets = [];
      cur.stats.hits++; cur.stats.taken += cards.length;
      this.emit('take', `${cur.name} забирает ${cards.map(pretty).join(' ')} (отдаёт ${t.name}) и ходит снова`, { pid, target: t.id, cards });
      const chests = this.collectChests(cur);
      s.turn = emptyTurn();
      s.lastMiss = null;
      s.usedThisTurn = {};
      if (!this.checkOver()) {
        if (s.pendingBonus != null) this.applyBonus();
        else if (!cur.hand.length) this.passTurn();
        else this.ensurePlayable();
      }
      return { ok: true, result: 'take', cards, chests };
    }

    miss(pid, reason, stage) {
      this.emit('miss', `Мимо: ${reason}.`, { pid, stage });
      this.s.lastMiss = pid;
      this.passTurn();
      return { ok: true, result: 'miss', stage, reason };
    }

    passTurn() {
      const s = this.s, n = s.players.length;
      s.turn = emptyTurn();
      s.usedThisTurn = {};
      if (this.checkOver()) return;
      if (s.pendingBonus != null) { this.applyBonus(); return; }
      for (let k = 1; k <= n; k++) {
        const idx = (s.cur + k) % n;
        if (s.players[idx].hand.length) {
          s.cur = idx; s.turnNo++;
          this.emit('turn', `Ходит ${s.players[idx].name}`, { pid: idx });
          this.ensurePlayable();
          return;
        }
      }
      this.finish();
    }

    applyBonus() {
      const s = this.s, pid = s.pendingBonus;
      s.pendingBonus = null;
      if (!this.p(pid).hand.length) { this.passTurn(); return; }
      s.cur = pid; s.turnNo++; s.turn = emptyTurn(); s.usedThisTurn = {};
      this.emit('turn', `Бонус-ход: ходит ${this.p(pid).name}`, { pid, bonus: true });
      this.ensurePlayable();
    }

    ensurePlayable() {
      if (this.s.over) return;
      if (!this.targets(this.s.cur).length) {
        // спрашивать не у кого: у текущего все оставшиеся карты — значит это полные сундучки
        this.collectChests(this.cur);
        this.checkOver() || this.finish();
      }
    }

    checkOver() {
      if (this.s.players.every(p => !p.hand.length)) { this.finish(); return true; }
      return this.s.over;
    }

    finish() {
      const s = this.s;
      if (s.over) return;
      s.over = true;
      const max = Math.max(...s.players.map(p => p.chests.length));
      s.winners = s.players.filter(p => p.chests.length === max).map(p => p.id);
      const names = s.winners.map(i => this.p(i).name).join(', ');
      this.emit('over', s.winners.length > 1 ? `Ничья: ${names}` : `Победа: ${names}!`, { winners: s.winners });
    }

    /* ---------- магазин ---------- */

    serviceState(pid, key) {
      const sv = SERVICES[key], p = this.p(pid), s = this.s;
      if (s.over) return { ok: false, why: 'Игра окончена' };
      if (p.coins < sv.price) return { ok: false, why: 'Не хватает монет' };
      if (key === 'shield' && (p.shieldUsed)) return { ok: false, why: 'Уже был в этой игре' };
      if (key === 'bonus' && p.bonusUsed) return { ok: false, why: 'Уже был в этой игре' };
      if (key === 'bonus' && s.cur === pid) return { ok: false, why: 'Сейчас и так твой ход' };
      if (key === 'bonus' && !p.hand.length) return { ok: false, why: 'Нет карт' };
      if (key === 'bonus' && s.pendingBonus != null && s.pendingBonus !== pid) return { ok: false, why: 'Бонус-ход уже взял другой игрок' };
      if (!sv.once && s.usedThisTurn[pid]) return { ok: false, why: 'Одна услуга за ход' };
      if (key === 'retry' && !(s.lastMiss === pid && s.turn.step === 'rank')) return { ok: false, why: 'Только сразу после своего промаха' };
      if (key === 'hint' && s.cur !== pid) return { ok: false, why: 'Только в свой ход' };
      if (key === 'swap' && !p.hand.length) return { ok: false, why: 'Нет карт' };
      if (sv.need.includes('target') && !this.targets(pid).length) return { ok: false, why: 'Не у кого' };
      return { ok: true };
    }

    useService(pid, key, arg) {
      arg = arg || {};
      const st = this.serviceState(pid, key);
      if (!st.ok) return { ok: false, error: st.why };
      const sv = SERVICES[key], p = this.p(pid), s = this.s;
      const t = arg.target != null ? this.p(arg.target) : null;
      if (sv.need.includes('target') && (!t || t.id === pid || !t.hand.length)) return { ok: false, error: 'Выберите соперника с картами' };
      if (sv.need.includes('rank') && !RANKS.includes(arg.rank)) return { ok: false, error: 'Выберите достоинство' };
      p.coins -= sv.price;
      if (sv.once) { if (key === 'shield') { p.shieldUsed = true; p.shield = true; } else p.bonusUsed = true; }
      else s.usedThisTurn[pid] = true;
      const pub = {
        peek1: `${p.name} подсмотрел карту: ${t && t.name}`,
        peekAll: `${p.name} подсмотрел всю руку: ${t && t.name}`,
        askRank: `${p.name} проверил «${arg.rank && rname(arg.rank)}»: ${t && t.name}`,
        hint: `${p.name} взял подсказку`,
        swap: `${p.name} поменялся картой вслепую: ${t && t.name}`,
        retry: `${p.name} повторяет ход`,
        shield: `${p.name} включил щит`,
        bonus: `${p.name} берёт бонус-ход`,
      }[key];
      this.emit('service', `${pub} (−${sv.price})`, { pid, key, target: t && t.id });
      let priv = null;
      if (key === 'peek1') { const c = t.hand[Math.floor(this.rnd() * t.hand.length)]; priv = { text: `${t.name}: ${pretty(c)}`, cards: [c] }; }
      if (key === 'peekAll') priv = { text: `Рука: ${t.name}`, cards: sortHand(t.hand) };
      if (key === 'askRank') { const k = this.countRank(t.id, arg.rank); priv = { text: k ? `${t.name}: «${rname(arg.rank)}» — ${k} шт.` : `${t.name}: «${rname(arg.rank)}» нет` }; }
      if (key === 'hint') {
        const m = AI.choose(this, pid, 'hard');
        priv = m ? { text: `Лучший ход: ${this.p(m.target).name} — ${rname(m.rank)}, ${m.suits.length} шт. (${suitsStr(m.suits)}). Шанс ≈ ${Math.round(m.prob * 100)}%`, move: m } : { text: 'Подсказки нет' };
      }
      if (key === 'swap') {
        const mine = p.hand[Math.floor(this.rnd() * p.hand.length)];
        const theirs = t.hand[Math.floor(this.rnd() * t.hand.length)];
        p.hand = p.hand.filter(c => c !== mine).concat(theirs);
        t.hand = t.hand.filter(c => c !== theirs).concat(mine);
        for (const c of Object.keys(s.known)) if (s.known[c] === p.id || s.known[c] === t.id) delete s.known[c];
        delete s.facts[p.id]; delete s.facts[t.id];
        priv = { text: `Ты отдал ${pretty(mine)} и получил ${pretty(theirs)}`, cards: [theirs], gave: mine, got: theirs };
        this.collectChests(p); this.collectChests(t);
        if (!this.checkOver() && !this.cur.hand.length) this.passTurn();
      }
      if (key === 'retry') {
        s.cur = pid; s.turn = emptyTurn(); s.lastMiss = null; s.turnNo++;
        this.emit('turn', `Ходит ${p.name} (повтор)`, { pid });
      }
      if (key === 'bonus') {
        s.pendingBonus = pid;
        if (s.turn.step === 'rank') this.applyBonus();
      }
      return { ok: true, priv };
    }

    result() {
      return this.s.players.slice().sort((a, b) => b.chests.length - a.chests.length);
    }
  }

  function emptyTurn() { return { target: null, rank: null, count: null, step: 'rank' }; }
  function sortHand(h) {
    return h.slice().sort((a, b) => RANKS.indexOf(crank(a)) - RANKS.indexOf(crank(b)) || SUITS.indexOf(csuit(a)) - SUITS.indexOf(csuit(b)));
  }

  // ------------------------------------------------------------------ //
  //                                 ИИ                                  //
  // ------------------------------------------------------------------ //
  // Компьютер знает только свою руку и то, что было видно всем за столом:
  // кто какие карты забрал, кому «нет», у кого «другое количество» и т.д.
  // Он перебирает возможные раскладки, совместимые с этими фактами,
  // и выбирает вопрос с лучшим шансом и пользой.

  const AI = {
    samples(game, me, want, tries) {
      const s = game.s, mine = new Set(game.p(me).hand);
      const pool = [], cap = {}, others = s.players.filter(p => p.id !== me && p.hand.length);
      for (const p of others) cap[p.id] = p.hand.length;
      for (const p of others) for (const c of p.hand) {
        if (s.known[c] === p.id) cap[p.id]--;
        else pool.push(c);
      }
      const facts = s.facts, out = [];
      let fallback = null;
      for (let a = 0; a < tries && out.length < want; a++) {
        const order = shuffle(pool.slice(), game.rnd);
        const left = Object.assign({}, cap), asg = {};
        let dead = false;
        for (const c of order) {
          const r = crank(c);
          let tot = 0;
          const opts = [];
          for (const p of others) {
            if (left[p.id] <= 0) continue;
            const f = facts[p.id] && facts[p.id][r];
            if (f && (f.none || f.exact === 0)) continue;
            opts.push(p.id); tot += left[p.id];
          }
          if (!opts.length) { dead = true; break; }
          let x = game.rnd() * tot, pick = opts[opts.length - 1];
          for (const o of opts) { x -= left[o]; if (x < 0) { pick = o; break; } }
          asg[c] = pick; left[pick]--;
        }
        if (dead) continue;
        if (!fallback) fallback = asg;
        if (!AI.noQuads(game, asg, others)) continue;
        if (AI.consistent(game, asg, others)) out.push(asg);
      }
      if (!out.length && fallback) out.push(fallback);
      return out;
    },

    noQuads(game, asg, others) {
      // ни у кого не может лежать 4 карты одного достоинства — это был бы сундучок
      const cnt = {};
      for (const p of others) for (const c of p.hand) if (game.s.known[c] === p.id) { const k = p.id + crank(c); cnt[k] = (cnt[k] || 0) + 1; }
      for (const c in asg) { const k = asg[c] + crank(c); if ((cnt[k] = (cnt[k] || 0) + 1) > 3) return false; }
      return true;
    },

    consistent(game, asg, others) {
      const facts = game.s.facts;
      for (const p of others) {
        const fp = facts[p.id];
        if (!fp) continue;
        for (const r in fp) {
          const f = fp[r];
          const suits = [];
          for (const x of SUITS) if (asg[cid(r, x)] === p.id) suits.push(x);
          const u = suits.length;
          if (f.none && u) return false;
          if (u < f.min) return false;
          if (f.not.includes(u)) return false;
          if (f.exact != null && u !== f.exact) return false;
          if (f.notSets.length && f.notSets.includes(suits.sort().join(''))) return false;
        }
      }
      return true;
    },

    choose(game, me, level) {
      const s = game.s, self = game.p(me);
      level = level || self.level || 'normal';
      const targets = game.targets(me);
      if (!targets.length || !self.hand.length) return null;
      const n = level === 'easy' ? 25 : level === 'normal' ? 80 : 220;
      const samp = AI.samples(game, me, n, n * 6);
      const myCount = {};
      for (const c of self.hand) myCount[crank(c)] = (myCount[crank(c)] || 0) + 1;
      const cands = [];
      for (const t of targets) {
        const known = {};
        for (const c of t.hand) if (s.known[c] === t.id) (known[crank(c)] = known[crank(c)] || []).push(csuit(c));
        for (const r of RANKS) {
          if ((myCount[r] || 0) === 4) continue;
          const dist = {};
          for (const a of samp) {
            const set = (known[r] || []).slice();
            for (const x of SUITS) if (a[cid(r, x)] === t.id) set.push(x);
            if (!set.length || set.length > 3) continue;
            const key = set.sort().join('');
            dist[key] = (dist[key] || 0) + 1;
          }
          for (const key in dist) {
            const prob = dist[key] / samp.length;
            const k = key.length, have = myCount[r] || 0;
            let value = 1 + k * 0.6 + (have ? 1.2 : 0) + (have + k === 4 ? 3 : 0);
            cands.push({ target: t.id, rank: r, suits: key.split(''), prob, score: prob * value + prob * prob * 1.5 });
          }
        }
      }
      if (!cands.length) {
        // ничего не известно (почти невозможно) — спрашиваем наугад своё достоинство
        const r = crank(self.hand[0]);
        return { target: targets[0].id, rank: r, suits: ['S'], prob: 0 };
      }
      cands.sort((a, b) => b.score - a.score);
      if (level === 'easy') {
        // новичок: часто спрашивает «на удачу» про свои карты
        if (game.rnd() < 0.3) {
          const r = crank(self.hand[Math.floor(game.rnd() * self.hand.length)]);
          const t = targets[Math.floor(game.rnd() * targets.length)];
          const k = 1 + Math.floor(game.rnd() * Math.min(3, 4 - (myCount[r] || 0)));
          const suits = shuffle(SUITS.filter(x => !self.hand.includes(cid(r, x))), game.rnd).slice(0, k);
          return { target: t.id, rank: r, suits, prob: 0 };
        }
        return cands[Math.min(cands.length - 1, Math.floor(game.rnd() * 3))];
      }
      if (level === 'normal' && game.rnd() < 0.15) return cands[Math.min(cands.length - 1, 1 + Math.floor(game.rnd() * 3))];
      return cands[0];
    },
  };

  const api = { Game, AI, RANKS, SUITS, SUIT_SYM, RED, SERVICES, short, rname, crank, csuit, cid, pretty, suitsStr, sortHand };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.Sunduchok = api;
})(typeof window !== 'undefined' ? window : globalThis);

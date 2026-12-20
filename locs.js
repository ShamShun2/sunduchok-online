/* Сундучок — локации: цвета стола, фон, рубашка карт и эффекты. */
(function (root) {
  'use strict';

  // Узор оюу (бараньи рога) — для юрты
  const OYU = '<path d="M0 30 C10 30 10 12 22 12 C32 12 34 24 26 26 C20 28 18 20 24 19 M44 30 C34 30 34 12 22 12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round"/>';

  const LOCS = [
    {
      id: 'home', name: 'Бабушкин дом', price: 0,
      desc: 'Тёплая комната, ковёр на стене и старый латунный сундук.',
      vars: { bg: '#3a1224', bg2: '#4b1a31', bg3: '#5e2440', line: '#7a3656', gold: '#f2b544', gold2: '#ffd27a', ink: '#fbefe3', mute: '#e0bfc9', btnInk: '#2a0c18', btnShadow: '#b07a1c' },
      back: 'repeating-linear-gradient(45deg,#a3203f 0 3px,#c8384f 3px 6px)',
      fx: 'dust',
      scene: `
        <rect width="1200" height="300" fill="#3a1224"/>
        <g opacity=".55" transform="translate(280 0)">
          <rect x="70" y="40" width="300" height="200" rx="10" fill="#6b1f35"/>
          <rect x="88" y="58" width="264" height="164" rx="6" fill="none" stroke="#f2b544" stroke-width="4" stroke-dasharray="14 8"/>
          <path d="M220 80 L280 140 L220 200 L160 140 Z" fill="#8a2a44" stroke="#f2b544" stroke-width="3"/>
          <circle cx="220" cy="140" r="14" fill="#f2b544"/>
        </g>
        <g opacity=".5" transform="translate(-60 0)">
          <rect x="840" y="60" width="150" height="190" rx="6" fill="#26101b"/>
          <rect x="852" y="72" width="60" height="80" fill="#1b2a4a"/><rect x="918" y="72" width="60" height="80" fill="#1b2a4a"/>
          <rect x="852" y="158" width="60" height="80" fill="#1b2a4a"/><rect x="918" y="158" width="60" height="80" fill="#1b2a4a"/>
          <circle cx="890" cy="100" r="10" fill="#fbefe3" opacity=".7"/>
        </g>
        <g opacity=".8" transform="translate(-330 0)">
          <rect x="1030" y="210" width="130" height="90" rx="8" fill="#8a4b22"/>
          <path d="M1030 214 Q1095 170 1160 214 Z" fill="#a85d2b"/>
          <rect x="1030" y="212" width="130" height="8" fill="#f2b544"/>
          <rect x="1086" y="222" width="18" height="22" rx="4" fill="#ffd27a"/>
        </g>`,
    },
    {
      id: 'yurt', name: 'Юрта в степи', price: 100,
      desc: 'Ночная степь, звёзды над шаныраком и войлок с орнаментом.',
      vars: { bg: '#1e1838', bg2: '#2c2352e6', bg3: '#3d3170', line: '#5b4c99', gold: '#f0b13a', gold2: '#ffd37e', ink: '#fdf3e4', mute: '#cfc6ee', btnInk: '#2a1608', btnShadow: '#a8711a' },
      back: 'radial-gradient(circle at 50% 50%,#f0b13a 0 2px,transparent 3px) 0 0/8px 8px,#b3243a',
      fx: 'stars',
      ornament: OYU,
      scene: `
        <rect width="1200" height="300" fill="#1e1838"/>
        <circle cx="800" cy="60" r="34" fill="#fff3d1" opacity=".9"/><circle cx="814" cy="52" r="30" fill="#1e1838"/>
        <path d="M0 250 Q300 225 600 245 T1200 238 V300 H0 Z" fill="#2b2245"/>
        <path d="M0 270 Q400 255 800 268 T1200 262 V300 H0 Z" fill="#372b57"/>
        <g transform="translate(490 150)">
          <path d="M0 100 V45 Q0 30 15 28 L95 28 Q110 30 110 45 V100 Z" fill="#f4ead8"/>
          <path d="M-8 32 Q55 -18 118 32 Z" fill="#efe2c9"/>
          <rect x="0" y="46" width="110" height="10" fill="#b3243a"/>
          <path d="M0 51 h110" stroke="#f0b13a" stroke-width="2" stroke-dasharray="6 6"/>
          <rect x="42" y="62" width="26" height="38" rx="2" fill="#b3243a"/><path d="M42 62h26v38" fill="none" stroke="#f0b13a" stroke-width="2"/>
          <circle cx="55" cy="6" r="6" fill="#f0b13a"/>
        </g>
        <g transform="translate(660 185) scale(.6)" opacity=".85">
          <path d="M0 100 V45 Q0 30 15 28 L95 28 Q110 30 110 45 V100 Z" fill="#e8dcc6"/>
          <path d="M-8 32 Q55 -18 118 32 Z" fill="#e2d4ba"/>
          <rect x="0" y="46" width="110" height="10" fill="#8f1f31"/>
        </g>
        <g transform="translate(400 228) scale(.9)" fill="#14102a">
          <path d="M0 22 q10 -18 30 -10 q8 -14 18 -6 l4 6 q6 0 6 6 l-8 2 v26 h-6 v-20 h-30 v20 h-6 z"/>
        </g>`,
    },
    {
      id: 'medeu', name: 'Медеу зимой', price: 200,
      desc: 'Горы Алатау, ели в снегу и каток под вечерним небом.',
      vars: { bg: '#123049', bg2: '#1a4263e6', bg3: '#245780', line: '#3c78a8', gold: '#ffb547', gold2: '#ffd690', ink: '#f2f8ff', mute: '#bcd6ea', btnInk: '#2a1a05', btnShadow: '#b07a1c' },
      back: 'repeating-linear-gradient(0deg,#e9f4ff 0 2px,transparent 2px 7px),repeating-linear-gradient(90deg,#e9f4ff 0 2px,transparent 2px 7px),#2f6fa8',
      fx: 'snow',
      scene: `
        <rect width="1200" height="300" fill="#123049"/>
        <path d="M0 220 L140 90 L230 170 L360 40 L470 150 L560 80 L700 200 L820 70 L930 160 L1040 60 L1200 190 V300 H0 Z" fill="#2b5c84"/>
        <path d="M140 90 L170 118 L150 116 L128 132 L110 118 Z M360 40 L400 80 L375 76 L350 96 L330 72 Z M820 70 L860 108 L835 104 L812 122 L792 100 Z M1040 60 L1080 98 L1055 94 L1032 112 L1012 90 Z" fill="#eef6ff"/>
        <path d="M0 250 Q600 215 1200 250 V300 H0 Z" fill="#e8f2fb"/>
        <g fill="#0f3a2e">
          <path d="M80 262 l22 -60 l22 60 z M70 270 l32 -45 l32 45 z"/>
          <path d="M1090 258 l20 -55 l20 55 z M1080 266 l30 -42 l30 42 z"/>
          <path d="M980 268 l14 -40 l14 40 z"/>
          <path d="M200 270 l14 -38 l14 38 z"/>
        </g>
        <ellipse cx="600" cy="282" rx="210" ry="12" fill="#bfe0f7"/>`,
    },
    {
      id: 'silk', name: 'Шёлковый путь', price: 300,
      desc: 'Бирюзовые купола, арки базара и фонарики над караваном.',
      vars: { bg: '#0d4247', bg2: '#11575de6', bg3: '#177078', line: '#2a9098', gold: '#f4c04a', gold2: '#ffe08f', ink: '#f6fbf8', mute: '#bfe3df', btnInk: '#2a1a05', btnShadow: '#a8801a' },
      back: 'conic-gradient(from 45deg,#f4c04a 0 25%,#0f7b84 0 50%,#f4c04a 0 75%,#0f7b84 0) 0 0/8px 8px',
      fx: 'lanterns',
      scene: `
        <rect width="1200" height="300" fill="#0d4247"/>
        <g fill="#0a3438">
          <path d="M120 300 V150 Q120 90 180 70 Q240 90 240 150 V300 Z"/>
          <path d="M260 300 V170 Q260 120 310 105 Q360 120 360 170 V300 Z"/>
          <path d="M840 300 V160 Q840 110 900 92 Q960 110 960 160 V300 Z"/>
          <path d="M980 300 V140 Q980 70 1050 50 Q1120 70 1120 140 V300 Z"/>
        </g>
        <path d="M520 160 Q600 40 680 160 Z" fill="#1aa3a8"/>
        <rect x="510" y="160" width="180" height="140" fill="#0f6a70"/>
        <path d="M570 300 V220 Q600 185 630 220 V300 Z" fill="#073034"/>
        <rect x="596" y="40" width="8" height="30" fill="#f4c04a"/>
        <path d="M450 300 V110 h16 V300 Z M734 300 V110 h16 V300 Z" fill="#0f6a70"/>
        <circle cx="458" cy="104" r="10" fill="#1aa3a8"/><circle cx="742" cy="104" r="10" fill="#1aa3a8"/>
        <g transform="translate(330 250)" fill="#06292c">
          <path d="M0 30 q10 -30 30 -20 q6 -14 16 -10 q10 4 6 18 q20 -6 26 12 v20 h-6 v-14 h-56 v14 h-6 z"/>
        </g>`,
    },
    {
      id: 'pirate', name: 'Пиратская бухта', price: 400,
      desc: 'Палуба корабля, волны и сундук с сокровищами на острове.',
      vars: { bg: '#0b2a44', bg2: '#5a3a22e6', bg3: '#6f4a2c', line: '#8d6440', gold: '#ffc645', gold2: '#ffe08a', ink: '#fdf6e8', mute: '#e6d2b5', btnInk: '#2a1a05', btnShadow: '#a8801a' },
      back: 'repeating-linear-gradient(90deg,#6f4a2c 0 6px,#5a3a22 6px 12px)',
      fx: 'waves',
      scene: `
        <rect width="1200" height="300" fill="#0b2a44"/>
        <circle cx="430" cy="60" r="40" fill="#ffd98a" opacity=".85"/>
        <g transform="translate(560 90)">
          <path d="M0 110 h240 l-30 40 h-180 z" fill="#3b2412"/>
          <rect x="116" y="0" width="8" height="112" fill="#3b2412"/>
          <path d="M124 6 q70 30 0 90 z" fill="#efe6d2"/><path d="M116 14 q-60 26 0 78 z" fill="#e3d8c0"/>
          <rect x="124" y="0" width="34" height="18" fill="#141414"/>
        </g>
        <path d="M0 240 Q150 220 300 240 T600 240 T900 240 T1200 240 V300 H0 Z" fill="#12476b"/>
        <path d="M0 262 Q150 245 300 262 T600 262 T900 262 T1200 262 V300 H0 Z" fill="#1a5e8a"/>
        <g transform="translate(300 0)"><path d="M40 250 Q140 215 250 250 Z" fill="#e8c98a"/>
        <path d="M140 232 q-6 -60 8 -90" stroke="#5a3a22" stroke-width="6" fill="none"/>
        <path d="M148 142 q30 -10 46 10 M148 142 q-30 -14 -46 6 M148 142 q10 -30 34 -30 M148 142 q-14 -28 -36 -24" stroke="#2f7d3a" stroke-width="8" fill="none" stroke-linecap="round"/></g>`,
    },
    {
      id: 'space', name: 'Байконур', price: 600,
      desc: 'Ночная степь, стартовый стол и ракета, готовая к пуску.',
      vars: { bg: '#0a0d1f', bg2: '#161c3ae6', bg3: '#222a52', line: '#38427a', gold: '#ffb03b', gold2: '#ffd48a', ink: '#eef2ff', mute: '#b6bfe6', btnInk: '#2a1605', btnShadow: '#a8711a' },
      back: 'radial-gradient(circle at 30% 30%,#fff 0 1px,transparent 1.5px) 0 0/6px 6px,#2b3576',
      fx: 'stars',
      scene: `
        <rect width="1200" height="300" fill="#0a0d1f"/>
        <circle cx="430" cy="80" r="46" fill="#3b4a9a" opacity=".55"/><ellipse cx="430" cy="80" rx="72" ry="12" fill="none" stroke="#7d8be0" stroke-width="3" opacity=".6"/>
        <path d="M0 262 Q600 240 1200 262 V300 H0 Z" fill="#1b1a2e"/>
        <g transform="translate(680 60)">
          <rect x="-46" y="40" width="10" height="170" fill="#3a3f5c"/><rect x="-46" y="70" width="40" height="6" fill="#3a3f5c"/><rect x="-46" y="140" width="40" height="6" fill="#3a3f5c"/>
          <path d="M0 0 q14 20 14 60 v120 h-28 v-120 q0 -40 14 -60 z" fill="#eef2ff"/>
          <path d="M-14 150 l-18 40 h18 z M14 150 l18 40 h-18 z" fill="#d1452f"/>
          <rect x="-14" y="70" width="28" height="8" fill="#d1452f"/>
          <circle cx="0" cy="50" r="6" fill="#2b3576"/>
          <rect x="-40" y="190" width="80" height="12" fill="#3a3f5c"/>
        </g>`,
    },
  ];

  /* ---------- эффекты (снег, звёзды, фонарики, пыль, волны) ---------- */
  const FX = {
    canvas: null, ctx: null, parts: [], kind: null, raf: 0, w: 0, h: 0,
    start(kind) {
      this.stop();
      this.kind = kind;
      if (!kind || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
      const c = this.canvas = this.canvas || document.getElementById('fx');
      if (!c) return;
      this.ctx = c.getContext('2d');
      const fit = () => { this.w = c.width = innerWidth; this.h = c.height = innerHeight; };
      fit(); addEventListener('resize', fit);
      const n = { snow: 70, stars: 90, lanterns: 14, dust: 30, waves: 24 }[kind] || 0;
      this.parts = Array.from({ length: n }, () => this.make(true));
      const loop = () => { this.draw(); this.raf = requestAnimationFrame(loop); };
      loop();
    },
    stop() { cancelAnimationFrame(this.raf); if (this.ctx) this.ctx.clearRect(0, 0, this.w, this.h); },
    make(init) {
      const w = this.w, h = this.h, k = this.kind, r = Math.random;
      if (k === 'snow') return { x: r() * w, y: init ? r() * h : -10, s: 1 + r() * 2.5, v: .4 + r() * 1.1, d: r() * 6 };
      if (k === 'stars') return { x: r() * w, y: r() * h * .75, s: r() * 1.6 + .3, t: r() * 6, v: .01 + r() * .03, shoot: 0 };
      if (k === 'lanterns') return { x: r() * w, y: init ? r() * h : h + 20, s: 4 + r() * 5, v: .15 + r() * .35, d: r() * 6 };
      if (k === 'dust') return { x: r() * w, y: r() * h, s: .6 + r() * 1.6, v: .05 + r() * .15, d: r() * 6 };
      if (k === 'waves') return { x: r() * w, y: init ? r() * h : h + 10, s: 2 + r() * 4, v: .2 + r() * .5, d: r() * 6 };
    },
    draw() {
      const c = this.ctx, w = this.w, h = this.h, k = this.kind;
      c.clearRect(0, 0, w, h);
      for (let i = 0; i < this.parts.length; i++) {
        const p = this.parts[i];
        if (k === 'snow') {
          p.y += p.v; p.d += .01; p.x += Math.sin(p.d) * .4;
          if (p.y > h + 5) this.parts[i] = this.make(false);
          c.fillStyle = 'rgba(255,255,255,.8)'; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill();
        } else if (k === 'stars') {
          p.t += p.v;
          c.fillStyle = `rgba(255,250,230,${.35 + Math.sin(p.t) * .35})`;
          c.fillRect(p.x, p.y, p.s, p.s);
        } else if (k === 'lanterns') {
          p.y -= p.v; p.d += .01; p.x += Math.sin(p.d) * .3;
          if (p.y < -20) this.parts[i] = this.make(false);
          const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.s * 3);
          g.addColorStop(0, 'rgba(255,200,90,.55)'); g.addColorStop(1, 'rgba(255,200,90,0)');
          c.fillStyle = g; c.beginPath(); c.arc(p.x, p.y, p.s * 3, 0, 7); c.fill();
          c.fillStyle = 'rgba(255,214,120,.9)'; c.fillRect(p.x - p.s / 2, p.y - p.s / 2, p.s, p.s * 1.3);
        } else if (k === 'dust') {
          p.y -= p.v; p.d += .005; p.x += Math.sin(p.d) * .2;
          if (p.y < -5) { p.y = h + 5; p.x = Math.random() * w; }
          c.fillStyle = 'rgba(255,220,150,.35)'; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.fill();
        } else if (k === 'waves') {
          p.y -= p.v; p.d += .02; p.x += Math.sin(p.d) * .3;
          if (p.y < -10) this.parts[i] = this.make(false);
          c.strokeStyle = 'rgba(190,230,255,.35)'; c.lineWidth = 1.2; c.beginPath(); c.arc(p.x, p.y, p.s, 0, 7); c.stroke();
        }
      }
      // падающая звезда изредка
      if (k === 'stars') {
        const s = this.shoot = this.shoot || { t: 0 };
        if (!s.on && Math.random() < .003) Object.assign(s, { on: true, x: Math.random() * w * .8, y: Math.random() * h * .3, t: 0 });
        if (s.on) {
          s.t += 1; const x = s.x + s.t * 9, y = s.y + s.t * 4;
          const g = c.createLinearGradient(x - 60, y - 27, x, y);
          g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,.9)');
          c.strokeStyle = g; c.lineWidth = 2; c.beginPath(); c.moveTo(x - 60, y - 27); c.lineTo(x, y); c.stroke();
          if (s.t > 40) s.on = false;
        }
      }
    },
  };

  root.SunduchokLocs = { LOCS, FX, OYU };
})(window);

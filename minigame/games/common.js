/* ミニゲーム共通エンジン
   各ゲームは MG.run({...}) を呼ぶだけ。論理サイズは 400x600（縦長）。
   cfg: no, key, title, help(HTML), reset(g), update(dt,g), draw(ctx,g),
        down/move/up(x,y,g), key(code,isDown,g), fmt(score), lower(小さいほど良い),
        hud(false でスコア非表示), share(fmtScore,g), result(g), bg */
(() => {
  const W = 400, H = 600, TAU = Math.PI * 2;
  const FONT = 'system-ui,-apple-system,"Hiragino Sans","Yu Gothic UI",sans-serif';
  const CSS = `
*{box-sizing:border-box}
html,body{margin:0;height:100%;background:#0e1020;color:#fff;font-family:${FONT};overflow:hidden;touch-action:manipulation;-webkit-user-select:none;user-select:none;-webkit-tap-highlight-color:transparent}
#wrap{display:flex;flex-direction:column;align-items:center;height:100%}
header{width:100%;max-width:560px;height:44px;display:flex;align-items:center;justify-content:space-between;padding:0 12px;font-size:14px}
header a{color:#9fb3ff;text-decoration:none}
header span{opacity:.6}
#stage{position:relative}
canvas{display:block;touch-action:none;border-radius:12px}
#ov{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;background:rgba(14,16,32,.84);text-align:center;padding:20px;border-radius:12px}
#ov.hide{display:none}
#ov h1{margin:0;font-size:28px;letter-spacing:.05em}
#ov p{margin:0;line-height:1.7;opacity:.88;font-size:15px}
#res{font-size:24px;font-weight:bold}
#res:empty{display:none}
#play,#share{font:inherit;font-weight:bold;border:0;border-radius:999px;padding:12px 28px;cursor:pointer;text-decoration:none}
#play{background:#4de1ff;color:#0e1020;font-size:18px}
#share{background:#000;color:#fff;border:1px solid #444;font-size:15px;display:none}
.ad{width:100%;max-width:560px;min-height:100px;margin-top:6px;display:flex;align-items:center;justify-content:center;color:#555;font-size:12px;border:1px dashed #333}
`;

  window.MG = {
    run(cfg) {
      const style = document.createElement('style');
      style.textContent = CSS;
      document.head.appendChild(style);

      const wrap = document.createElement('div');
      wrap.id = 'wrap';
      wrap.innerHTML = `
<header><a href="../../">← ゲーム一覧</a><span>No.${cfg.no}</span></header>
<div id="stage"><canvas id="c"></canvas>
  <div id="ov"><h1>${cfg.title}</h1><p id="msg">${cfg.help}</p><div id="res"></div>
    <button id="play">スタート</button>
    <a id="share" target="_blank" rel="noopener">𝕏 でスコアをシェア</a></div></div>`;
      document.body.prepend(wrap);

      const cv = wrap.querySelector('#c'), ctx = cv.getContext('2d');
      const ov = wrap.querySelector('#ov'), h1 = ov.querySelector('h1'), msg = wrap.querySelector('#msg');
      const res = wrap.querySelector('#res'), play = wrap.querySelector('#play'), share = wrap.querySelector('#share');

      let scale = 1, dpr = 1;
      function resize() {
        const aw = innerWidth - 16, ah = innerHeight - 44 - 12;
        scale = Math.max(0.4, Math.min(aw / W, ah / H, 1.25));
        dpr = window.devicePixelRatio || 1;
        cv.style.width = W * scale + 'px';
        cv.style.height = H * scale + 'px';
        cv.width = Math.round(W * scale * dpr);
        cv.height = Math.round(H * scale * dpr);
      }
      addEventListener('resize', resize);
      resize();

      const storeKey = 'mg_best_' + cfg.key;
      const stored = localStorage.getItem(storeKey);
      const fmt = v => (cfg.fmt ? cfg.fmt(v) : String(v));
      let ac = null, canStart = true;

      const g = {
        W, H, TAU, ctx, state: 'title', score: 0, t: 0, shake: 0, parts: [], s: {},
        best: stored === null ? null : +stored,
        rand: (a, b) => a + Math.random() * (b - a),
        ri: (a, b) => Math.floor(a + Math.random() * (b - a + 1)),
        clamp: (v, a, b) => Math.max(a, Math.min(b, v)),
        beep(freq, dur = 0.08, type = 'sine', vol = 0.15) {
          try {
            ac = ac || new (window.AudioContext || window.webkitAudioContext)();
            const o = ac.createOscillator(), gn = ac.createGain();
            o.type = type; o.frequency.value = freq;
            gn.gain.setValueAtTime(vol, ac.currentTime);
            gn.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
            o.connect(gn).connect(ac.destination);
            o.start(); o.stop(ac.currentTime + dur);
          } catch (e) {}
        },
        burst(x, y, col, n = 14, sp = 140) {
          for (let i = 0; i < n; i++) {
            const v = sp * (0.3 + Math.random()), d = Math.random() * TAU;
            g.parts.push({ x, y, vx: Math.cos(d) * v, vy: Math.sin(d) * v, life: 0.4 + Math.random() * 0.5, col });
          }
        },
        text(s, x, y, size = 24, col = '#fff', align = 'center', weight = 'bold') {
          ctx.font = `${weight} ${size}px ${FONT}`;
          ctx.fillStyle = col; ctx.textAlign = align; ctx.textBaseline = 'middle';
          ctx.fillText(s, x, y);
        },
        rr(x, y, w, h, r) {
          r = Math.min(r, w / 2, h / 2);
          ctx.beginPath();
          ctx.moveTo(x + r, y);
          ctx.arcTo(x + w, y, x + w, y + h, r);
          ctx.arcTo(x + w, y + h, x, y + h, r);
          ctx.arcTo(x, y + h, x, y, r);
          ctx.arcTo(x, y, x + w, y, r);
          ctx.closePath();
        },
        poly(x, y, n, r1, r2, rot = 0) {
          ctx.beginPath();
          for (let i = 0; i < n * 2; i++) {
            const r = i % 2 ? r2 : r1, t = rot + i * Math.PI / n;
            ctx.lineTo(x + Math.cos(t) * r, y + Math.sin(t) * r);
          }
          ctx.closePath();
        },
        over() {
          if (g.state !== 'play') return;
          g.state = 'over'; g.shake = Math.max(g.shake, 10); canStart = false;
          g.beep(140, 0.35, 'sawtooth', 0.2);
          const better = g.best === null || (cfg.lower ? g.score < g.best : g.score > g.best);
          if (better) { g.best = g.score; localStorage.setItem(storeKey, g.score); }
          setTimeout(() => {
            h1.textContent = cfg.overTitle || 'ゲームオーバー';
            const extra = cfg.result ? cfg.result(g) : '';
            msg.innerHTML = (better ? '🎉 ベスト更新！' : 'ベスト: ' + fmt(g.best)) + (extra ? '<br>' + extra : '');
            res.textContent = 'スコア ' + fmt(g.score);
            play.textContent = 'もう一回';
            const text = cfg.share ? cfg.share(fmt(g.score), g) : `「${cfg.title}」で ${fmt(g.score)} を記録！ #ミニゲーム`;
            share.href = 'https://twitter.com/intent/tweet?text=' + encodeURIComponent(text) +
              '&url=' + encodeURIComponent(location.href.split('#')[0]);
            share.style.display = 'inline-block';
            ov.classList.remove('hide');
            canStart = true;
          }, 700);
        },
      };

      function start() {
        if (!canStart) return;
        g.s = {}; g.score = 0; g.t = 0; g.parts = []; g.shake = 0;
        cfg.reset(g);
        g.state = 'play';
        ov.classList.add('hide');
        g.beep(440, 0.1, 'triangle');
      }
      cfg.reset(g);

      // ---- input ----
      function pos(e) {
        const r = cv.getBoundingClientRect();
        return [(e.clientX - r.left) / r.width * W, (e.clientY - r.top) / r.height * H];
      }
      cv.addEventListener('pointerdown', e => {
        e.preventDefault();
        try { cv.setPointerCapture(e.pointerId); } catch (_) {}
        if (g.state === 'play' && cfg.down) cfg.down(...pos(e), g);
      });
      cv.addEventListener('pointermove', e => { if (g.state === 'play' && cfg.move) cfg.move(...pos(e), g); });
      const up = e => { if (g.state === 'play' && cfg.up) cfg.up(...pos(e), g); };
      cv.addEventListener('pointerup', up);
      cv.addEventListener('pointercancel', up);
      play.addEventListener('click', start);

      const KEYS = ['Space', 'Enter', 'ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
      addEventListener('keydown', e => {
        if (!KEYS.includes(e.code)) return;
        e.preventDefault();
        if (e.repeat) return;
        if (g.state !== 'play') { if (e.code === 'Space' || e.code === 'Enter') start(); return; }
        if (cfg.key) cfg.key(e.code, true, g);
        else if (e.code === 'Space' && cfg.down) cfg.down(W / 2, H / 2, g);
      });
      addEventListener('keyup', e => {
        if (g.state !== 'play' || !KEYS.includes(e.code)) return;
        if (cfg.key) cfg.key(e.code, false, g);
        else if (e.code === 'Space' && cfg.up) cfg.up(W / 2, H / 2, g);
      });

      // ---- loop ----
      // ?mgtest 付きのときは自動テスト用にタイマー駆動
      const testing = location.search.includes('mgtest');
      if (testing) window.__g = g;
      const raf = testing
        ? f => setTimeout(() => f(performance.now()), 16)
        : f => requestAnimationFrame(f);
      let last = performance.now();
      function frame(now) {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        if (g.state === 'play') { g.t += dt; cfg.update(dt, g); }
        for (const p of g.parts) { p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95; p.life -= dt; }
        g.parts = g.parts.filter(p => p.life > 0);
        g.shake = Math.max(0, g.shake - dt * 30);

        ctx.setTransform(dpr * scale, 0, 0, dpr * scale, 0, 0);
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        ctx.fillStyle = cfg.bg || '#0e1020';
        ctx.fillRect(0, 0, W, H);
        if (g.shake) ctx.translate((Math.random() - 0.5) * g.shake, (Math.random() - 0.5) * g.shake);
        cfg.draw(ctx, g);
        ctx.globalAlpha = 1; ctx.shadowBlur = 0;
        for (const p of g.parts) {
          ctx.globalAlpha = Math.min(1, p.life * 2);
          ctx.fillStyle = p.col;
          ctx.fillRect(p.x - 2, p.y - 2, 4, 4);
        }
        ctx.globalAlpha = 1;
        if (cfg.hud !== false && g.state !== 'title') g.text(fmt(g.score), W / 2, 36, 34, 'rgba(255,255,255,.92)');
        raf(frame);
      }
      raf(frame);
    },
  };
})();

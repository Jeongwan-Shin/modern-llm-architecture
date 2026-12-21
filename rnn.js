/* RNN section figures, animated click by click: I → Q encoder–decoder, the keys/are toy example (pages 12-14). */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = { rnn: '#418cb6', rnnBg: '#eaf2fb', attn: '#d98f86', attnBg: '#fbe1de', ssm: '#78ad73', ssmBg: '#e7f0e1', lin: '#dca52a', linBg: '#fff2cf', dark: '#173d66', ink: '#182a3b', muted: '#5f7183', line: '#8ea2b6' };

  function el(tag, attrs, parent, text) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (text != null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
  }
  // "h_{t-1}" / "γ^{k}" → italic base with sub/superscript tspans
  function math(parent, str, x, y, size, attrs = {}) {
    const t = el('text', { x, y, class: 'fig-math', 'text-anchor': 'middle', style: `font-size:${size}px`, ...attrs }, parent);
    let back = 0;
    for (const m of str.matchAll(/([_^])\{([^}]*)\}|([^_^]+)/g)) {
      if (m[3] != null) { el('tspan', { dy: back }, t, m[3]); back = 0; }
      else {
        const d = (m[1] === '_' ? .24 : -.4) * size;
        el('tspan', { dy: back + d, style: `font-size:${size * .68}px` }, t, m[2]);
        back = -d;
      }
    }
    return t;
  }
  function markers(svg, id) {
    const defs = el('defs', {}, svg);
    for (const [k, col] of Object.entries(C)) {
      const m = el('marker', { id: `${id}-${k}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto' }, defs);
      el('path', { d: 'M0,0 L10,5 L0,10 z', fill: col }, m);
    }
  }
  const arrow = (p, id, d, col = 'line', dashed) =>
    el('path', { d, fill: 'none', stroke: C[col], 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'stroke-dasharray': dashed ? '7 6' : null, 'marker-end': `url(#${id}-${col})` }, p);
  const label = (p, text, x, y, size, attrs = {}) => el('text', { x, y, 'text-anchor': 'middle', style: `font-size:${size}px`, fill: C.ink, ...attrs }, p, text);

  const mul = (v, M) => M[0].map((_, j) => v.reduce((s, a, i) => s + a * M[i][j], 0));
  const num = (v, d = 2) => (Math.abs(v) < 0.5 * 10 ** -d ? 0 : v).toFixed(d).replace('-', '−');

  /* ---------- I → Q encoder–decoder, animated ----------
     Row vectors: x_t is 1×10 (one-hot), W_x is 10×3, h_t is 1×3, W_h is 3×3, W_y is 3×10.
     W_y was fixed by hand to small whole numbers with many zeros (digits 0-2 are never an output here).
     The other weights were trained around it on "a, a+1, a+2 → a+3, a+4, a+5" for a = 0..4 and rounded
     to one decimal; all five sequences come out right. Digits a task never uses have all-zero rows. */
  const ENC = {
    x: [[.3, -.2, -.3], [-.6, -.6, .3], [.7, .2, .1], [.2, -.6, -.4], [-.3, .5, .4], [.3, .6, -.3], [-.2, -.1, -.2], [0, 0, 0], [0, 0, 0], [0, 0, 0]],
    h: [[-.7, -1.1, -.6], [.3, -.5, -1.2], [1.1, .1, -.2]],
  };
  const DEC = {
    x: [[0, 0, 0], [0, 0, 0], [0, 0, 0], [-.2, .2, 2.7], [.2, 0, -.3], [-.1, .1, -2.7], [-.3, -.1, 1.6], [.2, -.2, 1.5], [.1, .2, 1.9], [0, 0, 0]],
    h: [[-.2, 2.7, -.9], [.2, -.1, -1.3], [2.7, -.5, -1]],
  };
  const WY = [[0, 0, 0, 4, 0, 5, 0, 0, 3, 4], [0, 0, 0, 3, 4, 0, 5, 0, 0, 4], [0, 0, 0, 0, 3, 0, 0, 5, 4, 4]];
  const INPUT = [2, 3, 4];

  // run the network once; every value is rounded to the two decimals shown, so each step can be redone by hand
  const r2 = v => Math.round(v * 100) / 100;
  const RUN = (() => {
    const out = []; let h = [0, 0, 0], inp = null;
    for (let t = 0; t < 6; t++) {
      const dec = t > 2, W = dec ? DEC : ENC;
      if (!dec) inp = INPUT[t]; else if (t === 3) inp = null;
      const fromX = inp == null ? [0, 0, 0] : W.x[inp], fromH = mul(h, W.h).map(r2), sum = fromX.map((v, j) => r2(v + fromH[j]));
      const b = { dec, W, inp, prev: h, fromX, fromH, sum, h: sum.map(v => r2(Math.tanh(v))) };
      if (dec) {
        b.parts = WY[0].map((_, d) => b.h.map((v, i) => r2(v * WY[i][d]))); // one column of W_y per digit
        b.score = b.parts.map(p => r2(p[0] + p[1] + p[2]));
        const e = b.score.map(Math.exp), z = e.reduce((p, q) => p + q);
        b.p = e.map(v => v / z); b.out = b.p.indexOf(Math.max(...b.p)); inp = b.out;
      }
      h = b.h; out.push(b);
    }
    return out;
  })();

  // beats = single calculations; clicks group them (first encoder and decoder block slowly, the rest play through)
  const BEATS = [{ t: -1, ph: 0 }], CLICK_END = [-1, 0];
  RUN.forEach((b, t) => {
    for (let ph = 0; ph < (b.dec ? 6 : 4); ph++) { BEATS.push({ t, ph }); if (t === 0 || t === 3) CLICK_END.push(BEATS.length - 1); }
    if (t !== 0 && t !== 3) CLICK_END.push(BEATS.length - 1);
  });
  const BEAT_MS = [1500, 1700, 2300, 2700, 3600, 3000];

  function drawSeq(svg, beat, animate) {
    svg.textContent = ''; markers(svg, 'sq');
    const cap = document.getElementById('seq-caption'), eq = document.getElementById('seq-eq');
    if (beat < 0) { cap.textContent = ''; return; }
    const { t, ph } = BEATS[beat], cur = RUN[t];
    const CX = [100, 322, 544, 876, 1098, 1320];
    const go = (g, frames, delay = 0, duration = 800) => { if (animate) g.animate(frames, { delay, duration, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' }); return g; };
    const at = (dx, dy, o = 1) => ({ transform: `translate(${dx}px,${dy}px)`, opacity: o });
    const fly = (g, dx, dy, delay, dur) => go(g, [at(dx, dy, 0), { ...at(dx, dy), offset: .12 }, at(0, 0)], delay, dur);
    const fade = (g, delay, dur = 450) => go(g, [{ opacity: 0 }, { opacity: 1 }], delay, dur);
    const G = (p = svg) => el('g', {}, p);
    const vec = (g, v, x, y, cw, ch, col, o = {}) => v.forEach((n, j) => {
      el('rect', { x: x + j * cw, y, width: cw, height: ch, fill: o.fill || C[col + 'Bg'], stroke: C[col], 'stroke-width': 1.6 }, g);
      label(g, num(n, o.d ?? 2), x + j * cw + cw / 2, y + ch / 2 + (o.size || 19.5) * .35, o.size || 19.5, { 'font-weight': 650, fill: o.ink || C.ink });
    });
    const token = (g, n, x, y, col) => {
      el('rect', { x: x - (n == null ? 34 : 21), y: y - 19, width: n == null ? 68 : 42, height: 38, rx: 10, fill: C[col] }, g);
      label(g, n == null ? 'start' : n, x, y + (n == null ? 7 : 10), n == null ? 21 : 28, { fill: '#fff', 'font-weight': 750 });
    };
    const tri = (g, x, y) => el('path', { d: `M${x - 8},${y + 9} L${x},${y} L${x + 8},${y + 9} z`, fill: C.line }, g);
    const state = i => i < 0 ? 'h_{0}' : i < 3 ? `h_{${i + 1}}` : `s_{${i - 2}}`;

    /* ----- top: the chain of blocks, left to right ----- */
    const YO = 55, YB = 89, HB = 64, YT = 185;
    const base = G();
    for (const [x, name, sub, col] of [[6, 'Encoder', 'reads I', 'rnn'], [782, 'Decoder', 'writes Q', 'ssm']]) {
      el('rect', { x, y: 0, width: 632, height: 212, rx: 18, fill: C[col + 'Bg'], opacity: .5 }, base);
      const l = label(base, name, x + 14, 25, 22, { 'text-anchor': 'start', 'font-weight': 750 });
      el('tspan', { dx: 8, fill: C.muted, 'font-weight': 550, style: 'font-size:19px' }, l, sub);
    }
    if (beat === 0) fade(base, 0, 600);
    RUN.forEach((b, i) => {
      const x = CX[i], col = b.dec ? 'ssm' : 'rnn', done = i < t || (i === t && ph >= 3), active = i === t, g = G();
      el('rect', { x: x - 80, y: YB, width: 160, height: HB, rx: 13, fill: '#fff', stroke: active ? C.dark : C[col], 'stroke-width': active ? 4 : 1.8, 'stroke-dasharray': i > t ? '6 5' : null }, g);
      math(g, state(i), x, YB + 23, 23);
      if (beat === 0) fade(g, 250 + i * 130);
      if (done) {
        const v = G(); vec(v, b.h, x - 74, YB + 32, 49.3, 28, col, { size: 15.5 });
        if (active && ph === 3) fly(v, 1136 - x, 495 - (YB + 46), 1650, 900);
        if (i < 5) {
          const a = G(); arrow(a, 'sq', `M${x + 80},${YB + HB / 2} H${CX[i + 1] - 83}`, i === 2 ? 'dark' : col);
          if (i === 2) math(a, 's_{0} = h_{3}', 710, YB + HB / 2 - 14, 24);
          if (active && ph === 3) fade(a, 2400, 300);
        }
      }
      if (i <= t) { // input token
        const g2 = G(); tri(g2, x, YB + HB + 3);
        const k = G(); token(k, b.inp, x, YT, 'attn');
        if (active && ph === 0) {
          fade(g2, 700);
          if (i > 3) { // the last output walks back in as the next input
            const ox = CX[i - 1] - x, mid = ox + 111;
            go(k, [at(ox, YO - YT), at(mid, YO - YT), at(mid, 0), at(0, 0)], 0, 1100);
          } else fly(k, 0, 40, 0, 600);
        }
      }
      if (b.dec && i > 3 && i <= t) { // autoregressive path
        const a = G(); arrow(a, 'sq', `M${CX[i - 1] + 25},${YO} H${x - 111} V${YT} H${x - 25}`, 'attn', true);
        if (active && ph === 0) fade(a, 0, 500);
      }
      if (b.dec && (i < t || (active && ph === 5))) {
        const g3 = G(); tri(g3, x, YO + 21);
        const k = G(); token(k, b.out, x, YO, 'ssm');
        if (active && ph === 5) { fade(g3, 1700); fly(k, 330 + b.out * 76 - x, 480 - YO, 1600, 1000); }
      }
    });

    /* ----- bottom: the calculation inside the current block ----- */
    const MT = 262, RH = 25, RX = 730, W = cur ? cur.W : ENC, dec = !!cur?.dec, pr = dec ? '′' : '', sy = dec ? 's' : 'h', col = dec ? 'ssm' : 'rnn';
    const pn = t < 0 ? '1' : dec ? t - 2 : t + 1, prevName = t === 3 ? 's_{0}' : t < 0 ? 'h_{0}' : state(t - 1);
    if (ph >= 4) {
      /* output: s_t (1×3) × W_y (3×10) = 10 scores → softmax → 10 probabilities */
      const OX = 292, CW = 76, RY = 282, OH = 30, win = cur.out, X = d => OX + d * CW + CW / 2, first = ph === 4;
      const m = G(), sv = G(), sc = G(), side = G();
      math(m, 'W_{y}', OX + 4, 250, 25, { 'text-anchor': 'start' }); label(m, '3 × 10: one column per digit', OX + 46, 249, 18, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 600 });
      WY.forEach((row, i) => row.forEach((v, d) => vec(m, [v], OX + d * CW, RY + i * OH, CW, OH, 'lin', { d: 0, size: 20, fill: v ? C.linBg : '#fff', ink: v ? C.ink : '#8592a2' })));
      for (let d = 0; d < 10; d++) label(m, d, X(d), 275, 19, { 'font-weight': d === win ? 800 : 550, fill: d === win ? C.ink : C.muted });
      label(m, '×', 254, RY + 55, 28, { 'font-weight': 700 });
      math(sv, `s_{${pn}}`, 190, 250, 25); label(sv, '1 × 3', 190, 272, 17, { fill: C.muted, 'font-weight': 600 });
      cur.h.forEach((v, i) => { // the three numbers turn to face the three rows
        const c = el('g', {}, sv); vec(c, [v], 154, RY + i * OH, 72, OH, 'dark', { fill: C.dark, ink: '#fff' });
        if (first) go(c, [at(1040 + i * 64 - 154, 480 - RY - i * OH), at(0, 0)], 0, 1000);
      });

      label(sc, 'Scores', 226, 413, 22, { 'text-anchor': 'end', 'font-weight': 700 }); label(sc, '1 × 10', 226, 433, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
      label(sc, '=', 254, 420, 28, { 'font-weight': 700 });
      cur.score.forEach((v, d) => {
        const c = el('g', {}, sc); vec(c, [v], OX + d * CW, 395, CW, 34, 'line', { fill: d === win ? '#fff2cf' : '#fff', size: 18.5 });
        if (first) fly(c, 0, -50, 1500 + d * 90, 450);
      });
      // follow one column from W_y down to its score
      const col1 = G(); el('rect', { x: OX + win * CW, y: RY, width: CW, height: 3 * OH, fill: 'none', stroke: C.dark, 'stroke-width': 3.4 }, col1);
      arrow(col1, 'sq', `M${X(win)},${RY + 3 * OH + 1} V392`, 'dark');

      const SX = 1082;
      label(side, `Score of ${win}`, SX, 262, 22, { 'text-anchor': 'start', 'font-weight': 750 });
      cur.h.forEach((v, i) => {
        const l = el('g', {}, side), y = RY + i * OH + 21;
        label(l, `${num(v)} × ${WY[i][win]}`, SX + 190, y, 20, { 'text-anchor': 'end', 'font-weight': 600 });
        label(l, '=', SX + 212, y, 20, { 'font-weight': 600 }); label(l, num(cur.parts[win][i]), SX + 300, y, 20, { 'text-anchor': 'end', 'font-weight': 700 });
        if (first) fade(l, 1000 + i * 350, 350);
      });
      const tot = el('g', {}, side);
      el('path', { d: `M${SX + 120},379 H${SX + 304}`, stroke: C.line, 'stroke-width': 2 }, tot);
      label(tot, 'sum', SX + 190, 419, 20, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 }); label(tot, '=', SX + 212, 419, 20, { 'font-weight': 600 });
      label(tot, num(cur.score[win]), SX + 300, 419, 23, { 'text-anchor': 'end', 'font-weight': 800 });
      if (first) { fade(m, 300, 600); fade(col1, 900, 400); fade(tot, 2150, 400); }

      if (ph === 5) {
        const p = G(), BB = 516;
        label(p, 'Softmax', 226, 494, 22, { 'text-anchor': 'end', 'font-weight': 700 }); label(p, 'adds up to 100%', 226, 514, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
        el('line', { x1: OX, x2: OX + 10 * CW, y1: BB, y2: BB, stroke: '#b9c5d1', 'stroke-width': 1.5 }, p);
        cur.p.forEach((q, d) => {
          const H = Math.max(2, 52 * q), w = d === win;
          const bar = el('rect', { x: X(d) - 22, y: BB - H, width: 44, height: H, rx: Math.min(3, H / 2), fill: w ? C.ssm : '#b9c5d1' }, p);
          const t = label(p, q >= .005 ? `${Math.round(q * 100)}%` : q >= .0005 ? `${(q * 100).toFixed(1)}%` : '~0%', X(d), BB - H - 7, w ? 21 : 16, { 'font-weight': w ? 800 : 550, fill: w ? C.ink : C.muted });
          if (animate) { bar.style.transformOrigin = `0 ${BB}px`; go(bar, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 500, 700); fade(t, 1100, 300); }
        });
        const f = G();
        math(f, `e^{${num(cur.score[win])}}`, SX + 92, 474, 24); el('path', { d: `M${SX},483 H${SX + 184}`, stroke: C.ink, 'stroke-width': 1.6 }, f);
        label(f, 'sum of all ten', SX + 70, 508, 18, { 'font-weight': 600 }); math(f, 'e^{score}', SX + 158, 509, 21);
        label(f, `= ${cur.p[win].toFixed(2)}`, SX + 252, 491, 24, { 'font-weight': 800 });
        if (animate) { fade(p, 0, 400); fade(f, 600, 500); }
      }
    } else {
    const wg = G(), fresh = animate && (beat === 0 || (t === 3 && ph === 0));
    math(wg, 'x_{t}'.replace('t', pn), 47, 246, 25);
    math(wg, `W${pr}_{x}`, 144, 246, 25); label(wg, '10 × 3', 206, 246, 18, { fill: C.muted, 'font-weight': 600 });
    for (let d = 0; d < 10; d++) {
      const y = MT + d * RH, hot = cur && cur.inp === d;
      label(wg, d, 14, y + 19, 18, { 'font-weight': hot ? 800 : 550, fill: hot ? '#b4655c' : C.muted });
      el('rect', { x: 30, y, width: 34, height: RH, fill: '#fff', stroke: C.attn, 'stroke-width': 1.3 }, wg);
      if (cur && !hot) label(wg, 0, 47, y + 18.5, 17, { fill: C.muted, 'font-weight': 550 });
      vec(wg, W.x[d], 92, y, 52, RH, 'attn', { d: 1, size: 16.5, fill: hot && ph >= 1 ? '#f0b3ab' : '#fff' });
    }
    math(wg, `W${pr}_{h}`, 588, 329, 25); label(wg, '3 × 3', 644, 329, 18, { fill: C.muted, 'font-weight': 600 });
    W.h.forEach((r, i) => vec(wg, r, 524, 340 + i * 30, 54, 30, col, { d: 1, size: 18 }));
    if (fresh) fade(wg, beat === 0 ? 900 : 100, 700);

    if (cur) {
      if (cur.inp != null) { // the 1 of the one-hot vector
        const y = MT + cur.inp * RH, g = G();
        el('rect', { x: 30, y, width: 34, height: RH, fill: C.attn }, g); label(g, 1, 47, y + 18.5, 18, { fill: '#fff', 'font-weight': 800 });
        if (ph === 0) fly(g, CX[t] - 47, YT - y - 12, t > 3 ? 1000 : 600, 800);
      }
      if (ph >= 1) {
        const y1 = 285, g = G(), r = G();
        if (cur.inp != null) { const y = MT + cur.inp * RH + RH / 2; arrow(g, 'sq', `M66,${y} H89`, 'attn'); arrow(g, 'sq', `M250,${y} H274 V${y1} H${RX - 5}`, 'attn'); }
        else label(g, 'start = all zeros, so no row is picked', RX - 14, y1 + 7, 20, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
        vec(r, cur.fromX, RX, 268, 64, 34, 'attn'); math(r, `x_{${pn}} W${pr}_{x}`, 978, 293, 24);
        if (ph === 1) { fade(g, 0, 500); if (cur.inp != null) fly(r, 92 - RX, MT + cur.inp * RH - 268, 350, 1000); else fade(r, 400); }
      }
      if (ph >= 2) {
        const p = G(), m = G(), r = G();
        vec(p, cur.prev, 300, 368, 62, 34, t === 3 ? 'rnn' : col); math(p, t === 3 ? 's_{0} = h_{3}' : prevName, 393, 356, 24);
        label(m, '×', 505, 394, 27, { 'font-weight': 700 }); label(m, '=', 708, 394, 27, { 'font-weight': 700 });
        label(r, '+', RX + 96, 344, 28, { 'font-weight': 700 });
        vec(r, cur.fromH, RX, 368, 64, 34, col); math(r, `${prevName} W${pr}_{h}`, 982, 393, 24);
        if (ph === 2) { if (t) fly(p, CX[t - 1] - 393, YB + 46 - 385, 0, 1000); else fade(p, 0); fade(m, 1000); fly(r, 605 - 826, 0, 1300, 800); }
      }
      if (ph >= 3) {
        const s = G(), h = G();
        el('path', { d: `M${RX},437 H${RX + 192}`, stroke: C.line, 'stroke-width': 2 }, s);
        label(s, '=', 708, 503, 27, { 'font-weight': 700 }); vec(s, cur.sum, RX, 478, 64, 34, 'line', { fill: '#fff' });
        arrow(h, 'sq', `M${RX + 196},495 H1035`, 'dark'); label(h, 'tanh', 978, 484, 21, { 'font-weight': 700, fill: C.dark });
        const v = G(h); vec(v, cur.h, 1040, 478, 64, 34, 'dark', { fill: C.dark, ink: '#fff' }); math(h, `= ${sy}_{${pn}}`, 1270, 503, 26);
        if (ph === 3) { go(s, [at(0, -60, 0), at(0, 0)], 0, 700); fade(h, 750, 400); fly(v, RX - 1040, 0, 750, 800); }
      }
    }
    }

    /* ----- equation and one-line caption ----- */
    const sub = (a, b) => `<i>${a}<sub>${b}</sub></i>`;
    eq.innerHTML = !cur || !dec
      ? `${sub('h', 't')} = tanh( ${sub('x', 't')} ${sub('W', 'x')} + <i>h</i><sub><i>t</i>−1</sub> ${sub('W', 'h')} )`
      : ph === 4 ? `scores = ${sub('s', 't')} ${sub('W', 'y')}`
      : ph === 5 ? `${sub('y', 't')} = argmax softmax( ${sub('s', 't')} ${sub('W', 'y')} )`
      : `${sub('s', 't')} = tanh( ${sub('x', 't')} ${sub('W′', 'x')} + <i>s</i><sub><i>t</i>−1</sub> ${sub('W′', 'h')} )`;
    const n = cur?.inp, me = `${sy}<sub>${pn}</sub>`;
    cap.innerHTML = !cur ? 'Toy task with example weights: I = 2, 3, 4 → Q = 5, 6, 7 (digits 0–9)'
      : ph === 0 ? (n == null ? 'The decoder starts from h<sub>3</sub> with no input yet' : t > 3 ? `The last output, ${n}, becomes the next input` : `Input ${n} becomes a one-hot vector`)
      : ph === 1 ? (n == null ? 'A zero input adds nothing' : `The 1 picks row ${n} of W${pr}<sub>x</sub>`)
      : ph === 2 ? (t === 0 ? 'h<sub>0</sub> is 0, so the old memory adds nothing' : t === 3 ? 'h<sub>3</sub> is all the decoder knows about 2, 3, 4' : `The old memory goes through W${pr}<sub>h</sub>`)
      : ph === 3 ? `Add both, apply tanh: the new memory ${me}`
      : ph === 4 ? `(1 × 3) times (3 × 10) gives 10 scores, one for each digit`
      : `Softmax turns the scores into probabilities, and the highest wins: output ${cur.out}`;
  }

  /* ---------- one encoder–decoder, two sentences (pages 10 and 11) ----------
     Column vectors: h_t (3×1) = tanh(W_h h_{t-1} + W_x x_t), scores = W_y s_t with W_y 6×3.
     Both pages use exactly these matrices. Fixed by hand: W_y, the first row of the decoder W_h = [1 0 0]
     (so the first unit, the number signal, only fades through tanh), and the first-unit input of the new words:
     0 for on/the/near/inside, −0.3 for the singular nouns table/door/room. The rest was trained so that
     열쇠들은/열쇠는 네 것이다 → The keys are / The key is yours comes out right, then rounded to one decimal.
     So this is an example set up to show forgetting, not evidence about trained RNNs.
     Shown values are rounded to 2 decimals at every step. */
  const KO = (() => {
    const Q = [.4,.3,-.1,-.7,-.5,.3,.4,-.4,-.2,0,.2,.2,.1,.1,.1,.2,.1,-.1,-.1,0,.1,.2,-.7,.1,.1,-.7,-.3,.7,.1,-.1,.9,.9,.1,.5,-.1,-1.1,-.1,-.1,3,0,.3,0,1.3,.7,0,-2,-.7,0,-.9,-2.3,-2.2,1,2.4,-2.2,0,-1.2,0,-.3,-.4,0,0,-.2,0,-.3,.3,0,0,.7,0,-.3,.6,0,1,0,0,2.6,-1.6,-.3,0,0,0];
    const EV = ['열쇠들은', '열쇠는', '네', '것이다', '방 안', '문 옆', '탁자 위', '네가', '찾는'];
    const DV = ['start', 'The', 'keys', 'key', 'are', 'is', 'on', 'table', 'near', 'door', 'inside', 'room'];
    const tri = i => Q.slice(i, i + 3), mat = i => [tri(i), tri(i + 3), tri(i + 6)], EH = mat(27), DH = mat(72);
    const OUT = ['The', 'keys', 'key', 'are', 'is', 'yours'], WY6 = [[0, 0, 5], [0, 5, 0], [0, -5, 0], [5, 0, 0], [-5, 0, 0], [0, 0, -5]];
    const r = v => Math.round(v * 100) / 100, dot = (a, b) => a.reduce((q, v, i) => q + v * b[i], 0);
    const read = (st, z) => { const e = z.map(Math.exp), sum = e.reduce((a, b) => a + b), p = e.map(v => v / sum), k = p.indexOf(Math.max(...p)); return { ...st, z, p, k, out: OUT[k] }; };
    // given = the decoder's input words; without it the decoder feeds back its own output
    const run = (words, given) => {
      let h = [0, 0, 0]; const next = (x, H) => (h = H.map((row, i) => r(Math.tanh(dot(row, h) + x[i]))));
      const enc = words.map(w => ({ w, h: next(tri(3 * EV.indexOf(w)), EH) })), dec = [];
      for (let w = 'start', t = 0; t < (given ? given.length : 4); t++) {
        if (given) w = given[t];
        const st = next(tri(36 + 3 * DV.indexOf(w === 'the' ? 'The' : w)), DH);
        dec.push(read({ in: w, h: st }, WY6.map(q => r(dot(q, st))))); w = dec[t].out;
      }
      return { enc, dec };
    };
    return { ...run(['열쇠들은', '네', '것이다']), OUT, WY6,
      long: run(['방 안', '문 옆', '탁자 위', '열쇠들은', '네가', '찾는', '것이다'], ['start', 'The', 'keys', 'on', 'the', 'table', 'near', 'the', 'door', 'inside', 'the', 'room']) };
  })();

  // shared drawing helpers and the bottom panel W_y s_t → scores → softmax
  const kit = (svg, animate) => {
    const G = () => el('g', {}, svg);
    const go = (g, frames, delay, duration) => { if (animate) g.animate(frames, { delay, duration, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' }); };
    return { G, go, animate,
      fade: (g, delay = 0, t = 450) => go(g, [{ opacity: 0 }, { opacity: 1 }], delay, t),
      slide: (g, dx, dy, delay = 0, t = 700) => go(g, [{ transform: `translate(${dx}px,${dy}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], delay, t),
      cell: (g, txt, x, y, w, h, o = {}) => {
        el('rect', { x, y, width: w, height: h, fill: o.fill || '#fff', stroke: o.stroke || C.line, 'stroke-width': 1.6 }, g);
        label(g, txt, x + w / 2, y + h / 2 + (o.size || 20) * .35, o.size || 20, { 'font-weight': o.bold || 650, fill: o.ink || C.ink });
      },
      tag: (g, txt, x, y, w, fill, h = 36, size = 21) => { el('rect', { x: x - w / 2, y, width: w, height: h, rx: 8, fill }, g); label(g, txt, x, y + h / 2 + size * .35, size, { fill: '#fff', 'font-weight': 800 }); } };
  };
  function outPanel({ G, fade, slide, cell, animate }, id, st, name, ph, { first, from, verdict, bad }) {
      const Y0 = 290, RH = 33, g = G(), WX = 190, CW = 58, SX = 432, ZX = 590, BX = 884, BW = 360;
      const solved = ph > 0, hot = ph === 2 ? st.k : -1, dim = ph === 0 ? C.muted : C.ink;
      math(g, 'W_{y}', WX + 70, 276, 25); label(g, '6 × 3', WX + 124, 275, 16, { fill: C.muted, 'font-weight': 600 });
      KO.OUT.forEach((w, i) => {
        label(g, w, WX - 14, Y0 + i * RH + 24, 21, { 'text-anchor': 'end', 'font-weight': i === hot ? 800 : 600, fill: i === hot ? C.ink : dim });
        KO.WY6[i].forEach((v, j) => cell(g, raw(v), WX + j * CW, Y0 + i * RH, CW, RH, { size: 18, stroke: C.lin, fill: v ? C.linBg : '#fff', ink: v ? C.ink : '#8592a2' }));
      });
      if (first && ph === 1) fade(g);
      if (solved) {
        const v = G(), z = G();
        label(v, '×', 398, Y0 + 3 * RH + 9, 27, { 'font-weight': 700 }); math(v, name, SX + 42, Y0 + 1.5 * RH - 12, 25);
        st.h.forEach((q, i) => cell(v, num(q), SX, Y0 + (1.5 + i) * RH, 84, RH, { size: 19, fill: C.dark, stroke: C.dark, ink: '#fff' }));
        label(z, '=', 552, Y0 + 3 * RH + 9, 27, { 'font-weight': 700 }); label(z, 'Scores', ZX + 46, 275, 21, { 'font-weight': 750 });
        st.z.forEach((q, i) => cell(z, num(q), ZX, Y0 + i * RH, 92, RH, { size: 18.5, fill: i === hot ? C.linBg : '#fff' }));
        if (ph === 1) { slide(v, from[0] - SX - 42, from[1] - Y0 - 1.5 * RH, 0, 900); fade(z, 1000, 600); }
      }
      if (ph === 2) {
        const p = G(); arrow(p, id, `M${ZX + 100},${Y0 + 3 * RH} H${BX - 78}`, 'dark'); label(p, 'softmax', (ZX + 100 + BX - 78) / 2 - 4, Y0 + 3 * RH - 12, 19, { 'font-weight': 700, fill: C.dark });
        label(p, 'Probability', BX, 275, 21, { 'text-anchor': 'start', 'font-weight': 750 });
        st.p.forEach((q, i) => {
          const y = Y0 + i * RH, on = i === hot;
          label(p, KO.OUT[i], BX - 10, y + 24, 20, { 'text-anchor': 'end', 'font-weight': on ? 800 : 600, fill: on ? C.ink : C.muted });
          const b = el('rect', { x: BX, y: y + 5, width: Math.max(3, BW * q), height: RH - 10, rx: 3, fill: on ? (bad ? C.attn : C.ssm) : '#c3cdd7' }, p);
          if (animate) b.animate([{ width: '0px' }, { width: `${Math.max(3, BW * q)}px` }], { duration: 800, delay: 200, fill: 'backwards', easing: 'ease-out' });
          label(p, q < .005 ? '~0%' : `${Math.round(100 * q)}%`, BX + Math.max(3, BW * q) + 10, y + 24, on ? 23 : 18, { 'text-anchor': 'start', 'font-weight': on ? 800 : 600, fill: on ? C.ink : C.muted });
        });
        if (verdict) { const ok = G(); label(ok, verdict, 1414, Y0 + RH + 24, 24, { 'text-anchor': 'end', 'font-weight': 800, fill: bad ? '#b4433a' : '#3f7d3a' }); fade(ok, 1300); }
        fade(p);
      }
  }
  const GLOSS = ['keys (plural)', 'your', 'thing + be'];
  // beats: n = encoder words read; d = decoder step, ph 0 state, 1 scores, 2 softmax
  const OB = [{ n: 0 }, { n: 1 }, { n: 2 }, { n: 3 }];
  for (let d = 0; d < 4; d++) for (let ph = 0; ph < 3; ph++) OB.push({ n: 3, d, ph });
  const KO_END = [-1, 0, 3, 6, 9, 11, 12, 15];

  function drawKo(svg, beat, animate) {
    svg.textContent = ''; markers(svg, 'ko');
    const cap = document.getElementById('ko-caption');
    if (beat < 0) { cap.textContent = ''; return; }
    const { n, d = -1, ph = 2 } = OB[beat], K = kit(svg, animate), { G, fade, cell, tag } = K;

    /* top: the encoder–decoder */
    const EXs = [90, 260, 430], DXs = [757, 935, 1113, 1291], NW = 144, NY = 92, base = G();
    el('rect', { x: 4, y: 2, width: 512, height: 230, rx: 14, fill: '#f4f8fd' }, base); el('rect', { x: 670, y: 2, width: 746, height: 230, rx: 14, fill: '#f3f7ef' }, base);
    const head = (a, b, x) => { const t = label(base, a, x, 27, 22, { 'text-anchor': 'start', 'font-weight': 750 }); el('tspan', { dx: 9, style: 'font-size:18px', fill: C.muted, 'font-weight': 600 }, t, b); };
    head('Encoder', 'reads Korean', 18); head('Decoder', 'writes English', 684);
    const node = (x, name, v, col, bg, now) => {
      const g = G();
      el('rect', { x: x - NW / 2, y: NY, width: NW, height: 60, rx: 10, fill: '#fff', stroke: now ? C.dark : col, 'stroke-width': now ? 4 : 1.8, 'stroke-dasharray': v ? null : '6 5' }, g);
      math(g, name, x, NY + 22, 22);
      if (v) { const c = G(); v.forEach((q, i) => cell(c, num(q), x - 69 + i * 46, NY + 31, 46, 25, { size: 14.5, stroke: col, fill: bg })); if (now && animate) fade(c, 600); }
    };
    KO.enc.forEach(({ w, h }, i) => {
      const x = EXs[i], on = i < n, now = d < 0 && i === n - 1;
      node(x, `h_{${i + 1}}`, on && h, C.rnn, C.rnnBg, now);
      const g = G(); tag(g, w, x, 168, 128, on ? C.attn : '#c9b3b0'); label(g, GLOSS[i], x, 224, 16, { fill: C.muted, 'font-weight': 600 });
      if (on) { const u = G(); el('path', { d: `M${x - 8},165 h16 l-8,-9 z`, fill: C.line }, u); if (now) fade(u, 200); }
      if (i) { const a = G(); arrow(a, 'ko', `M${EXs[i - 1] + NW / 2},${NY + 30} H${x - NW / 2 - 2}`, on ? 'rnn' : 'line'); if (now) fade(a); }
    });
    if (n === 3) { const a = G(); arrow(a, 'ko', `M${EXs[2] + NW / 2},${NY + 30} H${DXs[0] - NW / 2 - 2}`, 'dark'); math(a, 's_{0} = h_{3}', 593, NY + 16, 23); if (d < 0) fade(a, 1000); }
    KO.dec.forEach((st, i) => {
      const x = DXs[i], on = i <= d, now = i === d;
      node(x, `s_{${i + 1}}`, on && st.h, C.ssm, C.ssmBg, now);
      if (on) {
        const g = G(); tag(g, st.in, x, 168, 92, C.attn); el('path', { d: `M${x - 8},165 h16 l-8,-9 z`, fill: C.line }, g); if (now && ph === 0) fade(g, i ? 300 : 0);
        if (i) { const a = G(); arrow(a, 'ko', `M${DXs[i - 1] + 48},58 H${x - 89} V186 H${x - 49}`, 'attn', true); arrow(a, 'ko', `M${DXs[i - 1] + NW / 2},${NY + 30} H${x - NW / 2 - 2}`, 'ssm'); if (now && ph === 0) fade(a); }
      }
      if (i < d || (now && ph === 2)) { const g = G(); tag(g, st.out, x, 40, 92, st.out === 'are' ? '#3f7d3a' : C.ssm); el('path', { d: `M${x - 8},88 h16 l-8,-9 z`, fill: C.line }, g); if (now) fade(g, 900); }
    });
    if (beat === 0) fade(base);

    /* bottom: W_y s_t → scores → softmax */
    if (d >= 0 && (ph > 0 || d > 0)) outPanel(K, 'ko', KO.dec[d], `s_{${d + 1}}`, ph, { first: d === 0, from: [DXs[d], NY], verdict: d === 3 ? '✓ The keys are yours.' : KO.dec[d].out === 'are' ? '✓ are, not is' : '' });
    label(svg, 'Example weights', 1414, 276, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });

    const st = KO.dec[d];
    cap.textContent = beat === 0 ? 'Translate 열쇠들은 네 것이다 into The keys ___ yours'
      : d < 0 ? (n === 3 ? 'h₃ holds the whole Korean sentence' : `The encoder reads ${KO.enc[n - 1].w}`)
      : ph === 0 ? (d ? `The decoder reads its own word “${st.in}”` : 'The decoder starts from h₃')
      : ph === 1 ? (st.out === 'are' ? `Score of “are”: 5 × ${num(st.h[0])} + 0 + 0 = ${num(st.z[3])}` : 'One score for each English word')
      : `Softmax picks “${st.out}” with ${Math.round(100 * st.p[st.k])}%`;
  }

  /* ---------- page 11: the same matrices, a long sentence ---------- */
  const LB = [...Array(8)].map((_, n) => ({ n })); // beats: encoder words read, then decoder words, then scores, softmax
  const LONG_END = [-1, 0, 7];
  // after keys, table and room the full output step is worked out (ph 1 scores, ph 2 softmax)
  for (let d = 0; d < 12; d++) {
    LB.push({ n: 7, d, ph: 0 });
    if ([2, 5, 8, 11].includes(d)) LONG_END.push(LB.length - 1);
    if ([2, 5, 11].includes(d)) { LB.push({ n: 7, d, ph: 1 }); if (d === 11) LONG_END.push(LB.length - 1); LB.push({ n: 7, d, ph: 2 }); LONG_END.push(LB.length - 1); }
  }
  const LGLOSS = ['in room', 'near door', 'on table', 'keys', 'you', 'look for', 'thing + be'];

  function drawLong(svg, beat, animate) {
    svg.textContent = ''; markers(svg, 'kl');
    const cap = document.getElementById('long-caption');
    if (beat < 0) { cap.textContent = ''; return; }
    const { n, d = -1, ph = 0 } = LB[beat], K = kit(svg, animate), { G, fade, cell, tag } = K, { enc, dec } = KO.long;
    const EX = i => 40 + i * 68, DX = i => 562 + i * 74.5, CY = 92, RH = 23, base = G();
    const tint = v => { const k = Math.min(1, Math.abs(v) / .91), c = v >= 0 ? [217, 143, 134] : [65, 140, 182]; return `rgb(${c.map(q => Math.round(255 - (255 - q) * k))})`; };
    el('rect', { x: 2, y: 2, width: 484, height: 226, rx: 14, fill: '#f4f8fd' }, base); el('rect', { x: 522, y: 2, width: 896, height: 226, rx: 14, fill: '#f3f7ef' }, base);
    const head = (a, b, x) => { const t = label(base, a, x, 27, 22, { 'text-anchor': 'start', 'font-weight': 750 }); el('tspan', { dx: 9, style: 'font-size:18px', fill: C.muted, 'font-weight': 600 }, t, b); };
    head('Encoder', 'reads Korean', 16); head('Decoder', '', 536);
    label(base, 'The words before the blank are given', 970, 220, 15, { fill: C.muted, 'font-weight': 600 });
    if (beat === 0) fade(base);
    const node = (x, w, name, v, dc, now, word, size, hot) => {
      const g = G(), col = dc ? C.ssm : C.rnn;
      math(g, name, x, CY - 9, 20);
      if (v) { const c = G(); v.forEach((q, i) => cell(c, num(q), x - w / 2, CY + i * RH, w, RH, { size: 16, stroke: col, fill: dc ? (i ? C.ssmBg : tint(q)) : C.rnnBg, bold: dc && !i ? 800 : 600 })); if (now) fade(c, 250); }
      el('rect', { x: x - w / 2, y: CY, width: w, height: 3 * RH, rx: v ? 0 : 5, fill: 'none', stroke: now ? C.dark : col, 'stroke-width': now ? 4 : 1.6, 'stroke-dasharray': v ? null : '6 5' }, G());
      const t = G(); tag(t, word, x, 172, w + (dc ? 6 : 4), v ? C.attn : '#c9b3b0', 30, size);
      if (hot) el('rect', { x: x - w / 2 - 3, y: 172, width: w + 6, height: 30, rx: 8, fill: 'none', stroke: '#2f6f99', 'stroke-width': 3 }, t);
      if (v) el('path', { d: `M${x - 7},170 h14 l-7,-7 z`, fill: C.line }, t);
    };
    const step = (x, col) => el('path', { d: `M${x},${CY + 27} l8,7.5 l-8,7.5 z`, fill: C[col] }, G());
    enc.forEach(({ w, h }, i) => { node(EX(i), 60, `h_{${i + 1}}`, i < n && h, false, d < 0 && i === n - 1, w, 15.5); label(svg, LGLOSS[i], EX(i), 220, 13, { fill: C.muted, 'font-weight': 600 }); if (i && i < n) step(EX(i) - 38, 'rnn'); });
    if (n === 7) { const a = G(); arrow(a, 'kl', `M${EX(6) + 31},${CY + 34} H${DX(0) - 31}`, 'dark'); if (d < 0) fade(a, 500); }
    dec.forEach((st, i) => {
      const noun = ['table', 'door', 'room'].includes(st.in);
      node(DX(i), 58, `s_{${i + 1}}`, i <= d && st.h, true, i === d && ph === 0, st.in, st.in.length > 5 ? 17 : 18, noun && i <= d);
      if (i && i <= d) step(DX(i) - 41, 'ssm');
    });
    const flag = (i, txt, ok) => { const g = G(), x = Math.min(DX(i), 1360); el('rect', { x: x - 53, y: 33, width: 106, height: 32, rx: 8, fill: ok ? C.ssmBg : C.attnBg, stroke: ok ? C.ssm : '#c9675b', 'stroke-width': 2 }, g); label(g, txt, x, 56, 19, { 'font-weight': 800 }); return g; };
    const pct = (st, k) => Math.round(100 * st.p[k]);
    for (const i of [2, 5]) if (d > i || (d === i && ph === 2)) { const g = flag(i, `✓ are ${pct(dec[i], 3)}%`, true); if (d === i) fade(g, 1200); }
    if (d === 11 && ph === 2) fade(flag(11, `✗ ${dec[11].out} ${pct(dec[11], dec[11].k)}%`, false), 1200);

    /* bottom: the number signal word by word, then the same output step as page 10 */
    if (ph === 0 && d >= 0) {
      const g = G(), B = 364, H = 78;
      label(g, 'Number signal', 478, 338, 22, { 'text-anchor': 'end', 'font-weight': 750 });
      label(g, 'first value of each state', 478, 362, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
      label(g, 'Score of “are” = 5 × signal', 506, 443, 20, { 'text-anchor': 'end', 'font-weight': 750, fill: '#a3564d' });
      label(g, 'Score of “is” = −5 × signal', 506, 477, 20, { 'text-anchor': 'end', 'font-weight': 750, fill: '#2f6f99' });
      dec.forEach((st, i) => {
        if (i > d) return;
        const v = st.h[0], h = Math.max(2, Math.abs(v) * H), b = G(), weak = i < 2;
        const bar = el('rect', { x: DX(i) - 22, y: v >= 0 ? B - h : B, width: 44, height: h, rx: 3, fill: v >= 0 ? C.attn : C.rnn, opacity: weak ? .45 : 1 }, b);
        if (i === d && animate) bar.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 700, delay: 300, fill: 'backwards', easing: 'ease-out' });
        bar.style.transformOrigin = `0 ${B}px`;
        label(b, num(v), DX(i), v >= 0 ? B - h - 9 : B + h + 23, 19, { 'font-weight': 750 }); if (i === d) fade(b, 200);
        label(b, st.in, DX(i), v >= 0 ? B + 22 : B - 10, 16, { fill: C.muted, 'font-weight': 600 });
        if (!weak) { // the output step for the two verbs: the higher score is filled
          const c = G(), are = st.z[3], is = st.z[4];
          cell(c, num(are), DX(i) - 34, 420, 68, 33, { size: 18, bold: are > is ? 800 : 600, stroke: C.attn, fill: are > is ? C.attnBg : '#fff', ink: are > is ? C.ink : C.muted });
          cell(c, num(is), DX(i) - 34, 454, 68, 33, { size: 18, bold: is > are ? 800 : 600, stroke: C.rnn, fill: is > are ? '#cfe2f3' : '#fff', ink: is > are ? C.ink : C.muted });
          if (i === d) fade(c, 700);
        }
      });
      el('path', { d: `M528,${B} H1414`, stroke: '#8592a2', 'stroke-width': 1.8 }, g);
      if (d === 0) fade(g);
    }
    if (ph > 0) {
      outPanel(K, 'kl', dec[d], `s_{${d + 1}}`, ph, { first: true, from: [DX(d), CY], bad: d === 11, verdict: ph < 2 ? '' : d === 2 ? '✓ “are” is clear' : d === 5 ? '✓ still “are”, but weaker' : '✗ should be “are”' });
      if (d === 11 && ph === 2) { // the three worked steps side by side
        const t = G(), at = [2, 5, 11], xs = [1236, 1314, 1392], p = (i, k) => dec[i].p[k] < .005 ? '~0%' : `${pct(dec[i], k)}%`;
        at.forEach((i, c) => { label(t, dec[i].in, xs[c], 396, 18, { fill: C.muted, 'font-weight': 700 }); label(t, p(i, 3), xs[c], 428, 20, { 'font-weight': dec[i].p[3] > dec[i].p[4] ? 800 : 600 }); label(t, p(i, 4), xs[c], 460, 20, { 'font-weight': dec[i].p[4] > dec[i].p[3] ? 800 : 600 }); });
        label(t, 'are', 1186, 428, 20, { 'text-anchor': 'end', 'font-weight': 750, fill: '#a3564d' }); label(t, 'is', 1186, 460, 20, { 'text-anchor': 'end', 'font-weight': 750, fill: '#2f6f99' });
        el('path', { d: 'M1150,404 H1414', stroke: C.line, 'stroke-width': 1.5 }, t); fade(t, 1500);
      }
    }
    label(svg, ph ? 'Same example weights as page 10' : 'Same example weights as page 10, set up to show forgetting', 1414, ph ? 276 : 262, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });

    const st = dec[d], f = v => num(v), was = d > 0 ? f(dec[d - 1].h[0]) : '', move = d > 0 ? `${was} → ${f(st.h[0])}` : '';
    cap.textContent = beat === 0 ? 'The keys on the table near the door inside the room ___ what you are looking for'
      : d < 0 ? (n === 7 ? 'h₇ holds the whole Korean sentence' : `The encoder reads ${enc[n - 1].w}`)
      : ph === 1 ? `Score of “are”: 5 × ${st.h[0] < 0 ? `(${f(st.h[0])})` : f(st.h[0])} = ${f(st.z[3])}, score of “is”: ${f(st.z[4])}`
      : ph === 2 ? (d === 11 ? `Softmax picks “is” (${pct(st, 4)}%), and “are” drops to ${pct(st, 3)}%` : d === 5 ? `After “table”: “are” drops to ${pct(st, 3)}%` : `Right after “keys”: “are” gets ${pct(st, 3)}%`)
      : d < 2 ? 'The decoder starts writing'
      : d === 2 ? `“keys” sets a strong plural signal: ${f(st.h[0])}`
      : d === 11 ? `“room” is singular and turns the sign: ${move}`
      : ['table', 'door'].includes(st.in) ? `“${st.in}” is singular and pushes against it: ${move}`
      : Math.abs(st.h[0]) < .05 ? 'The plural signal is gone' : `“${st.in}” says nothing about number, the signal fades: ${move}`;
  }

  /* ---------- "The keys on the table ... room ___": the user's hand-designed toy example ----------
     Column vectors here: h_t (2×1) = tanh(W_h h_{t-1} + W_x x_t), W_x is 2×9, W_h is 2×2.
     First unit = grammatical number (+ plural, − singular), second unit = context. */
  const VOC = ['the', 'keys', 'key', 'on', 'table', 'near', 'door', 'inside', 'room'];
  const KX = [[0, 1, -1, 0, -.25, 0, -.25, 0, -.25], [0, 1, 1, .5, 1, .5, 1, .5, 1]], KH = [[1, 0], [0, .5]];
  const SENT = ['The', 'keys', 'on', 'the', 'table', 'near', 'the', 'door', 'inside', 'the', 'room'];
  const forwardKeys = (words, linear) => {
    let h = [0, 0];
    return words.map(w => {
      const v = VOC.indexOf(w.toLowerCase()), prev = h, fromX = KX.map(r => r[v]), fromH = KH.map(r => r[0] * prev[0] + r[1] * prev[1]);
      const sum = fromX.map((q, i) => q + fromH[i]);
      h = linear ? sum : sum.map(Math.tanh);
      return { v, prev, fromX, fromH, sum, h, are: 1 / (1 + Math.exp(-2 * h[0])) }; // softmax([h1, −h1])
    });
  };
  const VAN = forwardKeys(SENT), LIN = forwardKeys(SENT, true);
  const asKey = SENT.map(w => w === 'keys' ? 'key' : w);
  const raw = v => String(v).replace('-', '−');

  /* page 12: word by word. ph 0 = look up W_x x_t, 1 = W_h h_{t−1}, 2 = add + tanh, 3 = predict the verb */
  const KB = [{ t: -1, ph: 0 }], KEYS_END = [-1, 0];
  SENT.forEach((_, t) => {
    const slow = t === 1; // "keys" is shown one calculation per click
    for (let ph = 0; ph < 3; ph++) { KB.push({ t, ph }); if (slow) KEYS_END.push(KB.length - 1); }
    if ([0, 2, 3, 4, 7, 10].includes(t)) KEYS_END.push(KB.length - 1);
    if (t === 1 || t === 10) { KB.push({ t, ph: 3 }); KEYS_END.push(KB.length - 1); }
  });

  function drawKeys(svg, beat, animate) {
    svg.textContent = ''; markers(svg, 'ky');
    const cap = document.getElementById('keys-caption');
    if (beat < 0) { cap.textContent = ''; return; }
    const { t, ph } = KB[beat], cur = VAN[t];
    const G = (p = svg) => el('g', {}, p);
    const go = (g, frames, delay = 0, duration = 700) => { if (animate) g.animate(frames, { delay, duration, easing: 'cubic-bezier(.45,0,.2,1)', fill: 'backwards' }); return g; };
    const fade = (g, delay = 0, d = 400) => go(g, [{ opacity: 0 }, { opacity: 1 }], delay, d);
    const fly = (g, dx, dy, delay = 0, d = 700) => go(g, [{ transform: `translate(${dx}px,${dy}px)`, opacity: 0 }, { transform: `translate(${dx}px,${dy}px)`, opacity: 1, offset: .15 }, { transform: 'none', opacity: 1 }], delay, d);
    const cell = (g, txt, x, y, w, h, o = {}) => {
      el('rect', { x, y, width: w, height: h, fill: o.fill || '#fff', stroke: o.stroke || C.line, 'stroke-width': 1.6 }, g);
      label(g, txt, x + w / 2, y + h / 2 + (o.size || 20) * .35, o.size || 20, { 'font-weight': o.bold || 650, fill: o.ink || C.ink });
    };
    const col = (g, v, x, y, w, h, o = {}) => v.forEach((q, i) => cell(g, o.raw ? raw(q) : num(q, 4), x, y + i * h, w, h, { ...o, fill: o.fills ? o.fills[i] : o.fill }));
    // number unit: pink = plural left, blue = singular
    const ink = v => { const k = Math.min(1, Math.abs(v) / .7616), [r, g, b] = v >= 0 ? [217, 143, 134] : [65, 140, 182]; return `rgb(${[r, g, b].map(c => Math.round(255 - (255 - c) * k))})`; };

    /* top: the sentence */
    const X = i => 170 + i * 119.8, W = 98, YB = 46, H = 29, base = G();
    label(base, 'Number', 108, YB + 21, 20, { 'text-anchor': 'end', 'font-weight': 700 });
    label(base, 'Context', 108, YB + H + 21, 20, { 'text-anchor': 'end', 'font-weight': 600, fill: C.muted });
    SENT.forEach((w, i) => {
      const x = X(i), done = i < t || (i === t && ph >= 2), now = i === t, g = G();
      el('rect', { x: x - W / 2, y: YB, width: W, height: 2 * H, rx: 4, fill: '#fff', stroke: now ? C.dark : C.rnn, 'stroke-width': now ? 4 : 1.6, 'stroke-dasharray': i > t ? '6 5' : null }, g);
      if (done) {
        const v = G(); col(v, VAN[i].h, x - W / 2, YB, W, H, { fills: [ink(VAN[i].h[0]), '#fff'], stroke: now ? C.dark : C.rnn, size: 18.5 });
        if (now && ph === 2) fly(v, 1112 - x, 370 - YB, 1500, 800);
        if (i < 10) { const r = G(); el('path', { d: `M${x + W / 2 + 6},${YB + H - 7} l10,7 l-10,7 z`, fill: C.rnn }, r); if (now && ph === 2) fade(r, 2200, 200); }
      }
      const noun = ['table', 'door', 'room'].includes(w);
      label(svg, w, x, 136, 25, { 'font-weight': w === 'keys' || noun ? 800 : 600, fill: i > t ? '#8592a2' : w === 'keys' ? '#b4655c' : noun ? '#2f6f99' : C.ink });
      if ((i === 1 || i === 10) && (i < t || (now && ph === 3))) {
        const ok = VAN[i].are > .5, tag = G();
        el('rect', { x: x - W / 2 - 5, y: 2, width: W + 10, height: 34, rx: 9, fill: ok ? C.ssmBg : C.attnBg, stroke: ok ? C.ssm : '#c9675b', 'stroke-width': 2 }, tag);
        label(tag, `${ok ? '✓ are' : '✗ is'} ${Math.round(100 * Math.max(VAN[i].are, 1 - VAN[i].are))}%`, x, 26, 20, { 'font-weight': 800 });
        if (now && ph === 3) fade(tag, 1500);
      }
    });
    if (beat === 0) fade(base);

    /* bottom: the calculation for the current word */
    const WX0 = 100, CW = 62, RH = 34, YX = 208, YW = 276, RX = 712, YH = 418, m = G();
    el('path', { d: 'M0,156 H1420', stroke: '#e0e5ec', 'stroke-width': 1.5 }, m);
    VOC.forEach((w, j) => label(m, w, WX0 + j * CW + CW / 2, 198, 17.5, { 'font-weight': cur?.v === j ? 800 : 600, fill: cur?.v === j ? C.ink : C.muted }));
    math(m, 'x_{t}', 52, YX + 18, 25); label(m, '9 × 1', 52, YX + 38, 15.5, { fill: C.muted, 'font-weight': 600 });
    VOC.forEach((_, j) => { const hot = cur?.v === j; cell(m, cur ? (hot ? '1' : '0') : '', WX0 + j * CW, YX, CW, 30, { stroke: C.attn, fill: hot ? C.attn : '#fff', ink: hot ? '#fff' : '#8592a2', size: 18 }); });
    math(m, 'W_{x}', 52, YW + 32, 25); label(m, '2 × 9', 52, YW + 54, 15.5, { fill: C.muted, 'font-weight': 600 });
    KX.forEach((r, i) => r.forEach((v, j) => cell(m, raw(v), WX0 + j * CW, YW + i * RH, CW, RH, { stroke: C.attn, fill: cur?.v === j ? C.attnBg : '#fff', ink: v ? C.ink : '#8592a2', size: 18 })));
    math(m, 'W_{h}', 52, YH + 32, 25); label(m, '2 × 2', 52, YH + 54, 15.5, { fill: C.muted, 'font-weight': 600 });
    KH.forEach((r, i) => r.forEach((v, j) => cell(m, raw(v), WX0 + j * CW, YH + i * RH, CW, RH, { stroke: C.rnn, fill: C.rnnBg, ink: v ? C.ink : '#8592a2', size: 18 })));
    label(m, 'Hand-designed weights', 1418, 184, 18, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
    if (beat === 0) fade(m, 400);
    if (!cur) { cap.textContent = 'A simpler RNN: two hidden units, starting from an empty memory'; return; }

    const cxv = WX0 + cur.v * CW + CW / 2, n = t + 1;
    const a = G(), r1 = G();
    arrow(a, 'ky', `M${cxv},${YX + 31} V${YW - 3}`, 'attn');
    arrow(a, 'ky', `M${WX0 + 9 * CW + 4},${YW + RH} H${RX - 4}`, 'attn');
    col(r1, cur.fromX, RX, YW, 92, RH, { raw: true, stroke: C.attn, fill: C.attnBg }); math(r1, `W_{x} x_{${n}}`, RX + 46, YW - 12, 24);
    if (ph === 0) { fade(a, 300); fly(r1, cxv - RX - 46, 0, 500, 900); }
    if (ph >= 1) {
      const p = G(), r2 = G();
      label(p, '×', 244, YH + RH + 9, 26, { 'font-weight': 700 });
      col(p, cur.prev, 268, YH, 92, RH, { stroke: C.rnn, fill: C.rnnBg }); math(p, `h_{${n - 1}}`, 314, YH - 12, 24);
      arrow(p, 'ky', `M366,${YH + RH} H${RX - 4}`, 'rnn');
      col(r2, cur.fromH, RX, YH, 92, RH, { stroke: C.rnn, fill: C.rnnBg }); math(r2, `W_{h} h_{${n - 1}}`, RX + 46, YH - 12, 24);
      label(r2, '+', RX + 46, 378, 30, { 'font-weight': 700 });
      if (ph === 1) { if (t) fly(p, X(t - 1) - 314, YB - YH, 0, 900); else fade(p); fly(r2, 314 - RX - 46, 0, 900, 700); }
    }
    if (ph >= 2) {
      const s = G(), h = G(), YS = 336;
      el('path', { d: `M${RX + 102},${YW + 4} h12 V${YH + 2 * RH - 4} h-12 M${RX + 114},${YS + RH} h18`, fill: 'none', stroke: C.line, 'stroke-width': 2 }, s);
      col(s, cur.sum, RX + 138, YS, 92, RH, {}); label(s, 'sum', RX + 184, YS - 12, 20, { fill: C.muted, 'font-weight': 600 });
      arrow(h, 'ky', `M${RX + 234},${YS + RH} H1058`, 'dark'); label(h, 'tanh', 1000, YS + RH - 12, 21, { 'font-weight': 700, fill: C.dark });
      const v = G(h); col(v, cur.h, 1062, YS, 100, RH, { fills: [ink(cur.h[0]), '#fff'], stroke: C.dark, bold: 750 }); math(h, `h_{${n}}`, 1112, YS - 12, 25);
      if (ph === 2) { go(s, [{ transform: 'translate(-40px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 0, 500); fade(h, 600); }
      if (t > 1 && ph === 2) { // what happened to the number signal
        const d = G(), was = cur.prev[0], drop = cur.sum[0], lines = cur.fromX[0] ? [['Before', was], [`“${SENT[t]}” −0.25`, drop], ['After tanh', cur.h[0]]] : [['Before', was], ['After tanh', cur.h[0]]];
        label(d, 'Number signal', 1200, 350, 19, { 'text-anchor': 'start', 'font-weight': 750 });
        lines.forEach(([k, q], i) => { label(d, k, 1200, 380 + i * 28, 18, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 600 }); label(d, num(q, 4), 1418, 380 + i * 28, 19, { 'text-anchor': 'end', 'font-weight': 750 }); });
        fade(d, 1100);
      }
    }
    if (ph === 3) {
      const o = G(), YO = 336, ok = cur.are > .5;
      label(o, 'are', 1216, YO + 23, 22, { 'font-weight': 750 }); label(o, 'is', 1216, YO + RH + 23, 22, { 'font-weight': 750 });
      col(o, [cur.h[0], -cur.h[0]], 1240, YO, 92, RH, { stroke: C.lin, fill: '#fff' }); math(o, 'W_{y} h', 1284, YO - 12, 24).append(el('tspan', { dy: 6, style: 'font-size:16px' }, null, n));
      label(o, `${(100 * cur.are).toFixed(1)}%`, 1418, YO + 24, 22, { 'text-anchor': 'end', 'font-weight': ok ? 800 : 600, fill: ok ? C.ink : C.muted });
      label(o, `${(100 - 100 * cur.are).toFixed(1)}%`, 1418, YO + RH + 24, 22, { 'text-anchor': 'end', 'font-weight': ok ? 600 : 800, fill: ok ? C.muted : C.ink });
      label(o, 'softmax', 1418, YO - 12, 19, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
      math(o, 'W_{y}', 1212, YO + 124, 24); [[1, 0], [-1, 0]].forEach((q, i) => q.forEach((v, j) => cell(o, raw(v), 1240 + j * 46, YO + 86 + i * 30, 46, 30, { stroke: C.lin, ink: v ? C.ink : '#8592a2', size: 18 })));
      fade(o, 200, 600);
    }

    const f = v => num(v, 4), sig = `${f(cur.prev[0])} → ${f(cur.h[0])}`, w = SENT[t];
    cap.textContent = ph === 0 ? `“${w}” picks its column of Wx`.replace('Wx', 'Wₓ')
      : ph === 1 ? (t < 2 ? 'The old memory is still empty' : `The old memory comes back: number signal ${f(cur.fromH[0])}`)
      : ph === 3 ? (cur.are > .5 ? 'Short sentence: “The keys are yours.” Correct' : 'Long sentence: the RNN picks “is”. Wrong')
      : t === 0 ? '“The” carries no number, so the state stays 0'
      : t === 1 ? 'The plural signal is stored: 0.7616'
      : cur.fromX[0] ? `Decay and interference together: ${sig}` : `No new number signal, yet tanh shrinks it: ${sig}`;
  }

  /* ---------- pages 13 and 15: vanilla vs linear, revealed with data-step ---------- */
  const VCOL = '#2f7fae', LCOL = '#b9770e';
  function lineChart(svg, { from, lo, hi, ticks, series, unit }) {
    const L = 70, R = 800, T = 24, B = 410, n = SENT.length - from, X = i => L + 30 + (R - L - 60) * i / (n - 1), Y = v => B - (B - T) * (v - lo) / (hi - lo);
    const ax = el('g', { 'data-step': 2 }, svg);
    for (const v of ticks) {
      el('line', { x1: L, x2: R, y1: Y(v), y2: Y(v), stroke: v === 0 ? '#8592a2' : '#e6ebf1', 'stroke-width': v === 0 ? 1.8 : 1 }, ax);
      el('text', { x: L - 12, y: Y(v) + 7, 'text-anchor': 'end', class: 'fig-tick' }, ax, num(v, 1));
    }
    SENT.slice(from).forEach((w, i) => label(ax, unit === 'D' && i === 0 ? 'keys/key' : w, X(i), B + 32, 19, { 'font-weight': w === 'keys' ? 800 : ['table', 'door', 'room'].includes(w) ? 750 : 550, fill: w === 'keys' ? '#b4655c' : ['table', 'door', 'room'].includes(w) ? '#2f6f99' : C.muted }));
    for (const s of series) {
      const g = el('g', { 'data-step': s.step, class: 'draw' }, svg), d = s.v.slice(from);
      el('path', { d: d.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: s.col, 'stroke-width': 3.5, 'stroke-linejoin': 'round', pathLength: 1, class: 'draw-line' }, g);
      d.forEach((v, i) => {
        const c = el('circle', { cx: X(i), cy: Y(v), r: 6, fill: s.col, stroke: '#fff', 'stroke-width': 2 }, g);
        el('title', {}, c, `${s.name}, ${SENT[i + from]}: ${num(v, 4)}`);
        if (s.mark.includes(i + from)) { const peak = s.below && from === 0 && i === 1, slope = !s.below && d[i - 1] > v; // keep the number off the line
          label(g, num(v), X(i) + (peak ? 26 : slope ? 20 : 0), Y(v) + (s.below && !peak ? 30 : -15), 19, { 'font-weight': 700 }); }
      });
      label(g, s.name, R + 10, Y(d[n - 1]) + 7, 22, { 'text-anchor': 'start', 'font-weight': 750 });
    }
    return { X, Y, L, R, ax };
  }
  (function linearPage() {
    const svg = document.getElementById('rnn-linear'); if (!svg) return;
    const { Y, L, R, ax } = lineChart(svg, { from: 0, lo: -.4, hi: 1.2, ticks: [-.4, 0, .4, .8, 1.2], series: [
      { name: 'Vanilla', v: VAN.map(s => s.h[0]), col: VCOL, step: 2, mark: [1, 4, 7, 10], below: true },
      { name: 'Linear', v: LIN.map(s => s.h[0]), col: LCOL, step: 3, mark: [1, 4, 7, 10] }] });
    const z = el('rect', { x: L, y: Y(0), width: R - L, height: Y(-.4) - Y(0), fill: C.attnBg, opacity: .55 }); ax.prepend(z);
    label(ax, 'above 0 → “are”', L + 112, Y(0) - 10, 18, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 650 });
    label(ax, 'below 0 → “is”', L + 112, Y(0) + 26, 18, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 650 });
    const card = (step, y, title, i) => {
      const g = el('g', { 'data-step': step }, svg);
      label(g, title, 960, y, 22, { 'text-anchor': 'start', 'font-weight': 750 });
      [['Vanilla', VAN[i], VCOL], ['Linear', LIN[i], LCOL]].forEach(([n, s, col], k) => {
        const yy = y + 20 + k * 62, ok = s.are > .5;
        el('rect', { x: 960, y: yy, width: 450, height: 52, rx: 10, fill: ok ? C.ssmBg : C.attnBg }, g);
        el('circle', { cx: 984, cy: yy + 26, r: 7, fill: col }, g);
        label(g, n, 1002, yy + 33, 21, { 'text-anchor': 'start', 'font-weight': 650 });
        label(g, `${ok ? '✓ are' : '✗ is'}`, 1190, yy + 34, 25, { 'font-weight': 800 });
        label(g, `P(are) = ${(100 * s.are).toFixed(1)}%`, 1394, yy + 33, 20, { 'text-anchor': 'end', 'font-weight': 600 });
      });
    };
    card(4, 46, 'Short: The keys ___', 1); card(5, 246, 'Long: The keys … the room ___', 10);
    label(svg, 'Hand-designed weights', 960, 430, 18, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 600, 'data-step': 5 });
    label(svg, 'Number unit of the hidden state', 0, 8, 20, { 'text-anchor': 'start', 'font-weight': 700, 'data-step': 2 });
  })();
  (function distancePage() {
    // same sentence with "keys" (A) or "key" (B): the first value of each state, and A − B at four words
    const svg = document.getElementById('rnn-dist'); if (!svg) return;
    const at = [0, 3, 6, 9], words = SENT.slice(1), sgn = v => v < 0 ? `(${num(v)})` : num(v), KEYS = '#b4655c', KEY = '#2f6f99';
    const top = el('g', { 'data-step': 2 }, svg);
    label(top, 'Number signal in the hidden state:  + plural,  − singular', 0, 14, 20, { 'text-anchor': 'start', 'font-weight': 700 });
    label(top, 'Toy example with hand-designed weights', 1416, 14, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 600 });
    [['Vanilla RNN', 'with tanh', false, 120, 2], ['Linear RNN', 'without tanh', true, 850, 4]].forEach(([name, sub, linear, x0, step]) => {
      const A = forwardKeys(SENT, linear).slice(1).map(q => q.h[0]), B = forwardKeys(asKey, linear).slice(1).map(q => q.h[0]);
      const X = i => x0 + i * 54, Y = v => 154 - v * 64, g = el('g', { 'data-step': step }, svg), d = el('g', { 'data-step': step + 1 }, svg);
      const t = label(g, name, x0 - 30, 48, 23, { 'text-anchor': 'start', 'font-weight': 800 }); el('tspan', { dx: 9, style: 'font-size:18px', fill: C.muted, 'font-weight': 600 }, t, sub);
      for (const v of [1, 0, -1]) { el('line', { x1: x0 - 30, x2: X(9) + 14, y1: Y(v), y2: Y(v), stroke: v ? '#e6ebf1' : '#8592a2', 'stroke-width': v ? 1 : 1.8 }, g); el('text', { x: x0 - 40, y: Y(v) + 6, 'text-anchor': 'end', class: 'fig-tick' }, g, v > 0 ? '+1' : v ? '−1' : '0'); }
      const path = V => V.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Y(v)}`).join(' ');
      el('path', { d: `${path(A)} ${B.map((v, i) => `L${X(i)},${Y(v)}`).reverse().join(' ')} Z`, fill: C.linBg, opacity: .75 }, d);
      at.forEach(i => el('path', { d: `M${X(i)},${Y(A[i]) + 9} V${Y(B[i]) - 9}`, stroke: C.lin, 'stroke-width': 4 }, d));
      [[A, KEYS, 'keys', -1], [B, KEY, 'key', 1]].forEach(([V, col, n, side]) => {
        const L = el('g', { 'data-step': step }, svg);
        el('path', { d: path(V), fill: 'none', stroke: col, 'stroke-width': 3.4, 'stroke-linejoin': 'round' }, L);
        V.forEach((v, i) => el('circle', { cx: X(i), cy: Y(v), r: at.includes(i) ? 6.5 : 4, fill: col, stroke: '#fff', 'stroke-width': 1.5 }, L));
        at.forEach(i => label(L, num(V[i]), X(i) + (side < 0 && i ? 14 : 0), Y(V[i]) + (side < 0 ? -13 : 25), 18, { 'font-weight': 750, stroke: '#fff', 'stroke-width': 5, 'paint-order': 'stroke' }));
        label(L, n, X(9) + 20, Y(V[9]) + 7, 22, { 'text-anchor': 'start', 'font-weight': 800, fill: col });
      });
      words.forEach((w, i) => label(g, i ? w : 'keys/key', X(i), 312, 17, { 'font-weight': at.includes(i) ? 750 : 550, fill: at.includes(i) ? C.ink : C.muted }));
      at.forEach(i => {
        el('rect', { x: X(i) - 68, y: 326, width: 136, height: 66, rx: 9, fill: C.linBg, stroke: C.lin, 'stroke-width': 1.4 }, d);
        const q = el('text', { x: X(i), y: 350, 'text-anchor': 'middle', style: 'font-size:17px', 'font-weight': 700 }, d);
        el('tspan', { fill: KEYS }, q, num(A[i])); el('tspan', { fill: C.ink }, q, ' − '); el('tspan', { fill: KEY }, q, sgn(B[i]));
        label(d, `= ${num(A[i] - B[i])}`, X(i), 381, 23, { 'font-weight': 800 });
      });
      const keep = Math.round(100 * (A[9] - B[9]) / (A[0] - B[0]));
      label(d, keep === 100 ? 'The whole difference is left: 100%' : `Only ${keep}% of the difference is left`, (X(0) + X(9)) / 2, 428, 23, { 'font-weight': 800 });
    });
  })();

  /* ---------- page 12: h_T = tanh(tanh(…tanh(1)…)), no new input, recurrent weight 1 ---------- */
  const ITER = [1]; while (ITER.length < 20) ITER.push(Math.tanh(ITER[ITER.length - 1]));
  const TANH_END = [-1, 0, 1, 2, 4, 5]; // beat b < 5 shows h_1 … h_{b+1}; beat 5 = the general form

  function drawTanh(svg, beat, animate) {
    svg.textContent = ''; markers(svg, 'th');
    const cap = document.getElementById('tanh-caption');
    if (beat < 0) { cap.textContent = ''; return; }
    const { G, fade } = kit(svg, animate), n = Math.min(beat + 1, 5), all = beat === 5, left = { 'text-anchor': 'start' };
    const pale = v => num(v, 4);
    // upright tanh, italic h with a subscript
    const eqn = (g, sub, rest, x, y, size) => {
      const t = el('text', { x, y, class: 'fig-math', style: `font-size:${size}px`, 'text-anchor': 'start' }, g);
      el('tspan', { 'font-style': 'italic' }, t, 'h'); el('tspan', { dy: size * .24, style: `font-size:${size * .68}px`, 'font-style': 'italic' }, t, sub);
      el('tspan', { dy: -size * .24, style: 'font-style:normal' }, t, rest); return t;
    };
    const draw = (p, d, col, w, o = {}) => el('path', { d, fill: 'none', stroke: col, 'stroke-width': w, 'stroke-linejoin': 'round', ...o }, p);

    /* left: the unrolled recurrence */
    for (let i = 0; i < n; i++) {
      const g = G(), y = 62 + i * 46;
      eqn(g, i + 1, ` = ${'tanh('.repeat(i)}1${')'.repeat(i)}`, 4, y, 24);
      if (i) { label(g, '=', 356, y, 21, { fill: C.muted }); label(g, pale(ITER[i]), 448, y, 22, { 'text-anchor': 'end', 'font-weight': i === beat ? 800 : 650 }); }
      if (i === beat) fade(g);
    }
    if (all) {
      const g = G();
      el('rect', { x: 2, y: 284, width: 446, height: 92, rx: 10, fill: C.rnnBg, stroke: C.rnn, 'stroke-width': 1.8 }, g);
      eqn(g, 'T', ' = tanh(tanh(⋯tanh(1)⋯))', 46, 322, 28);
      draw(g, 'M112,334 q0,9 9,9 H228 q9,0 9,8 q0,-8 9,-8 H327 q9,0 9,-9', C.dark, 1.8);
      label(g, 'T − 1 times', 237, 369, 18, { 'font-weight': 650 });
      const t = eqn(g, 'T', ' → 0   as   ', 110, 420, 27); el('tspan', { 'font-style': 'italic' }, t, 'T'); el('tspan', { style: 'font-style:normal' }, t, ' → ∞');
      fade(g);
    }

    /* middle: the tanh curve with the value stepping down on it */
    const px = v => 545 + v * 330, py = v => 418 - v * 330, A = G(), curve = (f, a, b) => Array.from({ length: 61 }, (_, i) => a + (b - a) * i / 60).map((x, i) => `${i ? 'L' : 'M'}${f(x)}`).join(' ');
    label(A, 'Each step lands lower on the tanh curve', 545, 18, 20, { ...left, 'font-weight': 700 });
    for (const v of [0, .5, 1]) {
      draw(A, `M${px(0)},${py(v)} H${px(1.1)}`, v ? '#e6ebf1' : '#8592a2', v ? 1 : 1.8);
      el('text', { x: px(0) - 10, y: py(v) + 6, 'text-anchor': 'end', class: 'fig-tick' }, A, num(v, 1)); el('text', { x: px(v), y: py(0) + 25, 'text-anchor': 'middle', class: 'fig-tick' }, A, num(v, 1));
    }
    draw(A, `M${px(0)},${py(1.1)} V${py(0)}`, '#8592a2', 1.8);
    label(A, 'input x', px(.55), py(0) + 50, 18, { fill: C.muted, 'font-weight': 600 });
    draw(A, `M${px(0)},${py(0)} L${px(1.1)},${py(1.1)}`, '#8592a2', 2, { 'stroke-dasharray': '7 6' });
    label(A, 'no tanh: y = x', px(.66), py(.8), 18, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 650 });
    draw(A, curve(x => `${px(x)},${py(Math.tanh(x))}`, 0, 1.1), C.rnn, 4);
    label(A, 'y = tanh(x)', px(.47), py(.38), 19, { ...left, 'font-weight': 750, fill: '#2f6f99' });
    // inset: the whole function
    const ix = v => 777 + v * 25, iy = v => 358 - v * 36;
    el('rect', { x: 692, y: 306, width: 170, height: 104, rx: 8, fill: '#fff', stroke: '#d4dce5', 'stroke-width': 1.5 }, A);
    draw(A, `M700,${iy(0)} H854 M${ix(0)},312 V404`, '#b8c3cf', 1.3);
    draw(A, `M700,${iy(1)} H854 M700,${iy(-1)} H854`, '#b8c3cf', 1.2, { 'stroke-dasharray': '4 4' });
    draw(A, curve(x => `${ix(x)},${iy(Math.tanh(x))}`, -3, 3), C.rnn, 3);
    el('rect', { x: ix(0), y: iy(1.1), width: 27, height: 40, fill: C.lin, opacity: .28 }, A);
    label(A, '1', 710, iy(1) + 17, 15, { fill: C.muted, 'font-weight': 600 }); label(A, '−1', 842, iy(-1) - 5, 15, { fill: C.muted, 'font-weight': 600 });

    /* right: the value over time */
    const tx = t => 988 + (t - 1) * 21.6, ty = v => 418 - v * 330;
    label(A, 'What is left of the first signal', 970, 18, 20, { ...left, 'font-weight': 700 });
    for (const v of [0, .5, 1]) { draw(A, `M970,${ty(v)} H1414`, v ? '#e6ebf1' : '#8592a2', v ? 1 : 1.8); el('text', { x: 960, y: ty(v) + 6, 'text-anchor': 'end', class: 'fig-tick' }, A, num(v, 1)); }
    for (const t of [1, 5, 10, 15, 20]) el('text', { x: tx(t), y: ty(0) + 25, 'text-anchor': 'middle', class: 'fig-tick' }, A, t);
    label(A, 'step T', 1192, ty(0) + 50, 18, { fill: C.muted, 'font-weight': 600 });
    if (beat === 0) fade(A);

    const dots = all ? 20 : n;
    for (let i = 0; i < n; i++) { // staircase between y = x and tanh
      const g = G(), v = ITER[i], w = i ? ITER[i - 1] : null;
      if (i) {
        draw(g, `M${px(w)},${i === 1 ? py(0) : py(w)} V${py(v)} H${px(v)}`, C.attn, 2.8);
        el('circle', { cx: px(w), cy: py(v), r: 6.5, fill: '#b4433a', stroke: '#fff', 'stroke-width': 2 }, g);
        if (i < 4) label(g, num(v), px(w) + 12, py(v) + 20, 18, { ...left, 'font-weight': 750 });
      } else el('circle', { cx: px(1), cy: py(0), r: 6.5, fill: '#b4433a', stroke: '#fff', 'stroke-width': 2 }, g);
      if (i === beat) fade(g, 350, 600);
    }
    for (let i = 0; i < dots; i++) {
      const g = G(), v = ITER[i];
      if (i) draw(g, `M${tx(i)},${ty(ITER[i - 1])} L${tx(i + 1)},${ty(v)}`, '#b4433a', 2.6);
      el('circle', { cx: tx(i + 1), cy: ty(v), r: 5.5, fill: '#b4433a', stroke: '#fff', 'stroke-width': 1.5 }, g);
      if ([0, 1, 2, 4, 9, 19].includes(i)) label(g, num(v), tx(i + 1) + (i === 19 ? 0 : 6), ty(v) - 14, 18, { 'text-anchor': i === 19 ? 'middle' : 'start', 'font-weight': 750 });
      if (i === beat && !all) fade(g, 700); else if (all && i >= 5) fade(g, 300 + (i - 5) * 110, 250);
    }
    cap.textContent = beat === 0 ? 'Only the recurrent path: weight 1, no new input, h₁ = 1'
      : all ? `At step 20 only ${num(ITER[19])} is left, and it keeps falling toward 0`
      : `${'h'}${'₀₁₂₃₄₅'[n]}: ${num(ITER[n - 2], 4)} goes in, ${num(ITER[n - 1], 4)} comes out`;
  }

  /* ---------- page 14: keys vs key, every step written out (first unit only, recurrent weight 1) ---------- */
  const GAP_ROWS = [[0, 0], [1, 0], [2, 0], [4, 0], [10, 0], [10, 4], [10, 10]]; // rows shown: [vanilla, linear]

  function drawGap(svg, beat, animate) {
    svg.textContent = '';
    const cap = document.getElementById('gap-caption');
    if (beat < 0) { cap.textContent = ''; return; }
    const { G, fade } = kit(svg, animate), [nv, nl] = GAP_ROWS[beat], [pv, pl] = beat ? GAP_ROWS[beat - 1] : [0, 0];
    const KEYS = '#b4655c', KEY = '#2f6f99', RH = 34, Y = i => 98 + i * RH, f4 = v => num(v, 4);
    const run = (first, linear) => forwardKeys(SENT.map(w => w === 'keys' ? first : w), linear).slice(1).map(q => ({ prev: q.prev[0], x: q.fromX[0], h: q.h[0] }));
    const V = [run('keys'), run('key')], L = [run('keys', true), run('key', true)], plus = x => x < 0 ? ` − ${raw(-x)}` : ` + ${raw(x)}`;
    const base = G();
    el('rect', { x: 188, y: 2, width: 692, height: 440, rx: 14, fill: '#f4f8fd' }, base); el('rect', { x: 894, y: 2, width: 524, height: 440, rx: 14, fill: '#fffaf0' }, base);
    const head = (x, end, name, linear) => {
      label(base, name, x, 30, 22, { 'text-anchor': 'start', 'font-weight': 800 });
      const t = label(base, 'new = ', x + 136, 30, 19, { 'text-anchor': 'start', fill: '#44556a', 'font-weight': 600 });
      el('tspan', linear ? { fill: '#b4433a', 'text-decoration': 'line-through', 'font-weight': 750 } : { fill: C.dark, 'font-weight': 800 }, t, 'tanh');
      el('tspan', {}, t, linear ? ' old + input' : '(old + input)');
      el('rect', { x: end - 104, y: 9, width: 104, height: 30, rx: 15, fill: linear ? '#b4433a' : C.dark }, base);
      label(base, linear ? 'no tanh' : 'with tanh', end - 52, 30, 18, { fill: '#fff', 'font-weight': 800 });
    };
    head(204, 872, 'Vanilla RNN', false); head(910, 1410, 'Linear RNN', true);
    document.getElementById('gap-eq').classList.toggle('no-tanh', beat >= 5);
    const H = (t, x, fill, anchor = 'end') => label(base, t, x, 64, 18, { 'text-anchor': anchor, 'font-weight': 750, fill });
    H('Word', 10, C.muted, 'start'); H('Input', 174, C.muted); H('A: keys', 474, KEYS); H('B: key', 782, KEY); H('A − B', 866, C.ink); H('A: keys', 1096, KEYS); H('B: key', 1306, KEY); H('A − B', 1404, C.ink);
    if (beat === 0) fade(base);

    const line = (g, lhs, rhs, x, y, col) => { // "tanh(0.7616 + 0) = 0.6420", right aligned, the result in color
      const t = el('text', { x, y, 'text-anchor': 'end', style: 'font-size:18px;font-variant-numeric:tabular-nums', fill: '#44556a', 'font-weight': 550 }, g, `${lhs} = `);
      el('tspan', { fill: col, 'font-weight': 800 }, t, rhs);
    };
    const gap = (g, v, x, y) => { el('rect', { x: x - 60, y: y - 22, width: 66, height: 29, rx: 6, fill: C.linBg, stroke: C.lin, 'stroke-width': 1.2 }, g); label(g, num(v), x - 27, y, 19, { 'font-weight': 800 }); };
    for (let i = 0; i < Math.max(nv, nl); i++) {
      const y = Y(i), w = SENT[i + 1], noun = V[0][i].x === V[1][i].x && V[0][i].x < 0, g = G();
      label(g, i ? w : 'keys / key', 10, y, 20, { 'text-anchor': 'start', 'font-weight': i && !noun ? 600 : 800, fill: noun ? KEY : C.ink });
      label(g, i ? raw(V[0][i].x) : '+1 / −1', 174, y, 18, { 'text-anchor': 'end', 'font-weight': noun || !i ? 800 : 600, fill: noun || !i ? C.ink : C.muted });
      [[V[0][i], 474, KEYS], [V[1][i], 782, KEY]].forEach(([q, x, col]) => line(g, `tanh(${f4(q.prev).replace('0.0000', '0')}${plus(q.x)})`, f4(q.h), x, y, col));
      gap(g, V[0][i].h - V[1][i].h, 866, y);
      if (i >= pv) fade(g, (i - pv) * 450);
      if (i < nl) {
        const r = G();
        [[L[0][i], 1096, KEYS], [L[1][i], 1306, KEY]].forEach(([q, x, col]) => line(r, `${num(q.prev).replace('0.00', '0')}${plus(q.x)}`, num(q.h), x, y, col));
        gap(r, L[0][i].h - L[1][i].h, 1404, y);
        if (i >= pl) fade(r, (i - pl) * 450);
      }
    }
    const rule = (x, t, show, isNew) => { if (!show) return; const g = G(); label(g, t, x, 470, 21, { 'font-weight': 750 }); if (isNew) fade(g, 2900); };
    rule(534, 'tanh squeezes: new gap < old gap', nv === 10, beat === 4);
    rule(1156, '(A + x) − (B + x) = A − B: gap stays', nl === 10, beat === 6);
    cap.textContent = ['x is the input of each word: on, the, near, inside = 0 and table, door, room = −0.25',
      '“keys” puts in +1 and “key” puts in −1: the gap is 1.52',
      '“on” adds 0 to both, but tanh still pulls both toward 0: 1.28',
      '“table” adds −0.25 to both sentences, and tanh shrinks the gap again: 0.98',
      'Nine more words, nine more tanh: 1.52 falls to 0.44',
      'Without tanh, “table” moves both by the same −0.25',
      'The same input cancels in the subtraction: the gap is still 2.00'][beat];
  }

  /* ---------- page 16: linear RNN, h_T = W_h^{T−2} h_2 with h_2 = 1 ("keys") and no new input ---------- */
  (function weightPage() {
    const svg = document.getElementById('rnn-weight'); if (!svg) return;
    const words = SENT.slice(1), at = [0, 3, 6, 9], X = i => 72 + i * 72, Y = v => 350 - v * 132;
    const RUNS = [[.8, '#7fb0d0', 3, 6], [.9, '#418cb6', 3, 6], [.99, '#1f5f8b', 3, 13], [1, '#b9770e', 2, -3], [1.1, '#b4433a', 4, 6]]; // weight, color, click, label offset
    const ax = el('g', { 'data-step': 2 }, svg), TX = 876, CX = k => TX + 190 + k * 100;
    label(ax, 'Size of the “keys” signal, no new input', 0, 14, 20, { 'text-anchor': 'start', 'font-weight': 700 });
    for (const v of [0, 1, 2]) { el('line', { x1: 44, x2: X(9) + 12, y1: Y(v), y2: Y(v), stroke: v ? '#e6ebf1' : '#8592a2', 'stroke-width': v ? 1 : 1.8 }, ax); el('text', { x: 34, y: Y(v) + 6, 'text-anchor': 'end', class: 'fig-tick' }, ax, v); }
    words.forEach((w, i) => label(ax, w, X(i), Y(0) + 28, 18, { 'font-weight': at.includes(i) ? 750 : 550, fill: at.includes(i) ? C.ink : C.muted }));
    math(ax, 'W_{h}', TX + 60, 62, 25);
    at.forEach((i, k) => { label(ax, words[i], CX(k), 46, 20, { 'font-weight': 750 }); math(ax, i ? `W^{${i}}` : '1', CX(k), 78, 21, { fill: C.muted }); });
    el('path', { d: `M${TX},92 H1418`, stroke: C.line, 'stroke-width': 1.6 }, ax);
    RUNS.forEach(([w, col, step, dy], r) => {
      const g = el('g', { 'data-step': step, class: 'draw' }, svg), V = words.map((_, i) => w ** i), y = 128 + r * 50;
      el('path', { d: V.map((v, i) => `${i ? 'L' : 'M'}${X(i)},${Y(v)}`).join(' '), fill: 'none', stroke: col, 'stroke-width': 3.6, 'stroke-linejoin': 'round', pathLength: 1, class: 'draw-line' }, g);
      V.forEach((v, i) => el('circle', { cx: X(i), cy: Y(v), r: at.includes(i) ? 6 : 3.5, fill: col, stroke: '#fff', 'stroke-width': 1.5 }, g));
      label(g, w.toFixed(2), X(9) + 14, Y(V[9]) + dy, 19, { 'text-anchor': 'start', 'font-weight': 800 });
      el('rect', { x: TX, y: y - 28, width: 542, height: 42, rx: 8, fill: w < 1 ? '#eef5fb' : w > 1 ? C.attnBg : C.linBg }, g);
      el('circle', { cx: TX + 22, cy: y - 7, r: 8, fill: col }, g);
      label(g, w.toFixed(2), TX + 68, y, 21, { 'font-weight': 800 });
      label(g, w < 1 ? 'fades' : w > 1 ? 'grows' : 'kept', TX + 126, y, 18, { fill: C.muted, 'font-weight': 700 });
      at.forEach((i, k) => label(g, num(V[i], 3), CX(k), y, 20, { 'font-weight': k === 3 ? 800 : 600 }));
    });
  })();

  /* ---------- pages 17 and 18: Mamba block and gated linear RNN cell (static, revealed with data-step) ---------- */
  const marks = [];
  // page 4, last clicks: one dashed line at a time starts to flow, the rest of the map dims, the text below changes
  { const svg = document.getElementById('evo'), ends = { gate: ['lrnn', 'mamba'], sel: ['tf', 's4', 's4d', 'mamba'], ssd: ['linattn', 'mamba2'] };
    if (svg) marks.push((slide, step) => {
      if (!slide.contains(svg)) return;
      const idea = { 11: 'gate', 12: 'sel', 13: 'both', 14: 'ssd' }[step] || '', on = idea === 'both' ? ['gate', 'sel'] : idea ? [idea] : [];
      slide.classList.toggle('idea-on', !!idea);
      svg.querySelectorAll('.node').forEach(n => n.classList.toggle('lit', on.some(k => ends[k].includes(n.dataset.key))));
      svg.querySelectorAll('.edge').forEach(n => n.classList.toggle('lit', on.includes(n.dataset.idea)));
      svg.querySelectorAll('.edge-label').forEach(n => n.classList.toggle('lit', on.includes(n.dataset.key)));
      slide.querySelectorAll('.idea-note').forEach(n => n.classList.toggle('now', n.dataset.idea === idea));
    }); }
  const flow = (svg, id) => {
    markers(svg, id);
    const g = el('g', { 'data-step': 1 }, svg);
    return { g,
      box: (t, x, y, w, h, fill, stroke, o = {}) => { el('rect', { x: x - w / 2, y, width: w, height: h, rx: 9, fill, stroke, 'stroke-width': o.sw || 2 }, g); label(g, t, x, y + h / 2 + (o.dy ?? 7), o.size || 21, { 'font-weight': 750, fill: o.ink || C.ink }); },
      op: (t, x, y) => { el('circle', { cx: x, cy: y, r: 18, fill: '#fff', stroke: C.dark, 'stroke-width': 2.4 }, g); label(g, t, x, y + 9, 26, { 'font-weight': 700, fill: C.dark }); },
      go: (d, col = 'line') => arrow(g, id, d, col) };
  };
  (function mambaBlock() {
    const svg = document.getElementById('mamba-arch'); if (!svg) return;
    const { g, box, op, go } = flow(svg, 'mb'), M = 132, R = 348;
    math(g, 'x_{t}', 240, 22, 28);
    go(`M228,30 H${M} V58`); go(`M252,30 H${R} V58`);
    box('Linear', M, 60, 150, 42, '#fff', C.line); go(`M${M},102 V124`); box('Conv1D', M, 126, 150, 42, '#fff', C.line); go(`M${M},168 V190`); box('SiLU', M, 192, 150, 42, '#fff', C.line); go(`M${M},234 V258`);
    box('Selective SSM', M, 260, 228, 76, C.ssmBg, C.ssm, { sw: 3.5, dy: -4, size: 24 }); label(g, 'the memory hₜ lives here', M, 322, 17, { fill: '#4f8a4a', 'font-weight': 650 });
    go(`M${M},336 V366`); op('×', M, 386);
    box('Linear', R, 60, 150, 42, '#fff', C.line); go(`M${R},102 V190`); box('SiLU', R, 192, 150, 42, '#fff', C.line); go(`M${R},234 V386 H${M + 21}`);
    label(g, 'gate branch', R - 12, 374, 17, { 'text-anchor': 'end', fill: C.muted, 'font-weight': 650 });
    go(`M${M},404 V428`); box('Linear', M, 430, 150, 42, '#fff', C.line); go(`M${M + 75},451 H${M + 112}`); label(g, 'output', M + 120, 458, 20, { 'text-anchor': 'start', 'font-weight': 700 });
  })();
  /* ---------- pages 7-11: Mamba in five simple pages ---------- */
  // figures that are redrawn for each click
  const live = (id, draw) => { const svg = document.getElementById(id); if (svg) marks.push((slide, step) => { if (slide.contains(svg)) { svg.replaceChildren(); markers(svg, id); draw(svg, step, (d, col, p = svg) => arrow(p, id, d, col)); } }); };
  const barred = (p, base, x, y, size) => { math(p, base + '_{t}', x, y, size); const w = size * .5; el('path', { d: `M${x - size * .42},${y - size * .76} h${w}`, stroke: C.ink, 'stroke-width': 2, fill: 'none' }, p); };
  ['mamba-two', 'mamba-again'].forEach(id => {
    const svg = document.getElementById(id); if (!svg) return;
    const { g, box, op, go } = flow(svg, id), M = 132, R = 348, lit = { 2: [], 3: [], 4: [] };
    const add = (k, fn) => { const n = g.childNodes.length; fn(); lit[k].push(...[...g.childNodes].slice(n).filter(e => /rect|circle/.test(e.tagName))); };
    const b = (t, x, y) => { box(t, x, y, 150, 42, '#fff', C.line);
      if (t !== 'SiLU' || id !== 'mamba-two') return; // page 14: SiLU opens a popup
      label(g, '↗', x + 56, y + 28, 19, { 'font-weight': 800, fill: '#1f6a97' });
      [...g.childNodes].slice(-3).forEach((e, i) => { e.classList.add('clickable'); e.dataset.key = 'silu'; if (!i) { e.setAttribute('tabindex', 0); e.setAttribute('role', 'button'); e.setAttribute('aria-label', 'SiLU: open the explanation'); } }); };
    math(g, 'x_{t}', 240, 22, 28); go(`M228,30 H${M} V58`); go(`M252,30 H${R} V58`);
    add(2, () => { b('Linear', M, 60); b('Conv1D', M, 126); b('SiLU', M, 192); box('Selective SSM', M, 260, 228, 76, C.ssmBg, C.ssm, { sw: 3.5, size: 24 }); });
    go(`M${M},102 V124`); go(`M${M},168 V190`); go(`M${M},234 V258`); go(`M${M},336 V366`); math(g, 'y_{t}', M + 24, 358, 24);
    add(3, () => { b('Linear', R, 60); b('SiLU', R, 192); }); go(`M${R},102 V190`); go(`M${R},234 V386 H${M + 21}`); math(g, 'z_{t}', R - 22, 374, 24);
    add(4, () => { op('×', M, 386); b('Linear', M, 430); }); go(`M${M},404 V428`); go(`M${M + 75},451 H${M + 112}`); math(g, 'o_{t}', M + 132, 458, 28);
    const again = id === 'mamba-again', ssm = lit[2][lit[2].length - 1];
    marks.push((slide, step) => slide.contains(svg) && (again ? ssm.classList.toggle('lit', step >= 2) : Object.entries(lit).forEach(([k, es]) => es.forEach(e => e.classList.toggle('lit', +k === step)))));
  });
  // page 11: sliders for A (the curve) and Δ (how far one step goes along it)
  (function decay() {
    const svg = document.getElementById('decay'), box = document.getElementById('decay-c'); if (!svg) return;
    const g = document.getElementById('decay-g'), s = document.getElementById('decay-s'), [ia, id] = box.querySelectorAll('input'), [oa, od] = box.querySelectorAll('output');
    const X = t => 70 + 128 * t, Y = v => 400 - 310 * v, GOLD = '#b07a10', INK = 'fill:#96600b';
    const curve = a => 'M' + Array.from({ length: 101 }, (_, i) => `${X(i / 20).toFixed(1)},${Y(Math.exp(a * i / 20)).toFixed(1)}`).join(' L');
    const text = (p, t, x, y, cls, style, anchor = 'middle') => el('text', { x, y, class: cls, style, 'text-anchor': anchor }, p, t);
    const draw = () => {
      const a = +ia.value, d = +id.value, keep = Math.exp(a * d), n = Math.floor(5 / d + 1e-6);
      oa.textContent = num(a, 1); od.textContent = d.toFixed(1) + ' s'; g.replaceChildren(); s.replaceChildren();
      if (a !== -1) { el('path', { d: curve(-1), fill: 'none', stroke: '#a9b8c6', 'stroke-width': 3, 'stroke-dasharray': '9 8' }, g); }
      el('path', { d: curve(a), fill: 'none', stroke: '#4f8a4a', 'stroke-width': 5 }, g);
      const f = text(g, 'h(t) = e', 745, 62, 'v', 'fill:#3c7437', 'end'); el('tspan', { dy: -10, 'font-size': 18 }, f, (a === -1 ? '−' : num(a, 1)) + 't'); text(g, 'c = 0', 745, 96, 'n', null, 'end');
      for (let i = 0; i <= n; i++) {
        const v = Math.exp(a * d * i), x = X(i * d), y = Y(v); el('circle', { cx: x, cy: y, r: d < .25 ? 5 : 8, fill: '#4f8a4a' }, g);
        if (!i) text(g, '1.00', 58, y + 9, 'v', null, 'end');
        else if ((i === 1 || d >= .8) && v >= .005) i < 3 && x < 640 ? text(g, num(v), x + 14, y - 12, 'v', null, 'start') : text(g, num(v), x, y - 18, 'v');
      }
      const hop = (x0, y0, x1, y1, top) => { el('path', { d: `M${x0},${y0} V${top} H${x1} V${y1} M${x1 - 8},${y1 - 11} L${x1},${y1} L${x1 + 8},${y1 - 11}`, fill: 'none', stroke: GOLD, 'stroke-width': 3.5 }, s);
        text(s, '× ' + num(keep), Math.max((x0 + x1) / 2, 118), top - 12, 'v', INK); if (x1 - x0 > 84) text(s, 'Δ = ' + (d % 1 ? d.toFixed(1) : d), (x0 + x1) / 2, top + 25, 'n', INK); };
      hop(70, 74, X(d), Y(keep) - 16, 48);
      if (d >= .8) { const y1 = Y(keep); hop(X(d) + 12, y1 - 50, X(2 * d), Y(keep * keep) - 16, y1 - 80); }
    };
    const reset = () => { ia.value = -1; id.value = 1; draw(); };
    [ia, id].forEach(e => { e.addEventListener('input', draw); e.addEventListener('keydown', k => { if (/^Arrow/.test(k.key)) k.stopPropagation(); }); e.addEventListener('pointerup', () => setTimeout(() => e.blur())); });
    ['click', 'touchstart', 'touchend'].forEach(t => box.addEventListener(t, e => e.stopPropagation(), { passive: true })); // a drag never moves the deck
    marks.push((slide, step) => { if (slide.contains(svg) && step < 5) reset(); }); 
    const q = new URLSearchParams(location.search); if (q.has('a')) ia.value = q.get('a'); if (q.has('d')) id.value = q.get('d'); draw(); // ?a=-0.5&d=0.1 opens with these values
  })();
  // page 12: B̄ is the area under e^{As}B from 0 to Δ (A = −1, B = 1)
  (function bbar() {
    const box = document.getElementById('bbar'), svg = document.getElementById('bbar-s'); if (!svg) return;
    const r = box.querySelector('input'), out = box.querySelector('output'), [old, nw] = box.querySelectorAll('.bi-b span'), btn = [...box.querySelectorAll('button')];
    const X = s => 60 + 122 * s, Y = v => 210 - 176 * v, RED = '#b4433a', pts = (to, n = 80) => Array.from({ length: n + 1 }, (_, i) => `${X(to * i / n).toFixed(1)},${Y(Math.exp(-to * i / n)).toFixed(1)}`).join(' L');
    const t = (s, x, y, cls, style, anchor = 'middle') => el('text', { x, y, class: cls, style, 'text-anchor': anchor }, svg, s);
    const draw = () => {
      const d = +r.value, b = 1 - Math.exp(-d); svg.replaceChildren(); out.textContent = d.toFixed(2);
      el('path', { d: `M${X(0)},${Y(0)} L${pts(d)} L${X(d)},${Y(0)} Z`, fill: '#f3b9b2' }, svg);
      el('path', { d: 'M60,16 V210 H690', fill: 'none', stroke: '#8ea2b6', 'stroke-width': 2 }, svg); el('path', { d: 'M' + pts(5), fill: 'none', stroke: '#4f8a4a', 'stroke-width': 4.5 }, svg);
      el('path', { d: `M${X(d)},210 V${Y(Math.exp(-d)) - 14}`, stroke: RED, 'stroke-width': 3.5 }, svg); t('Δ', X(d), Y(Math.exp(-d)) - 22, 'v', 'fill:' + RED, d < .3 ? 'start' : 'middle');
      t('1', 48, Y(1) + 7, 't', null, 'end'); for (let i = 0; i <= 5; i++) t(i, X(i), 232, 't'); t('s: how long ago the input came in', 375, 257, 'n');
      el('tspan', { dy: -9, 'font-size': 15 }, t('what is left of it: e', 690, 48, 'n', 'fill:#3c7437', 'end'), '−s');
      const w = t('red area = ', 690, 92, 'v', 'fill:' + RED, 'end'); el('tspan', { 'font-size': 32 }, w, b.toFixed(4));
      old.style.flexBasis = 100 - 100 * b + '%'; nw.style.flexBasis = 100 * b + '%'; old.textContent = b > .72 ? '' : `Old memory ${(100 - 100 * b).toFixed(0)}%`; nw.textContent = b < .28 ? '' : `New input ${(100 * b).toFixed(0)}%`;
      btn.forEach(e => e.classList.toggle('on', +e.dataset.d === d));
    };
    r.addEventListener('input', draw); r.addEventListener('keydown', k => { if (/^Arrow/.test(k.key)) k.stopPropagation(); }); r.addEventListener('pointerup', () => setTimeout(() => r.blur()));
    btn.forEach(e => e.addEventListener('click', () => { r.value = e.dataset.d; draw(); e.blur(); }));
    [r.parentNode, box.querySelector('.bi-t')].forEach(c => ['click', 'touchstart', 'touchend'].forEach(n => c.addEventListener(n, e => e.stopPropagation(), { passive: true })));
    marks.push((slide, step) => { if (slide.contains(svg) && step < 13) { r.value = 1; draw(); } });
    const q = new URLSearchParams(location.search); if (q.has('d')) r.value = q.get('d'); draw();
  })();
  // pages 15-18: the page-14 block, small, on the left; amber = now, blue = already explained
  [[15, s => s < 1 ? [] : s < 4 ? [0] : s < 10 ? [1, 2] : [3], ''], [16, () => [3], 'sets its weights'], [17, () => [3], 'runs the memory'], [18, () => [3], 'three states'],
    [19, s => s < 1 ? [] : s < 2 ? [3] : s < 3 ? [5] : s < 4 ? [6] : s < 8 ? [7] : [6], '', s => s < 3 ? [0, 1, 2, 3] : s < 4 ? [0, 1, 2, 3, 5] : [0, 1, 2, 3, 5, 6, 7]]].forEach(([n, now, sub, past]) => { // parts: 0-3 left branch, 4 last Linear, 5-6 gate branch, 7 ×
    const svg = document.getElementById('map-' + n); if (!svg) return;
    const { g, op, go } = flow(svg, 'map' + n), L = 84, R = 199, parts = []; g.removeAttribute('data-step');
    const box = (t, x, y, w, hh, side, size = 20) => { const p = el('g', { class: 'mp' + (side ? ' side' : '') }, g); el('rect', { x: x - w / 2, y, width: w, height: hh, rx: 9 }, p); el('text', { x, y: y + (t === 'Selective SSM' && sub ? 40 : hh / 2 + 7), 'text-anchor': 'middle', style: `font-size:${size}px` }, p, t); return p; };
    math(g, 'x_{t}', 141, 24, 28); go(`M124,30 H${L} V58`); go(`M158,30 H${R} V58`);
    parts.push(box('Linear', L, 62, 140, 46)); go(`M${L},108 V134`); parts.push(box('Conv1D', L, 138, 140, 46)); go(`M${L},184 V210`); parts.push(box('SiLU', L, 214, 140, 46)); if (n !== 18) { go(`M${L},260 V298`); math(g, 'u_{t}', L + 24, 284, 24); }
    const ssm = box('Selective SSM', L, 302, 156, 88); parts.push(ssm);
    if (n === 18) { // one input goes into three memories at the same time
      ssm.querySelector('text').setAttribute('y', 325); const XS = [34, L, 134], K = [C.dark, '#2f7fb0', '#b4433a'];
      XS.forEach((x, i) => { go(`M${L},260 V274 H${x} V298`); const c = el('g', { class: 'tri', style: `--dx:${L - x}px` }, ssm); el('rect', { x: x - 23, y: 338, width: 46, height: 42, rx: 7, style: `fill:${K[i]};stroke:none` }, c); el('text', { x, y: 365, 'text-anchor': 'middle', style: 'font-size:16px;fill:#fff' }, c, ['slow', 'med', 'fast'][i]); });
      el('path', { d: `M34,390 V401 H134 V390`, fill: 'none', stroke: C.line, 'stroke-width': 2.4 }, g); math(g, 'u_{t}', L + 25, 291, 20);
    } else if (sub) el('text', { x: L, y: 368, 'text-anchor': 'middle', style: 'font-size:17px', class: 'sub' }, ssm, sub);
    parts[5] = box('Linear', R, 62, 76, 46, 1, 18); go(`M${R},108 V210`); if (n === 19) math(g, 'W_{z}', R + 22, 136, 22).style.fill = '#6b4a8f'; parts[6] = box('SiLU', R, 214, 76, 46, 1, 18); go(`M${R},260 V436 H${L + 22}`); math(g, 'z_{t}', R - 24, 426, 24);
    go(`M${L},390 V414`); math(g, 'y_{t}', L + (n === 18 ? 34 : 26), n === 18 ? 424 : 412, 24); op('×', L, 436); parts[7] = g.childNodes[g.childNodes.length - 2]; parts[7].classList.add('mo'); go(`M${L},454 V478`); parts[4] = box('Linear', L, 482, 140, 46); go(`M${L},528 V552`); math(g, 'o_{t}', L, 576, 28);
    const mark = step => { const on = now(step); parts.forEach((p, i) => { p.classList.toggle('now', on.includes(i)); p.classList.toggle('done', !on.includes(i) && (past ? past(step).includes(i) : on.length > 0 && i < on[0])); }); };
    mark(0); marks.push((slide, step) => { if (slide.contains(svg)) mark(step); });
  });
  // causal Conv1D, kernel 4 as in Mamba; x is one-hot over a five-word vocabulary and a = W_u x picks one weight
  const CW = ['The', 'keys', 'on', 'the', 'table', 'near'], CV = ['the', 'keys', 'on', 'table', 'near'], CWU = [.2, .9, -.3, -.4, .1], CI = CW.map(w => CV.indexOf(w.toLowerCase())), CA = CI.map(i => CWU[i]), CK = [.5, .3, .2, .1];
  const CO = CW.map((_, i) => CK.reduce((q, k, d) => q + (i >= d ? k * CA[i - d] : 0), 0));
  // one chain for pages 8-10: a = W_u x → c = Conv1D(a) → u = SiLU(c) → Δ, B, C → H, y; rounded to two decimals at each step
  const q2 = v => Math.round((v + 1e-9) * 100) / 100, CU = CO.map(c => q2(q2(c) / (1 + Math.exp(-c))));
  const ssmStep = (u, h0) => { const D = q2(Math.log(1 + Math.exp(20 * u - 5))), A = q2(Math.exp(-D)), B = q2(3 * u), C = B, Bb = q2(D * B), h = q2(A * h0 + Bb * u); return { u, h0, L: q2(20 * u - 5), D, A, B, C, Bb, h, y: q2(C * h) }; };
  const SEQ = []; CU.forEach((u, i) => SEQ.push(ssmStep(u, i ? SEQ[i - 1].h : 0)));
  const SK = SEQ[1], SO = SEQ[2], HUE = { u: '#1f6a97', keep: '#96600b', write: '#b4433a', read: '#3c7437' };
  const CNOTE = { 0: 'First word: nothing before it yet', 1: '“keys” mixes with “The”', 2: '“on” now carries some of “keys”', 3: '“the” still sees “keys”', 4: '“keys” is at the edge of the window', 5: '“keys” has left the window' };
  let convAt = 0;
  live('mamba-conv', (svg, step, go) => {
    if (!step) { convAt = -2; return; }
    const X = i => 170 + i * 198, cur = Math.min(step - 4, 5), from = q => Math.max(0, q - 3), wx = q => X(from(q)) - 80, ww = q => X(q) - X(from(q)) + 160;
    if (step <= 3) { // one-hot x_t → a_t, before the window starts
      convAt = step === 3 ? -1 : -2;
      const red = '#b4433a', raw = v => String(v).replace('-', '−');
      const sq = (v, x, y, w, h, f, e, ink, size = 24) => { el('rect', { x: x - w / 2, y, width: w, height: h, fill: f, stroke: e, 'stroke-width': 2 }, svg); label(svg, v, x, y + h / 2 + size * .36, size, { 'font-weight': 750, fill: ink }); };
      const hot = (i, x, y, w, h, size) => CV.forEach((_, n) => { const one = CI[i] === n, k = one && n === 1; sq(one ? '1' : '0', x, y + n * h, w, h, one ? (k ? C.attnBg : C.rnnBg) : '#fff', C.line, one ? (k ? red : C.dark) : '#9aa8b5', size); });
      if (step === 2) { // one word in full: 1×5 times 5×1
        const x0 = 150, w = 118, y = 170;
        math(svg, 'W_{u}', 64, y + 44, 40); label(svg, '1 × 5', 64, y + 84, 24, { 'font-weight': 650, fill: C.muted });
        CV.forEach((v, n) => { const k = n === 1; label(svg, v, x0 + w / 2 + n * w, y - 16, 25, { 'font-weight': 700, fill: k ? red : C.muted }); sq(raw(CWU[n]), x0 + w / 2 + n * w, y, w, 66, k ? C.attnBg : C.linBg, C.lin, k ? red : C.ink, 31); });
        label(svg, '×', 782, y + 45, 38, { 'font-weight': 700 }); math(svg, 'x_{t}', 862, 34, 36); label(svg, '“keys”', 940, 32, 26, { 'font-weight': 750, fill: red, 'text-anchor': 'start' });
        hot(1, 862, 54, 92, 60, 29); label(svg, '5 × 1', 862, 386, 24, { 'font-weight': 650, fill: C.muted });
        label(svg, '=', 958, y + 45, 38, { 'font-weight': 700 }); math(svg, 'a_{t}', 1074, y - 18, 36); sq(num(CA[1], 1), 1074, y, 150, 66, C.attnBg, C.attn, red, 36); label(svg, 'one number', 1074, y + 104, 25, { 'font-weight': 650, fill: C.muted });
        label(svg, CWU.map((v, n) => `${v < 0 ? `(${raw(v)})` : v} × ${n === 1 ? 1 : 0}`).join('  +  ') + `  =  ${num(CA[1], 1)}`, 418, 326, 25, { 'font-weight': 700 });
        label(svg, 'The 1 picks the weight of “keys”', 625, 444, 29, { 'font-weight': 750, fill: red });
        return;
      }
      math(svg, 'x_{t}', 4, 152, 34);
      CV.forEach((v, n) => label(svg, v, 92, 78 + n * 36, 24, { 'text-anchor': 'end', 'font-weight': 650, fill: n === 1 ? red : C.muted }));
      CW.forEach((w, i) => { const k = i === 1; label(svg, w, X(i), 38, 28, { 'font-weight': 750, fill: k ? red : C.ink }); hot(i, X(i), 52, 64, 36, 24); });
      if (step === 1) { label(svg, 'One-hot vector: 1 at the word, 0 everywhere else', 625, 304, 30, { 'font-weight': 750 }); label(svg, 'vocabulary of 5 words, so each vector is 5 × 1', 625, 350, 27, { 'font-weight': 600, fill: C.muted }); return; }
      math(svg, 'a_{t}', 40, 358, 32);
      CW.forEach((w, i) => { const k = i === 1; go(`M${X(i)},234 V314`, k ? 'attn' : 'line'); el('rect', { x: X(i) - 40, y: 250, width: 80, height: 38, fill: '#fff' }, svg); math(svg, 'W_{u}', X(i), 278, 28);
        el('rect', { x: X(i) - 58, y: 318, width: 116, height: 58, rx: 10, fill: k ? C.attnBg : '#fff', stroke: k ? C.attn : C.line, 'stroke-width': 2.4 }, svg); label(svg, num(CA[i], 1), X(i), 357, 28, { 'font-weight': 750 }); });
      label(svg, 'Each vector becomes one number', 625, 438, 30, { 'font-weight': 750 });
      return;
    }
    const lift = convAt === -1 && cur === 0, A = el('g', {}, svg);
    {
      const r = el('rect', { x: wx(cur), y: 2, width: ww(cur), height: 128, rx: 16, fill: C.linBg, stroke: C.lin, 'stroke-width': 3 }); svg.insertBefore(r, A);
      if (convAt === cur - 1 && cur > 0) r.animate([{ x: wx(cur - 1) + 'px', width: ww(cur - 1) + 'px' }, { x: wx(cur) + 'px', width: ww(cur) + 'px' }], { duration: 600, easing: 'ease' });
    }
    convAt = cur;
    math(A, 'a_{t}', 40, 96, 32);
    CW.forEach((w, i) => { const k = w === 'keys';
      label(svg, w, X(i), 38, 28, { 'font-weight': 750, fill: k ? '#b4433a' : C.ink });
      el('rect', { x: X(i) - 58, y: 56, width: 116, height: 58, rx: 10, fill: k ? C.attnBg : '#fff', stroke: k ? C.attn : C.line, 'stroke-width': 2.4 }, A);
      label(A, num(CA[i], 1), X(i), 95, 28, { 'font-weight': 750 }); });
    if (lift) A.animate([{ transform: 'translateY(262px)' }, { transform: 'none' }], { duration: 600, easing: 'ease' });
    for (let d = 0; d <= Math.min(3, cur); d++) { const a = X(cur - d), b = X(cur), hot = cur - d === 1; go(`M${a},114 L${b - d * 14},226`, hot ? 'attn' : 'line');
      const t = .46, px = a + (b - d * 14 - a) * t, py = 114 + 112 * t;
      el('rect', { x: px - 42, y: py - 18, width: 84, height: 34, rx: 8, fill: '#fff' }, svg); label(svg, `× ${CK[d]}`, px, py + 8, 25, { 'font-weight': 750, fill: hot ? '#b4433a' : '#96600b' }); }
    math(svg, 'c_{t}', 40, 266, 32); math(svg, 'u_{t}', 40, 366, 32).style.fill = HUE.u;
    const cell = (v, i, y, f, e, sw, ink) => { el('rect', { x: X(i) - 58, y, width: 116, height: 54, rx: 10, fill: f, stroke: e, 'stroke-width': sw }, svg); label(svg, num(v), X(i), y + 37, 28, { 'font-weight': 800, fill: ink }); };
    for (let i = 0; i <= cur; i++) { const now = i === cur; cell(CO[i], i, 228, now ? C.linBg : '#fff', now ? C.lin : C.line, now ? 3.5 : 2.2, C.ink);
      go(`M${X(i)},${now ? 284 : 283} V326`, now ? 'rnn' : 'line'); if (now) label(svg, 'SiLU', X(i) + 40, 314, 24, { 'font-weight': 750, fill: HUE.u });
      cell(CU[i], i, 328, C.rnnBg, C.rnn, now ? 4 : 2.2, HUE.u); }
    const sum = CK.slice(0, cur + 1).map((k, d) => `${k} × ${num(CA[cur - d], 1)}`).join('  +  ');
    label(svg, `${sum}  =  ${num(CO[cur])}`, 625, 424, 27, { 'font-weight': 700 });
    label(svg, CNOTE[cur], 625, 462, 26, { 'font-weight': 700, fill: '#b4433a' });
  });
  // page 9: u_t → Keep, Write, Read, one operation per click; page 10: the same values flowing through the memory
  ['set-f', 'gate-f'].forEach(id => { const f = document.getElementById(id); if (f) marks.push((slide, step) => { if (slide.contains(f)) f.querySelectorAll('.fx').forEach(e => e.classList.toggle('fl', e.dataset.f.split(' ').includes(String(step)))); }); }); // pages 16, 19: the formula part in use flashes
  // page 23: token index (even steps) against the internal clock τ = ΣΔ
  live('inner-clock', (svg, step) => {
    if (!step) return;
    const W = ['The', 'keys', 'on', 'the', 'table', 'near', 'the', 'door', 'inside', 'the', 'room'], D = [.01, 2, .01, .01, .02, .01, .01, .02, .01, .01, .02], RED = '#b4433a', G = '#3c7437', X = i => 190 + i * 100, T = t => 190 + t * 455;
    let s = 0; const tau = D.map(d => s += d), name = (t, y, f = C.muted) => label(svg, t, 0, y, 24, { 'text-anchor': 'start', 'font-weight': 750, fill: f }), b = { 'font-weight': 750 };
    name('Token', 92); W.forEach((w, i) => { label(svg, w, X(i), 72, 27, { 'font-weight': 800, fill: i === 1 ? RED : C.ink }); label(svg, i + 1, X(i), 100, 20, { 'font-weight': 650, fill: C.muted }); });
    if (step >= 2) { math(svg, 'Δ_{t}', 20, 140, 30); label(svg, 'step', 78, 139, 22, { 'font-weight': 700, fill: C.muted }); D.forEach((d, i) => { el('rect', { x: X(i) - 38, y: 114, width: 76, height: 37, rx: 8, fill: i === 1 ? C.attnBg : C.linBg, stroke: i === 1 ? C.attn : C.lin, 'stroke-width': 2 }, svg); label(svg, d.toFixed(2), X(i), 141, 24, { ...b, fill: i === 1 ? RED : HUE.keep }); }); }
    if (step >= 3) { math(svg, 'τ_{t}', 16, 188, 30); label(svg, 'sum', 78, 187, 22, { 'font-weight': 700, fill: C.muted }); tau.forEach((t, i) => { label(svg, t.toFixed(2), X(i), 187, 24, { ...b, fill: G }); }); }
    if (step >= 4) { name('Internal', 258, G); name('clock', 284, G); el('path', { d: `M${T(0)},272 H1180`, stroke: G, 'stroke-width': 4 }, svg); [0, 1, 2].forEach(t => { el('path', { d: `M${T(t)},264 V280`, stroke: G, 'stroke-width': 3 }, svg); label(svg, t, T(t) - (t === 2 ? 20 : 0), 305, 21, { 'font-weight': 700, fill: C.muted }); }); math(svg, 'τ_{t} = Δ_{1} + Δ_{2} + … + Δ_{t}', 418, 326, 28);
      tau.forEach((t, i) => { const p = el('path', { d: `M${X(i)},198 L${T(t)},262`, stroke: i === 1 ? RED : '#b9cbb5', 'stroke-width': i === 1 ? 3.5 : 2, fill: 'none' }, svg), c = el('circle', { cx: T(t), cy: 272, r: i === 1 ? 9 : 6, fill: i === 1 ? RED : G }, svg);
        if (step === 4) { c.animate([{ transform: `translate(${X(i) - T(t)}px,-74px)` }, { transform: 'none' }], { duration: 900, easing: 'ease-in-out' }); p.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 1100 }); } }); }
    if (step >= 5) { const br = (a, z, y, d, f) => el('path', { d: `M${a},${y + d} V${y} H${z} V${y + d}`, fill: 'none', stroke: f, 'stroke-width': 3.5 }, svg);
      br(X(1), X(10), 30, 12, C.rnn); el('rect', { x: X(6) - 140, y: 12, width: 280, height: 34, fill: '#fff' }, svg); label(svg, '9 tokens after “keys”', X(6), 38, 25, { 'font-weight': 800, fill: '#1f6a97' });
      br(T(tau[1]), T(tau[10]), 304, -12, G); label(svg, 'only 0.12', (T(tau[1]) + T(tau[10])) / 2, 332, 27, { 'font-weight': 800, fill: G }); }
  });
  live('mamba-set', (svg, step, go) => {
    if (!step) return;
    const on = step >= 8, v = on ? SO : SK, n = num, Y = { keep: 62, write: 190, read: 312 }, X1 = 485, X2 = 745, X3 = 1016;
    const T = { keep: [C.linBg, C.lin, '#fff8e6'], write: [C.attnBg, C.attn, '#fdf0ee'], read: [C.ssmBg, C.ssm, '#eef5ea'] };
    const tile = (row, sym, val, x, at, w = 130, bar) => { if (step < at) return; el('rect', { x: x - w / 2, y: Y[row] - 42, width: w, height: 84, rx: 12, fill: at === step ? T[row][0] : '#fff', stroke: T[row][1], 'stroke-width': at === step ? 5 : 2.6 }, svg);
      bar ? barred(svg, sym, x, Y[row] - 10, 28) : math(svg, sym, x, Y[row] - 12, sym.length > 8 ? 23 : 28); label(svg, val, x, Y[row] + 31, 32, { 'font-weight': 800, fill: HUE[row] }); };
    const link = (row, a, b, at, top, low) => { if (step < at) return; go(`M${a},${Y[row]} H${b}`, { keep: 'lin', write: 'attn', read: 'ssm' }[row]); const x = (a + b) / 2 - 4;
      if (top) (/[_^]/.test(top) ? math(svg, top, x, Y[row] - 14, 25) : label(svg, top, x, Y[row] - 13, 23, { 'font-weight': 700 })); if (low) label(svg, low, x, Y[row] + 29, 22, { 'font-weight': 750, fill: HUE[row] }); };
    [['keep', 'Keep', 54], ['write', 'Write', 54], ['read', 'Read', 48]].forEach(([k, t, hh]) => { el('rect', { x: 196, y: Y[k] - hh, width: 1054, height: 2 * hh, rx: 14, fill: T[k][2] }, svg); label(svg, t, 214, Y[k] + 11, 31, { 'text-anchor': 'start', 'font-weight': 800, fill: HUE[k] }); go(`M152,${Y[k]} H192`, 'rnn'); });
    el('rect', { x: 2, y: 8, width: 150, height: 352, rx: 16, fill: C.rnnBg, stroke: C.rnn, 'stroke-width': step === 1 || step === 8 ? 5 : 3 }, svg);
    label(svg, on ? '“on”' : '“keys”', 77, 110, 30, { 'font-weight': 800 }); math(svg, 'u_{t}', 77, 186, 50).style.fill = HUE.u; label(svg, n(v.u), 77, 254, 40, { 'font-weight': 800, fill: HUE.u });
    link('keep', 300, 398, 2, 'W_{Δ} , b_{Δ}', '× 20 − 5'); tile('keep', 'W_{Δ} u_{t} + b_{Δ}', n(v.L), X1, 2, 170);
    link('keep', 570, 678, 3, 'softplus'); tile('keep', 'Δ_{t}', n(v.D), X2, 3);
    link('keep', 810, 949, 4, 'e^{Δ A}', 'Let A = −1'); tile('keep', 'A', n(v.A), X3, 4, 130, 1);
    link('write', 300, 418, 5, 'W_{B}', '× 3'); tile('write', 'B_{t}', n(v.B), X1, 5);
    if (step >= 6) { go(`M550,${Y.write} H718`, 'attn'); go(`M${X2},106 V163`, 'lin'); math(svg, 'Δ_{t}', X2 + 30, 148, 26); el('circle', { cx: X2, cy: Y.write, r: 25, fill: '#fff', stroke: C.dark, 'stroke-width': 3 }, svg); label(svg, '×', X2, Y.write + 12, 34, { 'font-weight': 700, fill: C.dark }); go(`M770,${Y.write} H949`, 'attn'); }
    tile('write', 'B', n(v.Bb), X3, 6, 130, 1);
    link('read', 300, 949, 7, 'W_{C}', '× 3'); tile('read', 'C_{t}', n(v.C), X3, 7);
    if (on) [['keep', 'A'], ['write', 'Bb'], ['read', 'C']].forEach(([k, q]) => { label(svg, '“keys”', 1152, Y[k] - 8, 22, { 'font-weight': 650, fill: C.muted }); label(svg, n(SK[q]), 1152, Y[k] + 26, 28, { 'font-weight': 750, fill: C.muted }); });
    const say = { 1: [`“keys” arrives as u = ${n(v.u)}`, 'This one number sets all three jobs'], 2: [`20 × ${n(v.u)} − 5 = ${n(v.L)}`, 'Multiply by a weight, add a bias'], 3: [`softplus( ${n(v.L)} ) = ln( 1 + exp( ${n(v.L)} ) ) = ${n(v.D)}`, 'Softplus keeps the step Δ above 0'],
      4: [`Assume A = −1:  exp( ${n(v.D)} × −1 ) = ${n(v.A)}`, `Keep ${Math.round(v.A * 100)}% of the old memory`], 5: [`3 × ${n(v.u)} = ${n(v.B)}`, 'How strongly to write this word'], 6: [`${n(v.D)} × ${n(v.B)} = ${n(v.Bb)}`, 'The same step Δ scales the write'], 7: [`3 × ${n(v.u)} = ${n(v.C)}`, 'How strongly to read the memory'],
      8: [`Same weights, new word: u = ${n(v.u)}  →  Δ = ${n(v.D)}`, `Keep ${Math.round(v.A * 100)}% of the old memory, write almost nothing`] }[Math.min(step, 8)];
    label(svg, say[0], 625, 408, 29, { 'font-weight': 750 }); label(svg, say[1], 625, 450, 26, { 'font-weight': 700, fill: '#b4433a' });
  });
  live('mamba-mem', (svg, step, go) => {
    if (!step) return;
    // click 1: “The”; 2-5: “keys”, one part per click; 6-9: the other words
    const w = step === 1 ? 0 : step <= 5 ? 1 : Math.min(step - 4, 5), v = SEQ[w], at = w === 1 ? step - 1 : 4, Y = 196;
    const card = (name, sym, val, x, y, w, f, e, ink, bar) => { el('rect', { x: x - w / 2, y, width: w, height: 92, rx: 14, fill: f, stroke: e, 'stroke-width': 3 }, svg);
      const sx = name ? x + w / 2 - 34 : x; if (name) label(svg, name, x - w / 2 + 18, y + 37, 26, { 'text-anchor': 'start', 'font-weight': 800, fill: ink });
      bar ? barred(svg, sym, sx, y + 38, 30) : math(svg, sym, sx, y + 36, 30).style.setProperty('fill', sym[0] === 'u' ? ink : C.ink); if (val != null) label(svg, val, x, y + 79, 32, { 'font-weight': 800, fill: ink }); };
    const op = (t, x, y) => { el('circle', { cx: x, cy: y, r: 25, fill: '#fff', stroke: C.dark, 'stroke-width': 3 }, svg); label(svg, t, x, y + 12, 34, { 'font-weight': 700, fill: C.dark }); };
    el('rect', { x: 14, y: 352, width: 270, height: 112, rx: 14, fill: '#f4f6f8' }, svg); label(svg, `Word: “${CW[w]}”`, 34, 397, 32, { 'text-anchor': 'start', 'font-weight': 800, fill: w === 1 ? '#b4433a' : C.ink }); label(svg, `step Δ = ${num(v.D)}`, 34, 441, 27, { 'text-anchor': 'start', 'font-weight': 750, fill: HUE.keep });
    card('', 'H_{t−1}', num(v.h0), 92, Y - 46, 156, '#f4f6f8', C.dark, C.dark);
    go(`M170,${Y} H302`, 'dark'); go(`M354,${Y} H562`, 'dark'); go(`M616,${Y} H738`, 'dark'); go(`M898,${Y} H996`, 'dark'); go(`M1048,${Y} H1102`, 'dark'); go('M590,372 V324', 'rnn'); go('M590,270 V224', 'dark');
    card('', 'u_{t}', num(v.u), 590, 372, 140, C.rnnBg, C.rnn, HUE.u); label(svg, 'from Conv1D, SiLU', 508, 426, 22, { 'text-anchor': 'end', 'font-weight': 700, fill: HUE.u });
    op('×', 328, Y); op('+', 590, Y); op('×', 590, 297); op('×', 1022, Y);
    card('', 'H_{t}', at >= 3 ? num(v.h) : null, 818, Y - 46, 160, '#f4f6f8', C.dark, C.dark); card('', 'y_{t}', at >= 4 ? num(v.y) : null, 1172, Y - 46, 136, '#fff', C.line, C.ink);
    if (at >= 2) { card('Keep', 'A', num(v.A), 328, 10, 190, C.linBg, C.lin, HUE.keep, 1); go('M328,102 V168', 'lin'); }
    if (at >= 3) { card('Write', 'B', num(v.Bb), 410, 251, 190, C.attnBg, C.attn, HUE.write, 1); go('M505,297 H562', 'attn'); label(svg, `${num(v.A)} × ${num(v.h0)} + ${num(v.Bb)} × ${num(v.u)}`, 818, 278, 25, { 'font-weight': 700, fill: C.muted }); }
    if (at >= 4) { card('Read', 'C_{t}', num(v.C), 1022, 10, 190, C.ssmBg, C.ssm, HUE.read); go('M1022,102 V168', 'ssm'); label(svg, `${num(v.C)} × ${num(v.h)}`, 1172, 278, 25, { 'font-weight': 700, fill: C.muted }); }
    // memory after each word
    label(svg, 'Memory H after each word', 965, 334, 24, { 'font-weight': 750 }); el('path', { d: 'M694,436 H1240', stroke: C.line, 'stroke-width': 2 }, svg);
    CW.forEach((t, i) => { const x = 740 + i * 92, done = i < w || (i === w && at >= 3), bh = SEQ[i].h * 120; label(svg, t, x, 463, 23, { 'font-weight': 700, fill: i === 1 ? '#b4433a' : i === w ? C.ink : C.muted });
      if (done) { if (bh) el('rect', { x: x - 27, y: 436 - bh, width: 54, height: bh, rx: 4, fill: i === w ? C.lin : C.dark }, svg); label(svg, num(SEQ[i].h), x, 428 - bh, 23, { 'font-weight': 800 }); } });
  });
  // page 11: the same u and Δ with three states per feature; state 1 is the single state of page 10
  const NA = [-1, -4, -16], NB = [3, 2, 4], NC = [3, 2, 1], NAME = ['slow', 'medium', 'fast'], NHUE = [C.dark, '#2f7fae', '#b4433a'], SEQ3 = [];
  SEQ.forEach(({ u, D }, i) => { const h0 = i ? SEQ3[i - 1].h : [0, 0, 0], A = NA.map(q => q2(Math.exp(D * q))), B = NB.map(q => q2(D * q2(q * u))), Bt = NB.map(q => q2(q * u)), K = NC.map(q => q2(q * u)), h = h0.map((x, k) => q2(A[k] * x + B[k] * u));
    SEQ3.push({ u, D, h0, A, B, Bt, K, h, y: q2(h.reduce((q, x, k) => q + K[k] * x, 0)) }); });
  live('mamba-three', (svg, step) => {
    if (!step) return;
    const w = step === 1 ? 0 : step <= 5 ? 1 : Math.min(step - 4, 5), v = SEQ3[w], at = w === 1 ? step - 1 : 4, R = k => 48 + k * 68;
    const X = { A: 262, h0: 412, B: 562, u: 712, h: 868, K: 1018, y: 1178 };
    const t = (val, x, y, hh, f, e, ink, sw = 2.6) => { el('rect', { x: x - 55, y, width: 110, height: hh, rx: 10, fill: f, stroke: e, 'stroke-width': sw }, svg); if (val != null) label(svg, val, x, y + hh / 2 + 10, 29, { 'font-weight': 800, fill: ink }); };
    const op = (q, x, y = 156) => label(svg, q, x, y, 32, { 'font-weight': 700, fill: C.muted });
    const col = (key, sym, f, e, ink, bar, show = true, sw) => { bar ? barred(svg, sym, X[key], 30, 29) : math(svg, sym, X[key], 30, 29); for (let k = 0; k < 3; k++) t(show ? num(v[key][k]) : null, X[key], R(k), 58, f, e, ink, sw); };
    NAME.forEach((q, k) => { label(svg, q, 0, R(k) + 27, 27, { 'text-anchor': 'start', 'font-weight': 800, fill: NHUE[k] }); label(svg, `A = ${num(NA[k], 0)}`, 0, R(k) + 54, 23, { 'text-anchor': 'start', 'font-weight': 650, fill: C.muted }); });
    col('h0', 'H_{t−1}', '#f4f6f8', C.dark, C.dark);
    math(svg, 'u_{t}', X.u, 30, 29).style.fill = HUE.u; t(num(v.u), X.u, R(0), 194, C.rnnBg, C.rnn, HUE.u);
    if (at >= 2) { op('×', 337); col('A', 'A', C.linBg, C.lin, HUE.keep, 1, true, at === 2 ? 5 : 2.6); }
    if (at >= 3) { op('+', 487); op('×', 637); op('=', 790); col('B', 'B', C.attnBg, C.attn, HUE.write, 1); }
    col('h', 'H_{t}', '#f4f6f8', C.dark, C.dark, 0, at >= 3, at === 3 ? 5 : 2.6);
    if (at >= 4) { op('×', 943); col('K', 'C_{t}', C.ssmBg, C.ssm, HUE.read); op('→', 1098); label(svg, 'sum', 1098, 125, 21, { 'font-weight': 700, fill: C.muted }); math(svg, 'y_{t}', X.y, 30, 29); t(num(v.y), X.y, R(0), 194, '#fff', C.line, C.ink); }
    // word, one line of arithmetic, and the three memories over the sentence
    el('rect', { x: 0, y: 282, width: 250, height: 100, rx: 14, fill: '#f4f6f8' }, svg); label(svg, `Word: “${CW[w]}”`, 20, 324, 30, { 'text-anchor': 'start', 'font-weight': 800, fill: w === 1 ? '#b4433a' : C.ink }); label(svg, `step Δ = ${num(v.D)}`, 20, 364, 25, { 'text-anchor': 'start', 'font-weight': 750, fill: HUE.keep });
    if (at === 2) [0, 1, 2].forEach(k => label(svg, `${NAME[k]}:  exp( ${num(v.D)} × ${num(NA[k], 0)} ) = ${num(v.A[k])}`, 272, 310 + k * 36, 24, { 'text-anchor': 'start', 'font-weight': 700, fill: NHUE[k] }));
    if (at >= 3) [0, 2].forEach((k, i) => label(svg, `${NAME[k]}:  ${num(v.A[k])} × ${num(v.h0[k])} + (${num(v.D)} × ${num(v.Bt[k])}) × ${num(v.u)} = ${num(v.h[k])}`, 0, 420 + i * 36, 22, { 'text-anchor': 'start', 'font-weight': 700, fill: NHUE[k] }));
    const cx = i => 660 + i * 88, cy = q => 430 - q * 170, n = at >= 3 ? w : w - 1;
    el('path', { d: 'M620,430 H1120', stroke: C.line, 'stroke-width': 2 }, svg); label(svg, 'Memory after each word', 870, 290, 24, { 'font-weight': 750 });
    CW.forEach((q, i) => label(svg, q, cx(i), 459, 22, { 'font-weight': 700, fill: i === 1 ? '#b4433a' : i === w ? C.ink : C.muted }));
    for (let k = 2; k >= 0; k--) { const pts = SEQ3.slice(0, n + 1).map((q, i) => `${cx(i)},${cy(q.h[k])}`); el('path', { d: 'M' + pts.join(' L'), fill: 'none', stroke: NHUE[k], 'stroke-width': 4, 'stroke-linejoin': 'round' }, svg); pts.forEach(q => { const [x, y] = q.split(','); el('circle', { cx: x, cy: y, r: 6, fill: NHUE[k], stroke: '#fff', 'stroke-width': 2 }, svg); });
      if (n === 5) label(svg, `${NAME[k]} ${num(SEQ3[5].h[k])}`, cx(5) + 18, cy(SEQ3[5].h[k]) + [8, 2, 14][k], 24, { 'text-anchor': 'start', 'font-weight': 800, fill: NHUE[k] }); }
  });
  // page 17: a radar at 10 Hz and at 20 Hz; what is left of the memory after one second
  // (also laid over the comparison table on page 13, four clicks later)
  const rateFig = (svg, step) => {
    if (step <= 0) return;
    const G = '#3c7437', Rr = '#b4433a', bold = (t, x, y, z, o = {}) => label(svg, t, x, y, z, { 'font-weight': 800, ...o });
    // radar, waves, target
    el('path', { d: 'M58,96 L34,150 M58,96 L82,150 M42,132 H74', stroke: C.dark, 'stroke-width': 5, fill: 'none', 'stroke-linecap': 'round' }, svg);
    el('path', { d: 'M40,34 A44,44 0 0 0 92,104 Z', fill: C.rnnBg, stroke: C.rnn, 'stroke-width': 4 }, svg); el('path', { d: 'M66,70 L88,52', stroke: C.dark, 'stroke-width': 4 }, svg); el('circle', { cx: 90, cy: 50, r: 6, fill: C.dark }, svg);
    [26, 48, 70].forEach(r => el('path', { d: `M${100 + r * .82},${60 - r * .57} A${r},${r} 0 0 1 ${100 + r * .82},${60 + r * .57}`, fill: 'none', stroke: C.rnn, 'stroke-width': 4, 'stroke-linecap': 'round' }, svg));
    el('rect', { x: 206, y: 62, width: 92, height: 32, rx: 8, fill: C.dark }, svg); el('path', { d: 'M222,62 L234,38 H270 L284,62 Z', fill: C.dark }, svg); [228, 276].forEach(x => el('circle', { cx: x, cy: 95, r: 11, fill: '#fff', stroke: C.dark, 'stroke-width': 6 }, svg));
    bold('Radar', 58, 180, 23, { fill: C.muted }); bold('Target', 252, 140, 23, { fill: C.muted });
    // samples over one second
    const TX = q => 480 + q * 560, rail = (hz, y, col) => { bold(`${hz} Hz`, 400, y + 9, 30, { fill: col }); el('path', { d: `M${TX(0)},${y + 20} H${TX(1)}`, stroke: C.line, 'stroke-width': 2.5 }, svg);
      for (let k = 0; k <= hz; k++) el('path', { d: `M${TX(k / hz)},${y + 20} V${y - 16}`, stroke: col, 'stroke-width': 5, 'stroke-linecap': 'round' }, svg); label(svg, `${hz} steps in 1 s`, TX(1) + 22, y + 10, 25, { 'text-anchor': 'start', 'font-weight': 700 }); };
    rail(10, 44, C.rnn); if (step >= 2) rail(20, 112, '#96600b');
    label(svg, '0 s', TX(0), 166, 21, { fill: C.muted }); label(svg, '1 s', TX(1), 166, 21, { fill: C.muted });
    // calculation
    if (step >= 3) {
      const X1 = 360, X2 = 590, Y = [262, 318, 362, 420, 464], pw = (a, n, r, x, y, col) => { const e = el('text', { x, y, 'text-anchor': 'middle', style: 'font-size:27px', 'font-weight': 800, fill: col }, svg); el('tspan', {}, e, a); el('tspan', { dy: -11, style: 'font-size:18px' }, e, n); el('tspan', { dy: 11 }, e, ` = ${r}`); };
      el('rect', { x: 0, y: 284, width: 712, height: 94, rx: 12, fill: '#eef5ea' }, svg); el('rect', { x: 0, y: 386, width: 712, height: 94, rx: 12, fill: '#fdf0ee' }, svg);
      bold('10 Hz', X1, 222, 26, { fill: C.rnn }); bold('20 Hz', X2, 222, 26, { fill: '#96600b' });
      const L = (t, y, col = C.ink) => bold(t, 18, y, 24, { 'text-anchor': 'start', fill: col });
      L('Step Δ', Y[0]); bold('1/10 = 0.1 s', X1, Y[0], 26); bold('1/20 = 0.05 s', X2, Y[0], 26);
      L('SSM:  exp(−Δ)', Y[1], G); bold(num(Math.exp(-.1), 3), X1, Y[1], 27, { fill: G }); bold(num(Math.exp(-.05), 3), X2, Y[1], 27, { fill: G });
      L('RNN:  fixed', Y[3], Rr); bold('0.9', X1, Y[3], 27, { fill: Rr }); bold('0.9', X2, Y[3], 27, { fill: Rr });
      if (step >= 4) { L('after 1 s', Y[2], C.muted); L('after 1 s', Y[4], C.muted); pw('0.905', '10', num(Math.exp(-1)), X1, Y[2], G); pw('0.9', '10', num(.9 ** 10), X1, Y[4], Rr); }
      if (step >= 5) { pw('0.951', '20', num(Math.exp(-1)), X2, Y[2], G); pw('0.9', '20', num(.9 ** 20), X2, Y[4], Rr); }
    }
    // memory over the second
    if (step >= 4) {
      const hz = step >= 5 ? 20 : 10, X = q => 800 + q * 290, Y = v => 446 - v * 196;
      bold(`Memory left at ${hz} Hz`, 945, 222, 25);
      [0, .5, 1].forEach(v => { el('path', { d: `M800,${Y(v)} H1090`, stroke: v ? '#e6ebf1' : C.line, 'stroke-width': 2 }, svg); label(svg, num(v, 1), 788, Y(v) + 7, 20, { 'text-anchor': 'end', fill: C.muted }); });
      label(svg, '0 s', X(0), 474, 20, { fill: C.muted }); label(svg, '1 s', X(1), 474, 20, { fill: C.muted });
      [[Math.exp(-1 / hz), G, 'SSM', hz === 10 ? -4 : 8], [.9, Rr, 'RNN', hz === 10 ? 24 : 8]].forEach(([w, col, name, dy]) => { const q = Array.from({ length: hz + 1 }, (_, i) => [X(i / hz), Y(w ** i)]);
        el('path', { d: 'M' + q.map(v => v.join(',')).join(' L'), fill: 'none', stroke: col, 'stroke-width': 3.5 }, svg); q.forEach(([x, y]) => el('circle', { cx: x, cy: y, r: 5, fill: col, stroke: '#fff', 'stroke-width': 1.5 }, svg));
        bold(`${name} ${num(w ** hz)}`, 1106, q[hz][1] + dy, 26, { 'text-anchor': 'start', fill: col }); });
    }
  };
  live('rate-fig', (svg, step) => rateFig(svg, step));
  live('rate-ovl', (svg, step) => rateFig(svg, step - 4));
  { const e = document.getElementById('pap'); if (e) marks.push((slide, step) => { if (slide.contains(e)) e.dataset.at = Math.min(step, 4); }); }
  // page 30: the long sentence with W_h = 1 and no gate, and with a forget gate
  live('gate-why', (svg, step) => {
    if (!step) return;
    const W = SENT.slice(1), IN = W.map(w => w === 'keys' ? 1 : ['table', 'door', 'room'].includes(w) ? -.25 : 0), F = W.map(w => w === 'keys' ? .01 : .99), N = [], T = [];
    IN.forEach((x, i) => { N.push((N[i - 1] || 0) + x); T.push(F[i] * (T[i - 1] || 0) + (1 - F[i]) * x); });
    const X = i => 196 + i * 78, Rr = '#b4433a', G = '#3c7437', hot = i => IN[i] !== 0, left = (t, y, o = {}) => label(svg, t, 0, y, 25, { 'text-anchor': 'start', 'font-weight': 800, ...o });
    W.forEach((w, i) => label(svg, w, X(i), 22, 23, { 'font-weight': hot(i) ? 800 : 600, fill: i === 0 ? Rr : hot(i) ? C.ink : C.muted }));
    math(svg, 'W_{x} x_{t}', 46, 62, 27); IN.forEach((x, i) => label(svg, x ? num(x) : '0', X(i), 62, 24, { 'font-weight': hot(i) ? 800 : 600, fill: hot(i) ? C.ink : C.line }));
    const panel = (y, H, n, col, bg, now) => { el('rect', { x: 146, y: y - 148, width: 802, height: 156, rx: 12, fill: bg }, svg); el('path', { d: `M158,${y} H936`, stroke: C.line, 'stroke-width': 2 }, svg);
      H.slice(0, n).forEach((h, i) => { el('rect', { x: X(i) - 25, y: y - h * 108, width: 50, height: h * 108, rx: 5, fill: col, opacity: now === i || (now == null && i === n - 1) ? 1 : .55 }, svg); label(svg, num(h), X(i), y - h * 108 - 9, 23, { 'font-weight': 800 }); }); };
    const calc = (y, rows, col) => rows.forEach((t, i) => label(svg, t, 968, y + i * 34, i === 1 ? 21 : 25, { 'text-anchor': 'start', 'font-weight': 800, fill: i === 1 ? C.ink : col }));
    if (step >= 2) { left('No gate', 158, { fill: Rr }); left('memory', 190, { fill: C.muted, 'font-weight': 650 }); panel(234, N, step === 2 ? 4 : 10, Rr, '#fdf0ee');
      calc(142, step === 2 ? ['“table” comes in', '1.00 + (−0.25)', `= ${num(N[3])}`] : ['After “room”', '1.00 − 0.25 × 3', `= ${num(N[9])}`], Rr); }
    if (step >= 4) { math(svg, 'f_{t}', 20, 282, 30).style.fill = HUE.keep; label(svg, 'gate', 64, 280, 25, { 'font-weight': 800, fill: HUE.keep }); const n = step === 4 ? 1 : step === 5 ? 4 : 10;
      F.slice(0, n).forEach((f, i) => { el('rect', { x: X(i) - 33, y: 256, width: 66, height: 36, rx: 8, fill: i ? C.linBg : C.attnBg, stroke: i ? C.lin : C.attn, 'stroke-width': 2 }, svg); label(svg, num(f), X(i), 282, 23, { 'font-weight': 800 }); });
      left('With a gate', 374, { fill: G }); left('memory', 406, { fill: C.muted, 'font-weight': 650 }); panel(450, T, n, G, '#eef5ea');
      calc(358, step === 4 ? ['“keys”: write it', '0.01 × 0 + 0.99 × 1', `= ${num(T[0])}`] : step === 5 ? ['“table”: ignore it', `0.99 × ${num(T[2])} + 0.01 × (−0.25)`, `= ${num(T[3])}`] : ['After “room”', 'most of “keys” is still here', `${num(T[9])}`], G); }
  });
  /* ---------- pages 32-37: attention keeps every word in the KV cache ---------- */
  const KVW = SENT.slice(1), KVV = KVW.map(w => w === 'keys' ? 1 : ['table', 'door', 'room'].includes(w) ? -.25 : 0), KVS = KVW.map(w => w === 'keys' ? 4 : ['table', 'door', 'room'].includes(w) ? 1 : 0);
  const KVZ = KVS.reduce((q, v) => q + Math.exp(v), 0), KVA = KVS.map(v => Math.exp(v) / KVZ), KX0 = i => 196 + i * 78, RED = '#b4433a', GRN = '#3c7437';
  const kvWords = (svg, y = 22) => KVW.forEach((w, i) => label(svg, w, KX0(i), y, 23, { 'font-weight': KVV[i] ? 800 : 600, fill: i ? (KVV[i] ? C.ink : C.muted) : RED }));
  const tile = (svg, t, x, y, w, h, f, e, o = {}) => { el('rect', { x: x - w / 2, y, width: w, height: h, rx: 8, fill: f, stroke: e, 'stroke-width': o.sw || 2 }, svg); label(svg, t, x, y + h / 2 + 8, o.size || 23, { 'font-weight': 800, fill: o.ink || C.ink }); };
  const say = (svg, rows, x, y, col) => rows.forEach((t, i) => label(svg, t, x, y + i * 32, i ? 22 : 25, { 'text-anchor': 'start', 'font-weight': i ? 700 : 800, fill: i ? C.ink : col }));
  live('kv-store', (svg, step, go) => {
    if (!step) return;
    const L = (t, y, o) => label(svg, t, 0, y, 25, { 'text-anchor': 'start', 'font-weight': 800, ...o });
    kvWords(svg); let h = 0;
    el('rect', { x: 146, y: 44, width: 802, height: 100, rx: 12, fill: C.rnnBg }, svg); L('RNN', 88, { fill: '#2f6f99' }); L('one state', 120, { 'font-weight': 650, fill: C.muted });
    KVV.forEach((v, i) => { h += v; const last = i === 9; tile(svg, num(h), KX0(i), 70, 62, 48, last ? '#fff' : 'none', last ? C.rnn : '#c3d6e6', { sw: last ? 4 : 2, ink: last ? C.ink : '#a9bccd' }); if (i) go(`M${KX0(i) - 46},94 H${KX0(i) - 33}`, 'line'); });
    say(svg, ['Only the last one is left', '“keys” is mixed into 0.25'], 968, 88, RED);
    if (step < 2) return;
    const n = step === 2 ? 1 : 10;
    el('rect', { x: 146, y: 178, width: 802, height: 196, rx: 12, fill: '#fdf0ee' }, svg); L('KV cache', 262, { fill: RED }); L('one entry', 294, { 'font-weight': 650, fill: C.muted }); L('per word', 322, { 'font-weight': 650, fill: C.muted });
    for (let i = 0; i < n; i++) { const hot = step >= 4 && i === 0; tile(svg, 'K', KX0(i), 196, 62, 48, C.linBg, C.lin, { size: 24 }); tile(svg, num(KVV[i]), KX0(i), 250, 70, 48, hot ? '#fff2cf' : '#fff', hot ? RED : C.ssm, { sw: hot ? 5 : 2.5, size: 21 }); label(svg, 'V', KX0(i), 324, 21, { 'font-weight': 750, fill: GRN }); label(svg, `${i + 1}`, KX0(i), 358, 20, { fill: C.muted, 'font-weight': 650 }); }
    say(svg, step === 2 ? ['Save “keys”', 'K: how to find it', 'V: what it says'] : step === 3 ? ['Add, never overwrite', '10 words, 10 entries'] : ['“keys” is still 1.00', 'the same as when it came in'], 968, 252, step >= 4 ? GRN : RED);
    if (step >= 4) { go(`M${KX0(9)},410 H${KX0(0)} V378`, 'attn'); label(svg, 'The last word can read “keys” directly', 560, 442, 26, { 'font-weight': 800, fill: RED }); }
  });
  live('kv-read', (svg, step) => {
    if (!step) return;
    const row = (sym, y, o = '') => { math(svg, sym, 40, y, 29); if (o) label(svg, o, 0, y + 32, 20, { 'text-anchor': 'start', fill: C.muted, 'font-weight': 650 }); };
    kvWords(svg); row('k_{i}', 70); KVW.forEach((_, i) => tile(svg, 'K', KX0(i), 42, 62, 40, C.linBg, C.lin));
    el('rect', { x: 968, y: 4, width: 282, height: 92, rx: 12, fill: C.rnnBg, stroke: C.rnn, 'stroke-width': 3 }, svg); label(svg, 'Query q from “room”', 1109, 42, 25, { 'font-weight': 800 }); label(svg, 'Is the subject plural?', 1109, 76, 23, { 'font-weight': 700, fill: '#2f6f99' });
    if (step >= 2) { row('q · k_{i}', 134); KVS.forEach((v, i) => label(svg, num(v, 0), KX0(i), 134, 27, { 'font-weight': 800, fill: i ? C.ink : RED })); say(svg, ['Score: how well it matches', '“keys” matches best'], 968, 132, RED); }
    if (step >= 3) { row('α_{i}', 250, 'softmax'); el('rect', { x: 146, y: 160, width: 802, height: 152, rx: 12, fill: '#fdf0ee' }, svg); el('path', { d: 'M158,304 H936', stroke: C.line, 'stroke-width': 2 }, svg);
      KVA.forEach((v, i) => { el('rect', { x: KX0(i) - 25, y: 304 - v * 136, width: 50, height: v * 136, rx: 4, fill: i ? C.attn : RED }, svg); label(svg, num(v), KX0(i), 296 - v * 136, 23, { 'font-weight': 800 }); }); say(svg, ['Weight: 79% on “keys”', '9 words back, still found'], 968, 230, RED); }
    if (step >= 4) { row('v_{i}', 356); KVV.forEach((v, i) => tile(svg, num(v), KX0(i), 328, 70, 40, '#fff', C.ssm, { size: 21 })); say(svg, ['Read: add up α × v'], 968, 356, GRN);
      label(svg, `${num(KVA[0])} × 1.00  +  ${num(KVA[3] * 3)} × (−0.25)  +  ${num(1 - KVA[0] - 3 * KVA[3])} × 0  =  ${num(KVA.reduce((q, v, i) => q + v * KVV[i], 0))}`, 547, 418, 30, { 'font-weight': 800 }); label(svg, 'above 0: plural → “are”', 547, 456, 26, { 'font-weight': 800, fill: GRN }); }
  });
  live('kv-decay', (svg, step) => {
    if (!step) return;
    const X = n => 66 + n * 10.4, Y = v => 376 - v * 320;
    label(svg, 'What is left of “keys” in memory', 326, 22, 26, { 'font-weight': 800 });
    [0, .5, 1].forEach(v => { el('path', { d: `M66,${Y(v)} H586`, stroke: v ? '#e6ebf1' : C.line, 'stroke-width': 2 }, svg); label(svg, num(v, 1), 54, Y(v) + 8, 21, { 'text-anchor': 'end', fill: C.muted }); });
    [0, 10, 20, 30, 40, 50].forEach(n => label(svg, n, X(n), 406, 21, { fill: C.muted })); label(svg, 'words after “keys”', 326, 438, 22, { fill: C.muted, 'font-weight': 650 });
    const N = Array.from({ length: 51 }, (_, n) => n), line = (f, col) => { el('path', { d: 'M' + N.map(n => `${X(n)},${Y(f(n))}`).join(' L'), fill: 'none', stroke: col, 'stroke-width': 5 }, svg); };
    line(n => .9 ** n, '#2f7fae'); [10, 50].forEach(n => { el('circle', { cx: X(n), cy: Y(.9 ** n), r: 8, fill: '#2f7fae', stroke: '#fff', 'stroke-width': 2 }, svg); label(svg, num(.9 ** n, n === 10 ? 2 : 3), X(n) + (n === 10 ? 44 : -26), Y(.9 ** n) - 16, 24, { 'font-weight': 800, fill: '#2f7fae' }); }); label(svg, 'RNN, weight 0.9', X(28), Y(.2), 24, { 'font-weight': 800, fill: '#2f7fae' });
    if (step >= 2) { line(() => 1, RED); label(svg, 'V in the KV cache: 1.00', X(28), Y(1) + 34, 24, { 'font-weight': 800, fill: RED }); }
  });
  live('kv-cost', (svg, step) => {
    if (step < 3) return;
    const D = [['1K', .5], ['4K', 2], ['8K', 4], ['32K', 16], ['128K', 64]], Y = g => 290 - g * 4, X = i => 190 + i * 168;
    el('path', { d: 'M96,290 H950', stroke: C.line, 'stroke-width': 2.5 }, svg); label(svg, 'Words (tokens) in the context', 523, 354, 24, { 'font-weight': 700, fill: C.muted });
    D.forEach(([t, g], i) => { el('rect', { x: X(i) - 48, y: Y(g), width: 96, height: g * 4, rx: 5, fill: g > 13 ? RED : C.attn }, svg); label(svg, `${g} GB`, X(i), Y(g) - 10, 28, { 'font-weight': 800 }); label(svg, t, X(i), 320, 26, { 'font-weight': 750 }); });
    if (step >= 4) { el('path', { d: `M96,${Y(13)} H950`, stroke: C.dark, 'stroke-width': 3, 'stroke-dasharray': '10 7' }, svg); say(svg, ['The model itself: 13 GB', 'At 32K, the cache is bigger'], 968, Y(13) + 8, C.dark); }
    if (step >= 5) say(svg, ['RNN / Mamba state', 'same size at any length'], 968, 60, '#2f6f99');
  });
  (function readVsGate() { const e = document.getElementById('cz'); if (e) marks.push((slide, step) => { if (slide.contains(e)) e.dataset.at = step; }); })();
  (function mambaSentence() {
    // Mamba with one state, A = −1, B = 1 and chosen steps Δ: h_t = exp(−Δ_t) h_{t−1} + (1 − exp(−Δ_t)) x_t, x = the number inputs of pages 13-15
    const box = document.getElementById('mamba-sent'); if (!box) return;
    let h = 0; const cols = SENT.slice(1).map(w => { const x = KX[0][VOC.indexOf(w)], D = w === 'keys' ? 3 : .01, A = Math.exp(-D); h = A * h + (1 - A) * x; return { w, D, A, h }; });
    const row = (name, f, cls = '') => `<span class="rh">${name}</span>` + cols.map((c, i) => `<span class="${cls}${i ? '' : ' hot'}">${f(c)}</span>`).join('');
    box.innerHTML = row('', c => c.w, 'w') + row('Step Δ<sub>t</sub>', c => c.D) + row('Keep <span class="ov">A</span><sub>t</sub>', c => num(c.A)) + row('Memory h<sub>t</sub>', c => num(c.h), 'v');
  })();
  (function gatedCell() {
    const svg = document.getElementById('gated-arch'); if (!svg) return;
    const { g, box, op, go } = flow(svg, 'gc');
    el('rect', { x: 62, y: 34, width: 366, height: 330, rx: 18, fill: '#f4f8fd', stroke: C.rnn, 'stroke-width': 2 }, g);
    math(g, 'h_{t−1}', 26, 86, 25); math(g, 'h_{t}', 462, 78, 27);
    go('M54,100 H140', 'rnn'); op('×', 160, 100); go('M178,100 H312', 'rnn'); op('+', 332, 100); go('M350,100 H478', 'rnn');
    box('σ', 160, 246, 76, 46, C.linBg, C.lin, { size: 26 }); go('M160,246 V120', 'lin'); math(g, 'f_{t}', 138, 178, 26); label(g, 'keep', 92, 206, 18, { fill: '#96600b', 'font-weight': 750 });
    op('×', 332, 190); go('M332,172 V120'); go('M198,269 H232 V190 H312', 'lin'); math(g, '1 − f_{t}', 262, 178, 22); label(g, 'write', 264, 214, 18, { fill: '#96600b', 'font-weight': 750 });
    box('Linear', 332, 246, 116, 46, '#fff', C.line); go('M332,246 V210');
    math(g, 'x_{t}', 246, 434, 28); go('M246,408 V330 H160 V294'); go('M246,330 H332 V294');
    label(g, 'one gate per number in the state', 246, 474, 18, { fill: C.muted, 'font-weight': 650 });
  })();

  /* ---------- click → beats, shared by the animated figures ---------- */
  const PLAYERS = {
    'rnn-gap': { ends: [-1, 0, 1, 2, 3, 4, 5, 6], draw: drawGap, ms: () => 1500 },
    'rnn-tanh': { ends: TANH_END, draw: drawTanh, ms: () => 1500 },
    'rnn-long': { ends: LONG_END, draw: drawLong, ms: b => LB[b].d == null ? 650 : LB[b].ph ? 2100 : 1500 },
    'rnn-ko': { ends: KO_END, draw: drawKo, ms: b => OB[b].d == null ? 1300 : [1400, 1900, 1900][OB[b].ph] },
    'rnn-seq': { ends: CLICK_END, draw: drawSeq, ms: b => BEAT_MS[BEATS[b].ph] },
    'rnn-keys': { ends: KEYS_END, draw: drawKeys, ms: b => [1500, 1700, 2700, 2500][KB[b].ph] },
  };
  let last = { id: null, step: null }, timer = 0;
  window.onDeckStep = function (slide, step) {
    clearTimeout(timer);
    marks.forEach(m => m(slide, step));
    const id = Object.keys(PLAYERS).find(k => slide.querySelector('#' + k));
    if (!id) { last = { id: null, step: null }; return; }
    const { ends, draw, ms } = PLAYERS[id], svg = document.getElementById(id), max = ends.length - 1, to = ends[Math.min(step, max)];
    const forward = last.id === id && step === last.step + 1 && step <= max && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    last = { id, step };
    if (!forward) { draw(svg, to, false); return; }
    let b = ends[step - 1] + 1;
    (function play() {
      draw(svg, b, true);
      if (b < to) { timer = setTimeout(play, ms(b)); b++; }
    })();
  };
})();

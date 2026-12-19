/* Evolution maps drawn as SVG lanes. Each map is a spec: lanes (bands), nodes, edges.
   Nodes and edge labels carry data-key → papers.js popup. */
(function () {
  const NS = 'http://www.w3.org/2000/svg';
  const C = { rnn: '#418cb6', attn: '#d98f86', ssm: '#78ad73', meet: '#8b5e92', lin: '#dca52a', dark: '#173d66' };
  const BG = { rnn: '#eaf2fb', attn: '#fbe1de', ssm: '#e7f0e1', meet: '#eee0f0', lin: '#fff2cf', dark: '#e3ebf4' };
  const TEXT = { attn: '#b4655c', lin: '#9a6f00', ssm: '#4f8a4a' };

  const ctx = document.createElement('canvas').getContext('2d');
  function textWidth(s, px, weight = 700) {
    ctx.font = `${weight} ${px}px Pretendard, Arial, sans-serif`;
    return ctx.measureText(s).width - s.length * px * 0.02;
  }
  function el(tag, attrs, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  const r = 20;
  // rounded orthogonal path through points
  function route(pts, rad = r) {
    let d = `M${pts[0][0]},${pts[0][1]}`;
    for (let i = 1; i < pts.length - 1; i++) {
      const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], [x2, y2] = pts[i + 1];
      const a = Math.min(rad, Math.hypot(x1 - x0, y1 - y0) / 2, Math.hypot(x2 - x1, y2 - y1) / 2);
      const ux = Math.sign(x1 - x0), uy = Math.sign(y1 - y0), vx = Math.sign(x2 - x1), vy = Math.sign(y2 - y1);
      d += ` L${x1 - ux * a},${y1 - uy * a} Q${x1},${y1} ${x1 + vx * a},${y1 + vy * a}`;
    }
    const [xe, ye] = pts[pts.length - 1];
    return d + ` L${xe},${ye}`;
  }

  function build(svg, spec) {
    const PX = spec.px || 22, SUBPX = spec.subPx || 17, LH = PX + 3, PAD = spec.pad || 34;
    svg.textContent = '';
    const defs = el('defs', {}, svg);
    for (const [key, col] of Object.entries(C)) {
      const m = el('marker', { id: `${spec.id}-arrow-${key}`, viewBox: '0 0 10 10', refX: 9, refY: 5, markerWidth: 7, markerHeight: 7, orient: 'auto-start-reverse' }, defs);
      el('path', { d: 'M0,0 L10,5 L0,10 z', fill: col }, m);
    }

    const N = {};
    for (const [id, name, sub, x, lane, fam, step] of spec.nodes) {
      const lines = name.split('\n');
      const w = Math.max(spec.minW || 120, Math.ceil(Math.max(...lines.map(l => textWidth(l, PX)), sub ? textWidth(sub, SUBPX, 500) : 0)) + PAD);
      const h = lines.length * LH + (sub ? SUBPX + 4 : 0) + 24;
      const y = spec.lanes[lane];
      N[id] = { id, lines, sub, x, y, w, h, fam, step, l: x - w / 2, r: x + w / 2, t: y - h / 2, b: y + h / 2 };
    }

    const gBands = el('g', {}, svg);
    for (const [step, x, y, w, h, fam, label, align] of spec.bands) {
      const g = el('g', { 'data-step': step }, gBands);
      el('rect', { class: 'band', x, y, width: w, height: h, rx: 14, fill: BG[fam], opacity: fam === 'meet' ? .75 : .6 }, g);
      const right = align === 'right';
      el('text', { class: 'band-label', x: right ? x + w - 16 : x + 16, y: y + 24, fill: TEXT[fam] || C[fam], 'text-anchor': right ? 'end' : 'start' }, g).textContent = label;
    }

    const gEdges = el('g', {}, svg);
    const gLabels = el('g', {}, svg);
    const H = (a, b) => `M${N[a].r},${N[a].y} H${N[b].l - 2}`;
    for (const [step, d, fam, dashed, label] of spec.edges(N, H, route)) {
      const g = el('g', { class: 'edge ' + (dashed ? 'dashed' : 'solid'), 'data-step': step }, gEdges);
      el('path', { class: 'edge-line', d, stroke: C[fam], 'marker-end': `url(#${spec.id}-arrow-${fam})`, pathLength: dashed ? null : 1 }, g);
      if (label) {
        const [text, lx, ly, key] = label;
        const lg = el('g', { class: 'edge-label' + (key ? ' clickable' : ''), 'data-step': step, 'data-key': key, tabindex: key ? 0 : null, role: key ? 'button' : null }, gLabels);
        const w = textWidth(text, 16, 650) + 28;
        el('rect', { x: lx - w / 2, y: ly - 15, width: w, height: 30, rx: 15, stroke: C[fam] }, lg);
        el('text', { x: lx, y: ly + 5.5, 'text-anchor': 'middle', fill: TEXT[fam] || C[fam] }, lg).textContent = text;
      }
    }

    const gNodes = el('g', {}, svg);
    for (const n of Object.values(N)) {
      const star = n.fam === 'star';
      const g = el('g', { class: 'node clickable' + (star ? ' star' : ''), 'data-step': n.step, 'data-key': n.id, tabindex: 0, role: 'button', 'aria-label': `${n.lines.join(' ')}: representative papers` }, gNodes);
      el('rect', { x: n.l, y: n.t, width: n.w, height: n.h, rx: 12, fill: '#fff', stroke: star ? C.dark : C[n.fam] }, g);
      const textH = n.lines.length * LH + (n.sub ? SUBPX + 4 : 0);
      const base = n.y - textH / 2 + PX * .86;
      n.lines.forEach((line, i) => {
        el('text', { class: 'name', x: n.x, y: base + i * LH, 'text-anchor': 'middle', style: `font-size:${PX}px` }, g).textContent = line;
      });
      if (n.sub) el('text', { class: 'year', x: n.x, y: base + (n.lines.length - 1) * LH + SUBPX + 6, 'text-anchor': 'middle', style: `font-size:${SUBPX}px` }, g).textContent = n.sub;
    }
    svg.appendChild(gLabels);
    if (spec.extra) spec.extra(svg, N, el);
  }

  /* ---------------- Map 1 · two lines meet in Mamba ---------------- */
  const MAP1 = {
    id: 'evo',
    lanes: { R: 105, S: 300, A: 480 },
    nodes: [
      ['rnn', 'Vanilla RNN', '1990', 112, 'R', 'rnn', 1],
      ['lstm', 'LSTM / GRU', '1997 · 2014', 290, 'R', 'rnn', 1],
      ['attnrnn', 'Attention-\nbased RNN', '2014', 290, 'A', 'attn', 2],
      ['tf', 'Transformer', '2017', 470, 'A', 'attn', 2],
      ['qrnn', 'Gated\nLinear RNN', 'QRNN · SRU', 470, 'R', 'rnn', 3],
      ['linrnn', 'Linear RNN', '2017', 660, 'R', 'rnn', 3],
      ['linattn', 'Linear\nAttention', '2020', 660, 'A', 'attn', 3],
      ['flash', 'FlashAttention', '2022', 865, 'A', 'attn', 3],
      ['ssm', 'State Space Model', '1960 · Kalman', 112, 'S', 'ssm', 4],
      ['hippo', 'HiPPO', '2020', 470, 'S', 'ssm', 4],
      ['lssl', 'LSSL', '2021', 660, 'S', 'ssm', 4],
      ['s4', 'S4', '2021', 865, 'S', 'ssm', 4],
      ['s4d', 'S4D', '2022', 1085, 'S', 'ssm', 4],
      ['lru', 'LRU', '2023', 1085, 'R', 'rnn', 4],
      ['mamba', 'Mamba', '2023', 1290, 'S', 'star', 5],
      ['mamba2', 'Mamba-2', '2024', 1470, 'S', 'meet', 6],
      ['mamba3', 'Mamba-3', '2026', 1640, 'S', 'meet', 6],
    ],
    bands: [
      [1, 2, 25, 1186, 155, 'rnn', 'RECURRENCE'],
      [2, 2, 400, 1186, 155, 'attn', 'ATTENTION'],
      [4, 2, 220, 1186, 155, 'ssm', 'STATE SPACE'],
      [5, 1196, 14, 520, 580, 'meet', 'WHERE THEY MEET', 'right'],
    ],
    edges(N, H, route) {
      const cy = 382, sy = 396, fy = 541, gy = 12;
      const cx = N.mamba.x - 40;
      return [
        [1, H('rnn', 'lstm'), 'rnn'],
        [2, `M${N.lstm.x},${N.lstm.b} V${N.attnrnn.t - 2}`, 'attn'],
        [2, H('attnrnn', 'tf'), 'attn'],
        // each line chases efficiency on its own
        [3, H('lstm', 'qrnn'), 'rnn'],
        [3, H('qrnn', 'linrnn'), 'rnn'],
        [3, H('tf', 'linattn'), 'attn'],
        // FlashAttention branches from the Transformer, not from linear attention
        [3, route([[N.tf.x, N.tf.b], [N.tf.x, fy], [N.flash.x, fy], [N.flash.x, N.flash.b + 2]]), 'attn'],
        // state-space line
        [4, H('ssm', 'hippo'), 'ssm'],
        [4, H('hippo', 'lssl'), 'ssm'],
        [4, H('lssl', 's4'), 'ssm'],
        [4, H('s4', 's4d'), 'ssm'],
        [4, `M${N.linrnn.x},${N.linrnn.b} V${N.lssl.t - 2}`, 'rnn', true],
        [4, H('linrnn', 'lru'), 'rnn'],
        [4, `M${N.s4d.x},${N.s4d.t} V${N.lru.b + 2}`, 'ssm', true],
        // the meeting point
        [5, H('s4d', 'mamba'), 'ssm'],
        [5, route([[N.tf.x, N.tf.t], [N.tf.x, cy], [cx, cy], [cx, N.mamba.b + 2]]), 'attn', true, ['Content-based Selection', 575, cy, 'sel']],
        [5, route([[N.qrnn.x, N.qrnn.t], [N.qrnn.x, gy], [N.mamba.x, gy], [N.mamba.x, N.mamba.t - 2]]), 'rnn', true, ['Gating Mechanism', 880, gy, 'gate']],
        [6, H('mamba', 'mamba2'), 'meet'],
        [6, H('mamba2', 'mamba3'), 'meet'],
        [6, route([[N.linattn.x + 30, N.linattn.t], [N.linattn.x + 30, sy], [N.mamba2.x, sy], [N.mamba2.x, N.mamba2.b + 2]]), 'attn', true, ['State Space Duality', 1372, sy, 'ssd']],
      ];
    },
  };

  /* ---------------- Map 2 · KV cache line, recurrent memory, hybrid LLMs ---------------- */
  const HY = { x: 1492, y: 2, w: 222, h: 600 };
  const c = [86, 248, 412, 574, 736, 898, 1060, 1228, 1398];
  const MAP2 = {
    id: 'evo2', px: 20, subPx: 15, pad: 26, minW: 100,
    lanes: { R: 76, S: 230, L: 400, K: 550 },
    nodes: [
      ['rnn', 'Vanilla RNN', '1990', c[0], 'R', 'rnn', 1],
      ['lstm', 'LSTM / GRU', '1997 · 2014', c[1], 'R', 'rnn', 1],
      ['qrnn', 'QRNN / SRU', '2016 · 2017', c[2], 'R', 'rnn', 1],
      ['linrnn', 'Linear RNN', '2017', c[3], 'R', 'rnn', 1],
      ['lru', 'LRU', '2023', c[6], 'R', 'rnn', 4],
      ['rglru', 'RG-LRU /\nxLSTM', '2024', c[8], 'R', 'rnn', 4],
      ['attnrnn', 'Attention-\nbased RNN', '2014', c[1], 'K', 'attn', 1],
      ['tf', 'Transformer', '2017', c[2], 'K', 'attn', 1],
      ['mqa', 'MQA', '2019', c[3], 'K', 'attn', 2],
      ['gqa', 'GQA', '2023', c[4], 'K', 'attn', 2],
      ['mla', 'MLA', '2024', c[5], 'K', 'attn', 2],
      ['dsa', 'DeepSeek Sparse\nAttention', '2025', c[6] + 12, 'K', 'attn', 2],
      ['csa', 'CSA / HCA', '2026', c[8], 'K', 'attn', 2],
      ['linattn', 'Linear\nAttention', '2020', c[3], 'L', 'lin', 3],
      ['gla', 'Gated Linear\nAttention', '2023', c[5], 'L', 'lin', 3],
      ['deltanet', 'DeltaNet', '2024', c[7], 'L', 'lin', 3],
      ['gdn', 'Gated\nDeltaNet', '2024', c[8], 'L', 'lin', 3],
      ['ssm', 'State Space\nModel', '1960', c[0], 'S', 'ssm', 4],
      ['hippo', 'HiPPO', '2020', c[2], 'S', 'ssm', 4],
      ['lssl', 'LSSL', '2021', c[3], 'S', 'ssm', 4],
      ['s4', 'S4', '2021', c[4], 'S', 'ssm', 4],
      ['s4d', 'S4D', '2022', c[5], 'S', 'ssm', 4],
      ['mamba', 'Mamba', '2023', c[6], 'S', 'star', 4],
      ['mamba2', 'Mamba-2', '2024', c[7], 'S', 'ssm', 4],
      ['mamba3', 'Mamba-3', '2026', c[8], 'S', 'ssm', 4],
    ],
    bands: [
      [1, 2, 2, 1478, 136, 'rnn', 'RECURRENCE'],
      [4, 2, 150, 1478, 140, 'ssm', 'STATE SPACE'],
      [3, 2, 320, 1478, 136, 'lin', 'LINEAR ATTENTION'],
      [1, 2, 466, 1478, 136, 'attn', 'ATTENTION'],
    ],
    edges(N, H, route) {
      const gy = 144, cy = 299, sy = 312, hx = HY.x - 2;
      return [
        [1, H('rnn', 'lstm'), 'rnn'],
        [1, H('lstm', 'qrnn'), 'rnn'],
        [1, H('qrnn', 'linrnn'), 'rnn'],
        [1, `M${N.lstm.x},${N.lstm.b} V${N.attnrnn.t - 2}`, 'attn'],
        [1, H('attnrnn', 'tf'), 'attn'],
        // KV-cache compression: heads → features → tokens → time
        [2, H('tf', 'mqa'), 'attn'],
        [2, H('mqa', 'gqa'), 'attn'],
        [2, H('gqa', 'mla'), 'attn'],
        [2, H('mla', 'dsa'), 'attn'],
        [2, H('dsa', 'csa'), 'attn'],
        // linear attention: accumulate → forget → correct → forget + correct
        [3, route([[N.tf.x + 25, N.tf.t], [N.tf.x + 25, N.linattn.y], [N.linattn.l - 2, N.linattn.y]]), 'lin'],
        [3, H('linattn', 'gla'), 'lin'],
        [3, H('gla', 'deltanet'), 'lin'],
        [3, H('deltanet', 'gdn'), 'lin'],
        // state space
        [4, H('ssm', 'hippo'), 'ssm'],
        [4, H('hippo', 'lssl'), 'ssm'],
        [4, H('lssl', 's4'), 'ssm'],
        [4, H('s4', 's4d'), 'ssm'],
        [4, H('s4d', 'mamba'), 'ssm'],
        [4, H('mamba', 'mamba2'), 'ssm'],
        [4, H('mamba2', 'mamba3'), 'ssm'],
        [4, H('linrnn', 'lru'), 'rnn'],
        [4, H('lru', 'rglru'), 'rnn'],
        [4, `M${N.linrnn.x},${N.linrnn.b} V${N.lssl.t - 2}`, 'rnn', true],
        [4, route([[N.s4d.x, N.s4d.t], [N.s4d.x, gy], [N.lru.x, gy], [N.lru.x, N.lru.b + 2]], 14), 'ssm', true],
        [4, route([[N.tf.x - 25, N.tf.t], [N.tf.x - 25, cy], [N.mamba.x - 20, cy], [N.mamba.x - 20, N.mamba.b + 2]]), 'attn', true, ['Content Selection', 520, cy, 'sel']],
        [4, route([[N.linattn.x + 30, N.linattn.t], [N.linattn.x + 30, sy], [N.mamba2.x - 15, sy], [N.mamba2.x - 15, N.mamba2.b + 2]]), 'lin', true, ['SSD', 1110, sy, 'ssd']],
        [4, route([[N.mamba2.x + 25, N.mamba2.b], [N.mamba2.x + 25, cy], [N.gdn.x, cy], [N.gdn.x, N.gdn.t - 2]]), 'ssm'],
        // hybrid LLMs draw from every kind of memory
        [5, `M${N.rglru.r},${N.rglru.y} H${hx}`, 'dark'],
        [5, `M${N.mamba3.r},${N.mamba3.y} H${hx}`, 'dark'],
        [5, `M${N.gdn.r},${N.gdn.y} H${hx}`, 'dark'],
        [5, `M${N.csa.r},${N.csa.y} H${hx}`, 'dark'],
      ];
    },
    extra(svg, N, el) {
      const g = el('g', { class: 'hybrid', 'data-step': 5 }, svg);
      el('rect', { x: HY.x, y: HY.y, width: HY.w, height: HY.h, rx: 16, fill: C.dark }, g);
      const cx = HY.x + HY.w / 2;
      const head = el('g', { class: 'clickable hy-head', 'data-key': 'hybrid', tabindex: 0, role: 'button' }, g);
      el('rect', { x: HY.x + 8, y: HY.y + 10, width: HY.w - 16, height: 64, rx: 10, fill: 'transparent' }, head);
      el('text', { class: 'hy-kicker', x: cx, y: HY.y + 40, 'text-anchor': 'middle' }, head).textContent = 'HYBRID LLM';
      el('text', { class: 'hy-sub', x: cx, y: HY.y + 63, 'text-anchor': 'middle' }, head).textContent = 'both kinds of memory';
      [['griffin', 'Griffin', '2024 · RG-LRU'], ['jamba', 'Jamba', '2024 · Mamba'], ['nemotron', 'Nemotron 3', '2025 · Mamba-2'], ['qwen', 'Qwen3.5', '2026 · Gated DeltaNet']].forEach(([key, m, sub], i) => {
        const y = HY.y + 140 + i * 118;
        const p = el('g', { class: 'clickable hy-pill', 'data-key': key, tabindex: 0, role: 'button' }, g);
        el('rect', { x: HY.x + 16, y: y - 40, width: HY.w - 32, height: 80, rx: 10, fill: '#fff' }, p);
        el('text', { class: 'hy-model', x: cx, y: y - 4, 'text-anchor': 'middle' }, p).textContent = m;
        el('text', { class: 'hy-year', x: cx, y: y + 22, 'text-anchor': 'middle' }, p).textContent = sub;
      });
    },
  };

  window.buildEvolution = function () {
    for (const spec of [MAP1, MAP2]) {
      const svg = document.getElementById(spec.id);
      if (svg) build(svg, spec);
    }
  };
})();

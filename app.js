(function () {
  const slides = [...document.querySelectorAll('.slide')];
  const counter = document.getElementById('counter');
  const progress = document.getElementById('progress');
  let index = 0, step = 0;
  /* ---------- presenter view: ?embed=1 is a silent copy inside presenter.html ---------- */
  const embed = new URLSearchParams(location.search).has('embed');
  if (embed) document.documentElement.classList.add('embed');
  const bc = !embed && 'BroadcastChannel' in window ? new BroadcastChannel('mamba-deck') : null;
  let presenterWin = null, popKey = null;
  const titles = slides.map(s => s.dataset.title);
  function sync() {
    if (embed) return;
    const msg = { mdeck: 1, type: 'state', index, step, max: maxStep(slides[index]), total: slides.length, titles, pop: popKey,
      nextMax: index < slides.length - 1 ? maxStep(slides[index + 1]) : 0 };
    bc?.postMessage(msg);
    [presenterWin, window.opener].forEach(w => { try { if (w && !w.closed) w.postMessage(msg, '*'); } catch (e) {} });
  }
  function onMessage(d) {
    if (!d || d.mdeck !== 1) return;
    if (embed && d.type === 'show') { go(d.index, d.step); if (d.pop) openPaper(d.pop); return; }
    if (embed || d.type !== 'cmd') return;
    if (d.action === 'next') next(); else if (d.action === 'prev') prev(); else if (d.action === 'goto') go(d.index, d.step || 0); else if (d.action === 'close') closePaper();
    sync(); // 'hello' and every command get the current state back
  }
  bc && (bc.onmessage = e => onMessage(e.data));
  window.addEventListener('message', e => onMessage(e.data));
  function openPresenter() {
    if (presenterWin && !presenterWin.closed) { presenterWin.focus(); return; }
    presenterWin = window.open('presenter.html', 'mamba-presenter', 'width=1440,height=900');
  }

  const maxStep = s => Math.max(0, ...[...s.querySelectorAll('[data-step]')].map(e => +e.dataset.step));
  const pad = n => String(n).padStart(2, '0');

  function render() {
    slides.forEach((s, i) => s.classList.toggle('active', i === index));
    const s = slides[index];
    s.querySelectorAll('[data-step]').forEach(e => e.classList.toggle('shown', +e.dataset.step <= step));
    window.onDeckStep?.(s, step);
    counter.textContent = `${pad(index + 1)} / ${pad(slides.length)}`;
    progress.style.width = `${((index + 1) / slides.length) * 100}%`;
    document.title = `${s.dataset.title} · How Should a Model Remember the Past?`;
    document.getElementById('prev').disabled = document.getElementById('rewind').disabled = index === 0 && step === 0;
    document.getElementById('next').disabled = document.getElementById('finish').disabled = index === slides.length - 1 && step === maxStep(s);
    const hash = `#/${index + 1}`;
    if (location.hash !== hash) history.replaceState(null, '', hash);
    sync();
  }

  function go(i, s = 0) {
    closePaper();
    index = Math.min(Math.max(i, 0), slides.length - 1);
    step = s === 'end' ? maxStep(slides[index]) : s;
    render();
  }
  /* ---------- contents links ---------- */
  const sectionIndex = id => slides.findIndex(s => s.id === `sec-${id}`);
  const goSection = id => { const i = sectionIndex(id); if (i >= 0) go(i, 0); };
  document.querySelectorAll('[data-goto]').forEach(b => {
    b.querySelector('.contents-page').textContent = pad(sectionIndex(b.dataset.goto) + 1);
  });

  function next() {
    if (step < maxStep(slides[index])) { step++; render(); }
    else if (index < slides.length - 1) go(index + 1, 0);
  }
  function prev() {
    if (step > 0) { step--; render(); }
    else if (index > 0) go(index - 1, 'end');
  }

  document.getElementById('next').onclick = next;
  document.getElementById('prev').onclick = prev;
  // « and » stop at the edge of the current slide first; pressed again there, they change slide
  document.getElementById('rewind').onclick = () => step > 0 ? go(index, 0) : index > 0 && go(index - 1, 'end');
  document.getElementById('finish').onclick = () => step < maxStep(slides[index]) ? go(index, 'end') : index < slides.length - 1 && go(index + 1, 0);
  document.getElementById('fullscreen').onclick = toggleFullscreen;
  /* ---------- paper popup ---------- */
  const pop = document.getElementById('paper-pop');
  const esc = t => String(t).replace(/[&<>"]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
  let lastFocus = null;
  function openPaper(key, from) {
    const d = window.PAPERS?.[key];
    if (!d) return;
    document.getElementById('pop-lane').textContent = d.lane || '';
    document.getElementById('pop-title').textContent = d.title;
    document.getElementById('pop-question').textContent = d.question || '';
    const f = document.getElementById('pop-formula');
    f.hidden = !d.formula; f.innerHTML = d.formula || '';
    const l = document.getElementById('pop-link');
    l.hidden = !d.link; l.textContent = d.link || '';
    // a popup can hold its own page (html) instead of a list of papers
    const body = document.getElementById('pop-body');
    body.hidden = !d.html; body.innerHTML = d.html || '';
    pop.classList.toggle('wide', !!d.html);
    document.getElementById('pop-papers').hidden = !d.papers;
    document.getElementById('pop-papers').innerHTML = (d.papers || []).map(p => `
      <li class="${p.star ? 'star' : ''}">
        <span class="pop-year">${p.star ? '<b class="pop-star" title="Key paper">★</b>' : ''}${p.year}</span>
        <div><p class="pop-ptitle">${esc(p.title)}</p>
        <p class="pop-by">${esc(p.by || '')}<a href="https://scholar.google.com/scholar?q=${encodeURIComponent(p.title)}" target="_blank" rel="noopener noreferrer">Scholar ↗</a></p>
        ${p.note ? `<p class="pop-note">${esc(p.note)}</p>` : ''}</div>
      </li>`).join('');
    lastFocus = from || document.activeElement;
    pop.hidden = false; popKey = key; sync();
    document.getElementById('pop-close').focus({ preventScroll: true });
  }
  function closePaper() {
    if (pop.hidden) return;
    pop.hidden = true; popKey = null; sync();
    lastFocus?.focus?.({ preventScroll: true });
  }
  const clickableAt = target => {
    const c = target.closest?.('.clickable[data-key]');
    if (!c) return null;
    const stepped = c.closest('[data-step]');
    return stepped && !stepped.classList.contains('shown') ? null : c;
  };
  document.getElementById('pop-close').onclick = e => { e.stopPropagation(); closePaper(); };
  pop.addEventListener('click', e => {
    e.stopPropagation();
    if (!e.target.closest('.pop-card')) closePaper();
  });
  document.getElementById('deck').addEventListener('click', e => {
    if (embed) return;
    const g = e.target.closest?.('[data-goto]');
    if (g) { goSection(g.dataset.goto); return; }
    const c = clickableAt(e.target);
    if (c) openPaper(c.dataset.key, c);
    else next();
  });

  function toggleFullscreen() {
    if (document.fullscreenElement) document.exitFullscreen();
    else document.getElementById('shell').requestFullscreen?.();
  }

  document.getElementById('presenter-open')?.addEventListener('click', openPresenter);
  document.addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || embed) return;
    if ((e.key === 'p' || e.key === 'P') && pop.hidden) { openPresenter(); return; }
    if (!pop.hidden) { if (e.key === 'Escape') { e.preventDefault(); closePaper(); } return; }
    if (e.key === 'Enter' && document.activeElement?.dataset?.goto) { e.preventDefault(); goSection(document.activeElement.dataset.goto); return; }
    if (e.key === 'Enter' && clickableAt(document.activeElement)) { e.preventDefault(); openPaper(document.activeElement.dataset.key, document.activeElement); return; }
    if (['ArrowRight', 'ArrowDown', ' ', 'PageDown', 'Enter'].includes(e.key)) { e.preventDefault(); next(); }
    else if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(e.key)) { e.preventDefault(); prev(); }
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(slides.length - 1, 'end');
    else if (e.key === 'f' || e.key === 'F') toggleFullscreen();
  });

  let touchX = null;
  document.addEventListener('touchstart', e => { touchX = e.touches[0].clientX; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (touchX == null || embed) return;
    const dx = e.changedTouches[0].clientX - touchX; touchX = null;
    if (Math.abs(dx) > 50 && pop.hidden) (dx < 0 ? next : prev)();
  });

  window.addEventListener('hashchange', () => {
    const n = parseInt(location.hash.replace('#/', ''), 10);
    if (n && n - 1 !== index) go(n - 1, 0);
  });

  const fontsReady = document.fonts
    ? Promise.race([document.fonts.load('700 22px Pretendard').then(() => document.fonts.ready), new Promise(r => setTimeout(r, 2500))])
    : Promise.resolve();
  fontsReady.catch(() => {}).then(() => {
    window.buildEvolution?.();
    const n = parseInt(location.hash.replace('#/', ''), 10);
    const q = new URLSearchParams(location.search);
    go(n ? n - 1 : 0, q.has('full') ? 'end' : +q.get('step') || 0);
    if (q.get('pop')) openPaper(q.get('pop'));
    if (embed) parent.postMessage({ mdeck: 1, type: 'ready' }, '*');
  });
})();

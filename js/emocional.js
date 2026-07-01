(() => {
  const DATA = window.DB_APP_DATA || { days: [], months: [] };
  const D = DATA.days || [];
  const app = document.getElementById('emotionApp');
  const topTitle = document.getElementById('topTitle');
  const topEyebrow = document.getElementById('topEyebrow');
  const themeBtn = document.getElementById('themeBtn');
  const toastEl = document.getElementById('toast');
  const LS = {
    theme: 'db2026_theme',
    emoNotes: 'db2026_emotional_notes',
    emoMood: 'db2026_emotional_moods'
  };
  const FEELINGS = [
    { id: 'tranquilo', icon: '😌', label: 'Tranquilo' },
    { id: 'cansado', icon: '😴', label: 'Cansado' },
    { id: 'ansioso', icon: '😰', label: 'Ansioso' },
    { id: 'alegre', icon: '😊', label: 'Alegre' },
    { id: 'triste', icon: '😢', label: 'Triste' },
    { id: 'enojado', icon: '😠', label: 'Enojado' },
    { id: 'confundido', icon: '🤔', label: 'Confundido' },
    { id: 'esperanzado', icon: '✨', label: 'Esperanzado' }
  ];

  const params = new URLSearchParams(location.search);
  const mes = (params.get('mes') || params.get('month') || '').toLowerCase();
  const dia = Number(params.get('dia') || params.get('day') || '0');
  let cur = Math.max(0, D.findIndex(d => d.month === mes && d.day === dia));
  let month = D[cur]?.month || 'agosto';
  let breathingTimer = null;

  const esc = (s = '') => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  PLACEHOLDER

  function setTheme(theme) {
    document.documentElement.dataset.theme = theme;
    localStorage.setItem(LS.theme, theme);
    if (themeBtn) themeBtn.textContent = theme === 'dark' ? '☀️' : '◐';
  }
  setTheme(localStorage.getItem(LS.theme) || ((window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) ? 'dark' : 'light'));

  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastEl._t);
    toastEl._t = setTimeout(() => toastEl.classList.remove('show'), 2200);
  }
  function readObj(key) { try { return JSON.parse(localStorage.getItem(key) || '{}'); } catch { return {}; } }
  function writeObj(key, obj) { localStorage.setItem(key, JSON.stringify(obj)); }
  function emotionNotes() { return readObj(LS.emoNotes); }
  function emotionMoods() { return readObj(LS.emoMood); }
  function setTop(title, eyebrow) { topTitle.textContent = title; topEyebrow.textContent = eyebrow; }
  function stopBreathing() { if (breathingTimer) { clearTimeout(breathingTimer); breathingTimer = null; } }
  function mainUrl(d) { return `index.html?mes=${encodeURIComponent(d.month)}&dia=${String(d.day).padStart(2, '0')}`; }
  function goDay(idx) {
    if (idx < 0 || idx >= D.length) return;
    stopBreathing();
    cur = idx;
    month = D[cur].month;
    renderDay();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function detailStep(title, icon, text, open = false) {
    return `<details class="emotion-detail" ${open ? 'open' : ''}>
      <summary>
        <span class="emotion-detail-title"><span class="emotion-detail-icon">${icon}</span>${esc(title)}</span>
        <span class="emotion-detail-open">Abrir</span>
      </summary>
      <div class="emotion-detail-body">${nl(text || '')}</div>
    </details>`;
  }

  function breathingStep(text) {
    return `<details class="emotion-detail emotion-breathe-detail" open>
      <summary>
        <span class="emotion-detail-title"><span class="emotion-detail-icon">🌬️</span>Respiro</span>
        <span class="emotion-detail-open">Respirar</span>
      </summary>
      <div class="emotion-detail-body">
        ${nl(text || '')}
        <div class="breathe-wrap breathe-wrap-db">
          <div class="breathe-circle breathe-circle-db" id="breatheCircle">
            <div class="breathe-label" id="breatheLabel">Pausa<small>tocá comenzar</small></div>
          </div>
          <p class="breathe-status" id="breatheStatus">Un minuto breve. Respirás, bajás el ritmo y dejás que el corazón se acomode.</p>
          <div class="breath-labels"><span>Inhalá</span><span>Sostené</span><span>Exhalá</span></div>
          <div class="row-actions breathe-actions">
            <button class="btn primary" data-action="startBreathing" type="button">Comenzar</button>
            <button class="btn soft" data-action="stopBreathing" type="button">Detener</button>
          </div>
        </div>
      </div>
    </details>`;
  }

  function renderHome() {
    stopBreathing();
    setTop('Escuchar el corazón', 'Agosto · Septiembre 2026');
    app.innerHTML = `<section class="emotion-hero salesian-hero"><span class="badge">💓 Educación emocional del día</span><h2>Escuchar<br>el corazón</h2><p>Un camino breve para reconocer, nombrar, comprender, respirar y elegir mejor cada mañana.</p></section>
    <section class="card">
      <h2>Elegí el mes</h2>
      <div class="month-grid">${DATA.months.map(m => `<button class="month-card youthful-card" data-month="${m.id}" type="button"><span class="month-icon">${m.id === 'agosto' ? '🌟' : '🌱'}</span><span><strong>${m.label}</strong><small>${esc(m.theme)} · ${m.count} días</small></span></button>`).join('')}</div>
    </section>
    <section class="card notice-soft"><h3>Ir al día vinculado</h3><p>También podés abrir esta pausa desde cada Buenos Día. Allí queda asociada automáticamente con la fecha correspondiente.</p><a class="btn primary" href="index.html">Volver a Buenos Días</a></section>`;
  }

  function renderList(m) {
    stopBreathing();
    month = m;
    setTop('Escuchar el corazón', m === 'agosto' ? 'Agosto 2026' : 'Septiembre 2026');
    const items = D.filter(d => d.month === m);
    app.innerHTML = `<section class="card flat"><h2>${m === 'agosto' ? 'Agosto' : 'Septiembre'} 2026</h2><p>Elegí el día para hacer la pausa emocional.</p><div class="month-filter-bar">${DATA.months.map(mm => `<button class="filter-chip ${m === mm.id ? 'active' : ''}" data-month="${mm.id}" type="button">${mm.id === 'agosto' ? '🌟' : '🌱'} ${mm.label}</button>`).join('')}</div></section>
      <section class="emotion-day-list">${items.map(d => `<button class="emotion-day-link youthful-card" data-day-id="${d.id}" type="button"><img src="${esc(d.img)}" alt="${esc(d.t)}" loading="lazy"><span><strong>${esc(d.f)}</strong><small>${esc(d.t)} · ${esc(d.l)}</small></span><span class="emotion-arrow">→</span></button>`).join('')}</section>`;
  }

  function renderDay() {
    stopBreathing();
    const d = D[cur];
    if (!d) return renderHome();
    const e = d.emocional || {};
    const notes = emotionNotes();
    const moods = emotionMoods();
    const note = notes[d.id] || '';
    const mood = moods[d.id] || '';
    const moodLabel = FEELINGS.find(f => f.id === mood)?.label || 'Elegí cómo llegás hoy';
    setTop('Escuchar el corazón', d.f);
    app.innerHTML = `
      <section class="hero db-day emotion-day-hero"><img src="${esc(d.img)}" alt="${esc(d.t)}" loading="eager"><div class="hero-content"><span class="date">${esc(d.f)}</span><h2>${esc(d.t)}</h2><div class="day-meta-line"><span class="pill">💓 Escuchar el corazón</span><span class="badge">${esc(e.tinaja || d.l || 'Corazón')}</span></div><p class="emotion-day-intro">${esc(e.eje || 'Educación emocional del día')}</p></div></section>
      <section class="card emotion-checkin-card"><span class="pill">🌤️ Pregunta de entrada</span><h2>${esc(e.pregunta || '¿Cómo estoy hoy por dentro?')}</h2><p class="emotion-checkin-copy">Tocá un icono para decir cómo llegás hoy. Queda guardado solo en este dispositivo.</p><div class="mood-picker">${FEELINGS.map(f => `<button class="mood-chip ${mood === f.id ? 'active' : ''}" data-mood="${f.id}" type="button"><span class="mood-icon">${f.icon}</span><span class="mood-label">${esc(f.label)}</span></button>`).join('')}</div><div class="mood-current">${mood ? `Hoy te sentís: <strong>${esc(moodLabel)}</strong>` : 'Todavía no elegiste cómo llegás hoy.'}</div></section>
      <section class="card emotion-day-card"><span class="pill">🧭 Camino del día</span><h2>Recorré la pausa paso a paso</h2><div class="emotion-detail-list">
        ${detailStep('Reconozco', '1', e.reconozco || 'Miro cómo llego hoy por dentro.', true)}
        ${detailStep('Nombro', '2', e.nombro || 'Le pongo nombre a lo que siento, sin juzgarme.')}
        ${detailStep('Comprendo', '3', e.comprendo || 'Me pregunto qué puede estar pasando en mi interior.')}
        ${breathingStep(e.respiro || 'Hago una pausa y respiro antes de responder.')}
        ${detailStep('Elijo', '5', e.elijo || 'Elijo un gesto concreto para vivir mejor este día.')}
        <details class="emotion-detail emotion-detail-note" open>
          <summary>
            <span class="emotion-detail-title"><span class="emotion-detail-icon">✍️</span>Mi eco emocional</span>
            <span class="emotion-detail-open">Escribir</span>
          </summary>
          <div class="emotion-detail-body"><p>Lo que escribas queda guardado solo en este dispositivo.</p><div class="note-area"><textarea id="emoNote" placeholder="Escribí aquí cómo llegás, qué descubrís o qué elegís hoy…">${esc(note)}</textarea><div class="counter" id="emoCounter">${note.trim().length} caracteres</div><button class="btn primary" data-action="saveEmotionNote" type="button">Guardar eco</button>${note ? `<p class="saved-note">${esc(note)}</p>` : ''}</div></div>
        </details>
      </div></section>
      <div class="backlink-row"><a class="btn soft" href="${esc(mainUrl(d))}">← Volver al Buenos Día</a><button class="btn soft" data-action="prev" ${cur === 0 ? 'disabled' : ''} type="button">Anterior</button><button class="btn primary" data-action="next" ${cur === D.length - 1 ? 'disabled' : ''} type="button">Siguiente</button></div>`;
  }

  function startBreathing() {
    stopBreathing();
    const circle = document.getElementById('breatheCircle');
    const label = document.getElementById('breatheLabel');
    const status = document.getElementById('breatheStatus');
    if (!circle || !label || !status) return;
    const phases = [
      { name: 'Inhalá', sub: 'tomá aire', cls: 'grow', ms: 4000 },
      { name: 'Sostené', sub: 'sin apuro', cls: 'grow', ms: 2000 },
      { name: 'Exhalá', sub: 'soltá despacio', cls: 'shrink', ms: 5000 },
      { name: 'Pausa', sub: 'quedate un segundo', cls: 'shrink', ms: 2000 }
    ];
    let i = 0;
    let round = 1;
    status.textContent = 'Vamos con tres respiraciones tranquilas.';
    function phase() {
      const p = phases[i % phases.length];
      circle.classList.remove('grow', 'shrink');
      circle.classList.add(p.cls);
      label.innerHTML = `${p.name}<small>${p.sub}</small>`;
      i += 1;
      if (i % phases.length === 0) round += 1;
      if (round > 3) {
        label.innerHTML = 'Gracias<small>respirá normal</small>';
        circle.classList.remove('grow');
        circle.classList.add('shrink');
        status.textContent = 'Listo. El corazón no se apura: se acomoda de a poco.';
        breathingTimer = null;
        return;
      }
      breathingTimer = setTimeout(phase, p.ms);
    }
    phase();
  }

  function render() {
    if (params.has('mes') || params.has('dia')) renderDay();
    else renderHome();
  }

  document.addEventListener('click', e => {
    const mb = e.target.closest('[data-month]');
    if (mb) { renderList(mb.dataset.month); return; }
    const db = e.target.closest('[data-day-id]');
    if (db) { const idx = D.findIndex(d => d.id === db.dataset.dayId); if (idx >= 0) goDay(idx); return; }
    const moodBtn = e.target.closest('[data-mood]');
    if (moodBtn) { const moods = emotionMoods(); moods[D[cur].id] = moodBtn.dataset.mood; writeObj(LS.emoMood, moods); renderDay(); toast('Estado guardado'); return; }
    const action = e.target.closest('[data-action]')?.dataset.action;
    if (!action) return;
    if (action === 'prev') { goDay(cur - 1); return; }
    if (action === 'next') { goDay(cur + 1); return; }
    if (action === 'saveEmotionNote') { const notes = emotionNotes(); notes[D[cur].id] = document.getElementById('emoNote')?.value.trim() || ''; writeObj(LS.emoNotes, notes); toast('Eco guardado'); renderDay(); return; }
    if (action === 'startBreathing') { startBreathing(); return; }
    if (action === 'stopBreathing') { stopBreathing(); const label = document.getElementById('breatheLabel'); const status = document.getElementById('breatheStatus'); const circle = document.getElementById('breatheCircle'); if (label) label.innerHTML = 'Pausa<small>tocá comenzar</small>'; if (status) status.textContent = 'Un minuto breve. Respirás, bajás el ritmo y dejás que el corazón se acomode.'; if (circle) { circle.classList.remove('grow'); circle.classList.add('shrink'); } return; }
  });

  app.addEventListener('input', e => {
    if (e.target.id === 'emoNote') {
      const c = document.getElementById('emoCounter');
      if (c) c.textContent = `${e.target.value.trim().length} caracteres`;
    }
  });

  themeBtn.addEventListener('click', () => setTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark'));
  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('service-worker.js', {updateViaCache:'none'}).catch(() => {}));
  }
  window.addEventListener('beforeunload', stopBreathing);
  render();
})();

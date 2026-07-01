(() => {
  const DATA = window.DB_APP_DATA || {days:[], weeks:[], months:[]};
  const D = DATA.days || [];
  const app = document.getElementById('app');
  const topTitle = document.getElementById('topTitle');
  const topEyebrow = document.getElementById('topEyebrow');
  const backBtn = document.getElementById('backBtn');
  const themeBtn = document.getElementById('themeBtn');
  const toastEl = document.getElementById('toast');
  const installModal = document.getElementById('installModal');
  const installNowBtn = document.getElementById('installNowBtn');
  let deferredInstallPrompt = null;
  const APP_URL = new URL('./', location.href).href;
  const LS = {
    mode: 'db2026_mode', theme: 'db2026_theme', done: 'db2026_done', fav: 'db2026_fav', notes: 'db2026_notes', installTip: 'db2026_install_tip_seen'
  };
  const params = new URLSearchParams(location.search);
  const directMonth = (params.get('mes') || params.get('month') || '').toLowerCase();
  const directDay = Number(params.get('dia') || params.get('day') || '');
  const directIndex = D.findIndex(d => (directMonth ? d.month === directMonth : true) && d.day === directDay);
  let state = { route: directIndex >= 0 ? 'day' : 'home', cur: directIndex >= 0 ? directIndex : 0, mode: localStorage.getItem(LS.mode) || 'rapido', month: directMonth === 'septiembre' ? 'septiembre' : 'agosto', week: 'todas', q: '' };

  const esc = (s='') => String(s).replace(/[&<>\"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
  const nl = (s='') => esc(s).split('\n').filter(Boolean).map(l=>`<p>${l}</p>`).join('');
  const monthLabel = m => m === 'agosto' ? 'Agosto 2026' : 'Septiembre 2026';
  const dayNumber = d => D.indexOf(d) + 1;
  const parseList = key => { try { return new Set(JSON.parse(localStorage.getItem(key) || '[]')); } catch { return new Set(); } };
  const writeList = (key,set) => localStorage.setItem(key, JSON.stringify([...set].sort()));
  const parseNotes = () => { try { return JSON.parse(localStorage.getItem(LS.notes) || '{}'); } catch { return {}; } };
  const writeNotes = notes => localStorage.setItem(LS.notes, JSON.stringify(notes));
  const doneSet = () => parseList(LS.done);
  const favSet = () => parseList(LS.fav);
  const notesObj = () => parseNotes();
  const curMonthDays = () => D.filter(d=>d.month===state.month);
  const progressPct = () => Math.round((doneSet().size / Math.max(D.length,1)) * 100);
  function setTheme(theme){ document.documentElement.dataset.theme = theme; localStorage.setItem(LS.theme, theme); if(themeBtn) themeBtn.textContent = theme === 'dark' ? '☀️' : '◐'; }
  setTheme(localStorage.getItem(LS.theme) || (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'));
  function toast(msg){ if(!toastEl) return; toastEl.textContent = msg; toastEl.classList.add('show'); clearTimeout(toastEl._t); toastEl._t = setTimeout(()=>toastEl.classList.remove('show'),2200); }
  function setTop(title, eyebrow='Agosto · Septiembre 2026'){ topTitle.textContent = title; topEyebrow.textContent = eyebrow; backBtn.hidden = state.route === 'home'; document.querySelectorAll('.nav-item').forEach(b=>b.classList.toggle('active', b.dataset.route === state.route)); }
  function go(route, opts={}){ state={...state, route, ...opts}; render(); app.focus({preventScroll:true}); window.scrollTo({top:0, behavior:'smooth'}); }
  function findDayById(id){ return D.findIndex(d=>d.id===id); }
  function pickToday(){
    const now = new Date();
    const idx = D.findIndex(d => d.monthNum === now.getMonth()+1 && d.day === now.getDate() && now.getFullYear() === 2026);
    if(idx >= 0) return idx;
    const before = new Date(2026,7,1);
    const after = new Date(2026,8,30,23,59,59);
    if(now < before){ toast('Agosto todavía no comenzó. Te llevo al primer día.'); return 0; }
    if(now > after){ toast('El recorrido ya terminó. Te llevo al cierre.'); return D.length-1; }
    const next = D.findIndex(d => new Date(2026,d.monthNum-1,d.day) >= new Date(now.getFullYear(),now.getMonth(),now.getDate()));
    return next >= 0 ? next : 0;
  }
  function isStandalone(){ return window.matchMedia?.('(display-mode: standalone)').matches || window.navigator.standalone === true; }
  function setInstallSeen(value='yes'){ localStorage.setItem(LS.installTip, value); }
  function refreshInstallButton(){ if(!installNowBtn) return; if(isStandalone()){ installNowBtn.textContent='✅ Ya está instalada'; installNowBtn.disabled=true; return; } installNowBtn.disabled=false; installNowBtn.textContent = deferredInstallPrompt ? '📲 Instalar ahora' : '📲 Ver cómo instalar'; }
  function showInstallModal(force=false){ if(!installModal || isStandalone()) return; if(!force){ const pref=localStorage.getItem(LS.installTip); if(pref==='never' || pref==='installed') return; } refreshInstallButton(); installModal.classList.add('show'); installModal.setAttribute('aria-hidden','false'); }
  function closeInstallModal(markSeen=true){ if(!installModal) return; installModal.classList.remove('show'); installModal.setAttribute('aria-hidden','true'); if(markSeen) setInstallSeen('later'); }
  async function installNow(){ if(isStandalone()){ toast('La app ya está instalada'); closeInstallModal(true); return; } if(deferredInstallPrompt){ deferredInstallPrompt.prompt(); await deferredInstallPrompt.userChoice.catch(()=>null); deferredInstallPrompt=null; refreshInstallButton(); closeInstallModal(true); return; } toast('Usá Compartir o el menú del navegador para agregarla a inicio'); }
  function dayShareText(d){ return `APP Don Bosco 2026 · ${d.f}\n\n${d.t}\n${d.l}\n\nEvangelio: ${d.ev} (${d.r})\n\nHagan lo que Él les diga: ${(d.inv||[])[0] || ''}\n\nAbrir la app: ${APP_URL}\n\nColegio Don Bosco · Río Grande`; }
  function emotionUrl(d){ return `escuchar-el-corazon/index.html?mes=${encodeURIComponent(d.month)}&dia=${String(d.day).padStart(2,'0')}`; }

  function modeCard(id, emoji, title, text){ return `<button class="mode-card ${state.mode===id?'active':''}" data-mode="${id}" type="button"><span class="emoji">${emoji}</span><span><strong>${title}</strong><small>${text}</small></span></button>`; }
  function renderHome(){
    setTop('APP Don Bosco 2026','Buenos Días · Agosto y Septiembre');
    const pct = progressPct();
    app.innerHTML = `
      <section class="cover db-cover">
        <img src="img/portada-don-bosco-2026.jpg" alt="Retrato de Don Bosco" aria-hidden="true">
        <div class="cover-content">
          <span class="badge">🌟 Agosto y septiembre 2026 · Colegio Don Bosco</span>
          <h2>APP<br>Don Bosco<br>2026</h2>
          <p class="lead">Buenos Días para comenzar cada jornada con Evangelio, humanidad, discernimiento, gesto salesiano y una pausa para escuchar el corazón.</p>
          <div class="cover-actions">
            <button class="btn light" data-route="today" type="button">📍 Ir al día de hoy</button>
            <button class="btn ghost" data-route="days" type="button">Ver recorrido →</button>
            <a class="btn ghost" href="escuchar-el-corazon/index.html">💓 Escuchar el corazón</a>
          </div>
          <div class="cover-stats">
            <div class="cover-stat"><strong>61</strong><small>días</small></div>
            <div class="cover-stat"><strong>🌟</strong><small>gesto desplegable</small></div>
            <div class="cover-stat"><strong>💓</strong><small>educación emocional</small></div>
          </div>
        </div>
      </section>
      <section class="quick-launch-card">
        <div class="quick-launch-head"><div><span class="pill">🗓️ Recorrido</span><h3>Elegí el mes</h3></div><span class="quick-launch-meta">Agosto + septiembre</span></div>
        <div class="month-grid">
          ${DATA.months.map(m=>`<button class="month-card ${state.month===m.id?'active':''}" data-month="${m.id}" data-route="days" type="button"><span class="month-icon">${m.id==='agosto'?'🌟':'🌱'}</span><span><strong>${m.label}</strong><small>${esc(m.theme)} · ${m.count} días<br>${esc(m.intro)}</small></span></button>`).join('')}
        </div>
      </section>
      <section class="card" style="margin-top:.85rem"><h2>Elegí cómo vivirlo</h2><p>La misma propuesta puede abrirse de tres maneras, según el momento: rápido, para el aula o para una lectura personal.</p><div class="mode-grid">${modeCard('rapido','🔥','Modo rápido','Para comenzar en dos minutos.')}${modeCard('aula','🎒','Modo aula','Para educadores y grupos.')}${modeCard('personal','🌱','Modo personal','Para guardar notas y compromisos.')}</div></section>
      <section class="card emotion-link-card"><div class="emotion-link-copy"><div class="emotion-link-content"><span class="pill">💓 Pausa emocional</span><h3>Escuchar el corazón</h3><p>La app integra un sendero de educación emocional para cada día: reconocer, nombrar, comprender, respirar y elegir.</p><a class="emotion-cta" href="escuchar-el-corazon/index.html">💓 ESCUCHAR EL CORAZÓN</a></div></div></section>
      <section class="card"><h3>Camino recorrido</h3><div class="progress-wrap"><div class="progress-top"><span>${doneSet().size} de ${D.length} días vividos</span><span>${pct}%</span></div><div class="progress"><span style="width:${pct}%"></span></div></div></section>
      <section class="card"><h3>Sentido de la propuesta</h3><p>Agosto nos pone junto a Don Bosco para mirar, escuchar, elegir y actuar. Septiembre prolonga el camino ayudando a permanecer profundamente humanos y a construir un proyecto de vida con sentido.</p><p>El gesto de Don Bosco queda integrado como sección opcional y desplegable, para que el Buenos Día no se vuelva pesado y el educador pueda abrirlo cuando lo considere oportuno.</p></section>`;
  }
  function renderDays(){
    setTop('Recorrido', monthLabel(state.month));
    const weeks = DATA.weeks.filter(w=>w.month===state.month);
    app.innerHTML = `<section class="card flat"><h2>Elegí un día o un tema</h2><div class="month-filter-bar">${DATA.months.map(m=>`<button class="filter-chip ${state.month===m.id?'active':''}" data-month="${m.id}" type="button">${m.id==='agosto'?'🌟':'🌱'} ${m.label}</button>`).join('')}</div><div class="searchbox"><span>🔎</span><input id="searchInput" value="${esc(state.q)}" type="search" placeholder="Buscar: verdad, confianza, alegría, misión…"></div><div class="week-scroll"><button class="filter-chip ${state.week==='todas'?'active':''}" data-week="todas" type="button">✨ Todos</button>${weeks.map(w=>`<button class="filter-chip ${state.week===w.id?'active':''}" data-week="${w.id}" type="button">${esc(w.eje || w.label)}</button>`).join('')}</div></section><section id="daysList" class="day-list"></section>`;
    applyDayFilters();
  }
  function applyDayFilters(){
    const holder=document.getElementById('daysList'); if(!holder) return;
    const q=state.q.trim().toLowerCase();
    const week=DATA.weeks.find(w=>w.id===state.week);
    const done=doneSet(), fav=favSet();
    const filtered=D.filter((d)=>{
      const inMonth=d.month===state.month;
      const inWeek=!week || state.week==='todas' || (d.id>=week.start && d.id<=week.end);
      const text=`${d.f} ${d.t} ${d.subtitle||''} ${d.l} ${d.ev} ${d.r} ${d.ec} ${(d.m||[]).join(' ')} ${(d.inv||[]).join(' ')} ${d.donbosco?.title||''} ${d.donbosco?.text||''}`.toLowerCase();
      return inMonth && inWeek && (!q || text.includes(q));
    });
    holder.innerHTML=filtered.length ? filtered.map(d=>dayCard(d,done,fav)).join('') : `<div class="empty"><span class="emoji">🔎</span>No encontré días con ese filtro.</div>`;
  }
  function dayCard(d,done,fav){
    return `<button class="day-card" data-day-id="${d.id}" type="button"><img src="${esc(d.img)}" alt="${esc(d.t)}" loading="lazy"><span><span class="date">${esc(d.f)}</span><h3>${esc(d.t)}</h3><span class="pill">${d.month==='agosto'?'🌟':'🌱'} ${esc(d.l)}</span></span><span class="status-icons"><span title="Favorito">${fav.has(d.id)?'⭐':''}</span><span title="Vivido">${done.has(d.id)?'✅':''}</span></span></button>`;
  }
  function section(id, emoji, title, body, isOpen=false){ return `<details class="section" id="${id}" ${isOpen?'open':''}><summary><span class="summary-left"><span class="ico">${emoji}</span>${title}</span><span class="chev">⌄</span></summary><div class="section-body">${body}</div></details>`; }
  function quickModeCard(d){ return `<section id="modo-rapido" class="quick-mode-card"><span class="pill">🔥 Modo rápido</span><h3>Para vivirlo en dos minutos</h3><div class="quick-mode-grid"><div><strong>📖 Evangelio</strong><p>${esc(d.ev)} <small>(${esc(d.r)})</small></p></div><div><strong>✅ Hagan lo que Él les diga</strong><p>${esc(d.inv?.[0] || 'Elegí un gesto sencillo para vivir hoy.')}</p></div><div><strong>🙏 Oración breve</strong><p>${esc((d.or || '').split('\n').filter(Boolean).slice(0,2).join(' '))}</p></div></div></section>`; }
  function donBoscoBody(d){ const g=d.donbosco || {}; if(!g.title && !g.text) return '<p>Este día no tiene gesto cargado.</p>'; return `<div class="donbosco-card">${g.img?`<img class="donbosco-img" src="${esc(g.img)}" alt="${esc(g.title || 'Gesto de Don Bosco')}" loading="lazy">`:''}<div class="donbosco-text"><h4>${esc(g.title || 'Gesto de Don Bosco')}</h4>${nl(g.text || '')}${g.bridge?`<div class="bridge-box"><strong>Puente con el día</strong>${nl(g.bridge)}</div>`:''}</div></div>`; }
  function emotionLinkCard(d){ return `<section id="emocional" class="emotion-link-card day-emotion-link"><div class="emotion-link-copy"><div class="emotion-link-content"><span class="pill">💓 Escuchar el corazón</span><h3>Escuchar el corazón</h3><p>Una pausa emocional para este día: reconocer cómo llego, poner nombre a lo que siento, comprender, respirar y elegir.</p><a class="emotion-cta emotion-cta-soft" href="${esc(emotionUrl(d))}">Abrir pausa del día →</a></div></div></section>`; }
  function educatorBlock(d){ return `<div class="challenge"><div class="challenge-item"><div class="num">1</div><p><strong>Tiempo sugerido:</strong> 3 a 5 minutos.</p></div><div class="challenge-item"><div class="num">2</div><p><strong>Pregunta disparadora:</strong> ¿Dónde se nota hoy, en nuestro curso, que hace falta ${esc((d.l||'mirar').toLowerCase())}?</p></div><div class="challenge-item"><div class="num">3</div><p><strong>Gesto salesiano:</strong> abrir, si hay tiempo, el gesto de Don Bosco y vincularlo con la vida del curso.</p></div><div class="challenge-item"><div class="num">4</div><p><strong>Cierre:</strong> elegir una acción sencilla y concreta para vivir durante la jornada.</p></div></div>`; }
  function noteBox(d,note){ return `<div class="note-area"><textarea id="noteText" placeholder="Escribí aquí una frase, compromiso o eco personal…">${esc(note)}</textarea><div class="counter" id="noteCounter"></div><button class="btn primary" data-action="saveNote" type="button">Guardar compromiso</button>${note?`<p class="saved-note">${esc(note)}</p>`:''}</div>`; }
  function renderDay(){
    const d=D[state.cur]; if(!d) return renderDays(); state.month=d.month; setTop(d.day === 31 && d.month==='agosto' ? 'Cierre de agosto' : `${d.day} de ${d.month}`, d.l || monthLabel(d.month));
    const fav=favSet().has(d.id), done=doneSet().has(d.id), notes=notesObj(), note=notes[d.id]||'';
    const open={eco: state.mode!=='rapido', msg: state.mode!=='rapido', inv:true, or: state.mode!=='aula', edu: state.mode==='aula', note: state.mode==='personal'};
    app.innerHTML = `<section class="hero db-day"><img src="${esc(d.img)}" alt="${esc(d.t)}" loading="eager"><div class="hero-content"><span class="date">${esc(d.f)}</span><h2>${esc(d.t)}</h2><div class="day-meta-line">${d.subtitle?`<span class="pill">${esc(d.subtitle)}</span>`:''}<span class="badge">${d.month==='agosto'?'🌟':'🌱'} ${esc(d.l)}</span>${d.eje?`<span class="pill">${esc(d.eje)}</span>`:''}</div><div class="quick-panel mode-panel"><button class="btn mode-hero ${state.mode==='rapido'?'active':''}" data-mode="rapido" type="button">🔥 Rápido</button><button class="btn mode-hero ${state.mode==='aula'?'active':''}" data-mode="aula" type="button">🎒 Aula</button><button class="btn mode-hero ${state.mode==='personal'?'active':''}" data-mode="personal" type="button">🌱 Personal</button><button class="btn" data-action="share" type="button">📲 Compartir</button></div></div></section>
      <section class="card"><div class="progress-wrap"><div class="progress-top"><span>Día ${dayNumber(d)} de ${D.length}</span><span>${progressPct()}% del recorrido</span></div><div class="progress"><span style="width:${progressPct()}%"></span></div></div><div class="toolbar"><button class="tool-btn ${fav?'active':''}" data-action="fav" type="button">${fav?'⭐ Guardado':'☆ Guardar'}</button><button class="tool-btn ${done?'done':''}" data-action="done" type="button">${done?'✅ Vivido':'✔️ Marcar vivido'}</button><button class="tool-btn" data-action="copy" type="button">📋 Copiar</button><a class="tool-btn tool-link" href="${esc(emotionUrl(d))}">💓 Corazón</a><button class="tool-btn" data-action="classroom" type="button">🎒 Aula</button><a class="tool-btn tool-link" href="${esc(emotionUrl(d))}">💓 Corazón</a></div></section>
      ${state.mode === 'rapido' ? quickModeCard(d) : ''}
      <section class="day-flow-card"><div class="day-flow-head"><span class="pill">🧭 Ruta del día</span><small>Recorré la jornada en este orden</small></div><div class="day-flow-chips"><button class="flow-chip" data-jump="evangelio" type="button">📖 Evangelio</button><button class="flow-chip" data-jump="eco" type="button">💬 Magnifica</button><button class="flow-chip" data-jump="mensaje" type="button">🌱 Mensaje</button><button class="flow-chip flow-star" data-jump="donbosco" type="button">🌟 Don Bosco</button><a class="flow-chip flow-heart" href="${esc(emotionUrl(d))}">💓 Corazón</a><button class="flow-chip" data-jump="desafio" type="button">✅ Gesto</button><button class="flow-chip" data-jump="oracion" type="button">🙏 Oración</button></div></section>
      <section id="evangelio" class="verse"><blockquote>${esc(d.ev)}</blockquote><cite>${esc(d.r)}</cite></section>
      ${section('eco','💬','Eco de Magnifica Humanitas', nl(d.ec), open.eco)}
      ${section('mensaje','🌱','Mensaje para la mañana', (d.m||[]).map(p=>`<p>${esc(p)}</p>`).join(''), open.msg)}
      ${section('donbosco','🌟','Un gesto de Don Bosco', donBoscoBody(d), false)}
      ${emotionLinkCard(d)}
      ${section('desafio','✅','Hagan lo que Él les diga', `<div class="challenge">${(d.inv||[]).map((v,i)=>`<div class="challenge-item"><div class="num">${i+1}</div><p>${esc(v)}</p></div>`).join('')}</div>`, open.inv)}
      ${section('oracion','🙏','Oración final', nl(d.or), open.or)}
      ${section('educadores','🎒','Para trabajar en el aula', educatorBlock(d), open.edu)}
      ${section('nota','🌱','Mi compromiso personal', noteBox(d,note), open.note)}
      <div class="row-actions" style="margin:1rem 0"><button class="btn soft" data-action="prev" ${state.cur===0?'disabled':''} type="button">← Anterior</button><button class="btn primary" data-action="next" ${state.cur===D.length-1?'disabled':''} type="button">Siguiente →</button></div>`;
    updateCounter();
  }
  function renderFavorites(){ setTop('Favoritos','Guardados'); const fav=favSet(), done=doneSet(); const items=D.filter(d=>fav.has(d.id)); app.innerHTML=`<section class="card"><h2>Favoritos</h2><p>Estos son los Buenos Días que marcaste para volver a leer o compartir.</p></section><section class="day-list">${items.length?items.map(d=>dayCard(d,done,fav)).join(''):`<div class="empty"><span class="emoji">⭐</span>Todavía no guardaste favoritos.</div>`}</section>`; }
  function renderNotes(){ setTop('Notas','Compromisos'); const notes=notesObj(); const keys=Object.keys(notes).filter(k=>notes[k]&&notes[k].trim()).sort(); app.innerHTML=`<section class="card"><h2>Mis compromisos</h2><p>Lo que se escribe queda guardado solo en este dispositivo.</p></section><section class="grid">${keys.length?keys.map(k=>noteCard(k,notes[k])).join(''):`<div class="empty"><span class="emoji">📝</span>Todavía no hay compromisos guardados.</div>`}</section>`; }
  function noteCard(k,text){ const d=D.find(x=>x.id===k); return `<article class="card"><span class="pill">${esc(d?.f||'')}</span><h3>${esc(d?.t||'')}</h3><p class="saved-note">${esc(text)}</p><button class="btn soft" data-day-id="${esc(k)}" type="button">Abrir día</button></article>`; }
  function renderClassroom(){ const d=D[state.cur]; setTop('Modo aula', d.l); app.innerHTML=`<section class="classroom"><img src="${esc(d.img)}" alt="${esc(d.t)}"><div class="classroom-content"><span class="date">${esc(d.f)}</span><h2>${esc(d.t)}</h2><blockquote>${esc(d.ev)} <small>(${esc(d.r)})</small></blockquote><p class="big-word">${d.month==='agosto'?'🌟':'🌱'} ${esc(d.l)}</p><p class="intent"><strong>Gesto de hoy:</strong> ${esc(d.inv?.[0] || '')}</p><div class="row-actions"><button class="btn light" data-route="day" type="button">Volver al día</button><button class="btn ghost" data-action="copy" type="button">Copiar</button></div></div></section>`; }
  function render(){ if(state.route==='home') return renderHome(); if(state.route==='today') return go('day',{cur:pickToday()}); if(state.route==='days') return renderDays(); if(state.route==='day') return renderDay(); if(state.route==='favorites') return renderFavorites(); if(state.route==='notes') return renderNotes(); if(state.route==='classroom') return renderClassroom(); renderHome(); }
  function updateCounter(){ const ta=document.getElementById('noteText'), c=document.getElementById('noteCounter'); if(ta&&c) c.textContent=`${ta.value.trim().length} caracteres`; }
  function scrollToSection(id){ const el=document.getElementById(id); if(!el) return; const offset=(document.getElementById('topbar')?.offsetHeight||72)+14; const y=el.getBoundingClientRect().top+window.scrollY-offset; window.scrollTo({top:Math.max(0,y),behavior:'smooth'}); }
  document.addEventListener('click', async (e)=>{
    const monthBtn=e.target.closest('[data-month]'); if(monthBtn){ state.month=monthBtn.dataset.month; state.week='todas'; if(monthBtn.dataset.route){ go(monthBtn.dataset.route); } else renderDays(); return; }
    const routeBtn=e.target.closest('[data-route]'); if(routeBtn){ go(routeBtn.dataset.route); return; }
    const modeBtn=e.target.closest('[data-mode]'); if(modeBtn){ state.mode=modeBtn.dataset.mode; localStorage.setItem(LS.mode,state.mode); toast(`Modo ${modeBtn.innerText.split('\n')[0].trim()} activado`); render(); return; }
    const weekBtn=e.target.closest('[data-week]'); if(weekBtn){ state.week=weekBtn.dataset.week; renderDays(); return; }
    const dayBtn=e.target.closest('[data-day-id]'); if(dayBtn){ const idx=findDayById(dayBtn.dataset.dayId); if(idx>=0) go('day',{cur:idx}); return; }
    const jump=e.target.closest('[data-jump]'); if(jump){ scrollToSection(jump.dataset.jump); return; }
    const action=e.target.closest('[data-action]')?.dataset.action; if(!action) return;
    if(action==='showInstall'){ showInstallModal(true); return; } if(action==='installNow'){ await installNow(); return; } if(action==='closeInstall'){ closeInstallModal(true); return; } if(action==='neverInstall'){ setInstallSeen('never'); closeInstallModal(false); toast('No volveré a mostrar el aviso'); return; }
    const d=D[state.cur];
    if(action==='openEmotion'){ window.location.assign(emotionUrl(d)); return; }
    if(action==='classroom'){ go('classroom'); return; }
    if(action==='prev'){ if(state.cur>0) go('day',{cur:state.cur-1}); return; }
    if(action==='next'){ if(state.cur<D.length-1) go('day',{cur:state.cur+1}); return; }
    if(action==='fav'){ const s=favSet(); s.has(d.id)?s.delete(d.id):s.add(d.id); writeList(LS.fav,s); toast(s.has(d.id)?'Guardado en favoritos':'Quitado de favoritos'); renderDay(); return; }
    if(action==='done'){ const s=doneSet(); s.has(d.id)?s.delete(d.id):s.add(d.id); writeList(LS.done,s); toast(s.has(d.id)?'Marcado como vivido':'Marca quitada'); renderDay(); return; }
    if(action==='saveNote'){ const notes=notesObj(); notes[d.id]=document.getElementById('noteText')?.value.trim()||''; writeNotes(notes); toast('Compromiso guardado'); renderDay(); return; }
    if(action==='copy'){ try{ await navigator.clipboard.writeText(dayShareText(d)); toast('Texto copiado'); } catch { toast('No pude copiar automáticamente'); } return; }
    if(action==='share'){ const text=dayShareText(d); if(navigator.share){ try{ await navigator.share({title:`APP Don Bosco 2026 · ${d.f}`, text}); } catch{} } else { try{ await navigator.clipboard.writeText(text); toast('Texto copiado para compartir'); } catch { toast('Compartir no disponible'); } } return; }
  });
  app.addEventListener('input', e=>{ if(e.target.id==='searchInput'){ state.q=e.target.value; applyDayFilters(); } if(e.target.id==='noteText') updateCounter(); });
  backBtn.addEventListener('click',()=>{ if(state.route==='day'||state.route==='classroom') go('days'); else if(['favorites','notes','days'].includes(state.route)) go('home'); else go('home'); });
  themeBtn.addEventListener('click',()=>setTheme(document.documentElement.dataset.theme==='dark'?'light':'dark'));
  document.querySelectorAll('.nav-item').forEach(b=>b.addEventListener('click',()=>go(b.dataset.route)));
  window.addEventListener('beforeinstallprompt', e=>{ e.preventDefault(); deferredInstallPrompt=e; refreshInstallButton(); });
  window.addEventListener('appinstalled',()=>{ deferredInstallPrompt=null; setInstallSeen('installed'); closeInstallModal(false); toast('App instalada en la pantalla de inicio'); refreshInstallButton(); });
  if('serviceWorker' in navigator){ window.addEventListener('load',()=>navigator.serviceWorker.register('service-worker.js', {updateViaCache:'none'}).catch(()=>{})); }
  render(); setTimeout(()=>showInstallModal(false),900); if('serviceWorker' in navigator){navigator.serviceWorker.getRegistrations().then(rs=>rs.forEach(r=>r.unregister())).catch(()=>{});} if(window.caches){caches.keys().then(keys=>keys.forEach(k=>caches.delete(k))).catch(()=>{});}
})();

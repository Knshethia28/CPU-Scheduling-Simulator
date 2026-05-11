/**
 * main.js — Final orchestrator. All 14 features wired.
 */
document.addEventListener('DOMContentLoaded', () => {

  /* ── Clock ── */
  const clockEl = document.getElementById('live-clock');
  (function tick(){ clockEl.textContent=new Date().toTimeString().slice(0,8); setTimeout(tick,1000); })();

  /* ── Algorithm metadata ── */
  const ALGO_META = {
    fcfs:       { name:'First Come First Serve',            desc:'Processes execute in arrival order. Simple and fair, but long jobs can delay short ones — the convoy effect.',           type:'Non-preemptive', complexity:'O(n log n)' },
    sjf:        { name:'Shortest Job First',                desc:'Picks the arrived process with the smallest burst time. Optimal average WT but requires burst knowledge. Long jobs can starve.',  type:'Non-preemptive', complexity:'O(n log n)' },
    srtf:       { name:'Shortest Remaining Time First',     desc:'Preemptive SJF. A new arrival preempts the CPU if its burst is shorter than the current remaining time. Optimal WT, high CS overhead.',  type:'Preemptive', complexity:'O(n²)' },
    rr:         { name:'Round Robin',                       desc:'Each process gets a fixed time quantum in circular order. No starvation; performance depends heavily on quantum size.',   type:'Preemptive',     complexity:'O(n)'      },
    priorityNP: { name:'Priority Scheduling',               desc:'Highest-priority (lowest number) ready process runs to completion. Deterministic. Lower-priority processes may starve.',  type:'Non-preemptive', complexity:'O(n log n)' },
  };

  /* ── DOM ── */
  const algoPills    = document.querySelectorAll('.algo-pill');
  const quantumPanel = document.getElementById('quantum-panel');
  const agingPanel   = document.getElementById('aging-panel');
  const processTable = document.getElementById('process-table');

  /* ── Activate pill ── */
  function activatePill(pill) {
    algoPills.forEach(p => p.classList.remove('active'));
    pill.classList.add('active');

    const algo      = pill.dataset.algo;
    const needsQ    = pill.dataset.requiresQuantum  === 'true';
    const needsPrio = pill.dataset.requiresPriority === 'true';
    const needsAging= algo === 'priorityP';

    quantumPanel.style.display = needsQ    ? 'flex' : 'none';
    const qaCard = document.getElementById('rr-qa-card');
    if (qaCard) qaCard.style.display = (algo === 'rr') ? 'block' : 'none';
    if (agingPanel) agingPanel.style.display = needsAging ? 'flex' : 'none';

    needsPrio ? processTable.classList.remove('priority-hidden')
              : processTable.classList.add('priority-hidden');

    const badge = document.getElementById('gantt-algo-badge');
    if (badge) badge.textContent = pill.querySelector('.pill-abbr').textContent;

    const meta = ALGO_META[algo];
    if (meta) {
      document.getElementById('info-name').textContent       = meta.name;
      document.getElementById('info-desc').textContent       = meta.desc;
      document.getElementById('info-type').textContent       = meta.type;
      document.getElementById('info-complexity').textContent = meta.complexity;
    }
  }

  algoPills.forEach(p => p.addEventListener('click', () => activatePill(p)));

  /* ── Init ── */
  UI.init(3);
  activatePill(document.querySelector('.algo-pill.active'));
  TraceLog.clear();
  StateTimeline.clear();
  Comparison.clear();

  /* ── Buttons ── */
  document.getElementById('btn-add-row').addEventListener('click', () => UI.addRow());
  document.getElementById('btn-sample').addEventListener('click',  () => UI.loadSample(UI.activeAlgo()));
  document.getElementById('btn-clear').addEventListener('click',   () => UI.clearAll());

  document.getElementById('btn-reset').addEventListener('click', () => {
    activatePill(document.querySelector('[data-algo="fcfs"]'));
    const qi = document.getElementById('time-quantum');
    if (qi) qi.value = 2;
    document.getElementById('quantum-error').textContent = '';
    UI.clearAll();
    hideResults();
    setDot('idle');
    TraceLog.clear();
    StateTimeline.clear();
    Comparison.clear();
    RRQuantumCompare.clear();
  });

  /* Quantum live validation */
  const qInput = document.getElementById('time-quantum');
  const qError = document.getElementById('quantum-error');
  qInput.addEventListener('input', () => {
    if (!UI.requiresQuantum()) return;
    const err = Validation.quantum(qInput.value);
    qError.textContent = err || '';
    qInput.classList.toggle('error', !!err);
  });

  /* Gantt zoom slider */
  const zoomSlider = document.getElementById('gantt-zoom');
  if (zoomSlider) {
    zoomSlider.addEventListener('input', () => {
      GanttChart.setZoom(parseInt(zoomSlider.value));
      document.getElementById('zoom-label').textContent = `${zoomSlider.value}px/u`;
      if (_lastResult) GanttChart.render(_lastResult);
    });
  }

  /* Export buttons */
  document.getElementById('btn-export-csv')?.addEventListener('click', () => {
    if (_lastResult) ExportReport.downloadCSV(_lastResult);
  });
  document.getElementById('btn-export-txt')?.addEventListener('click', () => {
    if (_lastResult) ExportReport.downloadTXT(_lastResult);
  });

  /* Compare all toggle */
  document.getElementById('btn-compare-all')?.addEventListener('click', runComparisonMode);

  /* RR Quantum Analysis */
  document.getElementById('btn-rr-qa')?.addEventListener('click', runQuantumAnalysis);

  /* ── Run simulation ── */
  let _lastResult = null;

  document.getElementById('btn-simulate').addEventListener('click', runSimulation);

  function runSimulation() {
    const { valid, processes, quantum, options } = UI.collectAndValidate();
    if (!valid) return;

    const algo = UI.activeAlgo();
    UI.setRunLoading(true);
    setDot('running');

    setTimeout(() => {
      try {
        const result = Scheduler.run(algo, processes, quantum, options);
        _lastResult  = result;

        GanttChart.render(result);
        Charts.render(result);
        renderMetrics(result);
        renderResultsTable(result);
        renderFormulaPanel(result);
        TraceLog.render(result.trace, result.processes);
        StateTimeline.render(result);
        detectStarvation(result);

        showResults();
        setDot('done');
      } catch (err) {
        console.error('[Scheduler]', err);
        setDot('idle');
      } finally {
        UI.setRunLoading(false);
      }
    }, 50);
  }

  function runComparisonMode() {
    const { valid, processes, quantum, options } = UI.collectAndValidate();
    if (!valid) return;

    const btn = document.getElementById('btn-compare-all');
    if (btn) { btn.disabled=true; btn.innerHTML='<span class="spinner-border spinner-border-sm me-2"></span>Running…'; }

    /* Run each algorithm in its own tick to avoid blocking the browser */
    const algos = ['fcfs','sjf','srtf','rr','priorityNP'];
    const allResults = {};
    let idx = 0;

    function runNext() {
      if (idx >= algos.length) {
        // All done — render
        try {
          Comparison.render(allResults);
          const sec = document.getElementById('results-section');
          sec.style.display = 'block';
          const cmpTab = document.querySelector('[data-bs-target="#tab-compare"]');
          if (cmpTab) cmpTab.click();
          setTimeout(() => sec.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
        } finally {
          if (btn) { btn.disabled=false; btn.innerHTML='<i class="bi bi-grid-3x3 me-1"></i>Compare All'; }
        }
        return;
      }
      const algo = algos[idx++];
      setTimeout(() => {
        try {
          allResults[algo] = Scheduler.run(algo, processes, quantum||2, options);
        } catch(e) { console.warn('Compare skip', algo, e.message); }
        runNext();
      }, 0);
    }

    setTimeout(runNext, 50); // Start after UI paint
  }

  /* ── RR Quantum Analysis ── */
  function runQuantumAnalysis() {
    const { valid, processes, options } = UI.collectAndValidate();
    if (!valid) return;

    const errEl = document.getElementById('rr-qa-error');
    const input = document.getElementById('rr-qa-quantums');
    const raw   = (input?.value || '').trim();

    if (!raw) {
      if (errEl) errEl.textContent = 'Enter at least 2 quantum values, e.g. 1, 2, 4';
      return;
    }

    const quantums = raw.split(/[,\s]+/).map(s => parseInt(s, 10)).filter(n => !isNaN(n) && n > 0 && n <= 99);
    if (quantums.length < 2) {
      if (errEl) errEl.textContent = 'Need at least 2 valid quantum values (1–99).';
      return;
    }
    if (errEl) errEl.textContent = '';

    const btn  = document.getElementById('btn-rr-qa');
    const cont = btn?.querySelector('.btn-run-content');
    const load = btn?.querySelector('.btn-run-loading');
    if (btn)  btn.disabled = true;
    if (cont) cont.classList.add('d-none');
    if (load) load.classList.remove('d-none');

    setTimeout(() => {
      try {
        RRQuantumCompare.render(processes, quantums, options);
        const card = document.getElementById('rr-qa-card');
        if (card) setTimeout(() => card.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
      } catch (err) {
        console.error('[RR QA]', err);
        if (errEl) errEl.textContent = 'Analysis failed — check console.';
      } finally {
        if (btn)  btn.disabled = false;
        if (cont) cont.classList.remove('d-none');
        if (load) load.classList.add('d-none');
      }
    }, 50);
  }

  /* ── Results show/hide ── */
  function showResults() {
    const sec = document.getElementById('results-section');
    sec.style.display = 'block';
    sec.classList.remove('anim-in'); void sec.offsetWidth; sec.classList.add('anim-in');
    setTimeout(() => sec.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
  }

  function hideResults() {
    const sec = document.getElementById('results-section');
    if (sec) sec.style.display = 'none';
  }

  /* ── Status dot ── */
  function setDot(state) {
    const d = document.getElementById('status-dot');
    if (!d) return;
    d.className = 'status-dot' + (state!=='idle'?` ${state}`:'');
    d.title = state.charAt(0).toUpperCase()+state.slice(1);
  }

  /* ── Stats bar ── */
  function renderMetrics(result) {
    const pill = document.querySelector('.algo-pill.active');
    _setAnim('stat-algo-name',    pill?pill.querySelector('.pill-abbr').textContent:'—');
    _setAnim('metric-awt',        UTILS.fmt(result.avgWT));
    _setAnim('metric-atat',       UTILS.fmt(result.avgTAT));
    _setAnim('metric-art',        UTILS.fmt(result.avgRT));
    _setAnim('metric-cpu',        UTILS.fmt(result.cpuUtil));
    _setAnim('metric-throughput', UTILS.fmt(result.throughput));
  }

  function _setAnim(id, val) {
    const el = document.getElementById(id);
    if (!el) return;
    el.textContent = val;
    el.classList.remove('stat-pop'); void el.offsetWidth; el.classList.add('stat-pop');
  }

  /* ── Results table ── */
  function renderResultsTable(result) {
    const tbody = document.getElementById('results-tbody');
    const tfoot = document.getElementById('results-tfoot');
    if (!tbody||!tfoot) return;
    const sp = UI.requiresPriority();

    tbody.innerHTML = result.processes.map((p,i) => `
      <tr class="result-row-${i%10}" style="animation-delay:${i*40}ms">
        <td><span class="res-pid">${UTILS.esc(p.pid)}</span></td>
        <td>${p.arrivalTime}</td><td>${p.burstTime}</td>
        <td class="priority-col">${sp?p.priority:'<span class="na">—</span>'}</td>
        <td>${p.completionTime}</td>
        <td class="wt-cell">${p.waitingTime}</td>
        <td class="tat-cell">${p.turnaroundTime}</td>
        <td class="rt-cell">${p.responseTime}</td>
      </tr>`).join('');

    tfoot.innerHTML = `
      <tr class="avg-row">
        <td colspan="5" class="avg-label"><i class="bi bi-calculator me-1"></i>Averages</td>
        <td class="wt-cell avg-val">${UTILS.fmt(result.avgWT)}</td>
        <td class="tat-cell avg-val">${UTILS.fmt(result.avgTAT)}</td>
        <td class="rt-cell avg-val">${UTILS.fmt(result.avgRT)}</td>
      </tr>`;

    const rt = document.getElementById('results-table');
    if (rt) { sp ? rt.classList.remove('priority-hidden') : rt.classList.add('priority-hidden'); }
  }

  /* ── Formula panel ── */
  function renderFormulaPanel(result) {
    const el = document.getElementById('formula-values');
    if (!el) return;
    const p = result.processes[0];
    if (!p) return;
    el.innerHTML = `
      <div class="formula-row">
        <span class="formula-expr">TAT = CT − AT</span>
        <span class="formula-example">e.g. ${p.pid}: ${p.completionTime} − ${p.arrivalTime} = <strong>${p.turnaroundTime}</strong></span>
      </div>
      <div class="formula-row">
        <span class="formula-expr">WT = TAT − BT</span>
        <span class="formula-example">e.g. ${p.pid}: ${p.turnaroundTime} − ${p.burstTime} = <strong>${p.waitingTime}</strong></span>
      </div>
      <div class="formula-row">
        <span class="formula-expr">RT = First CPU − AT</span>
        <span class="formula-example">e.g. ${p.pid}: ${p.responseTime + p.arrivalTime} − ${p.arrivalTime} = <strong>${p.responseTime}</strong></span>
      </div>
      <div class="formula-row">
        <span class="formula-expr">CPU Util = (Total − Idle) / Total × 100</span>
        <span class="formula-example">${result.totalTime} − ${result.idleTime} / ${result.totalTime} × 100 = <strong>${result.cpuUtil}%</strong></span>
      </div>`;
  }

  /* ── Starvation detection ── */
  function detectStarvation(result) {
    const banner = document.getElementById('starvation-banner');
    const list   = document.getElementById('starvation-list');
    if (!banner||!list) return;

    if (result.starved.length) {
      list.textContent = result.starved.join(', ');
      banner.style.display = 'flex';
      banner.classList.remove('anim-in'); void banner.offsetWidth; banner.classList.add('anim-in');
    } else {
      banner.style.display = 'none';
    }
  }

});

/* ═══════════════════════════════════════════
   PREMIUM VISUAL EFFECTS
═══════════════════════════════════════════ */
(function () {
  'use strict';

  /* ── 1. FLOATING PARTICLES (circuit-board feel) ── */
  const canvas = document.getElementById('particles-canvas');
  if (canvas) {
    const ctx = canvas.getContext('2d');
    let w, h;
    const particles = [];
    const PARTICLE_COUNT = 40;
    const CONNECT_DIST = 120;

    function resize() {
      w = canvas.width = window.innerWidth;
      h = canvas.height = window.innerHeight;
    }
    resize();
    window.addEventListener('resize', resize);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      particles.push({
        x: Math.random() * w,
        y: Math.random() * h,
        vx: (Math.random() - 0.5) * 0.3,
        vy: (Math.random() - 0.5) * 0.3,
        r: Math.random() * 1.5 + 0.5,
        color: Math.random() > 0.5 ? '0,212,180' : '79,142,247',
      });
    }

    function drawParticles() {
      ctx.clearRect(0, 0, w, h);
      for (let i = 0; i < particles.length; i++) {
        for (let j = i + 1; j < particles.length; j++) {
          const dx = particles[i].x - particles[j].x;
          const dy = particles[i].y - particles[j].y;
          const dist = Math.sqrt(dx * dx + dy * dy);
          if (dist < CONNECT_DIST) {
            const alpha = (1 - dist / CONNECT_DIST) * 0.15;
            ctx.beginPath();
            ctx.strokeStyle = `rgba(0,212,180,${alpha})`;
            ctx.lineWidth = 0.5;
            ctx.moveTo(particles[i].x, particles[i].y);
            ctx.lineTo(particles[j].x, particles[j].y);
            ctx.stroke();
          }
        }
      }
      particles.forEach(p => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${p.color},0.5)`;
        ctx.fill();
        p.x += p.vx; p.y += p.vy;
        if (p.x < 0) p.x = w; if (p.x > w) p.x = 0;
        if (p.y < 0) p.y = h; if (p.y > h) p.y = 0;
      });
      requestAnimationFrame(drawParticles);
    }
    drawParticles();
  }

  /* ── 2. KEYBOARD SHORTCUTS ── */
  document.addEventListener('keydown', (e) => {
    if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    const key = e.key.toLowerCase();
    if (key === 'r' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); document.getElementById('btn-reset')?.click(); }
    if (key === 'c' && !e.ctrlKey && !e.metaKey) { e.preventDefault(); document.getElementById('btn-compare-all')?.click(); }
    if ((key === 'enter' || key === ' ') && document.activeElement === document.body) {
      const btn = document.getElementById('btn-simulate');
      if (btn && !btn.disabled) { e.preventDefault(); btn.click(); }
    }
    if (['1','2','3','4','5'].includes(key) && !e.ctrlKey) {
      const pills = document.querySelectorAll('.algo-pill');
      if (pills[parseInt(key) - 1]) { e.preventDefault(); pills[parseInt(key) - 1].click(); }
    }
  });

  /* ── 3. SCROLL REVEAL ── */
  const revealElements = document.querySelectorAll('.app-card, .stats-bar');
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1 });
  revealElements.forEach(el => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(16px)';
    el.style.transition = 'opacity 0.5s ease, transform 0.5s ease';
    revealObserver.observe(el);
  });

  /* ── 4. STAT COUNTER PULSE ── */
  document.querySelectorAll('.stat-value').forEach(el => {
    new MutationObserver((mutations) => {
      mutations.forEach(m => {
        const t = m.target.nodeType === 3 ? m.target.parentElement : m.target;
        if (!t?.classList?.contains('stat-value')) return;
        t.style.transition = 'transform 0.3s cubic-bezier(0.34,1.56,0.64,1)';
        t.style.transform = 'scale(1.15)';
        setTimeout(() => { t.style.transform = 'scale(1)'; }, 300);
      });
    }).observe(el, { childList: true, characterData: true, subtree: true });
  });

  /* ── 5. ALGO PILL SHORTCUT TOOLTIPS ── */
  document.querySelectorAll('.algo-pill').forEach((pill, i) => {
    pill.setAttribute('title', `Press ${i + 1} to select`);
  });

  /* ── 6. HEADER TYPING EFFECT ── */
  const subtitle = document.querySelector('.app-subtitle');
  if (subtitle) {
    const fullText = subtitle.textContent;
    subtitle.textContent = '';
    subtitle.style.borderRight = '2px solid var(--accent)';
    subtitle.style.paddingRight = '2px';
    let charIdx = 0;
    const typeInterval = setInterval(() => {
      if (charIdx < fullText.length) { subtitle.textContent += fullText[charIdx++]; }
      else { clearInterval(typeInterval); setTimeout(() => { subtitle.style.borderRight = 'none'; }, 1500); }
    }, 30);
  }

})();
/**
 * gantt.js — Gantt chart renderer with Gantt zoom slider support.
 */
const GanttChart = (() => {

  let _pxPerUnit = 48;   // controlled by zoom slider
  const MIN_W = 38, BLOCK_H = 48, MAX_TICKS = 30;

  function bw(dur) { return Math.max(MIN_W, dur * _pxPerUnit); }

  function buildLegend(processes) {
    const d = document.createElement('div');
    d.className = 'gantt-legend';
    d.innerHTML = `<span class="gl-item"><span class="gl-dot gl-dot-idle"></span><span class="gl-label">CPU Idle</span></span>
      <span class="gl-item"><span class="gl-dot gl-dot-cs"></span><span class="gl-label">Context Switch</span></span>`;
    processes.forEach(p => {
      const c = UTILS.colorFor(p.colorIndex);
      d.innerHTML += `<span class="gl-item"><span class="gl-dot" style="background:${UTILS.esc(c)}"></span><span class="gl-label">${UTILS.esc(p.pid)}</span></span>`;
    });
    return d;
  }

  function buildTrack(timeline) {
    const track = document.createElement('div');
    track.className = 'gantt-track';

    timeline.forEach(b => {
      const dur  = b.end - b.start;
      const w    = bw(dur);
      const idle = b.pid === 'idle';
      const cs   = b.pid === 'cs';
      const color = (idle || cs) ? null : UTILS.colorFor(b.colorIndex);
      const mc   = Math.max(1, Math.floor(w / 9));

      const el = document.createElement('div');
      el.className = idle ? 'gantt-block gantt-idle' : cs ? 'gantt-block gantt-cs' : 'gantt-block';
      el.style.width  = `${w}px`;
      el.style.height = `${BLOCK_H}px`;
      el.title = idle ? `CPU Idle · t${b.start}→${b.end} (${dur}u)`
                : cs  ? `Context Switch · t${b.start}→${b.end} (${dur}u)`
                      : `${b.pid} · t${b.start}→${b.end} (${dur}u)`;

      if (!idle && !cs) {
        el.style.background = color;
        el.style.boxShadow  = `inset 0 1px 0 rgba(255,255,255,.25), 0 1px 3px rgba(0,0,0,.25)`;
      }

      el.innerHTML = `<span class="gb-pid">${idle?'—':cs?'CS':UTILS.esc(_trunc(b.pid,mc))}</span>
        ${w >= 54 ? `<span class="gb-dur">${dur}u</span>` : ''}`;

      // Staggered entrance animation
      el.style.animationDelay = `${timeline.indexOf(b) * 25}ms`;
      el.classList.add('gantt-block-enter');

      track.appendChild(el);
    });
    return track;
  }

  function buildRuler(timeline) {
    const ruler = document.createElement('div');
    ruler.className = 'gantt-ruler';
    const step = timeline.length > MAX_TICKS ? Math.ceil(timeline.length / MAX_TICKS) : 1;
    const lastEnd = timeline.length ? timeline[timeline.length-1].end : 0;

    timeline.forEach((b, i) => {
      const w = bw(b.end - b.start);
      const isLast = i === timeline.length - 1;
      const cell = document.createElement('div');
      cell.className = 'gantt-tick-cell';
      cell.style.width = `${w}px`;
      const show = i % step === 0;
      cell.innerHTML = show
        ? `<span class="tick-mark"></span><span class="tick-label">${b.start}</span>`
        : `<span class="tick-mark tick-mark-minor"></span>`;
      if (isLast) cell.innerHTML += `<span class="tick-end"><span class="tick-mark"></span><span class="tick-label">${lastEnd}</span></span>`;
      ruler.appendChild(cell);
    });
    return ruler;
  }

  function buildSummary(result) {
    const d = document.createElement('div');
    d.className = 'gantt-summary';
    const busy = result.cpuUtil;
    const idle = (100 - busy).toFixed(1);
    d.innerHTML = `
      <div class="gantt-util-bar-wrap" title="CPU utilisation: ${busy}%">
        <div class="gantt-util-bar" style="width:0%"></div>
      </div>
      <div class="gantt-summary-labels">
        <span class="gsl-item"><span class="gsl-dot" style="background:var(--accent)"></span>CPU Active ${busy}%</span>
        <span class="gsl-item"><span class="gsl-dot gsl-dot-idle"></span>Idle ${idle}%</span>
        <span class="gsl-item gsl-total">Total: <strong>${result.totalTime}</strong> units · ${result.processes.length} processes</span>
        ${result.starved.length ? `<span class="gsl-item gsl-warn"><i class="bi bi-exclamation-triangle-fill me-1"></i>Starvation: ${result.starved.join(', ')}</span>` : ''}
      </div>`;
    // Animate util bar after paint
    setTimeout(() => {
      const bar = d.querySelector('.gantt-util-bar');
      if (bar) bar.style.width = `${busy}%`;
    }, 100);
    return d;
  }

  function _trunc(s, n) { return s.length > n ? s.slice(0,n-1)+'…' : s; }

  function setZoom(px) {
    _pxPerUnit = Math.max(16, Math.min(96, px));
  }

  function render(result) {
    const container = document.getElementById('gantt-container');
    if (!container) return;
    container.innerHTML = '';

    if (!result.timeline || !result.timeline.length) {
      container.innerHTML = '<p class="gantt-empty">No timeline data.</p>';
      return;
    }

    const badge = document.getElementById('gantt-algo-badge');
    if (badge) {
      const pill = document.querySelector('.algo-pill.active');
      badge.textContent = pill ? pill.querySelector('.pill-abbr').textContent : result.algo;
    }

    container.appendChild(buildLegend(result.processes));

    const wrap = document.createElement('div');
    wrap.className = 'gantt-track-wrap';
    wrap.appendChild(buildTrack(result.timeline));
    wrap.appendChild(buildRuler(result.timeline));
    container.appendChild(wrap);
    container.appendChild(buildSummary(result));

    container.classList.remove('anim-in');
    void container.offsetWidth;
    container.classList.add('anim-in');
  }

  return { render, setZoom };
})();

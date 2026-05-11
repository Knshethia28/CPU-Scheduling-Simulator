/**
 * traceLog.js
 * Renders the algorithm decision trace log panel.
 * Each trace entry has: { time, type, pid?, msg }
 * Types: info | idle | arrive | schedule | preempt | complete | cs | age
 */
const TraceLog = (() => {

  const TYPE_META = {
    info:     { icon:'bi-info-circle',    cls:'trace-info'     },
    idle:     { icon:'bi-pause-circle',   cls:'trace-idle'     },
    arrive:   { icon:'bi-box-arrow-in-right', cls:'trace-arrive' },
    schedule: { icon:'bi-play-fill',      cls:'trace-schedule' },
    preempt:  { icon:'bi-arrow-repeat',   cls:'trace-preempt'  },
    complete: { icon:'bi-check-circle-fill', cls:'trace-complete' },
    cs:       { icon:'bi-shuffle',        cls:'trace-cs'       },
    age:      { icon:'bi-stars',          cls:'trace-age'      },
  };

  function render(trace, processes) {
    const container = document.getElementById('trace-log-body');
    if (!container) return;

    if (!trace || !trace.length) {
      container.innerHTML = '<div class="trace-empty">No trace data available.</div>';
      return;
    }

    // Build pid→color map
    const colorMap = {};
    processes.forEach(p => { colorMap[p.pid] = UTILS.colorFor(p.colorIndex); });

    container.innerHTML = trace.map((entry, i) => {
      const meta = TYPE_META[entry.type] || TYPE_META.info;
      const pidDot = entry.pid
        ? `<span class="trace-pid-dot" style="background:${UTILS.esc(colorMap[entry.pid]||'#888')}"></span>`
        : '';
      return `
        <div class="trace-entry trace-entry--${entry.type}" style="animation-delay:${i*18}ms">
          <span class="trace-time">t=${entry.time}</span>
          <span class="trace-icon ${meta.cls}"><i class="bi ${meta.icon}"></i></span>
          ${pidDot}
          <span class="trace-msg">${UTILS.esc(entry.msg)}</span>
        </div>`;
    }).join('');

    // Auto-scroll to bottom
    container.scrollTop = container.scrollHeight;
  }

  function clear() {
    const container = document.getElementById('trace-log-body');
    if (container) container.innerHTML = '<div class="trace-empty">Run a simulation to see the decision trace.</div>';
  }

  return { render, clear };
})();

/**
 * stateTimeline.js
 * Process State Timeline — shows each process's state (waiting/running/done)
 * as horizontal swimlanes below the Gantt chart.
 * States: waiting (grey) | running (colour) | done (faded) | not-arrived (empty)
 */
const StateTimeline = (() => {

  const H_LANE = 24;   // px height per process lane
  const PX_PER = 20;   // px per time unit (smaller than Gantt — overview scale)
  const MIN_PX = 8;

  function laneW(duration) { return Math.max(MIN_PX, duration * PX_PER); }

  function render(result) {
    const container = document.getElementById('state-timeline-body');
    if (!container) return;
    container.innerHTML = '';

    const { processes, timeline, totalTime } = result;

    // Build per-process intervals
    const stateMap = {}; // pid → [{type, start, end}]
    processes.forEach(p => {
      stateMap[p.pid] = [];
      // Before arrival: not-arrived
      if (p.arrivalTime > 0) {
        stateMap[p.pid].push({ type:'nonarrived', start:0, end:p.arrivalTime });
      }
      // After completion: done
    });

    // Walk timeline, fill in running and waiting intervals per process
    let t = 0;
    timeline.forEach(block => {
      if (block.start > t) t = block.start;
      processes.forEach(p => {
        if (block.pid === p.pid) {
          // This process is running during [block.start, block.end]
          // Fill waiting gap if any
          const arr = stateMap[p.pid];
          const last = arr[arr.length - 1];
          const arrStart = p.arrivalTime;
          if (last) {
            if (last.end < block.start && block.start >= arrStart) {
              arr.push({ type:'waiting', start:last.end, end:block.start });
            }
          } else if (block.start > arrStart) {
            arr.push({ type:'waiting', start:arrStart, end:block.start });
          }
          arr.push({ type:'running', start:block.start, end:block.end });
        }
      });
    });

    // Fill remaining waiting → done
    processes.forEach(p => {
      const arr = stateMap[p.pid];
      const last = arr[arr.length - 1];
      if (last && last.end < p.completionTime) {
        arr.push({ type:'waiting', start:last.end, end:p.completionTime });
      }
      arr.push({ type:'done', start:p.completionTime, end:totalTime });
    });

    // Render
    const wrap = document.createElement('div');
    wrap.className = 'stl-wrap';
    wrap.style.minWidth = `${totalTime * PX_PER + 120}px`;

    processes.forEach(p => {
      const color = UTILS.colorFor(p.colorIndex);
      const row = document.createElement('div');
      row.className = 'stl-row';

      // Label
      const label = document.createElement('div');
      label.className = 'stl-label';
      label.innerHTML = `<span class="stl-pid-dot" style="background:${UTILS.esc(color)}"></span>${UTILS.esc(p.pid)}`;
      row.appendChild(label);

      // Segments
      const track = document.createElement('div');
      track.className = 'stl-track';

      stateMap[p.pid].forEach((seg, idx) => {
        const w = laneW(seg.end - seg.start);
        const el = document.createElement('div');
        el.className = `stl-seg stl-seg--${seg.type}`;
        el.style.width = `${w}px`;
        el.style.height = `${H_LANE}px`;
        el.style.animationDelay = `${idx * 30}ms`;
        if (seg.type === 'running') {
          el.style.background = color;
          el.style.boxShadow = `0 0 6px ${color}55`;
        }
        el.title = `${p.pid}: ${seg.type} t${seg.start}→${seg.end}`;
        track.appendChild(el);
      });

      row.appendChild(track);
      wrap.appendChild(row);
    });

    // Time axis
    const axis = document.createElement('div');
    axis.className = 'stl-axis';
    axis.style.paddingLeft = '88px';
    for (let t = 0; t <= totalTime; t += Math.max(1, Math.floor(totalTime / 15))) {
      const tick = document.createElement('span');
      tick.className = 'stl-tick';
      tick.style.left = `${t * PX_PER}px`;
      tick.textContent = t;
      axis.appendChild(tick);
    }
    // Always show last tick
    const lastTick = document.createElement('span');
    lastTick.className = 'stl-tick';
    lastTick.style.left = `${totalTime * PX_PER}px`;
    lastTick.textContent = totalTime;
    axis.appendChild(lastTick);

    container.appendChild(wrap);
    container.appendChild(axis);
  }

  function clear() {
    const el = document.getElementById('state-timeline-body');
    if (el) el.innerHTML = '<div class="stl-empty">Run a simulation to see process state transitions.</div>';
  }

  return { render, clear };
})();

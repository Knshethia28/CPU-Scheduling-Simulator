/**
 * comparison.js — Algorithm Comparison Mode.
 *
 * Table: ranked metrics, best value starred.
 *
 * Chart: Grouped Line / Profile chart.
 *   X-axis  = 5 algorithms (FCFS, SJF, SRTF, RR, Priority NP)
 *   Y-axis  = time units
 *   Lines   = one per metric (Avg WT · Avg TAT · Avg RT)
 *   Line colour = fixed per metric (matching individual chart palette)
 *   Dot colour  = per-algorithm Gantt colour (same as Gantt blocks)
 *
 *   Reading: a line dipping low at an algorithm = that metric is good there.
 *   Crossovers reveal trade-offs between metrics across algorithms.
 */
const Comparison = (() => {
  let _chart = null;

  const ALGO_LABELS = {
    fcfs:'FCFS', sjf:'SJF', srtf:'SRTF', rr:'RR', priorityNP:'Priority NP',
  };

  /* Fixed per-metric line colours — mirrors charts.js */
  const LINE = {
    wt:  { color:'#4f8ef7', bg:'rgba(79,142,247,0.06)',  label:'Avg Waiting Time'    },
    tat: { color:'#00d4b4', bg:'rgba(0,212,180,0.06)',   label:'Avg Turnaround Time' },
    rt:  { color:'#f59e0b', bg:'rgba(245,158,11,0.06)',  label:'Avg Response Time'   },
  };

  /* Per-algorithm Gantt palette — dot colours on each line */
  const ALGO_DOT_COLORS = {
    fcfs:       '#00d4b4',
    sjf:        '#4f8ef7',
    srtf:       '#f59e0b',
    rr:         '#ec4899',
    priorityNP: '#8b5cf6',
  };

  /* Border colours for the table badges */
  const ALGO_BADGE_COLORS = {
    fcfs:       '#00d4b4',
    sjf:        '#4f8ef7',
    srtf:       '#f59e0b',
    rr:         '#ec4899',
    priorityNP: '#8b5cf6',
  };

  /* ── Table ── */
  function _renderTable(all) {
    const tbody = document.getElementById('comparison-tbody');
    if (!tbody) return;
    const algos = Object.keys(all);
    const minWT  = Math.min(...algos.map(a => all[a].avgWT));
    const minTAT = Math.min(...algos.map(a => all[a].avgTAT));
    const minRT  = Math.min(...algos.map(a => all[a].avgRT));
    const maxCPU = Math.max(...algos.map(a => all[a].cpuUtil));
    const maxTP  = Math.max(...algos.map(a => all[a].throughput));

    tbody.innerHTML = algos.map((algo, i) => {
      const r  = all[algo];
      const bc = ALGO_BADGE_COLORS[algo] || '#8896b0';
      const star = (v, best) => v === best ? '<span class="best-star">★</span>' : '';
      return `<tr class="cmp-row" style="animation-delay:${i * 55}ms">
        <td><span class="cmp-algo-badge" style="border-color:${bc};color:${bc}">${ALGO_LABELS[algo]||algo}</span></td>
        <td class="${r.avgWT    === minWT  ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(r.avgWT)}</span>${star(r.avgWT, minWT)}</td>
        <td class="${r.avgTAT   === minTAT ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(r.avgTAT)}</span>${star(r.avgTAT, minTAT)}</td>
        <td class="${r.avgRT    === minRT  ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(r.avgRT)}</span>${star(r.avgRT, minRT)}</td>
        <td class="${r.cpuUtil  === maxCPU ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(r.cpuUtil)}%</span>${star(r.cpuUtil, maxCPU)}</td>
        <td class="${r.throughput=== maxTP  ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(r.throughput)}</span>${star(r.throughput, maxTP)}</td>
        <td>${r.starved.length
          ? `<span class="cmp-starved">${r.starved.join(', ')}</span>`
          : '<span class="cmp-ok">None</span>'}</td>
      </tr>`;
    }).join('');
  }

  /* ── Chart ── */
  function _renderChart(all) {
    if (_chart) { _chart.destroy(); _chart = null; }
    const canvas = document.getElementById('chart-comparison');
    if (!canvas) return;

    const algos      = Object.keys(all);
    const algoLabels = algos.map(a => ALGO_LABELS[a] || a);

    /* Per-dot colours — one colour per algorithm, applied to every line's dots */
    const dotColors = algos.map(a => ALGO_DOT_COLORS[a] || '#8896b0');

    /* Build the three datasets */
    const datasets = [
      {
        label:               LINE.wt.label,
        data:                algos.map(a => all[a].avgWT),
        borderColor:         LINE.wt.color,
        backgroundColor:     LINE.wt.bg,
        pointBackgroundColor:dotColors,
        pointBorderColor:    dotColors,
        pointRadius:         7,
        pointHoverRadius:    9,
        pointBorderWidth:    2,
        borderWidth:         2,
        tension:             0.35,
        fill:                true,
      },
      {
        label:               LINE.tat.label,
        data:                algos.map(a => all[a].avgTAT),
        borderColor:         LINE.tat.color,
        backgroundColor:     LINE.tat.bg,
        pointBackgroundColor:dotColors,
        pointBorderColor:    dotColors,
        pointRadius:         7,
        pointHoverRadius:    9,
        pointBorderWidth:    2,
        borderWidth:         2,
        tension:             0.35,
        fill:                true,
      },
      {
        label:               LINE.rt.label,
        data:                algos.map(a => all[a].avgRT),
        borderColor:         LINE.rt.color,
        backgroundColor:     LINE.rt.bg,
        pointBackgroundColor:dotColors,
        pointBorderColor:    dotColors,
        pointRadius:         7,
        pointHoverRadius:    9,
        pointBorderWidth:    2,
        borderWidth:         2,
        tension:             0.35,
        fill:                false,
        borderDash:          [6, 3],
      },
    ];

    /* Plugin: algo-name labels directly on the dots of the TAT line */
    const algoLabelPlugin = {
      id: 'algoLabels',
      afterDatasetsDraw(chart) {
        const { ctx, scales:{ x, y } } = chart;
        const tatDs = chart.data.datasets[1]; // TAT line
        algos.forEach((algo, i) => {
          const xp = x.getPixelForValue(i);
          const yp = y.getPixelForValue(tatDs.data[i]);
          const dc = dotColors[i];
          ctx.save();
          ctx.font = `500 10px 'DM Sans',sans-serif`;
          ctx.fillStyle = dc;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'bottom';
          ctx.fillText(ALGO_LABELS[algo] || algo, xp, yp - 12);
          ctx.restore();
        });
      },
    };

    _chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      plugins: [algoLabelPlugin],
      data: { labels: algoLabels, datasets },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        interaction:         { mode:'index', intersect:false },
        layout:              { padding:{ top:32, right:16, bottom:0, left:0 } },
        scales: {
          x: {
            grid:   { color:'rgba(255,255,255,0.05)', tickLength:0 },
            border: { display:false },
            ticks: {
              color: '#c8d4e8',
              font:  { family:"'JetBrains Mono',monospace", size:11, weight:'500' },
              maxRotation: 0,
            },
          },
          y: {
            beginAtZero: true,
            grid:   { color:'rgba(255,255,255,0.05)', tickLength:0 },
            border: { display:false },
            ticks: {
              color:        '#4b5675',
              font:         { family:"'JetBrains Mono',monospace", size:9 },
              precision:    0,
              maxTicksLimit:7,
              padding:      8,
            },
            title: {
              display: true,
              text:    'Time units  (lower = better)',
              color:   '#4b5675',
              font:    { family:"'DM Sans',sans-serif", size:9 },
              padding: { bottom:6 },
            },
          },
        },
        plugins: {
          legend: {
            position: 'bottom', align:'start',
            labels: {
              color:           '#8896b0',
              font:            { family:"'DM Sans',sans-serif", size:10 },
              boxWidth:        28,
              boxHeight:       3,
              borderRadius:    2,
              useBorderRadius: true,
              padding:         16,
            },
          },
          tooltip: {
            backgroundColor: '#0f1724',
            borderColor:     'rgba(255,255,255,0.08)',
            borderWidth:      1,
            titleColor:      '#e2e8f4',
            bodyColor:       '#8896b0',
            padding:          12,
            cornerRadius:     7,
            titleFont: { family:"'JetBrains Mono',monospace", size:12, weight:'500' },
            bodyFont:  { family:"'DM Sans',sans-serif", size:10 },
            callbacks: {
              /* Title = algorithm name + its Gantt dot colour swatch */
              title: items => {
                const algo = algos[items[0].dataIndex];
                return `${ALGO_LABELS[algo] || algo}`;
              },
              label: item => {
                const icons = ['  WT:', ' TAT:', '  RT:'];
                return `${icons[item.datasetIndex]}  ${item.raw} units`;
              },
              afterBody: items => {
                const algo = algos[items[0].dataIndex];
                const r    = all[algo];
                return [
                  '',
                  `  CPU Util:   ${UTILS.fmt(r.cpuUtil)}%`,
                  `  Throughput: ${UTILS.fmt(r.throughput)} P/u`,
                  r.starved.length ? `  ⚠ Starvation: ${r.starved.join(', ')}` : '  ✓ No starvation',
                ];
              },
            },
          },
          /* Disable the built-in algoLabels plugin key — we registered it inline */
          algoLabels: {},
        },
        animation: {
          duration: 750,
          easing:   'easeOutQuart',
          delay:    (ac) => ac.dataIndex * 80,
        },
      },
    });
  }

  /* ── Public ── */
  function render(allResults) {
    _renderTable(allResults);
    _renderChart(allResults);
  }

  function clear() {
    const tb = document.getElementById('comparison-tbody');
    if (tb) tb.innerHTML = '<tr><td colspan="7" class="cmp-empty">Click <strong>Compare All</strong> to run all algorithms on the same process set.</td></tr>';
    if (_chart) { _chart.destroy(); _chart = null; }
  }

  return { render, clear };
})();
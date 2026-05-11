/**
 * rrQuantumCompare.js — Round Robin Time-Quantum Comparative Analysis
 *
 * Runs the RR algorithm for each user-supplied quantum on the same process set,
 * then renders:
 *   1. Comparison table (best values starred)
 *   2. Dual-axis line chart (WT/TAT/RT on left, CS count on right)
 *   3. Auto-generated textual insights
 */
const RRQuantumCompare = (() => {
  let _chart = null;

  /* ── Verdict badges ── */
  function _verdict(q, result, minBurst, maxBurst, bestQ) {
    if (q >= maxBurst) return { cls: 'rr-qa-badge-warn',  icon: '\u26a0', text: 'Too large \u2014 no preemption (like FCFS)' };
    if (q < minBurst && result.csCount > result.processes.length * 2)
      return { cls: 'rr-qa-badge-bad', icon: '\u26a0', text: 'Too small \u2014 high CS overhead' };
    if (q === bestQ)  return { cls: 'rr-qa-badge-best', icon: '\u2713', text: 'Best avg waiting time' };
    return { cls: 'rr-qa-badge-ok', icon: '\u2714', text: 'Balanced' };
  }

  /* ── Table ── */
  function _renderTable(rows, bestQ) {
    const tbody = document.getElementById('rr-qa-tbody');
    if (!tbody) return;

    const minWT  = Math.min(...rows.map(r => r.result.avgWT));
    const minTAT = Math.min(...rows.map(r => r.result.avgTAT));
    const minRT  = Math.min(...rows.map(r => r.result.avgRT));
    const minCS  = Math.min(...rows.map(r => r.result.csCount));
    const minTL  = Math.min(...rows.map(r => r.result.totalTime));
    const star = (v, best) => v === best ? '<span class="best-star">\u2605</span>' : '';

    tbody.innerHTML = rows.map((r, i) => {
      const res = r.result;
      const v = r.verdict;
      return `<tr class="cmp-row" style="animation-delay:${i * 55}ms">
        <td><span class="cmp-algo-badge" style="border-color:#ec4899;color:#ec4899">Q = ${r.q}</span></td>
        <td class="${res.avgWT === minWT ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(res.avgWT)}</span>${star(res.avgWT, minWT)}</td>
        <td class="${res.avgTAT === minTAT ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(res.avgTAT)}</span>${star(res.avgTAT, minTAT)}</td>
        <td class="${res.avgRT === minRT ? 'cmp-best' : ''}"><span class="cmp-val">${UTILS.fmt(res.avgRT)}</span>${star(res.avgRT, minRT)}</td>
        <td class="${res.csCount === minCS ? 'cmp-best' : ''}"><span class="cmp-val">${res.csCount}</span>${star(res.csCount, minCS)}</td>
        <td class="${res.totalTime === minTL ? 'cmp-best' : ''}"><span class="cmp-val">${res.totalTime}u</span>${star(res.totalTime, minTL)}</td>
        <td><span class="rr-qa-badge ${v.cls}">${v.icon} ${v.text}</span></td>
      </tr>`;
    }).join('');
  }

  /* ── Chart (dual Y-axis) ── */
  function _renderChart(rows) {
    if (_chart) { _chart.destroy(); _chart = null; }
    const canvas = document.getElementById('chart-rr-qa');
    if (!canvas) return;

    const labels = rows.map(r => `Q=${r.q}`);

    const datasets = [
      {
        label:           'Avg Waiting Time',
        data:            rows.map(r => r.result.avgWT),
        borderColor:     '#4f8ef7',
        backgroundColor: 'rgba(79,142,247,0.06)',
        pointBackgroundColor: '#4f8ef7',
        pointBorderColor:     '#4f8ef7',
        pointRadius:     6, pointHoverRadius: 8, pointBorderWidth: 2,
        borderWidth:     2, tension: 0.35, fill: true,
        yAxisID:         'y',
      },
      {
        label:           'Avg Turnaround Time',
        data:            rows.map(r => r.result.avgTAT),
        borderColor:     '#00d4b4',
        backgroundColor: 'rgba(0,212,180,0.06)',
        pointBackgroundColor: '#00d4b4',
        pointBorderColor:     '#00d4b4',
        pointRadius:     6, pointHoverRadius: 8, pointBorderWidth: 2,
        borderWidth:     2, tension: 0.35, fill: true,
        yAxisID:         'y',
      },
      {
        label:           'Avg Response Time',
        data:            rows.map(r => r.result.avgRT),
        borderColor:     '#f59e0b',
        backgroundColor: 'rgba(245,158,11,0.06)',
        pointBackgroundColor: '#f59e0b',
        pointBorderColor:     '#f59e0b',
        pointRadius:     6, pointHoverRadius: 8, pointBorderWidth: 2,
        borderWidth:     2, tension: 0.35, fill: false,
        borderDash:      [6, 3],
        yAxisID:         'y',
      },
      {
        label:           'Context Switches',
        data:            rows.map(r => r.result.csCount),
        borderColor:     '#ec4899',
        backgroundColor: 'rgba(236,72,153,0.06)',
        pointBackgroundColor: '#ec4899',
        pointBorderColor:     '#ec4899',
        pointRadius:     6, pointHoverRadius: 8, pointBorderWidth: 2,
        borderWidth:     2, tension: 0.35, fill: false,
        borderDash:      [3, 3],
        yAxisID:         'y1',
      },
    ];

    _chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: { labels, datasets },
      options: {
        responsive:          true,
        maintainAspectRatio: false,
        interaction:         { mode:'index', intersect:false },
        layout:              { padding:{ top:24, right:16, bottom:0, left:0 } },
        scales: {
          x: {
            grid:   { color:'rgba(255,255,255,0.05)', tickLength:0 },
            border: { display:false },
            ticks:  { color:'#c8d4e8', font:{ family:"'JetBrains Mono',monospace", size:11, weight:'500' }, maxRotation:0 },
          },
          y: {
            position:    'left',
            beginAtZero: true,
            grid:   { color:'rgba(255,255,255,0.05)', tickLength:0 },
            border: { display:false },
            ticks:  { color:'#4b5675', font:{ family:"'JetBrains Mono',monospace", size:9 }, precision:0, maxTicksLimit:7, padding:8 },
            title:  { display:true, text:'Time units (lower = better)', color:'#4b5675', font:{ family:"'DM Sans',sans-serif", size:9 }, padding:{ bottom:6 } },
          },
          y1: {
            position:    'right',
            beginAtZero: true,
            grid:   { drawOnChartArea:false },
            border: { display:false },
            ticks:  { color:'#ec4899', font:{ family:"'JetBrains Mono',monospace", size:9 }, precision:0, maxTicksLimit:7, padding:8 },
            title:  { display:true, text:'Context Switches', color:'#ec4899', font:{ family:"'DM Sans',sans-serif", size:9 }, padding:{ bottom:6 } },
          },
        },
        plugins: {
          legend: {
            position:'bottom', align:'start',
            labels: { color:'#8896b0', font:{ family:"'DM Sans',sans-serif", size:10 }, boxWidth:28, boxHeight:3, borderRadius:2, useBorderRadius:true, padding:16 },
          },
          tooltip: {
            backgroundColor:'#0f1724', borderColor:'rgba(255,255,255,0.08)', borderWidth:1,
            titleColor:'#e2e8f4', bodyColor:'#8896b0', padding:12, cornerRadius:7,
            titleFont:{ family:"'JetBrains Mono',monospace", size:12, weight:'500' },
            bodyFont: { family:"'DM Sans',sans-serif", size:10 },
            callbacks: {
              label: item => {
                const suffix = item.datasetIndex === 3 ? '' : ' units';
                return `  ${item.dataset.label}: ${item.raw}${suffix}`;
              },
            },
          },
        },
        animation: { duration:750, easing:'easeOutQuart', delay:(ac) => ac.dataIndex * 80 },
      },
    });
  }

  /* ── Insights ── */
  function _renderInsights(rows, minBurst, maxBurst, totalBurst) {
    const el = document.getElementById('rr-qa-insights');
    if (!el) return;

    const insights = [];

    // Find best WT quantum
    const bestWTRow = rows.reduce((a, b) => a.result.avgWT <= b.result.avgWT ? a : b);
    insights.push({
      icon: '\ud83c\udfaf',
      cls:  'rr-qa-insight-best',
      text: `<strong>Optimal quantum = ${bestWTRow.q}</strong> \u2014 produces the lowest average waiting time (${UTILS.fmt(bestWTRow.result.avgWT)} units) with ${bestWTRow.result.csCount} context switches.`
    });

    // Analyze each quantum
    rows.forEach(r => {
      const q = r.q, res = r.result;

      if (q >= maxBurst) {
        insights.push({
          icon: '\u26a0\ufe0f',
          cls:  'rr-qa-insight-warn',
          text: `<strong>Q=${q}</strong> \u2265 largest burst time (${maxBurst}u). Every process finishes in one slice \u2014 <em>behaves identically to FCFS</em>. No preemption occurs (${res.csCount} context switch${res.csCount !== 1 ? 'es' : ''}).`
        });
      } else if (q < minBurst && res.csCount > res.processes.length) {
        insights.push({
          icon: '\u26a1',
          cls:  'rr-qa-insight-bad',
          text: `<strong>Q=${q}</strong> &lt; smallest burst time (${minBurst}u). Causes <em>excessive context switching</em> (${res.csCount} switches). Every process is preempted on each cycle, increasing overhead significantly.`
        });
      }
    });

    // Compare extremes
    if (rows.length >= 2) {
      const first = rows[0], last = rows[rows.length - 1];
      const wtDiff = Math.abs(first.result.avgWT - last.result.avgWT);
      const csDiff = Math.abs(first.result.csCount - last.result.csCount);
      if (wtDiff > 0 || csDiff > 0) {
        insights.push({
          icon: '\ud83d\udcca',
          cls:  'rr-qa-insight-info',
          text: `From Q=${first.q} to Q=${last.q}: avg WT changes by <strong>${UTILS.fmt(wtDiff)}</strong> units, context switches change by <strong>${csDiff}</strong>. Smaller quantums give better response time but cost more in context switching.`
        });
      }
    }

    // General guidance
    insights.push({
      icon: '\ud83d\udca1',
      cls:  'rr-qa-insight-info',
      text: `<strong>Rule of thumb:</strong> an ideal quantum should be larger than ~80% of process burst times to minimize context switches, but small enough to keep response time acceptable. For this data, burst times range from <strong>${minBurst}u</strong> to <strong>${maxBurst}u</strong> (total CPU work = ${totalBurst}u).`
    });

    el.innerHTML = insights.map(ins =>
      `<div class="rr-qa-insight ${ins.cls}">
        <span class="rr-qa-insight-icon">${ins.icon}</span>
        <span class="rr-qa-insight-text">${ins.text}</span>
      </div>`
    ).join('');
  }

  /* ── Public API ── */
  function render(processes, quantums, options) {
    const minBurst   = Math.min(...processes.map(p => p.burstTime));
    const maxBurst   = Math.max(...processes.map(p => p.burstTime));
    const totalBurst = processes.reduce((s, p) => s + p.burstTime, 0);

    // Sort quantums ascending
    const sorted = [...new Set(quantums)].sort((a, b) => a - b);

    // Run RR for each quantum
    const rows = sorted.map(q => {
      const result = Scheduler.run('rr', processes, q, options);
      const verdict = _verdict(q, result, minBurst, maxBurst,
        null /* computed below */);
      return { q, result, verdict };
    });

    // Find best WT quantum and re-compute verdicts
    const bestQ = rows.reduce((a, b) => a.result.avgWT <= b.result.avgWT ? a : b).q;
    rows.forEach(r => { r.verdict = _verdict(r.q, r.result, minBurst, maxBurst, bestQ); });

    _renderTable(rows, bestQ);
    _renderChart(rows);
    _renderInsights(rows, minBurst, maxBurst, totalBurst);

    document.getElementById('rr-qa-results').style.display = 'block';
  }

  function clear() {
    const tbody = document.getElementById('rr-qa-tbody');
    if (tbody) tbody.innerHTML = '';
    const el = document.getElementById('rr-qa-insights');
    if (el) el.innerHTML = '';
    const res = document.getElementById('rr-qa-results');
    if (res) res.style.display = 'none';
    if (_chart) { _chart.destroy(); _chart = null; }
  }

  return { render, clear };
})();

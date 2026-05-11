/**
 * charts.js — Line chart with Gantt-matching process colours.
 * X-axis = Process IDs, three lines = WT / TAT / RT.
 * Line colours match UTILS.PROCESS_COLORS (same palette as Gantt blocks).
 */
const Charts = (() => {
  let _chart = null;

  const PALETTE = [
    '#00d4b4','#4f8ef7','#f59e0b','#ec4899',
    '#8b5cf6','#10b981','#f97316','#06b6d4','#e11d48','#84cc16',
  ];

  // Fixed line colours — one per metric, taken from the Gantt palette
  const LINE = {
    wt:  { color: '#4f8ef7', bg: 'rgba(79,142,247,0.08)'   },  // blue  — Waiting
    tat: { color: '#00d4b4', bg: 'rgba(0,212,180,0.08)'    },  // teal  — Turnaround
    rt:  { color: '#f59e0b', bg: 'rgba(245,158,11,0.08)'   },  // amber — Response
  };

  const avgPlugin = {
    id: 'avgLines',
    afterDraw(chart) {
      const meta = chart.options.plugins.avgLines;
      if (!meta) return;
      const { ctx: cx, chartArea:{ left, right }, scales:{ y } } = chart;
      [
        { val:meta.avgWT,  color:LINE.wt.color,  label:'avg WT'  },
        { val:meta.avgTAT, color:LINE.tat.color, label:'avg TAT' },
        { val:meta.avgRT,  color:LINE.rt.color,  label:'avg RT'  },
      ].forEach(({ val, color, label }) => {
        if (val == null) return;
        const yp = y.getPixelForValue(val);
        cx.save();
        cx.setLineDash([5, 4]);
        cx.strokeStyle = color + '88';
        cx.lineWidth = 1;
        cx.beginPath(); cx.moveTo(left, yp); cx.lineTo(right, yp); cx.stroke();
        cx.fillStyle = color + 'cc';
        cx.font = `9px 'JetBrains Mono',monospace`;
        cx.textAlign = 'right'; cx.textBaseline = 'bottom';
        cx.fillText(`${label}: ${val}`, right - 4, yp - 3);
        cx.restore();
      });
    },
  };
  Chart.register(avgPlugin);

  function render(result) {
    if (_chart) { _chart.destroy(); _chart = null; }
    Chart.defaults.font.family = "'DM Sans',sans-serif";
    Chart.defaults.color = '#8896b0';

    const canvas = document.getElementById('chart-compare');
    if (!canvas) return;

    const labels = result.processes.map(p => p.pid);

    // Point colours per process (match Gantt)
    const ptColors = result.processes.map(p => PALETTE[p.colorIndex % PALETTE.length]);

    _chart = new Chart(canvas.getContext('2d'), {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Waiting Time (WT)',
            data: result.processes.map(p => p.waitingTime),
            borderColor: LINE.wt.color,
            backgroundColor: LINE.wt.bg,
            pointBackgroundColor: ptColors,
            pointBorderColor:     ptColors,
            pointRadius: 6,
            pointHoverRadius: 8,
            borderWidth: 2,
            tension: 0.35,
            fill: true,
          },
          {
            label: 'Turnaround Time (TAT)',
            data: result.processes.map(p => p.turnaroundTime),
            borderColor: LINE.tat.color,
            backgroundColor: LINE.tat.bg,
            pointBackgroundColor: ptColors,
            pointBorderColor:     ptColors,
            pointRadius: 6,
            pointHoverRadius: 8,
            borderWidth: 2,
            tension: 0.35,
            fill: true,
          },
          {
            label: 'Response Time (RT)',
            data: result.processes.map(p => p.responseTime),
            borderColor: LINE.rt.color,
            backgroundColor: LINE.rt.bg,
            pointBackgroundColor: ptColors,
            pointBorderColor:     ptColors,
            pointRadius: 6,
            pointHoverRadius: 8,
            borderWidth: 2,
            tension: 0.35,
            fill: false,
            borderDash: [6, 3],
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        layout: { padding: { top: 28, right: 14, bottom: 0, left: 0 } },
        scales: {
          x: {
            grid: { color: 'rgba(255,255,255,0.05)', tickLength: 0 },
            border: { display: false },
            ticks: {
              color: '#c8d4e8',
              font: { family: "'JetBrains Mono',monospace", size: 11, weight: '500' },
              maxRotation: 0,
            },
          },
          y: {
            beginAtZero: true,
            grid: { color: 'rgba(255,255,255,0.05)', tickLength: 0 },
            border: { display: false },
            ticks: {
              color: '#4b5675',
              font: { family: "'JetBrains Mono',monospace", size: 9 },
              precision: 0,
              maxTicksLimit: 7,
              padding: 8,
            },
          },
        },
        plugins: {
          legend: {
            position: 'bottom', align: 'start',
            labels: {
              color: '#8896b0',
              font: { family: "'DM Sans',sans-serif", size: 10 },
              boxWidth: 24, boxHeight: 3,
              borderRadius: 2, useBorderRadius: true,
              padding: 16,
              usePointStyle: false,
            },
          },
          tooltip: {
            backgroundColor: '#0f1724',
            borderColor: 'rgba(255,255,255,0.08)',
            borderWidth: 1,
            titleColor: '#e2e8f4', bodyColor: '#8896b0',
            padding: 11, cornerRadius: 7,
            titleFont: { family: "'JetBrains Mono',monospace", size: 12, weight: '500' },
            bodyFont: { family: "'DM Sans',sans-serif", size: 10 },
            callbacks: {
              title: items => `Process  ${items[0].label}`,
              label: item  => `  ${item.dataset.label}: ${item.raw} units`,
              afterBody: items => {
                const p = result.processes[items[0].dataIndex];
                return ['', `  BT=${p.burstTime}  ·  AT=${p.arrivalTime}  ·  CT=${p.completionTime}`];
              },
            },
          },
          avgLines: { avgWT: result.avgWT, avgTAT: result.avgTAT, avgRT: result.avgRT },
        },
        animation: {
          duration: 700,
          easing: 'easeOutQuart',
          delay: (ac) => ac.dataIndex * 60,
        },
      },
    });
  }

  return { render };
})();
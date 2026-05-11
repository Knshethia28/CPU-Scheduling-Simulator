/**
 * exportReport.js — #14 Export as CSV / plain text report.
 * No third-party dependency. Generates two formats:
 *   · CSV  — process metrics table, importable into Excel/Sheets
 *   · TXT  — human-readable summary with ASCII Gantt
 */
const ExportReport = (() => {

  function _download(content, filename, mime) {
    const blob = new Blob([content], { type: mime });
    const url  = URL.createObjectURL(blob);
    const a    = document.createElement('a');
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  }

  function downloadCSV(result) {
    const algo = result.algo.toUpperCase();
    const rows = [
      ['CPU Scheduling Simulator — Export'],
      [`Algorithm: ${algo}`, `Date: ${new Date().toLocaleString()}`],
      [],
      ['Process','Arrival','Burst','Priority','Completion','Waiting','Turnaround','Response'],
      ...result.processes.map(p => [
        p.pid, p.arrivalTime, p.burstTime, p.priority ?? '—',
        p.completionTime, p.waitingTime, p.turnaroundTime, p.responseTime,
      ]),
      [],
      ['','','','','','Avg WT', 'Avg TAT', 'Avg RT'],
      ['','','','','', result.avgWT, result.avgTAT, result.avgRT],
      [],
      ['CPU Utilization', `${result.cpuUtil}%`],
      ['Throughput', `${result.throughput} proc/unit`],
      ['Total Span', `${result.totalTime} units`],
      ['Idle Time', `${result.idleTime} units`],
      result.starved.length ? ['Starvation Warning', result.starved.join(', ')] : [],
    ].filter(r => r.length);

    const csv = rows.map(r => r.map(c => `"${c}"`).join(',')).join('\n');
    _download(csv, `cpu_schedule_${algo}_${Date.now()}.csv`, 'text/csv');
  }

  function downloadTXT(result) {
    const algo = result.algo.toUpperCase();
    const line = '─'.repeat(60);
    const dbl  = '═'.repeat(60);

    // ASCII Gantt (compact)
    let ganttLine = '';
    let timeLine  = '';
    result.timeline.forEach(b => {
      const len  = Math.max(1, b.end - b.start);
      const cell = (b.pid === 'idle' ? '░' : b.pid[0]).padEnd(len, b.pid==='idle'?'░':'─');
      const truncd = cell.length > len ? cell.slice(0, len) : cell.padEnd(len);
      ganttLine += `[${truncd}]`;
      timeLine  += String(b.start).padEnd(len + 2);
    });
    const lastEnd = result.timeline.length ? result.timeline[result.timeline.length-1].end : 0;

    const header = [
      dbl,
      `  CPU SCHEDULING SIMULATOR — ${algo}`,
      `  Generated: ${new Date().toLocaleString()}`,
      dbl,
    ];

    const metrics = [
      '',
      '  SUMMARY METRICS',
      line,
      `  Avg Waiting Time    : ${result.avgWT} units`,
      `  Avg Turnaround Time : ${result.avgTAT} units`,
      `  Avg Response Time   : ${result.avgRT} units`,
      `  CPU Utilization     : ${result.cpuUtil}%`,
      `  Throughput          : ${result.throughput} proc/unit`,
      `  Total Time Span     : ${result.totalTime} units`,
      `  Idle Time           : ${result.idleTime} units`,
      result.starved.length ? `  ⚠ Starvation        : ${result.starved.join(', ')}` : `  ✓ No Starvation Detected`,
    ];

    const table = [
      '',
      '  PROCESS TABLE',
      line,
      '  PID    AT    BT    PR    CT    WT    TAT   RT',
      line,
      ...result.processes.map(p =>
        `  ${String(p.pid).padEnd(6)} ${String(p.arrivalTime).padEnd(5)} ${String(p.burstTime).padEnd(5)} ${String(p.priority??'—').padEnd(5)} ${String(p.completionTime).padEnd(5)} ${String(p.waitingTime).padEnd(5)} ${String(p.turnaroundTime).padEnd(5)} ${String(p.responseTime).padEnd(5)}`
      ),
      line,
      `  ${''.padEnd(6)} ${''.padEnd(5)} ${''.padEnd(5)} ${''.padEnd(5)} ${'Avg'.padEnd(5)} ${String(result.avgWT).padEnd(5)} ${String(result.avgTAT).padEnd(5)} ${result.avgRT}`,
    ];

    const gantt = [
      '',
      '  GANTT CHART (ASCII)',
      line,
      `  ${ganttLine}`,
      `  ${timeLine}${lastEnd}`,
      line,
    ];

    const traceSection = result.trace && result.trace.length ? [
      '',
      '  DECISION TRACE LOG',
      line,
      ...result.trace.map(e => `  [t=${String(e.time).padEnd(3)}] ${e.msg}`),
    ] : [];

    const txt = [...header, ...metrics, ...table, ...gantt, ...traceSection, '', dbl].join('\n');
    _download(txt, `cpu_schedule_${algo}_${Date.now()}.txt`, 'text/plain');
  }

  return { downloadCSV, downloadTXT };
})();

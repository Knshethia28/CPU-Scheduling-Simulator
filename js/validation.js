/**
 * validation.js — pure, DOM-free validators.
 */
const Validation = (() => {

  const int = (v, min, max, label) => {
    const s = String(v).trim();
    if (s === '') return `${label} is required.`;
    const n = Number(s);
    if (!Number.isInteger(n) || n < min) return `${label} must be integer ≥ ${min}.`;
    if (n > max) return `${label} max is ${max}.`;
    return null;
  };

  const pid = v => {
    const s = String(v).trim();
    if (!s) return 'Process ID required.';
    if (s.length > 8) return 'Max 8 characters.';
    if (!/^[A-Za-z0-9_-]+$/.test(s)) return 'Letters, digits, _ or - only.';
    return null;
  };

  const arrivalTime  = v => int(v, UTILS.MIN_ARRIVAL,  UTILS.MAX_ARRIVAL,  'Arrival Time');
  const burstTime    = v => int(v, UTILS.MIN_BURST,    UTILS.MAX_BURST,    'Burst Time');
  const priority     = v => int(v, UTILS.MIN_PRIORITY, UTILS.MAX_PRIORITY, 'Priority');
  const quantum      = v => int(v, UTILS.MIN_QUANTUM,  UTILS.MAX_QUANTUM,  'Time Quantum');
  const csTime       = v => int(v, UTILS.MIN_CS,       UTILS.MAX_CS,       'Context Switch');
  const agingInterval= v => int(v, UTILS.MIN_AGING,    UTILS.MAX_AGING,    'Aging Interval');

  function validateTable(rows, requirePriority) {
    if (!rows.length) return { valid:false, summary:'Add at least one process.', rows:[] };
    if (rows.length > UTILS.MAX_PROCESSES)
      return { valid:false, summary:`Max ${UTILS.MAX_PROCESSES} processes.`, rows:[] };

    const errs = rows.map(r => ({
      pid:         pid(r.pid),
      arrivalTime: arrivalTime(r.arrivalTime),
      burstTime:   burstTime(r.burstTime),
      priority:    requirePriority ? priority(r.priority) : null,
    }));

    const seen = new Map();
    rows.forEach((r, i) => {
      const k = String(r.pid).trim().toUpperCase();
      if (k && seen.has(k)) {
        errs[i].pid = errs[i].pid || 'Duplicate PID.';
        errs[seen.get(k)].pid = errs[seen.get(k)].pid || 'Duplicate PID.';
      } else if (k) seen.set(k, i);
    });

    const bad = errs.some(r => r.pid || r.arrivalTime || r.burstTime || r.priority);
    return { valid:!bad, summary: bad ? 'Fix highlighted errors.' : '', rows:errs };
  }

  return { pid, arrivalTime, burstTime, priority, quantum, csTime, agingInterval, validateTable };
})();

/**
 * utils.js — shared constants, colour palette, helpers.
 */
const UTILS = {
  MAX_PROCESSES : 10,
  MIN_BURST:1, MAX_BURST:999, MIN_ARRIVAL:0, MAX_ARRIVAL:999,
  MIN_PRIORITY:1, MAX_PRIORITY:99, MIN_QUANTUM:1, MAX_QUANTUM:99,
  MIN_CS:0, MAX_CS:5, MIN_AGING:1, MAX_AGING:20,
  STARVATION_RATIO: 2.5,   // WT > avg*ratio → starvation flag

  PROCESS_COLORS: [
    '#00d4b4','#4f8ef7','#f59e0b','#ec4899',
    '#8b5cf6','#10b981','#f97316','#06b6d4',
    '#e11d48','#84cc16',
  ],

  colorFor(i) { return this.PROCESS_COLORS[i % this.PROCESS_COLORS.length]; },

  cloneProcesses(procs) { return procs.map(p => ({ ...p })); },

  fmt(n) {
    if (n === null || n === undefined) return '—';
    return Number.isInteger(n) ? String(n) : n.toFixed(2);
  },

  /** Escape HTML for innerHTML injection */
  esc(s) {
    return String(s)
      .replace(/&/g,'&amp;').replace(/</g,'&lt;')
      .replace(/>/g,'&gt;').replace(/"/g,'&quot;');
  },
};

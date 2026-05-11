/**
 * scheduler.js
 * Shared helpers + dispatcher.
 * buildResult and mergeTimeline are var-declared so they hoist
 * and are available when algorithm function bodies execute at runtime.
 */

var mergeTimeline = function(tl) {
  if (!tl.length) return [];
  const m = [{ ...tl[0] }];
  for (let i = 1; i < tl.length; i++) {
    const last = m[m.length - 1], cur = tl[i];
    if (cur.pid === last.pid) last.end = cur.end;
    else m.push({ ...cur });
  }
  return m;
};

var buildResult = function(resultsMap, timeline, original, trace = []) {
  const processes = original.map(p => resultsMap[p.pid]);
  const n = processes.length;
  const avgWT   = processes.reduce((s,p) => s + p.waitingTime,    0) / n;
  const avgTAT  = processes.reduce((s,p) => s + p.turnaroundTime, 0) / n;
  const avgRT   = processes.reduce((s,p) => s + p.responseTime,   0) / n;

  const totalTime = timeline.length ? timeline[timeline.length - 1].end : 0;
  const idleTime  = timeline.filter(b => b.pid === 'idle').reduce((s,b) => s+(b.end-b.start), 0);
  const csTime2   = timeline.filter(b => b.pid === 'cs').reduce((s,b) => s+(b.end-b.start), 0);
  const cpuUtil   = totalTime > 0 ? +((totalTime-idleTime-csTime2)/totalTime*100).toFixed(2) : 0;
  const throughput= totalTime > 0 ? +(n/totalTime).toFixed(3) : 0;

  /* Starvation detection */
  const starved = processes
    .filter(p => p.waitingTime > avgWT * UTILS.STARVATION_RATIO && avgWT > 0)
    .map(p => p.pid);

  return { processes, timeline, avgWT:+avgWT.toFixed(2), avgTAT:+avgTAT.toFixed(2),
    avgRT:+avgRT.toFixed(2), totalTime, idleTime, cpuUtil, throughput, trace, starved };
};

const Scheduler = (() => {
  const MAP = {
    fcfs:       (p, _q, opts) => scheduleFCFS(p, opts),
    sjf:        (p, _q, opts) => scheduleSJF(p, opts),
    srtf:       (p, _q, opts) => scheduleSRTF(p, opts),
    rr:         (p,  q, opts) => scheduleRR(p, q, opts),
    priorityNP: (p, _q, opts) => schedulePriorityNP(p, opts),
    priorityP:  (p, _q, opts) => schedulePriorityP(p, opts),
    mlq:        (p, _q, opts) => scheduleMLQ(p, opts),
  };

  function run(algo, processes, quantum, options = {}) {
    const fn = MAP[algo];
    if (!fn) throw new Error(`Unknown algorithm: "${algo}"`);
    const cloned = UTILS.cloneProcesses(processes);
    const result = fn(cloned, quantum, options);
    result.algo = algo;
    result.quantum = quantum;
    return result;
  }

  /** Run ALL algorithms on the same process set — for comparison mode */
  function runAll(processes, quantum, options = {}) {
    const algos = ['fcfs','sjf','srtf','rr','priorityNP','priorityP','mlq'];
    const results = {};
    algos.forEach(algo => {
      try { results[algo] = run(algo, processes, quantum, options); }
      catch(e) { console.warn('runAll skip', algo, e); }
    });
    return results;
  }

  return { run, runAll };
})();

/**
 * priorityP.js — Priority Scheduling (Preemptive) with Aging
 * Options: { csTime, agingInterval }
 * Aging: every agingInterval time units of waiting, a process's effective
 * priority is boosted by 1 (priority number decremented) to prevent starvation.
 */
function schedulePriorityP(processes, options = {}) {
  const { csTime = 0, agingInterval = 0 } = options;
  const procs = processes.map((p,i) => ({
    ...p, remaining:p.burstTime, _idx:i,
    effectivePriority:p.priority, lastBoosted:p.arrivalTime,
  }));
  const raw = [], done = {}, trace = [], firstRun = {};
  let time = 0, completed = 0, lastPid = null;
  const n = procs.length;

  trace.push({ time:0, type:'info',
    msg:`Priority Preemptive. CS overhead=${csTime}u. Aging=${agingInterval>0?`every ${agingInterval}u`:'disabled'}.` });

  function applyAging() {
    if (!agingInterval) return;
    procs.forEach(p => {
      if (p.remaining <= 0) return;
      if (p.arrivalTime > time) return;
      const waited = time - p.lastBoosted;
      const boosts = Math.floor(waited / agingInterval);
      if (boosts > 0) {
        const newPrio = Math.max(1, p.effectivePriority - boosts);
        if (newPrio < p.effectivePriority) {
          trace.push({ time, type:'age', pid:p.pid,
            msg:`Aging: ${p.pid} priority ${p.effectivePriority}→${newPrio} (waited ${waited}u).` });
          p.effectivePriority = newPrio;
        }
        p.lastBoosted = time;
      }
    });
  }

  function pick() {
    applyAging();
    const ready = procs.filter(p => p.arrivalTime<=time && p.remaining>0);
    if (!ready.length) return null;
    ready.sort((a,b) => a.effectivePriority-b.effectivePriority || a.arrivalTime-b.arrivalTime || a._idx-b._idx);
    return ready[0];
  }

  while (completed < n) {
    const cur = pick();
    if (!cur) {
      const w = procs.filter(p => p.remaining>0);
      if (!w.length) break;
      const na = Math.min(...w.map(p=>p.arrivalTime));
      trace.push({ time, type:'idle', msg:`CPU idle until t=${na}.` });
      if (na > time) raw.push({ pid:'idle', start:time, end:na, colorIndex:-1 });
      time = na; lastPid = null; continue;
    }

    if (csTime > 0 && lastPid !== null && lastPid !== cur.pid) {
      trace.push({ time, type:'cs', msg:`Context switch: ${lastPid}→${cur.pid} (+${csTime}u).` });
      raw.push({ pid:'cs', start:time, end:time+csTime, colorIndex:-2 });
      time += csTime;
    }

    if (!firstRun[cur.pid]) {
      firstRun[cur.pid] = time;
      trace.push({ time, type:'schedule', pid:cur.pid,
        msg:`${cur.pid} (eff. priority=${cur.effectivePriority}) gets CPU first time.` });
    }

    // Next preempting arrival: lower priority number than current
    const npa = procs
      .filter(p => p.arrivalTime>time && p.remaining>0 && p.priority<cur.effectivePriority)
      .reduce((m,p)=>Math.min(m,p.arrivalTime), Infinity);

    const ru = Math.min(time + cur.remaining, npa);
    const dur = ru - time;
    raw.push({ pid:cur.pid, start:time, end:ru, colorIndex:cur.colorIndex });
    cur.remaining -= dur; time = ru; lastPid = cur.pid;

    if (cur.remaining === 0) {
      done[cur.pid] = time; completed++;
      trace.push({ time, type:'complete', pid:cur.pid,
        msg:`${cur.pid} done. CT=${time}, TAT=${time-cur.arrivalTime}, WT=${time-cur.arrivalTime-cur.burstTime}.` });
    } else {
      const preemptor = procs.find(p=>p.arrivalTime===time && p.remaining===p.burstTime && p.effectivePriority<cur.effectivePriority);
      if (preemptor) {
        trace.push({ time, type:'preempt', pid:cur.pid,
          msg:`${cur.pid} preempted by ${preemptor.pid} (priority ${preemptor.priority} < ${cur.effectivePriority}).` });
      }
    }
  }

  const results = {};
  procs.forEach(p => {
    const ct = done[p.pid];
    results[p.pid] = { ...p, completionTime:ct, turnaroundTime:ct-p.arrivalTime,
      waitingTime:ct-p.arrivalTime-p.burstTime, responseTime:(firstRun[p.pid]||0)-p.arrivalTime };
  });
  return buildResult(results, mergeTimeline(raw), processes, trace);
}

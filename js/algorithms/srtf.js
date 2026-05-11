/**
 * srtf.js — Shortest Remaining Time First (Preemptive SJF)
 * Options: { csTime }
 */
function scheduleSRTF(processes, options = {}) {
  const { csTime = 0 } = options;
  const procs = processes.map((p,i) => ({ ...p, remaining:p.burstTime, _idx:i }));
  const raw = [], done = {}, trace = [], firstRun = {};
  let time = 0, completed = 0;
  const n = procs.length;
  let lastPid = null;

  trace.push({ time:0, type:'info', msg:`SRTF (Preemptive SJF). Context switch overhead: ${csTime} unit(s).` });

  function pick() {
    const r = procs.filter(p => p.arrivalTime <= time && p.remaining > 0);
    if (!r.length) return null;
    r.sort((a,b) => a.remaining-b.remaining || a.arrivalTime-b.arrivalTime || a._idx-b._idx);
    return r[0];
  }

  while (completed < n) {
    const cur = pick();
    if (!cur) {
      const w = procs.filter(p => p.remaining > 0);
      if (!w.length) break;
      const na = Math.min(...w.map(p=>p.arrivalTime));
      trace.push({ time, type:'idle', msg:`CPU idle until t=${na}.` });
      if (na > time) raw.push({ pid:'idle', start:time, end:na, colorIndex:-1 });
      time = na; lastPid = null; continue;
    }

    // Context switch when process changes
    if (csTime > 0 && lastPid !== null && lastPid !== cur.pid) {
      trace.push({ time, type:'cs', msg:`Context switch: ${lastPid}→${cur.pid} (+${csTime}u).` });
      raw.push({ pid:'cs', start:time, end:time+csTime, colorIndex:-2 });
      time += csTime;
    }

    if (!firstRun[cur.pid]) {
      firstRun[cur.pid] = time;
      trace.push({ time, type:'schedule', pid:cur.pid,
        msg:`${cur.pid} gets CPU for first time (RT=${time-cur.arrivalTime}).` });
    }

    const na2 = procs.filter(p => p.arrivalTime>time && p.remaining>0)
                      .reduce((m,p)=>Math.min(m,p.arrivalTime), Infinity);
    const ru = Math.min(time + cur.remaining, na2);
    const dur = ru - time;

    raw.push({ pid:cur.pid, start:time, end:ru, colorIndex:cur.colorIndex });
    cur.remaining -= dur; time = ru; lastPid = cur.pid;

    if (cur.remaining === 0) {
      done[cur.pid] = time; completed++;
      trace.push({ time, type:'complete', pid:cur.pid,
        msg:`${cur.pid} completed. CT=${time}, TAT=${time-cur.arrivalTime}, WT=${time-cur.arrivalTime-cur.burstTime}.` });
    } else {
      // Check if preempted by new arrival
      const newArrival = procs.find(p => p.arrivalTime===time && p.remaining===p.burstTime && p.pid!==cur.pid);
      if (newArrival && newArrival.remaining < cur.remaining) {
        trace.push({ time, type:'preempt', pid:cur.pid,
          msg:`${cur.pid} preempted by ${newArrival.pid} (remaining ${cur.remaining} > ${newArrival.remaining}).` });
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

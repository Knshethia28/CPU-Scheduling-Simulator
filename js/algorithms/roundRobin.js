/**
 * roundRobin.js — Round Robin (Preemptive)
 * FIX: Added guard against sorted[nextIn] access when nextIn >= n
 * Options: { csTime }
 */
function scheduleRR(processes, quantum, options = {}) {
  const { csTime = 0 } = options;
  const sorted = [...processes]
    .map((p,i) => ({ ...p, remaining:p.burstTime, _idx:i }))
    .sort((a,b) => a.arrivalTime-b.arrivalTime || a._idx-b._idx);

  const tl = [], done = {}, trace = [], firstRun = {};
  const queue = []; let time=0, nextIn=0, completed=0, lastPid=null, csCount=0;
  const n = sorted.length;

  trace.push({ time:0, type:'info', msg:`Round Robin. Quantum=${quantum}, CS overhead=${csTime}u.` });

  function enq() {
    while (nextIn < n && sorted[nextIn].arrivalTime <= time) {
      trace.push({ time, type:'arrive', pid:sorted[nextIn].pid,
        msg:`${sorted[nextIn].pid} arrives (AT=${sorted[nextIn].arrivalTime}, BT=${sorted[nextIn].burstTime}). Added to queue.` });
      queue.push(sorted[nextIn++]);
    }
  }
  enq();

  let safetyCounter = 0;
  const MAX_ITER = n * 10000;

  while (completed < n) {
    if (++safetyCounter > MAX_ITER) {
      console.error('RR: safety limit hit — breaking');
      break;
    }

    if (!queue.length) {
      // Guard: if no more processes to arrive, we're stuck — break
      if (nextIn >= n) break;
      const na = sorted[nextIn].arrivalTime;
      trace.push({ time, type:'idle', msg:`Queue empty. Idle until t=${na}.` });
      tl.push({ pid:'idle', start:time, end:na, colorIndex:-1 });
      time = na; enq(); lastPid = null; continue;
    }

    const p = queue.shift();

    if (lastPid !== null && lastPid !== p.pid) {
      csCount++;
      if (csTime > 0) {
        trace.push({ time, type:'cs', msg:`Context switch: ${lastPid}→${p.pid} (+${csTime}u).` });
        tl.push({ pid:'cs', start:time, end:time+csTime, colorIndex:-2 });
        time += csTime;
      }
    }

    if (!firstRun[p.pid]) firstRun[p.pid] = time;

    const run = Math.min(quantum, p.remaining);
    const start = time; time += run; p.remaining -= run;
    tl.push({ pid:p.pid, start, end:time, colorIndex:p.colorIndex });
    trace.push({ time:start, type:'schedule', pid:p.pid,
      msg:`${p.pid} runs t${start}→t${time} (slice=${run}u, remaining=${p.remaining}).` });

    enq();

    if (p.remaining === 0) {
      done[p.pid] = time; completed++;
      trace.push({ time, type:'complete', pid:p.pid,
        msg:`${p.pid} done. CT=${time}, TAT=${time-p.arrivalTime}, WT=${time-p.arrivalTime-p.burstTime}.` });
      lastPid = p.pid;
    } else {
      trace.push({ time, type:'preempt', pid:p.pid,
        msg:`${p.pid} quantum expired. Remaining=${p.remaining}. Re-queued.` });
      queue.push(p); lastPid = p.pid;
    }
  }

  const results = {};
  sorted.forEach(p => {
    const ct = done[p.pid] ?? time;
    results[p.pid] = { ...p, completionTime:ct, turnaroundTime:ct-p.arrivalTime,
      waitingTime:ct-p.arrivalTime-p.burstTime, responseTime:(firstRun[p.pid]||0)-p.arrivalTime };
  });
  const result = buildResult(results, tl, processes, trace);
  result.csCount = csCount;
  return result;
}
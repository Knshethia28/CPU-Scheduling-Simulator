/**
 * priorityNP.js — Priority Scheduling (Non-preemptive)
 * Lower priority number = higher priority.
 */
function schedulePriorityNP(processes, options = {}) {
  const procs = processes.map((p,i) => ({ ...p, _idx:i }));
  const tl = [], results = {}, trace = [], firstRun = {};
  const done = new Set(); let time = 0;

  trace.push({ time:0, type:'info', msg:'Priority NP: lowest priority number runs first. No preemption.' });

  while (done.size < procs.length) {
    const ready = procs.filter(p => p.arrivalTime<=time && !done.has(p.pid));
    if (!ready.length) {
      const na = Math.min(...procs.filter(p=>!done.has(p.pid)).map(p=>p.arrivalTime));
      trace.push({ time, type:'idle', msg:`No process ready. Idle until t=${na}.` });
      tl.push({ pid:'idle', start:time, end:na, colorIndex:-1 });
      time = na; continue;
    }
    ready.sort((a,b) => a.priority-b.priority || a.arrivalTime-b.arrivalTime || a._idx-b._idx);
    const p = ready[0];
    if (ready.length > 1)
      trace.push({ time, type:'info',
        msg:`Ready: [${ready.map(r=>`${r.pid}(P=${r.priority})`).join(', ')}]. Selected ${p.pid} (priority=${p.priority}).` });
    firstRun[p.pid] = time;
    const start = time; time += p.burstTime;
    tl.push({ pid:p.pid, start, end:time, colorIndex:p.colorIndex });
    trace.push({ time:start, type:'schedule', pid:p.pid,
      msg:`${p.pid} (priority=${p.priority}) runs t${start}→t${time}.` });
    trace.push({ time, type:'complete', pid:p.pid,
      msg:`${p.pid} done. CT=${time}, TAT=${time-p.arrivalTime}, WT=${time-p.arrivalTime-p.burstTime}.` });
    done.add(p.pid);
    results[p.pid] = { ...p, completionTime:time, turnaroundTime:time-p.arrivalTime,
      waitingTime:time-p.arrivalTime-p.burstTime, responseTime:firstRun[p.pid]-p.arrivalTime };
  }
  return buildResult(results, tl, processes, trace);
}

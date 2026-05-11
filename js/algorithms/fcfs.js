/**
 * fcfs.js — First Come First Serve (Non-preemptive)
 * Options: { csTime }   (csTime unused in NP but accepted for API uniformity)
 */
function scheduleFCFS(processes, options = {}) {
  const sorted = [...processes].sort((a,b) => a.arrivalTime - b.arrivalTime);
  const tl = [], results = {}, trace = [], firstRun = {};
  let time = 0;

  trace.push({ time:0, type:'info', msg:'FCFS: processes sorted by arrival time.' });

  for (const p of sorted) {
    if (time < p.arrivalTime) {
      trace.push({ time, type:'idle', msg:`CPU idle. No process ready. Jumping to t=${p.arrivalTime}.` });
      tl.push({ pid:'idle', start:time, end:p.arrivalTime, colorIndex:-1 });
      time = p.arrivalTime;
    }
    firstRun[p.pid] = time;
    const start = time;
    time += p.burstTime;
    tl.push({ pid:p.pid, start, end:time, colorIndex:p.colorIndex });
    trace.push({ time:start, type:'schedule', pid:p.pid,
      msg:`Selected ${p.pid} (AT=${p.arrivalTime}, BT=${p.burstTime}). Runs t${start}→t${time}.` });
    trace.push({ time, type:'complete', pid:p.pid,
      msg:`${p.pid} completed. CT=${time}, TAT=${time-p.arrivalTime}, WT=${time-p.arrivalTime-p.burstTime}.` });
    results[p.pid] = { ...p,
      completionTime:time, turnaroundTime:time-p.arrivalTime,
      waitingTime:time-p.arrivalTime-p.burstTime,
      responseTime:firstRun[p.pid]-p.arrivalTime,
    };
  }
  return buildResult(results, tl, processes, trace);
}

/**
 * mlq.js — Multi-Level Queue Scheduling
 *
 * 3 fixed queues based on priority number:
 *   Q0 High   (priority 1-3) : Round Robin, quantum=2
 *   Q1 Medium (priority 4-6) : Shortest Job First (Non-preemptive within queue)
 *   Q2 Low    (priority 7+)  : FCFS
 *
 * Between queues: strict preemption — a Q0 process arriving always
 * preempts Q1/Q2; a Q1 process arriving preempts Q2.
 * Options: { csTime }
 */
function scheduleMLQ(processes, options = {}) {
  const { csTime = 0 } = options;

  function queueFor(priority) {
    if (priority <= 3) return 0;
    if (priority <= 6) return 1;
    return 2;
  }
  const Q_NAMES = ['High (RR q=2)', 'Medium (SJF)', 'Low (FCFS)'];
  const Q_QUANTUM = 2;

  const procs = processes.map((p,i) => ({
    ...p, remaining:p.burstTime, _idx:i, queue:queueFor(p.priority),
  }));

  const raw = [], done = {}, trace = [], firstRun = {};
  let time = 0, completed = 0, lastPid = null;
  const n = procs.length;
  // Per-queue circular queues (for RR in Q0)
  const rrQueue = [];  // for Q0 round-robin ordering

  trace.push({ time:0, type:'info', msg:'MLQ: Q0=High(RR q=2) | Q1=Medium(SJF) | Q2=Low(FCFS). Strict inter-queue priority.' });

  function enqueueRR(p) {
    if (!rrQueue.find(x=>x.pid===p.pid)) rrQueue.push(p);
  }

  function pick() {
    const arrived = procs.filter(p => p.arrivalTime<=time && p.remaining>0);
    if (!arrived.length) return null;

    // Q0: use round-robin ordering
    const q0 = arrived.filter(p=>p.queue===0);
    if (q0.length) {
      // Find the first Q0 process in rrQueue order that still has work
      for (const rp of rrQueue) {
        if (rp.remaining>0 && q0.find(p=>p.pid===rp.pid)) return rp;
      }
      return q0[0];
    }

    // Q1: SJF
    const q1 = arrived.filter(p=>p.queue===1);
    if (q1.length) {
      q1.sort((a,b)=>a.remaining-b.remaining||a.arrivalTime-b.arrivalTime||a._idx-b._idx);
      return q1[0];
    }

    // Q2: FCFS
    const q2 = arrived.filter(p=>p.queue===2);
    if (q2.length) {
      q2.sort((a,b)=>a.arrivalTime-b.arrivalTime||a._idx-b._idx);
      return q2[0];
    }
    return null;
  }

  // Seed RR queue with initial arrivals
  procs.filter(p=>p.arrivalTime===0&&p.queue===0).forEach(enqueueRR);

  while (completed < n) {
    const cur = pick();
    if (!cur) {
      const w = procs.filter(p=>p.remaining>0);
      if (!w.length) break;
      const na = Math.min(...w.map(p=>p.arrivalTime));
      trace.push({ time, type:'idle', msg:`Idle until t=${na}.` });
      if (na>time) raw.push({ pid:'idle', start:time, end:na, colorIndex:-1 });
      time = na;
      // Seed RR queue for new arrivals
      procs.filter(p=>p.arrivalTime===time&&p.queue===0).forEach(enqueueRR);
      lastPid = null; continue;
    }

    if (csTime>0 && lastPid!==null && lastPid!==cur.pid) {
      raw.push({ pid:'cs', start:time, end:time+csTime, colorIndex:-2 });
      trace.push({ time, type:'cs', msg:`CS: ${lastPid}→${cur.pid} (+${csTime}u).` });
      time += csTime;
    }

    if (!firstRun[cur.pid]) firstRun[cur.pid] = time;

    // Determine run length
    let runLen;
    if (cur.queue===0) {
      runLen = Math.min(Q_QUANTUM, cur.remaining);
    } else {
      runLen = cur.remaining; // Q1/Q2 run to completion unless preempted by higher queue
    }

    // Check for higher-queue preemption during this slice
    const nextHigherArr = procs
      .filter(p=>p.arrivalTime>time && p.remaining>0 && p.queue<cur.queue)
      .reduce((m,p)=>Math.min(m,p.arrivalTime), Infinity);

    const ru = Math.min(time+runLen, nextHigherArr);
    const dur = ru - time;

    raw.push({ pid:cur.pid, start:time, end:ru, colorIndex:cur.colorIndex });
    trace.push({ time, type:'schedule', pid:cur.pid,
      msg:`[Q${cur.queue}:${Q_NAMES[cur.queue]}] ${cur.pid} runs t${time}→t${ru} (dur=${dur}u).` });

    cur.remaining -= dur; time = ru; lastPid = cur.pid;

    // Seed new arrivals to RR queue
    procs.filter(p=>p.arrivalTime<=time&&p.queue===0&&p.remaining>0&&!rrQueue.find(x=>x.pid===p.pid))
         .forEach(enqueueRR);

    if (cur.remaining===0) {
      done[cur.pid] = time; completed++;
      if (cur.queue===0) { const idx=rrQueue.findIndex(x=>x.pid===cur.pid); if(idx!==-1) rrQueue.splice(idx,1); }
      trace.push({ time, type:'complete', pid:cur.pid,
        msg:`${cur.pid} done. CT=${time}, TAT=${time-cur.arrivalTime}, WT=${time-cur.arrivalTime-cur.burstTime}.` });
    } else if (cur.queue===0) {
      // RR: move to back of Q0 queue
      const idx = rrQueue.findIndex(x=>x.pid===cur.pid);
      if (idx!==-1) { rrQueue.splice(idx,1); rrQueue.push(cur); }
      trace.push({ time, type:'preempt', pid:cur.pid, msg:`${cur.pid} quantum expired. Back of Q0 queue.` });
    } else if (time===nextHigherArr) {
      trace.push({ time, type:'preempt', pid:cur.pid,
        msg:`${cur.pid} preempted by higher-queue process arrival.` });
    }
  }

  const results = {};
  procs.forEach(p=>{
    const ct = done[p.pid];
    results[p.pid] = { ...p, completionTime:ct, turnaroundTime:ct-p.arrivalTime,
      waitingTime:ct-p.arrivalTime-p.burstTime, responseTime:(firstRun[p.pid]||0)-p.arrivalTime };
  });
  return buildResult(results, mergeTimeline(raw), processes, trace);
}

/**
 * ui.js — all input DOM: rows, validation, advanced options panel.
 */
const UI = (() => {
  let _rc = 0;

  const $ = id => document.getElementById(id);
  const tbody      = () => $('process-tbody');
  const procTable  = () => $('process-table');
  const countBadge = () => $('proc-count');
  const validArea  = () => $('table-validation-msg');
  const btnSim     = () => $('btn-simulate');

  function activeAlgo()        { const p=document.querySelector('.algo-pill.active'); return p?p.dataset.algo:'fcfs'; }
  function requiresPriority()  { const p=document.querySelector('.algo-pill.active'); return p?p.dataset.requiresPriority==='true':false; }
  function requiresQuantum()   { const p=document.querySelector('.algo-pill.active'); return p?p.dataset.requiresQuantum==='true':false; }

  function _makeRow(data={}) {
    _rc++;
    const n   = tbody().rows.length + 1;
    const pid = data.pid         ?? `P${n}`;
    const at  = data.arrivalTime ?? '';
    const bt  = data.burstTime   ?? '';
    const pr  = data.priority    ?? '';

    const tr = document.createElement('tr');
    tr.dataset.rowId = _rc;
    tr.className = 'proc-row';
    tr.innerHTML = `
      <td class="col-num"><span class="row-num">${n}</span></td>
      <td class="col-pid"><input class="proc-input" data-field="pid" type="text" maxlength="8" value="${UTILS.esc(pid)}" autocomplete="off" spellcheck="false"/></td>
      <td class="col-at"><input class="proc-input" data-field="arrivalTime" type="number" min="0" max="999" value="${UTILS.esc(at)}" placeholder="0"/></td>
      <td class="col-bt"><input class="proc-input" data-field="burstTime" type="number" min="1" max="999" value="${UTILS.esc(bt)}" placeholder="1"/></td>
      <td class="col-pr"><input class="proc-input" data-field="priority" type="number" min="1" max="99" value="${UTILS.esc(pr)}" placeholder="1"/></td>
      <td class="col-del"><button class="btn-del-row" title="Remove"><i class="bi bi-x"></i></button></td>`;

    tr.querySelectorAll('.proc-input').forEach(inp => {
      inp.addEventListener('input',  _onInputChange);
      inp.addEventListener('blur',   () => _vCell(inp));
    });
    tr.querySelector('.btn-del-row').addEventListener('click', () => removeRow(tr));
    return tr;
  }

  function _renumber() {
    tbody().querySelectorAll('.proc-row').forEach((tr,i) => {
      const el = tr.querySelector('.row-num');
      if (el) el.textContent = i+1;
    });
  }

  function _updateCount() {
    const n = tbody().querySelectorAll('.proc-row').length;
    const el = countBadge();
    if (el) el.textContent = n===1?'1 process':`${n} processes`;
    return n;
  }

  function _vCell(inp) {
    const f = inp.dataset.field;
    let err = null;
    if (f==='pid')         err = Validation.pid(inp.value);
    if (f==='arrivalTime') err = Validation.arrivalTime(inp.value);
    if (f==='burstTime')   err = Validation.burstTime(inp.value);
    if (f==='priority' && requiresPriority()) err = Validation.priority(inp.value);
    inp.classList.toggle('error', !!err);
    inp.title = err || '';
  }

  function _validateAll() {
    const rows = _readRows();
    const result = Validation.validateTable(rows, requiresPriority());
    tbody().querySelectorAll('.proc-row').forEach((tr,i) => {
      const errs = result.rows[i] || {};
      tr.querySelectorAll('.proc-input').forEach(inp => {
        const e = errs[inp.dataset.field];
        inp.classList.toggle('error', !!e);
        inp.title = e || '';
      });
    });
    const a = validArea(); if (a) a.textContent = result.summary;
    return result;
  }

  function _validateQuantum() {
    if (!requiresQuantum()) return null;
    const qi = $('time-quantum'); if (!qi) return null;
    const err = Validation.quantum(qi.value);
    const ee = $('quantum-error'); if (ee) ee.textContent = err||'';
    qi.classList.toggle('error', !!err);
    return err;
  }

  function _readRows() {
    const rows = [];
    tbody().querySelectorAll('.proc-row').forEach(tr => {
      rows.push({
        pid:         tr.querySelector('[data-field="pid"]')?.value??'',
        arrivalTime: tr.querySelector('[data-field="arrivalTime"]')?.value??'',
        burstTime:   tr.querySelector('[data-field="burstTime"]')?.value??'',
        priority:    tr.querySelector('[data-field="priority"]')?.value??'',
      });
    });
    return rows;
  }

  function _refreshRun() {
    const n = tbody().querySelectorAll('.proc-row').length;
    const b = btnSim(); if (b) b.disabled = n===0;
  }

  function _onInputChange() { _refreshRun(); }

  /* ── Public ── */

  function addRow(data={}) {
    const n = tbody().querySelectorAll('.proc-row').length;
    if (n >= UTILS.MAX_PROCESSES) {
      const a=validArea(); if(a) a.textContent=`Max ${UTILS.MAX_PROCESSES} processes.`; return;
    }
    const tr = _makeRow(data);
    tbody().appendChild(tr);
    tr.style.opacity='0'; tr.style.transform='translateX(-6px)';
    requestAnimationFrame(()=>{
      tr.style.transition='opacity .18s ease,transform .18s ease';
      tr.style.opacity='1'; tr.style.transform='translateX(0)';
    });
    _renumber(); _updateCount(); _refreshRun();
    const pi = tr.querySelector('[data-field="pid"]');
    if (pi) { pi.focus(); pi.select(); }
  }

  function removeRow(trEl) {
    const rows = tbody().querySelectorAll('.proc-row');
    if (rows.length <= 1) {
      trEl.querySelectorAll('.proc-input').forEach(i=>{i.value='';i.classList.remove('error');});
      const a=validArea(); if(a) a.textContent='At least one process required.'; return;
    }
    trEl.style.transition='opacity .15s ease,transform .15s ease';
    trEl.style.opacity='0'; trEl.style.transform='translateX(6px)';
    setTimeout(()=>{ trEl.remove(); _renumber(); _updateCount(); _refreshRun();
      const a=validArea(); if(a) a.textContent=''; }, 150);
  }

  function loadSample(algo) {
    tbody().innerHTML=''; _rc=0;
    SAMPLE_DATA.forAlgo(algo).forEach((d,i) => addRow({...d,colorIndex:i}));
    _renumber(); _updateCount(); _refreshRun();
    const a=validArea(); if(a) a.textContent='';
  }

  function clearAll() {
    tbody().innerHTML=''; _rc=0; addRow();
    const a=validArea(); if(a) a.textContent='';
    const qe=$('quantum-error'); if(qe) qe.textContent='';
    $('results-section').style.display='none';
  }

  function collectAndValidate() {
    const tr = _validateAll();
    const qe = _validateQuantum();
    if (!tr.valid || qe) return { valid:false, processes:[], quantum:null };

    const processes = _readRows().map((r,i) => ({
      pid:         r.pid.trim(),
      arrivalTime: parseInt(r.arrivalTime,10),
      burstTime:   parseInt(r.burstTime,10),
      priority:    r.priority.trim()!=='' ? parseInt(r.priority,10) : 1,
      colorIndex:  i,
    }));
    const quantum = requiresQuantum() ? parseInt($('time-quantum').value,10) : null;

    // Read advanced options
    const csInput    = $('cs-time');
    const agingInput = $('aging-interval');
    const options = {
      csTime:       csInput    ? parseInt(csInput.value,10)||0    : 0,
      agingInterval:agingInput ? parseInt(agingInput.value,10)||0 : 0,
    };

    return { valid:true, processes, quantum, options };
  }

  function setRunLoading(loading) {
    const btn=btnSim(); const c=btn?.querySelector('.btn-run-content'); const s=btn?.querySelector('.btn-run-loading');
    if(!btn) return; btn.disabled=loading;
    c?.classList.toggle('d-none', loading); s?.classList.toggle('d-none', !loading);
  }

  function init(n=3) {
    tbody().innerHTML=''; _rc=0;
    for (let i=0;i<n;i++) addRow();
    procTable().classList.add('priority-hidden');
  }

  return { init, addRow, removeRow, loadSample, clearAll, collectAndValidate,
           setRunLoading, activeAlgo, requiresPriority, requiresQuantum };
})();

(function () {
  'use strict';

  const STORAGE_KEY = 'jcb_khata_entries_v1';
  const DEFAULT_JCB_RATE = 1200;

  let entries = [];
  let currentView = 'daily';
  let sortDesc = false; // May 1 -> May 31 chronological by default, toggleable
  let parsedPreviewItems = [];
  let activePartyInModal = null;

  // ---------- Utility Helpers ----------
  function esc(str) {
    if (str === null || str === undefined) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function uid() {
    return 'e-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7);
  }

  function formatINR(num) {
    if (num === null || num === undefined || isNaN(num)) return '—';
    return '₹' + Math.round(num).toLocaleString('en-IN');
  }

  function formatMinutes(totalMin) {
    const mins = Math.max(0, Math.round(totalMin || 0));
    const h = Math.floor(mins / 60);
    const m = mins % 60;
    if (h === 0) return `${m} min`;
    if (m === 0) return `${h} hr`;
    return `${h}:${String(m).padStart(2, '0')} hr`;
  }

  function formatDateDisplay(isoDate) {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return `${d} ${months[dt.getMonth()]} ${y}`;
  }

  function getWeekday(isoDate) {
    if (!isoDate) return '';
    const [y, m, d] = isoDate.split('-').map(Number);
    const dt = new Date(y, m - 1, d);
    return dt.toLocaleDateString('en-IN', { weekday: 'short' });
  }

  /**
   * Parses 12-hour JCB logbook time ranges like:
   *  - 12:30 to 1:20 => 50 min
   *  - 9:50 to 1:35 => 225 min (3h 45m)
   *  - 12:00 to 1:00 am => 60 min
   *  - 11:45 to 8:15 => 510 min (8h 30m)
   */
  function calcSlotMinutes(startStr, endStr) {
    if (!startStr || !endStr) return 0;

    function parseClock(s) {
      const clean = String(s).trim().toLowerCase();
      const isAm = clean.includes('am');
      const isPm = clean.includes('pm');
      const m = clean.match(/(\d{1,2})[:;.](\d{2})/);
      if (!m) return null;
      let h = parseInt(m[1], 10);
      const min = parseInt(m[2], 10);
      if (min > 59 || h > 24) return null;
      if (isAm && h === 12) h = 0;
      else if (isPm && h < 12) h += 12;
      return { h, min, explicitMeridiem: isAm || isPm };
    }

    // Direct duration string in endStr e.g. "1:20 min"
    if (String(startStr).toLowerCase() === 'duration') {
      const dm = String(endStr).match(/(\d+):(\d{2})/);
      if (dm) return parseInt(dm[1], 10) * 60 + parseInt(dm[2], 10);
      const mm = String(endStr).match(/(\d+)\s*min/i);
      if (mm) return parseInt(mm[1], 10);
    }

    const s = parseClock(startStr);
    const e = parseClock(endStr);
    if (!s || !e) return 0;

    let sTotal = s.h * 60 + s.min;
    let eTotal = e.h * 60 + e.min;

    if (!s.explicitMeridiem && !e.explicitMeridiem) {
      // Standard 12-hour clock wraparound (e.g. 12:30 -> 1:20 or 9:50 -> 1:35)
      if (eTotal <= sTotal) {
        eTotal += 12 * 60;
      }
    } else if (eTotal <= sTotal) {
      eTotal += 12 * 60;
      if (eTotal <= sTotal) eTotal += 12 * 60;
    }
    return Math.max(0, eTotal - sTotal);
  }

  function getJcbMinutes(entry) {
    if (entry.type !== 'jcb_work' || !Array.isArray(entry.slots)) return 0;
    return entry.slots.reduce((sum, s) => sum + (Number(s.minutes) || calcSlotMinutes(s.start, s.end)), 0);
  }

  function getEntryAmount(entry) {
    if (entry.type === 'jcb_work') {
      const mins = getJcbMinutes(entry);
      const rate = Number(entry.ratePerHour) || 0;
      return rate > 0 ? Math.round((mins / 60) * rate) : 0;
    }
    if (entry.type === 'trip_work') {
      const count = Number(entry.count) || 0;
      const rate = Number(entry.ratePerUnit) || 0;
      return rate > 0 ? Math.round(count * rate) : 0;
    }
    if (entry.type === 'diesel' || entry.type === 'jama' || entry.type === 'expense') {
      return Number(entry.amount) || 0;
    }
    return 0;
  }

  function showToast(msg) {
    const el = document.getElementById('toast');
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(() => {
      el.hidden = true;
    }, 2800);
  }

  // ---------- Storage ----------
  function loadData() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) {
          entries = parsed;
          return;
        }
      }
    } catch (err) {
      console.error('Failed to read localStorage:', err);
    }
    entries = JSON.parse(JSON.stringify(window.JCB_SAMPLE_DATA || []));
    saveData(true);
  }

  function saveData(silent) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(entries));
      const pill = document.getElementById('saveStatus');
      if (pill) {
        pill.textContent = '● Saved locally';
      }
      if (!silent) showToast('Saved to browser storage');
    } catch (err) {
      console.error('Save failed:', err);
      showToast('Warning: Could not save to localStorage');
    }
  }

  // ---------- Filtering ----------
  function populateMonthFilter() {
    const select = document.getElementById('monthFilter');
    const prev = select.value;
    const monthsSet = new Set(entries.map(e => (e.date || '').slice(0, 7)).filter(Boolean));
    const sorted = Array.from(monthsSet).sort().reverse();
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

    select.innerHTML = '<option value="all">All Months</option>';
    sorted.forEach(ym => {
      const [y, m] = ym.split('-').map(Number);
      const opt = document.createElement('option');
      opt.value = ym;
      opt.textContent = `${monthNames[m - 1]} ${y}`;
      select.appendChild(opt);
    });
    if (Array.from(select.options).some(o => o.value === prev)) {
      select.value = prev;
    }
  }

  function getFilteredEntries() {
    const q = document.getElementById('searchInput').value.trim().toLowerCase();
    const month = document.getElementById('monthFilter').value;
    const type = document.getElementById('typeFilter').value;
    const status = document.getElementById('statusFilter').value;

    return entries.filter(e => {
      if (month !== 'all' && !(e.date || '').startsWith(month)) return false;
      if (type !== 'all' && e.type !== type) return false;

      if (status === 'jama') {
        const isSettled = e.type === 'jama' || e.isJama === true;
        if (!isSettled) return false;
      } else if (status === 'pending') {
        if (e.type !== 'jcb_work' && e.type !== 'trip_work') return false;
        if (e.isJama) return false;
      }

      if (q) {
        const haystack = [
          e.date,
          formatDateDisplay(e.date),
          e.party,
          e.driver,
          e.machine,
          e.person,
          e.category,
          e.unit,
          e.notes
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  // ---------- KPI Rendering ----------
  function renderKPIs(filtered) {
    let totalJcbMin = 0;
    let totalJcbValue = 0;
    let totalTrali = 0;
    let totalTruck = 0;
    let totalDieselL = 0;
    let totalDieselCash = 0;
    let totalJama = 0;
    let totalExpenses = 0;

    filtered.forEach(e => {
      if (e.type === 'jcb_work') {
        totalJcbMin += getJcbMinutes(e);
        totalJcbValue += getEntryAmount(e);
      } else if (e.type === 'trip_work') {
        if (e.unit === 'truck') totalTruck += Number(e.count) || 0;
        else totalTrali += Number(e.count) || 0;
      } else if (e.type === 'diesel') {
        totalDieselL += Number(e.liters) || 0;
        totalDieselCash += Number(e.amount) || 0;
      } else if (e.type === 'jama') {
        totalJama += Number(e.amount) || 0;
      } else if (e.type === 'expense') {
        totalExpenses += Number(e.amount) || 0;
      }
    });

    const kpiGrid = document.getElementById('kpiGrid');
    kpiGrid.innerHTML = `
      <div class="kpi-card">
        <div class="kpi-label">JCB Total Hours</div>
        <div class="kpi-value">${esc(formatMinutes(totalJcbMin))}</div>
        <div class="kpi-sub">Est. Value: ${esc(formatINR(totalJcbValue))}</div>
      </div>
      <div class="kpi-card kpi-blue">
        <div class="kpi-label">Trali &amp; Truck Trips</div>
        <div class="kpi-value">${totalTrali} Trali · ${totalTruck} Truck</div>
        <div class="kpi-sub">Across all tractors &amp; sites</div>
      </div>
      <div class="kpi-card kpi-emerald">
        <div class="kpi-label">Total Jama Received</div>
        <div class="kpi-value">${esc(formatINR(totalJama))}</div>
        <div class="kpi-sub">Logged cash / UPI receipts</div>
      </div>
      <div class="kpi-card kpi-slate">
        <div class="kpi-label">Diesel Logged</div>
        <div class="kpi-value">${totalDieselL} L · ${esc(formatINR(totalDieselCash))}</div>
        <div class="kpi-sub">Liters + cash diesel entries</div>
      </div>
      <div class="kpi-card kpi-crimson">
        <div class="kpi-label">Staff / Kist / Repairs</div>
        <div class="kpi-value">${esc(formatINR(totalExpenses))}</div>
        <div class="kpi-sub">Kamal da, Suren da, Tyre, etc.</div>
      </div>
    `;
  }

  // ---------- View: Daily Log ----------
  function renderDailyView(filtered) {
    if (filtered.length === 0) {
      return `
        <div class="empty-state">
          <h3>No entries match your filter</h3>
          <p>Try clearing search/filters, or click <strong>+ New Entry</strong> / <strong>Paste Note</strong> to log work.</p>
        </div>
      `;
    }

    const byDate = new Map();
    filtered.forEach(e => {
      if (!byDate.has(e.date)) byDate.set(e.date, []);
      byDate.get(e.date).push(e);
    });

    const dates = Array.from(byDate.keys()).sort((a, b) => (sortDesc ? b.localeCompare(a) : a.localeCompare(b)));

    const headerControls = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px;flex-wrap:wrap;gap:8px;">
        <span style="color:var(--text-muted);font-size:0.84rem;font-weight:600;">
          Showing ${dates.length} day(s) · ${filtered.length} entries
        </span>
        <button class="btn btn-ghost btn-sm" id="toggleSortBtn">
          ${sortDesc ? '⬇ Newest First' : '⬆ Oldest First (1 May → 31 May)'}
        </button>
      </div>
    `;

    const cardsHtml = dates
      .map(date => {
        const list = byDate.get(date);
        let jcbMins = 0,
          trali = 0,
          truck = 0,
          liters = 0,
          dieselRs = 0,
          jamaRs = 0,
          expRs = 0;

        list.forEach(e => {
          if (e.type === 'jcb_work') jcbMins += getJcbMinutes(e);
          else if (e.type === 'trip_work') {
            if (e.unit === 'truck') truck += Number(e.count) || 0;
            else trali += Number(e.count) || 0;
          } else if (e.type === 'diesel') {
            liters += Number(e.liters) || 0;
            dieselRs += Number(e.amount) || 0;
          } else if (e.type === 'jama') jamaRs += Number(e.amount) || 0;
          else if (e.type === 'expense') expRs += Number(e.amount) || 0;
        });

        const pills = [];
        if (jcbMins > 0) pills.push(`<span class="pill pill-amber">🚜 ${esc(formatMinutes(jcbMins))}</span>`);
        if (trali > 0) pills.push(`<span class="pill pill-blue">🚛 ${trali} Trali</span>`);
        if (truck > 0) pills.push(`<span class="pill pill-blue">🚚 ${truck} Truck</span>`);
        if (liters > 0 || dieselRs > 0) {
          const dLabel = [liters ? `${liters}L` : '', dieselRs ? formatINR(dieselRs) : ''].filter(Boolean).join(' / ');
          pills.push(`<span class="pill pill-slate">⛽ ${esc(dLabel)}</span>`);
        }
        if (jamaRs > 0) pills.push(`<span class="pill pill-emerald">✅ +${esc(formatINR(jamaRs))}</span>`);
        if (expRs > 0) pills.push(`<span class="pill pill-crimson">💸 -${esc(formatINR(expRs))}</span>`);

        const rowsHtml = list.map(renderEntryRow).join('');

        return `
          <article class="day-card">
            <div class="day-header">
              <div class="day-title-group">
                <span class="day-date-badge">${esc(formatDateDisplay(date))}</span>
                <span class="day-weekday">${esc(getWeekday(date))}</span>
                <button class="btn btn-ghost btn-sm" data-quick-add-date="${esc(date)}" title="Add entry on this date">+ Add</button>
              </div>
              <div class="day-pills">${pills.join('')}</div>
            </div>
            <div class="day-entries">${rowsHtml}</div>
          </article>
        `;
      })
      .join('');

    return headerControls + `<div class="day-list">${cardsHtml}</div>`;
  }

  function renderEntryRow(e) {
    const typeLabels = {
      jcb_work: '🚜 JCB Work',
      trip_work: e.unit === 'truck' ? '🚚 Truck' : '🚛 Trali',
      diesel: '⛽ Diesel',
      jama: '✅ Jama',
      expense: '💸 Expense',
      day_off: '⏸ Off Day'
    };

    let primary = '';
    let sub = e.notes ? esc(e.notes) : '';
    let detail = '';
    let amountText = '';
    let statusHtml = '';

    if (e.type === 'jcb_work') {
      primary = `<a href="#" class="party-link" data-open-party="${esc(e.party || 'General')}" style="color:inherit;text-decoration:underline dotted;">${esc(e.party || 'General')}</a>`;
      const mins = getJcbMinutes(e);
      const slotsHtml = (e.slots || [])
        .map(s => `<span class="slot-chip">${esc(s.start)}–${esc(s.end)} (${Number(s.minutes) || calcSlotMinutes(s.start, s.end)}m)</span>`)
        .join('');
      detail = `<div class="slot-chips">${slotsHtml}</div><div class="entry-sub">Total: <strong>${esc(formatMinutes(mins))}</strong> @ ${esc(formatINR(e.ratePerHour || 0))}/hr</div>`;
      amountText = formatINR(getEntryAmount(e));
      statusHtml = `<button class="status-toggle ${e.isJama ? 'is-jama' : ''}" data-toggle-jama="${esc(e.id)}" title="Click to toggle Jama / Pending">${e.isJama ? 'Jama ✓' : 'Pending'}</button>`;
    } else if (e.type === 'trip_work') {
      primary = `<a href="#" class="party-link" data-open-party="${esc(e.party || 'General')}" style="color:inherit;text-decoration:underline dotted;">${esc(e.party || 'General')}</a>`;
      const unitLabel = e.unit === 'truck' ? 'Truck' : 'Trali';
      detail = `<strong>${esc(e.count)} ${unitLabel}</strong> · Driver: ${esc(e.driver || 'Tractor')}${e.ratePerUnit ? ` @ ${formatINR(e.ratePerUnit)}` : ''}`;
      amountText = e.ratePerUnit ? formatINR(getEntryAmount(e)) : 'Rate not set';
      statusHtml = `<button class="status-toggle ${e.isJama ? 'is-jama' : ''}" data-toggle-jama="${esc(e.id)}" title="Click to toggle Jama / Pending">${e.isJama ? 'Jama ✓' : 'Pending'}</button>`;
    } else if (e.type === 'diesel') {
      primary = esc(e.machine || 'JCB');
      const parts = [];
      if (e.liters) parts.push(`${e.liters} Liter`);
      if (e.amount) parts.push(formatINR(e.amount));
      detail = parts.join(' · ') || 'Diesel log';
      amountText = e.amount ? formatINR(e.amount) : `${e.liters || 0} L`;
    } else if (e.type === 'jama') {
      primary = `<a href="#" class="party-link" data-open-party="${esc(e.party || 'General')}" style="color:inherit;text-decoration:underline dotted;">${esc(e.party || 'General')}</a>`;
      detail = e.verified ? 'Payment Received ✓' : 'Payment Received';
      amountText = `<span style="color:var(--emerald)">+${esc(formatINR(e.amount))}</span>`;
    } else if (e.type === 'expense') {
      primary = esc(e.person || 'Expense');
      detail = esc(e.category || 'General');
      amountText = `<span style="color:var(--crimson)">-${esc(formatINR(e.amount))}</span>`;
    } else if (e.type === 'day_off') {
      primary = 'Machine Off / Holiday';
      detail = esc(e.notes || 'Off');
      sub = '';
    }

    return `
      <div class="entry-row">
        <div><span class="type-badge type-${esc(e.type)}">${typeLabels[e.type] || esc(e.type)}</span></div>
        <div>
          <div class="entry-primary">${primary}</div>
          ${sub ? `<div class="entry-sub">${sub}</div>` : ''}
        </div>
        <div class="entry-detail">${detail}</div>
        <div class="entry-amount">${amountText}</div>
        <div class="row-actions">
          ${statusHtml}
          <button class="icon-btn" data-edit-id="${esc(e.id)}" title="Edit entry">✏️</button>
          <button class="icon-btn del" data-delete-id="${esc(e.id)}" title="Delete entry">🗑</button>
        </div>
      </div>
    `;
  }

  // ---------- View: Party Khata ----------
  function buildPartyMap(list) {
    const map = new Map();
    function ensure(name) {
      const key = (name || 'General').trim();
      if (!map.has(key)) {
        map.set(key, {
          name: key,
          jcbMin: 0,
          jcbBilled: 0,
          trali: 0,
          truck: 0,
          tripBilled: 0,
          jamaReceived: 0,
          pendingItems: 0,
          entries: []
        });
      }
      return map.get(key);
    }

    list.forEach(e => {
      if (e.type === 'jcb_work') {
        const p = ensure(e.party);
        p.jcbMin += getJcbMinutes(e);
        p.jcbBilled += getEntryAmount(e);
        if (!e.isJama) p.pendingItems++;
        p.entries.push(e);
      } else if (e.type === 'trip_work') {
        const p = ensure(e.party);
        if (e.unit === 'truck') p.truck += Number(e.count) || 0;
        else p.trali += Number(e.count) || 0;
        p.tripBilled += getEntryAmount(e);
        if (!e.isJama) p.pendingItems++;
        p.entries.push(e);
      } else if (e.type === 'jama') {
        const p = ensure(e.party);
        p.jamaReceived += Number(e.amount) || 0;
        p.entries.push(e);
      }
    });

    return Array.from(map.values()).sort((a, b) => {
      const scoreA = a.jcbBilled + a.tripBilled + a.jamaReceived + a.trali * 100 + a.truck * 500;
      const scoreB = b.jcbBilled + b.tripBilled + b.jamaReceived + b.trali * 100 + b.truck * 500;
      return scoreB - scoreA;
    });
  }

  function renderPartiesView(filtered) {
    const parties = buildPartyMap(filtered);
    if (parties.length === 0) {
      return `<div class="empty-state"><h3>No party records found</h3></div>`;
    }

    return `
      <div class="section-grid">
        ${parties
          .map(p => {
            const totalBilled = p.jcbBilled + p.tripBilled;
            const balance = totalBilled - p.jamaReceived;
            return `
              <div class="khata-card">
                <div class="khata-card-head">
                  <div>
                    <h3>${esc(p.name)}</h3>
                    <span class="entry-sub">${p.entries.length} entries · ${p.pendingItems > 0 ? `${p.pendingItems} pending` : 'All settled'}</span>
                  </div>
                  <button class="btn btn-secondary btn-sm" data-open-party="${esc(p.name)}">View Khata →</button>
                </div>
                <div class="khata-stats">
                  <div class="stat-item"><span>JCB Hours</span><strong>${esc(formatMinutes(p.jcbMin))}</strong></div>
                  <div class="stat-item"><span>Trali / Truck</span><strong>${p.trali} Trali · ${p.truck} Truck</strong></div>
                  <div class="stat-item"><span>Est. Billed</span><strong>${esc(formatINR(totalBilled))}</strong></div>
                  <div class="stat-item"><span>Jama Received</span><strong style="color:var(--emerald)">${esc(formatINR(p.jamaReceived))}</strong></div>
                </div>
                <div style="display:flex;justify-content:space-between;font-size:0.8rem;color:var(--text-muted);">
                  <span>Net (Billed − Jama):</span>
                  <strong style="font-family:var(--mono);color:${balance > 0 ? 'var(--crimson)' : 'var(--emerald)'}">
                    ${balance > 0 ? `Due ${formatINR(balance)}` : balance < 0 ? `Advance ${formatINR(Math.abs(balance))}` : 'Settled ₹0'}
                  </strong>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  }

  // ---------- View: Tractors & Drivers ----------
  function renderDriversView(filtered) {
    const map = new Map();
    function ensure(name) {
      const k = (name || 'Tractor').trim();
      if (!map.has(k)) {
        map.set(k, { name: k, trali: 0, truck: 0, dieselL: 0, dieselCash: 0, tripValue: 0, parties: new Set() });
      }
      return map.get(k);
    }

    filtered.forEach(e => {
      if (e.type === 'trip_work') {
        const d = ensure(e.driver);
        if (e.unit === 'truck') d.truck += Number(e.count) || 0;
        else d.trali += Number(e.count) || 0;
        d.tripValue += getEntryAmount(e);
        if (e.party) d.parties.add(e.party);
      } else if (e.type === 'diesel') {
        const m = (e.machine || '').trim();
        if (m && m !== 'JCB' && m !== 'JCB / General') {
          const d = ensure(m);
          d.dieselL += Number(e.liters) || 0;
          d.dieselCash += Number(e.amount) || 0;
        }
      }
    });

    const list = Array.from(map.values()).sort((a, b) => (b.trali + b.truck) - (a.trali + a.truck));
    if (list.length === 0) {
      return `<div class="empty-state"><h3>No tractor or driver logs match your filter</h3></div>`;
    }

    return `
      <div class="panel-card">
        <h2>Tractors, Drivers &amp; Trip Summary</h2>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Driver / Vehicle</th>
                <th class="num">Trali Count</th>
                <th class="num">Truck Count</th>
                <th class="num">Rated Trip Value</th>
                <th class="num">Diesel (L)</th>
                <th class="num">Diesel Cash (₹)</th>
                <th>Sites / Parties</th>
              </tr>
            </thead>
            <tbody>
              ${list
                .map(
                  d => `
                <tr>
                  <td><strong>${esc(d.name)}</strong></td>
                  <td class="num">${d.trali}</td>
                  <td class="num">${d.truck}</td>
                  <td class="num">${d.tripValue ? esc(formatINR(d.tripValue)) : '—'}</td>
                  <td class="num">${d.dieselL ? `${d.dieselL} L` : '—'}</td>
                  <td class="num">${d.dieselCash ? esc(formatINR(d.dieselCash)) : '—'}</td>
                  <td>${esc(Array.from(d.parties).join(', ') || '—')}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ---------- View: Diesel & Expenses ----------
  function renderDieselView(filtered) {
    const dieselRows = filtered.filter(e => e.type === 'diesel');
    const expRows = filtered.filter(e => e.type === 'expense');

    // Group expenses by person
    const byPerson = new Map();
    expRows.forEach(e => {
      const k = e.person || 'Other';
      byPerson.set(k, (byPerson.get(k) || 0) + (Number(e.amount) || 0));
    });

    const personSummaryHtml = Array.from(byPerson.entries())
      .sort((a, b) => b[1] - a[1])
      .map(
        ([person, amt]) => `
        <div class="kpi-card kpi-crimson">
          <div class="kpi-label">${esc(person)}</div>
          <div class="kpi-value">${esc(formatINR(amt))}</div>
          <div class="kpi-sub">Total expenses / advances</div>
        </div>
      `
      )
      .join('');

    return `
      ${personSummaryHtml ? `<div class="kpi-grid">${personSummaryHtml}</div>` : ''}
      <div class="panel-card">
        <h2>⛽ Diesel &amp; Fuel Log (${dieselRows.length} entries)</h2>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Machine / Driver</th>
                <th class="num">Liters</th>
                <th class="num">Amount (₹)</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${
                dieselRows.length
                  ? dieselRows
                      .map(
                        e => `
                <tr>
                  <td>${esc(formatDateDisplay(e.date))}</td>
                  <td><strong>${esc(e.machine || 'JCB')}</strong></td>
                  <td class="num">${e.liters ? `${e.liters} L` : '—'}</td>
                  <td class="num">${e.amount ? esc(formatINR(e.amount)) : '—'}</td>
                  <td>${esc(e.notes || '')}</td>
                  <td><button class="icon-btn" data-edit-id="${esc(e.id)}">✏️</button></td>
                </tr>
              `
                      )
                      .join('')
                  : '<tr><td colspan="6">No diesel entries in this filter.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>

      <div class="panel-card">
        <h2>💸 Staff Advances, Kist &amp; Repairs (${expRows.length} entries)</h2>
        <div class="data-table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Date</th>
                <th>Person / Item</th>
                <th>Category</th>
                <th class="num">Amount (₹)</th>
                <th>Notes</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              ${
                expRows.length
                  ? expRows
                      .map(
                        e => `
                <tr>
                  <td>${esc(formatDateDisplay(e.date))}</td>
                  <td><strong>${esc(e.person || 'General')}</strong></td>
                  <td>${esc(e.category || '')}</td>
                  <td class="num" style="color:var(--crimson);font-weight:700;">${esc(formatINR(e.amount))}</td>
                  <td>${esc(e.notes || '')}</td>
                  <td><button class="icon-btn" data-edit-id="${esc(e.id)}">✏️</button></td>
                </tr>
              `
                      )
                      .join('')
                  : '<tr><td colspan="6">No expense entries in this filter.</td></tr>'
              }
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ---------- View: Time & Rate Calculator ----------
  function renderCalculatorView() {
    return `
      <div class="panel-card" style="max-width:760px;">
        <h2>⏱ JCB Time Slot &amp; Trali Rate Calculator</h2>
        <p style="color:var(--text-muted);margin-top:0;">
          Enter time slots just like your notebook (e.g. <code>12:30</code> to <code>1:20</code>, <code>2:40</code> to <code>4:00</code>) to compute total minutes, hours, and bill amount.
        </p>

        <div class="form-grid-2" style="margin-bottom:12px;">
          <div class="field">
            <label for="calcParty">Party Name (optional, for saving)</label>
            <input type="text" id="calcParty" placeholder="e.g. Dinesh doctor" />
          </div>
          <div class="field">
            <label for="calcRate">JCB Rate (₹ / hour)</label>
            <input type="number" id="calcRate" value="1200" min="0" step="50" />
          </div>
        </div>

        <div class="slots-editor" id="calcSlotsBox">
          <div class="slot-input-row">
            <input type="text" class="calc-start" value="12:30" placeholder="Start (e.g. 12:30)" />
            <span>to</span>
            <input type="text" class="calc-end" value="1:20" placeholder="End (e.g. 1:20)" />
            <span class="slot-duration-tag">50 min</span>
            <button type="button" class="icon-btn del remove-calc-slot">✕</button>
          </div>
          <div class="slot-input-row">
            <input type="text" class="calc-start" value="2:40" placeholder="Start (e.g. 2:40)" />
            <span>to</span>
            <input type="text" class="calc-end" value="4:00" placeholder="End (e.g. 4:00)" />
            <span class="slot-duration-tag">1:20 hr</span>
            <button type="button" class="icon-btn del remove-calc-slot">✕</button>
          </div>
        </div>

        <div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap;">
          <button type="button" class="btn btn-ghost btn-sm" id="addCalcSlotBtn">+ Add Time Slot</button>
          <button type="button" class="btn btn-primary btn-sm" id="saveCalcToLedgerBtn">💾 Save as JCB Entry</button>
        </div>

        <div class="calc-summary-banner" id="calcBanner" style="margin-top:14px;"></div>
      </div>

      <div class="panel-card" style="max-width:760px;">
        <h2>🚛 Quick Trali / Truck Bill Calculator</h2>
        <div class="form-grid-3">
          <div class="field">
            <label for="traliCountCalc">Trali / Truck Count</label>
            <input type="number" id="traliCountCalc" value="10" min="0" />
          </div>
          <div class="field">
            <label for="traliRateCalc">Rate per Unit (₹)</label>
            <input type="number" id="traliRateCalc" value="325" min="0" />
          </div>
          <div class="field">
            <label>Total Amount</label>
            <div class="calc-summary-banner" id="traliCalcResult" style="margin:0;">₹3,250</div>
          </div>
        </div>
      </div>
    `;
  }

  function updateCalcOutput() {
    const box = document.getElementById('calcSlotsBox');
    if (!box) return;
    const rate = Number(document.getElementById('calcRate')?.value) || 0;
    let totalMin = 0;

    box.querySelectorAll('.slot-input-row').forEach(row => {
      const s = row.querySelector('.calc-start').value;
      const e = row.querySelector('.calc-end').value;
      const mins = calcSlotMinutes(s, e);
      totalMin += mins;
      row.querySelector('.slot-duration-tag').textContent = formatMinutes(mins);
    });

    const amt = Math.round((totalMin / 60) * rate);
    const banner = document.getElementById('calcBanner');
    if (banner) {
      banner.innerHTML = `
        <span>Total Time: ${esc(formatMinutes(totalMin))} (${totalMin} min)</span>
        <span>Total Bill: ${esc(formatINR(amt))}</span>
      `;
    }
  }

  // ---------- Main Render ----------
  function render() {
    populateMonthFilter();
    const filtered = getFilteredEntries();
    renderKPIs(filtered);

    const main = document.getElementById('mainContent');
    if (currentView === 'daily') main.innerHTML = renderDailyView(filtered);
    else if (currentView === 'parties') main.innerHTML = renderPartiesView(filtered);
    else if (currentView === 'drivers') main.innerHTML = renderDriversView(filtered);
    else if (currentView === 'diesel') main.innerHTML = renderDieselView(filtered);
    else if (currentView === 'calculator') {
      main.innerHTML = renderCalculatorView();
      updateCalcOutput();
    }
  }

  // ---------- Add / Edit Modal ----------
  function openEntryModal(entryId = null, prefill = {}) {
    const modal = document.getElementById('entryModal');
    const title = document.getElementById('entryModalTitle');
    const idInput = document.getElementById('entryId');
    const dateInput = document.getElementById('entryDate');
    const typeSelect = document.getElementById('entryType');
    const notesInput = document.getElementById('entryNotes');

    const existing = entryId ? entries.find(e => e.id === entryId) : null;
    title.textContent = existing ? 'Edit Entry' : 'Add New Entry';
    idInput.value = existing ? existing.id : '';
    dateInput.value = existing?.date || prefill.date || new Date().toISOString().slice(0, 10);
    typeSelect.value = existing?.type || prefill.type || 'jcb_work';
    notesInput.value = existing?.notes || prefill.notes || '';

    renderDynamicFields(typeSelect.value, existing || prefill);
    modal.hidden = false;
  }

  function renderDynamicFields(type, data = {}) {
    const box = document.getElementById('dynamicFields');
    if (type === 'jcb_work') {
      const slots = Array.isArray(data.slots) && data.slots.length ? data.slots : [{ start: '', end: '', minutes: 0 }];
      box.innerHTML = `
        <div class="form-grid-3">
          <div class="field">
            <label for="fParty">Party / Customer Name</label>
            <input type="text" id="fParty" value="${esc(data.party || '')}" placeholder="e.g. Dinesh doctor" required />
          </div>
          <div class="field">
            <label for="fRate">Rate (₹ / hour)</label>
            <input type="number" id="fRate" value="${data.ratePerHour ?? DEFAULT_JCB_RATE}" min="0" step="50" />
          </div>
          <div class="field">
            <label for="fIsJama">Status</label>
            <select id="fIsJama">
              <option value="false" ${!data.isJama ? 'selected' : ''}>Pending</option>
              <option value="true" ${data.isJama ? 'selected' : ''}>Jama ✓ (Settled)</option>
            </select>
          </div>
        </div>
        <div class="field">
          <label>JCB Time Slots</label>
          <div class="slots-editor" id="modalSlotsBox">
            ${slots
              .map(
                s => `
              <div class="slot-input-row">
                <input type="text" class="m-start" value="${esc(s.start || '')}" placeholder="Start (e.g. 12:30)" />
                <span>to</span>
                <input type="text" class="m-end" value="${esc(s.end || '')}" placeholder="End (e.g. 1:20)" />
                <span class="slot-duration-tag">${esc(formatMinutes(s.minutes || calcSlotMinutes(s.start, s.end)))}</span>
                <button type="button" class="icon-btn del remove-m-slot">✕</button>
              </div>
            `
              )
              .join('')}
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="addModalSlotBtn" style="margin-top:6px;width:fit-content;">+ Add Another Shift</button>
        </div>
        <div class="calc-summary-banner" id="modalJcbSummary"></div>
      `;
      updateModalJcbSummary();
    } else if (type === 'trip_work') {
      box.innerHTML = `
        <div class="form-grid-2">
          <div class="field">
            <label for="fParty">Party / Site Name</label>
            <input type="text" id="fParty" value="${esc(data.party || '')}" placeholder="e.g. Advocate Makundgad, Gagan sir" required />
          </div>
          <div class="field">
            <label for="fDriver">Tractor / Driver</label>
            <input type="text" id="fDriver" value="${esc(data.driver || '')}" placeholder="e.g. Chotu da, Mahesh da, Mahindra, Rakesh gami" />
          </div>
        </div>
        <div class="form-grid-3">
          <div class="field">
            <label for="fUnit">Unit Type</label>
            <select id="fUnit">
              <option value="trali" ${data.unit !== 'truck' ? 'selected' : ''}>Trali (Trolley)</option>
              <option value="truck" ${data.unit === 'truck' ? 'selected' : ''}>Truck</option>
            </select>
          </div>
          <div class="field">
            <label for="fCount">Count</label>
            <input type="number" id="fCount" value="${data.count ?? 1}" min="1" required />
          </div>
          <div class="field">
            <label for="fRateUnit">Rate per Unit (₹, optional)</label>
            <input type="number" id="fRateUnit" value="${data.ratePerUnit ?? ''}" min="0" placeholder="e.g. 325 or 600" />
          </div>
        </div>
        <div class="field">
          <label for="fIsJama">Status</label>
          <select id="fIsJama">
            <option value="false" ${!data.isJama ? 'selected' : ''}>Pending</option>
            <option value="true" ${data.isJama ? 'selected' : ''}>Jama ✓ (Settled)</option>
          </select>
        </div>
      `;
    } else if (type === 'diesel') {
      box.innerHTML = `
        <div class="form-grid-3">
          <div class="field">
            <label for="fMachine">Machine / Driver</label>
            <input type="text" id="fMachine" value="${esc(data.machine || 'JCB')}" placeholder="JCB, Tractor, Chotu da, Mahesh da..." required />
          </div>
          <div class="field">
            <label for="fLiters">Liters (optional)</label>
            <input type="number" id="fLiters" value="${data.liters ?? ''}" min="0" step="0.5" placeholder="e.g. 90" />
          </div>
          <div class="field">
            <label for="fAmount">Amount ₹ (optional)</label>
            <input type="number" id="fAmount" value="${data.amount ?? ''}" min="0" placeholder="e.g. 6000" />
          </div>
        </div>
      `;
    } else if (type === 'jama') {
      box.innerHTML = `
        <div class="form-grid-2">
          <div class="field">
            <label for="fParty">Party / Customer Name</label>
            <input type="text" id="fParty" value="${esc(data.party || '')}" placeholder="e.g. Sidhi ganj, Dinesh doctor" required />
          </div>
          <div class="field">
            <label for="fAmount">Jama Amount (₹)</label>
            <input type="number" id="fAmount" value="${data.amount ?? ''}" min="0" required />
          </div>
        </div>
      `;
    } else if (type === 'expense') {
      box.innerHTML = `
        <div class="form-grid-3">
          <div class="field">
            <label for="fPerson">Person / Machine</label>
            <input type="text" id="fPerson" value="${esc(data.person || '')}" placeholder="e.g. Kamal da, Suren da, Maintenance" required />
          </div>
          <div class="field">
            <label for="fCategory">Category</label>
            <select id="fCategory">
              ${['Advance / Cash', 'Kist', 'Recharge / Mobile', 'Sadi / Event', 'Tyre / Repair', 'Other']
                .map(c => `<option value="${c}" ${data.category === c ? 'selected' : ''}>${c}</option>`)
                .join('')}
            </select>
          </div>
          <div class="field">
            <label for="fAmount">Amount (₹)</label>
            <input type="number" id="fAmount" value="${data.amount ?? ''}" min="0" required />
          </div>
        </div>
      `;
    } else if (type === 'day_off') {
      box.innerHTML = `<p style="color:var(--text-muted);margin:0;">Record an off day or general note below.</p>`;
    }
  }

  function updateModalJcbSummary() {
    const box = document.getElementById('modalSlotsBox');
    const summary = document.getElementById('modalJcbSummary');
    if (!box || !summary) return;
    const rate = Number(document.getElementById('fRate')?.value) || 0;
    let totalMin = 0;

    box.querySelectorAll('.slot-input-row').forEach(row => {
      const s = row.querySelector('.m-start').value;
      const e = row.querySelector('.m-end').value;
      const mins = calcSlotMinutes(s, e);
      totalMin += mins;
      row.querySelector('.slot-duration-tag').textContent = formatMinutes(mins);
    });

    const amt = Math.round((totalMin / 60) * rate);
    summary.innerHTML = `<span>Total: ${esc(formatMinutes(totalMin))} (${totalMin} min)</span><span>Estimated Bill: ${esc(formatINR(amt))}</span>`;
  }

  // ---------- Party Statement Modal ----------
  function openPartyModal(partyName) {
    activePartyInModal = partyName;
    const filtered = getFilteredEntries();
    const partyEntries = filtered.filter(e => (e.party || '').trim().toLowerCase() === partyName.trim().toLowerCase());

    let jcbMin = 0,
      jcbBill = 0,
      trali = 0,
      truck = 0,
      tripBill = 0,
      jamaSum = 0;
    partyEntries.forEach(e => {
      if (e.type === 'jcb_work') {
        jcbMin += getJcbMinutes(e);
        jcbBill += getEntryAmount(e);
      } else if (e.type === 'trip_work') {
        if (e.unit === 'truck') truck += Number(e.count) || 0;
        else trali += Number(e.count) || 0;
        tripBill += getEntryAmount(e);
      } else if (e.type === 'jama') {
        jamaSum += Number(e.amount) || 0;
      }
    });

    document.getElementById('partyModalTitle').textContent = `${partyName} — Khata Statement`;
    document.getElementById('partyModalSub').textContent = `JCB: ${formatMinutes(jcbMin)} (${formatINR(jcbBill)}) · Trali: ${trali} · Truck: ${truck} · Jama: ${formatINR(jamaSum)}`;

    const rows = partyEntries
      .sort((a, b) => a.date.localeCompare(b.date))
      .map(e => {
        let desc = '';
        if (e.type === 'jcb_work') {
          desc = `JCB (${(e.slots || []).map(s => `${s.start}-${s.end}`).join(', ')}) = ${formatMinutes(getJcbMinutes(e))}`;
        } else if (e.type === 'trip_work') {
          desc = `${e.count} ${e.unit} (${e.driver || 'Tractor'})`;
        } else if (e.type === 'jama') {
          desc = `Jama Received ✓`;
        }
        const amt = getEntryAmount(e);
        return `
          <tr>
            <td>${esc(formatDateDisplay(e.date))}</td>
            <td>${esc(desc)}${e.notes ? `<div class="entry-sub">${esc(e.notes)}</div>` : ''}</td>
            <td class="num">${e.type === 'jama' ? `<span style="color:var(--emerald)">+${esc(formatINR(amt))}</span>` : amt ? esc(formatINR(amt)) : '—'}</td>
            <td>${e.type === 'jama' ? 'Received' : e.isJama ? 'Jama ✓' : 'Pending'}</td>
          </tr>
        `;
      })
      .join('');

    document.getElementById('partyModalBody').innerHTML = `
      <div class="data-table-wrap">
        <table class="data-table">
          <thead>
            <tr>
              <th>Date</th>
              <th>Work / Payment</th>
              <th class="num">Amount</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>${rows || '<tr><td colspan="4">No entries</td></tr>'}</tbody>
        </table>
      </div>
    `;
    document.getElementById('partyModal').hidden = false;
  }

  // ---------- Smart Raw Note Parser ----------
  function parseRawNote(text, defaultDate, defaultRate) {
    const months = {
      jan: '01', january: '01', feb: '02', february: '02', mar: '03', march: '03',
      apr: '04', april: '04', may: '05', jun: '06', june: '06',
      jul: '07', july: '07', aug: '08', august: '08', sep: '09', september: '09',
      oct: '10', october: '10', nov: '11', november: '11', dec: '12', december: '12'
    };

    const year = (defaultDate || new Date().toISOString().slice(0, 10)).slice(0, 4);
    let currentDate = defaultDate || new Date().toISOString().slice(0, 10);
    let currentParty = 'General';
    const results = [];

    const lines = text.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    for (const rawLine of lines) {
      let line = rawLine;

      // Skip "Total" summary lines
      if (/^total\b/i.test(line) || /\d+\*\d+\s*=/.test(line)) continue;

      // Check date prefix like "1 may", "May 17", "26 may off", "25 off"
      const dateMatch1 = line.match(/^(\d{1,2})\s+(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|nov|november|dec|december)\b(.*)/i);
      const dateMatch2 = line.match(/^(jan|january|feb|february|mar|march|apr|april|may|jun|june|jul|july|aug|august|sep|september|oct|october|nov|november|dec|december)\s+(\d{1,2})\b(.*)/i);

      if (dateMatch1) {
        const d = String(parseInt(dateMatch1[1], 10)).padStart(2, '0');
        const m = months[dateMatch1[2].toLowerCase()];
        currentDate = `${year}-${m}-${d}`;
        currentParty = 'General';
        line = dateMatch1[3].trim();
        if (!line) continue;
      } else if (dateMatch2) {
        const m = months[dateMatch2[1].toLowerCase()];
        const d = String(parseInt(dateMatch2[2], 10)).padStart(2, '0');
        currentDate = `${year}-${m}-${d}`;
        currentParty = 'General';
        line = dateMatch2[3].trim();
        if (!line) continue;
      }

      // Check off day e.g. "25 off"
      const offMatch = line.match(/^(\d{1,2})?\s*off$/i);
      if (offMatch) {
        if (offMatch[1]) {
          currentDate = currentDate.slice(0, 8) + String(parseInt(offMatch[1], 10)).padStart(2, '0');
        }
        results.push({ id: uid(), date: currentDate, type: 'day_off', notes: rawLine });
        continue;
      }

      // Check time slot e.g. "12:30 to 1:20"
      const timeMatch = line.match(/^(?:(.+?)\s+)?(\d{1,2}[:;.]\d{2})\s+to\s+(\d{1,2}[:;.]\d{2}(?:\s*(?:am|pm))?)(.*)$/i);
      if (timeMatch) {
        const maybeParty = (timeMatch[1] || '').trim();
        if (maybeParty && !/^\d/.test(maybeParty)) {
          currentParty = maybeParty;
        }
        const s = timeMatch[2].replace(';', ':');
        const e = timeMatch[3].replace(';', ':');
        const tail = (timeMatch[4] || '').trim();
        const isJama = /\bjama\b/i.test(tail);
        const mins = calcSlotMinutes(s, e);

        // Merge with previous jcb_work if same date + party
        const prev = results[results.length - 1];
        if (prev && prev.type === 'jcb_work' && prev.date === currentDate && prev.party === currentParty) {
          prev.slots.push({ start: s, end: e, minutes: mins });
          if (isJama) prev.isJama = true;
        } else {
          results.push({
            id: uid(),
            date: currentDate,
            type: 'jcb_work',
            party: currentParty,
            ratePerHour: defaultRate || DEFAULT_JCB_RATE,
            isJama,
            slots: [{ start: s, end: e, minutes: mins }],
            notes: tail.replace(/\bjama\b/gi, '').replace(/^=\s*[\d:]+\s*(min)?/i, '').trim()
          });
        }
        continue;
      }

      // Check Diesel liter line e.g. "90 jcb. 20 tractor" or "85 liter"
      if (/\bliter\b/i.test(line) || /\bdiesel\b/i.test(line)) {
        const literMatches = [...line.matchAll(/(\d+(?:\.\d+)?)\s*(?:liter|l)?\s*(jcb|tractor|mahesh da|chotu da|mahindra)?/gi)];
        const rupeeMatch = line.match(/(\d{3,6})/);
        if (/\bliter\b/i.test(line) && literMatches.length) {
          const lit = parseFloat(literMatches[0][1]);
          const mach = literMatches[0][2] || (/tractor/i.test(line) ? 'Tractor' : 'JCB');
          results.push({ id: uid(), date: currentDate, type: 'diesel', machine: mach, liters: lit, amount: null, notes: rawLine });
          continue;
        } else if (rupeeMatch) {
          const amt = parseInt(rupeeMatch[1], 10);
          let mach = 'JCB';
          if (/mahesh/i.test(line)) mach = 'Mahesh da';
          else if (/chotu/i.test(line)) mach = 'Chotu da';
          else if (/mohan/i.test(line)) mach = 'Mohan da';
          results.push({ id: uid(), date: currentDate, type: 'diesel', machine: mach, liters: null, amount: amt, notes: rawLine });
          continue;
        }
      }

      // Check Kamal da / Suren da / Tyre expense
      if (/\b(kamal|suren|tyre|kist|recharge|mobile|sadi)\b/i.test(line)) {
        const amtMatch = line.match(/(\d[\d,]*)/);
        if (amtMatch) {
          const amt = parseInt(amtMatch[1].replace(/,/g, ''), 10);
          let person = 'Maintenance';
          if (/kamal/i.test(line)) person = 'Kamal da';
          else if (/suren/i.test(line)) person = 'Suren da';
          let category = 'Advance / Cash';
          if (/kist/i.test(line)) category = 'Kist';
          else if (/recharge|mobile/i.test(line)) category = 'Recharge / Mobile';
          else if (/sadi/i.test(line)) category = 'Sadi / Event';
          else if (/tyre/i.test(line)) category = 'Tyre / Repair';
          results.push({ id: uid(), date: currentDate, type: 'expense', person, category, amount: amt, notes: rawLine });
          continue;
        }
      }

      // Check Jama cash receipt e.g. "Dinesh doctor 8000 jama" or "20000 ✓"
      if ((/\bjama\b/i.test(line) || /✓/.test(line)) && /\b\d{3,6}\b/.test(line.replace(/,/g, ''))) {
        const cleanNum = line.replace(/,/g, '');
        const amtMatch = cleanNum.match(/(\d{3,6})/);
        if (amtMatch) {
          const amt = parseInt(amtMatch[1], 10);
          const party = line.replace(/[\d,]+/g, '').replace(/\bjama\b/gi, '').replace(/✓/g, '').trim() || currentParty;
          results.push({ id: uid(), date: currentDate, type: 'jama', party, amount: amt, verified: true, notes: rawLine });
          continue;
        }
      }

      // Check Trali / Truck line e.g. "Pankaj Chapda 10 truck", "Chotu da 6 trali", "Vashu Guradiya 4 trali"
      const tripMatch = line.match(/^(.+?)\s+(\d+)\s*(trali|truck|pass|gagan|khait)?(.*)$/i);
      if (tripMatch && /\b(trali|truck|chotu|mahesh|mahindra|rakesh|ashok|vashu|pankaj|vijay|kishor)\b/i.test(line)) {
        const who = tripMatch[1].trim();
        const cnt = parseInt(tripMatch[2], 10);
        const unit = /truck/i.test(line) ? 'truck' : 'trali';
        const isDriver = /^(chotu da|mahesh da|mahindra|rakesh|ashok da)$/i.test(who);
        results.push({
          id: uid(),
          date: currentDate,
          type: 'trip_work',
          party: isDriver ? currentParty : who,
          driver: isDriver ? who : unit === 'truck' ? 'Truck' : 'Tractor',
          unit,
          count: cnt,
          ratePerUnit: null,
          isJama: /\bjama\b/i.test(line),
          notes: rawLine
        });
        continue;
      }

      // Otherwise treat line as party header for subsequent lines
      if (!/^\d+$/.test(line)) {
        currentParty = line.replace(/\bjama\b/gi, '').trim() || currentParty;
      }
    }

    return results;
  }

  // ---------- Event Bindings ----------
  function bindEvents() {
    // Tabs
    document.querySelectorAll('.tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        document.querySelectorAll('.tab-btn').forEach(b => {
          b.classList.remove('active');
          b.setAttribute('aria-selected', 'false');
        });
        btn.classList.add('active');
        btn.setAttribute('aria-selected', 'true');
        currentView = btn.dataset.view;
        render();
      });
    });

    // Filters
    ['searchInput', 'monthFilter', 'typeFilter', 'statusFilter'].forEach(id => {
      document.getElementById(id).addEventListener('input', render);
      document.getElementById(id).addEventListener('change', render);
    });

    // Topbar actions
    document.getElementById('openAddModalBtn').addEventListener('click', () => openEntryModal());
    document.getElementById('openPasteModalBtn').addEventListener('click', () => {
      document.getElementById('pasteDefaultDate').value = new Date().toISOString().slice(0, 10);
      document.getElementById('parsePreviewArea').hidden = true;
      document.getElementById('commitParsedBtn').disabled = true;
      parsedPreviewItems = [];
      document.getElementById('pasteModal').hidden = false;
    });

    // Data Dropdown
    const toolsBtn = document.getElementById('toolsMenuBtn');
    const toolsMenu = document.getElementById('toolsMenu');
    toolsBtn.addEventListener('click', e => {
      e.stopPropagation();
      toolsMenu.classList.toggle('open');
    });
    document.addEventListener('click', () => toolsMenu.classList.remove('open'));

    // Export JSON
    document.getElementById('exportJsonBtn').addEventListener('click', () => {
      const blob = new Blob([JSON.stringify(entries, null, 2)], { type: 'application/json' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `jcb-khata-backup-${new Date().toISOString().slice(0, 10)}.json`;
      a.click();
      showToast('Backup JSON downloaded');
    });

    // Import JSON
    document.getElementById('importJsonBtn').addEventListener('click', () => {
      document.getElementById('importFileInput').click();
    });
    document.getElementById('importFileInput').addEventListener('change', e => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const data = JSON.parse(reader.result);
          if (!Array.isArray(data)) throw new Error('Invalid JSON format');
          entries = data;
          saveData();
          render();
          showToast(`Imported ${entries.length} entries!`);
        } catch (err) {
          alert('Could not import file: ' + err.message);
        }
      };
      reader.readAsText(file);
      e.target.value = '';
    });

    // Export CSV
    document.getElementById('exportCsvBtn').addEventListener('click', () => {
      const headers = ['Date', 'Type', 'Party', 'Driver/Machine/Person', 'Count/Liters/Minutes', 'Rate', 'Amount_INR', 'Status', 'Notes'];
      const rows = entries.map(e => {
        const who = e.driver || e.machine || e.person || '';
        let qty = '';
        let rate = '';
        if (e.type === 'jcb_work') {
          qty = `${getJcbMinutes(e)} min`;
          rate = e.ratePerHour || '';
        } else if (e.type === 'trip_work') {
          qty = `${e.count} ${e.unit}`;
          rate = e.ratePerUnit || '';
        } else if (e.type === 'diesel') {
          qty = e.liters ? `${e.liters} L` : '';
        }
        const status = e.type === 'jama' ? 'Received' : e.isJama ? 'Jama' : 'Pending';
        const vals = [e.date, e.type, e.party || '', who, qty, rate, getEntryAmount(e) || '', status, e.notes || ''];
        return vals.map(v => `"${String(v).replace(/"/g, '""')}"`).join(',');
      });
      const csv = [headers.join(','), ...rows].join('\n');
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `jcb-khata-${new Date().toISOString().slice(0, 10)}.csv`;
      a.click();
      showToast('CSV exported for Excel');
    });

    // Print
    document.getElementById('printLedgerBtn').addEventListener('click', () => window.print());

    // Restore Sample Data
    document.getElementById('resetSampleBtn').addEventListener('click', () => {
      if (confirm('Restore all May sample data? This replaces your current saved entries.')) {
        entries = JSON.parse(JSON.stringify(window.JCB_SAMPLE_DATA || []));
        saveData();
        render();
        showToast('May sample data restored');
      }
    });

    // Clear All
    document.getElementById('clearAllBtn').addEventListener('click', () => {
      if (confirm('Delete ALL entries from this browser? (Tip: Export JSON backup first!)')) {
        entries = [];
        saveData();
        render();
        showToast('All data cleared');
      }
    });

    // Close modals
    document.querySelectorAll('[data-close]').forEach(btn => {
      btn.addEventListener('click', () => {
        document.getElementById(btn.dataset.close).hidden = true;
      });
    });

    // Entry type switch inside modal
    document.getElementById('entryType').addEventListener('change', e => {
      renderDynamicFields(e.target.value, {});
    });

    // Dynamic modal slot actions
    document.getElementById('dynamicFields').addEventListener('click', e => {
      if (e.target.id === 'addModalSlotBtn') {
        const box = document.getElementById('modalSlotsBox');
        const row = document.createElement('div');
        row.className = 'slot-input-row';
        row.innerHTML = `
          <input type="text" class="m-start" placeholder="Start (e.g. 2:40)" />
          <span>to</span>
          <input type="text" class="m-end" placeholder="End (e.g. 4:00)" />
          <span class="slot-duration-tag">0 min</span>
          <button type="button" class="icon-btn del remove-m-slot">✕</button>
        `;
        box.appendChild(row);
      } else if (e.target.classList.contains('remove-m-slot')) {
        const box = document.getElementById('modalSlotsBox');
        if (box.querySelectorAll('.slot-input-row').length > 1) {
          e.target.closest('.slot-input-row').remove();
          updateModalJcbSummary();
        }
      }
    });

    document.getElementById('dynamicFields').addEventListener('input', e => {
      if (e.target.classList.contains('m-start') || e.target.classList.contains('m-end') || e.target.id === 'fRate') {
        updateModalJcbSummary();
      }
    });

    // Save Entry Form
    document.getElementById('entryForm').addEventListener('submit', e => {
      e.preventDefault();
      const id = document.getElementById('entryId').value;
      const date = document.getElementById('entryDate').value;
      const type = document.getElementById('entryType').value;
      const notes = document.getElementById('entryNotes').value.trim();

      const item = { id: id || uid(), date, type, notes };

      if (type === 'jcb_work') {
        item.party = document.getElementById('fParty').value.trim();
        item.ratePerHour = Number(document.getElementById('fRate').value) || 0;
        item.isJama = document.getElementById('fIsJama').value === 'true';
        item.slots = [];
        document.querySelectorAll('#modalSlotsBox .slot-input-row').forEach(row => {
          const start = row.querySelector('.m-start').value.trim();
          const end = row.querySelector('.m-end').value.trim();
          if (start || end) {
            item.slots.push({ start, end, minutes: calcSlotMinutes(start, end) });
          }
        });
      } else if (type === 'trip_work') {
        item.party = document.getElementById('fParty').value.trim();
        item.driver = document.getElementById('fDriver').value.trim() || 'Tractor';
        item.unit = document.getElementById('fUnit').value;
        item.count = Number(document.getElementById('fCount').value) || 0;
        const r = document.getElementById('fRateUnit').value;
        item.ratePerUnit = r ? Number(r) : null;
        item.isJama = document.getElementById('fIsJama').value === 'true';
      } else if (type === 'diesel') {
        item.machine = document.getElementById('fMachine').value.trim();
        const l = document.getElementById('fLiters').value;
        const a = document.getElementById('fAmount').value;
        item.liters = l ? Number(l) : null;
        item.amount = a ? Number(a) : null;
      } else if (type === 'jama') {
        item.party = document.getElementById('fParty').value.trim();
        item.amount = Number(document.getElementById('fAmount').value) || 0;
        item.verified = true;
      } else if (type === 'expense') {
        item.person = document.getElementById('fPerson').value.trim();
        item.category = document.getElementById('fCategory').value;
        item.amount = Number(document.getElementById('fAmount').value) || 0;
      }

      if (id) {
        const idx = entries.findIndex(x => x.id === id);
        if (idx !== -1) entries[idx] = item;
      } else {
        entries.push(item);
      }

      saveData();
      document.getElementById('entryModal').hidden = true;
      render();
    });

    // Main content delegated clicks (edit, delete, toggle jama, party link, calculator)
    const main = document.getElementById('mainContent');
    main.addEventListener('click', e => {
      const editBtn = e.target.closest('[data-edit-id]');
      if (editBtn) {
        openEntryModal(editBtn.dataset.editId);
        return;
      }

      const delBtn = e.target.closest('[data-delete-id]');
      if (delBtn) {
        if (confirm('Delete this entry?')) {
          entries = entries.filter(x => x.id !== delBtn.dataset.deleteId);
          saveData();
          render();
        }
        return;
      }

      const jamaBtn = e.target.closest('[data-toggle-jama]');
      if (jamaBtn) {
        const item = entries.find(x => x.id === jamaBtn.dataset.toggleJama);
        if (item) {
          item.isJama = !item.isJama;
          saveData();
          render();
        }
        return;
      }

      const partyLink = e.target.closest('[data-open-party]');
      if (partyLink) {
        e.preventDefault();
        openPartyModal(partyLink.dataset.openParty);
        return;
      }

      const quickAdd = e.target.closest('[data-quick-add-date]');
      if (quickAdd) {
        openEntryModal(null, { date: quickAdd.dataset.quickAddDate });
        return;
      }

      if (e.target.id === 'toggleSortBtn') {
        sortDesc = !sortDesc;
        render();
        return;
      }

      // Calculator buttons
      if (e.target.id === 'addCalcSlotBtn') {
        const box = document.getElementById('calcSlotsBox');
        const row = document.createElement('div');
        row.className = 'slot-input-row';
        row.innerHTML = `
          <input type="text" class="calc-start" placeholder="Start (e.g. 4:10)" />
          <span>to</span>
          <input type="text" class="calc-end" placeholder="End (e.g. 5:30)" />
          <span class="slot-duration-tag">0 min</span>
          <button type="button" class="icon-btn del remove-calc-slot">✕</button>
        `;
        box.appendChild(row);
        return;
      }

      if (e.target.classList.contains('remove-calc-slot')) {
        const box = document.getElementById('calcSlotsBox');
        if (box.querySelectorAll('.slot-input-row').length > 1) {
          e.target.closest('.slot-input-row').remove();
          updateCalcOutput();
        }
        return;
      }

      if (e.target.id === 'saveCalcToLedgerBtn') {
        const party = document.getElementById('calcParty').value.trim() || 'General';
        const rate = Number(document.getElementById('calcRate').value) || DEFAULT_JCB_RATE;
        const slots = [];
        document.querySelectorAll('#calcSlotsBox .slot-input-row').forEach(r => {
          const s = r.querySelector('.calc-start').value.trim();
          const en = r.querySelector('.calc-end').value.trim();
          if (s && en) slots.push({ start: s, end: en, minutes: calcSlotMinutes(s, en) });
        });
        if (!slots.length) return showToast('Add at least one valid time slot');
        openEntryModal(null, { type: 'jcb_work', party, ratePerHour: rate, slots });
      }
    });

    main.addEventListener('input', e => {
      if (
        e.target.classList.contains('calc-start') ||
        e.target.classList.contains('calc-end') ||
        e.target.id === 'calcRate'
      ) {
        updateCalcOutput();
      }
      if (e.target.id === 'traliCountCalc' || e.target.id === 'traliRateCalc') {
        const c = Number(document.getElementById('traliCountCalc').value) || 0;
        const r = Number(document.getElementById('traliRateCalc').value) || 0;
        document.getElementById('traliCalcResult').textContent = formatINR(c * r);
      }
    });

    // Quick Jama from Party Modal
    document.getElementById('quickPartyJamaBtn').addEventListener('click', () => {
      document.getElementById('partyModal').hidden = true;
      openEntryModal(null, { type: 'jama', party: activePartyInModal || '' });
    });

    // Smart Paste Parser
    document.getElementById('parsePreviewBtn').addEventListener('click', () => {
      const text = document.getElementById('pasteTextarea').value;
      const defDate = document.getElementById('pasteDefaultDate').value;
      const defRate = Number(document.getElementById('pasteDefaultRate').value) || DEFAULT_JCB_RATE;
      parsedPreviewItems = parseRawNote(text, defDate, defRate);

      const area = document.getElementById('parsePreviewArea');
      const commitBtn = document.getElementById('commitParsedBtn');
      area.hidden = false;

      if (!parsedPreviewItems.length) {
        area.innerHTML = '<p style="margin:0;color:var(--crimson);">Could not detect structured entries. Check format and try again.</p>';
        commitBtn.disabled = true;
        return;
      }

      area.innerHTML = parsedPreviewItems
        .map(item => {
          let summary = '';
          if (item.type === 'jcb_work') summary = `JCB · ${item.party} · ${formatMinutes(getJcbMinutes(item))}`;
          else if (item.type === 'trip_work') summary = `${item.count} ${item.unit} · ${item.party} (${item.driver})`;
          else if (item.type === 'diesel') summary = `Diesel · ${item.machine} · ${item.liters ? item.liters + 'L' : formatINR(item.amount)}`;
          else if (item.type === 'jama') summary = `Jama · ${item.party} · ${formatINR(item.amount)}`;
          else if (item.type === 'expense') summary = `Expense · ${item.person} (${item.category}) · ${formatINR(item.amount)}`;
          else summary = `Off Day · ${item.notes}`;

          return `<div class="preview-item"><strong>${esc(formatDateDisplay(item.date))}</strong><span>${esc(summary)}</span></div>`;
        })
        .join('');
      commitBtn.disabled = false;
      commitBtn.textContent = `Add ${parsedPreviewItems.length} Entries to Ledger`;
    });

    document.getElementById('commitParsedBtn').addEventListener('click', () => {
      if (!parsedPreviewItems.length) return;
      entries.push(...parsedPreviewItems);
      saveData();
      document.getElementById('pasteModal').hidden = true;
      document.getElementById('pasteTextarea').value = '';
      render();
      showToast(`Added ${parsedPreviewItems.length} entries from note!`);
      parsedPreviewItems = [];
    });
  }

  // ---------- Init ----------
  document.addEventListener('DOMContentLoaded', () => {
    loadData();
    bindEvents();
    render();
  });
})();

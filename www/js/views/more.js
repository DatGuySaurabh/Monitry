(function (globalScope) {
  'use strict';
  var S = (globalScope.Spendly = globalScope.Spendly || {});

  function renderMore(state, ui) {
    var ST = S.STORE;
    var C = S.CONSTANTS;
    var IC = S.ICONS;
    var H = S.VIEWS.home;
    var set = state.set;
    var freqName = { d: 'Daily', w: 'Weekly', m: 'Monthly', y: 'Yearly' };
    var catBudTotal = Object.keys(state.cb || {}).reduce(function (s, k) { return s + (Number(state.cb[k]) || 0); }, 0);
    var pickedIcon = (ui && ui.newCatIcon) || 'tag';
    var iconsOpen = Boolean(ui && ui.moreIconsOpen);
    var sec = (ui && ui.settingsSection) || 'all';
    var showSec = function (id) { return sec === 'all' || sec === id; };

    var html = '<div class="topbar"><h1>Settings</h1>' +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (set.pinHash ? '<button type="button" class="pill-btn" data-action="lock-now">' + IC.svg('lock', 13) + ' Lock</button>' : '') +
      '<button type="button" class="pill-btn" data-action="nav" data-tab="home">Done</button>' +
      '</div></div>';

    // Section tabs to divide settings cleanly
    var sections = [
      ['all', 'All'],
      ['general', 'General & Budgets'],
      ['alerts', 'Notifications & Lock'],
      ['cats', 'Categories'],
      ['data', 'Import & Backup']
    ];
    html += '<div class="chip-scroll settings-tabs" role="tablist" aria-label="Settings sections">' +
      sections.map(function (s) {
        var on = sec === s[0];
        return '<button type="button" role="tab" aria-selected="' + (on ? 'true' : 'false') + '" class="chip-btn ' + (on ? 'on' : '') + '" data-action="set-settings-sec" data-val="' + s[0] + '">' + s[1] + '</button>';
      }).join('') +
      '</div>';

    if (showSec('general')) {
      html += '<div class="settings-sec-label">General &amp; Budgets</div>';
      html += '<div class="card"><h2>Currency &amp; calendar</h2>' +
        '<div class="grid-2">' +
        '<div><label for="cur-sel">Currency</label><select id="cur-sel" style="margin-bottom:0">' +
        [['₹', '₹ Rupee (INR)'], ['$', '$ Dollar (USD)'], ['€', '€ Euro (EUR)']].map(function (c) {
          return '<option value="' + c[0] + '" ' + (set.currency === c[0] ? 'selected' : '') + '>' + c[1] + '</option>';
        }).join('') +
        '</select></div>' +
        '<div><label for="ws-sel">Week starts</label><select id="ws-sel" style="margin-bottom:0">' +
        '<option value="1" ' + (set.weekStart === 1 ? 'selected' : '') + '>Monday</option>' +
        '<option value="0" ' + (set.weekStart === 0 ? 'selected' : '') + '>Sunday</option>' +
        '</select></div></div></div>';

      html += '<div class="card"><h2>Budgets</h2>' +
        '<label for="bud">Monthly overall budget (' + ST.esc(set.currency) + ')</label>' +
        '<input id="bud" type="number" inputmode="decimal" value="' + (state.budget || '') + '" placeholder="e.g. 40000">' +
        '<button type="button" class="btn" data-action="save-budget">Save monthly budget</button>' +
        '<details style="margin-top:12px"><summary style="font-weight:700;cursor:pointer;padding:6px 0">Per-category monthly budgets' +
        (catBudTotal > 0 ? ' <span class="k">(' + ST.formatMoney(catBudTotal, set) + ' allocated)</span>' : '') + '</summary>' +
        '<div style="margin-top:10px">' +
        Object.keys(state.cats.e).map(function (c) {
          var meta = H.catMeta(state, 'e', c);
          return '<label for="cb_' + ST.esc(c) + '" style="display:flex;align-items:center;gap:6px"><span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], c, 14) + '</span> ' + ST.esc(c) + '</label>' +
            '<input type="number" inputmode="decimal" data-cb-cat="' + ST.esc(c) + '" id="cb_' + ST.esc(c) + '" value="' + (state.cb[c] || '') + '" placeholder="No limit">';
        }).join('') +
        '<button type="button" class="btn alt" data-action="save-cat-budgets">Save category budgets</button>' +
        '</div></details></div>';

      html += '<div class="card"><h2>Carry over</h2>' +
        '<label class="check-row"><input type="checkbox" id="set-carry" ' + (set.carry ? 'checked' : '') + '><span><b>Carry over balance</b><br><span class="k">Every day, week, month and year starts with the balance left from before (including opening balances).</span></span></label>' +
        '<label class="check-row"><input type="checkbox" id="set-bcarry" ' + (set.bcarry ? 'checked' : '') + '><span><b>Carry over monthly budget</b><br><span class="k">Unspent monthly budget rolls into next month; overspending reduces it.</span></span></label>' +
        '</div>';
    }

    if (showSec('alerts')) {
      html += '<div class="settings-sec-label">Notifications &amp; Security</div>';
      html += '<div class="card"><h2>Notifications</h2>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-bill" ' + (set.notifBillDue !== false ? 'checked' : '') + '><span><b>Credit card bill due alerts</b><br><span class="k">Show reminders on Home and Accounts when a card bill is due within 7 days.</span></span></label>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-budget" ' + (set.notifBudget !== false ? 'checked' : '') + '><span><b>Monthly budget warnings</b><br><span class="k">Highlight alerts when spending reaches 85% or exceeds your monthly budget.</span></span></label>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-rec" ' + (set.notifRecurring !== false ? 'checked' : '') + '><span><b>Repeating transaction updates</b><br><span class="k">Keep automatic repeating bill and income alerts active.</span></span></label>' +
        '</div>';

      html += '<div class="card"><h2>App PIN lock</h2>' +
        '<p class="k" style="margin-top:0">Protect your balances on this device with a 4-digit PIN.</p>' +
        (set.pinHash
          ? '<label class="check-row"><input type="checkbox" id="set-lock-open" ' + (set.lockOnOpen ? 'checked' : '') + '><span>Require PIN every time ' + ST.esc(C.APP_NAME) + ' opens</span></label>' +
            '<div class="btn-row"><button type="button" class="btn alt" data-action="setup-pin">Change PIN</button>' +
            '<button type="button" class="btn del" data-action="remove-pin">Remove PIN</button></div>'
          : '<button type="button" class="btn alt" data-action="setup-pin">Set 4-digit PIN</button>') +
        '</div>';
    }

    if (showSec('cats')) {
      html += '<div class="settings-sec-label">Categories &amp; Repeating</div>';
      html += '<div class="card"><h2>Repeating transactions</h2>' +
        (state.rec.length
          ? state.rec.map(function (r, idx) {
              var fn = freqName[r.freq || 'm'] || 'Monthly';
              return '<div class="leg">' +
                '<span class="leg-name"><b>' + ST.esc(r.c) + '</b>' + (r.n ? ' · ' + ST.esc(r.n) : '') + '<br><small class="k">' + ST.esc(fn) + ' · ' + ST.formatMoney(r.a, set) + ' · ' + ST.esc(H.accById(state, r.ac).name) + '</small></span>' +
                '<button type="button" class="pill-btn sp" data-action="del-rec" data-idx="' + idx + '">Remove</button>' +
                '</div>';
            }).join('')
          : '<p class="k" style="margin:0">None yet. Pick a repeat interval when adding an expense or income.</p>') +
        '</div>';

      html += '<div class="card"><div class="card-head" style="margin-bottom:4px"><h2>Categories</h2>' +
        '<button type="button" class="pill-btn" data-action="merge-default-cats">+ Load presets</button></div>' +
        '<p class="k" style="margin-top:0">Tap a category to remove it (past entries keep their label).</p>' +
        [['e', 'Expense categories', state.cats.e], ['i', 'Income categories', state.cats.i]].map(function (grp) {
          return '<div class="k" style="margin:8px 0 5px">' + grp[1] + '</div><div class="chips">' +
            Object.keys(grp[2]).map(function (c) {
              var meta = grp[2][c];
              return '<button type="button" data-action="del-cat" data-kind="' + grp[0] + '" data-name="' + ST.esc(c) + '">' +
                '<span style="color:' + ST.esc(meta[0]) + '">' + IC.renderCategoryIcon(meta[1], c, 14) + '</span> ' + ST.esc(c) + ' ' + IC.svg('close', 12) + '</button>';
            }).join('') + '</div>';
        }).join('') +
        '<div style="border-top:1px solid var(--line);padding-top:10px;margin-top:6px">' +
        '<label for="cn">Add custom category</label>' +
        '<div style="display:flex;gap:6px;align-items:stretch;margin-bottom:8px">' +
        '<button type="button" class="icon-btn" data-action="toggle-more-icons" aria-expanded="' + (iconsOpen ? 'true' : 'false') + '" aria-label="Choose category icon" style="min-width:46px;min-height:44px;gap:4px;display:inline-flex;align-items:center;justify-content:center;padding:0 8px">' +
        IC.renderCategoryIcon(pickedIcon, 'tag', 17) + IC.svg('chevDown', 12) + '</button>' +
        '<input id="ce" type="hidden" value="' + ST.esc(pickedIcon) + '">' +
        '<input id="cn" placeholder="Category name" style="margin-bottom:0;flex:1">' +
        '<input id="cc" aria-label="Category color" type="color" value="#3a5ba0" style="width:48px;padding:3px;margin-bottom:0">' +
        '</div>' +
        (iconsOpen
          ? '<div class="dropdown-panel" style="margin-bottom:10px">' +
            '<div class="k" style="margin-bottom:6px">Pick an icon (' + IC.PICKER_ICONS.length + ' available)</div>' +
            '<div class="icon-picker-grid">' + IC.PICKER_ICONS.map(function (ik) {
              return '<button type="button" class="icon-tile ' + (pickedIcon === ik ? 'on' : '') + '" data-action="pick-cat-icon" data-icon="' + ik + '" aria-label="Icon ' + ik + '">' + IC.svg(ik, 17) + '</button>';
            }).join('') + '</div></div>'
          : '') +
        '<div class="seg" style="margin-bottom:0">' +
        '<button type="button" data-action="add-cat" data-kind="e">Add expense</button>' +
        '<button type="button" data-action="add-cat" data-kind="i">Add income</button>' +
        '</div></div></div>';
    }

    if (showSec('data')) {
      html += '<div class="settings-sec-label">Import, Export &amp; Backup</div>';
      html += '<div class="card"><h2>Import &amp; export</h2>' +
        '<p class="k" style="margin-top:0">Import MyMoney (<code>export_*.csv</code>) or ' + ST.esc(C.APP_NAME) + ' CSV directly, or export for spreadsheets.</p>' +
        '<button type="button" class="btn" data-action="open-import">Import CSV (MyMoney / ' + ST.esc(C.APP_NAME) + ')</button>' +
        '<div class="btn-row" style="margin-top:8px">' +
        '<button type="button" class="btn alt" data-action="copy-csv">Copy CSV</button>' +
        '<button type="button" class="btn alt" data-action="dl-csv">Download CSV</button>' +
        '</div></div>';

      html += '<div class="card"><h2>Backup &amp; restore (.tallymint / .json)</h2>' +
        '<p class="k" style="margin-top:0">Your data stays locally on this device. Export a <code>.tallymint</code> or <code>.json</code> archive before uninstalling.</p>' +
        '<div class="btn-row" style="margin-bottom:8px">' +
        '<button type="button" class="btn alt" data-action="dl-tallymint">Download .tallymint</button>' +
        '<button type="button" class="btn alt" data-action="dl-json">Download .json</button>' +
        '</div>' +
        '<button type="button" class="btn alt" data-action="copy-json" style="margin-bottom:10px">Copy backup text</button>' +
        '<label for="json-file">Restore from a .tallymint, .spendly, or .json backup file</label>' +
        '<input id="json-file" type="file" accept=".tallymint,.spendly,.json,application/json">' +
        '<label for="bk">Or paste backup text</label>' +
        '<textarea id="bk" rows="3" placeholder="Paste ' + ST.esc(C.APP_NAME) + ' backup text here…"></textarea>' +
        '<div class="err" id="bke"></div>' +
        '<button type="button" class="btn alt" data-action="restore-text">Restore from pasted text</button>' +
        '</div>';

      html += '<div class="card"><h2>Sample data &amp; reset</h2>' +
        '<p class="k" style="margin-top:0">Load 4 months of sample data, or erase everything to start clean.</p>' +
        '<div class="btn-row">' +
        '<button type="button" class="btn alt" data-action="load-demo">Load sample data</button>' +
        '<button type="button" class="btn del" data-action="confirm-wipe">Delete all data</button>' +
        '</div></div>';
    }

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.more = { renderMore: renderMore };
})(typeof window !== 'undefined' ? window : globalThis);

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
    var curPalette = C.THEMES.filter(function (t) { return t.id === set.palette; })[0] || C.THEMES[0];
    var pickedIcon = (ui && ui.newCatIcon) || 'tag';
    var iconsOpen = Boolean(ui && ui.moreIconsOpen);

    var html = '<div class="topbar"><h1>More</h1>' +
      (set.pinHash ? '<button type="button" class="pill-btn" data-action="lock-now">' + IC.svg('lock', 13) + ' Lock</button>' : '') +
      '</div>';

    // Personal Profile card
    html += '<div class="card">' +
      '<div class="card-head" style="margin-bottom:6px"><h2>Profile</h2><button type="button" class="pill-btn" data-action="open-profile">Customize</button></div>' +
      '<div style="display:flex;align-items:center;gap:12px">' +
      S.GRAPHICS.renderAvatar(set.avatar, 42) +
      '<div><b>' + ST.esc(set.userName || ('Your ' + C.APP_NAME)) + '</b><div class="k">Ledger title: ' + ST.esc(set.appTitle || C.APP_NAME) + ' · 100% local &amp; offline</div></div>' +
      '</div></div>';

    // Theme Studio card
    html += '<div class="card">' +
      '<div class="card-head" style="margin-bottom:4px"><h2>Themes &amp; appearance</h2><button type="button" class="pill-btn" data-action="open-themes">' + IC.svg('palette', 13) + ' Theme Studio</button></div>' +
      '<p class="k" style="margin:0 0 8px">Active palette: <b>' + ST.esc(curPalette.name) + '</b> (' + ST.esc(curPalette.tagline) + ')</p>' +
      '<div class="seg" style="margin-bottom:10px">' +
      [['system', 'System'], ['dark', 'Dark'], ['light', 'Light']].map(function (th) {
        return '<button type="button" class="' + (set.theme === th[0] ? 'on' : '') + '" data-action="set-theme" data-val="' + th[0] + '">' + th[1] + '</button>';
      }).join('') +
      '</div>' +
      '<div class="chip-scroll">' + C.THEMES.map(function (th) {
        var sw = (set.theme === 'light') ? th.light : th.dark;
        return '<button type="button" class="chip-btn ' + (set.palette === th.id ? 'on' : '') + '" data-action="set-palette" data-val="' + th.id + '">' +
          '<span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:' + sw.accent + '"></span>' +
          ST.esc(th.name) + '</button>';
      }).join('') + '</div>' +
      '<div class="grid-2" style="margin-top:8px">' +
      '<div><label for="cur-sel">Currency</label><select id="cur-sel" style="margin-bottom:0">' +
      [['₹', '₹ (INR)'], ['$', '$ (USD)'], ['€', '€ (EUR)'], ['£', '£ (GBP)'], ['¥', '¥ (JPY)']].map(function (c) {
        return '<option value="' + c[0] + '" ' + (set.currency === c[0] ? 'selected' : '') + '>' + c[1] + '</option>';
      }).join('') +
      '</select></div>' +
      '<div><label for="ws-sel">Week starts</label><select id="ws-sel" style="margin-bottom:0">' +
      '<option value="1" ' + (set.weekStart === 1 ? 'selected' : '') + '>Monday</option>' +
      '<option value="0" ' + (set.weekStart === 0 ? 'selected' : '') + '>Sunday</option>' +
      '</select></div></div></div>';

    // Budgets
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

    // Carry over
    html += '<div class="card"><h2>Carry over</h2>' +
      '<label class="check-row"><input type="checkbox" id="set-carry" ' + (set.carry ? 'checked' : '') + '><span><b>Carry over balance</b><br><span class="k">Every day, week, month and year starts with the balance left from before (including opening balances).</span></span></label>' +
      '<label class="check-row"><input type="checkbox" id="set-bcarry" ' + (set.bcarry ? 'checked' : '') + '><span><b>Carry over monthly budget</b><br><span class="k">Unspent monthly budget rolls into next month; overspending reduces it.</span></span></label>' +
      '</div>';

    // Repeating rules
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

    // Categories with expandable visual SVG icon picker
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

    // PIN lock
    html += '<div class="card"><h2>App PIN lock</h2>' +
      '<p class="k" style="margin-top:0">Protect your balances on this device with a 4-digit PIN.</p>' +
      (set.pinHash
        ? '<label class="check-row"><input type="checkbox" id="set-lock-open" ' + (set.lockOnOpen ? 'checked' : '') + '><span>Require PIN every time ' + ST.esc(C.APP_NAME) + ' opens</span></label>' +
          '<div class="btn-row"><button type="button" class="btn alt" data-action="setup-pin">Change PIN</button>' +
          '<button type="button" class="btn del" data-action="remove-pin">Remove PIN</button></div>'
        : '<button type="button" class="btn alt" data-action="setup-pin">Set 4-digit PIN</button>') +
      '</div>';

    // CSV Import & Export
    html += '<div class="card"><h2>Import &amp; export</h2>' +
      '<p class="k" style="margin-top:0">Import MyMoney (<code>export_*.csv</code>) or ' + ST.esc(C.APP_NAME) + ' CSV directly, or export for spreadsheets.</p>' +
      '<button type="button" class="btn" data-action="open-import">Import CSV (MyMoney / ' + ST.esc(C.APP_NAME) + ')</button>' +
      '<div class="btn-row" style="margin-top:8px">' +
      '<button type="button" class="btn alt" data-action="copy-csv">Copy CSV</button>' +
      '<button type="button" class="btn alt" data-action="dl-csv">Download CSV</button>' +
      '</div></div>';

    // Backup & Restore (.tallymint / .json)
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

    // Demo & Reset
    html += '<div class="card"><h2>Sample data &amp; reset</h2>' +
      '<p class="k" style="margin-top:0">Load 4 months of sample data, or erase everything to start clean.</p>' +
      '<div class="btn-row">' +
      '<button type="button" class="btn alt" data-action="load-demo">Load sample data</button>' +
      '<button type="button" class="btn del" data-action="confirm-wipe">Delete all data</button>' +
      '</div></div>';

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.more = { renderMore: renderMore };
})(typeof window !== 'undefined' ? window : globalThis);

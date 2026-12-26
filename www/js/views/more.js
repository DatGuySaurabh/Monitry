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
    var sec = (ui && ui.settingsSection) || 'hub';

    var secTitles = {
      hub: 'Settings',
      profile: 'Profile & identity',
      themes: 'Themes & appearance',
      prefs: 'Currency & calendar',
      budgets: 'Budgets & carry over',
      notifs: 'Notifications',
      security: 'Security & PIN lock',
      cats: 'Categories & repeat',
      data: 'Import, export & backup'
    };

    var bub = H.buildBubContext(state, ui);
    var bubBadge = S.GRAPHICS.renderBubBadge({ mood: bub.mood, waving: bub.isWaving, timePeriod: bub.timePeriod, greeting: (ui && ui.bubAwake && ui.bubGreeting) || '' });
    var html = '<div class="topbar">' +
      (sec !== 'hub'
        ? '<button type="button" class="pill-btn" data-action="set-settings-sec" data-val="hub">' + IC.svg('chevLeft', 14) + ' Settings</button>'
        : '<div class="heading-with-bub"><h1>Settings</h1>' + bubBadge + '</div>') +
      (sec !== 'hub' ? '<div class="heading-with-bub"><h1 style="font-size:1.1rem">' + ST.esc(secTitles[sec] || 'Settings') + '</h1>' + bubBadge + '</div>' : '') +
      '<div style="display:flex;align-items:center;gap:6px">' +
      (set.pinHash && sec === 'hub' ? '<button type="button" class="pill-btn" data-action="lock-now">' + IC.svg('lock', 13) + ' Lock</button>' : '') +
      '<button type="button" class="pill-btn" data-action="nav" data-tab="home">Done</button>' +
      '</div></div>';

    if (sec === 'hub') {
      var curLabel = set.currency === '$' ? '$ Dollar (USD)' : set.currency === '€' ? '€ Euro (EUR)' : '₹ Rupee (INR)';
      var groups = [
        {
          label: 'Account & Look',
          items: [
            ['profile', 'users', 'Profile & identity', (set.userName || 'Your Profile') + ' · ' + (set.appTitle || C.APP_NAME)],
            ['themes', 'palette', 'Themes & appearance', curPalette.name + ' · ' + set.theme],
            ['prefs', 'coins', 'Currency & calendar', curLabel + ' · ' + (set.weekStart === 0 ? 'Sunday' : 'Monday')]
          ]
        },
        {
          label: 'Money & Alerts',
          items: [
            ['budgets', 'target', 'Budgets & carry over', state.budget > 0 ? (ST.formatMoney(state.budget, set) + '/month') : 'No monthly limit'],
            ['notifs', 'bell', 'Notifications', (set.notifBillDue !== false || set.notifBudget !== false) ? 'Alerts active' : 'Muted'],
            ['security', 'lock', 'Security & PIN lock', set.pinHash ? '4-digit PIN enabled' : 'Unlocked']
          ]
        },
        {
          label: 'Ledger & Data',
          items: [
            ['cats', 'tag', 'Categories & repeating', Object.keys(state.cats.e).length + ' expense · ' + state.rec.length + ' repeating'],
            ['data', 'receipt', 'Import, export & backup', 'CSV, .monitry, sample & wipe']
          ]
        }
      ];

      groups.forEach(function (g) {
        html += '<div class="settings-sec-label">' + g.label + '</div><div class="settings-menu-group">';
        g.items.forEach(function (it) {
          html += '<button type="button" class="settings-menu-row" data-action="set-settings-sec" data-val="' + it[0] + '">' +
            '<span class="settings-row-ico">' + (it[0] === 'profile' ? S.GRAPHICS.renderAvatar(set.avatar, 26) : IC.svg(it[1], 17)) + '</span>' +
            '<span class="settings-row-txt"><b>' + it[2] + '</b><small class="k">' + ST.esc(it[3]) + '</small></span>' +
            '<span class="settings-row-chev">' + IC.svg('chevRight', 16) + '</span>' +
            '</button>';
        });
        html += '</div>';
      });
      return html;
    }

    if (sec === 'profile') {
      var avLabels = S.GRAPHICS.AVATAR_LABELS || {};
      html += '<div class="card"><h2>Edit profile &amp; identity</h2>' +
        '<label>Choose avatar <span class="k" style="font-weight:500">(' + C.AVATARS.length + ' styles)</span></label>' +
        '<div class="avatar-picker-grid">' + C.AVATARS.map(function (av) {
          var isOn = set.avatar === av;
          return '<button type="button" class="avatar-tile' + (isOn ? ' on' : '') + '" data-action="pick-avatar" data-val="' + av + '" aria-pressed="' + (isOn ? 'true' : 'false') + '">' +
            S.GRAPHICS.renderAvatar(av, 38) +
            '<span>' + ST.esc(avLabels[av] || av) + '</span></button>';
        }).join('') + '</div>' +
        '<label for="pf-name">Display name</label>' +
        '<input id="pf-name" placeholder="e.g. Saurabh" value="' + ST.esc(set.userName) + '">' +
        '<button type="button" class="btn" data-action="save-profile">Save profile</button>' +
        '</div>';
    } else if (sec === 'themes') {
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
        }).join('') + '</div></div>';
    } else if (sec === 'prefs') {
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
    } else if (sec === 'budgets') {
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
    } else if (sec === 'notifs') {
      html += '<div class="card"><h2>Notifications</h2>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-bill" ' + (set.notifBillDue !== false ? 'checked' : '') + '><span><b>Credit card bill due alerts</b><br><span class="k">Show reminders on Home and Accounts when a card bill is due within 7 days.</span></span></label>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-budget" ' + (set.notifBudget !== false ? 'checked' : '') + '><span><b>Monthly budget warnings</b><br><span class="k">Highlight alerts when spending reaches 85% or exceeds your monthly budget.</span></span></label>' +
        '<label class="check-row"><input type="checkbox" id="set-notif-rec" ' + (set.notifRecurring !== false ? 'checked' : '') + '><span><b>Repeating transaction updates</b><br><span class="k">Keep automatic repeating bill and income alerts active.</span></span></label>' +
        '</div>';
    } else if (sec === 'security') {
      html += '<div class="card"><h2>App PIN lock</h2>' +
        '<p class="k" style="margin-top:0">Protect your balances on this device with a 4-digit PIN.</p>' +
        (set.pinHash
          ? '<label class="check-row"><input type="checkbox" id="set-lock-open" ' + (set.lockOnOpen ? 'checked' : '') + '><span>Require PIN every time ' + ST.esc(C.APP_NAME) + ' opens</span></label>' +
            '<div class="btn-row"><button type="button" class="btn alt" data-action="setup-pin">Change PIN</button>' +
            '<button type="button" class="btn del" data-action="remove-pin">Remove PIN</button></div>'
          : '<button type="button" class="btn alt" data-action="setup-pin">Set 4-digit PIN</button>') +
        '</div>';
    } else if (sec === 'cats') {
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
    } else if (sec === 'data') {
      html += '<div class="card"><h2>Import &amp; export</h2>' +
        '<p class="k" style="margin-top:0">Import MyMoney (<code>export_*.csv</code>) or ' + ST.esc(C.APP_NAME) + ' CSV directly, or export for spreadsheets.</p>' +
        '<button type="button" class="btn" data-action="open-import">Import CSV (MyMoney / ' + ST.esc(C.APP_NAME) + ')</button>' +
        '<div class="btn-row" style="margin-top:8px">' +
        '<button type="button" class="btn alt" data-action="copy-csv">Copy CSV</button>' +
        '<button type="button" class="btn alt" data-action="dl-csv">Download CSV</button>' +
        '</div></div>';

      html += '<div class="card"><h2>Backup &amp; restore (.monitry / .json)</h2>' +
        '<p class="k" style="margin-top:0">Your data stays locally on this device. Export a <code>.monitry</code> or <code>.json</code> archive before uninstalling.</p>' +
        '<div class="btn-row" style="margin-bottom:8px">' +
        '<button type="button" class="btn alt" data-action="dl-monitry">Download .monitry</button>' +
        '<button type="button" class="btn alt" data-action="dl-json">Download .json</button>' +
        '</div>' +
        '<button type="button" class="btn alt" data-action="copy-json" style="margin-bottom:10px">Copy backup text</button>' +
        '<label for="json-file">Restore from a .monitry, .tallymint, .spendly, or .json backup file</label>' +
        '<input id="json-file" type="file" accept=".monitry,.tallymint,.spendly,.json,application/json">' +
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

      var formatOpen = Boolean(ui && ui.storageFormatOpen);
      var sampleEntry = state.tx[0]
        ? { id: state.tx[0].id, t: state.tx[0].t, a: state.tx[0].a, c: state.tx[0].c, n: state.tx[0].n, d: state.tx[0].d, ac: state.tx[0].ac }
        : { id: 'tx_1', t: 'e', a: 180, c: 'Food', n: 'Lunch', d: '2026-12-26', ac: 'a1' };
      var glimpseObj = {
        tx: [sampleEntry, '... (' + state.tx.length + ' total)'],
        acc: state.acc.slice(0, 2).map(function (a) { return { id: a.id, name: a.name, type: a.type, open: a.open }; }),
        budget: state.budget,
        goals: state.goals.length + ' goals',
        rec: state.rec.length + ' rules',
        set: {
          currency: set.currency,
          theme: set.theme,
          palette: set.palette,
          userName: set.userName || '',
          registered: Boolean(set.registered)
        }
      };
      html += '<div class="card">' +
        '<div class="card-head" style="margin-bottom:4px"><h2>Data storage format</h2>' +
        '<button type="button" class="pill-btn" data-action="toggle-storage-format" aria-expanded="' + (formatOpen ? 'true' : 'false') + '">' +
        (formatOpen ? 'Hide' : 'Show') + '</button></div>' +
        '<p class="k" style="margin:0">Everything is saved locally as JSON under <code>localStorage[\'' + ST.esc(C.STORAGE_KEY) + '\']</code>.</p>' +
        (formatOpen
          ? '<div class="storage-glimpse-box"><pre class="storage-glimpse-pre">' + ST.esc(JSON.stringify(glimpseObj, null, 2)) + '</pre></div>'
          : '') +
        '</div>';
    }

    return html;
  }

  S.VIEWS = S.VIEWS || {};
  S.VIEWS.more = { renderMore: renderMore };
})(typeof window !== 'undefined' ? window : globalThis);

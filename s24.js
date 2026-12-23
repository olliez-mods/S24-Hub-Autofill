(async () => {
  let W = window, D = document;
  const make = (t, p) => Object.assign(D.createElement(t), p), wait = ms => new Promise(r => setTimeout(r, ms));
  const q = (s, r = D) => r.querySelector(s), qa = (s, r = D) => [...r.querySelectorAll(s)];
  const until = async (f, n = 99) => { for (; n--; await wait(200)) { const v = f(); if (v) return v; } };
  const store = localStorage, home = '/field-accounting/en', add24 = '/transactions/s24-collected-contributions/add';
  const where = () => W.location.pathname.match(/^.field-accounting.+?congregation/);
  if (location.hostname != 'hub.jw.org') return alert('Open JW Hub first');
  if (!where()) {
    // Accounting is a separate app, so it is opened in a frame to keep this script running
    q('#s24f')?.remove();
    const frame = make('iframe', { id: 's24f', style: 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:9999;background:#222', src: home });
    D.body.append(frame);
    W = frame.contentWindow;
    if (!await until(() => { try { return where() && q('main', W.document); } catch {} }, 60)) return location.href = home;
    D = W.document;
  }
  const base = where();
  q('s-24')?.remove();
  const box = make('s-24');
  box.innerHTML = `<style>s-24{position:fixed;inset:auto 0 0;z-index:9999;max-width:500px;max-height:92vh;overflow:auto;margin:auto;padding:12px;background:#222;border:1px solid #666;border-radius:12px 12px 0 0;box-shadow:0 0 14px #000;color-scheme:dark;*{box-sizing:border-box;margin:0;color:#eee;font:16px sans-serif}nav,li{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:4px 0}label{flex:1}input,button{padding:9px 12px;border:1px solid #666;border-radius:6px;background:#444}input{width:100%;margin:4px 0 8px;background:#111}div button{flex:1}.m{width:100%;padding:12px;margin:6px 0;background:#369}:disabled{opacity:.4}canvas{width:100%}p{padding:8px 0}li *{color:inherit}}</style><section><nav><button>Close</button><i>Quick S-24</i><button>Names</button></nav><p></p><div><nav><label>Worldwide Work<input inputmode=decimal></label><label>Congregation<input inputmode=decimal></label></nav><p><b></b></p>Date<input>Completed by<input list=s24n>Verified by<input list=s24n><datalist id=s24n></datalist><button class=m disabled>Generate S-24</button></div><div hidden><canvas width=1400 height=830></canvas><button class=m>Fill the hub form</button><nav><button>Download</button><button>Edit</button></nav></div></section><section hidden style=min-height:60vh><nav><i>Names on this device</i><button>Done</button></nav><nav><input placeholder='Add a name'><button>Add</button></nav><ul style=padding:0></ul></section>`;
  D.body.append(box);
  const [ww, local, date, by, ver, add] = qa('input', box), [close, people, generate, fill, png, edit, done] = qa('button', box), [entry, preview] = qa('div', box), pages = qa('section', box);
  const say = (t, bad) => Object.assign(q('p', box), { textContent: t, style: bad ? 'color:#fc6' : '' });
  const row = (t, e, s) => { const li = make('li', { style: s || '' }); li.append(t, e); return li; };
  const monthOf = d => d.toLocaleString('en', { month: 'long', year: 'numeric' });
  close.onclick = () => box.remove();
  const me = __ME__, name = i => i.value.replace(/,/g, ' ').trim();
  const extra = () => (store.s24n || '').split(',').filter(n => n);
  const known = () => [me, ...extra()].filter(n => n);
  const keep = l => {
    if (l) store.s24n = l.sort().join();
    q('datalist', box).replaceChildren(...known().map(n => new Option(n, n)));
    q('ul', box).replaceChildren(...extra().map(n => row(n, make('button', { textContent: 'Delete', onclick: () => keep(extra().filter(m => m != n)) }))));
  };
  const remember = n => { if (n && !known().some(m => m.toLowerCase() == n.toLowerCase())) keep([...extra(), n]); };
  keep();
  people.onclick = done.onclick = () => pages.map(p => p.hidden = !p.hidden);
  add.onchange = () => { add.value.split(',').map(n => remember(n.trim())); add.value = ''; };
  by.value = __AUTO__ ? me : store.s24b || '';
  const short = d => d.toLocaleDateString('en', { dateStyle: 'short' }), day = () => name(date) && new Date(date.value), iso = d => d && d.toLocaleDateString('sv');
  date.value = short(new Date());

  const file = () => q('main input[type=file]');
  if (!W.location.pathname.endsWith(add24)) {
    const month = monthOf(new Date()), go = p => { W.history.pushState(null, '', p); W.dispatchEvent(new W.PopStateEvent('popstate')); };
    say('Opening ' + month);
    go(base + '/sheets');
    const link = await until(() => qa('main a').find(a => a.textContent.trim() == month));
    if (link) go(link.pathname + add24);
    if (!link || !await until(file)) return say('Could not open ' + month, 1);
  }
  const cents = i => { const v = i.value.replace(/[$\s]|,(?=\d{3})/g, ''); return /^(\d+\.?|\d*\.\d\d?)$/.test(v) ? Math.round(v * 100) : NaN; }, fmt = c => c ? (c / 100).toFixed(2) : '0';
  const check = () => {
    const total = cents(ww) + cents(local), who = name(by).toLowerCase();
    const bad = !(total >= 0) ? 'Enter both amounts, 0 if none' : !date.value || day() && !q('main').innerText.includes(monthOf(day())) ? 'Enter a date in this month' : (!by.value || !ver.value || who && who == name(ver).toLowerCase()) && 'Enter two different names';
    q('b', box).textContent = 'Total: ' + (total >= 0 ? fmt(total) : '');
    generate.disabled = bad;
    say(bad || 'Ready', bad);
  };
  entry.oninput = check;
  check();

  let f;
  const show = p => { entry.hidden = p; preview.hidden = !p; };
  edit.onclick = () => { show(false); check(); };
  generate.onclick = async () => {
    const a = cents(ww), b = cents(local), d = day();
    D.activeElement.blur();
    store.s24b = name(by);
    [by, ver].map(i => remember(name(i)));
    const canvas = q('canvas', box), c = canvas.getContext('2d');
    c.fillStyle = 'white';
    c.fillRect(0, 0, 1400, 830);
    c.fillStyle = 'black';
    const put = (x, y, w, f, t) => { c.font = f; c.fillText(t, x, y, w); }, line = (x, y, w, h = 0) => c.strokeRect(x, y, w, h);
    '402,97,596,B48,TRANSACTION RECORD|82,159,232,B40,Select type:|956,159,104,B40,Date:|836,577,150,B40,TOTAL:|183,205,230,40,Contribution|183,250,302,40,Cashbox Deposit|635,205,159,40,Payment|635,250,255,40,Cash Advance|131,325,587,40,Contributions\u2014Worldwide Work|131,375,829,40,Contributions\u2014Local Congregation Expenses|301,680,163,24,(Completed by)|951,680,132,24,(Verified by)|82,763,175,30,S-24-E  5/21|135,206,40,B34,\u2713'.split('|').map(s => { const [x, y, w, f, t] = s.split(','); put(x, y, w, f.replace('B', 'bold ') + 'px serif', t); });
    [134, 586].map(x => [180, 225].map(y => line(x, y, 25, 25)));
    [323, 373, 423, 474, 524, 575].map((y, i) => { line(1057, y, 210); if (i > 1 && i < 5) line(135, y, 850); });
    line(1073, 158, 243);
    line(84, 654, 598);
    line(718, 654, 598);
    [[1090, 150, d && short(d)], [1066, 317, fmt(a)], [1066, 367, fmt(b)], [1066, 568, fmt(a + b)], [94, 644, name(by)], [728, 644, name(ver)]].map(([x, y, t]) => put(x, y, x > 999 ? 200 : 580, '34px Arial', t));
    f = new W.File([await new Promise(r => canvas.toBlob(r))], 'S-24' + (d && '_' + iso(d)) + '.png', { type: 'image/png' });
    fill.disabled = false;
    show(true);
    say('Check the S-24');
  };

  png.onclick = () => {
    make('a', { href: URL.createObjectURL(f), download: f.name }).click();
  };

  const fire = (i, t) => i.dispatchEvent(new W.Event(t, { bubbles: true }));
  fill.onclick = async () => {
    const i = file(), dt = new W.DataTransfer(), verifier = () => q('[formcontrolname=verifierName]');
    fill.disabled = true;
    dt.items.add(f);
    i.files = dt.files;
    fire(i, 'change');
    say('Waiting for the hub...');
    await wait(1500);
    (await until(() => qa('main button').find(b => b.textContent.trim() == 'Next' && !b.disabled)))?.click();
    if (!await until(verifier, 300)) return say('Stuck. Check the page', 1);
    await wait(1000);
    const form = verifier().closest('form'), a = cents(ww), b = cents(local), empty = q('[type=checkbox]', form);
    const amount = r => q('input', qa('[formgroupname=contributions] li', form).find(l => r.test(l.textContent)) || make('i'));
    if (empty?.checked == !!(a + b)) { empty.click(); await wait(300); }
    const picker = q('app-transaction-date-field input', form), custom = picker && picker.type != 'date';
    const jobs = [['Date', picker, iso(day()) || null, name(date)], ['Worldwide Work', amount(/worldwide/i), a ? fmt(a) : '', fmt(a)], ['Congregation', amount(/^(?!.*worldwide).*congregation/is), b ? fmt(b) : '', fmt(b)], ['Verified by', verifier(), name(ver) || null, name(ver)]];
    const ok = ([, i, v]) => i == picker && custom ? v && iso(new Date(i.value)) == v : i ? i.value == v || v != null && i.value.replace(/[$,]/g, '') == +v : v == '';
    jobs.map(j => {
      const [, i, v] = j;
      if (!i || v == null || i == picker && custom || ok(j)) return;
      i.value = v;
      fire(i, 'input');
      fire(i, 'change');
      fire(i, 'blur');
    });
    await wait(800);
    const rows = jobs.map(j => row(j[0] + ':', make('b', { textContent: ok(j) ? j[3] : j[3] + ' (check this)' }), ok(j) ? '' : 'color:#fc6'));
    rows.splice(3, 0, row('Total:', make('b', { textContent: fmt(a + b) })));
    preview.replaceChildren(...rows);
    say('Check it, then press Save on the hub.');
    preview.after(q('p', box));
  };
})();

const http = require('http'), fs = require('fs'), path = require('path'), os = require('os');
const { spawn } = require('child_process');
const shots = process.argv[2];
const setup = fs.readFileSync(path.join(__dirname, '..', 'public', 'index.html'));
let link, signedOut = false, template = '';
const now = new Date();
const month = now.toLocaleString('en-US', { month: 'long', year: 'numeric' });
const home = '/field-accounting/en/c1/congregation';
const page = `<!doctype html><meta name=viewport content="width=device-width"><main></main><template id=f><h1>Collected Contributions</h1><p id=mon>${month}</p>
<div id=s1><form onsubmit="return false"><input type=file accept=".png"><button type=submit id=next disabled>Next</button></form></div>
<div id=s2></div></template><script>
window.alerts=[];addEventListener('focusin',e=>{if(e.target.closest('#s2'))window.focused=(window.focused||0)+1});window.alert=t=>alerts.push(t);
window.saveClicks=0;
const route=()=>{const m=document.querySelector('main');m.replaceChildren();setTimeout(()=>{if(location.pathname.endsWith('/sheets')){const a=document.createElement('a');a.textContent=' ${month} ';a.href=location.pathname+'/m1';m.append(a)}else if(location.pathname.endsWith('/sheets/m1/transactions/s24-collected-contributions/add')){m.append(document.getElementById('f').content.cloneNode(true));wire()}},400)};
addEventListener('popstate',route);
const wire=()=>{
document.querySelector('input[type=file]').onchange=e=>{window.got=e.target.files[0];setTimeout(()=>next.disabled=false,500)};
next.onclick=()=>setTimeout(()=>{s1.remove();const b=document.createElement('div');b.append(document.getElementById('t').content.cloneNode(true));s2.append(b);document.getElementById('save').onclick=()=>window.saveClicks++;},1200);};
</script><template id=t><form onsubmit="return false"><app-transaction-date-field><input type=date></app-transaction-date-field>
<ptrn-checkbox formcontrolname=emptyContributionBoxes><input type=checkbox></ptrn-checkbox>
<ul formgroupname=contributions><li>Worldwide Work <input></li><li>Congregation <input></li></ul>
<input formcontrolname=verifierName><button type=submit id=save>Save</button></form></template>`;
const csp = "default-src 'self'; img-src 'self'; style-src 'self' 'unsafe-inline'; script-src 'self' 'unsafe-inline'";
const server = http.createServer((q, r) => q.url === '/field-accounting/en' ? r.writeHead(302, { location: signedOut ? '/login' : home + '/overview' }).end() : q.url === '/setup' ? r.writeHead(200, { 'content-type': 'text/html' }).end(setup) : r.writeHead(200, { 'content-type': 'text/html', 'content-security-policy': csp }).end(template === 'renamed' ? page.replace('<li>Congregation', '<li>Something else') : template ? page.replace('<input type=date>', '<input readonly value="' + template + '">') : page));
const sleep = ms => new Promise(r => setTimeout(r, ms));
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const url = `http://127.0.0.1:${server.address().port}${home}/overview`;
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 's24-'));
  const chrome = spawn('C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=0', '--user-data-dir=' + dir, 'about:blank']);
  const ws0 = await new Promise(r => { let b = ''; chrome.stderr.on('data', d => { b += d; const m = b.match(/ws:\/\/127\.0\.0\.1:(\d+)/); if (m) r(m[1]); }); });
  const target = (await (await fetch(`http://127.0.0.1:${ws0}/json`)).json()).find(t => t.type === 'page');
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise(r => ws.onopen = r);
  let id = 0; const pend = {};
  ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id) pend[d.id](d.result || d.error); };
  const cmd = (method, params = {}) => new Promise(r => { pend[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async expression => { const r = await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true, userGesture: true }); if (r.exceptionDetails) throw Error(JSON.stringify(r.exceptionDetails)); return r.result.value; };
  const shot = async n => shots && fs.writeFileSync(path.join(shots, n + '.png'), Buffer.from((await cmd('Page.captureScreenshot')).data, 'base64'));
  await cmd('Emulation.setDeviceMetricsOverride', { width: 400, height: 850, deviceScaleFactor: 2, mobile: true });
  const helpers = `P=()=>document.querySelector('s-24');B=t=>[...P().querySelectorAll('button')].find(b=>b.textContent===t);I=()=>[...P().querySelectorAll('input')];T=(i,v)=>{const e=I()[i];e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}))};0`;
  const scenario = async (name, a, b, by, ver, date) => {
    const P1 = name === 'normal';
    await cmd('Page.navigate', { url }); await sleep(800);
    await ev('location.href='+JSON.stringify(link)+';0'); await sleep(2000); await ev(helpers);
    if (name === 'normal') {
      console.log('names:', await ev(`[...P().querySelectorAll('option')].map(o=>o.value).join(' / ')`));
    }
    await ev(`I()[4].focus()`);
    await ev(`T(0,'${a}');T(1,'${b}');T(3,'${by}');T(4,'${ver}')`);
    if (date !== undefined) await ev(`T(2,'${date}')`);
    await shot(name + '-panel');
    console.log('--', name, '|', await ev(`P().querySelector('b').textContent+' | '+P().querySelector('p').textContent+' | generate enabled: '+!B('Generate S-24').disabled`));
    await ev(`(async()=>{const g=B('Generate S-24');if(g.disabled)return;g.click();for(let i=0;i<100&&B('Fill the hub form').parentElement.hidden;i++)await new Promise(r=>setTimeout(r,50))})()`);
    if (await ev(`!B('Fill the hub form').parentElement.hidden`)) {
      if (P1) {
        await shot('preview');
        await ev(`B('Edit').click()`); console.log('edit reopens the form:', await ev(`!B('Generate S-24').parentElement.hidden && B('Fill the hub form').parentElement.hidden`));
        console.log('nothing attached before Fill:', await ev('!window.got'));
        await ev(`(async()=>{const g=B('Generate S-24');if(g.disabled)return;g.click();for(let i=0;i<100&&B('Fill the hub form').parentElement.hidden;i++)await new Promise(r=>setTimeout(r,50))})()`);
      }
      await ev(`B('Fill the hub form').click()`);
    } if (await ev(`!!B('Fill the hub form') && !B('Fill the hub form').parentElement.hidden`)) await sleep(6000);
    if (await ev('!!window.got')) console.log('   ', name, 'focus after fill:', await ev('document.activeElement.tagName'), '| hub boxes focused:', await ev('window.focused||0'));
    await shot(name + '-done');
    console.log(name, await ev(`JSON.stringify({file:window.got&&[got.name,got.type,got.size],form:[...document.querySelectorAll('#s2 input')].map(i=>i.type==='checkbox'?i.checked:i.value),saveClicks,msg:[...P().querySelectorAll('div li')].map(l=>(l.style.color?'!':'')+l.textContent).join(' | ')+' // '+[...P().querySelectorAll('p')].filter(p=>p.offsetHeight).map(p=>p.textContent).join(' + ')})`));
    const b64 = await ev(`window.got?got.arrayBuffer().then(b=>btoa(Array.from(new Uint8Array(b),c=>String.fromCharCode(c)).join(''))):''`);
    if (b64 && shots) fs.writeFileSync(path.join(shots, name + '-s24.png'), Buffer.from(b64, 'base64'));
  };
  await cmd('Page.navigate', { url: new URL('/setup', url).href }); await sleep(800);
  console.log('no name yet:', await ev("info.textContent+' | copy disabled: '+copy.disabled"));
  await ev("me.value=' José  O\\'Neil ';me.dispatchEvent(new Event('input'));auto.click()");
  const manual = (await ev('out.value')).replace('hub.jw.org', '127.0.0.1');
  await ev("auto.click()");
  await sleep(500); await shot('setup');
  link = (await ev('out.value')); const realLink = link; link = link.replace('hub.jw.org', '127.0.0.1');
  console.log('length:', link.length);
  for (const [label, l] of [['auto-fill off', manual], ['auto-fill on', link]]) {
    await cmd('Page.navigate', { url }); await sleep(800); await ev('location.href='+JSON.stringify(l)+';0'); await sleep(2000); await ev(helpers);
    console.log(label, await ev('JSON.stringify([I()[3].value,I()[4].value])'), '| offered:', await ev("[...P().querySelectorAll('option')].map(o=>o.value).join(' / ')"));
  }
  if (process.argv[3] !== '2') {
  await scenario('normal', '5', '1,240.25', 'Alex Example', 'Sam Sample');
  await scenario('onezero', '0', '40.25', 'Alex Example', 'Sam Sample');
  await scenario('newname', '1', '2', 'Alex Example', ' Newt Person ');
  console.log('remembered:', await ev('localStorage.s24n'), '| offered:', await ev("[...P().querySelectorAll('option')].map(o=>o.value).join(' / ')"));
  await cmd('Page.navigate', { url }); await sleep(800); await ev('location.href='+JSON.stringify(link)+';0'); await sleep(2000); await ev(helpers);
  console.log('week after Newt Person verified:', await ev('JSON.stringify([I()[3].value,I()[4].value])'), '| generate disabled:', await ev("B('Generate S-24').disabled"));
  await scenario('blanks', '1', '2', ' ', '  ', ' ');
  console.log('after blanks:', await ev('localStorage.s24n'));
  await cmd('Page.navigate', { url }); await sleep(800); await ev('location.href='+JSON.stringify(link)+';0'); await sleep(2000); await ev(helpers);
  console.log('next time names start as:', await ev('JSON.stringify([I()[3].value,I()[4].value])'), '| generate enabled:', await ev("!B('Generate S-24').disabled"));
  const rows = "[...P().querySelectorAll('li')].map(l=>l.firstChild.textContent).join(' / ')";
  const view = "[...P().querySelectorAll('section')].map(s=>s.offsetHeight>0).join()";
  await ev("B('Names').click()"); console.log('names page open:', await ev(view), '|', await ev(rows));
  await ev("I()[5].focus()"); await cmd('Input.insertText', { text: 'Kim Lee, bo li,newt person' }); 
  const at = async t => JSON.parse(await ev("(()=>{const r=B('" + t + "').getBoundingClientRect();return JSON.stringify({x:r.x+r.width/2,y:r.y+r.height/2})})()"));
  const tap = async t => { const p = await at(t); for (const type of ['mousePressed', 'mouseReleased']) await cmd('Input.dispatchMouseEvent', { type, ...p, button: 'left', clickCount: 1 }); await sleep(200); };
  await tap('Add'); console.log('added:', await ev(rows), '| box cleared:', await ev("I()[5].value===''")); await shot('names');
  await tap('Delete'); console.log('deleted first:', await ev(rows), '| saved:', await ev('localStorage.s24n'));
  await tap('Done'); console.log('back to form:', await ev(view), '| offered:', await ev("[...P().querySelectorAll('option')].map(o=>o.value).join(' / ')"));
  await shot('form');
  }
  if (process.argv[3] !== '1') {
  const origin = new URL(url).origin;
  const start = async (p, setup = '0') => { await cmd('Page.navigate', { url: origin + p }); await sleep(700); await ev(setup); await ev('location.href='+JSON.stringify(link)+';0'); await sleep(2500); return ev("location.pathname+' | panel: '+!!document.querySelector('s-24')"); };
  console.log('from hub home:', await start('/home/en'), '|', await ev("(()=>{const w=document.querySelector('#s24f').contentWindow;return w.location.pathname+' | panel in frame: '+!!w.document.querySelector('s-24')})()"));
  await ev(helpers.replace("document.querySelector('s-24')", "document.querySelector('#s24f').contentDocument.querySelector('s-24')"));
  await ev("T(0,'5');T(1,'0');T(3,'Alex Example');T(4,'Sam Sample');B('Generate S-24').click()"); await sleep(1500); await shot('frame');
  await ev("B('Fill the hub form').click()"); await sleep(6000);
  console.log('filled in frame:', await ev("(()=>{const w=document.querySelector('#s24f').contentWindow;return JSON.stringify({file:w.got&&w.got.name,form:[...w.document.querySelectorAll('#s2 input')].map(i=>i.type==='checkbox'?i.checked:i.value),saves:w.saveClicks})})()"));
  await ev('location.href='+JSON.stringify(link)+';0'); await sleep(2500); console.log('second tap, frames:', await ev("document.querySelectorAll('iframe').length"));
  await cmd('Page.navigate', { url: origin + '/home/en' }); await sleep(700); await ev('location.href='+JSON.stringify(realLink)+';0'); await sleep(400); console.log('other site:', await ev("alerts.join()+' | still on '+location.pathname"));
  signedOut = true; await start('/home/en'); await sleep(11500); console.log('signed out ends at:', await ev('location.pathname')); signedOut = false;
  console.log('from overview:', await start(home + '/overview'));
  console.log('from an old month:', await start(home + '/sheets/m0'));
  console.log('from bank statement upload:', await start(home + '/sheets/m1/attachments/add', "document.querySelector('main').innerHTML='<input type=file id=bank>'"), '| bank box untouched:', await ev("!document.getElementById('bank')"));
  const today = new Date(), long = d => d.toLocaleDateString('en', { dateStyle: 'long' });
  template = long(today); await scenario('hubdate', '5', '7', 'Alex Example', 'Sam Sample');
  template = today.toLocaleDateString('en'); await scenario('hubdate2', '5', '7', 'Alex Example', 'Sam Sample');
  template = long(new Date(today - 864e5)); await scenario('wrongdate', '5', '7', 'Alex Example', 'Sam Sample');
  template = 'renamed'; await scenario('renamed', '5', '7', 'Alex Example', 'Sam Sample'); template = '';
  await scenario('baddate', '1', '2', 'Alex Example', 'Sam Sample', '1/5/20');
  await scenario('nodate', '1', '2', 'Alex Example', 'Sam Sample', '');
  await scenario('empty', '', '5', 'Alex Example', 'Sam Sample');
  await scenario('comma', '1,50', '5', 'Alex Example', 'Sam Sample');
  await scenario('zero', '0', '0', 'Alex Example', 'Sam Sample');
  await scenario('bad', '5.555', '2', 'Alex Example', 'Sam Sample');
  await scenario('sameperson', '5', '2', 'Alex Example', 'alex example');
  }
  ws.close(); chrome.kill(); server.close();
})().catch(e => { console.error(e); process.exit(1); });

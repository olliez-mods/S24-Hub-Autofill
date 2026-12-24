const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const at = f => path.join(__dirname, f);
const minify = require('./minify.js');
const source = fs.readFileSync(at('s24.js'), 'utf8');
const code = minify(source).trim();
new Function(code.replace('__ME__', '""').replace('__AUTO__', '1'));
// Android and Chrome sync have trouble with bookmarks over 5000 characters, so it is deflated and unpacked when used.
// Accounting blocks unpacked code, so it runs from a hidden frame of the hub home page, which allows it
const plain = minify(source, false).trim().replace(/;$/, '').replace('__ME__', 'top.s24[0]').replace('__AUTO__', 'top.s24[1]');
const packed = zlib.deflateRawSync(plain, { level: 9, memLevel: 9 }).toString('base64').replace(/=+$/, '');
const small = `s24=[__ME__,__AUTO__];fetch('data:;base64,${packed}').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw'))).blob()).then(b=>{with(document)body.append(f=createElement('iframe'));f.hidden=1;f.src='/home';f.onload=()=>{with(f.contentDocument)body.append(s=createElement('script'));s.src=URL.createObjectURL(b)}})`;
const json = s => JSON.stringify(s).replace(/</g, '\\u003c');
const html = fs.readFileSync(at('setup.src.html'), 'utf8').replace('__CODE__', () => json(code)).replace('__SMALL__', () => json(small));
fs.writeFileSync(at('public/index.html'), html);
console.log(`Built public/index.html (bookmark: ${small.length} characters before the name)`);

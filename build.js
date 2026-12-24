const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const at = f => path.join(__dirname, f);
const minify = require('./minify.js');
const source = fs.readFileSync(at('s24.js'), 'utf8');
const code = minify(source).trim();
new Function(code.replace('__ME__', '""').replace('__AUTO__', '1'));
// Android and Chrome sync have trouble with bookmarks over 5000 characters, so it is deflated and unpacked when used
const plain = minify(source, false).trim().replace('__ME__', 's24[0]').replace('__AUTO__', 's24[1]');
const packed = zlib.deflateRawSync(plain, { level: 9, memLevel: 9 }).toString('base64').replace(/=+$/, '');
const small = `s24=[__ME__,__AUTO__];fetch('data:text/javascript;base64,${packed}').then(r=>new Response(r.body.pipeThrough(new DecompressionStream('deflate-raw')),r).blob()).then(b=>import(URL.createObjectURL(b))).catch(()=>location='//hub.jw.org/home')`;
const json = s => JSON.stringify(s).replace(/</g, '\\u003c');
const html = fs.readFileSync(at('setup.src.html'), 'utf8').replace('__CODE__', () => json(code)).replace('__SMALL__', () => json(small));
fs.writeFileSync(at('public/index.html'), html);
console.log(`Built public/index.html (bookmark: ${small.length} characters before the name)`);

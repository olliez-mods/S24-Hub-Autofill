const fs = require('fs');
const path = require('path');
const at = f => path.join(__dirname, f);
const code = require('./minify.js')(fs.readFileSync(at('s24.js'), 'utf8')).trim();
new Function(code.replace('__ME__', '""').replace('__AUTO__', '1'));
const html = fs.readFileSync(at('setup.src.html'), 'utf8').replace('__CODE__', () => JSON.stringify(code).replace(/</g, '\\u003c'));
fs.writeFileSync(at('public/index.html'), html);
console.log('Built public/index.html');

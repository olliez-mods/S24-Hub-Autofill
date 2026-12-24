// Only handles the plain style used in s24.js: whole-line comments only, no nested templates, semicolons everywhere.
// This order compresses best
const SHORT = 'lmagdqNbxnRpoWyfsvrIicMTDUjOEKetwAhBFYZPuVQSCHLXkGJz'.split('');
const STRINGS = /('(?:\\.|[^'\\])*'|"(?:\\.|[^"\\])*"|`[^`]*`)/;
const outside = (src, f) => src.split(STRINGS).map((part, i) => i % 2 ? part : f(part)).join('');

// const a=1;const b=2 -> const a=1,b=2 when both are in the same block
const mergeConsts = src => {
  const stack = [''];
  return outside(src, part => part.replace(/;const\b ?|\b(?:const|let|return)\b|[{}()[\];]/g, t => {
    const top = stack.length - 1;
    if (t.startsWith(';const')) {
      if (stack[top] === 'const') return ',';
      stack[top] = 'const';
    } else if (/^[{([]$/.test(t)) stack.push('');
    else if (/^[})\]]$/.test(t)) stack.pop();
    else stack[top] = t === ';' ? '' : t;
    return t;
  }));
};

module.exports = (src, shortProps = true) => {
  src = src.replace(/^\s*\/\/.*$/gm, '');
  const declared = new Set([...src.matchAll(/(?:const|,)\s+(\w{2,})(?= = )/g)].map(m => m[1]));
  for (const m of src.matchAll(/\[([\w, ]+)\](?= = )/g)) m[1].split(', ').filter(n => n.length > 1).forEach(n => declared.add(n));
  let codeOnly = '';
  outside(src, c => { codeOnly += c + ' '; return c; });
  const used = new Set(codeOnly.match(/(?<![\w$])[A-Za-z](?![\w$])/g));
  const free = SHORT.filter(c => !used.has(c)).concat(SHORT.map(c => '$' + c));
  const uses = n => (src.match(new RegExp(`(?<![\\w$.])${n}\\b`, 'g')) || []).length;
  const names = new Map([...declared].sort((a, b) => uses(b) - uses(a)).map((n, i) => [n, free[i]]));
  const rename = code => code.replace(/(?<![\w$]|(?<!\.\.)\.)[A-Za-z]\w+\b(?!:)/g, w => names.get(w) || w);
  const squeeze = code => rename(code).replace(/\s+/g, ' ').replace(/ ?([^\w$ ]) ?/g, '$1').replace(/;}/g, '}');
  let out = src.split(STRINGS).map((part, i) =>
    i % 2 ? (part[0] === '`' ? part.replace(/\$\{([^}]*)\}/g, (_, e) => '${' + rename(e) + '}') : part) : squeeze(part)).join('').trim();

  const ids = ['_', '$', ...free.slice(declared.size)];
  if (shortProps) for (const p of ['value', 'textContent', 'toLocaleDateString', 'replaceChildren', 'onclick', 'disabled', 'toLowerCase', 'pathname']) {
    const id = ids[0], dots = new RegExp(`(?<!\\?)\\.${p}\\b`, 'g'), keys = new RegExp(`(?<=[{,])${p}(?=:)`, 'g');
    let saved = -(p.length + id.length + 10);
    outside(out, c => { saved += (c.match(dots) || []).length * (p.length - id.length - 1) + (c.match(keys) || []).length * (p.length - id.length - 2); return c; });
    if (saved <= 0) continue;
    ids.shift();
    out = outside(out, c => c.replace(dots, () => `[${id}]`).replace(keys, () => `[${id}]`)).replace('{', () => `{const ${id}='${p}';`);
  }
  out = outside(out, c => c.replace(/\btrue\b/g, '!0').replace(/\bfalse\b/g, '!1'));
  return mergeConsts(out);
};

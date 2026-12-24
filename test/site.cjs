'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const docs = path.resolve(__dirname, '../docs');
const base = new URL('https://example.github.io/amber-tide/');
const read = file => fs.readFileSync(path.join(docs, file), 'utf8');
const links = new Set();
const check = ref => {
  if (ref.startsWith("#")) { assert(html.includes('id="' + ref.slice(1) + '"')); return; }
  const url = new URL(ref, base);
  assert(url.href.startsWith(base.href), 'Project-relative URL required for ' + ref);
  const local = decodeURIComponent(url.pathname.slice(base.pathname.length));
  const file = path.join(docs, local);
  assert(fs.statSync(file).isFile() && fs.statSync(file).size, 'Missing content in ' + local);
  links.add(local);
};
const html = read('index.html');
const css = read('game.css');
const scripts = Array.from(html.matchAll(/<script src="([^"]+)"/g), m => m[1].split('?')[0]);
for (const [, ref] of html.matchAll(/(?:src|href)="([^"]+)"/g)) check(ref);
for (const [, ref] of css.matchAll(/url\(["']?([^)"']+)/g)) check(ref);
for (const script of scripts) {
  new vm.Script(read(script), {filename: script});
  for (const [, ref] of read(script).matchAll(/["'](art\/[\w./-]+\.(?:webp|svg|mp3|jpg))["']/g)) check(ref);
}
const context = vm.createContext({});
for (const script of scripts.filter(x => ['engine.js','story.js','archive.js'].includes(x))) {
  vm.runInContext(read(script), context);
}
const meta = vm.runInContext('({ports, paintings, portArchive, records})', context);
assert.equal(meta.ports.length, 8);
assert.equal(meta.paintings.length, 6);
assert.equal(meta.portArchive.length, meta.ports.length);
for (const {art} of meta.ports) check('art/' + art + '.webp');
for (const [id] of meta.paintings) check('art/archive/' + id + '.jpg');
for (const [, , , , , plate] of meta.portArchive) assert(meta.paintings[plate]);
for (const row of [...meta.portArchive, ...meta.records, ...meta.paintings]) {
  const url = row.find(x => String(x).startsWith('https://'));
  assert(url && new URL(url).hostname);
}
for (let i=0; i<6; i++) check('art/story/' + i + '.webp');
check('art/sea.webp');
for (const file of fs.readdirSync(docs, {recursive:true})) {
  const local = file.split(path.sep).join('/');
  if (/\.(?:webp|jpg|svg|mp3|woff|js|css)$/.test(local)) {
    assert(links.has(local), 'Unverified resource ' + local);
  }
}
assert(fs.existsSync(path.join(docs, '.nojekyll')));
console.log('Verified ' + links.size + ' resources under ' + base.pathname);

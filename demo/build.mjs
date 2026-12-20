import { cpSync, mkdirSync, readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { build } from 'vite';
import react from '@vitejs/plugin-react';
import tailwind from '@tailwindcss/vite';
import { createHash } from 'node:crypto';

const root = '.demo-build';
mkdirSync(root, {recursive:true});
cpSync('src', root + '/src', {recursive:true});
const read = file => readFileSync(file, 'utf8');
const write = (file, text) => writeFileSync(root + '/' + file, text);
function edit(text, pattern, replacement) {
  const result = text.replace(pattern, replacement);
  if (result === text) throw Error('Demo adapter needs updating: ' + pattern);
  return result;
}
for (const name of ['metrics','macroParser','nutritionDb']) write(name+'.ts',read('server/'+name+'.ts'));
write('runtime.js', read('demo/runtime.js'));
write('routes.ts', edit(read('server/routes.ts'), /import .* from 'express';/, "import { Router } from './runtime.js';"));
let db = edit(read('server/db.ts'), /^import .* from 'node:.*';\r?\n/gm, '');
db = edit(db, /export function getDbPath[\s\S]*?  initSchema\(db\);/, `
export function getDb() {
  if (dbInstance) return dbInstance;
  const db = new DatabaseSync();
  db.exec('PRAGMA foreign_keys = ON');
  initSchema(db);`);
write('db.ts', "import { DatabaseSync } from './runtime.js';\n" + db);
write('src/lib/api.ts', "import { localFetch } from '../../runtime.js';\n" +
  edit(read('src/lib/api.ts'), 'await fetch(', 'await localFetch('));
const settings = 'src/pages/SettingsPage.tsx';
let page = edit(read(settings), 'href="/api/data/export"', 'href="#" onClick={download}');
page = edit(page, /All data is stored locally.*forgefuel.db.*/, 'Demo data stays in this browser. Clearing site data removes your changes. Use fictional entries only.');
write(settings, "import { download } from '../../runtime.js';\n" + page);
write('index.html', read('index.html').replace(/.*fonts\.google.*\n/g,'').replace('</head>',
  '<link rel="manifest" href="./app.webmanifest"><meta name="theme-color" content="#101820"></head>'));
write('src/main.tsx', read('src/main.tsx') + `
if ('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(console.warn);
`);
await build({ root, configFile:false, base:'./', plugins:[react(),tailwind()],
  build:{outDir:'../dist-demo',emptyOutDir:true} });
const out = 'dist-demo/';
writeFileSync(out+'icon.svg','<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="22" fill="#101820"/><path fill="#afff6b" d="M30 19H82L77 34H45L42 46H69L64 61H38L32 82H14Z"/></svg>');
writeFileSync(out+'app.webmanifest',JSON.stringify({name:'ForgeFuel Demo',short_name:'ForgeFuel',start_url:'./',display:'standalone',icons:[{src:'icon.svg',sizes:'any',type:'image/svg+xml'}]}));
const files = ['./','index.html','app.webmanifest','icon.svg',...readdirSync(out+'assets').map(x=>'assets/'+x)];
const cache = 'forgefuel-' + createHash('sha256').update(JSON.stringify(files)+read(out+'index.html')+read(out+'icon.svg')+read(out+'app.webmanifest')).digest('hex').slice(0,16);
writeFileSync(out+'sw.js', 'const cache='+JSON.stringify(cache)+', files='+JSON.stringify(files)+';\n'+`
self.addEventListener('install', e=>e.waitUntil(caches.open(cache).then(c=>c.addAll(files))));
self.addEventListener('activate', e=>e.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith('forgefuel-') && k!==cache).map(k=>caches.delete(k))))));
self.addEventListener('fetch', e=>{
  if (e.request.method==='GET' && e.request.url.startsWith(self.registration.scope))
    e.respondWith(caches.open(cache).then(async c=>(await c.match(e.request)) || fetch(e.request)));
});
`);

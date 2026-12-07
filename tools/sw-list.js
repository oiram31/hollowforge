// Réécrit la liste des fichiers mis en cache dans sw.js (à relancer quand on ajoute un fichier).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
export function gameFiles() {
  const out = ['./', './index.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
  const walk = (dir) => {
    for (const f of fs.readdirSync(path.join(root, dir)).sort()) {
      const rel = dir + '/' + f;
      if (fs.statSync(path.join(root, rel)).isDirectory()) walk(rel); else if (/\.(js|css)$/.test(f)) out.push('./' + rel);
    }
  };
  walk('src');
  return out;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const sw = path.join(root, 'sw.js');
  const list = gameFiles().map((f) => `  '${f}',`).join('\n');
  const txt = fs.readFileSync(sw, 'utf8').replace(/(\/\/ FILES:BEGIN.*\n)[\s\S]*?(\s*\/\/ FILES:END)/, `$1${list}\n$2`.replace('\n\n', '\n'));
  fs.writeFileSync(sw, txt);
  console.log('sw.js : ' + gameFiles().length + ' fichiers');
}

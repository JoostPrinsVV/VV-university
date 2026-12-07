// Bouwt de mock-up en zet de build op de branch gh-pages (GitHub Pages).
// De branch gh-pages bevat alleen de build en wordt bij elke publicatie overschreven.
// Gebruik: npm run publiceer
import { execFileSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const git = (args, cwd = root) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] }).trim();

execFileSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true });

const remote = git(['remote', 'get-url', 'origin']);
const versie = git(['rev-parse', '--short', 'HEAD']);
const tmp = mkdtempSync(join(tmpdir(), 'vvu-pages-'));

try {
  cpSync(join(root, 'dist'), tmp, { recursive: true });
  // Zonder dit bestand slaat GitHub Pages sommige bestanden over.
  writeFileSync(join(tmp, '.nojekyll'), '');
  git(['init', '-q', '-b', 'gh-pages'], tmp);
  git(['add', '-A'], tmp);
  git(['commit', '-q', '-m', `Publiceer mock-up (${versie})`], tmp);
  git(['push', '-f', remote, 'gh-pages'], tmp);
  console.log(`Gepubliceerd: versie ${versie} staat op de branch gh-pages.`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

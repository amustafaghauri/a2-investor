#!/usr/bin/env node
/**
 * Publish `dist/` to the `gh-pages` branch so GitHub Pages serves the studio.
 *
 *   npm run deploy        (builds first, then runs this)
 *
 * The publish happens from a scratch clone, so your working tree, branch and
 * history are never touched — `main` stays source-only and `gh-pages` stays
 * build-output-only. Needs no GitHub token beyond ordinary push access, and
 * deliberately pushes no workflow files (the classic OAuth `workflow` scope is
 * not required).
 */
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = dirname(dirname(fileURLToPath(import.meta.url)));
const dist = join(root, 'dist');

if (!existsSync(join(dist, 'index.html'))) {
  console.error('dist/index.html not found — run `npm run build` first.');
  process.exit(1);
}

const run = (cmd, args, cwd) =>
  execFileSync(cmd, args, { cwd, stdio: 'inherit', encoding: 'utf8' });

const remote = execFileSync('git', ['remote', 'get-url', 'origin'], {
  cwd: root,
  encoding: 'utf8',
}).trim();

const stamp = new Date().toISOString().replace('T', ' ').slice(0, 19);
const tmp = mkdtempSync(join(tmpdir(), 'a2-investor-deploy-'));

try {
  run('git', ['init', '-b', 'gh-pages', tmp]);

  for (const entry of readdirSync(dist)) {
    cpSync(join(dist, entry), join(tmp, entry), { recursive: true });
  }
  // Tell GitHub Pages to serve the files verbatim, without Jekyll processing.
  writeFileSync(join(tmp, '.nojekyll'), '');

  run('git', ['add', '-A'], tmp);
  run(
    'git',
    ['-c', 'user.name=a2-investor-deploy', '-c', 'user.email=deploy@localhost',
      'commit', '-m', `Deploy ${stamp}`],
    tmp,
  );
  run('git', ['push', '--force', remote, 'gh-pages:gh-pages'], tmp);

  console.log(`\nPublished dist/ to gh-pages at ${stamp}.`);
} finally {
  rmSync(tmp, { recursive: true, force: true });
}

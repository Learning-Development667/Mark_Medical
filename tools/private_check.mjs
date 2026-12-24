import { execSync } from 'node:child_process';
import { readFileSync, existsSync } from 'node:fs';
const run = (c) => execSync(c, { encoding: 'utf8', maxBuffer: 1e8 });
let input = {};
if (process.argv.includes('--hook')) { try { input = JSON.parse(readFileSync(0, 'utf8')); } catch { input = {}; } }
const command = String((input.tool_input && input.tool_input.command) || '');
if (process.argv.includes('--hook') && !/\bgit\b[\s\S]*\b(commit|push)\b/.test(command)) process.exit(0);
const root = run('git rev-parse --show-toplevel').trim();
process.chdir(root);
const problems = [];
const words = new Set(['CLAUDE.md', 'README.md', 'native/README.md', 'tools/voice/README.md', 'voice/LICENCES.md', 'LICENSE', 'native/ios/what-to-test.txt', 'native/ios/App/CapApp-SPM/README.md', 'CNAME']);
const skip = /^(vendor|guide|data|media|icons|voice\/(ort|uk|us)|native\/(android\/(gradle|app\/src\/main\/assets)|package-lock))/;
const licence = /copyright \(c\)|copyright \d{4}|©|@licen[cs]e|@preserve|SPDX-License/i;
const generated = /^native\/(android\/capacitor\.settings\.gradle|android\/app\/capacitor\.build\.gradle|ios\/App\/CapApp-SPM\/Package\.swift)$/;
const files = run('git ls-files --cached --others --exclude-standard').split('\n').filter((f) => f && existsSync(f));
for (const f of files) {
  if (/\.(md|txt|docx?|pdf|rtf)$/i.test(f) && !words.has(f) && !skip.test(f) && f !== 'robots.txt' && !/^(voice|tools\/voice)\/.*\.txt$/.test(f)) problems.push(`${f}: notes and documents are kept in the private notebook`);
  if (skip.test(f) || !/\.(m?js|cjs|css|html|ya?ml|toml|rules|py|sh|swift|java|kt|gradle|xml)$/.test(f) || generated.test(f) || f === 'tools/private_check.mjs') continue;
  const lines = readFileSync(f, 'utf8').split('\n');
  const hash = /\.(ya?ml|toml|py|sh)$/.test(f);
  lines.forEach((l, i) => {
    const t = l.trim();
    const note = hash ? /^#(?!!)/.test(t) : /^(\/\*|\/\/|<!--|\*\s(?!\{))/.test(t) || /\S\s*<!--/.test(l) || /[;,{}]\s+(\/\*|\/\/)\s/.test(l);
    if (note && !licence.test(lines.slice(i, i + 4).join(' '))) problems.push(`${f}:${i + 1}: a comment in the code`);
  });
}
let ahead = '';
try { ahead = run('git log --format=%B%x00 origin/main..HEAD'); } catch { ahead = ''; }
for (const m of ahead.split('\0')) {
  const said = m.split('\n').map((x) => x.trim()).filter((x) => x && !/^(Co-Authored-By|Claude-Session):/.test(x));
  if (said.length > 1 || (said[0] || '').length > 60) problems.push('a commit message longer than one short line');
}
if (problems.length) {
  console.error('Stopped: something private or explanatory would be made public.\n' + problems.slice(0, 40).join('\n') + (problems.length > 40 ? `\nand ${problems.length - 40} more` : ''));
  process.exit(2);
}
console.log('Private check passed.');

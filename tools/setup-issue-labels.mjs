import { execFileSync } from 'node:child_process';
import registry from './packages.json' with { type: 'json' };

const [repo] = process.argv.slice(2);
if (!repo) throw new Error('Usage: node tools/setup-issue-labels.mjs OWNER/REPO');

const existing = new Set(execFileSync('gh', [
  'api', '--paginate', `repos/${repo}/labels?per_page=100`, '--jq', '.[].name',
], { encoding: 'utf8' }).trim().split('\n'));

const labels = registry.packages.map(pkg => [`pkg:${pkg.id}`, '1d76db', `Affects ${pkg.package}`]);
labels.push(['needs-package', 'fbca04', 'Needs a maintainer to identify the affected packages']);
for (const [name, color, description] of labels) {
  if (!existing.has(name)) {
    execFileSync('gh', ['label', 'create', name, '--repo', repo, '--color', color, '--description', description], { stdio: 'inherit' });
  }
}

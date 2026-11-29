const { packages } = require('../tools/packages.json');

const labelsByPackage = new Map(packages.map(pkg => [pkg.package, `pkg:${pkg.id}`]));
const packageLabels = new Set(labelsByPackage.values());
const needsPackage = 'needs-package';

module.exports = async function route(issues, repo, number) {
  const issue = { ...repo, issue_number: number };
  const { data: { body, labels } } = await issues.get(issue);
  const current = new Set(labels.map(label => label.name));

  // A maintainer or CLI caller may already have routed this issue.
  if (!current.has(needsPackage) && labels.some(label => packageLabels.has(label.name))) return;

  const sections = (body ?? '').replace(/\r\n/g, '\n').split(/^### /m);
  const field = sections.slice(1).find(section => section.startsWith('Affected packages\n'));
  const choices = (field ?? '').split('\n').slice(1).join('\n').trim().split(/,\s*|\n/);
  const wanted = new Set(choices.map(choice => labelsByPackage.get(choice.trim()) ?? needsPackage));
  const missing = [...wanted].filter(label => !current.has(label));
  if (missing.length) await issues.addLabels({ ...issue, labels: missing });
  if (current.has(needsPackage) && !wanted.has(needsPackage)) {
    await issues.removeLabel({ ...issue, name: needsPackage });
  }
};

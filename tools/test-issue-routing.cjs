const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { test } = require('node:test');
const route = require('../.github/route-package-issue.cjs');
const { packages } = require('./packages.json');

function issueBody(choices) {
  return `### Affected packages\n\n${choices}\n\n### Steps to reproduce\n\nUsing @uirouter/angularjs.`;
}

async function routedLabels(body, initial) {
  const labels = new Set(initial);
  const issues = {
    get: async () => ({ data: { body, labels: [...labels].map(name => ({ name })) } }),
    addLabels: async ({ labels: names }) => names.forEach(name => labels.add(name)),
    removeLabel: async ({ name }) => assert.ok(labels.delete(name)),
  };
  await route(issues, { owner: 'example', repo: 'router' }, 1);
  return [...labels].sort();
}

test('both forms offer every registered package and Unsure under the routing heading', () => {
  for (const form of ['bug', 'feature']) {
    const yaml = readFileSync(`.github/ISSUE_TEMPLATE/${form}.yml`, 'utf8');
    const dropdown = yaml.split('  - type: dropdown\n')[1].split('\n  - type:')[0];
    assert.match(dropdown, /label: Affected packages\n/);
    assert.match(dropdown, /multiple: true\n/);
    assert.match(dropdown, /required: true/);
    const choices = [...dropdown.matchAll(/^        - "?([^"\n]+)"?$/gm)].map(match => match[1]);
    assert.deepEqual(choices.sort(), [...packages.map(pkg => pkg.issueOption), 'Unsure'].sort());
  }
});

test('routes every package individually and preserves the issue kind', async () => {
  for (const pkg of packages) {
    for (const choice of [pkg.issueOption, pkg.package]) {
      assert.deepEqual(await routedLabels(issueBody(choice), ['bug', 'needs-package']), ['bug', `pkg:${pkg.id}`]);
    }
  }
});

test('routes multiple selections and ignores other fields', async () => {
  const body = issueBody('Hybrid: AngularJS + React, Plugin: Sticky States').replaceAll('\n', '\r\n');
  assert.deepEqual(await routedLabels(body, ['enhancement', 'needs-package']), ['enhancement', 'pkg:react-hybrid', 'pkg:sticky-states']);
  assert.deepEqual(await routedLabels(issueBody('Hybrid: AngularJS + Angular'), []), ['pkg:angular-hybrid']);
});

test('unsure, blank, and unrecognized submissions stay in triage', async () => {
  for (const body of [null, 'Plain CLI issue mentioning @uirouter/core', issueBody('Unsure'), issueBody('wontfix')]) {
    assert.deepEqual(await routedLabels(body, []), ['needs-package']);
  }
  assert.deepEqual(await routedLabels(issueBody('Unsure, @uirouter/angular'), []), ['needs-package', 'pkg:angular']);
});

test('can finish a partial write and preserves later maintainer corrections on rerun', async () => {
  const body = issueBody('@uirouter/react');
  assert.deepEqual(await routedLabels(body, ['needs-package', 'pkg:react']), ['pkg:react']);
  assert.deepEqual(await routedLabels(body, ['pkg:core', 'question']), ['pkg:core', 'question']);
});

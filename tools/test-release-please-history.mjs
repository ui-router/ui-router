import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { WorkspaceLock } from '../.github/release-please/workspace-lock.mjs';
import { withPackageHistory } from '../.github/release-please/package-history.mjs';
import { ExcludeHousekeeping } from '../.github/release-please/excluded-commits.mjs';
import exclusions from '../.github/release-please/excluded-commits.json' with { type: 'json' };

const require = createRequire(import.meta.url);
const { Manifest, VERSION, setLogger } = require('release-please');
const { FileNotFoundError } = require('release-please/build/src/errors/index.js');
const root = new URL('../', import.meta.url);
const read = file => readFileSync(new URL(file, root), 'utf8');
const config = JSON.parse(read('release-please-config.json'));
const react = 'frameworks/react/uirouter-react';
const angular = 'frameworks/angular/uirouter-angular';
// Synthetic release history needs fixed baselines even when a real release PR
// changes the repository's package and manifest versions.
const versions = Object.fromEntries(Object.keys(config.packages).map(path => [path, '1.0.0']));
versions[react] = '1.0.8';
versions[angular] = '22.0.0';
const logger = Object.fromEntries(['error', 'warn', 'info', 'debug', 'trace'].map(level => [level, () => {}]));
setLogger(logger);
const commit = (sha, message, files = []) => ({ sha, message, files });

async function proposals(commits, releaseConfig = config, tags, baselineVersions = versions, history = withPackageHistory) {
  const github = {
    repository: { owner: 'ui-router', repo: 'ui-router', defaultBranch: 'main' },
    getFileJson: async file => {
      if (file === 'release-please-config.json') return releaseConfig;
      if (file === '.release-please-manifest.json') return baselineVersions;
      return JSON.parse(read(file));
    },
    getFileContentsOnBranch: async file => {
      let text;
      try { text = read(file); } catch { throw new FileNotFoundError(file); }
      return { parsedContent: text, content: Buffer.from(text).toString('base64'), sha: 'fixture' };
    },
    async *releaseIterator() {},
    async *tagIterator() {
      for (const [path, version] of Object.entries(baselineVersions)) {
        yield { name: `${config.packages[path].component}@${version}`, sha: tags?.[path] ?? 'baseline' };
      }
    },
    async *mergeCommitIterator() { yield* commits; },
  };
  const manifest = await Manifest.fromManifest(history(github), 'main', undefined, undefined, { logger });
  manifest.plugins.unshift(new ExcludeHousekeeping(github, 'main', manifest.repositoryConfig));
  assert.equal(manifest.lastReleaseSha, undefined);
  assert.equal(manifest.bootstrapSha, undefined);
  return (await manifest.buildPullRequests()).map(candidate => ({
    ...candidate,
    path: candidate.updates.find(update => update.path.endsWith('/CHANGELOG.md')).path.replace('/CHANGELOG.md', ''),
  }));
}

test('history policy runs against the pinned Release Please library', () => {
  assert.equal(VERSION, '17.3.0');
});

test('housekeeping exclusions use full commit IDs with a review reason', () => {
  for (const [sha, reason] of Object.entries(exclusions)) {
    assert.match(sha, /^[a-f0-9]{40}$/);
    assert.ok(reason.trim());
  }
});

test('excluded changes cannot trigger a bump or enter the notes of a genuine release', async () => {
  const docs = commit('69b5554ac6522820c74119e01321bf8f8e968c9e', 'feat!: docs migration', [react + '/package.json', angular + '/package.json']);
  const baseline = commit('baseline', 'chore: previous release');
  assert.deepEqual(await proposals([docs, baseline]), []);
  const candidates = await proposals([commit('new-fix', 'fix: router update', [react + '/src/router.ts']), docs, baseline]);
  assert.equal(candidates.length, 1);
  const [candidate] = candidates;
  assert.equal(candidate.path, react);
  assert.equal(candidate.version.toString(), '1.0.9');
  assert.match(candidate.body.toString(), /router update/);
  assert.doesNotMatch(candidate.body.toString(), /docs migration/);
});

test('new publish-scripts features cannot trigger proposals', async () => {
  const candidates = await proposals([
    commit('new-cli-feature', 'feat: add local release tooling', ['tools/publish-scripts/release.js']),
    commit('baseline', 'chore: previous release'),
  ]);
  assert.deepEqual(candidates, []);
});

test('empty imported commits cannot bump versions or leak into another package changelog', async () => {
  const history = [
    commit('react-fix', 'fix: keep React routing working', [`${react}/src/router.ts`]),
    commit('angular-feature', 'feat: add Angular routing', [`${angular}/src/router.ts`]),
    // This message and empty file list reproduce the imported Angular commit.
    commit('8a2d6500d335b8400ca48f786aaf33938ac274ce', 'feat: Support Angular 9-10\n\nBREAKING CHANGE:\n- Drop support for Angular v8\n- Add support for Angular v10'),
    commit('empty-release-as', 'chore: set versions\n\nRelease-As: 99.0.0'),
    commit('baseline', 'chore: previously published versions'),
  ];
  const candidates = await proposals(history);
  assert.deepEqual(candidates.map(c => [c.path, c.version.toString()]), [
    [angular, '22.1.0'],
    [react, '1.0.9'],
  ]);
  for (const candidate of candidates) {
    assert.equal(candidate.draft, true);
    assert.doesNotMatch(candidate.body.toString(), /Support Angular 9-10|BREAKING CHANGES|99\.0\.0/);
  }
  assert.doesNotMatch(candidates.find(c => c.path === react).body.toString(), /add Angular routing/);

  // Positive control: the unfiltered configuration actually reproduces the bug.
  const unfiltered = structuredClone(config);
  delete unfiltered['exclude-paths'];
  const broken = await proposals(history.filter(c => c.sha !== 'empty-release-as'), unfiltered);
  assert.equal(broken.find(c => c.path === react).version.toString(), '2.0.0');
  assert.match(broken.find(c => c.path === react).body.toString(), /Support Angular 9-10/);
});

test('real breaking changes and changes spanning packages still reach their packages', async () => {
  const candidates = await proposals([
    commit('react-breaking', 'feat!: remove obsolete React API', [`${react}/src/router.ts`]),
    commit('shared-fix', 'fix: support both frameworks', [`${react}/package.json`, `${angular}/package.json`]),
    commit('baseline', 'chore: previously published versions'),
  ]);
  assert.deepEqual(candidates.map(c => [c.path, c.version.toString()]), [
    [angular, '22.0.1'],
    [react, '2.0.0'],
  ]);
  for (const candidate of candidates) assert.match(candidate.body.toString(), /support both frameworks/);
  assert.match(candidates.find(c => c.path === react).body.toString(), /remove obsolete React API/);
});

test('empty release-tag commits still delimit each package history before filtering', async () => {
  const candidates = await proposals([
    commit('react-fix', 'fix: new React change', [`${react}/src/router.ts`]),
    commit('react-baseline', 'chore: published React'),
    commit('old-react-feature', 'feat!: already published React change', [`${react}/src/router.ts`]),
    commit('angular-fix', 'fix: new Angular change', [`${angular}/src/router.ts`]),
    commit('angular-baseline', 'chore: published Angular'),
    commit('old-angular-feature', 'feat!: already published Angular change', [`${angular}/src/router.ts`]),
    commit('baseline', 'chore: other published versions'),
  ], config, { [react]: 'react-baseline', [angular]: 'angular-baseline' });
  assert.deepEqual(candidates.map(c => [c.path, c.version.toString()]), [
    [angular, '22.0.1'],
    [react, '1.0.9'],
  ]);
  for (const candidate of candidates) assert.doesNotMatch(candidate.body.toString(), /already published/);
});

test('a move retains old-path release boundaries and attributes mixed paths to each owner once', async () => {
  const oldReact = 'framework/react/router';
  const oldAngular = 'framework/angular/router';
  const commits = [
    commit('shared', 'fix: handle a shared change', [oldReact + '/a.ts', react + '/b.ts', oldAngular + '/c.ts']),
    commit('sibling', 'feat!: misleading sibling', [oldReact + '-example/a.ts', 'framework/angular/examples/router.ts']),
    commit('react-tag', 'chore: release React', [oldReact + '/package.json']),
    commit('published', 'feat!: already shipped for React', [oldReact + '/src/router.ts']),
    commit('angular-feature', 'feat: pending for Angular', [oldAngular + '/src/router.ts']),
    commit('angular-tag', 'chore: release Angular', [oldAngular + '/package.json']),
    commit('baseline', 'chore: other releases'),
  ];
  const result = await proposals(commits, config, { [react]: 'react-tag', [angular]: 'angular-tag' });
  assert.deepEqual(result.map(c => [c.path, c.version.toString()]), [[angular, '22.1.0'], [react, '1.0.9']]);
  for (const candidate of result) {
    const notes = candidate.body.toString();
    assert.equal(notes.split('handle a shared change').length - 1, 1);
    assert.doesNotMatch(notes, /misleading sibling|already shipped/);
  }
});

test('replaying all managed packages on pre-#67 main recovers the original React breaking commit', async () => {
  const base = '676f8d284e17e41c71700688916282e1758dfb68';
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  const releaseConfig = JSON.parse(git('show', base + ':release-please-config.json'));
  const baseline = JSON.parse(git('show', base + ':.release-please-manifest.json'));
  const tags = {};
  for (const [path, version] of Object.entries(baseline)) {
    const tag = releaseConfig.packages[path].component + '@' + version;
    tags[path] = git('rev-parse', 'refs/tags/' + tag + '^{commit}').trim();
  }

  // GitHub reports the changed filenames for a merge relative to its first
  // parent. Traverse every parent in date order; only the *diff* is first-parent.
  const log = git('log', '--date-order', '--diff-merges=first-parent', '--name-only', '-z',
    '--format=%x1e%H%x00%B', '-n', String(releaseConfig['commit-search-depth']), base);
  const commits = log.split('\x1e').slice(1).map(record => {
    const [sha, message, ...paths] = record.split('\0');
    if (paths[0]?.startsWith('\n')) paths[0] = paths[0].slice(1);
    return commit(sha, message, paths.filter(Boolean));
  });
  const shas = new Set(commits.map(c => c.sha));
  for (const sha of Object.values(tags)) assert.ok(shas.has(sha), 'scan must reach tag ' + sha);
  const summary = result => result.map(c => [c.path, c.version.toString()]).sort();
  const hybrid = 'frameworks/react-hybrid/uirouter-react-hybrid';
  const before = await proposals(commits, releaseConfig, tags, baseline, github => github);
  assert.deepEqual(summary(before), [[hybrid, '3.0.1'], [react, '1.0.9']]);
  const after = await proposals(commits, releaseConfig, tags, baseline);
  assert.deepEqual(summary(after), [[hybrid, '3.0.1'], [react, '2.0.0']]);
  const notes = after.find(c => c.path === react).body.toString();
  assert.match(notes, /9d3c38b7c0aa7c1eb0a65c6a5f5e5e2106eedd53/);
  assert.match(notes, /Drop support for React 16/);
  assert.ok(after.every(c => c.draft));

  // Exercise the actual Node-strategy manifest updaters and npm's resolver.
  // This snapshot still has the old extra-files rule used by branch previews.
  const plugin = new WorkspaceLock({ getBranchSha: async () => base }, 'main', config.packages);
  await plugin.run(after.map(pullRequest => ({ path: pullRequest.path, pullRequest })));
  const baseLock = git('show', base + ':package-lock.json');
  const locks = Object.fromEntries(after.map(candidate => {
    const updates = candidate.updates.filter(update => update.path === 'package-lock.json');
    assert.equal(updates.length, 1);
    assert.throws(() => updates[0].updater.updateContent('changed upstream'), /Base package-lock.json changed/);
    return [candidate.path, JSON.parse(updates[0].updater.updateContent(baseLock))];
  }));
  assert.equal(locks[react].packages[react].version, '2.0.0');
  assert.equal(locks[react].packages[hybrid].version, '3.0.0');
  const registryCopy = locks[react].packages[hybrid + '/node_modules/@uirouter/react'];
  assert.match(registryCopy.version, /^1\./);
  assert.ok(registryCopy.integrity);
  const expectedHybrid = JSON.parse(baseLock);
  expectedHybrid.packages[hybrid].version = '3.0.1';
  assert.deepEqual(locks[hybrid], expectedHybrid);
});

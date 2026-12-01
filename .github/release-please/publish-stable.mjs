import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, copyFileSync, mkdirSync, appendFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { targetFor, validateVersions } from './stable-targets.mjs';

const read = file => JSON.parse(readFileSync(file, 'utf8'));
const registry = 'https://registry.npmjs.org/';
const npm = args => execFileSync('npm', args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'inherit'] });
const hash = file => 'sha512-' + createHash('sha512').update(readFileSync(file)).digest('base64');

async function metadata(name, version) {
  const url = registry + encodeURIComponent(name) + (version ? '/' + encodeURIComponent(version) : '');
  const response = await fetch(url, { signal: AbortSignal.timeout(30000) });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error('npm registry returned ' + response.status + ' for ' + url);
  return response.json();
}

export async function checkMinimums(pkg, lookup = metadata) {
  const ranges = [...Object.entries(pkg.dependencies ?? {}), ...Object.entries(pkg.peerDependencies ?? {})];
  for (const [name, range] of ranges) {
    if (!name.startsWith('@uirouter/')) continue;
    // These two packages declare exact or caret stable internal minimums.
    const match = /^\^?(\d+\.\d+\.\d+)$/.exec(range);
    if (!match) throw new Error('Unrecognized internal minimum ' + name + ' ' + range);
    const released = await lookup(name, match[1]);
    if (released?.name !== name || released.version !== match[1] || !released.dist?.integrity) {
      throw new Error('Unpublished internal minimum ' + name + '@' + match[1]);
    }
  }
}

export function publicationState(target, packument, integrity) {
  if (!packument || packument.name !== target.name) throw new Error('Expected an existing public npm package');
  const published = packument.versions[target.version];
  if (published) {
    if (published.dist?.integrity !== integrity) throw new Error('Published version has different integrity');
    return 'already published';
  }
  const latest = packument['dist-tags']?.latest;
  if (!/^\d+\.\d+\.\d+$/.test(latest)) throw new Error('Expected an existing stable latest version');
  const parts = latest.split('.').map(Number);
  const delta = target.version.split('.').map((value, i) => Number(value) - parts[i]).find(n => n !== 0);
  if (!(delta > 0)) throw new Error('Refusing to move latest backwards');
  return 'new version';
}

async function run(mode) {
  const target = targetFor(process.env.RELEASE_TAG, process.env.SOURCE_SHA);
  const directory = resolve(process.env.ARTIFACT_DIR);
  const tarball = join(directory, 'package.tgz');
  if (mode === 'stage') {
    const pkg = read(join(target.path, 'package.json'));
    validateVersions(target, pkg, read('.release-please-manifest.json'), read('package-lock.json'));
    await checkMinimums(pkg);
    mkdirSync(directory, { recursive: true });
    const filename = target.name.slice(1).replace('/', '-') + '-' + target.version + '.tgz';
    copyFileSync(join(target.path, '.artifacts/packages', filename), tarball);
    writeFileSync(join(directory, 'release.json'), JSON.stringify({ ...target, integrity: hash(tarball) }));
  }

  process.chdir(directory);
  const integrity = hash(tarball);
  assert.deepEqual(read('release.json'), { ...target, integrity });
  const args = ['publish', tarball, '--registry=' + registry, '--access=public', '--tag=latest', '--ignore-scripts'];
  const dryRun = JSON.parse(npm([...args, '--dry-run', '--offline', '--json']));
  assert.deepEqual(Object.keys(dryRun), [target.name]);
  assert.equal(dryRun[target.name].version, target.version);
  assert.equal(dryRun[target.name].integrity, integrity);

  const state = publicationState(target, await metadata(target.name), integrity);
  if (mode === 'publish') {
    if (process.env.GITHUB_REPOSITORY !== 'ui-router/ui-router' || process.env.GITHUB_REF !== 'refs/heads/main' ||
        process.env.LIVE_ENABLED !== 'true') throw new Error('Live publication requires enabled main');
    if (state === 'new version') {
      npm([...args, '--provenance']);
      let verified = false;
      for (let attempt = 0; attempt < 6; attempt++) {
        const released = await metadata(target.name, target.version);
        if (released?.dist?.integrity === integrity) { verified = true; break; }
        await sleep(3000);
      }
      if (!verified) throw new Error('Published tarball integrity has not been confirmed on npm');
    }
  }
  const result = mode === 'stage' ? 'Dry run' : state === 'new version' ? 'Published' : 'Verified existing publication';
  const summary = `${result}: ${target.name}@${target.version} from ${target.sha} (${integrity})`;
  console.log(summary);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary + '\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const mode = process.argv[2];
  if (!['stage', 'publish'].includes(mode)) throw new Error('Expected stage or publish');
  await run(mode);
}

import { execFileSync } from 'node:child_process';
import { appendFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { components, packagePath, targetFor } from './stable-targets.mjs';
import { createRetryFetch } from './retry-fetch.mjs';

const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const repo = 'ui-router/ui-router';
const api = path => JSON.parse(execFileSync('gh', ['api', `repos/${repo}/${path}`], { encoding: 'utf8' }));

export async function createdTargets(github, Manifest) {
  const targets = [];
  for (const component of components) {
    const path = packagePath(component);
    // Use the library's path filter before it creates a tag or GitHub release.
    const manifest = await Manifest.fromManifest(github, 'main', undefined, undefined, {}, path);
    for (const release of await manifest.createReleases()) {
      if (!release) continue;
      const target = targetFor(release.tagName, release.sha);
      if (target.path !== path || release.path !== target.path || release.version !== target.version || release.draft) {
        throw new Error('Unexpected Release Please output');
      }
      targets.push(target);
    }
  }
  return targets;
}

async function select() {
  const { GITHUB_REPOSITORY, GITHUB_EVENT_NAME, GITHUB_REF, REHEARSE_PR, RETRY_TAG, LIVE_ENABLED } = process.env;
  if (GITHUB_REPOSITORY !== repo) throw new Error('Unexpected repository');
  if (REHEARSE_PR) {
    if (GITHUB_EVENT_NAME !== 'workflow_dispatch' || RETRY_TAG || !/^[1-9]\d*$/.test(REHEARSE_PR)) throw new Error('Expected a single rehearsal PR number');
    const pr = api('pulls/' + REHEARSE_PR);
    const component = components.find(id => pr.head.ref === 'release-please--branches--main--components--' + id);
    if (!component || pr.state !== 'open' || pr.base.ref !== 'main' || pr.head.repo.full_name !== repo ||
        pr.user.login !== 'ui-router-releases[bot]' || !pr.labels.some(label => label.name === 'autorelease: pending')) {
      throw new Error('Expected an open managed release proposal');
    }
    git('fetch', '--no-tags', 'origin', `refs/pull/${REHEARSE_PR}/head`);
    if (git('rev-parse', 'FETCH_HEAD') !== pr.head.sha) throw new Error('Proposal moved during selection');
    const path = packagePath(component);
    const pkg = JSON.parse(git('show', pr.head.sha + ':' + path + '/package.json'));
    return [targetFor(component + '@' + pkg.version, pr.head.sha)];
  }

  if (GITHUB_REF !== 'refs/heads/main' || LIVE_ENABLED !== 'true') throw new Error('Live release selection requires enabled main');
  if (RETRY_TAG && GITHUB_EVENT_NAME === 'workflow_dispatch') {
    const release = api('releases/tags/' + encodeURIComponent(RETRY_TAG));
    if (release.tag_name !== RETRY_TAG || release.draft || release.prerelease) throw new Error('Expected a published stable GitHub release');
    const target = targetFor(RETRY_TAG, release.target_commitish);
    if (git('rev-parse', 'refs/tags/' + target.tag + '^{commit}') !== target.sha) throw new Error('GitHub release and tag disagree');
    return [target];
  }
  if (GITHUB_EVENT_NAME !== 'push' || RETRY_TAG) throw new Error('Expected a main push');
  const { GitHub, Manifest } = createRequire(import.meta.url)('release-please');
  const github = await GitHub.create({owner: 'ui-router', repo: 'ui-router', defaultBranch: 'main',
    token: process.env.RELEASE_PLEASE_TOKEN, fetch: createRetryFetch()});
  return createdTargets(github, Manifest);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const targets = await select();
  appendFileSync(process.env.GITHUB_OUTPUT, 'targets=' + JSON.stringify(targets) + '\n');
  console.log('Selected:', targets.map(target => target.tag).join(', ') || 'none');
}

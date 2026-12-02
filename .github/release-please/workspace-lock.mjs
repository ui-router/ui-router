import { execFileSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';

const { ManifestPlugin } = createRequire(import.meta.url)('release-please/build/src/plugin.js');

export class WorkspaceLock extends ManifestPlugin {
  async run(candidates) {
    if (!candidates.length) return candidates;
    const sha = await this.github.getBranchSha(this.targetBranch);
    if (!sha) throw new Error('Cannot resolve release proposal base ' + this.targetBranch);

    const npmEnv = { ...process.env };
    delete npmEnv.RELEASE_PLEASE_TOKEN;
    const scratch = mkdtempSync(join(tmpdir(), 'release-workspaces-'));
    try {
      const archive = join(scratch, 'base.tar');
      execFileSync('git', ['archive', '--format=tar', '--output', archive, sha]);
      for (const { path, pullRequest } of candidates) {
        // A sibling release PR can select different registry copies of the
        // same workspace. Always resolve from the clean target tree.
        const dir = mkdtempSync(join(scratch, 'candidate-'));
        execFileSync('tar', ['-xf', archive, '-C', dir]);
        const lock = join(dir, 'package-lock.json');
        const originalLock = readFileSync(lock, 'utf8');
        for (const update of pullRequest.updates.filter(update => basename(update.path) === 'package.json')) {
          const file = join(dir, update.path);
          const content = existsSync(file) ? readFileSync(file, 'utf8') : undefined;
          if (content === undefined && !update.createIfMissing) continue;
          const updated = update.updater.updateContent(content);
          if (updated) writeFileSync(file, updated);
        }
        console.log('Resolving npm workspace lock for ' + path + ' at ' + sha);
        execFileSync('npm', ['install', '--package-lock-only', '--ignore-scripts', '--no-audit', '--no-fund'], {
          cwd: dir, env: npmEnv, stdio: 'inherit',
        });
        const resolved = readFileSync(lock, 'utf8');
        if (JSON.parse(resolved).packages[path]?.version !== pullRequest.version.toString()) {
          throw new Error('npm did not resolve the proposed workspace version for ' + path);
        }
        // Branch previews can still read the old extra-files rule from main.
        pullRequest.updates = pullRequest.updates.filter(update => update.path !== 'package-lock.json');
        pullRequest.updates.push({
          path: 'package-lock.json',
          createIfMissing: true,
          updater: {
            updateContent(content) {
              if (content !== originalLock) throw new Error('Base package-lock.json changed during release generation');
              return resolved;
            },
          },
        });
      }
      return candidates;
    } finally {
      rmSync(scratch, { recursive: true, force: true });
    }
  }
}

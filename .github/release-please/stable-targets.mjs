import inventory from '../../tools/packages.json' with { type: 'json' };

export const components = ['react', 'react-hybrid'];
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

export function packagePath(component) {
  const record = inventory.packages.find(pkg => pkg.id === component);
  if (!components.includes(component) || !record) throw new Error('Package is outside the stable rollout');
  return record.manifest.replace(/\/package\.json$/, '');
}

export function targetFor(tag, sha) {
  const [component, version, ...extra] = tag.split('@');
  if (!components.includes(component) || !stableVersion.test(version) || extra.length || !/^[a-f0-9]{40}$/.test(sha)) {
    throw new Error('Expected an enabled stable package tag and a full commit SHA');
  }
  return { component, version, tag, sha, name: '@uirouter/' + component, path: packagePath(component) };
}

export function validateVersions(target, pkg, manifest, lock) {
  const entry = lock.packages[target.path];
  if (pkg.name !== target.name || pkg.version !== target.version || pkg.private ||
      manifest[target.path] !== target.version || entry?.name !== pkg.name || entry.version !== pkg.version) {
    throw new Error('Selected release disagrees with package.json, the release manifest or the root lock');
  }
}

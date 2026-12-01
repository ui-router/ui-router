import { posix } from 'node:path';
import inventory from '../../tools/packages.json' with { type: 'json' };

const moves = inventory.packages
  .map(pkg => ({ from: pkg.historicalDirectory + '/', to: posix.dirname(pkg.manifest) + '/' }))
  .filter(move => move.from !== move.to)
  .sort((a, b) => b.from.length - a.from.length);

// Release Please splits the GitHub history by current path *before* it looks
// for each package's tag SHA. Translate the file list at the iterator boundary
// so the splitter sees both the tagged commit and the subsequent changes.
export function withPackageHistory(github) {
  const client = Object.create(github);
  client.mergeCommitIterator = async function* (branch, options) {
    for await (const commit of github.mergeCommitIterator(branch, options)) {
      if (!commit.files?.length) {
        yield commit;
        continue;
      }
      const files = commit.files.map(file => {
        const move = moves.find(({ from }) => file.startsWith(from));
        return move ? move.to + file.slice(move.from.length) : file;
      });
      yield { ...commit, files };
    }
  };
  return client;
}

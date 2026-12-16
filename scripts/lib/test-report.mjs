// A node:test reporter for scripts/test.mjs: one JSON line per test that passed or failed, with the file it ran in.
// The test entry reads these lines to tell a file that ran its tests from one that exited before them, whose exit code is still 0.
export default async function* report(source) {
  for await (const event of source) {
    if (event.type !== 'test:pass' && event.type !== 'test:fail') continue;
    yield JSON.stringify({ file: event.data.file, name: event.data.name, nesting: event.data.nesting }) + '\n';
  }
}

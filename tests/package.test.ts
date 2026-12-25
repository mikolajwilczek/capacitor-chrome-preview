import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import test from 'node:test';

test('the npm file list includes only current compiler outputs and the demo', () => {
  const { files } = JSON.parse(readFileSync('package.json', 'utf8')) as { files: string[] };
  const outputs = globSync('**/*.{ts,tsx}', { cwd: 'src' })
    .filter((file) => !file.endsWith('.d.ts'))
    .map((file) => `dist/${file.replaceAll('\\', '/').replace(/\.tsx?$/, '.js')}`);

  assert.deepEqual(files.sort(), [...outputs, 'docs/manual-safe-area-test.html'].sort());
});

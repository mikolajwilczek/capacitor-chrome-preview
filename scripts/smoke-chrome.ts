import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';
import { mkdtemp, readdir, rmdir } from 'node:fs/promises';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { pathToFileURL } from 'node:url';
import { stripVTControlCharacters } from 'node:util';
import CDP from 'chrome-remote-interface';
import { createPreviewDevices } from '../src/devices.js';
import { assertDebugPortAvailable, withTimeout, type CdpClient } from '../src/preview-core.js';
import type { PreviewDevice } from '../src/types.js';

async function availablePort(): Promise<number> {
  const server = createServer().listen(0, '127.0.0.1');
  await once(server, 'listening');
  const address = server.address();
  server.close();
  await once(server, 'close');
  assert(address && typeof address !== 'string');
  return address.port;
}

// This function runs inside the bundled demo, in the preview's own target.
function readPage() {
  const css = getComputedStyle(document.documentElement);
  const probe = document.createElement('div');
  const edges = ['top', 'right', 'bottom', 'left'];
  probe.style.padding = edges.map(edge => `env(safe-area-inset-${edge})`).join(' ');
  document.body.append(probe);
  const style = getComputedStyle(probe);
  const env = edges.map(edge => style.getPropertyValue(`padding-${edge}`));
  probe.remove();
  return {
    url: location.href,
    viewport: [innerWidth, innerHeight, devicePixelRatio],
    touch: navigator.maxTouchPoints,
    css: edges.map(edge => css.getPropertyValue(`--safe-area-inset-${edge}`).trim()),
    env,
    roots: document.querySelectorAll('#capacitor-chrome-preview-root').length,
    hardware: Array.from(document.querySelectorAll('.ccp-hardware-overlay'), el => el.className),
    buttons: document.querySelectorAll('[data-ccp-navigation-action]').length,
    edges: document.querySelectorAll('[data-ccp-edge-back]').length,
  };
}

async function checkPage(client: CdpClient, device: PreviewDevice, url: string): Promise<void> {
  const { result, exceptionDetails } = await client.Runtime.evaluate({
    expression: `(${readPage.toString()})()`,
    returnByValue: true,
  });
  assert.equal(exceptionDetails, undefined);
  const { top, right, bottom, left } = device.safeArea;
  const insets = [top, right, bottom, left].map(value => `${value}px`);
  assert.deepEqual(result.value, {
    url,
    viewport: [device.width, device.height, device.deviceScaleFactor],
    touch: 5,
    css: insets,
    env: insets,
    roots: 1,
    hardware: [`ccp-hardware-overlay ccp-hardware-${device.hardwareOverlay.type}`],
    buttons: device.systemBars?.navigationMode === 'three-button' ? 3 : 0,
    edges: device.systemBars?.navigationMode === 'gesture' ? 2 : 0,
  });
}

assert.equal(process.platform, 'darwin', 'This interactive test requires macOS and Google Chrome.');
const port = await availablePort();
const cwd = await mkdtemp(join(tmpdir(), 'chrome-preview-smoke-'));
const profiles = join(cwd, '.tmp', 'chrome-preview-profile');
const demo = pathToFileURL(resolve('docs/manual-safe-area-test.html'));
demo.searchParams.set('smoke', randomUUID());
const devices = createPreviewDevices('black');

// macOS script needs a pipe instead of Node's socket on stdin. Ink gets a real terminal.
const cli = spawn('/bin/sh', [
  '-c', 'cat | /usr/bin/script -q /dev/null "$@"', 'smoke',
  '/bin/sh', '-c', 'stty cols 240 rows 40; exec "$@"', 'preview',
  process.execPath, resolve('dist/preview.js'), demo.href,
], { cwd, env: { ...process.env, CAP_CHROME_PREVIEW_PORT: String(port), TERM: 'xterm-256color' } });
const closed = once(cli, 'close');
let output = '';
cli.stdout.setEncoding('utf8').on('data', chunk => { output += chunk; });
cli.stderr.pipe(process.stderr);

async function waitForStatus(key = ''): Promise<void> {
  const start = output.length;
  if (key) cli.stdin.write(key);
  const deadline = Date.now() + (key ? 15_000 : 35_000);
  while (Date.now() < deadline && cli.exitCode === null) {
    await delay(80);
    const status = stripVTControlCharacters(output.slice(start)).replace(/\s+/g, ' ');
    if (status.includes('runtime installed') && /viewport \d+x\d+ verified \| DPR [\d.]+ verified/.test(status)) return;
  }
  throw new Error(`No verified status after ${key || 'startup'}: ${stripVTControlCharacters(output.slice(start)).slice(-950)}`);
}

async function exercise(): Promise<void> {
  await waitForStatus();
  const runs = await readdir(profiles);
  assert.equal(runs.length, 1);
  assert.match(runs[0], /^[a-f0-9-]{36}$/);
  const targets = await CDP.List({ host: '127.0.0.1', port });
  const target = targets.find(t => t.type === 'page' && t.url === demo.href);
  assert(target, 'Missing the uniquely marked demo target');
  const client = await CDP({ target, port });
  try {
    for (const [index, device] of devices.entries()) {
      if (index) await waitForStatus(String(index + 1));
      await checkPage(client, device, demo.href);
      console.log('Verified', device.id);
    }

    const active = devices[devices.length - 1];
    const other = await CDP({ target, port });
    try {
      await other.Emulation.setDeviceMetricsOverride({ width: 324, height: 588, deviceScaleFactor: 1, mobile: true });
      const { result } = await other.Runtime.evaluate({ expression: 'window.devicePixelRatio' });
      assert.equal(result.value, 1);
    } finally {
      await other.close();
    }
    await waitForStatus('r');
    await checkPage(client, active, demo.href);
    console.log('Verified restore after a second CDP client changed the scale');

    const { result } = await client.Runtime.evaluate({ expression: 'location.hash = "#away"; location.hash' });
    assert.equal(result.value, '#away');
    await waitForStatus('o');
    await checkPage(client, active, demo.href);
    assert.deepEqual((await client.Page.getNavigationHistory()).entries.map(e => e.url), [demo.href]);
    console.log('Verified return to launch URL and history reset');

    // Keep stdin open until Chrome disconnects so EOF cannot stand in for q.
    const disconnected = new Promise<void>(resolve => client.on('disconnect', resolve));
    cli.stdin.write('q');
    await withTimeout(disconnected, 30_000, 'waiting for q to close Chrome');
  } finally {
    await client.close();
  }
}

try {
  await withTimeout(exercise(), 100_000, 'running Chrome smoke test');
} catch (error) {
  if (cli.exitCode === null) {
    cli.stdin.write('\u0003');
    await delay(250);
  }
  throw error;
} finally {
  cli.stdin.end();
  const [code] = await withTimeout(closed, 35_000, 'waiting for the preview CLI to exit');
  assert.equal(code, 0, stripVTControlCharacters(output).slice(-950));
  assert.doesNotMatch(output, /cleanup failed|cleanup was incomplete|profile retained/i);
  await assertDebugPortAvailable(port);
  assert.deepEqual(await readdir(profiles), [], `Profile remained under ${profiles}`);
  await delay(5_000);
  assert.deepEqual(await readdir(profiles), [], `Profile reappeared under ${profiles}`);
  await rmdir(profiles);
  await rmdir(join(cwd, '.tmp'));
  await rmdir(cwd);
  console.log('Verified quit, released port and temporary profile removal');
}

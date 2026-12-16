import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const terminal = new URL('../src/console/console-extend.mjs', import.meta.url).href;

// Use a separate process so each test gets the terminal's actual startup settings.
function render({width = 80, color = true, tty = true, term = 'xterm'} = {}) {
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
        Object.defineProperties(process.stdout, {
            isTTY: {value: ${tty}}, columns: {value: ${width}}, hasColors: {value: () => true}
        });
        const ui = await import('${terminal}');
        ui.header('1.0.18');
        console.log(ui.choice('deploy', '↑', 'Deploy', 'Build and upload a layout').name);
        ui.step(1, 'Check layout');
        ui.field('Layout', 'Linen Studio');
        ui.field('Package', 'linen-studio-store');
        ui.field('Version', '1.0.2');
        ui.success('Upload accepted');
        ui.info('Line\\n\\x1b[2Jtest');
        ui.failure('Upload failed.', 'Check your connection.');
    `], {encoding: 'utf8', env: {...process.env, TERM: term, NO_COLOR: color ? '' : '1', FORCE_COLOR: undefined}});
    assert.equal(child.status, 0, child.stderr);
    return child.stdout + child.stderr;
}

test('wide terminals show a colored header, menu hints and status text', () => {
    const result = render();
    assert.match(result, /\x1b\[1;36m◆  Selldone/);
    assert.match(result, /Build and upload a layout/);
    assert.match(result, /1\/4 ─/);
    assert.match(result, /✓.*Upload accepted/);
    assert.doesNotMatch(result, /\x1b\[2J/);
    assert.match(result, /Error: Upload failed/);
});

test('narrow monochrome terminals retain Unicode and complete values', () => {
    const result = render({width: 32, color: false});
    assert.doesNotMatch(result, /\x1b|Build and upload|Storefront CLI/);
    assert.match(result, /◆  Selldone/);
    assert.match(result, /linen-studio-store/);
    assert.ok(result.trimEnd().split(/\r?\n/).every(line => line.length <= 32));
});

test('pipes and dumb terminals have readable status lines without decorations', () => {
    for (const result of [render({tty: false}), render({term: 'dumb'})]) {
        assert.doesNotMatch(result, /\x1b|◆|✓|─|↑/);
        assert.match(result, /\[1\/4\] Check layout/);
        assert.match(result, /Package: linen-studio-store/);
        assert.match(result, /OK  Upload accepted/);
    }
});

test('progress ends on its own line and stays within the terminal width', () => {
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
        import {EventEmitter} from 'node:events';
        Object.defineProperty(process.stdout, 'isTTY', {value: true});
        Object.defineProperties(process.stderr, {isTTY: {value: true}, columns: {value: 32}});
        const ui = await import('${terminal}');
        const file = new EventEmitter();
        const finish = ui.uploadProgress(file, 8);
        file.emit('data', Buffer.alloc(4));
        file.emit('data', Buffer.alloc(4));
        finish();
        file.emit('data', Buffer.alloc(1));
    `], {encoding: 'utf8', env: {...process.env, TERM: 'xterm', NO_COLOR: '1', FORCE_COLOR: undefined}});
    assert.equal(child.status, 0, child.stderr);
    assert.match(child.stderr, /░.*0%\r.*█.*50%\r.*█.*100%\n$/);
    assert.ok(child.stderr.split('\r').every(line => line.length <= 32));
});

test('sizes use binary units and keep small files readable', async () => {
    const {sizeLabel} = await import(terminal);
    assert.equal(sizeLabel(101), '101 B');
    assert.equal(sizeLabel(1536), '1.5 KiB');
    assert.equal(sizeLabel(2097152), '2.0 MiB');
});

test('layout summaries display real account capacity, stable and beta versions', async t => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), 'selldone-terminal-'));
    const originalHome = os.homedir;
    os.homedir = () => home;
    t.after(() => {
        os.homedir = originalHome;
        fs.rmSync(home, {recursive: true, force: true});
    });
    const {ApiLayoutsList} = await import('../src/apis/api-layouts-list.mjs');
    const {Server} = await import('../src/server.mjs');
    const lines = [];
    t.mock.method(console, 'log', line => lines.push(line));
    const data = {layouts_count: 1, layout_limit: 1, layouts: [{
        name: 'Linen Studio', package: 'linen-studio-store', version_stable: '1.0.0', version_beta: '1.0.2'
    }]};
    t.mock.method(Server, 'GetRequest', async () => data);
    await ApiLayoutsList.getLayoutsList();
    assert.match(lines.join(' '), /1 of 1 used.*linen-studio-store.*Stable: 1\.0\.0.*Beta: 1\.0\.2/);
    lines.length = 0;
    data.layouts = [];
    data.layout_limit = data.layouts_count = 0;
    await ApiLayoutsList.getLayoutsList();
    assert.match(lines.join(' '), /0 of 0 used/);
});

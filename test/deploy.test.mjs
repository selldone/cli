import test, {after, beforeEach} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import {createHash, randomBytes} from 'node:crypto';
import os from 'node:os';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {once} from 'node:events';

const cwd = process.cwd();
const project = fs.mkdtempSync(path.join(os.tmpdir(), 'selldone-cli-'));
process.chdir(project);

// Isolate both the saved login and the API. No real account or shop is involved.
const home = os.homedir;
os.homedir = () => project;
const {Authentication} = await import('../src/authentication.mjs');
os.homedir = home;
const {default: Config} = await import('../src/config.mjs');
const {default: Manifest} = await import('../src/manifest.mjs');
const {default: VueBuild} = await import('../src/vue-build.mjs');
const {default: deploy} = await import('../deploy.mjs');
const {Package} = await import('../src/package.mjs');
const {configureStorefrontBuild} = await import('../src/create-project/new-project.mjs');

let user, authStatus, check, upload, status, requests, submitted, archive;
const server = http.createServer(async (req, res) => {
    requests.push(req.url);
    assert.equal(req.headers.authorization, 'Bearer fixture');
    let body;
    if (req.url === '/auth') {
        if (authStatus === 'reset') return req.socket.destroy();
        res.statusCode = authStatus;
        body = authStatus === 200 ? {user, has_2fa: user === null} : {error: true};
    } else if (req.url === '/verify') {
        const input = await new Response(req).json();
        body = input.code === '123456' ? {success: true, user: {name: 'Test shopper'}} : {success: false};
    } else if (req.url === '/check') {
        const input = await new Response(req).json();
        assert.deepEqual(input, {package: manifest.package, version: manifest.version});
        body = check;
    } else {
        assert.equal(req.url, '/upload');
        const form = await new Response(req, {headers: req.headers}).formData();
        submitted = JSON.parse(form.get('manifest'));
        const file = form.get('file');
        assert.equal(file.name, 'dist.zip');
        assert.equal(file.type, 'application/zip');
        archive = Buffer.from(await file.arrayBuffer());
        assert.ok(Number(req.headers['content-length']) > archive.length);
        assert.equal(req.headers['idempotency-key'], createHash('sha256').update(archive).digest('hex'));
        if (upload === 'interrupt') return req.socket.destroy();
        res.statusCode = status;
        body = upload;
    }
    res.end(typeof body === 'string' ? body : JSON.stringify(body));
});
server.listen(0, '127.0.0.1');
await once(server, 'listening');
const origin = 'http://127.0.0.1:' + server.address().port;
Config.SELLDONE_2FA_CHECK_URL = origin + '/auth';
Config.SELLDONE_2FA_VERIFY_URL = origin + '/verify';
Config.SELLDONE_API_CHECK_VERSION_URL = origin + '/check';
Config.SELLDONE_API_UPLOAD_URL = origin + '/upload';
const startLogin = Authentication.auth;
Authentication.auth = () => assert.fail('Unexpected login retry');
Authentication.setAccessToken('fixture');
Package.SCRIPT_AGENT = 'npm';

const manifest = {package: 'example-storefront', version: '1.0.0', name: 'Example Shop', storefront: true, backoffice: false};
fs.writeFileSync('package.json', JSON.stringify({scripts: {'build-production': 'node build.cjs'}}));
fs.writeFileSync('build.cjs', `
    const fs = require('fs');
    fs.mkdirSync('dist/app/js', {recursive: true});
    fs.writeFileSync('dist/app/shop.js', 'export default {}');
    fs.writeFileSync('dist/app/shop.css', 'body { color: red }');
    fs.writeFileSync('dist/app/js/extra.js', 'export default 1');
    fs.writeFileSync('dist/index.html', 'outside the app');
`);
const log = console.log, error = console.error;
let output;
beforeEach(() => {
    process.exitCode = 0;
    output = [];
    console.error = console.log = (...parts) => output.push(parts.join(' '));
    Config.DEBUG_MODE = true;
    Authentication.setAccessToken('fixture');
    fs.writeFileSync('dist.zip', '');
    fs.mkdirSync('dist/app', {recursive: true});
    fs.writeFileSync('dist/app/shop.js', 'export default {}');
    fs.writeFileSync('manifest.json', JSON.stringify({...manifest, deploy_server: 'build-only', deploy_path: ''}));
    user = {premium: false};
    authStatus = 200;
    Manifest.verifyWithUser = async () => true;
    requests = [];
    check = {success: true, layout: null};
    upload = {success: true, deploy: {layout_id: 42}};
    status = 200;
});

after(() => {
    console.log = log;
    console.error = error;
    server.close();
    process.chdir(cwd);
    fs.rmSync(project, {recursive: true, force: true});
});

test('first private layout builds and uploads without Premium', async () => {
    Config.DEBUG_MODE = false;
    await deploy();
    assert.equal(process.exitCode, 0, output.join('\n'));
    assert.deepEqual(requests, ['/auth', '/check', '/upload']);
    assert.deepEqual(submitted, manifest);
    assert.deepEqual(archive, fs.readFileSync('dist.zip'));
    for (const entry of ['app/', 'app/shop.js', 'app/shop.css', 'app/js/extra.js']) {
        assert.ok(archive.includes(entry), entry);
    }
    assert.ok(!archive.includes('index.html') && !archive.includes('dist/'));
    assert.match(output.join(' '), /1\/4.*Check layout.*2\/4.*Build storefront.*3\/4.*Package files.*4\/4.*Upload to Selldone/);
    assert.match(output.join(' '), /Ready.*developer\/layouts\/42/);
    assert.doesNotMatch(output.join(' '), /now live/);
});

test('a large layout streams intact and includes fallback CSS', {timeout: 15000}, async t => {
    fs.rmSync('dist/app/shop.css', {force: true});
    fs.writeFileSync('dist/app/large.bin', randomBytes(1024 * 1024));
    t.after(() => fs.unlinkSync('dist/app/large.bin'));
    await deploy();
    assert.equal(process.exitCode, 0, output.join('\n'));
    assert.deepEqual(requests, ['/auth', '/check', '/upload']);
    assert.ok(archive.length > 1024 * 1024);
    assert.deepEqual(archive, fs.readFileSync('dist.zip'));
    assert.ok(archive.includes('app/large.bin'));
    assert.ok(archive.includes('app/shop.css'));
    assert.equal(fs.existsSync('dist/app/shop.css'), false);
});

test('updates use the confirmed package and version even if the manifest changes during build', async () => {
    check.layout = {id: 42};
    Manifest.verifyWithUser = async () => {
        fs.writeFileSync('manifest.json', '{}');
        return true;
    };
    await deploy();
    assert.deepEqual(requests, ['/auth', '/check', '/upload']);
    assert.deepEqual(submitted, manifest);
    assert.equal(process.exitCode, 0);
});

test('a Premium account uses the same server checks', async () => {
    user.premium = true;
    await deploy();
    assert.deepEqual(requests, ['/auth', '/check', '/upload']);
    assert.equal(process.exitCode, 0);
});

for (const [label, code, body, expected] of [
    ['account quota', 200, {error: true, error_msg: 'Layout limit reached'}, /Layout limit reached/],
    ['invalid manifest', 422, {name: ['Invalid name']}, /Invalid name/],
    ['forbidden', 403, {message: 'Permission denied'}, /Permission denied/],
    ['invalid response', 502, '<html>gateway</html>', /HTTP 502/],
    ['incomplete upload response', 200, '{"success":', /Check this package and version/],
]) {
    test(label + ' fails once without reauthenticating or reporting success', async () => {
        status = code;
        upload = body;
        await deploy();
        assert.equal(process.exitCode, 1);
        process.exitCode = 0;
        assert.deepEqual(requests, ['/auth', '/check', '/upload']);
        assert.match(output.join(' '), expected);
        assert.doesNotMatch(output.join(' '), /Upload accepted|gateway/);
    });
}

test('connection failures are reported without a second login', async () => {
    const url = Config.SELLDONE_API_UPLOAD_URL;
    Config.SELLDONE_API_UPLOAD_URL = 'http://127.0.0.1:0/upload';
    try {
        await deploy();
        assert.equal(process.exitCode, 1);
        assert.deepEqual(requests, ['/auth', '/check']);
        assert.doesNotMatch(output.join(' '), /Upload accepted/);
        assert.match(output.join(' '), /Check this package and version/);
    } finally {
        Config.SELLDONE_API_UPLOAD_URL = url;
        process.exitCode = 0;
    }
});

function terminal(t, enabled) {
    for (const stream of [process.stdin, process.stdout]) {
        const previous = Object.getOwnPropertyDescriptor(stream, 'isTTY');
        Object.defineProperty(stream, 'isTTY', {configurable: true, value: enabled});
        t.after(() => {
            if (previous) Object.defineProperty(stream, 'isTTY', previous);
            else delete stream.isTTY;
        });
    }
}

for (const status of ['reset', 403, 429, 503]) {
    test(`sign-in check failure (${status}) keeps the saved login and stops before building`, async () => {
        authStatus = status;
        await deploy();
        assert.equal(process.exitCode, 1);
        process.exitCode = 0;
        assert.equal(Authentication.getAccessToken(), 'fixture');
        assert.equal(Authentication.USER, null);
        assert.deepEqual(requests, ['/auth']);
        assert.match(output.join(' '), /try again/);
    });
}

test('only a rejected saved login starts a new sign-in', async t => {
    authStatus = 401;
    const login = t.mock.method(Authentication, 'auth', () => {});
    await deploy();
    assert.equal(login.mock.callCount(), 1);
    assert.equal(Authentication.getAccessToken(), '');
    assert.deepEqual(requests, ['/auth']);
});

test('a failed check during browser sign-in never restarts it or clears a previous login', async () => {
    authStatus = 401;
    await Authentication.check2FAStatus(() => assert.fail('Unexpected build'), true);
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    assert.equal(Authentication.getAccessToken(), 'fixture');
});

test('non-interactive runs stop before entering a code or opening a browser', async t => {
    terminal(t, false);
    t.mock.method(Authentication, 'auth', startLogin);
    user = null;
    await deploy();
    assert.equal(process.exitCode, 1);
    assert.match(output.join(' '), /Two-factor authentication required/);
    assert.equal(Authentication.getAccessToken(), 'fixture');
    process.exitCode = 0;
    Authentication.logout();
    await deploy();
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    assert.match(output.join(' '), /Sign-in required/);
    assert.deepEqual(requests, ['/auth']);
});

test('the masked verification prompt requires six digits and server approval', async t => {
    terminal(t, true);
    const {default: inquirer} = await import('inquirer');
    let code = '000000';
    t.mock.method(inquirer, 'prompt', async ([prompt]) => {
        assert.equal(prompt.type, 'password');
        assert.ok(prompt.mask);
        assert.notEqual(prompt.validate('123'), true);
        assert.equal(prompt.validate(code), true);
        return {code};
    });
    user = null;
    await deploy();
    assert.deepEqual(requests, ['/auth', '/verify']);
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    code = '123456';
    requests = [];
    await deploy();
    assert.equal(process.exitCode, 0);
    assert.deepEqual(requests, ['/auth', '/verify', '/check', '/upload']);
    assert.doesNotMatch(output.join(' '), /000000|123456/);
});

test('retry after losing the response preserves the upload across timestamp changes', async () => {
    fs.rmSync('dist/app/shop.css', {force: true});
    upload = 'interrupt';
    await deploy();
    assert.equal(process.exitCode, 1);
    assert.match(output.join(' '), /selldone deploy again/);
    const original = archive;

    process.exitCode = 0;
    check = {error: true, code: 19014, can_retry: true, layout: {package: manifest.package}};
    upload = {success: true, deploy: {layout_id: 42}};
    fs.utimesSync('dist/app/shop.js', 1680000000, 1680000000);
    let prompt;
    Manifest.verifyWithUser = async message => { prompt = message; return true; };
    await deploy();
    assert.match(prompt, /already registered/);
    assert.equal(process.exitCode, 0, output.join(' '));
    assert.deepEqual(archive, original);
    assert.deepEqual(requests, ['/auth', '/check', '/upload', '/auth', '/check', '/upload']);

    fs.writeFileSync('dist/app/shop.js', 'export default {changed:true}');
    upload = {error: true, error_msg: 'Version already exists.'};
    await deploy();
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    assert.notDeepEqual(archive, original);
    assert.match(output.join(' '), /Version already exists/);
});

test('duplicate versions stop before confirmation', async () => {
    check = {error: true, error_msg: 'Version is duplicated'};
    Manifest.verifyWithUser = async () => assert.fail('Unexpected prompt');
    await deploy();
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    assert.deepEqual(requests, ['/auth', '/check']);
    assert.match(output.join(' '), /Version is duplicated/);
});

test('cancellation stops before build and upload', async () => {
    Manifest.verifyWithUser = async () => false;
    await deploy();
    assert.deepEqual(requests, ['/auth', '/check']);
    assert.equal(process.exitCode, 0);
});

test('missing login, malformed manifests and invalid package IDs cannot upload', async () => {
    Authentication.USER = null;
    await VueBuild.execBuild();
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    for (const value of [null, '{', JSON.stringify({...manifest, package: 'com.example.layout'}), JSON.stringify({...manifest, name: 'short'})]) {
        if (value === null) fs.unlinkSync('manifest.json');
        else fs.writeFileSync('manifest.json', value);
        requests = [];
        await deploy();
        assert.equal(process.exitCode, 1);
        process.exitCode = 0;
        assert.deepEqual(requests, ['/auth']);
    }
});

test('an empty JavaScript entry cannot upload', async () => {
    fs.writeFileSync('dist/app/shop.js', '');
    await deploy();
    assert.equal(process.exitCode, 1);
    process.exitCode = 0;
    assert.deepEqual(requests, ['/auth', '/check']);
    assert.match(output.join(' '), /dist\/app\/shop.js/);
});

test('scaffolding adapts the stock Vite config and preserves other templates', async () => {
    fs.writeFileSync('vite.config.ts', 'const VERSION_DIR = manifest.version;\nexport default { base: baseURL, };');
    await configureStorefrontBuild();
    const config = fs.readFileSync('vite.config.ts', 'utf8');
    assert.ok(config.includes('VERSION_DIR = "app"') && config.includes('IS_PRODUCTION ? "./" : baseURL'));
    fs.writeFileSync('vite.config.ts', 'export default { base: baseURL, };');
    await configureStorefrontBuild();
    assert.equal(fs.readFileSync('vite.config.ts', 'utf8'), 'export default { base: baseURL, };');
});

test('--version reports the installed CLI version outside its own directory', () => {
    const main = fileURLToPath(new URL('../main.mjs', import.meta.url));
    const version = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url))).version;
    const child = spawnSync(process.execPath, [main, '--version'], {
        env: {...process.env, HOME: project, USERPROFILE: project}, encoding: 'utf8', timeout: 10000
    });
    assert.equal(child.status, 0, child.stderr);
    assert.equal(child.stdout.trim().split('\n').pop(), version);
});

test('deploy --help never starts authentication', () => {
    const main = new URL('../main.mjs', import.meta.url).href;
    const auth = new URL('../src/authentication.mjs', import.meta.url).href;
    const child = spawnSync(process.execPath, ['--input-type=module', '-e', `
        import os from 'node:os';
        os.homedir = () => process.cwd();
        const {Authentication} = await import('${auth}');
        Authentication.getAccessToken = () => process.exit(9);
        process.argv = ['node', 'selldone', 'deploy', '--help'];
        await import('${main}');
    `], {encoding: 'utf8', timeout: 10000});
    assert.equal(child.status, 0, child.stderr);
    assert.match(child.stdout, /--help/);
});

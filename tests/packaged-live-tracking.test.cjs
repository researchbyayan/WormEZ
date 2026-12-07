// Runs the packaged app (not the dev build) end to end: the three AI models load from the installed
// resources, Live Tracking follows a real larva from a camera feed, and the hands-off Live Tracking mode
// records, scans, approves and analyzes the clip with no one at the computer.
// The camera is a stand-in: a canvas that plays tests/fixtures/larva-dish-12s.mp4 in a loop.
// Set WORMEZ_EXE to the packaged executable. CI sets it to dist-electron/win-unpacked/WormEZ.exe.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const os = require('node:os');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { _electron } = require('playwright');

const exe = process.env.WORMEZ_EXE;
const clip = pathToFileURL(path.resolve(__dirname, 'fixtures', 'larva-dish-12s.mp4')).href;

async function launch(t) {
    const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'wormez-packaged-'));
    const app = await _electron.launch({ executablePath: exe, args: [`--user-data-dir=${path.join(temp, 'profile')}`], env: { ...process.env, ELECTRON_DISABLE_SECURITY_WARNINGS: 'true' } });
    t.after(async () => { await app.close().catch(() => {}); await fs.rm(temp, { recursive: true, force: true }).catch(() => {}); });
    const page = await app.firstWindow();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('dialog', d => { errors.push(`Unexpected dialog: ${d.message()}`); void d.dismiss(); });
    await page.waitForFunction(() => document.documentElement.classList.contains('ribbon-ui') && !!window.__wormez, null, { timeout: 120000 });
    await page.evaluate(async src => {
        const v = document.createElement('video');
        v.muted = true; v.loop = true; v.src = src; v.style.cssText = 'position:fixed;left:-9999px;width:640px';
        document.body.append(v);
        await v.play();
        const c = document.createElement('canvas'); c.width = v.videoWidth; c.height = v.videoHeight;
        const g = c.getContext('2d');
        (function draw() { g.drawImage(v, 0, 0); requestAnimationFrame(draw); })();
        navigator.mediaDevices.getUserMedia = async () => c.captureStream(30);
        navigator.mediaDevices.enumerateDevices = async () => [{ kind: 'videoinput', deviceId: 'fake', label: 'Test camera' }];
    }, clip);
    return { page, errors };
}

async function startLive(page, save) {
    await page.locator('.rx-top button:has-text("Live Tracking")').click();
    await page.waitForFunction(() => !document.getElementById('cameraPanel').hidden && !document.getElementById('liveOptions').hidden, null, { timeout: 30000 });
    await page.evaluate(s => {
        document.getElementById('liveSave').checked = s;
        const d = document.getElementById('liveDuration');
        d.insertAdjacentHTML('beforeend', '<option value="0.25">15 s</option>');
        d.value = '0.25';
    }, save);
    await page.evaluate(() => document.getElementById('recordCamera').click());
}

test('packaged app: models, live tracking and hands-off analysis', { skip: !exe && 'WORMEZ_EXE not set', timeout: 2400000 }, async t => {
    await t.test('all three AI models load from the installed app', async t => {
        const { page, errors } = await launch(t);
        const st = await page.evaluate(async () => ({
            larva: await window.wormezDesktop.larvaStatus(),
            dish: await window.wormezDesktop.petriStatus(),
            tapir: await window.wormezDesktop.tapirStatus()
        }));
        for (const [k, v] of Object.entries(st)) assert.equal(v.available, true, `${k}: ${JSON.stringify(v)}`);
        assert.deepEqual(errors, []);
    });

    await t.test('Live Tracking without saving gives distance and speed', async t => {
        const { page, errors } = await launch(t);
        await startLive(page, false);
        await page.waitForFunction(() => !document.getElementById('liveResults').hidden, null, { timeout: 120000 });
        const out = await page.evaluate(() => ({ text: document.getElementById('liveResults').innerText, csv: !document.getElementById('liveCsv').hidden, n: __wormez.state.provisional.filter(p => p.status !== 'uncertain').length }));
        assert.match(out.text, /Distance travelled/, out.text);
        assert.ok(out.n >= 10, `only ${out.n} tracked samples\n${out.text}`);
        assert.equal(out.csv, true);
        assert.deepEqual(errors, []);
    });

    await t.test('Live Tracking with saving records and analyzes on its own', async t => {
        const { page, errors } = await launch(t);
        await startLive(page, true);
        await page.waitForFunction(() => ['results', 'error'].includes(__wormez.state.workflowPhase), null, { timeout: 1500000 });
        const r = await page.evaluate(() => ({ phase: __wormez.state.workflowPhase, total: __wormez.state.totalFrames, track: __wormez.state.track.filter(Boolean).length, errs: __wormez.state.errors.map(e => e.message || String(e)) }));
        assert.equal(r.phase, 'results', JSON.stringify(r));
        assert.ok(r.total > 100 && r.track > r.total * 0.5, JSON.stringify(r));
        assert.deepEqual(errors, []);
    });
});

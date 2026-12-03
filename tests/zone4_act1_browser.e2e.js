/** Real Chromium campaign transition, keyboard/touch traversal, fire feedback and visual evidence. */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright'), { startServer } = require('../server');
const out = path.resolve('output/qa/cinder-city'); fs.mkdirSync(out, { recursive: true });
const report = { passed: false, checks: [], errors: [], screenshots: [] };
async function main() {
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log: () => {} });
    await new Promise(r => server.once('listening', r));
    let browser, page;
    try {
        browser = await chromium.launch({ headless: true, ...(process.env.SCAR_BROWSER_PATH ? { executablePath: process.env.SCAR_BROWSER_PATH } : {}) });
        page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
        page.setDefaultTimeout(20000); page.on('pageerror', e => report.errors.push(String(e)));
        await page.goto(`http://127.0.0.1:${server.address().port}/?nointro&stage=z3_act3`);
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded);
        await page.evaluate(() => {
            const g = sonicGame; g.titleCard = null; g.fadeAlpha = 0; g.stageTime = 70;
            Object.assign(g.player, { score: 17000, lives: 5, shield: true, rings: 22 });
            g.terrain.boss.defeated = true;
            const cap = g.terrain.capsule; g.player.x = cap.x; g.player.y = cap.y - 100; g.player.ysp = 4; g.player.state = SonicEngine.STATE.AIRBORNE;
        });
        await page.waitForFunction(() => sonicGame.terrain.capsule.opened);
        await page.evaluate(() => { sonicGame.terrain.capsule.elapsed = 179; });
        await page.waitForFunction(() => !!sonicGame.actClear);
        await page.evaluate(() => { sonicGame.updateActClear(1, true); sonicGame.updateActClear(1, true); });
        await page.waitForFunction(() => sonicGame.stageName === 'z4_act1');
        assert(await page.evaluate(() => sonicGame.player.score > 17000 && sonicGame.player.lives === 5 && sonicGame.player.shield && sonicGame.player.rings === 0 && sonicGame.player.fireExposure.frames === 0));
        report.checks.push('Zone 3 capsule, tally and fade enter Zone 4 with correct carryover');
        await page.evaluate(() => { sonicGame.gotoCheckpoint(0); sonicGame.titleCard = null; sonicGame.fadeAlpha = 0; });
        await page.keyboard.down('ArrowRight');
        await page.waitForFunction(() => sonicGame.terrain.goalPost.spinning || sonicGame.terrain.goalPost.cleared, null, { timeout: 120000 });
        await page.keyboard.up('ArrowRight');
        assert(await page.evaluate(() => sonicGame.player.lives >= 5));
        report.checks.push('complete beginning-to-end keyboard run reaches the signpost without losing a life');
        await page.locator('#game').screenshot({ path: path.join(out, 'act-clear.png') }); report.screenshots.push('act-clear.png');
        // Capture the real renderer, not a mockup, at each route landmark.
        await page.evaluate(() => { sonicGame.loadStage('z4_act1', { skipTitleCard: true, skipFade: true }); sonicGame.paused = true; });
        // Keep the frozen scene visible in evidence captures; the pause guard
        // itself is still exercised through the actual keyboard/UI below.
        await page.addStyleTag({ content: '#pause-panel { display: none !important; }' });
        for (let cp = 0; cp < 6; cp++) {
            await page.evaluate(index => { const g = sonicGame; g.gotoCheckpoint(index); g.paused = true; g.stageTime = 15; g.render(); }, cp);
            const name = `checkpoint-${cp + 1}.png`; await page.locator('#game').screenshot({ path: path.join(out, name) }); report.screenshots.push(name);
        }
        for (const [name, x, route] of [['rooftop-route', 6500, 1], ['road-loop', 9560, -1]]) {
            await page.evaluate(({ x, route }) => {
                const g = sonicGame, s = route < 0 ? g.terrain.z4a1.main : g.terrain.z4a1.roads[route];
                g.player.place(x, 0, s.f(x)); g.snapCamera(); g.render();
            }, { x, route });
            await page.locator('#game').screenshot({ path: path.join(out, name + '.png') }); report.screenshots.push(name + '.png');
        }
        await page.evaluate(() => {
            const g = sonicGame; g.gotoCheckpoint(0); g.paused = false; g.titleCard = null; g.fadeAlpha = 0;
            g.player.place(1000, 0, 560); g.player.shield = true; g.player.rings = 0; g.stageTime = 15;
            window.cinderAudioCount = 0;
            const original = g.player.events.heatWarning;
            g.player.events.heatWarning = (...args) => { window.cinderAudioCount++; original(...args); };
            g.snapCamera();
        });
        await page.waitForFunction(() => sonicGame.player.fireExposure.warning);
        await page.keyboard.press('KeyP'); await page.waitForFunction(() => sonicGame.paused);
        const frozen = await page.evaluate(() => sonicGame.player.fireExposure.frames);
        await page.waitForTimeout(220); assert.strictEqual(await page.evaluate(() => sonicGame.player.fireExposure.frames), frozen);
        await page.locator('#game').screenshot({ path: path.join(out, 'fire-warning.png') }); report.screenshots.push('fire-warning.png');
        assert.strictEqual(await page.evaluate(() => window.cinderAudioCount), 1);
        await page.keyboard.press('KeyP');
        await page.waitForFunction(() => !sonicGame.player.shield);
        assert(await page.evaluate(() => sonicGame.player.invulnTimer > 0));
        report.checks.push('visible heat warning and one shared warning sound precede shield damage; pause freezes exposure');
        await page.evaluate(() => {
            const g = sonicGame; g.gotoCheckpoint(0); g.paused = false; g.titleCard = null; g.fadeAlpha = 0;
            g.player.place(700, 0, 560); g.snapCamera();
        });
        const client = await page.context().newCDPSession(page);
        const point = await page.locator('.tbtn[data-key="right"]').evaluate(el => {
            const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 12 };
        });
        // Browser-native touch events exercise elementFromPoint and ownership.
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await page.waitForFunction(() => sonicGame.player.x > 1140);
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        report.checks.push('touch direction input traverses the teaching flame with shared controls');
        report.renderProfile = await page.evaluate(() => {
            const g = sonicGame; g.paused = true; g.gotoCheckpoint(4); g.stageTime = 15;
            const times = [];
            for (let i = 0; i < 180; i++) { g.terrain.clock += 1; const start = performance.now(); g.render(); times.push(performance.now() - start); }
            times.sort((a, b) => a - b);
            return { renderer: 'Chromium canvas CPU submission; excludes GPU/compositor and physical-device guarantees', frames: times.length, medianMs: times[90], p95Ms: times[171] };
        });
        assert.deepStrictEqual(report.errors, []); report.passed = true;
    } catch (error) {
        if (page) {
            report.failureState = await page.evaluate(() => {
                const g = sonicGame, p = g.player;
                return { x: p.x, y: p.y, state: p.state, gsp: p.gsp, lives: p.lives, right: g.input.right, paused: g.paused, stageTime: g.stageTime, heat: p.fireExposure };
            }).catch(() => null);
            await page.locator('#game').screenshot({ path: path.join(out, 'failure.png') }).catch(() => {});
        }
        throw error;
    } finally {
        if (browser) await browser.close(); await new Promise(r => server.close(r));
        fs.writeFileSync(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    }
}
main().then(() => console.log(JSON.stringify(report, null, 2))).catch(e => { console.error(e); process.exitCode = 1; });

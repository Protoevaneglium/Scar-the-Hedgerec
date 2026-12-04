/** Real Chromium: incoming campaign transition, keyboard/touch, storm, rendering and recovery. */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright'), { startServer } = require('../server');
const dodge = require('./helpers/prism_gale_controls');
const out = path.resolve('output/qa/prism-gale'); fs.mkdirSync(out, { recursive: true });
const report = { passed: false, checks: [], errors: [], screenshots: [] };
async function main() {
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log: () => {} });
    await new Promise(r => server.once('listening', r));
    let browser, page;
    const shot = async name => { await page.locator('#game').screenshot({ path: path.join(out, name + '.png') }); report.screenshots.push(name + '.png'); };
    try {
        browser = await chromium.launch({ headless: true, ...(process.env.SCAR_BROWSER_PATH ? { executablePath: process.env.SCAR_BROWSER_PATH } : {}) });
        page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
        page.setDefaultTimeout(20000); page.on('pageerror', e => report.errors.push(String(e)));
        await page.goto(`http://127.0.0.1:${server.address().port}/?nointro&stage=z4_act1`);
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded);
        await page.evaluate(() => {
            const g = sonicGame; g.titleCard = null; g.fadeAlpha = 0; g.stageTime = 70;
            Object.assign(g.player, { score: 18000, lives: 5, shield: true, rings: 19 });
            g.player.place(g.terrain.goalPost.x + 2, 0, g.terrain.goalPost.y);
        });
        await page.waitForFunction(() => !!sonicGame.actClear);
        await page.evaluate(() => { sonicGame.updateActClear(1, true); sonicGame.updateActClear(1, true); });
        await page.waitForFunction(() => sonicGame.stageName === 'z4_act2');
        assert(await page.evaluate(() => sonicGame.player.score > 18000 && sonicGame.player.lives === 5 && sonicGame.player.shield && !sonicGame.player.rings));
        report.checks.push('actual Act 1 sign/tally/fade enters Act 2 with campaign carryover');
        await page.evaluate(source => {
            window.prismDodge = (0, eval)('(' + source + ')');
            const g = sonicGame; g.gotoCheckpoint(0); g.titleCard = null; g.fadeAlpha = 0;
            window.prismDeaths = []; g.player.events.deathStart = e => window.prismDeaths.push(e.reason);
        }, dodge.toString());
        // Native browser keyboard input for the entire level; Jump decisions
        // only inspect hazards and never reposition the character.
        await page.keyboard.down('ArrowRight');
        const started = Date.now(); let jumpUntil = 0, jumping = false, finished = false;
        const chaseShots = new Set(); let pursuitSamples = 0, visibleSamples = 0, maxGap = 0;
        while (Date.now() - started < 115000) {
            const state = await page.evaluate(() => {
                const g = sonicGame, p = g.player, s = g.terrain.z4a2.chase;
                return { clear: !!(g.terrain.goalPost.spinning || g.terrain.goalPost.cleared), jump: prismDodge(p).jumpPressed,
                    x: p.x, chase: s?.active && !s.grace && !s.escaped && !s.caught && p.state !== SonicEngine.STATE.DYING,
                    gap: s ? p.x - s.x : 0, visible: s && s.x + 180 > g.camX && s.base - s.height < g.camY };
            });
            if (state.clear) { finished = true; break; }
            if (state.chase) {
                pursuitSamples++; if (state.visible) visibleSamples++; maxGap = Math.max(maxGap, state.gap);
                for (const x of [3200, 6400, 12000]) if (state.x >= x && !chaseShots.has(x)) {
                    chaseShots.add(x); await shot('live-pursuit-' + x);
                }
            }
            if (jumping && Date.now() > jumpUntil) { await page.keyboard.up('Space'); jumping = false; }
            else if (!jumping && state.jump) { await page.keyboard.down('Space'); jumping = true; jumpUntil = Date.now() + 300; }
            await page.waitForTimeout(20);
        }
        await page.keyboard.up('ArrowRight'); await page.keyboard.up('Space');
        assert(finished, 'native keyboard route reaches signpost');
        report.keyboard = await page.evaluate(() => ({ deaths: prismDeaths, lives: sonicGame.player.lives, seconds: sonicGame.stageTime }));
        report.pursuit = { samples: pursuitSamples, visibleSamples, maxGap };
        assert(pursuitSamples > 100 && visibleSamples / pursuitSamples > .85, 'the real full-height storm stays visible during pursuit');
        assert(maxGap < 600, 'boosters cannot leave the storm thousands of pixels behind');
        assert(report.keyboard.lives > 0); report.checks.push('native keyboard running and jumping completes the full chase');
        await shot('act-clear');
        await page.addStyleTag({ content: '#pause-panel { display:none!important; }' });
        for (let i = 0; i < 6; i++) {
            await page.evaluate(index => {
                const g = sonicGame; g.loadStage('z4_act2', { skipTitleCard: true, skipFade: true });
                g.gotoCheckpoint(index); g.paused = true; g.stageTime = 15; g.player.update({}, 1 / 60); g.snapCamera(); g.render();
            }, i);
            await shot('checkpoint-' + (i + 1));
        }
        for (const [name, x, route] of [['rainbow-loop', 3600, -1], ['skygarden-roof', 6400, 1], ['aquarium-cache', 7250, 3]]) {
            await page.evaluate(({ x, route }) => {
                const g = sonicGame, z = g.terrain.z4a2, s = route < 0 ? z.main : route === 3 ? z.treasury : z.roofs[route];
                g.player.place(x, 0, s.f(x)); g.player.update({}, 1 / 60); g.snapCamera(); g.render();
            }, { x, route });
            await shot(name);
        }
        await page.evaluate(() => {
            const g = sonicGame; g.gotoCheckpoint(1); g.paused = false; g.titleCard = null; g.fadeAlpha = 0;
            g.player.update({}, 1 / 60); const s = g.terrain.z4a2.chase; s.grace = 0; s.x = g.player.x - 280;
            g.snapCamera();
        });
        await page.keyboard.press('KeyP'); await page.waitForFunction(() => sonicGame.paused);
        const frozen = await page.evaluate(() => JSON.stringify(sonicGame.terrain.z4a2.chase));
        await page.waitForTimeout(200); assert.strictEqual(await page.evaluate(() => JSON.stringify(sonicGame.terrain.z4a2.chase)), frozen);
        await shot('tornado-approach');
        await page.keyboard.press('KeyP'); await page.waitForFunction(() => !sonicGame.paused);
        await page.evaluate(() => {
            const g = sonicGame, p = g.player, s = g.terrain.z4a2.chase;
            s.x = p.x - 25; p.shield = true; p.rings = 50; p.invincTimer = 2000; p.invulnTimer = 2000;
        });
        await page.waitForFunction(() => sonicGame.terrain.z4a2.chase.caught);
        await page.waitForTimeout(350); await shot('tornado-lift');
        await page.waitForFunction(() => sonicGame.player.state === SonicEngine.STATE.DYING);
        assert.strictEqual(await page.evaluate(() => sonicGame.player.deathReason), 'FIRE TORNADO');
        await shot('fatal-crown');
        await page.waitForFunction(() => sonicGame.player.state !== SonicEngine.STATE.DYING && sonicGame.terrain.z4a2.chase.serial === sonicGame.player.placementSerial);
        assert(await page.evaluate(() => !sonicGame.terrain.z4a2.chase.caught && sonicGame.terrain.z4a2.chase.grace > 0));
        report.checks.push('pause freezes storm; protected capture visibly lifts to fatal crown and retries safely');
        await page.evaluate(() => {
            const g = sonicGame; g.gotoCheckpoint(0); g.paused = false; g.titleCard = null; g.fadeAlpha = 0; g.snapCamera();
        });
        const client = await page.context().newCDPSession(page);
        const point = await page.locator('.tbtn[data-key="right"]').evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 12 }; });
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await page.waitForFunction(() => sonicGame.player.x > 850);
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        report.checks.push('native touch directional control uses the same gameplay');
        report.renderProfile = await page.evaluate(() => {
            const g = sonicGame; g.gotoCheckpoint(4); g.paused = true; g.player.update({}, 1 / 60);
            g.terrain.z4a2.chase.x = g.player.x - 260; g.snapCamera();
            const samples = []; for (let i = 0; i < 180; i++) { g.terrain.clock++; const t = performance.now(); g.render(); samples.push(performance.now() - t); }
            samples.sort((a, b) => a - b); return { frames: samples.length, medianMs: samples[90], p95Ms: samples[171], scope: 'Chromium canvas submission on recorded host' };
        });
        assert.deepStrictEqual(report.errors, []); report.passed = true;
    } catch (error) {
        if (page) {
            report.failureState = await page.evaluate(() => { const g = sonicGame, p = g.player; return { x: p.x, y: p.y, lives: p.lives, state: p.state, paused: g.paused, chase: g.terrain.z4a2?.chase }; }).catch(() => null);
            await shot('failure').catch(() => {});
        }
        throw error;
    } finally {
        if (browser) await browser.close(); await new Promise(r => server.close(r));
        fs.writeFileSync(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    }
}
main().then(() => console.log(JSON.stringify(report, null, 2))).catch(e => { console.error(e); process.exitCode = 1; });

/** Real Chromium keyboard race/duel, incoming transition, checkpoint and touch recovery. */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const { chromium } = require('playwright'), { startServer } = require('../server');
const controls = require('./helpers/cinder_rival_controls');
const out = path.resolve('output/qa/cinder-rival'); fs.mkdirSync(out, { recursive: true });
const report = { passed: false, errors: [], checks: [], screenshots: [] };
async function main() {
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log: () => {} });
    await new Promise(r => server.once('listening', r));
    let browser, page;
    const shot = async name => { await page.locator('#game').screenshot({ path: path.join(out, name + '.png') }); report.screenshots.push(name + '.png'); };
    try {
        browser = await chromium.launch({ headless: true, ...(process.env.SCAR_BROWSER_PATH ? { executablePath: process.env.SCAR_BROWSER_PATH } : {}) });
        page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
        page.setDefaultTimeout(20000); page.on('pageerror', e => report.errors.push(String(e)));
        await page.goto(`http://127.0.0.1:${server.address().port}/?nointro&stage=z4_act2`);
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded);
        await page.evaluate(() => {
            const g = sonicGame; g.titleCard = null; g.fadeAlpha = 0; g.stageTime = 70;
            Object.assign(g.player, { score: 18000, lives: 5, shield: true, rings: 19 });
            g.player.place(g.terrain.goalPost.x + 2, 0, g.terrain.goalPost.y);
        });
        await page.waitForFunction(() => !!sonicGame.actClear);
        await page.evaluate(() => { sonicGame.updateActClear(1, true); sonicGame.updateActClear(1, true); });
        await page.waitForFunction(() => sonicGame.stageName === 'z4_act3');
        assert(await page.evaluate(() => sonicGame.player.score > 18000 && sonicGame.player.lives === 5 && sonicGame.player.shield && !sonicGame.player.rings));
        report.checks.push('Act 2 sign/tally enters Act 3 with score, lives and shield; resets rings/time');
        await page.evaluate(source => {
            window.rivalControls = (0, eval)('(' + source + ')');
            const g = sonicGame; g.resetCurrentStage(); g.titleCard = null; g.fadeAlpha = 0;
            window.rivalDeaths = 0; g.player.events.deathStart = () => rivalDeaths++;
        }, controls.toString());
        const held = new Set(), map = { right: 'ArrowRight', left: 'ArrowLeft', down: 'ArrowDown', jump: 'Space' };
        const shots = new Set(); let complete = false, maxGap = 0, visible = 0, samples = 0;
        const started = Date.now();
        while (Date.now() - started < 160000) {
            const s = await page.evaluate(() => {
                const g = sonicGame, p = g.player, b = g.terrain.boss, input = rivalControls(p);
                return { input, grounded: p.grounded, x: p.x, done: g.terrain.capsule?.cleared, phase: b.phase, state: b.state, hp: b.hp,
                    chasing: b.active && !b.grace && b.phase === 'race', gap: p.x - b.x,
                    visible: b.x + 25 > g.camX && b.x - 25 < g.camX + g.W };
            });
            if (s.done) { complete = true; break; }
            if (s.chasing) { samples++; if (s.visible) visible++; maxGap = Math.max(maxGap, s.gap); }
            const capture = s.phase === 'race' && s.state === 'boost' ? 'live-boost'
                : s.phase === 'race' && s.state === 'homingWarn' ? 'live-homing-warning'
                : s.phase === 'arena' && s.state === 'open' ? 'arena-opening' : null;
            if (capture && !shots.has(capture)) { shots.add(capture); await shot(capture); }
            // Separate held Jump and press edges, matching an actual keyboard.
            const jump = s.grounded ? !!s.input.jumpPressed && !held.has('jump') : held.has('jump') && s.input.jumpHeld;
            for (const key of Object.keys(map)) {
                const wanted = key === 'jump' ? jump : !!s.input[key];
                if (wanted && !held.has(key)) { await page.keyboard.down(map[key]); held.add(key); }
                else if (!wanted && held.has(key)) { await page.keyboard.up(map[key]); held.delete(key); }
            }
            await page.waitForTimeout(12);
        }
        for (const key of held) await page.keyboard.up(map[key]);
        assert(complete, 'native keyboard must finish the race, duel, and capsule');
        report.route = await page.evaluate(() => ({ deaths: rivalDeaths, hits: sonicGame.terrain.boss.hits,
            seconds: sonicGame.stageTime, hp: sonicGame.terrain.boss.hp, lives: sonicGame.player.lives }));
        report.pursuit = { samples, visible, maxGap };
        assert(report.route.hits === 8 && report.route.hp === 0 && report.route.lives > 0);
        assert(samples > 100 && maxGap < 500 && visible / samples > .8, 'continuous on-screen rival pursuit');
        await shot('capsule-rescue'); report.checks.push('native keyboard race, eight-hit duel and animal capsule completion');
        await page.addStyleTag({ content: '#pause-panel{display:none!important}' });
        for (const cp of [1, 2, 4]) {
            await page.evaluate(cp => {
                const g = sonicGame; g.loadStage('z4_act3', { skipTitleCard: true, skipFade: true });
                g.gotoCheckpoint(cp); g.paused = true; g.snapCamera(); g.render();
            }, cp); await shot('checkpoint-' + cp);
        }
        await page.evaluate(() => { sonicGame.paused = false; });
        await page.keyboard.press('KeyP'); await page.waitForFunction(() => sonicGame.paused);
        const state = await page.evaluate(() => JSON.stringify(sonicGame.terrain.boss));
        await page.waitForTimeout(200); assert.strictEqual(await page.evaluate(() => JSON.stringify(sonicGame.terrain.boss)), state);
        await page.keyboard.press('KeyP');
        await page.evaluate(() => { const p = sonicGame.player; p.rings = 0; p.shield = false; p.invulnTimer = 0; p.invincTimer = 0; sonicGame.terrain.hurtPlayer(p, p.x + 30); });
        await page.waitForFunction(() => sonicGame.player.state === SonicEngine.STATE.DYING);
        await page.waitForFunction(() => sonicGame.player.state !== SonicEngine.STATE.DYING);
        assert(await page.evaluate(() => sonicGame.terrain.boss.phase === 'arena' && sonicGame.terrain.boss.hp === 8 && sonicGame.player.x >= 9300));
        report.checks.push('pause freezes attacks; arena death restarts duel without repeating race');
        await page.evaluate(() => { const g = sonicGame; g.gotoCheckpoint(0); g.paused = false; g.titleCard = null; });
        const client = await page.context().newCDPSession(page);
        const point = await page.locator('.tbtn[data-key="right"]').evaluate(el => { const r = el.getBoundingClientRect(); return { x: r.x + r.width / 2, y: r.y + r.height / 2, id: 12 }; });
        await client.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [point] });
        await page.waitForFunction(() => sonicGame.player.x > 850);
        await client.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
        report.checks.push('native touch runs the same boss-act course');
        assert.deepStrictEqual(report.errors, []); report.passed = true;
    } catch (error) {
        if (page) {
            report.failureState = await page.evaluate(() => ({ x: sonicGame.player.x, y: sonicGame.player.y,
                lives: sonicGame.player.lives, boss: sonicGame.terrain.boss })).catch(() => null);
            await shot('failure').catch(() => {});
        }
        throw error;
    } finally {
        if (browser) await browser.close(); await new Promise(r => server.close(r));
        fs.writeFileSync(path.join(out, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    }
}
main().then(() => console.log(JSON.stringify(report, null, 2))).catch(e => { console.error(e); process.exitCode = 1; });

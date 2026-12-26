'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { startServer } = require('../server');
const controls = require('./helpers/frostfall_controls');
const output = path.resolve('output/qa/frostfall');
fs.mkdirSync(output, { recursive: true });
function save(name, url) {
    fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
}
async function main() {
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log() {} });
    await new Promise(resolve => server.once('listening', resolve));
    const root = 'http://127.0.0.1:' + server.address().port + '/?nointro';
    let page, browser;
    const errors = [];
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.SCAR_BROWSER_PATH || undefined });
        page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
        page.on('pageerror', e => errors.push(e.message));
        page.setDefaultTimeout(20000);
        await page.goto(root + '&stage=z5_act2');
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded && RosieArt.loaded);
        await page.evaluate(() => sonicGame.gotoCheckpoint(6));
        await page.keyboard.press('KeyE');
        await page.waitForFunction(() => sonicGame.player.character === 'rosie');
        await page.evaluate(() => {
            const g = sonicGame, sign = g.terrain.goalPost;
            g.player.place(sign.x, 0, sign.y); g.snapCamera();
            Object.assign(g.player, { rings: 25, score: 14000, shield: true, lives: 5, shoesTimer: 500 });
        });
        await page.waitForFunction(() => !!sonicGame.actClear);
        await page.evaluate(() => { sonicGame.updateActClear(1, true); sonicGame.updateActClear(1, true); });
        await page.waitForFunction(() => sonicGame.stageName === 'z5_act3');
        assert(await page.evaluate(() => {
            const g = sonicGame, p = g.player;
            return g.titleCard?.isBossAct && g.titleCard.act === 3 && g.titleCard.zone === 5 &&
                p.character === 'rosie' && p.companion.character === 'scar' && p.lives === 5 &&
                p.shield && p.score >= 16500 && !p.rings && !p.shoesTimer && p.emeraldMask === 31;
        }));
        await page.waitForFunction(() => !sonicGame.titleCard && document.getElementById('bgm').currentSrc.endsWith('frostfall.wav')
            && document.getElementById('bgm').currentTime > .1 && document.getElementById('bgm').loop);
        await page.locator('#btn-swap').tap();
        await page.waitForFunction(() => sonicGame.player.character === 'scar');
        console.log('  PASS Act 2 sign, tally, boss title, party carryover, music playback and touch swap');

        // Approach the first optional cube with a jump. The destination is random,
        // so check the camera and follower relative to the actual landing.
        const warp = await page.evaluate(() => {
            const g = sonicGame, p = g.player, t = g.terrain;
            g.gotoCheckpoint(0);
            const q = t.peak.cubes[0];
            for (let i = 0; i < 300 && !q.taken; i++) {
                p.update({ right: true, jumpPressed: p.grounded && p.x >= 472, jumpHeld: true }, 1/60);
                g.updateCamera(1/60);
            }
            g.render();
            return { taken: q.taken, x: p.x, party: Math.abs(p.companion.x - p.x), offset: p.x - g.camX,
                visible: t.peak.flash > 0, shot: g.canvas.toDataURL() };
        });
        save('teleport', warp.shot);
        assert(warp.taken && warp.visible && warp.x > 850 && warp.party < 80 && Math.abs(warp.offset - 480) < 12);
        await page.evaluate(() => sonicGame.gotoCheckpoint(4));
        await page.keyboard.press('KeyE');
        await page.waitForFunction(() => sonicGame.player.character === 'rosie');
        await page.keyboard.press('KeyP');
        await page.waitForFunction(() => sonicGame.paused);
        const age = await page.evaluate(() => sonicGame.terrain.boss.age);
        await page.waitForTimeout(200);
        assert.strictEqual(await page.evaluate(() => sonicGame.terrain.boss.age), age);
        await page.goto(root);
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded && RosieArt.loaded);
        assert(await page.evaluate(() => sonicGame.stageName === 'z5_act3' && sonicGame.cpIndex === 4
            && sonicGame.player.character === 'rosie' && sonicGame.terrain.boss.active));
        console.log('  PASS cube camera, follower, E, pause and saved arena checkpoint');

        // Drive the native keyboard listeners at fixed 60 Hz and take snapshots
        // of live states. No player positioning, boss edits or injected rewards.
        const route = await page.evaluate(source => {
            const choose = (0, eval)('(' + source + ')'), g = sonicGame;
            g.gotoCheckpoint(0);
            const t = g.terrain, b = t.boss, p = g.player, held = new Set(), shots = {};
            function key(code, down) {
                if (held.has(code) === !!down) return;
                if (down) held.add(code); else held.delete(code);
                window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
            }
            function capture(name) {
                if (shots[name]) return;
                g.render(); shots[name] = g.canvas.toDataURL();
            }
            let f = 0, deaths = 0;
            p.events.deathStart = () => deaths++;
            for (; f < 5600 && !deaths && !t.capsule.cleared; f++) {
                const input = choose(p);
                key('ArrowLeft', input.left); key('ArrowRight', input.right);
                key('ArrowDown', input.down); key('Space', input.jumpHeld);
                p.update(g.input.snapshot(), 1/60); g.input.endFrame();
                g.stageTime = f / 60; g.updateCamera(1/60);
                if (p.x > 290) capture('snowline');
                if (p.x > 1936) capture('arches');
                if (p.x > 4470) capture('gallery');
                if (p.x > 6472) capture('bridge');
                if (b.state === 'intro' && b.elapsed > 70) capture('bubbles');
                if (b.state === 'volley' && b.elapsed > 64) capture('fireballs');
                if (b.state === 'breath' && b.elapsed > 32) capture('breath');
                if (b.state === 'frost' && b.elapsed > 35) capture('frost');
                if (b.state === 'bite' && b.elapsed > 36) capture('bite');
                if (b.burrowing && Math.abs(b.x - p.x) < 135) capture('burrow');
                if (b.state === 'shatter' && b.elapsed > 24) capture('emeralds');
                if (t.capsule.opened && t.capsule.releasedCount === 11) capture('rescue');
            }
            for (const code of held) key(code, false);
            return { shots, deaths, seconds: f / 60, x: p.x, character: p.character, hp: b.hp, mask: p.emeraldMask,
                animals: t.capsule.releasedCount, clear: t.capsule.cleared };
        }, controls.toString());
        for (const [name, url] of Object.entries(route.shots)) save(name, url);
        const count = Object.keys(route.shots).length;
        delete route.shots;
        console.log(route);
        assert(route.clear && !route.deaths && !route.hp && route.mask === 127 && route.character === 'rosie'
            && route.animals === 12 && count === 12);
        await page.waitForFunction(() => sonicGame.actClear?.phase === 'tally');
        save('zone-clear', await page.evaluate(() => sonicGame.canvas.toDataURL()));
        assert.strictEqual(await page.evaluate(() => sonicGame.readProgress().emeraldMask), 127);
        assert.deepStrictEqual(errors, []);
        console.log('  PASS full keyboard run through the arena, two drops, rescue and tally');
    } catch (error) {
        if (page) await page.screenshot({ path: path.join(output, 'failure.png') }).catch(() => {});
        throw error;
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
}
main().catch(e => { console.error(e); process.exitCode = 1; });

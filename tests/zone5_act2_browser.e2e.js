'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const { startServer } = require('../server');
const controls = require('./helpers/peak_controls');

const output = path.resolve('output/qa/frozen-peak');
fs.mkdirSync(output, { recursive: true });
function save(name, url) {
    fs.writeFileSync(path.join(output, name + '.png'), Buffer.from(url.split(',')[1], 'base64'));
}

async function main() {
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log() {} });
    await new Promise(resolve => server.once('listening', resolve));
    const root = 'http://127.0.0.1:' + server.address().port + '/?nointro';
    const errors = [];
    let browser, page;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.SCAR_BROWSER_PATH || undefined });
        page = await browser.newPage({ viewport: { width: 1100, height: 720 }, hasTouch: true });
        page.setDefaultTimeout(20000);
        page.on('pageerror', err => errors.push(err.message));
        await page.goto(root + '&stage=z5_act1');
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded && RosieArt.loaded);
        await page.evaluate(() => sonicGame.gotoCheckpoint(5));
        await page.keyboard.press('KeyE');
        await page.waitForFunction(() => sonicGame.player.character === 'rosie');
        await page.evaluate(() => {
            const g = sonicGame, sign = g.terrain.goalPost;
            g.player.place(sign.x, 0, sign.y); g.snapCamera();
            Object.assign(g.player, { score: 14000, shield: true, rings: 15, lives: 5, shoesTimer: 800 });
        });
        await page.waitForFunction(() => !!sonicGame.actClear);
        await page.evaluate(() => { sonicGame.updateActClear(1, true); sonicGame.updateActClear(1, true); });
        await page.waitForFunction(() => sonicGame.stageName === 'z5_act2');
        assert(await page.evaluate(() => {
            const g = sonicGame, p = g.player;
            return g.titleCard?.act === 2 && p.character === 'rosie' && p.companion.character === 'scar'
                && p.lives === 5 && p.shield && p.score > 15000 && !p.rings && !p.shoesTimer;
        }), 'Act 1 tally and carryover');
        await page.waitForFunction(() => !sonicGame.titleCard);
        await page.locator('#btn-swap').tap();
        await page.waitForFunction(() => sonicGame.player.character === 'scar');
        await page.waitForFunction(() => {
            const audio = document.getElementById('bgm');
            return audio.currentSrc.endsWith('/assets/frozen_peak_sprint.mp3') && audio.loop && !audio.paused
                && audio.currentTime > .1 && audio.duration > 179;
        });
        console.log('  PASS signpost, tally, title, party carryover, touch switch and looping MP3 playback');

        await page.evaluate(() => {
            const g = sonicGame;
            g.gotoCheckpoint(2);
            g.player.place(7740, 0, 776); g.snapCamera();
        });
        await page.keyboard.down('ArrowRight');
        await page.waitForFunction(() => sonicGame.terrain.peak.invertFrames > 0);
        await page.keyboard.up('ArrowRight');
        await page.keyboard.press('KeyP');
        await page.waitForFunction(() => sonicGame.paused);
        const left = await page.evaluate(() => sonicGame.terrain.peak.invertFrames);
        await page.waitForTimeout(200);
        assert.strictEqual(await page.evaluate(() => sonicGame.terrain.peak.invertFrames), left);
        // The shared run animation advances on draw. Read both sides of the
        // actual compositing pass in ONE render, including the same sprite pixels.
        const check = await page.evaluate(() => {
            const g = sonicGame, c = g.ctx, fill = c.fillRect;
            let before, normal, passes = 0;
            const pixels = () => c.getImageData(0, 0, g.W, g.H).data;
            let wrong = 0;
            c.fillRect = function (...args) {
                if (c.globalCompositeOperation !== 'difference') return fill.apply(c, args);
                passes++;
                before = pixels();
                normal = g.canvas.toDataURL();
                fill.apply(c, args);
                const after = pixels();
                for (let i = 0; i < before.length; i++) {
                    if (i % 4 !== 3 && Math.abs(before[i] + after[i] - 255) > 1) wrong++;
                }
            };
            try { g.render(); } finally { c.fillRect = fill; }
            return { wrong, passes, normal, inverted: g.canvas.toDataURL() };
        });
        assert.strictEqual(check.passes, 1);
        save('normal', check.normal); save('inverted', check.inverted);
        assert.strictEqual(check.wrong, 0, 'RGB complements');
        await page.keyboard.press('KeyP');
        await page.waitForFunction(() => !sonicGame.paused);
        await page.keyboard.press('KeyE');
        await page.waitForFunction(() => sonicGame.player.character === 'rosie');
        assert(await page.evaluate(() => sonicGame.terrain.peak.invertFrames > 0));
        await page.goto(root);
        await page.waitForFunction(() => window.sonicGame?.scarSheetLoaded && RosieArt.loaded);
        assert(await page.evaluate(() => sonicGame.stageName === 'z5_act2' && sonicGame.cpIndex === 2
            && sonicGame.player.character === 'rosie' && !sonicGame.terrain.peak.invertFrames));
        console.log('  PASS native movement, RGB inversion, pause, E and saved checkpoint recovery');

        // Fixed 60 Hz keyboard events drive a complete run. Capture unposed
        // views only when a new part of the course actually scrolls into view.
        const route = await page.evaluate(source => {
            const choose = (0, eval)('(' + source + ')'), g = sonicGame;
            g.loadStage('z5_act2', { skipFade: true, skipTitleCard: true });
            const p = g.player, t = g.terrain, held = new Set(), shots = {};
            const targets = [[120, 'snowline'], [1900, 'ice-wheel'], [2600, 'entrance'], [4260, 'viaduct'],
                [6250, 'hollow'], [9600, 'vault'], [13400, 'ridge'], [18120, 'aurora'], [21088, 'signpost']];
            function key(code, down) {
                if (held.has(code) === down) return;
                if (down) held.add(code);
                else held.delete(code);
                window.dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code, bubbles: true }));
            }
            let f = 0, deaths = 0;
            p.events.deathStart = () => deaths++;
            for (; f < 5400 && !t.goalPost.cleared && !deaths; f++) {
                const input = choose(p);
                key('ArrowRight', input.right); key('ArrowDown', input.down);
                key('Space', !!input.jumpHeld);
                p.update(g.input.snapshot(), 1 / 60); g.input.endFrame();
                g.stageTime = f / 60; g.updateCamera(1 / 60);
                if (targets.length && p.x >= targets[0][0]) {
                    g.render(); shots[targets.shift()[1]] = g.canvas.toDataURL();
                }
            }
            for (const code of held) key(code, false);
            return { shots, deaths, clear: t.goalPost.cleared, seconds: f / 60, x: p.x,
                posts: t.starPosts.filter(s => s.active).length, pickups: t.peak.cubes.filter(q => q.taken).length };
        }, controls.toString());
        for (const [name, url] of Object.entries(route.shots)) save(name, url);
        delete route.shots;
        console.log(route);
        assert(!route.deaths && route.clear && route.pickups && route.posts === 6);
        await page.waitForFunction(() => !!sonicGame.actClear);
        assert.deepStrictEqual(errors, []);
    } catch (error) {
        if (page) await page.screenshot({ path: path.join(output, 'failure.png') }).catch(() => {});
        throw error;
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

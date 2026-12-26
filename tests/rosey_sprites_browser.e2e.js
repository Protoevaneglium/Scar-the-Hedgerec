/** Inspect the actual canvas crops the campaign renders, including direct HTML launches. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright');
const { startServer } = require('../server');
const { decodePng } = require('./helpers/png_pixels');
const root = path.resolve(__dirname, '..');
const out = path.join(root, 'output/qa/rosey');
const original = decodePng(fs.readFileSync(path.join(root, 'public/assets/rosie.png')));
const expected = Buffer.from(original.data);
for (let i = 0; i < expected.length; i += 4) {
    const rgb = expected.readUIntBE(i, 3);
    if (rgb === 0x041453 || rgb === 0x062c80 || !expected[i + 3]) expected.fill(0, i, i + 4);
}

async function checkRole(page, stage, role, mode) {
    const result = await page.evaluate(() => {
        const g = window.sonicGame, art = window.RosieArt;
        const draw = art.draw;
        let sheet, calls = 0;
        art.draw = function (ctx, ...args) {
            const drawImage = ctx.drawImage;
            ctx.drawImage = function (src, x, y, w, h, ...dest) {
                const pose = args[3], frame = art.getFrame(pose.state, pose.animationClock ?? args[2]);
                if (x !== frame.x || y !== frame.y || w !== frame.w || h !== frame.h)
                    throw new Error('Unexpected Rosey pose crop');
                const { e, f } = ctx.getTransform();
                if (e >= 0 && e <= ctx.canvas.width && f >= 0 && f <= ctx.canvas.height) {
                    sheet = src;
                    calls++;
                }
                return drawImage.call(ctx, src, x, y, w, h, ...dest);
            };
            try {
                if (!draw(ctx, ...args)) throw new Error('Placeholder rendered');
                return true;
            } finally { ctx.drawImage = drawImage; }
        };
        try { g.render(); } finally { art.draw = draw; }
        return { calls, png: sheet?.toDataURL().split(',')[1] };
    });
    const label = mode + ' ' + stage + ' ' + role;
    assert(result.calls >= (role === 'playable' ? 2 : 1), label + ' missing sprite or HUD');
    const actual = decodePng(Buffer.from(result.png, 'base64'));
    assert(actual.width === original.width && actual.height === original.height && actual.data.equals(expected),
        label + ' differed from the original keyed sheet');
    if (mode === 'file') await page.locator('#game').screenshot({ path: path.join(out, stage + '-' + role + '.png') });
    console.log('  PASS ' + label);
}

async function checkLaunch(browser, url, mode) {
    const page = await browser.newPage({ viewport: { width: 1100, height: 720 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.setDefaultTimeout(15000);
    try {
        if (mode === 'missing-png') await page.route('**/assets/rosie.png', route => route.abort());
        if (mode === 'missing-bundle') await page.route('**/js/rosie-local.js', route => route.abort());
        await page.goto(url + '?nointro&stage=z5_act1');
        await page.waitForFunction(() => window.sonicGame && window.RosieArt?.loaded);
        const stages = await page.evaluate(() => sonicGame.getCampaignStages().filter(id =>
            ['z2_act2','z2_act3'].includes(id) || SonicEngine.Terrain.LEVELS[id]?.companion === 'rosie'));
        for (const id of ['z2_act2','z2_act3','z3_act2','z3_act3','z5_act1','z5_act2','z5_act3']) assert(stages.includes(id), id);
        for (const stage of stages) {
            const party = await page.evaluate(id => {
                const g = sonicGame;
                g.loadStage(id, { skipTitleCard: true, skipFade: true });
                const npc = g.getRosieActor();
                if (npc) g.player.place((npc.actorX ?? npc.x) + 80, 0, npc.actorY ?? npc.y);
                g.snapCamera();
                return !!g.player.companion;
            }, stage);
            await checkRole(page, stage, party ? 'follower' : 'story', mode);
            if (party) {
                await page.keyboard.press('KeyE');
                await page.waitForFunction(() => sonicGame.player.character === 'rosie');
                await checkRole(page, stage, 'playable', mode);
                await page.keyboard.press('KeyE');
                await page.waitForFunction(() => sonicGame.player.companion.character === 'rosie');
            }
        }
        assert.deepStrictEqual(errors, []);
    } finally { await page.close(); }
}

async function main() {
    fs.mkdirSync(out, { recursive: true });
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log() {} });
    await new Promise(resolve => server.once('listening', resolve));
    let browser;
    try {
        browser = await chromium.launch({ headless: true, executablePath: process.env.SCAR_BROWSER_PATH || undefined });
        await checkLaunch(browser, pathToFileURL(path.join(root, 'public/index.html')).href, 'file');
        for (const mode of ['served','missing-png','missing-bundle'])
            await checkLaunch(browser, 'http://127.0.0.1:' + server.address().port + '/', mode);
    } finally {
        if (browser) await browser.close();
        await new Promise(resolve => server.close(resolve));
    }
}
main().catch(error => { console.error(error); process.exitCode = 1; });

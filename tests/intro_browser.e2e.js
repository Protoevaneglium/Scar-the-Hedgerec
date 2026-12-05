/** Cold media loads show the thumbnail; creator credits wait for the Start prompt. */
'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const sharp = require('sharp'), { chromium } = require('playwright');
const { startServer } = require('../server');
const output = path.resolve('output/qa/intro');
const report = { passed: false, checks: [], errors: [], screenshots: [] };

async function main() {
    fs.mkdirSync(output, { recursive: true });
    const server = startServer({ port: 0, host: '127.0.0.1', nativeOnly: true, open: false, log() {} });
    await new Promise(resolve => server.once('listening', resolve));
    const browser = await chromium.launch({ headless: true,
        ...(process.env.SCAR_BROWSER_PATH ? { executablePath: process.env.SCAR_BROWSER_PATH } : {}) });
    try {
        const context = await browser.newContext({ viewport: { width: 960, height: 640 } });
        let releaseMedia;
        const mediaGate = new Promise(resolve => { releaseMedia = resolve; });
        await context.route('**/assets/intro.mp4', async route => { await mediaGate; await route.continue(); });
        const page = await context.newPage();
        page.on('pageerror', error => report.errors.push(String(error)));
        const url = `http://127.0.0.1:${server.address().port}/`;
        await page.goto(url, { waitUntil: 'domcontentloaded' });
        await page.waitForFunction(() => document.querySelector('video').poster.endsWith('/scar_thumbnail.png'));
        // Decode the same poster separately so the comparison cannot race image loading.
        await page.evaluate(async () => { const im = new Image(); im.src = document.querySelector('video').poster; await im.decode(); });
        assert(await page.evaluate(() => {
            const video = document.querySelector('video');
            return video.readyState === 0 && video.currentTime === 0 && window.INTRO_ACTIVE
                && !window.sonicGame && getComputedStyle(document.querySelector('.intro-title-fallback')).display === 'none'
                && getComputedStyle(document.getElementById('intro-credit')).display === 'none';
        }));
        const shot = await page.screenshot({ path: path.join(output, 'cold-boot-thumbnail.png') });
        report.screenshots.push('cold-boot-thumbnail.png');
        const expected = await sharp({ create: { width: 960, height: 640, channels: 3, background: '#000' } })
            .composite([{ input: await sharp('public/assets/scar_thumbnail.png').resize(640, 640).png().toBuffer(), left: 160, top: 0 }])
            .removeAlpha().raw().toBuffer();
        const actual = await sharp(shot).removeAlpha().raw().toBuffer();
        let difference = 0;
        for (let i = 0; i < actual.length; i++) difference += Math.abs(actual[i] - expected[i]);
        assert(difference / actual.length < 3, 'the entire cold-load paint must match the thumbnail without a creator credit');
        report.checks.push('delayed MP4: first visible screen is the thumbnail, with no credit, title art or gameplay');

        releaseMedia();
        await page.waitForFunction(() => document.querySelector('video').currentTime > .5);
        assert(await page.evaluate(() => window.INTRO_ACTIVE && !window.sonicGame));
        const seek = async time => page.evaluate(async time => {
            const video = document.querySelector('video'); video.pause();
            await new Promise(resolve => { video.addEventListener('seeked', resolve, { once: true }); video.currentTime = time; });
        }, time);
        const creditVisible = () => page.locator('#intro-credit').isVisible();
        await seek(1);
        assert(!await creditVisible(), 'SCAR mock-SEGA sequence has no creator credit');
        await page.screenshot({ path: path.join(output, 'scar-logo-sequence.png') });
        report.screenshots.push('scar-logo-sequence.png');
        await seek(8.3);
        assert(!await creditVisible(), 'the credit stays hidden before the Start prompt');
        await seek(8.4);
        assert(await creditVisible(), 'the credit appears when the Start prompt enters');
        assert.strictEqual(await page.locator('#intro-credit').textContent(), 'Made by Gavin and Travis Stange');
        await page.screenshot({ path: path.join(output, 'start-prompt-credit.png') });
        report.screenshots.push('start-prompt-credit.png');
        report.checks.push('creator credit is hidden during loading/logo/title animation and appears with Start');
        await page.evaluate(async () => {
            const video = document.querySelector('video'); video.pause();
            await new Promise(resolve => { video.addEventListener('seeked', resolve, { once: true }); video.currentTime = 28; });
        });
        await page.waitForFunction(() => document.getElementById('intro').classList.contains('title-held'));
        assert(await page.evaluate(() => window.INTRO_ACTIVE && !window.sonicGame));
        assert(await creditVisible(), 'the held title keeps its creator credit');
        await page.screenshot({ path: path.join(output, 'title-after-opening.png') });
        report.screenshots.push('title-after-opening.png');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.sonicGame && !window.INTRO_ACTIVE);
        report.checks.push('opening video reaches its title, waits for Start, then launches gameplay');

        await context.unroute('**/assets/intro.mp4');
        await page.goto(url);
        await page.waitForFunction(() => document.querySelector('video').currentTime > .5);
        assert(await page.evaluate(() => !document.getElementById('intro').classList.contains('title-fallback') && !window.sonicGame));
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.sonicGame && !window.INTRO_ACTIVE);
        report.checks.push('repeat launch retains the normal opening and immediate Start skip');

        await context.route('**/assets/intro.mp4', route => route.abort());
        await page.goto(url);
        await page.waitForFunction(() => document.getElementById('intro').classList.contains('title-fallback'));
        assert(await page.evaluate(() => !window.sonicGame && getComputedStyle(document.querySelector('.intro-title-fallback')).display !== 'none'));
        assert(await creditVisible(), 'media-failure title shows Start and its creator credit together');
        await page.keyboard.press('Enter');
        await page.waitForFunction(() => window.sonicGame && !window.INTRO_ACTIVE);
        report.checks.push('unavailable video retains the title fallback and manual Start gate');
        assert.deepStrictEqual(report.errors, []);
        report.passed = true;
    } finally {
        await browser.close();
        await new Promise(resolve => server.close(resolve));
        fs.writeFileSync(path.join(output, 'browser-report.json'), JSON.stringify(report, null, 2) + '\n');
    }
}
main().then(() => console.log(JSON.stringify(report, null, 2))).catch(error => { console.error(error); process.exitCode = 1; });

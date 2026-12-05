'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path'), crypto = require('crypto');
const E = require('../public/sonic-engine'), Boss = require('../public/levels/cinder_rival_boss');
require('../public/levels/zone4_act3');
const controls = require('./helpers/cinder_rival_controls'), { createGameHarness } = require('./helpers/game_harness');
const { decodePng } = require('./helpers/png_pixels');
const fixture = () => { const t = new E.Terrain('z4_act3'); return { t, p: new E.Player(t) }; };
const test = (name, fn) => { fn(); console.log('  PASS ' + name); };
function run(p, hz, seconds, input = controls, stop = () => false) {
    for (let i = 0; i < seconds * hz; i++) { p.update(typeof input === 'function' ? input(p, i) : input, 1 / hz); if (stop()) return true; }
    return false;
}
console.log('\nZone 4 Act 3 — Cinder Rival');
test('race, eight-hit duel and shared rescue complete with inputs only at 30/60/120/144 Hz', () => {
    for (const hz of [30, 60, 120, 144]) {
        const { t, p } = fixture(); let deaths = 0, boosts = 0, homes = 0, raceSamples = 0, maxGap = 0;
        p.events.deathStart = () => deaths++;
        assert(run(p, hz, 130, player => {
            const b = t.boss;
            if (b.phase === 'race' && b.active && !b.grace) {
                raceSamples++; maxGap = Math.max(maxGap, p.x - b.x);
                boosts = b.boostCount; homes = b.homingCount;
            }
            assert(b.trail.length <= 6);
            return controls(player);
        }, () => t.capsule.cleared), `${hz}: ${p.x}/${t.boss.state}/${t.boss.hp}`);
        assert.strictEqual(deaths, 0, `${hz}: route needs no deaths/protection cheats`);
        assert(raceSamples > hz * 10 && maxGap < 430 && boosts >= 2 && homes >= 1);
        assert(t.boss.defeated && t.boss.hp === 0 && t.boss.hits === 8 && t.boss.victoryAwarded);
        assert(t.animals.length > 0 && p.score >= 3000);
        assert.strictEqual(t.activeCheckpoint.x, 9450);
        const score = p.score; run(p, hz, 1, {}); assert.strictEqual(p.score, score);
    }
});
test('checkpoints, upper/middle routes and missed shortcuts all recover to the duel', () => {
    for (const hz of [30, 60, 120, 144]) for (const where of [0, 1, 2, 3, 'roof0', 'roof1', 'treasury', 'bridge']) {
        const { t, p } = fixture(); let deaths = 0; p.events.deathStart = () => deaths++;
        if (typeof where === 'number') { t.activeCheckpoint = t.checkpoints[where]; p.respawn(); }
        else {
            const s = where === 'bridge' ? t.z4a3.middle[0] : where === 'treasury' ? t.z4a3.treasury : t.z4a3.roofs[+where.slice(-1)];
            p.place(s.x0 + 30, 0, s.f(s.x0 + 30));
        }
        assert(run(p, hz, 70, controls, () => t.boss.phase === 'arena'), `${hz}/${where}`);
        assert.strictEqual(deaths, 0, `${hz}/${where}`);
    }
    const { t } = fixture();
    assert.strictEqual(t.z4a3.main.x1, t.endX); assert.strictEqual(t.levelDef.spritePresentation, 'native');
    for (const s of [...t.z4a3.roofs, ...t.z4a3.middle])
        for (let x = s.x0; x < s.x1; x += 30) assert(s.f(x) <= t.z4a3.main.f(x) - 25);
});
test('spring shortcuts and water-tower reward use ordinary jump physics', () => {
    for (const hz of [30, 60, 120, 144]) for (const [index, key] of [[0, 'roof0'], [1, 'roof1'], [2, 'treasury'], [3, 'bridge']]) {
        const { t, p } = fixture(), spring = t.springs[index];
        const dest = key === 'bridge' ? t.z4a3.middle[1] : key === 'treasury' ? t.z4a3.treasury : t.z4a3.roofs[+key.slice(-1)];
        p.place(spring.x - 40, 0, spring.y); p.gsp = 4;
        assert(run(p, hz, 7, { right: true }, () => p.grounded && p.groundSurface === dest), `${hz}/${key}`);
    }
});
test('homing aim locks before launch and cannot steer after launch; boosts are warned', () => {
    for (const hz of [30, 60, 120, 144]) {
        const { t, p } = fixture(); p.place(9450, 0, 560);
        assert(run(p, hz, 12, controls, () => t.boss.state === 'boostWarn'));
        assert(t.boss.timer > 50 && t.boss.boostCount === 0);
        assert(run(p, hz, 12, controls, () => t.boss.state === 'homingWarn' && t.boss.locked));
        const b = t.boss, aim = [b.aimX, b.aimY];
        assert(b.timer > 20);
        assert(run(p, hz, 2, { right: true }, () => b.state === 'homing'));
        assert.deepStrictEqual([b.aimX, b.aimY], aim);
        const vector = [b.vx, b.vy]; run(p, hz, .1, { left: true });
        assert.deepStrictEqual([b.vx, b.vy], vector);
    }
});
test('race has no invulnerable damage bypass; arena retry restores encounter and ring pool', () => {
    for (const hz of [30, 60, 120, 144]) {
        const { t, p } = fixture(); p.place(5050, 0, 500);
        const b = t.boss; b.grace = 0; b.x = p.x; b.y = p.y + 24; p.rings = 12;
        Boss.update(t, p, 1); assert.strictEqual(p.rings, 0); assert(p.invulnTimer > 0 && p.state !== E.STATE.DYING);
        const lives = p.lives; Boss.update(t, p, 1); assert.strictEqual(p.lives, lives);
        p.place(9450, 0, 560); const ringCount = t.rings.length;
        b.hp = 2; b.state = 'homing'; b.grace = 0;
        p.invulnTimer = 0; p.rings = 0; p.shield = false; t.hurtPlayer(p, p.x + 40);
        const serial = p.respawnSerial;
        assert(run(p, hz, 8, {}, () => p.respawnSerial !== serial));
        assert(b.phase === 'arena' && b.state === 'intro' && b.hp === 8 && b.grace > 0 && b.trail.length === 0);
        assert(Math.abs(p.x - 9450) < 20 && t.capsule.lockedUntilBoss && !t.capsule.opened);
        assert.strictEqual(t.rings.length, ringCount);
        p.place(5050, 0, 500); assert(b.phase === 'race' && !Number.isFinite(b.left));
    }
});
test('actual runtime pause, incoming carryover, repeated reset, missing/delayed art remain safe', () => {
    for (const mode of ['complete', 'missing', 'delayed']) {
        const h = createGameHarness({ stage: 'z4_act3', deferImages: mode === 'delayed', failImages: mode === 'missing' ? ['assets/cinder_rival.png'] : [] });
        try {
            const g = h.game; g.gotoCheckpoint(4); h.frame(); const before = JSON.stringify(g.terrain.boss);
            g.paused = true; for (let i = 0; i < 10; i++) h.frame(); assert.strictEqual(JSON.stringify(g.terrain.boss), before);
            g.render(); if (mode === 'delayed') h.flushImages();
            const counts = [g.terrain.rings.length, g.terrain.surfaces.length];
            for (let i = 0; i < 6; i++) { g.terrain.resetObjects(); assert.deepStrictEqual([g.terrain.rings.length, g.terrain.surfaces.length], counts); }
            const stats = h.canvasStats(); assert(!stats.invalid && !stats.restoreUnderflow && !stats.unbalanced.length);
            g.loadStage('z4_act2', { skipTitleCard: true, skipFade: true });
            assert.strictEqual(g.getNextCampaignStage(), 'z4_act3');
        } finally { h.dispose(); }
    }
});
test('all packed animation pixels exactly match the supplied source except the background key', () => {
    const m = require('../public/assets/cinder_rival_manifest.json'), base = path.join(__dirname, '../public');
    const bytes = fs.readFileSync(path.join(base, m.source)), source = decodePng(bytes), atlas = decodePng(fs.readFileSync(path.join(base, m.atlas)));
    assert.strictEqual(crypto.createHash('sha256').update(bytes).digest('hex'), m.sha256);
    for (const frame of Object.values(m.frames)) {
        const s = frame.sourceRect, a = frame.atlasRect;
        for (let y = 0; y < s.h; y++) for (let x = 0; x < s.w; x++) {
            const i = ((s.y + y) * source.width + s.x + x) * 4, j = ((a.y + y) * atlas.width + a.x + x) * 4;
            const key = m.transparentColor.every((v, k) => source.data[i + k] === v);
            assert.deepStrictEqual(Array.from(atlas.data.subarray(j, j + 4)), key ? [0, 0, 0, 0] : Array.from(source.data.subarray(i, i + 4)));
        }
    }
});

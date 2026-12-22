'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const E = require('../public/sonic-engine');
require('../public/levels/zone5_act2');
const { createGameHarness } = require('./helpers/game_harness');
const controls = require('./helpers/peak_controls');
const rates = [30, 60, 120, 144];
function test(name, run) { run(); console.log('  PASS ' + name); }
function fixture(index = 0) {
    const t = new E.Terrain('z5_act2'), p = new E.Player(t);
    const cp = t.checkpoints[index];
    p.place(cp.x, 0, cp.y);
    return { t, p, z: t.peak };
}
function run(p, hz, seconds, input, stop) {
    for (let i = 0; i < hz * seconds; i++) {
        p.update(typeof input === 'function' ? input(p) : input, 1 / hz);
        if (stop?.()) return true;
    }
    return false;
}

console.log('\nFrozen Peak — Zone 5 Act 2');
test('normal act, native party, supplied soundtrack, three disjoint halls and safe starts', () => {
    const { t, p, z } = fixture(), d = t.levelDef;
    assert.deepStrictEqual([d.zone, d.act, d.isBossAct, d.companion, d.spritePresentation, d.playerPresentation],
        [5, 2, false, 'rosie', 'volume', 'native']);
    assert(d.changingSkies && t.goalPost && !t.capsule && t.rings.length > 300);
    const bytes = fs.readFileSync(path.join(__dirname, '../public', d.bgm));
    assert.strictEqual(require('crypto').createHash('sha256').update(bytes).digest('hex'),
        'b9c738de8337506bafdbfacc957f14be5edd9b54f3eadf3e33f5ea5c6d5855df');
    assert.strictEqual(z.halls.length, 3);
    assert.strictEqual(t.loops.length, 5);
    assert.strictEqual(t.checkpoints.length, 7);
    for (const [i, h] of z.halls.entries()) {
        assert(h.x0 > (z.halls[i - 1]?.x1 || 0) && h.x1 - h.x0 > 960 && h.x1 < t.endX);
        assert(t.floors.some(s => s.tier === 'high' && s.x0 > h.x0 && s.x0 < h.x1));
    }
    assert.strictEqual(z.main.x1, t.endX);
    for (const cp of t.checkpoints) {
        p.place(cp.x, 0, cp.y);
        run(p, 60, 2, {});
        assert(p.grounded && p.x === cp.x && p.y + p.radii.height === cp.y, cp.name);
        assert(!p.rings && !p.score && p.lives === 3 && !z.invertFrames, cp.name);
    }
});

test('both heroes clear every start by input, with all star posts and loop apices on the full route', () => {
    for (const hz of rates) for (const hero of ['scar', 'rosie']) for (let i = 0; i < 7; i++) {
        const { t, p, z } = fixture(i);
        if (hero === 'rosie') assert(p.swapCharacter());
        const apices = new Set(), entered = new Set(), label = [hz, hero, i].join('/');
        let deaths = 0;
        p.events.deathStart = () => deaths++;
        const done = run(p, hz, 85, controls, () => {
            if (!i) {
                for (const h of z.halls) if (p.x > h.x0 && p.x < h.x1) entered.add(h.name);
                for (const l of t.loops) {
                    if (p.grounded && Math.abs(l.cx - p.x) < 36 && Math.abs(p.y - l.cy + l.r) < 34) apices.add(l.cx);
                }
            }
            return deaths || t.goalPost.cleared;
        });
        assert(done && !deaths && t.goalPost.cleared && !z.invertFrames, label + ' at ' + p.x);
        assert.strictEqual(p.character, hero);
        assert.strictEqual(p.companion.character, hero === 'scar' ? 'rosie' : 'scar');
        if (!i) {
            assert.strictEqual(apices.size, 5, label);
            assert.strictEqual(entered.size, 3, label);
            assert(t.starPosts.every(post => post.active), label);
            assert(z.cubes.some(c => c.taken) && z.cubes.some(c => !c.taken));
        }
    }
});

test('real springs reach each crown and the giant ring, broken span drops onto the catch course', () => {
    for (const hz of rates) {
        for (const [x, lane, upper] of [[3400, 'span', 'crown'], [9758, 'vault', 'treasury'], [16510, 'ribbon', 'spire']]) {
            const { p, t, z } = fixture();
            let spring = false;
            p.events.bouncePole = () => { spring = true; };
            p.place(x, 0, z[lane].f(x));
            assert(run(p, hz, 5, { right: true }, () => p.grounded && p.groundSurface === z[upper]), hz + '/' + upper);
            assert(spring);
            if (upper === 'treasury') {
                assert(run(p, hz, 4, { right: true }, () => t.bigRing.collected));
                assert(p.rings >= 50 && p.score >= 10000);
            }
        }
        const { t, p } = fixture(), bridge = t.breakableFloors[0];
        p.place(bridge.x + 48, 0, bridge.y);
        assert(run(p, hz, 3, {}, () => bridge.broken && p.grounded && p.groundSurface === t.mainFloor));
        assert(run(p, hz, 6, controls, () => p.x > 5300));
        assert(p.lives >= 3);
        for (const l of t.loops) {
            p.place(l.cx - 236, 0, l.cy + l.r);
            let apex = false;
            assert(run(p, hz, 4, { right: true }, () => {
                if (p.grounded && p.y < l.cy - l.r + 34 && Math.abs(p.x - l.cx) < 40) apex = true;
                return apex && p.x > l.cx + l.r + 44;
            }), hz + '/loop ' + l.cx);
        }
    }
});

test('only the controlled hitbox collects a cube, each cue fires once and the effect lasts 20 gameplay seconds', () => {
    for (const hz of rates) {
        const { t, p, z } = fixture();
        const cube = z.cubes[2];
        let cues = 0;
        p.events.inversionCube = () => cues++;
        Object.assign(p.companion, { x: cube.x, y: cube.y });
        t.updateObjects(p, 1);
        assert(!cube.taken && !z.invertFrames && !cues);
        p.place(cube.x, 0, t.mainFloor.f(cube.x));
        t.updateObjects(p, 1);
        assert(cube.taken && z.invertFrames === 1200 && cues === 1);
        assert.deepStrictEqual([p.score, p.rings, p.lives], [0, 0, 3]);
        assert(p.swapCharacter());
        assert.strictEqual(z.invertFrames, 1200);
        for (let f = 1; f < hz * 20; f++) p.update({}, 1 / hz);
        assert(Math.abs(z.invertFrames - 60 / hz) < 1e-6, [hz, z.invertFrames]);
        p.update({}, 1 / hz);
        assert.strictEqual(z.invertFrames, 0);
        assert.strictEqual(cues, 1);
        t.resetObjects();
        assert(z.cubes.every(q => !q.taken));
        t.updateObjects(p, 1);
        run(p, hz, 4, {});
        const next = z.cubes[1];
        Object.assign(p, { x: next.x, y: next.y });
        t.updateObjects(p, 1);
        assert.strictEqual(cues, 3);
        assert.strictEqual(z.invertFrames, 1200);
        t.activeCheckpoint = t.checkpoints[2];
        p.die();
        run(p, hz, 3, {}, () => p.state !== E.STATE.DYING);
        assert.strictEqual(z.invertFrames, 0);
        assert.strictEqual(p.character, 'rosie');
        assert.strictEqual(p.x, t.activeCheckpoint.x);
        assert.strictEqual(p.lives, 2);
    }
});

test('all eras and asset states, pause and visibility, reset, no new canvases on repeated draws', () => {
    for (const mode of ['complete', 'missing', 'delayed']) {
        const h = createGameHarness({ stage: 'z5_act2', deferImages: mode === 'delayed',
            failImages: mode === 'missing' ? ['assets/scar_sheet.png', 'assets/common_objects.png', 'assets/enemies.png'] : [] });
        try {
            const g = h.game, t = g.terrain;
            g.titleCard = null; g.fadeAlpha = 0; g.render();
            const count = h.canvases.length;
            for (const [i] of t.checkpoints.entries()) for (const era of ['good_future', 'present', 'past']) {
                g.gotoCheckpoint(i); t.timeEra = era; g.render();
            }
            h.flushImages();
            for (const q of t.peak.cubes) {
                g.player.place(q.x, 0, q.y + 28);
                g.snapCamera(); g.render();
            }
            const cube = t.peak.cubes[2];
            g.player.place(cube.x, 0, 776); g.snapCamera();
            h.frame(); h.frame();
            const left = t.peak.invertFrames;
            assert(left > 0);
            g.setPaused(true); h.frame(100); assert.strictEqual(t.peak.invertFrames, left);
            g.setPaused(false); h.sandbox.document.hidden = true; h.dispatchDocument('visibilitychange');
            h.frame(100); assert.strictEqual(t.peak.invertFrames, left);
            h.sandbox.document.hidden = false; h.dispatchDocument('visibilitychange');
            g.resetCurrentStage();
            assert(!t.peak.invertFrames && t.peak.cubes.every(q => !q.taken));
            assert.strictEqual(h.canvases.length, count);
            const stats = h.canvasStats();
            assert(!stats.invalid && !stats.restoreUnderflow && !stats.unbalanced.length);
        } finally { h.dispose(); }
    }
});

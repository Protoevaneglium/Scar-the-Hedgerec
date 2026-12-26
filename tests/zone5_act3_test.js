'use strict';
const assert = require('assert');
const E = require('../public/sonic-engine');
const Boss = require('../public/levels/bubbles_boss');
require('../public/levels/zone5_act3');
const { createGameHarness } = require('./helpers/game_harness');
const controls = require('./helpers/frostfall_controls');
const rates = [30, 60, 120, 144];
function test(label, fn) { fn(); console.log('  PASS ' + label); }
function fixture(index = 0) {
    const t = new E.Terrain('z5_act3'), p = new E.Player(t), cp = t.checkpoints[index];
    if (index) p.place(cp.x, 0, cp.y);
    return { t, p, b: t.boss, z: t.peak };
}
function run(p, hz, seconds, input, stop) {
    for (let i = 0; i < hz * seconds; i++) {
        p.update(typeof input === 'function' ? input(p) : input, 1 / hz);
        if (stop?.()) return true;
    }
    return false;
}
function withExit(i, fn) {
    const random = Math.random;
    try { Math.random = () => (i + .5) / 3; fn(); }
    finally { Math.random = random; }
}
console.log('\nFrostfall — Zone 5 Act 3');
test('boss template, continuous recovery route, safe checkpoint starts and gates at the last shelf', () => {
    const { t, z, b, p } = fixture(), d = t.levelDef;
    assert.deepStrictEqual([d.zone, d.act, d.isBossAct, d.companion, d.spritePresentation, d.playerPresentation],
        [5, 3, true, 'rosie', 'volume', 'native']);
    assert(t.capsule.lockedUntilBoss && !t.goalPost && d.changingSkies && t.rings.length > 200);
    assert(b.triggerX > t.endX * .8 && b.right < t.capsule.x && t.capsule.x < t.endX);
    assert.strictEqual(z.main.x1, t.endX);
    assert.strictEqual(t.checkpoints.length, 5);
    assert.strictEqual(z.cubes.length, 6);
    assert.strictEqual(p.emeraldMask, 31);
    for (const cp of t.checkpoints) {
        p.place(cp.x, 0, cp.y);
        run(p, 60, 1, {});
        assert(p.grounded && p.x === cp.x && p.y + p.radii.height === cp.y, cp.name);
        assert.strictEqual(b.active, cp.x >= b.triggerX);
        assert(z.gates.every(w => w.enabled === b.active));
    }
    run(p, 60, 4, { right: true });
    assert(!t.capsule.opened && p.x < b.right && b.hp === b.maxHP);
});
test('both characters beat Bubbles from every start and release all 12 animals using only movement and jump', () => {
    for (const hz of rates) for (const hero of ['scar', 'rosie']) for (let i = 0; i < 5; i++) withExit(i % 3, () => {
        const { p, b, t, z } = fixture(i);
        const label = [hz, hero, i].join('/'), attacks = new Set(), drops = [];
        let hits = 0, victories = 0, deaths = 0, digs = 0;
        if (hero === 'rosie') p.swapCharacter();
        Object.assign(p.events, {
            burrow: () => digs++,
            deathStart: () => deaths++,
            bossHit: () => { hits++; assert.strictEqual(b.hp, b.maxHP - hits); },
            bossDefeat: () => {
                victories++;
                assert.strictEqual(b.hp, 0);
                assert.strictEqual(b.emeralds.length, 2);
                assert.deepStrictEqual(b.emeralds.map(q => q.index), [5, 6]);
                for (const [index, q] of b.emeralds.entries()) {
                    const eye = Boss.eye({ ...b, state: 'open' }, index === 0 ? -1 : 1);
                    assert(q.x === eye.x && q.y === eye.y && q.vy < 0);
                }
                assert(!t.capsule.opened);
            },
            chaosEmerald: i => { assert(b.defeated); drops.push(i); },
        });
        const done = run(p, hz, 95, controls, () => {
            if (b.state === 'warn') attacks.add(b.attack);
            if (t.capsule.opened) assert.strictEqual(p.emeraldMask, 127);
            return deaths || t.capsule.cleared;
        });
        assert(done && !deaths && t.capsule.cleared, label + ' at ' + p.x + ' / ' + b.state);
        assert.deepStrictEqual([...attacks], ['volley', 'breath', 'frost', 'bite']);
        assert(b.defeated && b.state === 'cleared' && hits === 6 && victories === 1);
        assert.strictEqual(digs > 0, hero === 'rosie');
        assert.deepStrictEqual(drops.sort(), [5, 6]);
        assert(!p.collectEmerald(5) && !p.collectEmerald(6));
        assert(z.gates.every(w => !w.enabled));
        assert.strictEqual(p.character, hero);
        assert.strictEqual(t.capsule.releasedCount, 12);
        assert.strictEqual(t.activeCheckpoint.x, b.triggerX);
    });
});
test('springs reach all three crowns and the giant ring, both loop apices work from rest and the bridge has a safe catch', () => {
    for (const hz of rates) {
        for (const [start, lane, upper] of [[1810, 'middle', 'ridge'], [4054, 'balcony', 'cache'], [6126, 'bridge', 'tower']]) {
            const { p, z, t } = fixture();
            let spring = false;
            p.events.bouncePole = () => { spring = true; };
            p.place(start, 0, z[lane].f(start));
            assert(run(p, hz, 5, { right: true }, () => p.grounded && p.groundSurface === z[upper]), [hz, upper]);
            assert(spring && !z.cubes.some(q => q.taken));
            if (upper === 'cache') assert(run(p, hz, 3, { right: true }, () => t.bigRing.collected));
        }
        const { t, p } = fixture(), bridge = t.breakableFloors[0];
        p.place(bridge.x + 48, 0, bridge.y);
        assert(run(p, hz, 3, {}, () => bridge.broken && p.grounded && p.groundSurface === t.mainFloor));
        assert(run(p, hz, 8, controls, () => p.x > 7100));
        for (const loop of t.loops) {
            let apex = false;
            p.place(loop.cx - 248, 0, loop.cy + loop.r);
            assert(run(p, hz, 4, { right: true }, () => {
                if (p.grounded && p.y < loop.cy - loop.r + 40 && Math.abs(p.x - loop.cx) < 34) apex = true;
                return apex && p.x > loop.cx + loop.r + 30;
            }), [hz, loop.cx]);
        }
    }
});
test('every random destination is solid, reunites the party, preserves inventory and has an input route to the arena', () => {
    for (let i = 0; i < 6; i++) for (let k = 0; k < 3; k++) withExit(k, () => {
        const { t, z, p, b } = fixture(), cube = z.cubes[i], [x, surface] = cube.exits[k];
        assert.strictEqual(new Set(cube.exits.map(a => a[0])).size, 3);
        let cues = 0;
        p.events.teleportCube = () => cues++;
        Object.assign(p.companion, { x: cube.x, y: cube.y });
        t.updateObjects(p, 1);
        assert(!cube.taken && !cues);
        p.swapCharacter();
        Object.assign(p, { x: cube.x, y: cube.y, lives: 4, score: 900, rings: 23, shield: true, shoesTimer: 34 });
        t.updateObjects(p, 1);
        assert(cube.taken && cues === 1 && p.groundSurface === surface && p.x === x && p.x < b.left);
        assert.strictEqual(p.y + p.radii.height, surface.f(x));
        assert.deepStrictEqual([p.character, p.lives, p.score, p.rings, p.shield, p.shoesTimer],
            ['rosie', 4, 900, 23, true, 33]);
        assert(p.companion.history.length === 2 && Math.abs(p.x - p.companion.x) <= 60);
        assert(!z.cubes.some(q => !q.taken && Math.hypot(q.x - p.x, q.y - p.y) < 48));
        run(p, 60, .5, {});
        assert(p.shield && cues === 1 && p.grounded && !b.active);
        assert(run(p, 60, 32, controls, () => b.active), [i, k, p.x]);
        assert(p.lives >= 4);
        t.resetObjects();
        assert(t.peak.cubes.every(q => !q.taken) && !t.peak.flash);
    });
});

test('Rosey needs a real burrow under the exposed boss, and swaps cannot repeat a hit or leave Scar underground', () => {
    for (const hz of rates) {
        const { t, p, b, z } = fixture(4);
        p.swapCharacter();
        Object.assign(b, { state: 'open', timer: 180 });
        p.x = b.x - 30;
        p.update({ jumpPressed: true, jumpHeld: true }, 1 / hz);
        run(p, hz, 1.2, { jumpHeld: true });
        assert(p.grounded && b.hp === 6);
        p.curl(); p.state = E.STATE.ROLLING; p.gsp = 3;
        p.update({}, 1 / hz);
        assert(!b.burrowing && b.hp === 6);
        p.x = b.x - 174;
        p.update({ down: true }, 1 / hz);
        assert(b.burrowing && p.groundSurface === z.burrow && p.y > b.floorY);
        p.swapCharacter();
        p.update({ down: true }, 1 / hz);
        assert(!b.burrowing && p.y < b.floorY && p.groundSurface === t.mainFloor);
        p.swapCharacter();
        assert(run(p, hz, 1, { down: true }, () => b.hp === 5));
        assert(!b.burrowing && !p.grounded);
        p.swapCharacter();
        run(p, hz, .5, { right: true });
        assert.strictEqual(b.hp, 5);
    }
});
test('fireballs, flame reach, frostbite, invincibility, capture and retry all use shared damage rules', () => {
    for (const hz of rates) {
        for (const state of ['volley', 'breath', 'frost', 'bite']) for (const protection of ['shield', 'rings', 'invinc']) {
            const { p, t, b } = fixture(4);
            p.x = b.x - (state === 'bite' ? 104 : 228);
            p.rings = 12; p.shield = protection === 'shield'; p.invincTimer = protection === 'invinc' ? 300 : 0;
            let gulps = 0, freezes = 0, damage = 0;
            p.events.swallow = () => gulps++;
            p.events.frostbite = () => freezes++;
            p.events.ringLoss = () => damage++;
            Object.assign(b, { state, attack: state, elapsed: 0, timer: 100 });
            if (state === 'bite') {
                run(p, hz, .22, {});
                assert.strictEqual(gulps, protection === 'invinc' ? 0 : 1);
                if (gulps) assert(b.state === 'swallow' && !damage && Math.abs(p.x - Boss.mouth(b).x) < 12);
            }
            run(p, hz, 2, {});
            assert.strictEqual(damage, protection === 'invinc' ? 0 : 1, [hz, state, protection]);
            assert.strictEqual(freezes, state === 'frost' && protection === 'rings' ? 1 : 0);
            assert(!p.shield && p.lives === 3 && !p.externalMotion && !b.frostbite);
            assert(b.shots.length === 0 && t.scatteredRings.length <= 16);
        }
        const { p, t, b, z } = fixture(4);
        p.swapCharacter();
        // Stand in the gap between the ring trails, with no protection.
        p.x = b.x - 260;
        Object.assign(b, { state: 'bite', timer: 54, hp: 1, elapsed: 0 });
        assert(run(p, hz, 2, {}, () => p.state === E.STATE.DYING));
        assert(run(p, hz, 3, {}, () => p.lives === 2));
        assert(b.state === 'intro' && b.hp === 6 && b.active && !b.shots.length && !b.emeralds.length);
        assert(p.character === 'rosie' && p.invulnTimer > 0 && p.emeraldMask === 31 && p.x === b.triggerX);
        assert(t.rings.filter(q => q.x > b.triggerX).every(q => !q.collected));
        assert(z.gates.every(w => w.enabled));
    }
});
test('asset fallback, all checkpoints and eras, pause, visibility, no canvas growth and a complete saved set', () => {
    for (const mode of ['complete', 'missing', 'delayed']) {
        const data = new Map(), storage = { getItem: k => data.get(k) ?? null, setItem: (k, v) => data.set(k, v) };
        const h = createGameHarness({ stage: 'z5_act3', storage, deferImages: mode === 'delayed',
            failImages: mode === 'missing' ? ['assets/scar_sheet.png', 'assets/common_objects.png', 'assets/cinder_fire.png'] : [] });
        try {
            const g = h.game, t = g.terrain;
            for (const [i] of t.checkpoints.entries()) for (const era of ['past', 'present', 'good_future']) {
                g.gotoCheckpoint(i); t.timeEra = era; g.render();
            }
            const b = t.boss, p = g.player;
            let count = h.canvases.length, delayed = mode === 'delayed';
            h.frame(); g.setPaused(true); const time = b.timer;
            h.frame(100); assert.strictEqual(b.timer, time);
            g.setPaused(false); h.sandbox.document.hidden = true; h.dispatchDocument('visibilitychange');
            h.frame(100); assert.strictEqual(b.timer, time);
            h.sandbox.document.hidden = false; h.dispatchDocument('visibilitychange');
            p.swapCharacter();
            const seen = new Set();
            assert(run(p, 60, 60, controls, () => {
                const key = b.state + b.attack;
                if (!seen.has(key) || b.burrowing && b.timer % 20 === 0) {
                    g.updateCamera(1/60); g.render(); seen.add(key);
                }
                assert.strictEqual(h.canvases.length, count);
                if (delayed && b.state === 'breath' && b.elapsed === 0) {
                    // The harness rejects the inline image and queues the original
                    // sheet as a second job. It creates one color-key canvas.
                    h.flushImages(); h.flushImages();
                    assert(h.sandbox.RosieArt.loaded);
                    assert.strictEqual(h.canvases.length, count + 1);
                    delayed = false;
                    count = h.canvases.length;
                }
                return b.state === 'cleared';
            }));
            assert(seen.has('shatterbreath') && seen.has('bitebite') && seen.has('frostfrost'));
            assert.strictEqual(h.canvases.length, count);
            const stats = h.canvasStats();
            assert(!stats.invalid && !stats.restoreUnderflow && !stats.unbalanced.length);
        } finally { h.dispose(); }
        const reload = createGameHarness({ search: '?nointro', storage });
        try {
            const g = reload.game;
            assert(g.stageName === 'z5_act3' && g.cpIndex === 4 && g.player.character === 'rosie');
            assert(g.player.emeraldMask === 127 && !g.player.collectEmerald(5));
            g.loadStage('palmtree', { carryover: true });
            assert.strictEqual(g.player.emeraldMask, 127);
        } finally { reload.dispose(); }
    }
});

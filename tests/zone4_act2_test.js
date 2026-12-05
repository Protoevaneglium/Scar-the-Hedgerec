'use strict';
const assert = require('assert'), fs = require('fs'), path = require('path');
const E = require('../public/sonic-engine');
require('../public/levels/zone4_act2');
const { createGameHarness } = require('./helpers/game_harness');
const dodge = require('./helpers/prism_gale_controls');
const fixture = () => { const t = new E.Terrain('z4_act2'); return { t, p: new E.Player(t) }; };
const test = (name, fn) => { fn(); console.log('  PASS ' + name); };
function run(p, hz, seconds, controls = {}, stop = () => false) {
    for (let i = 0; i < Math.ceil(seconds * hz); i++) {
        p.update(typeof controls === 'function' ? controls(p, i) : controls, 1 / hz);
        if (stop()) return true;
    }
    return false;
}
const cleared = t => t.goalPost.spinning || t.goalPost.cleared;
console.log('\nZone 4 Act 2 — Prism Gale');
test('flat normal act has layered recovery routes, original music, explicit species and a signpost', () => {
    const { t } = fixture(), z = t.z4a2;
    assert.strictEqual(t.levelDef.spritePresentation, 'native'); assert.strictEqual(t.levelDef.act, 2);
    assert(t.levelDef.changingSkies && t.goalPost && !t.capsule);
    assert.strictEqual(z.main.x1, 18000); assert.strictEqual(t.loops.length, 3);
    assert(t.enemies.every(e => ['motobug', 'buzz'].includes(e.type)));
    for (const s of z.roofs) for (let x = s.x0; x <= s.x1; x += 20) assert(s.f(x) < z.main.f(x) - 30, s.name);
    for (const cp of t.checkpoints) assert(!t.fireZones.some(z => cp.x > z.x0 - 30 && cp.x < z.x1 + 30));
    const wav = fs.readFileSync(path.join(__dirname, '../public', t.levelDef.bgm));
    assert.strictEqual(wav.toString('ascii', 0, 4), 'RIFF'); assert(wav.length > 1000000);
});
test('input-only dodging completes every checkpoint, roof, treasury and bridge recovery at all rates', () => {
    for (const hz of [30, 60, 120, 144]) for (const route of ['start', 0, 1, 2, 3, 4, 5, 'roof0', 'roof1', 'roof2', 'treasury', 'bridge']) {
        const { t, p } = fixture(); let deaths = 0; p.events.deathStart = () => deaths++;
        if (typeof route === 'number') { t.activeCheckpoint = t.checkpoints[route]; p.respawn(); }
        else if (route === 'bridge') p.place(9240, 0, 400);
        else if (route !== 'start') {
            const s = route === 'treasury' ? t.z4a2.treasury : t.z4a2.roofs[+route.slice(-1)];
            p.place(s.x0 + 80, 0, s.f(s.x0 + 80));
        }
        let pursuitFrames = 0, fastPursuitFrames = 0;
        assert(run(p, hz, 90, player => {
            const s = t.z4a2.chase;
            if (route === 'start' && s?.active && !s.grace && !s.escaped) {
                assert(player.x - s.x < 550, `storm fell out of the chase at ${hz}Hz, x=${player.x}`);
                assert(player.y > s.base - s.height, 'storm reaches above the current route');
                pursuitFrames++;
                if (s.speed > 10) fastPursuitFrames++;
            }
            return dodge(player);
        }, () => cleared(t)), `${hz}/${route}: ${p.x},${p.y}`);
        if (route === 'start') assert(pursuitFrames > hz * 20 && fastPursuitFrames > hz / 4, 'sustained pursuit including boost speeds');
        assert.strictEqual(deaths, 0, `${hz}/${route}`);
        assert(t.z4a2.chase.escaped);
    }
});
test('ordinary springs reach the three roofs, bridge and optional treasury without changing jump physics', () => {
    for (const hz of [30, 60, 120, 144]) for (const [spring, target] of [[0, 'roof0'], [1, 'roof1'], [2, 'treasury'], [3, 'bridge'], [4, 'roof2']]) {
        const { t, p } = fixture(), s = t.springs[spring];
        const dest = target === 'treasury' ? t.z4a2.treasury : target === 'bridge' ? t.z4a2.middle[1] : t.z4a2.roofs[+target.slice(-1)];
        p.place(s.x - 40, 0, s.y); p.gsp = 4;
        assert(run(p, hz, 7, { right: true }, () => p.grounded && p.groundSurface === dest), `${hz}/${target}`);
    }
});
test('tornado starts after the teaching area, uses world progress, and lower wind can be escaped', () => {
    for (const hz of [30, 60, 120, 144]) {
        const { t, p } = fixture(); run(p, hz, 5); assert(!t.z4a2.chase.active);
        p.place(2100, 0, 560); p.update({}, 1 / hz); const s = t.z4a2.chase;
        assert(s.active && s.grace > 0 && Math.abs(p.x - s.x - 420) < 1);
        s.grace = 0; const before = s.x; p.update({}, 1 / hz);
        assert(s.x > before && s.x - before <= 18 * 60 / hz, 'continuous bounded world motion');
        s.x = p.x - 170; p.xsp = 5; p.state = E.STATE.AIRBORNE; p.ysp = 0;
        assert(run(p, hz, 4, { right: true }, () => p.x - s.x > 230));
        assert(!s.caught && p.state !== E.STATE.DYING);
    }
});

test('stopping lets the actual storm catch and lift Scar on both low and high routes', () => {
    for (const hz of [30, 60, 120, 144]) for (const [x, y] of [[3800, 660], [6400, 200], [7200, 90]]) {
        const { t, p } = fixture(); p.place(x, 0, y);
        p.shield = true; p.invincTimer = 3000;
        assert(run(p, hz, 12, {}, () => t.z4a2.chase.caught), `${hz}/${x}: standing still must be caught`);
        const s = t.z4a2.chase;
        assert(s.base - s.height < y - 250, 'crown towers above upper routes');
        assert(run(p, hz, 3, {}, () => p.state === E.STATE.DYING));
        assert.strictEqual(p.deathReason, 'FIRE TORNADO');
    }
});
test('inner capture lifts through loop collision and kills at its visible crown despite all protections', () => {
    for (const hz of [30, 60, 120, 144]) {
        const { t, p } = fixture(); p.place(10550, 0, 620); p.update({}, 1 / hz);
        const s = t.z4a2.chase; s.grace = 0; s.x = p.x - 25;
        Object.assign(p, { shield: true, rings: 50, invincTimer: 2000, invulnTimer: 2000 });
        let deathY, prior; p.events.deathStart = () => { deathY = p.y; };
        assert(run(p, hz, 5, () => { prior = { shield: p.shield, rings: p.rings, invinc: p.invincTimer, invuln: p.invulnTimer }; return { right: true, jumpHeld: true, jumpPressed: true }; }, () => p.state === E.STATE.DYING));
        assert(s.caught && deathY - p.radii.height <= s.base - s.height + 1);
        assert.strictEqual(p.deathReason, 'FIRE TORNADO'); assert(prior.shield && prior.rings >= 50 && prior.invinc > 0 && prior.invuln > 0);
        assert.strictEqual(p.externalMotion, null);
        const life = p.lives; run(p, hz, 5); assert.strictEqual(p.lives, life - 1);
        assert(!t.z4a2.chase.caught && t.z4a2.chase.grace >= 0);
        p.place(2100, 0, 560); p.y = -200; p.state = E.STATE.AIRBORNE; p.update({}, 1 / hz);
        assert.notStrictEqual(p.state, E.STATE.DYING, 'ordinary high jumps never trigger crown death');
    }
});
test('debris has a full warning, damages once, knocks toward the tornado and respects normal protection', () => {
    for (const hz of [30, 60, 120, 144]) for (const protection of ['shield', 'rings', 'none', 'invincible']) {
        const { t, p } = fixture(); p.place(2300, 0, t.z4a2.main.f(2300)); p.update({}, 1 / hz);
        const s = t.z4a2.chase; s.grace = 0; p.update({}, 1 / hz);
        assert.strictEqual(s.projectiles.length, 1); assert(s.projectiles[0].age < -57);
        t.rings = []; // Isolate damage from nearby route rewards.
        p.shield = protection === 'shield'; p.rings = protection === 'rings' ? 12 : 0;
        p.invincTimer = protection === 'invincible' ? 1000 : 0;
        let hits = 0; p.events.ringLoss = () => hits++;
        const d = s.projectiles[0]; d.age = 0; d.origin = p.x; d.x = p.x; d.kind = 'stone';
        p.update({}, 1 / hz);
        if (protection === 'none') assert.strictEqual(p.state, E.STATE.DYING);
        else if (protection === 'invincible') assert(hits === 0 && !d.hit);
        else {
            assert(p.xsp < -4 && p.ysp < -3 && p.invulnTimer > 0 && hits === 1);
            assert.strictEqual(p.rings, 0); assert.strictEqual(p.shield, false);
            t.hurtPlayer(p, p.x - 100); assert.strictEqual(hits, 1);
        }
    }
});
test('reset, checkpoint placement, pause, visibility and results freeze/clear chase state without growth', () => {
    const h = createGameHarness({ stage: 'z4_act2' });
    try {
        const g = h.game; g.gotoCheckpoint(2); g.titleCard = null; g.fadeAlpha = 0;
        for (let i = 0; i < 10; i++) h.frame();
        g.paused = true; const frozen = JSON.stringify(g.terrain.z4a2.chase);
        for (let i = 0; i < 40; i++) h.frame(); assert.strictEqual(JSON.stringify(g.terrain.z4a2.chase), frozen);
        g.paused = false; h.sandbox.document.hidden = true; h.dispatchDocument('visibilitychange');
        for (let i = 0; i < 40; i++) h.frame(); assert.strictEqual(JSON.stringify(g.terrain.z4a2.chase), frozen);
        h.sandbox.document.hidden = false; h.dispatchDocument('visibilitychange'); g.paused = false;
        g.gotoCheckpoint(4); g.player.update({}, 1 / 60); const s = g.terrain.z4a2.chase;
        assert(s.grace > 0 && s.projectiles.length === 0 && !s.caught);
        const counts = [g.terrain.surfaces.length, g.terrain.rings.length];
        for (let i = 0; i < 15; i++) { g.terrain.resetObjects(); g.player.update({}, 1 / 60); assert.deepStrictEqual([g.terrain.surfaces.length, g.terrain.rings.length], counts); }
        g.terrain.goalPost.spinning = true; const clock = g.terrain.z4a2.chase.clock;
        g.player.update({}, 1 / 60); assert.strictEqual(g.terrain.z4a2.chase.clock, clock);
    } finally { h.dispose(); }
});
test('every checkpoint, era, storm state and delayed/missing asset mode renders with bounded resources', () => {
    for (const mode of ['complete', 'missing', 'delayed']) {
        const h = createGameHarness({ stage: 'z4_act2', deferImages: mode === 'delayed', failImages: mode === 'missing' ? ['assets/scar_sheet.png', 'assets/common_objects.png', 'assets/enemies.png'] : [] });
        try {
            const g = h.game; g.render(); let count;
            for (let pass = 0; pass < 3; pass++) {
                for (let i = 0; i < 6; i++) for (const era of ['past', 'present', 'good_future']) {
                    g.gotoCheckpoint(i); g.terrain.timeEra = era; g.player.update({}, 1 / 60);
                    const s = g.terrain.z4a2.chase; s.x = g.player.x - 220; s.grace = 0;
                    g.render(); s.caught = true; g.player.update({}, 1 / 60); g.render();
                }
                // Shared missing-sprite fallback canvases are created lazily on
                // their first pose. After exercising those poses, none may grow.
                if (pass === 0) count = h.canvases.length;
                else assert.strictEqual(h.canvases.length, count);
            }
            h.flushImages(); g.render(); const loadedCount = h.canvases.length;
            assert(loadedCount <= count + 2, 'asset arrival has a bounded shared sprite cache');
            for (let i = 0; i < 30; i++) g.render();
            assert.strictEqual(h.canvases.length, loadedCount);
            const stats = h.canvasStats(); assert(stats.invalid === 0 && stats.restoreUnderflow === 0 && stats.unbalanced.length === 0);
        } finally { h.dispose(); }
    }
});
test('Act 1 sign/tally transitions into Act 2 with carryover; safe checkpoint survives page restoration', () => {
    const data = new Map(), storage = { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, String(v)) };
    const h = createGameHarness({ stage: 'z4_act1', storage });
    try {
        const g = h.game; g.titleCard = null; g.fadeAlpha = 0; g.stageTime = 70;
        Object.assign(g.player, { score: 15000, lives: 5, shield: true, rings: 17 });
        assert.strictEqual(g.getNextCampaignStage(), 'z4_act2');
        g.player.place(g.terrain.goalPost.x - 12, 0, g.terrain.goalPost.y); g.player.gsp = 6;
        assert(run(g.player, 60, 1, { right: true }, () => cleared(g.terrain)));
        for (let i = 0; i < 1500 && g.stageName !== 'z4_act2'; i++) h.frame();
        assert.strictEqual(g.stageName, 'z4_act2'); assert(g.player.score > 15000 && g.player.lives === 5 && g.player.shield && !g.player.rings);
        assert.strictEqual(g.getNextCampaignStage(), 'z4_act3'); assert.strictEqual(g.player.fireExposure.frames, 0);
        g.gotoCheckpoint(3); h.dispatchWindow('pagehide');
        const restored = createGameHarness({ search: '?nointro', storage });
        try { assert.strictEqual(restored.game.stageName, 'z4_act2'); assert.strictEqual(restored.game.cpIndex, 3); restored.game.player.update({}, 1 / 60); assert(restored.game.terrain.z4a2.chase.grace > 0); }
        finally { restored.dispose(); }
    } finally { h.dispose(); }
});

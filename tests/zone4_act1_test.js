'use strict';
const assert = require('assert'), fs = require('fs');
const E = require('../public/sonic-engine');
require('../public/levels/zone4_act1');
const { createGameHarness } = require('./helpers/game_harness');
const test = (name, run) => { run(); console.log('  PASS ' + name); };
const fixture = () => { const t = new E.Terrain('z4_act1'); return { t, p: new E.Player(t) }; };
const clear = t => !!(t.goalPost.spinning || t.goalPost.cleared);
function run(p, hz, seconds, controls = {}, stop = () => false) {
    for (let i = 0; i < Math.round(seconds * hz); i++) {
        p.update(typeof controls === 'function' ? controls(i, p) : controls, 1 / hz);
        if (stop()) return true;
    }
    return false;
}
E.Terrain.registerLevel('fire_fixture', {
    inCampaign: false, startX: 0, endX: 3000, deathY: 1000,
    fireExposure: { exposureLimitSeconds: 1.8, warningRatio: .6, recoveryDelaySeconds: .25, recoverySeconds: 1.2, repeatDamageSeconds: 2 },
    buildTerrain(b) { b.addFloor(b.path(0, 560).flat(3000)); },
    checkpoints: [{ name: 'safe', x: 120, y: 560 }],
    objects: { fireZones: [{ x0: 800, x1: 1800, y: 560, height: 48 }], goalPost: null },
});
function hotFixture() { const t = new E.Terrain('fire_fixture'), p = new E.Player(t); p.place(1300, 0, 560); return { t, p }; }
console.log('\nZone 4 Act 1 — Cinder City');
test('normal-act registration includes original music, three supported upper routes and eighteen fire regions', () => {
    const { t } = fixture();
    assert.strictEqual(t.levelDef.zone, 4); assert.strictEqual(t.levelDef.act, 1);
    assert.strictEqual(t.levelDef.spritePresentation, 'volume'); assert(t.levelDef.changingSkies);
    assert(t.goalPost && !t.capsule && t.fireZones.length === 18 && t.loops.length === 3);
    assert(t.enemies.every(e => ['motobug', 'buzz'].includes(e.type)));
    for (const road of t.z4a1.roads) for (let x = road.x0; x <= road.x1; x += 30) assert(t.z4a1.main.f(x) - road.f(x) > 80);
    const wav = fs.readFileSync(require('path').join(__dirname, '../public', t.levelDef.bgm));
    assert.strictEqual(wav.toString('ascii', 0, 4), 'RIFF'); assert(wav.length > 1000000);
    for (const cp of t.checkpoints) assert(!t.fireZones.some(z => cp.x > z.x0 - 20 && cp.x < z.x1 + 20));
});
test('short exposure is safe, warns before damage, and prolonged exposure follows shield/ring/death rules at every rate', () => {
    for (const hz of [30, 60, 144]) {
        const { p } = hotFixture(); let warnings = 0, hits = 0;
        p.shield = true; p.events.heatWarning = () => warnings++; p.events.ringLoss = () => hits++;
        run(p, hz, 1); assert(p.shield && !p.fireExposure.warning && hits === 0);
        run(p, hz, .3); assert(p.fireExposure.warning && warnings === 1 && p.shield);
        run(p, hz, .6); assert(!p.shield && hits === 1 && p.fireExposure.ratio === 1);
        // The first hit does not grant another free heat allowance.
        run(p, hz, 1.5); assert.strictEqual(p.lives, 3); assert.strictEqual(hits, 1);
        assert(run(p, hz, 1, {}, () => p.state === E.STATE.DYING));
        assert.strictEqual(p.fireExposure.frames, 0);
        const ringCase = hotFixture(); ringCase.p.rings = 12; run(ringCase.p, hz, 1.9);
        assert.strictEqual(ringCase.p.rings, 0); assert.strictEqual(ringCase.t.scatteredRings.length, 12);
        assert(ringCase.p.invulnTimer > 0 && ringCase.p.hurtPose);
    }
});
test('cooldown is configurable and never bypasses the existing two-second hurt protection', () => {
    for (const interval of [.25, 3]) {
        const { t, p } = hotFixture(); t.levelDef = { ...t.levelDef, fireExposure: { ...t.levelDef.fireExposure, repeatDamageSeconds: interval } };
        let first = null, died = null, now = 0; p.shield = true;
        p.events.ringLoss = () => { first = now; }; p.events.deathStart = () => { died = now; };
        for (; now < 7 && died === null; now += 1 / 60) p.update({}, 1 / 60);
        assert(first !== null && died !== null);
        assert(Math.abs((died - first) - Math.max(interval, 2)) < .04);
    }
});
test('re-entry, overlapping flames and region switching retain one bounded exposure total', () => {
    for (const hz of [30, 60, 144]) {
        const { t, p } = hotFixture(); p.invincTimer = 10000;
        t.fireZones.push({ ...t.fireZones[0] });
        run(p, hz, 1); assert(Math.abs(p.fireExposure.frames - 60) < 1e-6, 'overlap cannot double exposure');
        const before = p.fireExposure.frames;
        // Move across the edge without using place(), which intentionally resets state.
        p.x = 770; p.gsp = p.xsp = 0; run(p, hz, .1); assert.strictEqual(p.fireExposure.frames, before);
        p.x = 1200; run(p, hz, .3); assert(p.fireExposure.frames > before);
        run(p, hz, 4); assert.strictEqual(p.fireExposure.frames, 108);
        p.invincTimer = 0; p.shield = true; p.update({}, 1 / hz); assert(!p.shield, 'protection ending does not refill fire resistance');
        assert.strictEqual(p.fireExposure.frames, 108);
    }
});
test('recovery begins only after leaving completely and takes the configured gameplay time', () => {
    for (const hz of [30, 60, 144]) {
        const { p } = hotFixture(); p.invincTimer = 10000; run(p, hz, 2);
        p.x = 700; run(p, hz, .2); assert.strictEqual(p.fireExposure.frames, 108);
        run(p, hz, .65); assert(p.fireExposure.ratio > .4 && p.fireExposure.ratio < .6);
        run(p, hz, .7); assert.strictEqual(p.fireExposure.frames, 0); assert(!p.fireExposure.warning);
    }
});
test('standing/rolling bounds, jumping above fire, reverse travel and thin flames use the real swept hitbox', () => {
    const { t, p } = hotFixture();
    for (const curled of [false, true]) {
        p.place(790, 0, 560); if (curled) p.curl(); p.update({}, 1 / 60); assert(!p.fireExposure.inFire);
        p.place(795, 0, 560); if (curled) p.curl(); p.update({}, 1 / 60); assert(p.fireExposure.inFire);
    }
    p.place(1300, 0, 560); p.y = 440; p.state = E.STATE.AIRBORNE; p.update({}, 1 / 60); assert(!p.fireExposure.inFire);
    for (const speed of [-16, 16]) {
        p.place(1300, 0, 560); p.curled = true; p.gsp = speed;
        t.fireZones = [{ x0: 1307 * Math.sign(speed) + (speed < 0 ? 2600 : 0), x1: 1307 * Math.sign(speed) + (speed < 0 ? 2600 : 0) + 1, y: 560, height: 48 }];
        p.update({ [speed > 0 ? 'right' : 'left']: true }, 1 / 60); assert(p.fireExposure.inFire, 'swept thin flame');
    }
    const z = fixture(); const zone = z.t.fireZones.find(f => f.surface === z.t.z4a1.roads[0]);
    z.p.place((zone.x0 + zone.x1) / 2, 0, z.t.z4a1.main.f(zone.x0)); z.p.update({}, 1 / 60);
    assert(!z.p.fireExposure.inFire, 'upper flame must not hit the street below');
    const sloped = z.t.fireZones.find(f => f.x0 === 5150);
    for (const x of [sloped.x0 + 20, sloped.x1 - 20]) {
        z.p.place(x, 0, sloped.surface.f(x)); z.p.update({}, 1 / 60); assert(z.p.fireExposure.inFire);
        assert.strictEqual(z.t.fireBounds(sloped, x).bottom, sloped.surface.f(x));
    }
});
test('a full input route and every upper route/checkpoint reconnect to the signpost at 30/60/144 Hz', () => {
    for (const hz of [30, 60, 144]) for (const label of ['start', 'road0', 'road1', 'road2', 'treasury', 0, 1, 2, 3, 4, 5]) {
        const { t, p } = fixture(); let deaths = 0; p.events.deathStart = () => deaths++;
        if (typeof label === 'number') { const cp = t.checkpoints[label]; t.activeCheckpoint = cp; p.respawn(); }
        else if (label !== 'start') { const s = label === 'treasury' ? t.z4a1.treasury : t.z4a1.roads[+label.slice(-1)]; p.place(s.x0 + 80, 0, s.f(s.x0 + 80)); }
        assert(run(p, hz, 85, { right: true }, () => clear(t)), `${hz}/${label}: stuck at ${p.x},${p.y}`);
        assert.strictEqual(deaths, 0, `${hz}/${label}`);
    }
});
test('real springs reach each elevated route and the treasury without altering shared launch physics', () => {
    for (const hz of [30, 60, 144]) for (let i = 0; i < 3; i++) {
        const { t, p } = fixture(), s = t.springs[[0, 1, 3][i]];
        p.place(s.x - 40, 0, s.y); p.gsp = 4;
        assert(run(p, hz, 6, { right: true }, () => p.groundSurface === t.z4a1.roads[i]), `${hz}/roof${i}`);
    }
    for (const hz of [30, 60, 144]) {
        const { t, p } = fixture(), s = t.springs[2]; p.place(s.x, 0, s.y);
        assert(run(p, hz, 4, {}, () => p.groundSurface === t.z4a1.treasury));
    }
});
test('collapsed bridge and deliberately missed roof jumps have usable lower recovery', () => {
    for (const hz of [30, 60, 144]) {
        const { t, p } = fixture(), bridge = t.breakableFloors[0];
        p.place(bridge.x + 64, 0, bridge.y);
        assert(run(p, hz, 4, {}, () => p.groundSurface === t.z4a1.main));
        assert(p.lives === 3 && bridge.broken);
        for (const s of t.z4a1.roads) {
            p.place(s.x1 - 10, 0, s.f(s.x1 - 10)); p.gsp = 2;
            assert(run(p, hz, 4, { right: true }, () => p.groundSurface === t.z4a1.main)); assert(p.lives === 3);
        }
    }
});
test('each hazardous region permits an ordinary jump escape from a standing start', () => {
    for (const hz of [30, 60, 144]) for (let index = 0; index < 18; index++) {
        const { t, p } = fixture(), zone = t.fireZones[index], x = (zone.x0 + zone.x1) / 2;
        p.place(x, 0, zone.surface.f(x)); p.rings = 1; let hits = 0; p.events.ringLoss = () => hits++;
        assert(run(p, hz, 2, i => ({ right: true, jumpPressed: i === 0, jumpHeld: true }), () => !p.fireExposure.inFire), `${hz}/fire${index}`);
        assert.strictEqual(hits, 0); assert.strictEqual(p.lives, 3);
    }
});
test('fire state resets on place, respawn, object reset, death and stage reload without resource growth', () => {
    const { t, p } = hotFixture(); p.invincTimer = 10000;
    run(p, 60, 1); p.place(1300, 0, 560); assert.strictEqual(p.fireExposure.frames, 0);
    run(p, 60, 1); p.respawn(); assert.strictEqual(p.fireExposure.frames, 0);
    p.place(1300, 0, 560); run(p, 60, 1); t.resetObjects(); p.update({}, 1 / 60); assert(p.fireExposure.frames <= 1);
    p.die(); assert.strictEqual(p.fireExposure.frames, 0);
    const stage = fixture(), counts = [stage.t.surfaces.length, stage.t.rings.length, stage.t.fireZones.length];
    for (let i = 0; i < 20; i++) { stage.t.resetObjects(); assert.deepStrictEqual([stage.t.surfaces.length, stage.t.rings.length, stage.t.fireZones.length], counts); }
});
test('real runtime pause/visibility guards freeze heat, and sign completion guards stop fire damage', () => {
    const h = createGameHarness({ stage: 'z4_act1' });
    try {
        const g = h.game; g.gotoCheckpoint(0); g.titleCard = null; g.fadeAlpha = 0;
        g.player.place(1000, 0, 560); for (let i = 0; i < 30; i++) h.frame();
        assert(g.player.fireExposure.frames > 0); g.paused = true;
        const heat = g.player.fireExposure.frames; for (let i = 0; i < 100; i++) h.frame(); assert.strictEqual(g.player.fireExposure.frames, heat);
        g.paused = false; h.sandbox.document.hidden = true; h.dispatchDocument('visibilitychange');
        for (let i = 0; i < 100; i++) h.frame(); assert.strictEqual(g.player.fireExposure.frames, heat);
        h.sandbox.document.hidden = false; h.dispatchDocument('visibilitychange');
        g.terrain.goalPost.spinning = true; g.player.fireExposure.frames = 108; g.player.rings = 0;
        g.player.update({}, 1 / 60); assert.notStrictEqual(g.player.state, E.STATE.DYING);
        g.gotoCheckpoint(2); assert.strictEqual(g.player.fireExposure.frames, 0);
    } finally { h.dispose(); }
});
test('every checkpoint/era and missing/delayed asset mode renders with bounded cached art', () => {
    for (const imageMode of ['complete', 'missing', 'delayed']) {
        const h = createGameHarness({ stage: 'z4_act1', deferImages: imageMode === 'delayed',
            failImages: imageMode === 'missing' ? ['assets/scar_sheet.png', 'assets/common_objects.png', 'assets/models/sprite_models.png', 'assets/cinder_fire.png', ...require('../public/assets/models/manifest.json').textures.volume.map(p=>p.file)] : [] });
        try {
            const g = h.game; g.render(); const count = h.canvases.length;
            for (let pass = 0; pass < 3; pass++) for (let cp = 0; cp < 6; cp++) for (const era of ['past', 'present', 'good_future']) {
                g.gotoCheckpoint(cp); g.terrain.timeEra = era; g.render();
            }
            assert.strictEqual(h.canvases.length, count); assert.strictEqual(h.canvasStats().invalid, 0); assert.strictEqual(h.canvasStats().restoreUnderflow, 0);
            const art = h.sandbox.CinderCityArt;
            assert.notDeepStrictEqual(art.skyColors(0, 0, 'past'), art.skyColors(.8, 5000, 'present'));
            h.flushImages(); g.render();
        } finally { h.dispose(); }
    }
});
test('Zone 3 capsule/tally enters Zone 4 with carryover and saves its safe checkpoint', () => {
    const data = new Map(), storage = { getItem: k => data.get(k) || null, setItem: (k, v) => data.set(k, String(v)) };
    const h = createGameHarness({ stage: 'z3_act3', storage });
    try {
        const g = h.game; g.titleCard = null; g.fadeAlpha = 0; g.stageTime = 70;
        Object.assign(g.player, { score: 12000, lives: 5, shield: true, rings: 20 });
        assert.strictEqual(g.getNextCampaignStage(), 'z4_act1'); g.terrain.boss.defeated = true;
        const cap = g.terrain.capsule; g.player.x = cap.x; g.player.y = cap.y - 100; g.player.ysp = 4; g.player.state = E.STATE.AIRBORNE;
        for (let i = 0; i < 1300 && g.stageName !== 'z4_act1'; i++) h.frame();
        assert.strictEqual(g.stageName, 'z4_act1'); assert(g.player.score > 12000 && g.player.lives === 5 && g.player.shield && !g.player.rings);
        assert.strictEqual(g.player.fireExposure.frames, 0); assert.strictEqual(g.getNextCampaignStage(), 'z4_act2');
        g.gotoCheckpoint(3); h.dispatchWindow('pagehide');
        const fresh = createGameHarness({ search: '?nointro', storage });
        try { assert.strictEqual(fresh.game.stageName, 'z4_act1'); assert.strictEqual(fresh.game.cpIndex, 3); assert.strictEqual(fresh.game.player.fireExposure.frames, 0); }
        finally { fresh.dispose(); }
    } finally { h.dispose(); }
});

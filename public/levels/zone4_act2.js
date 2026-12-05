/** Prism Gale: original layered waterfront chase, based on the normal-act template. */
(function (root) {
    'use strict';
    const E = root.SonicEngine || (typeof require === 'function' ? require('../sonic-engine') : null);
    if (!E) return;
    const rise = (p, w, dy) => p.ease(w / 2, 0, 2 * dy / w).ease(w / 2, 2 * dy / w, 0);
    const art = (name, ...args) => root.PrismGaleArt?.[name]?.(...args);
    const sections = [
        { name: 'Glasswater Promenade', x: 0 }, { name: 'Rainbow Interchange', x: 2000 },
        { name: 'Skygarden Terraces', x: 5000 }, { name: 'Shattered Aqueduct', x: 8000 },
        { name: 'Cyclone Boulevard', x: 11500 }, { name: 'Clear Sky Spillway', x: 15500 },
    ];
    function resetChase(t, p) {
        t.z4a2.chase = { serial: p.placementSerial, x: p.x - 420, base: t.z4a2.main.f(p.x), height: 900, speed: 0,
            active: p.x >= 1900, grace: 150, clock: 0, caught: false, escaped: false,
            projectiles: [], launched: new Set(), warningTick: -1 };
        return t.z4a2.chase;
    }
    function update(t, p, h) {
        const z = t.z4a2;
        let s = z.chase;
        if (!s || s.serial !== p.placementSerial) s = resetChase(t, p);
        if (p.gameOver || p.state === E.STATE.DYING || t.goalPost?.spinning || t.goalPost?.cleared) return;
        s.clock += h;
        if (!s.active && p.x >= 1900) { s.active = true; s.x = p.x - 420; s.grace = 100; }
        if (p.x >= 16680) { s.escaped = true; s.caught = false; s.projectiles.length = 0; }
        if (!s.active || s.escaped) return;
        s.grace = Math.max(0, s.grace - h);
        if (!s.caught) {
            // Track actual forward travel, including boosters and slopes. A
            // continuous catch-up speed keeps the SAME world-space storm in
            // pursuit, without teleporting it to the camera or capping the gap.
            const forward = Math.max(0, p.grounded ? p.gsp * Math.cos(p.angle) : p.xsp);
            const gap = p.x - s.x, target = s.grace ? 420 : 340;
            const desired = Math.min(18, Math.max(s.grace ? 0 : 1.2, forward + (gap - target) * .025));
            s.speed += Math.max(-.8 * h, Math.min(.2 * h, desired - s.speed));
            const step = s.speed * h;
            s.x += s.grace ? Math.max(0, Math.min(step, gap - 420)) : step;
            s.base = z.main.f(Math.max(0, Math.min(18000, s.x)));
        }
        const dx = p.x - s.x, crown = s.base - s.height;
        // Outer wind can be escaped with ordinary rightward air acceleration.
        // The inner funnel commits to a visible ascent; only its crown is fatal.
        if (!s.grace && !s.caught && dx < 78 && dx > -78 && p.y < s.base + 60 && p.y > crown) {
            s.caught = true; p.uncurl(); p.groundSurface = null;
            p.dropDashCharging = p.dropDashReady = false; p.springTwirl = false;
        }
        if (s.caught) {
            p.state = E.STATE.AIRBORNE; p.curled = false; p.jumped = false;
            p.externalMotion = { x: Math.max(-7, Math.min(7, (s.x - p.x) * .08)), y: -8.5 };
            if (p.y - p.radii.height <= crown) p.die('FIRE TORNADO');
        } else if (!s.grace && dx >= 78 && dx < 220 && p.y > crown && p.y < s.base + 30) {
            p.uncurl(); p.state = E.STATE.AIRBORNE; p.groundSurface = null;
            // Lift clears the normal apex-drag band, leaving enough of the
            // shared air acceleration to fight the horizontal wind.
            p.xsp -= .055 * h; p.ysp = Math.min(-4.5, p.ysp - .08 * h);
        }
        const tick = Math.floor(s.clock / 75);
        if (dx < 360 && tick !== s.warningTick) { s.warningTick = tick; p.emit('heatWarning'); }
        // Each fixed launch point fires once per life. The warning remains tied
        // to world geometry; no random obstacle can spawn on top of the player.
        for (let i = 0; !s.grace && i < z.volley.length; i++) {
            const v = z.volley[i];
            if (s.launched.has(i) || p.x < v.x - 620 || p.x > v.x + 160) continue;
            s.launched.add(i);
            s.projectiles.push({ ...v, age: -60, origin: v.x, y: z.main.f(v.x) - (v.kind === 'sign' ? 82 : v.kind === 'fire' ? 112 : 17), r: v.kind === 'sign' ? 22 : 16 });
        }
        for (const d of s.projectiles) {
            d.age += h;
            if (d.age < 0) continue;
            d.x = d.origin - d.age * (d.kind === 'sign' ? 4 : 3.4);
            const floor = z.main.f(Math.max(0, Math.min(18000, d.x)));
            d.y = floor - (d.kind === 'sign' ? 82 : d.kind === 'fire' ? 38 + Math.abs(Math.cos(d.age / 34)) * 90 : 17);
            if (d.hit) continue;
            // Swept relative AABB covers opposing travel at 30/60/144 Hz.
            const rx = p.x - d.x, ry = p.y - d.y;
            const oldRx = p.prevX - (d.x + (d.kind === 'sign' ? 4 : 3.4) * h);
            if (Math.min(rx, oldRx) < p.radii.width + d.r && Math.max(rx, oldRx) > -p.radii.width - d.r
                && Math.abs(ry) < p.radii.height + (d.kind === 'sign' ? 10 : d.r)) {
                const before = p.invulnTimer;
                t.hurtPlayer(p, d.x);
                if (p.state === E.STATE.DYING || p.invulnTimer > before) d.hit = true;
            }
        }
        s.projectiles = s.projectiles.filter(d => d.age < 220 && d.x > s.x - 240);
    }
    E.Terrain.registerLevel('z4_act2', {
        title: 'Prism Gale Act 2', zone: 4, zoneName: 'CINDER CITY', act: 2,
        isBossAct: false, nextStage: 'z4_act3', bgm: 'assets/prism_gale.wav',
        startX: 0, endX: 18000, deathY: 1450, probeY: -700,
        cameraMinY: -550, cameraMaxY: 950,
        spritePresentation: 'native', changingSkies: true,
        animalZone: 'ehz', animalTypes: ['flicky', 'pocky'],
        hazardKnockback: { x: -4.8, y: -4.2 },
        fireExposure: { exposureLimitSeconds: 1.8, warningRatio: .6, recoveryDelaySeconds: .25, recoverySeconds: 1.2, repeatDamageSeconds: 2 },
        theme: { skyTop: '#166acc', skyMid: '#54d7ed', skyBottom: '#d5fff5',
            groundA: '#245ec1', groundB: '#163d83', loopA: '#37badb', loopB: '#2054a9',
            trimColor: '#70e44f', trimHighlight: '#fff3a0' },
        buildTerrain(b, t) {
            const p = b.path(0, 560).flat(2200);
            rise(p, 600, 100).flat(2200); rise(p, 700, -140).flat(2300);
            rise(p, 700, 100).flat(2700); rise(p, 800, 120).flat(1700);
            rise(p, 800, -180).flat(3300);
            const main = b.addFloor(p, { name: 'continuous waterfront recovery promenade' });
            const a = b.path(2600, 400).flat(650); rise(a, 500, -70).flat(650); rise(a, 650, 230).flat(220);
            const bpath = b.path(5500, 300).flat(700); rise(bpath, 650, -100).flat(800); rise(bpath, 650, 260).flat(200);
            const c = b.path(11700, 400).flat(850); rise(c, 650, -70).flat(650); rise(c, 700, 170).flat(220);
            const roofs = [b.addShelf(a, { name: 'Rainbow expressway', tier: 'high' }),
                b.addShelf(bpath, { name: 'Skygarden terrace', tier: 'high' }),
                b.addShelf(c, { name: 'Cyclone crown road', tier: 'high' })];
            roofs.forEach(s => { s.thickness = 56; });
            const middle = [b.addShelf(b.path(8700, 400).flat(500), { name: 'aqueduct bridge approach', tier: 'mid' }),
                b.addShelf(b.path(9384, 400).flat(500), { name: 'aqueduct bridge exit', tier: 'mid' })];
            const treasury = b.addShelf(b.path(7080, 90).flat(290), { name: 'aquarium garden cache', tier: 'high' });
            b.addLoop(3600, main.f(3600) - 112, 112, 'Rainbow transit loop');
            b.addLoop(10500, main.f(10500) - 112, 112, 'Aqueduct loop');
            b.addLoop(13700, main.f(13700) - 112, 112, 'Cyclone speed loop');
            t.z4a2 = { main, roofs, middle, treasury, chase: null,
                volley: [2900, 4100, 4500, 5800, 6750, 7550, 8650, 9600, 11050, 11900, 12800, 14950, 15600, 16250]
                    .map((x, i) => ({ x, kind: ['stone', 'sign', 'fire'][i % 3] })) };
            t.sections = sections.map(s => ({ ...s }));
        },
        checkpoints: [{ name: '1. Glasswater Promenade', x: 120, y: 560 },
            { name: '2. Rainbow Interchange', x: 2040, y: 560 },
            { name: '3. Skygarden Terraces', x: 5100, y: 650 },
            { name: '4. Shattered Aqueduct', x: 8100, y: 520 },
            { name: '5. Cyclone Boulevard', x: 11620, y: 620 },
            { name: '6. Clear Sky Spillway', x: 15680, y: 520 }],
        objects(t) {
            const z = t.z4a2, m = z.main;
            const fireZones = [1280, 4340, 7350, 9920, 15000, 16100].map(x => ({ x0: x, x1: x + 100, surface: m, height: 38 }));
            return {
                fireZones,
                monitors: [{ x: 340, y: m.f(340), item: 'shield' }, { x: 2200, y: m.f(2200), item: 'rings' },
                    { x: 5690, y: 300, item: 'shoes' }, { x: 7320, y: 90, item: '1up' },
                    { x: 8250, y: m.f(8250), item: 'shield' }, { x: 11880, y: 400, item: 'rings' },
                    { x: 16980, y: m.f(16980), item: 'invinc' }],
                starPosts: [2040, 5100, 8100, 11620, 15680].map(x => ({ x, y: m.f(x) })),
                springs: [{ x: 2540, y: m.f(2540), color: 'red' }, { x: 5440, y: m.f(5440), color: 'red' },
                    { x: 6750, y: z.roofs[1].f(6750), color: 'yellow' }, { x: 8650, y: m.f(8650), color: 'red' },
                    { x: 11640, y: m.f(11640), color: 'red' }],
                platforms: [{ x: 2450, y: 530, w: 96, ampY: 90, speed: .018, phase: Math.PI / 2 },
                    { x: 5360, y: 425, w: 96, ampY: 110, speed: .018, phase: Math.PI / 2 }],
                speedBoosters: [700, 2400, 3400, 4800, 8000, 10300, 11200, 13500, 14800, 16400].map(x => ({ x, y: m.f(x), boost: 12 })),
                dashRings: [{ x: 10100, y: 490, angleDeg: 8, boost: 10 }],
                spikeClusters: [{ x: 7800, y: z.roofs[1].f(7800) }],
                breakableFloors: [{ x: 9200, y: 400, w: 128, h: 40 }],
                trapDoors: [{ x: 9328, y: 400, w: 56, period: 240, openDuration: 80 }],
                enemies: [1700, 5300, 8350, 11300, 17000].map(x => ({ kind: 'crab', type: 'motobug', x, y: m.f(x), minX: x - 35, maxX: x + 35, vx: 1 }))
                    .concat([6200, 10100, 13300].map((x, i) => ({ kind: 'buzz', type: 'buzz', x, y: m.f(x) - 180, phase: i }))),
                bigRing: { x: 7240, y: 44 }, goalPost: { x: 17680, y: m.f(17680) }, capsule: null,
            };
        },
        setupObjects(r, t) {
            const z = t.z4a2; z.chase = null;
            for (let x = 450; x < 17400; x += 360) r.addSurfaceRings(z.main, x, 28, 5, 25);
            for (const s of [...z.roofs, ...z.middle]) for (let x = s.x0 + 80; x < s.x1 - 160; x += 300) r.addSurfaceRings(s, x, 28, 5, 25);
            for (const l of t.loops) r.addLoopRings(l, 14);
            r.addRingLine(7120, 62, 25, 0, 7);
        },
        onUpdate: update,
        onPlayerPlaced: resetChase,
        drawBackground: (c, g) => art('drawBackground', c, g),
        drawBack: (c, g) => art('drawBack', c, g),
        drawTerrain: (c, g) => art('drawTerrain', c, g),
        drawLoops: (c, g) => art('drawLoops', c, g),
        drawPlatform: (c, p, g) => art('drawPlatform', c, p, g),
        drawFront: (c, g) => art('drawFront', c, g),
        drawForeground: (c, g) => art('drawForeground', c, g),
        drawHUD: (c, g) => art('drawHUD', c, g),
    });
})(typeof window !== 'undefined' ? window : globalThis);

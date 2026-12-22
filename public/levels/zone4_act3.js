/** Boss-act template extension: Cinder Rival race -> arena -> shared rescue capsule. */
(function (root) {
    'use strict';
    const E = root.SonicEngine || (typeof require === 'function' ? require('../sonic-engine') : null);
    const Boss = root.CinderRivalBoss || (typeof require === 'function' ? require('./cinder_rival_boss') : null);
    const art = (name, ...args) => root.CinderRivalArt?.[name]?.(...args);
    const rise = (p, w, dy) => p.ease(w / 2, 0, 2 * dy / w).ease(w / 2, 2 * dy / w, 0);
    E.Terrain.registerLevel('z4_act3', {
        title: 'Cinder Rival Act 3', zone: 4, zoneName: 'CINDER CITY', act: 3, isBossAct: true, nextStage: 'z5_act1',
        bgm: 'assets/cinder_rival.wav', startX: 0, endX: 11200, deathY: 1200, probeY: -500,
        cameraMinY: -300, cameraMaxY: 650, spritePresentation: 'native', changingSkies: true,
        animalZone: 'ehz', animalTypes: ['flicky', 'pocky'],
        theme: { skyTop: '#364c94', skyMid: '#de7487', skyBottom: '#ffd9a1', groundA: '#3a5b86', groundB: '#263753',
            loopA: '#4ac9d6', loopB: '#2b748e', trimColor: '#59dbbf', trimHighlight: '#fff3bc' },
        fireExposure: { exposureLimitSeconds: 1.8, warningRatio: .6, recoveryDelaySeconds: .25, recoverySeconds: 1.2, repeatDamageSeconds: 2 },
        buildTerrain(b, t) {
            const path = b.path(0, 560).flat(1900);
            rise(path, 600, 80).flat(1700); rise(path, 600, -140).flat(1700);
            rise(path, 600, 60).flat(4100);
            const main = b.addFloor(path, { name: 'continuous evacuation street' });
            const roofA = b.path(2350, 390).flat(850); rise(roofA, 650, 160).flat(170);
            const roofB = b.path(5350, 310).flat(850); rise(roofB, 700, 190).flat(180);
            const roofs = [b.addShelf(roofA, { name: 'burning expressway shortcut', tier: 'high' }),
                b.addShelf(roofB, { name: 'glass garden rooftop', tier: 'high' })];
            const middle = [b.addShelf(b.path(7510, 420).flat(340), { name: 'broken transit bridge approach', tier: 'mid' }),
                b.addShelf(b.path(8034, 420).flat(400), { name: 'broken transit bridge exit', tier: 'mid' })];
            const treasury = b.addShelf(b.path(6000, 160).flat(360), { name: 'rainbow water tower cache', tier: 'high' });
            for (const s of [...roofs, ...middle, treasury]) s.thickness = 40;
            b.addLoop(1750, main.f(1750) - 100, 100, 'Transit entrance loop');
            b.addLoop(4600, main.f(4600) - 100, 100, 'Evacuation road loop');
            b.addWall(24, 100, 24, 560, 1, 0, 'western boundary');
            b.addWall(11176, 100, 11176, 560, -1, 0, 'rescue plaza boundary');
            t.z4a3 = { main, roofs, middle, treasury };
            t.sections = [{ name: 'Emergency Launchway', x: 0 }, { name: 'Rival Pursuit', x: 1100 },
                { name: 'Glass Garden Flyover', x: 5000 }, { name: 'Waterfront Duel', x: 9300 }];
        },
        checkpoints: [{ name: '1. Emergency Launchway', x: 140, y: 560 },
            { name: '2. Expressway Pursuit', x: 2050, y: 570 }, { name: '3. Glass Garden', x: 5050, y: 500 },
            { name: '4. Final Sprint', x: 7310, y: 560 }, { name: '5. Waterfront Duel', x: 9450, y: 560 }],
        objects(t) {
            const z = t.z4a3, m = z.main;
            return {
                monitors: [{ x: 330, y: 560, item: 'shield' }, { x: 2120, y: m.f(2120), item: 'rings' },
                    { x: 5640, y: 310, item: 'shoes' }, { x: 6180, y: 160, item: '1up' },
                    { x: 9070, y: 560, item: 'rings' }],
                starPosts: [2050, 5050, 7310, 9450].map(x => ({ x, y: m.f(x) })),
                springs: [{ x: 2290, y: m.f(2290), color: 'red' }, { x: 5290, y: m.f(5290), color: 'red' },
                    { x: 5830, y: 310, color: 'yellow' }, { x: 7450, y: 560, color: 'red' }],
                platforms: [{ x: 2190, y: 500, w: 80, ampY: 85, speed: .018 }, { x: 5180, y: 430, w: 80, ampY: 90, speed: .018 }],
                speedBoosters: [700, 1450, 2900, 4350, 6600, 8500].map(x => ({ x, y: m.f(x), boost: 11.8 })),
                fireZones: [3250, 6970, 8670].map(x => ({ x0: x, x1: x + 100, surface: m, height: 36 })),
                spikeClusters: [], breakableFloors: [{ x: 7850, y: 420, w: 128, h: 32 }],
                trapDoors: [{ x: 7978, y: 420, w: 56, period: 240, openDuration: 80 }],
                enemies: [{ kind: 'crab', type: 'motobug', x: 960, y: 560, minX: 940, maxX: 990, vx: .6 },
                    { kind: 'crab', type: 'crab', x: 3010, y: 390, minX: 2980, maxX: 3040, vx: .5 },
                    { kind: 'buzz', type: 'buzz', x: 6300, y: 220, minX: 6260, maxX: 6340, vx: .5 }],
                bigRing: { x: 6120, y: 110 }, goalPost: null, capsule: { x: 10850, y: 560, lockedUntilBoss: true },
            };
        },
        setupObjects(r, t) {
            for (let x = 450; x < 9200; x += 320) r.addSurfaceRings(t.z4a3.main, x, 28, 5, 24);
            for (const s of [...t.z4a3.roofs, ...t.z4a3.middle])
                for (let x = s.x0 + 60; x < s.x1 - 150; x += 290) r.addSurfaceRings(s, x, 28, 5, 24);
            for (const l of t.loops) r.addLoopRings(l, 12);
            for (const x of [9500, 9810, 10200]) r.addRingLine(x, 532, 24, 0, 4);
        },
        createBoss: Boss.create, onUpdate: Boss.update, onPlayerPlaced: Boss.reset,
        drawBackground: (c, g) => art('drawBackground', c, g), drawBack: (c, g) => art('drawBack', c, g),
        drawTerrain: (c, g) => art('drawTerrain', c, g), drawLoops: (c, g) => art('drawLoops', c, g),
        drawFront: (c, g) => art('drawFront', c, g), drawBoss: (c, b, g) => art('drawBoss', c, b, g),
        drawHUD: (c, g) => art('drawHUD', c, g),
    });
})(typeof window !== 'undefined' ? window : globalThis);

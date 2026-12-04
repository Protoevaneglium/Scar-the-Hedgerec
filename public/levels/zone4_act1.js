/** Cinder City — based on the normal-act template; original Crisis City-inspired 2D routes. */
(function (root) {
    'use strict';
    const E = root.SonicEngine || (typeof require === 'function' ? require('../sonic-engine') : null);
    if (!E) return;
    const rise = (p, w, dy) => p.ease(w / 2, 0, 2 * dy / w).ease(w / 2, 2 * dy / w, 0);
    const art = (name, ...args) => root.CinderCityArt?.[name]?.(...args);
    E.Terrain.registerLevel('z4_act1', {
        title: 'Cinder City Act 1', zone: 4, zoneName: 'CINDER CITY', act: 1,
        isBossAct: false, nextStage: 'z4_act2', bgm: 'assets/cinder_city.wav',
        startX: 0, endX: 16000, deathY: 1350, probeY: -600,
        cameraMinY: -340, cameraMaxY: 850,
        spritePresentation: 'volume', changingSkies: true, animalZone: 'slz', animalTypes: ['flicky', 'pocky'],
        // PROVISIONAL playtest values; Owner tuning remains open. Seconds are
        // converted to gameplay frames by the shared engine, never wall time.
        fireExposure: { exposureLimitSeconds: 1.8, warningRatio: .6,
            recoveryDelaySeconds: .25, recoverySeconds: 1.2, repeatDamageSeconds: 2 },
        theme: { skyTop: '#230e22', skyMid: '#a52c24', skyBottom: '#ffb745',
            groundA: '#4c4a50', groundB: '#24242e', loopA: '#797479', loopB: '#302e38',
            trimColor: '#a8b0b7', trimHighlight: '#f3dbc1' },
        buildTerrain(b, t) {
            const p = b.path(0, 560).flat(1800);
            rise(p, 600, 120).flat(2600); rise(p, 800, -140).flat(1800);
            rise(p, 700, 100).flat(2200); rise(p, 700, 120).flat(2300);
            rise(p, 900, -220).flat(1600);
            const main = b.addFloor(p, { name: 'continuous evacuation street' });
            const a = b.path(2600, 390).flat(600); rise(a, 500, -100).flat(600); rise(a, 600, 260).flat(200);
            const bpath = b.path(5800, 300).flat(600); rise(bpath, 600, -160).flat(500); rise(bpath, 700, 330).flat(220);
            const c = b.path(10800, 430).flat(700); rise(c, 600, -100).flat(800); rise(c, 700, 250).flat(200);
            const roads = [b.addShelf(a, { name: 'Interchange expressway', tier: 'high' }),
                b.addShelf(bpath, { name: 'Tower roof route', tier: 'high' }),
                b.addShelf(c, { name: 'Firestorm skyway', tier: 'high' })];
            roads.forEach(s => { s.thickness = 66; });
            const middle = [b.addShelf(b.path(8500, 410).flat(320), { name: 'broken bridge approach', tier: 'mid' }),
                b.addShelf(b.path(8996, 410).flat(420), { name: 'broken bridge landing', tier: 'mid' }),
                b.addShelf(b.path(14700, 380).flat(500), { name: 'evacuation balcony', tier: 'mid' })];
            middle.forEach(s => { s.thickness = 60; });
            const treasury = b.addShelf(b.path(7340, -10).flat(260), { name: 'radio tower cache', tier: 'high' });
            treasury.thickness = 50;
            // Rooftop shell is also a real ceiling for the interior street route.
            b.addCeiling(b.path(5900, 390).flat(420), { name: 'damaged lobby ceiling' });
            b.addLoop(3600, 560, 120, 'interchange road loop');
            b.addLoop(9560, 520, 120, 'overpass road loop');
            b.addLoop(12380, 640, 120, 'firestorm road loop');
            t.z4a1 = { main, roads, middle, treasury };
            t.sections = [{ name: 'Burning Boulevard', x: 0 }, { name: 'Fractured Interchange', x: 2200 },
                { name: 'Tower District', x: 5000 }, { name: 'Collapsed Overpass', x: 7800 },
                { name: 'Firestorm Avenue', x: 10500 }, { name: 'Evacuation Rise', x: 13800 }];
        },
        checkpoints: [{ name: '1. Burning Boulevard', x: 120, y: 560 },
            { name: '2. Fractured Interchange', x: 2440, y: 680 },
            { name: '3. Tower District', x: 5820, y: 540 },
            { name: '4. Collapsed Overpass', x: 8340, y: 640 },
            { name: '5. Firestorm Avenue', x: 11200, y: 760 },
            { name: '6. Evacuation Rise', x: 14440, y: 540 }],
        objects(t) {
            const z = t.z4a1, m = z.main;
            const fire = (x0, x1, surface = m, height = 48) => ({ x0, x1, surface, height });
            return {
                fireZones: [fire(920, 1100), fire(1670, 1800), fire(2820, 3030), fire(4250, 4460),
                    fire(5150, 5340), fire(6560, 6790), fire(7410, 7610), fire(8570, 8790),
                    fire(10000, 10220), fire(11340, 11570), fire(12770, 13000), fire(13800, 14000),
                    fire(3030, 3200, z.roads[0]), fire(3950, 4120, z.roads[0]),
                    fire(6500, 6680, z.roads[1]), fire(7870, 8040, z.roads[1]),
                    fire(11280, 11460, z.roads[2]), fire(12520, 12700, z.roads[2])],
                monitors: [{ x: 330, y: 560, item: 'shield' }, { x: 2580, y: 680, item: 'rings' },
                    { x: 3740, y: z.roads[0].f(3740), item: 'shoes' }, { x: 6020, y: 540, item: 'shield' },
                    { x: 7470, y: -10, item: '1up' }, { x: 10870, y: z.roads[2].f(10870), item: 'shoes' },
                    { x: 14580, y: 540, item: 'rings' }, { x: 14900, y: 380, item: 'invinc' }],
                starPosts: [2440, 5820, 8340, 11200, 14440].map(x => ({ x, y: m.f(x) })),
                springs: [{ x: 2680, y: 680, color: 'red' }, { x: 5720, y: m.f(5720), color: 'red' },
                    { x: 7460, y: z.roads[1].f(7460), color: 'yellow' },
                    { x: 10870, y: m.f(10870), color: 'red' }, { x: 14840, y: 540, color: 'yellow' }],
                platforms: [{ x: 2520, y: 535, w: 112, ampY: 145, speed: .018, phase: Math.PI / 2 },
                    { x: 5740, y: 420, w: 112, ampY: 120, speed: .018, phase: Math.PI / 2 },
                    { x: 10680, y: 555, w: 112, ampY: 130, speed: .018, phase: Math.PI / 2 }],
                speedBoosters: [650, 2240, 3260, 4700, 5620, 7040, 8140, 9180, 10730, 12000, 13400, 14600]
                    .map(x => ({ x, y: m.f(x), boost: 12 })),
                dashRings: [{ x: 4660, y: 400, angleDeg: 12, boost: 12 }, { x: 13320, y: 380, angleDeg: 12, boost: 12 }],
                bouncePoles: [{ x: 15140, y: 516, power: -10.8 }],
                spinners: [{ x: 6970, y: 425, variant: 'silver' }],
                swingPlatforms: [{ pivotX: 8650, pivotY: 190, len: 150, maxAngle: .55, speed: .024 }],
                breakableWalls: [{ x: 5640, y: m.f(5640) }],
                rocks: [{ x: 10450, y: 640 }],
                breakableFloors: [{ x: 8820, y: 410, w: 128, h: 40 }],
                trapDoors: [{ x: 8948, y: 410, w: 48, period: 240, openDuration: 75 }],
                houdiniGroups: [{ triggerX: 14380, triggerY: m.f(14380) - 20, steps: [
                    { x: 14420, y: 510 }, { x: 14460, y: 476 }, { x: 14500, y: 442 }] }],
                spikeClusters: [{ x: 4850, y: z.roads[0].f(4850) }],
                enemies: [1470, 4640, 6250, 8030, 10400, 13280, 15360].map(x => ({
                    kind: 'crab', type: 'motobug', x, y: m.f(x), minX: x - 40, maxX: x + 40, vx: 1 }))
                    .concat([3800, 7150, 9770, 11900].map((x, i) => ({ kind: 'buzz', type: 'buzz',
                        x, y: m.f(x) - 170, phase: i }))),
                timePosts: [{ x: 5450, y: m.f(5450), kind: 'PAST' }, { x: 14170, y: m.f(14170), kind: 'FUTURE' }],
                bigRing: { x: 7540, y: -54 }, goalPost: { x: 15640, y: 540 }, capsule: null,
            };
        },
        setupObjects(r, t) {
            const z = t.z4a1;
            for (let x = 440; x < 15400; x += 380) r.addSurfaceRings(z.main, x, 28, 6, 26);
            for (const s of z.roads) for (let x = s.x0 + 80; x < s.x1 - 170; x += 340) r.addSurfaceRings(s, x, 28, 6, 26);
            for (const loop of t.loops) r.addLoopRings(loop, 14);
            r.addRingLine(7360, -38, 25, 0, 8);
        },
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

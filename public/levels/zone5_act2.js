/** Frozen Peak — Zone 5, Act 2. Normal act template, with three ice galleries. */
(function (root) {
    'use strict';
    const SonicEngine = root.SonicEngine || require('../sonic-engine');
    const LEVEL_ID = 'z5_act2';
    const art = (name, ...args) => root.FrozenPeakArt[name](...args);
    const checkpoints = [
        ['Snowline', 120, 460], ['Glacier Gate', 2496, 800], ['Crystal Hollow', 5776, 944],
        ['Mirror Vault', 8840, 776], ['Cloud Shelf', 13160, 584], ['Aurora Crossing', 15584, 944],
        ['Last Light', 19360, 760],
    ].map(([name, x, y], i) => ({ name: (i + 1) + '. ' + name, x, y }));

    // Paired parabolas start and finish horizontal, including at the joins to runways.
    function slope(path, endX, endY) {
        const half = (endX - path.x) / 2, grade = (endY - path.y) / half;
        return path.ease(half, 0, grade).ease(half, grade, 0);
    }

    SonicEngine.Terrain.registerLevel(LEVEL_ID, {
        title: 'Frozen Peak Act 2', zone: 5, zoneName: 'FROZEN PEAK', act: 2, isBossAct: false, nextStage: 'z5_act3',
        spritePresentation: 'volume', playerPresentation: 'native', changingSkies: true, companion: 'rosie',
        animalTypes: ['pocky', 'ricky'], bgm: 'assets/frozen_peak_sprint.mp3',
        startX: 0, endX: 21600, deathY: 1320, cameraMinY: -440, cameraMaxY: 810, cameraRiseLook: 46, cameraOffsetY: -38,
        theme: {
            skyTop: '#162466', skyMid: '#498bda', skyBottom: '#a5f4ff',
            groundA: '#6247b6', groundB: '#172474', loopA: '#23c6ea', loopB: '#343783',
            trimColor: '#7cedff', trimHighlight: '#ffffff',
        },
        checkpoints,

        buildTerrain(b, t) {
            const road = b.path(0, 460).flat(640);
            slope(road, 1680, 800).flat(1320).bump(960, 24, -1).flat(720);
            slope(road, 5440, 944).flat(560);
            slope(road, 6880, 776).flat(1040).bump(640, 20, 1).flat(784)
                .sWave(960, 48).flat(1376);
            slope(road, 12680, 584).flat(880);
            slope(road, 14680, 944).flat(1160);
            slope(road, 16880, 760).flat(720).bump(900, 28, -1).flat(1020);
            slope(road, 20480, 580).flat(1120);

            const z = t.peak = {
                main: b.addFloor(road, { name: 'Glacier run' }),
                // Cut at fixed world coordinates. A view at a threshold contains both
                // kinds of construction, even when the player crosses backwards.
                halls: [
                    { x0: 2688, x1: 5504, name: 'Viaduct', y: 800 },
                    { x0: 8640, x1: 11968, name: 'Vault', y: 776 },
                    { x0: 15488, x1: 19072, name: 'Aurora', y: 760 },
                ],
            };
            t.sections = checkpoints.map(({ name, x }) => ({ name, x }));
            const shelf = (name, path, tier = 'mid') => b.addShelf(path, { name, tier });
            // Viaduct. The lower spring skips the bowl. A second launches through
            // the high deck where rolling cracks a wall and reveals the 1-up.
            z.span = shelf('Snow bridge', b.path(3024, 600).flat(720));
            z.landing = shelf('Broken span', slope(b.path(3920, 600).flat(480), 5140, 784).flat(144));
            z.crown = shelf('Windward arch', b.path(3720, 392).flat(480).bump(660, 17, -1).flat(136), 'high');

            // The hollow is dug out of a low ice ceiling. Its stepped ledges are
            // also accessible on foot from the bottom of the chute.
            shelf('Floe', b.path(5980, 876).flat(168));
            shelf('Drift', b.path(6200, 798).flat(192));
            shelf('Crystal cache', b.path(6450, 720).flat(280));
            b.addCeiling(b.path(5650, 530).flat(480).bump(740, 18, 1).flat(360), { name: 'Hollow roof' });
            b.addCeiling(b.path(7670, 492).bump(740, 12, -1), { name: 'Frost arch' });

            // Vault. A long rising promenade splits at the spring. Its outside
            // edge drops into the loop runway. The crown clears the loop apex.
            z.vault = shelf('Gallery', b.path(9270, 536).flat(744).bump(440, 21, -1).flat(146));
            z.treasury = shelf('Star treasury', b.path(10080, 304).flat(864), 'high');
            z.chute = shelf('Glass chute', slope(b.path(11120, 304).flat(140), 12080, 516).flat(140), 'high');
            // An exposed ridge above the second descent, reached by a normal hop.
            shelf('Snowdrift', b.path(13220, 516).flat(200));
            shelf('Glacier lip', b.path(13480, 442).flat(260));
            shelf('Cornice', slope(b.path(13980, 442).flat(220), 14760, 610).flat(192), 'high');

            // Aurora crossing. Staggered lanes rejoin on opposite sides of the
            // last basin. The highest line has a swinging platform across a gap.
            z.ribbon = shelf('Ribbon', slope(b.path(15980, 706).flat(336), 17056, 552).flat(624));
            z.spire = shelf('Spire', b.path(16864, 346).flat(608), 'high');
            z.moon = shelf('Moon shelf', b.path(17760, 346).bump(520, 20, 1).flat(232), 'high');
            shelf('Blue runout', slope(b.path(17920, 590).flat(320), 18880, 680));
            for (const [x, r] of [[2048, 120], [7400, 112], [11000, 126], [15160, 116], [20800, 100]]) {
                b.addLoop(x, z.main.f(x) - r, r, 'Ice wheel ' + x);
            }
        },

        objects(t) {
            const { main } = t.peak;
            const ground = x => ({ x, y: main.f(x) });
            return {
                starPosts: checkpoints.slice(1).map(({ x, y }) => ({ x, y })),
                springs: [
                    { ...ground(2848), color: 'yellow' }, { x: 3560, y: 600, color: 'yellow' },
                    { ...ground(9104), color: 'red' }, { x: 9808, y: 536, color: 'yellow' },
                    { ...ground(15792), color: 'red' }, { x: 16560, y: t.peak.ribbon.f(16560), color: 'red' },
                    { ...ground(17820), color: 'yellow' },
                ],
                platforms: [
                    { x: 3216, y: 498, w: 98, ampY: 88, speed: .024 },
                    { x: 6330, y: 658, w: 104, ampX: 102, speed: .025 },
                    { x: 9440, y: 658, w: 100, ampY: 104, speed: .021 },
                    { x: 11032, y: 316, w: 90, ampY: 76, speed: .024 },
                    { x: 13860, y: 432, w: 96, ampX: 66, speed: .032 },
                    { x: 17796, y: 566, w: 112, ampX: 84, speed: .024 },
                ],
                swingPlatforms: [{ pivotX: 17616, pivotY: 202, len: 136, maxAngle: .68, speed: .029 }],
                breakableFloors: [{ x: 3744, y: 600, w: 128, h: 40 }],
                trapDoors: [{ x: 3872, y: 600, w: 48, period: 220, openDuration: 68 }],
                breakableWalls: [{ x: 4120, y: 392 }, { x: 10320, y: 304 }, { x: 17088, y: 346 }],
                rocks: [6930, 11824, 19840].map(ground),
                speedBoosters: t.loops.flatMap(l => [
                    { ...ground(l.cx - 208), boost: 12.4 }, { x: l.cx + 32, y: l.cy + l.r - 5, boost: 12.4 },
                ]).concat([{ ...ground(3952), boost: 10 }, { x: 4024, y: 600, boost: 11 },
                    { x: 11400, y: t.peak.chute.f(11400), boost: 12 },
                    { x: 18144, y: 590, boost: 12 }]),
                dashRings: [{ x: 5030, y: 344, angleDeg: 16, boost: 12 },
                    { x: 14820, y: 558, angleDeg: -10, boost: 12 }, { x: 18592, y: 290, angleDeg: 12, boost: 11 }],
                spikeClusters: [5570, 8470, 12756, 19148].map(ground).concat([{ x: 13560, y: 442 }, { x: 17360, y: 552 }]),
                monitors: [
                    { x: 392, y: 460, item: 'shield' }, { x: 1180, y: main.f(1180), item: 'rings' },
                    { x: 3344, y: 600, item: 'shoes' }, { x: 4180, y: 392, item: '1up' },
                    { ...ground(4580), item: 'rings' }, { x: 6640, y: 720, item: 'invinc' },
                    { ...ground(7680), item: 'shield' }, { x: 9600, y: 536, item: 'rings' },
                    { x: 10820, y: 304, item: '1up' }, { x: 13288, y: 516, item: 'shoes' },
                    { ...ground(14480), item: 'shield' }, { x: 17200, y: 346, item: 'invinc' },
                    { x: 18386, y: 346, item: 'rings' }, { ...ground(19664), item: 'shoes' },
                ],
                enemies: [
                    ...[1456, 4256, 6840, 8144, 10200, 12192, 14192, 17000, 18784, 20176].map((x, i) => ({
                        kind: 'crab', type: ['burrobot', 'caterkiller', 'spikes'][i % 3],
                        ...ground(x), minX: x - 52, maxX: x + 52, vx: .86,
                    })),
                    ...[[3112, 472], [4608, 556], [6080, 708], [7984, 590], [9620, 404],
                        [11576, 612], [13800, 294], [16344, 510], [18128, 445], [19600, 584]]
                        .map(([x, y], i) => ({ kind: 'buzz', type: i % 3 ? 'batbrain' : 'buzz', x, y, phase: i })),
                ],
                timePosts: [{ x: 4780, y: t.peak.crown.f(4780), kind: 'PAST' },
                    { x: 18016, y: t.peak.moon.f(18016), kind: 'FUTURE' }],
                bigRing: { x: 10584, y: 264 },
                goalPost: { x: 21312, y: 580 }, capsule: null,
            };
        },

        setupObjects(r, t) {
            const z = t.peak;
            z.invertFrames = 0;
            z.cubes = [
                [646, 366], [4480, z.crown.f(4480) - 94], [7864, 748],
                [14096, 414], [17320, 318], [19600, z.main.f(19600) - 94],
            ].map(([x, y]) => ({ x, y, taken: false }));
            // Keep landings clear. Arcs trace voluntary cube jumps and the four
            // hazards on the lower path. The smaller step routes have a ring each.
            r.addRingLine(212, 432, 32, 0, 5);
            for (const x of [646, 19600, ...t.spikeClusters.slice(0, 4).map(s => s.x)]) {
                for (let i = -3; i <= 3; i++) {
                    if (!i && z.cubes.some(c => c.x === x)) continue;
                    r.addRing(x + 34 * i, z.main.f(x) - 94 + 7 * i * i);
                }
            }
            const occupied = [...checkpoints, ...t.monitors, ...t.springs, ...t.spikeClusters, ...z.cubes,
                t.bigRing, ...t.breakableWalls, ...t.timePosts, ...t.rocks];
            for (const s of t.floors) {
                const start = s.oneWay ? s.x0 + 56 : 970;
                for (let x = start; x < s.x1 - 44; x += 364) {
                    for (let n = 0; n < 5 && x + n * 30 < s.x1 - 32; n++) {
                        const rx = x + n * 30, ry = s.f(rx) - 28;
                        if (rx >= t.goalPost.x - 48) break;
                        if (t.loops.some(l => Math.abs(l.cx - rx) < l.r + 54 && ry > l.cy - l.r)) continue;
                        if (occupied.some(o => Math.abs(o.y - ry) < 76 && Math.abs(o.x - rx) < 56)) continue;
                        if (s === z.main && (Math.abs(rx - 19600) < 154 ||
                            t.spikeClusters.some(o => Math.abs(o.x - rx) < 154 && Math.abs(o.y - ry) < 100))) continue;
                        r.addRing(rx, ry);
                    }
                }
            }
            for (const s of t.springs) r.addRingLine(s.x + 26, s.y - 74, 22, -36, 5);
            for (const l of t.loops) r.addLoopRings(l, 14);
        },

        onPlayerPlaced(t) { t.peak.invertFrames = 0; },
        onUpdate(t, p, h) {
            const z = t.peak;
            if (t.goalPost?.spinning || t.goalPost?.cleared) {
                z.invertFrames = 0;
                return;
            }
            z.invertFrames = z.invertFrames > h + 1e-7 ? z.invertFrames - h : 0;
            for (const cube of z.cubes) {
                if (cube.taken || Math.abs(p.x - cube.x) > p.radii.width + 14 ||
                    Math.abs(p.y - cube.y) > p.radii.height + 14) continue;
                cube.taken = true;
                z.invertFrames = 20 * 60;
                p.emit('inversionCube', cube);
            }
        },

        drawBackground: (c, g) => art('background', c, g),
        drawBack: (c, g) => art('back', c, g),
        drawTerrain: (c, g) => art('terrain', c, g),
        drawLoops: (c, g) => art('loops', c, g),
        drawPlatform: (c, p, g) => art('platform', c, p, g),
        drawFront: (c, g) => art('front', c, g),
        drawForeground: (c, g) => art('foreground', c, g),
        drawHUD: (c, g) => art('hud', c, g),
    });
})(typeof window !== 'undefined' ? window : globalThis);

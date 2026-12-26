/** Frostfall — Zone 5 Act 3. Boss template with an ice chute and a final snowfield. */
(function (root) {
    'use strict';
    const SonicEngine = root.SonicEngine || require('../sonic-engine');
    const Boss = root.BubblesBoss || require('./bubbles_boss');
    const { left, right, floorY, triggerX } = Boss.arena;
    const checkpoints = [
        ['Icicle Run', 120, 560], ['Twin Falls', 3432, 904], ['The Thaw', 5280, 1112],
        ['Lantern Pass', 7008, 1248], ['Bubbles', triggerX, floorY],
    ].map(([name, x, y], i) => ({ name: (i + 1) + '. ' + name, x, y }));

    function chute(path, endX, endY) {
        const half = (endX - path.x) / 2, grade = (endY - path.y) / half;
        return path.ease(half, 0, grade).ease(half, grade, 0);
    }

    // A cube leads to one of several real, flat landings farther along the route.
    // No destination is another cube, a checkpoint, a loop or the boss arena.
    function teleport(t, p, h) {
        const z = t.peak;
        z.flash = Math.max(0, z.flash - h);
        if (p.hurtPose) return;
        for (const cube of z.cubes) {
            if (cube.taken || Math.abs(cube.x - p.x) > 15 + p.radii.width ||
                Math.abs(cube.y - p.y) > 15 + p.radii.height) continue;
            cube.taken = true;
            const [x, surface] = cube.exits[Math.floor(Math.random() * cube.exits.length)];
            const speed = p.grounded ? p.gsp : p.xsp;
            p.place(x, 0, surface.f(x));
            p.gsp = p.xsp = Math.max(-6, Math.min(6, speed));
            p.facing = Math.sign(speed) || 1;
            z.flash = 54;
            z.destination = surface.name;
            p.emit('teleportCube', cube);
            break;
        }
    }

    SonicEngine.Terrain.registerLevel('z5_act3', {
        title: 'Frostfall Act 3 — Bubbles', zone: 5, zoneName: 'FROSTFALL', act: 3, isBossAct: true,
        companion: 'rosie', spritePresentation: 'volume', playerPresentation: 'native', changingSkies: true,
        startingEmeralds: 0b0011111, animalTypes: ['pocky', 'ricky'], bgm: 'assets/frostfall.wav',
        startX: 0, endX: 9600, deathY: 1620, cameraMinY: -360, cameraMaxY: 1090,
        cameraOffsetY: -42, cameraRiseLook: 36,
        skyPalettes: [
            ['#141548', '#1768b0', '#ffc2b3'], ['#140c3d', '#823b9d', '#feb292'],
            ['#090a39', '#176796', '#6de2e6'], ['#201259', '#495ba9', '#ffa391'],
        ],
        theme: {
            skyTop: '#09134b', skyMid: '#2882ac', skyBottom: '#b4f8ff',
            groundA: '#363b98', groundB: '#192355', loopA: '#52dcf6', loopB: '#384f9d',
            trimColor: '#7dedff', trimHighlight: '#fff',
        },
        checkpoints,
        buildTerrain(b, t) {
            // The supplied dry map's three stacked mouths feed a descending
            // run, a last scooped-out basin and a long, level fighting shelf.
            const path = b.path(0, 560).flat(624);
            chute(path, 1280, 736).flat(576);
            chute(path, 2630, 904).flat(920);
            chute(path, 4384, 1112).flat(1026);
            chute(path, 6080, 1248).flat(160).bump(656, 23, -1).flat(144);
            chute(path, 7808, floorY).flat(t.endX - 7808);
            const z = t.peak = {
                main: b.addFloor(path, { name: 'Snow chute' }),
                hollow: false, halls: [{ name: 'Aurora', x0: 3552, x1: 5456, y: 1112 }],
                crystals: [24, 462, 990, 1620, 2538, 3300, 3524, 5540, 6180, 6816, 7430, 7890, 9170, 9560],
            };
            t.sections = checkpoints.map(({ name, x }) => ({ name, x }));
            const shelf = (name, path, tier = 'mid') => b.addShelf(path, { name, tier });
            z.lip = shelf('Ice lip', b.path(760, 500).flat(436));
            z.middle = shelf('Blue stair', chute(b.path(1496, 560).flat(640), 2560, 642).flat(196));
            z.ridge = shelf('Sun ridge', b.path(1776, 348).flat(440).bump(528, 14, 1).flat(240), 'high');
            shelf('Spillway', chute(b.path(3080, 400).flat(116), 3752, 604).flat(140), 'high');
            b.addCeiling(b.path(1640, 104).bump(1056, 10, 1).flat(132), { name: 'Crystal canopy' });

            // Fast inner wheel and a high arch with a treasury above it.
            z.balcony = shelf('Ice balcony', b.path(3952, 774).flat(524));
            z.cache = shelf('Aurora cache', b.path(4264, 562).flat(656), 'high');
            z.tail = shelf('Comet tail', chute(b.path(5000, 562).flat(96), 5640, 752).flat(180), 'high');
            for (const [x, r] of [[3072, 118], [4784, 124]]) {
                b.addLoop(x, z.main.f(x) - r, r, 'Glacier wheel ' + x);
            }

            // The narrow shaft opens onto the cracked bridge. The bowl under
            // it catches both the broken blocks and the open trap door.
            z.bridge = shelf('Lantern bridge', b.path(5904, 1030).flat(440));
            z.bank = shelf('East bank', b.path(6520, 1030).flat(540));
            z.tower = shelf('Bell tower', b.path(6352, 814).flat(504), 'high');
            shelf('Lookout', chute(b.path(7160, 1010).flat(144), 7600, 1090).flat(104));
            b.addCeiling(b.path(5864, 636).flat(320).bump(864, 13, 1).flat(168), { name: 'Wind tunnel' });

            // A second actual floor lets Rosey's roll run under the snow with
            // the same sensors, hitbox, collision response and follower trail.
            z.burrow = t.add(new SonicEngine.LineSurface(left - 40, floorY + 36, right + 40, floorY + 36,
                0, -1, -1, 'Soft snow', { oneWay: true }));
            z.gates = [b.addWall(left, floorY - 600, left, floorY + 52, 1, 0, 'West seal'),
                b.addWall(right, floorY - 600, right, floorY + 52, -1, 0, 'East seal')];
        },
        objects(t) {
            const z = t.peak, ground = x => ({ x, y: z.main.f(x) });
            return {
                starPosts: checkpoints.slice(1).map(({ x, y }) => ({ x, y })),
                springs: [
                    { ...ground(1344), color: 'yellow' }, { x: 1936, y: 560, color: 'yellow' },
                    { ...ground(3824), color: 'red' }, { x: 4104, y: 774, color: 'yellow' },
                    { ...ground(5752), color: 'yellow' }, { x: 6176, y: 1030, color: 'yellow' },
                ],
                platforms: [
                    { x: 1336, y: 502, w: 94, ampX: 84, speed: .024 },
                    { x: 2856, y: 640, w: 104, ampY: 84, speed: .026 },
                    { x: 6120, y: 888, w: 86, ampY: 60, speed: .023 },
                    { x: 7024, y: 840, w: 94, ampX: 108, speed: .027 },
                ],
                swingPlatforms: [{ pivotX: 3984, pivotY: 408, len: 144, speed: .025, maxAngle: .75 }],
                breakableFloors: [{ x: 6344, y: 1030, w: 128, h: 40 }],
                trapDoors: [{ x: 6472, y: 1030, w: 48, period: 220, openDuration: 72 }],
                breakableWalls: [{ x: 2112, y: 348 }, { x: 4512, y: 562 }, { x: 6624, y: 814 }],
                rocks: [1744, 5072, 7256].map(ground),
                speedBoosters: t.loops.flatMap(l => [
                    { ...ground(l.cx - 224), boost: 12.4 },
                    { x: l.cx + 32, y: l.cy + l.r - 5, boost: 12.4 },
                ]).concat([{ ...ground(2032), boost: 10 }, { ...ground(6272), boost: 11 },
                    { x: 2880, y: 348, boost: 11 }]),
                dashRings: [{ x: 3032, y: 294, angleDeg: 12, boost: 11 }, { x: 6936, y: 756, angleDeg: 12, boost: 11 }],
                spikeClusters: [2672, 4320, 6032, 7576].map(ground).concat([{ x: 2472, y: z.middle.f(2472) }]),
                monitors: [
                    { ...ground(364), item: 'shield' }, { x: 988, y: 500, item: 'shoes' },
                    { x: 1648, y: 560, item: 'rings' }, { x: 2192, y: 348, item: '1up' },
                    { ...ground(3512), item: 'rings' }, { x: 4376, y: 774, item: 'shield' },
                    { x: 4824, y: 562, item: 'shoes' }, { x: 6688, y: 814, item: 'invinc' },
                    { ...ground(7096), item: 'shield' }, { ...ground(7936), item: 'rings' },
                ],
                enemies: [
                    ...[1064, 2256, 4064, 5400, 6736, 7384].map((x, i) => ({
                        kind: 'crab', type: ['burrobot', 'motobug', 'caterkiller'][i % 3],
                        ...ground(x), minX: x - 48, maxX: x + 48, vx: .77,
                    })),
                    ...[[1568, 414], [2520, 486], [3296, 326], [4464, 420], [5504, 930], [6424, 700], [7296, 904]]
                        .map(([x, y], i) => ({ kind: 'buzz', type: i % 2 ? 'balkiry' : 'batbrain', x, y, phase: i })),
                ],
                timePosts: [{ x: 2704, y: z.ridge.f(2704), kind: 'PAST' }, { x: 6776, y: 814, kind: 'FUTURE' }],
                bigRing: { x: 4664, y: 522 }, goalPost: null, capsule: { x: 9312, y: floorY, lockedUntilBoss: true },
            };
        },
        setupObjects(r, t) {
            const z = t.peak;
            z.flash = 0;
            z.cubes = [
                [608, 466, [[888, z.lip], [1576, z.middle], [1880, z.ridge]]],
                [2368, z.ridge.f(2368) - 86, [[2664, z.middle], [2816, z.ridge], [3328, z.main]]],
                [3680, z.main.f(3680) - 94, [[4020, z.balcony], [4344, z.cache], [4464, z.main]]],
                [5048, 534, [[5160, z.main], [5704, z.tail], [6000, z.bridge]]],
                [5576, z.main.f(5576) - 96, [[5976, z.bridge], [6104, z.main], [6456, z.tower]]],
                [6280, 944, [[6608, z.bank], [6448, z.tower], [6976, z.main]]],
            ].map(([x, y, exits]) => ({ x, y, exits, taken: false }));
            r.addRingLine(192, 532, 30, 0, 5);
            const occupied = [...checkpoints, ...t.monitors, ...t.springs, ...t.spikeClusters, ...z.cubes,
                t.bigRing, ...t.breakableWalls, ...t.timePosts, ...t.rocks];
            for (const s of t.floors) {
                for (let x = s.oneWay ? s.x0 + 46 : 840; x < Math.min(left, s.x1) - 40; x += 310) {
                    for (let i = 0; i < 5; i++) {
                        const u = x + 28 * i;
                        if (u > s.x1 - 24 || u >= left) break;
                        const y = s.f(u) - 26;
                        if (t.loops.some(l => Math.abs(u - l.cx) < l.r + 54 && y > l.cy - l.r)) continue;
                        if (occupied.some(o => Math.abs(o.y - y) < 95 && Math.abs(o.x - u) < 66)) continue;
                        r.addRing(u, y);
                    }
                }
            }
            for (const q of t.spikeClusters) for (let i = -3; i <= 3; i++) r.addRing(q.x + i * 30, q.y - 92 + i * i * 7);
            for (const q of z.cubes) if (q.y !== 534)
                for (const i of [-3, -2, -1, 1, 2, 3]) r.addRing(q.x + i * 34, q.y + i * i * 7);
            for (const s of t.springs) r.addRingLine(s.x + 28, s.y - 66, s.x === 6176 ? -16 : 22, -32, 4);
            for (const l of t.loops) r.addLoopRings(l, 14);
            for (const x of [8296, 8508, 8840]) r.addRingLine(x, floorY - 27, 27, 0, 4);
        },
        createBoss: Boss.create,
        onPlayerPlaced(t, p) { t.peak.flash = 0; Boss.reset(t, p); },
        onUpdate(t, p, h, input) {
            if (!t.boss.active && !t.boss.defeated && p.x < triggerX) teleport(t, p, h);
            else Boss.update(t, p, h, input);
        },
        drawBackground: (c, g) => root.FrozenPeakArt.background(c, g),
        drawBack: (c, g) => root.FrostfallArt.back(c, g),
        drawTerrain: (c, g) => root.FrozenPeakArt.terrain(c, g),
        drawLoops: (c, g) => root.FrozenPeakArt.loops(c, g),
        drawPlatform: (c, p, g) => root.FrozenPeakArt.platform(c, p, g),
        drawFront: (c, g) => root.FrostfallArt.front(c, g),
        drawBoss: (c, b, g) => root.FrostfallArt.boss(c, b, g),
        drawForeground: (c, g) => root.FrostfallArt.foreground(c, g),
        drawHUD: (c, g) => root.FrostfallArt.hud(c, g),
    });
})(typeof window !== 'undefined' ? window : globalThis);

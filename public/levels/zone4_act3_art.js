/** Flat Genesis city: scorched flyovers, turquoise glass, rainbow water gardens. */
(function (root) {
    'use strict';
    const mod = (n, d) => ((n % d) + d) % d, TAU = Math.PI * 2;
    const rainbow = ['#ff718d', '#ffb253', '#ffe58c', '#a2ed7d', '#65ded6', '#819fed', '#bc98f0'];
    const palettes = [['#405797', '#cb7998', '#ffe1ae'], ['#426eab', '#ee9a95', '#ffefb7'],
        ['#273e77', '#9e6d9b', '#ffb98e'], ['#256eaf', '#89d9e1', '#e6ffd1']];
    const caches = new WeakMap();
    let sheet, loaded = false;
    if (typeof root.Image === 'function') {
        sheet = new root.Image(); sheet.onload = () => { loaded = true; }; sheet.onerror = () => { loaded = false; };
        sheet.src = 'assets/cinder_rival.png';
    }
    function rect(c, color, x, y, w, h) {
        c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
    }
    function poly(c, points, color) {
        c.fillStyle = color; c.beginPath(); c.moveTo(...points[0]);
        for (let i = 1; i < points.length; i++) c.lineTo(...points[i]); c.closePath(); c.fill();
    }
    function flame(c, x, bottom, height, tick, scale = 1) {
        const flick = mod(Math.floor(tick / 5) + Math.floor(x / 7), 4) * 3;
        const h = height - flick;
        poly(c, [[x - 16 * scale, bottom], [x - 21 * scale, bottom - h * .38], [x - 8 * scale, bottom - h * .65],
            [x - 5 * scale, bottom - h], [x + 8 * scale, bottom - h * .72], [x + 6 * scale, bottom - h * .3],
            [x + 18 * scale, bottom - h * .48], [x + 16 * scale, bottom]], '#f4593c');
        poly(c, [[x - 10 * scale, bottom], [x - 13 * scale, bottom - h * .25], [x + 2 * scale, bottom - h * .68],
            [x + 5 * scale, bottom - h * .25], [x + 12 * scale, bottom]], '#ffb843');
        rect(c, '#fff0b0', x - 5 * scale, bottom - h * .2, 10 * scale, h * .2);
    }
    function building(c, x, base, w, h, i, distant) {
        const y = base - h, broken = i % 3 === 0;
        poly(c, [[x, base], [x, y], [x + w * .35, y], [x + w * .4, y + (broken ? 30 : 0)],
            [x + w * .68, y + (broken ? 15 : 0)], [x + w, y + (broken ? 26 : 0)], [x + w, base]], distant ? '#4c5284' : '#447b9b');
        rect(c, distant ? '#74658e' : '#d5e6d7', x + 3, y + 33, 6, h - 33);
        for (let yy = y + 42, row = 0; yy < base - 12; yy += 26, row++) for (let xx = x + 17, col = 0; xx < x + w - 12; xx += 20, col++) {
            const burning = broken && mod(row + col, 4) === 0;
            rect(c, burning ? '#ff9555' : distant ? '#b09aa7' : '#81ddd9', xx, yy, 12, 15);
            rect(c, burning ? '#ffe3a1' : '#def5de', xx + 1, yy + 1, 10, 3);
        }
        if (!broken) {
            rect(c, '#e9f5d9', x - 5, y + 17, w + 10, 7);
            for (let k = 0; k < 7; k++) rect(c, rainbow[k], x + k * w / 7, y + 25, w / 7, 5);
        }
    }
    function cache(c) {
        if (caches.has(c)) return caches.get(c);
        const layers = [];
        if (root.document?.createElement) for (let layer = 0; layer < 2; layer++) {
            const canvas = root.document.createElement('canvas'); canvas.width = 1024; canvas.height = 512;
            const d = canvas.getContext('2d');
            for (let i = 0; i < 8; i++) building(d, i * 132, 490, 85 + mod(i * 13, 25), 160 + mod(i * 61 + layer * 71, 230), i, !layer);
            layers.push(canvas);
        }
        caches.set(c, layers); return layers;
    }
    function road(c, s, g, main) {
        const lo = Math.max(s.x0, g.view.x0), hi = Math.min(s.x1, g.view.x1);
        if (hi <= lo) return;
        const depth = main ? Math.max(250, g.view.y1 - s.f(lo) + 10) : s.thickness || 40;
        const points = [];
        for (let x = lo; x < hi; x += 10) points.push([x, s.f(x)]); points.push([hi, s.f(hi)]);
        poly(c, points.concat(points.map(([x, y]) => [x, y + depth]).reverse()), main ? '#2d405f' : '#668799');
        for (let x = lo; x < hi; x += 10) {
            const y = s.f(x), w = Math.min(10, hi - x);
            rect(c, '#fff1b8', x, y, w, 4); rect(c, '#4ee1c8', x, y + 4, w, 6);
            rect(c, '#254b72', x, y + 10, w, 6); rect(c, '#9bb8b6', x, y + 16, w, 10);
        }
        for (let x = Math.ceil(lo / 64) * 64; x < hi - 30; x += 64) {
            const y = s.f(x);
            rect(c, '#1e304c', x, y + 33, 48, 6); rect(c, '#507692', x + 2, y + 34, 40, 2);
            if (main) for (let row = 68; row < Math.min(260, depth); row += 40) {
                rect(c, '#485d77', x, y + row, 60, 2); rect(c, '#192d49', x + 28, y + row + 2, 2, 32);
            }
        }
    }
    function sprite(c, name, x, y, facing, alpha = 1) {
        const f = root.CinderRivalData?.[name]?.atlasRect;
        c.save(); c.translate(Math.round(x), Math.round(y)); c.scale(facing, 1); c.globalAlpha *= alpha;
        if (loaded && f && sheet.naturalWidth) {
            c.imageSmoothingEnabled = false;
            c.drawImage(sheet, f.x, f.y, f.w, f.h, -f.w * .625, -f.h * 1.25, f.w * 1.25, f.h * 1.25);
        } else {
            // Readable silhouette during delayed/failed assets, with identical foot anchor.
            poly(c, [[-19,-15],[-15,-37],[-24,-39],[-7,-47],[9,-42],[18,-30],[13,-14]], '#303d59');
            rect(c, '#f7d28c', 7, -34, 10, 4); rect(c, '#78cfde', -11, -25, 18, 12);
            rect(c, '#d5e3eb', -18, -7, 16, 6); rect(c, '#d5e3eb', 4, -7, 16, 6);
        }
        c.restore();
    }
    function target(c, b) {
        const x = Math.round(b.aimX), y = Math.round(b.aimY), size = b.locked ? 24 : 32;
        c.strokeStyle = b.locked ? '#ff604e' : '#ffe2a1'; c.lineWidth = 3;
        for (const dx of [-1, 1]) for (const dy of [-1, 1]) {
            c.beginPath(); c.moveTo(x + dx * size, y + dy * (size - 10));
            c.lineTo(x + dx * size, y + dy * size); c.lineTo(x + dx * (size - 10), y + dy * size); c.stroke();
        }
        rect(c, '#fff6df', x - 3, y - 3, 6, 6);
    }
    root.CinderRivalArt = {
        drawBackground(c, g) {
            const colors = root.SonicEngine.skyColors(palettes, g.player.x / g.terrain.endX, g.terrain.clock, g.terrain.timeEra);
            for (let i = 0; i < 3; i++) rect(c, colors[i], 0, i * g.H / 3, g.W, g.H / 3 + 1);
            rect(c, '#ffe9ab', g.W * .73, g.H * .16, 58, 48);
            rect(c, '#fff3ca', g.W * .73 - 7, g.H * .16 + 9, 72, 30);
            for (let i = 0; i < 5; i++) {
                const x = mod(i * 291 - g.camX * .035, g.W + 250) - 125, y = g.H * .12 + i % 3 * 45;
                rect(c, '#685f86', x, y, 132, 17); rect(c, '#83708d', x + 17, y - 12, 89, 17);
            }
            cache(c).forEach((layer, i) => {
                const offset = mod(g.camX * (.09 + i * .12), 1024), y = g.H - 420 + i * 48 - g.camY * .06;
                c.globalAlpha = i ? .85 : .7;
                for (let x = -offset; x < g.W; x += 1024) c.drawImage(layer, Math.round(x), Math.round(y));
            }); c.globalAlpha = 1;
            rect(c, '#468da7', 0, g.H - 48, g.W, 48);
            for (let i = 0; i < 12; i++) rect(c, '#9ce5d6', mod(i * 139 - g.camX * .1, g.W), g.H - 39 + i % 4 * 9, 60, 2);
        },
        drawBack(c, g) {
            const z = g.terrain.z4a3, tick = g.terrain.clock;
            for (let x = Math.floor(g.view.x0 / 540) * 540; x < Math.min(9200, g.view.x1 + 100); x += 540) {
                const base = z.main.f(Math.max(0, x)), i = Math.floor(x / 540);
                building(c, x + 90, base, 155, 230 + mod(i * 37, 100), i, false);
                if (i % 3 === 0) for (let k = 0; k < 4; k++) flame(c, x + 110 + k * 32, base - 226, 75 + k % 2 * 20, tick, 1);
                rect(c, '#57768b', x + 330, base - 108, 6, 108);
                rect(c, '#e1f5df', x + 290, base - 110, 94, 29);
                rect(c, '#277da1', x + 294, base - 106, 86, 21);
                c.fillStyle = '#eaffcf'; c.font = 'bold 11px monospace'; c.fillText('EXIT >>>', x + 300, base - 91);
            }
            for (const s of [...z.roofs, ...z.middle, z.treasury]) for (let x = Math.ceil(Math.max(s.x0 + 30, g.view.x0) / 180) * 180; x < Math.min(s.x1, g.view.x1); x += 180) {
                const top = s.f(x) + 22, h = Math.max(0, z.main.f(x) - top);
                rect(c, '#2e526a', x - 15, top, 30, h); rect(c, '#a5d8cd', x - 11, top, 8, h);
                rect(c, '#d3eee0', x - 25, top, 50, 8);
            }
            if (g.view.x1 > 9300) {
                for (let x = 9320; x < 10600; x += 240) {
                    if (x + 180 < g.view.x0 || x > g.view.x1) continue;
                    rect(c, '#e5f4dd', x, 385, 150, 14); rect(c, '#d1ece1', x + 5, 399, 10, 161);
                    rect(c, '#4f8a99', x + 135, 399, 10, 161);
                    for (let k = 0; k < 7; k++) rect(c, rainbow[k], x + 14 + k * 18, 402, 16, 60);
                    rect(c, '#3c9f9c', x + 22, 487, 102, 58); rect(c, '#79e3d0', x + 25, 491, 96, 8);
                    for (let k = 0; k < 4; k++) rect(c, '#d3ffde', x + 32 + k * 23, 512 + mod(tick + k * 17, 20), 10, 2);
                }
            }
        },
        drawTerrain(c, g) { for (const s of g.terrain.floors) road(c, s, g, s === g.terrain.z4a3.main); },
        drawLoops(c, g) { root.PrismGaleArt?.drawLoops(c, g); },
        drawFront(c, g) {
            for (const zone of g.terrain.fireZones) {
                if (zone.x1 < g.view.x0 || zone.x0 > g.view.x1) continue;
                for (let x = zone.x0 + 8; x < zone.x1; x += 16) {
                    const b = g.terrain.fireBounds(zone, x); flame(c, x, b.bottom, zone.height, g.terrain.clock, .6);
                }
                rect(c, '#ffe185', zone.x0 - 35, zone.surface.f(zone.x0 - 35) - 6, 24, 4);
            }
            const b = g.terrain.boss;
            if (b.active && !b.defeated && b.phase === 'arena') for (const x of [b.left, b.right]) {
                rect(c, '#258bad', x - 5, 310, 10, 250);
                for (let y = 315; y < 560; y += 20) rect(c, '#d7fff3', x - 2, y, 4, 10);
            }
            // Aim marks must remain visible over elevated route artwork.
            if (b.state === 'homingWarn') target(c, b);
        },
        drawBoss(c, b) {
            if (!b.active) return;
            const fast = b.state === 'boost' || b.state === 'homing';
            const name = b.defeated || b.state === 'hurt' ? 'hurt' : b.state === 'homing' ? 'ball' + Math.floor(b.age / 3) % 3
                : b.state === 'boost' ? 'dash' + Math.floor(b.age / 3) % 3
                : b.state === 'open' ? 'brake' : b.state === 'boostWarn' || b.state === 'homingWarn' ? 'ready'
                : b.phase === 'race' ? 'run' + Math.floor(b.age / 4) % 6 : 'idle';
            for (const q of b.trail) sprite(c, name, q.x, q.y, q.facing, q.life / 30);
            if (b.state === 'open') {
                rect(c, '#76f1dd', b.x - 25, b.y + 1, 50, 3);
                for (let i = 0; i < 3; i++) rect(c, '#efffdd', b.x - 13 + i * 12, b.y - 53 - mod(b.age + i * 9, 25), 4, 8);
            }
            if (fast) flame(c, b.x - b.facing * 20, b.y - 9, 34, b.age, .7);
            sprite(c, name, b.x, b.y, b.facing, b.flashTimer && Math.floor(b.flashTimer / 3) % 2 ? .45 : 1);
            if (b.state === 'boostWarn') {
                c.fillStyle = '#ffe297'; c.font = 'bold 18px monospace'; c.fillText('!!', b.x - 10, b.y - 68);
                for (let i = 0; i < 3; i++) rect(c, '#ffbb63', b.x + b.facing * (35 + i * 20), b.y - 4, 12, 3);
            }
        },
        drawHUD(c, g) {
            const b = g.terrain.boss, width = Math.min(g.W - 28, 570), left = (g.W - width) / 2;
            rect(c, '#243b5a', left, g.H - 57, width, 43);
            rect(c, b.state === 'homingWarn' ? '#ff795c' : '#78e7cd', left, g.H - 57, width, 3);
            c.fillStyle = '#f4f7dc'; c.font = 'bold 11px monospace'; c.textAlign = 'center';
            c.fillText(root.CinderRivalBoss.hint(b), g.W / 2, g.H - 39);
            if (b.phase === 'arena') for (let i = 0; i < b.maxHP; i++)
                rect(c, i < b.hp ? '#ffb458' : '#53687b', g.W / 2 - 92 + i * 24, g.H - 29, 19, 7);
            else {
                rect(c, '#49657a', left + 14, g.H - 29, width - 28, 6);
                rect(c, '#75e5c6', left + 14, g.H - 29, (width - 28) * Math.min(1, g.player.x / 9450), 6);
                if (b.active) rect(c, '#ff9672', left + 12 + (width - 28) * Math.max(0, b.x / 9450), g.H - 31, 5, 10);
            }
            c.textAlign = 'left';
        },
    };
})(typeof window !== 'undefined' ? window : globalThis);

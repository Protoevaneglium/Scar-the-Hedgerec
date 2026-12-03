/** Original canvas architecture and fire art. No reference screenshots or extracted Sega assets. */
(function (root) {
    'use strict';
    const TAU = Math.PI * 2, mod = (n, d) => ((n % d) + d) % d;
    const palettes = [['#260f25', '#af3025', '#ffc15b'], ['#361023', '#d14b24', '#ffca66'],
        ['#120e21', '#70202e', '#ed823c'], ['#29203c', '#aa392e', '#ffd179']];
    const caches = new WeakMap();
    function poly(c, p, color) {
        c.fillStyle = color; c.beginPath(); c.moveTo(...p[0]);
        for (let i = 1; i < p.length; i++) c.lineTo(...p[i]); c.closePath(); c.fill();
    }
    function line(c, p, color, w = 2) {
        c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(...p[0]);
        for (let i = 1; i < p.length; i++) c.lineTo(...p[i]); c.stroke();
    }
    function canvas(w, h) {
        if (!root.document?.createElement) return null;
        const a = root.document.createElement('canvas'); a.width = w; a.height = h; return a;
    }
    function tower(c, x, y, w, h, layer, seed) {
        const face = ['#331c2b', '#3e2932', '#44353b'][layer];
        poly(c, [[x, y], [x + w * .36, y - 11], [x + w * .53, y + 12], [x + w * .72, y - 4],
            [x + w, y + 8], [x + w, y + h], [x, y + h]], face);
        poly(c, [[x + w, y + 8], [x + w + 17, y - 3], [x + w + 17, y + h], [x + w, y + h]], '#241d29');
        c.fillStyle = '#8c4b3d'; c.fillRect(x, y + 18, 3, h - 18);
        for (let col = 8; col < w - 5; col += 12) {
            c.fillStyle = '#60404a'; c.fillRect(x + col - 3, y + 17, 2, h - 17);
            for (let row = 23; row < h - 4; row += 18) {
                const n = mod(seed + col * 11 + row * 7, 17);
                c.fillStyle = n < 3 ? '#ffad44' : n < 6 ? '#9e4733' : '#201c28';
                c.fillRect(x + col, y + row, 6, 10);
            }
        }
        line(c, [[x + w * .65, y + 14], [x + w * .45, y + h * .32], [x + w * .63, y + h * .48]], '#171824', 4);
        for (let i = 0; i < 3; i++) line(c, [[x + 10 + i * 13, y + 3], [x + 6 + i * 13, y - 19 - i * 5]], '#40313d', 2);
    }
    function flame(c, x, y, w, h, phase, decorative) {
        for (let i = 0; i < 4; i++) {
            const xx = x + i * w / 4, wave = Math.sin(phase + i * 1.7);
            poly(c, [[xx, y], [xx - w * .08, y - h * .32], [xx + w * .12, y - h * (.74 + wave * .12)],
                [xx + w * .16, y - h], [xx + w * .27, y - h * .48], [xx + w * .34, y]], decorative ? '#dc542b' : '#ff6727');
            poly(c, [[xx + w * .04, y], [xx + w * .15, y - h * .62], [xx + w * .29, y]], decorative ? '#ffab43' : '#ffce54');
            if (!decorative) poly(c, [[xx + w * .1, y], [xx + w * .17, y - h * .32], [xx + w * .24, y]], '#fff3aa');
        }
    }
    function cache(c) {
        if (caches.has(c)) return caches.get(c);
        const data = { skyline: [], asphalt: null, flames: null, buildings: null };
        for (let layer = 0; layer < 3; layer++) {
            const scale = [.67, .85, 1][layer];
            const a = canvas(Math.ceil(2048 * scale), Math.ceil(640 * scale)); if (!a) break;
            const d = a.getContext('2d'); d.scale(scale, scale);
            for (let x = 0, i = 0; x < 2048; i++) {
                const w = 62 + mod(i * 47 + layer * 29, 90), h = 150 + mod(i * 97 + layer * 71, 350);
                tower(d, x, 640 - h, w, h, layer, i * 17 + layer * 23); x += w + 24;
            }
            data.skyline.push(a);
        }
        const texture = canvas(128, 128);
        if (texture && c.createPattern) {
            const d = texture.getContext('2d'); d.fillStyle = '#3b3b43'; d.fillRect(0, 0, 128, 128);
            for (let i = 0; i < 140; i++) {
                d.fillStyle = ['#45464d', '#31323b', '#515158'][i % 3];
                d.fillRect(mod(i * 53, 128), mod(i * 79, 128), 2 + i % 4, 1 + i % 3);
            }
            line(d, [[0, 22], [27, 32], [40, 55], [65, 49], [82, 76], [128, 87]], '#252631', 3);
            line(d, [[40, 55], [31, 83], [43, 109], [38, 128]], '#292a33', 2);
            data.asphalt = c.createPattern(texture, 'repeat');
        }
        const a = canvas(512, 128);
        if (a) {
            for (let i = 0; i < 8; i++) {
                flame(a.getContext('2d'), i * 64 + 5, 48, 46, 48, i * TAU / 8, false);
                flame(a.getContext('2d'), i * 64 + 5, 128, 46, 80, i * TAU / 8, true);
            }
            data.flames = a;
        }
        const buildings = canvas(600, 400);
        if (buildings) {
            for (let i = 0; i < 3; i++) tower(buildings.getContext('2d'), i * 200 + 10, 30, 150, 350, 2, i * 11);
            data.buildings = buildings;
        }
        caches.set(c, data); return data;
    }
    function decorativeFlame(c, data, x, y, w, h, phase) {
        if (data.flames) c.drawImage(data.flames, mod(Math.floor(phase), 8) * 64, 48, 64, 80, x, y - h, w, h);
        else flame(c, x, y, w, h, phase, true);
    }
    function road(c, s, g, main) {
        const x0 = Math.max(s.x0, g.view.x0), x1 = Math.min(s.x1, g.view.x1); if (x1 <= x0) return;
        const pts = []; for (let x = x0; x < x1; x += 12) pts.push([x, s.f(x)]); pts.push([x1, s.f(x1)]);
        const depth = main ? 460 : s.thickness || 66;
        const bottom = pts.map(p => [p[0], p[1] + depth]).reverse();
        const face = pts.concat(bottom), data = cache(c);
        poly(c, face, '#3b3b43');
        if (data.asphalt) {
            c.save(); c.beginPath(); c.moveTo(...face[0]); for (const p of face.slice(1)) c.lineTo(...p); c.closePath(); c.clip();
            c.fillStyle = data.asphalt; c.fillRect(x0, g.view.y0, x1 - x0, g.view.y1 - g.view.y0); c.restore();
        }
        line(c, pts.map(p => [p[0] + 14, p[1] - 12]), '#887c79', 3);
        line(c, pts.map(p => [p[0], p[1] + 16]), '#161e2b', 12);
        line(c, pts.map(p => [p[0], p[1] + 6]), '#747781', 9);
        line(c, pts, '#e4d5bd', 4);
        for (let x = Math.ceil(x0 / 92) * 92; x < x1; x += 92) {
            const y = s.f(x);
            line(c, [[x, y + 23], [x + 24, y + 23]], '#c29243', 3);
            line(c, [[x + 37, y + 4], [x + 44, y + 14], [x + 39, y + 28], [x + 58, y + 40]], '#202630', 2);
            if (!main) { c.fillStyle = '#afb4b8'; c.fillRect(x + 4, y + 40, 4, 4); }
        }
        if (!main) line(c, bottom, '#b0774e', 3);
    }
    const Art = {
        skyColors: (progress, clock, era) => root.SonicEngine.skyColors(palettes, progress, clock, era),
        drawBackground(c, g) {
            const t = g.terrain.clock, W = g.W, H = g.H, data = cache(c);
            const grad = c.createLinearGradient(0, 0, 0, H);
            Art.skyColors(g.player.x / g.terrain.endX, t, g.terrain.timeEra).forEach((color, i) => grad.addColorStop([0, .55, 1][i], color));
            c.fillStyle = grad; c.fillRect(0, 0, W, H);
            const halo = c.createRadialGradient(W * .66, H * .65, 10, W * .66, H * .65, H * .65);
            halo.addColorStop(0, '#ffd06b'); halo.addColorStop(.35, 'rgba(255,112,35,.35)'); halo.addColorStop(1, 'rgba(255,90,25,0)');
            c.fillStyle = halo; c.fillRect(0, 0, W, H);
            for (let layer = 0; layer < data.skyline.length; layer++) {
                const speed = [.055, .13, .23][layer], scale = [.67, .85, 1][layer];
                const span = data.skyline[layer].width, offset = mod(-g.camX * speed, span);
                const y = H * (.92 + layer * .03) - 640 * scale - g.camY * (.025 + layer * .018);
                for (let x = offset - span; x < W; x += span) {
                    const left = Math.max(0, x), right = Math.min(W, x + span), width = right - left;
                    if (width > 0) c.drawImage(data.skyline[layer], left - x, 0, width, data.skyline[layer].height, left, y, width, data.skyline[layer].height);
                }
            }
            // Constant-size smoke field: drift is derived from gameplay time.
            for (let i = 0; i < 26; i++) {
                const x = mod(i * 173 - g.camX * .19 + t * .13, W + 260) - 130;
                const y = H * .82 - mod(i * 97 + t * .37, H + 140);
                c.fillStyle = i % 2 ? 'rgba(28,25,37,.2)' : 'rgba(54,33,41,.22)';
                c.beginPath(); c.ellipse(x, y, 70 + i % 4 * 18, 27 + i % 3 * 14, -.3, 0, TAU); c.fill();
            }
            for (let i = 0; i < 17; i++) {
                const x = mod(i * 131 - g.camX * .25, W + 170) - 85, y = H * .91 - g.camY * .045;
                decorativeFlame(c, data, x, y, 52 + i % 3 * 22, 55 + i % 4 * 20, t * .15 + i);
            }
            c.fillStyle = 'rgba(255,126,44,.12)'; c.fillRect(0, H * .86, W, H * .14);
        },
        drawBack(c, g) {
            const z = g.terrain.z4a1, v = g.view, t = g.terrain.clock, data = cache(c);
            for (const s of [...z.roads, ...z.middle, z.treasury]) {
                for (let x = Math.ceil(Math.max(v.x0 - 150, s.x0) / 320) * 320; x < Math.min(s.x1, v.x1 + 100); x += 320) {
                    const top = s.f(x) + 32, bottom = z.main.f(x) + 90; if (bottom < top) continue;
                    poly(c, [[x - 28, top], [x + 24, top - 10], [x + 34, bottom], [x - 34, bottom]], '#34313b');
                    c.fillStyle = '#64565b'; c.fillRect(x - 24, top, 8, bottom - top);
                    line(c, [[x + 35, top + 20], [x + 132, bottom - 35]], '#553b3d', 8);
                    line(c, [[x - 31, top + 17], [x + 25, top + 17]], '#bd7850', 4);
                }
            }
            for (let x = Math.floor(v.x0 / 520) * 520; x < v.x1 + 180; x += 520) {
                const y = z.main.f(Math.max(0, Math.min(16000, x))), n = Math.floor(x / 520);
                if (data.buildings) c.drawImage(data.buildings, mod(n, 3) * 200, 0, 200, 400, x + 45, y - 300, 200, 400);
                else tower(c, x + 55, y - 270, 150, 350, 2, n * 11);
                // Building fires remain behind the collision plane.
                decorativeFlame(c, data, x + 70, y - 130, 100, 70 + mod(n, 3) * 12, t * .15 + n);
                line(c, [[x + 237, y + 20], [x + 237, y - 93], [x + 265, y - 106]], '#292c36', 6);
                c.fillStyle = '#ffce75'; c.fillRect(x + 260, y - 108, 17, 5);
            }
            // Damaged lobby: frame behind real ceiling, open entrance and exit.
            if (v.x1 > 5870 && v.x0 < 6380) {
                c.fillStyle = '#211e2b'; c.fillRect(5900, 390, 420, 150);
                for (const x of [5920, 6288]) { c.fillStyle = '#55505b'; c.fillRect(x, 398, 16, 142); }
                line(c, [[5900, 390], [6320, 390]], '#b5a99b', 5);
                c.fillStyle = '#f0b36f'; c.font = '12px monospace'; c.fillText('TRANSIT / EXIT →', 6010, 422);
            }
        },
        drawTerrain(c, g) {
            const main = g.terrain.z4a1.main;
            road(c, main, g, true); for (const s of g.terrain.floors) if (s !== main) road(c, s, g, false);
        },
        drawLoops(c, g) {
            for (const l of g.terrain.loops) {
                if (l.cx + l.r < g.view.x0 || l.cx - l.r > g.view.x1) continue;
                for (const [dx, dy, w, color] of [[14, -12, 32, '#80665b'], [0, 0, 30, '#393943'], [0, 0, 23, '#7e8188'], [0, 0, 16, '#252936'], [0, 0, 3, '#f2d7ac']]) {
                    c.beginPath(); c.arc(l.cx + dx, l.cy + dy, l.r, 0, TAU); c.strokeStyle = color; c.lineWidth = w; c.stroke();
                }
                for (let i = 0; i < 24; i++) {
                    const a = i * TAU / 24, x = l.cx + Math.cos(a) * l.r, y = l.cy + Math.sin(a) * l.r;
                    c.fillStyle = i % 3 ? '#c5a278' : '#ffad42'; c.fillRect(x - 2, y - 2, 4, 4);
                }
            }
        },
        drawPlatform(c, p, g) {
            if (p.x + p.w < g.view.x0 || p.x - p.w > g.view.x1 || p.y < g.view.y0 - 32 || p.y > g.view.y1) return;
            poly(c, [[p.x - p.w / 2, p.y], [p.x - p.w / 2 + 12, p.y - 10], [p.x + p.w / 2 + 12, p.y - 10], [p.x + p.w / 2, p.y]], '#a9a4a0');
            c.fillStyle = '#3b3e49'; c.fillRect(p.x - p.w / 2, p.y, p.w, 22);
            line(c, [[p.x - p.w / 2, p.y], [p.x + p.w / 2, p.y]], '#ffdb91', 3);
            for (let x = p.x - p.w / 2 + 6; x < p.x + p.w / 2 - 8; x += 18) poly(c, [[x, p.y + 5], [x + 8, p.y + 5], [x + 3, p.y + 16], [x - 5, p.y + 16]], '#d49845');
        },
        drawFront(c, g) {
            const data = cache(c), clock = g.terrain.clock;
            for (const zone of g.terrain.fireZones) {
                const x0 = Math.max(zone.x0, g.view.x0), x1 = Math.min(zone.x1, g.view.x1); if (x1 <= x0) continue;
                const top = [], bottom = [];
                for (let x = x0; x < x1; x += 8) { const b = g.terrain.fireBounds(zone, x); top.push([x, b.top]); bottom.push([x, b.bottom]); }
                const end = g.terrain.fireBounds(zone, x1); top.push([x1, end.top]); bottom.push([x1, end.bottom]);
                poly(c, top.concat(bottom.slice().reverse()), 'rgba(255,157,38,.23)');
                // Atlas is clipped to exactly the registered horizontal bounds.
                c.save(); c.beginPath(); c.moveTo(...top[0]); for (const p of top.slice(1).concat(bottom.slice().reverse())) c.lineTo(...p); c.closePath(); c.clip();
                for (let x = Math.floor(x0 / 40) * 40; x < x1; x += 40) {
                    const b = g.terrain.fireBounds(zone, x + 20), f = Math.floor(clock * .18 + x / 40) % 8;
                    if (data.flames) c.drawImage(data.flames, f * 64, 0, 64, 48, x, b.top, 40, zone.height);
                    else flame(c, x, b.bottom, 40, zone.height, clock * .18, false);
                }
                c.restore();
                line(c, bottom, '#ffef96', 3);
                // A striped base and glowing top define the hazardous volume.
                line(c, top, 'rgba(255,205,84,.65)', 1);
                for (let x = Math.ceil(x0 / 24) * 24; x < x1 - 8; x += 24) { const b = g.terrain.fireBounds(zone, x); line(c, [[x, b.bottom + 5], [x + 7, b.bottom + 11]], '#ffc857', 3); }
                if (g.showDebug) { line(c, top.concat(bottom.slice().reverse(), [top[0]]), '#00ffff', 1); }
            }
            // Wayfinding is scenery, always on safe ground before a crossing.
            for (const x of [760, 2660, 6400, 9840, 11180, 13640]) {
                if (x < g.view.x0 - 80 || x > g.view.x1) continue;
                const y = g.terrain.z4a1.main.f(x);
                c.fillStyle = '#46414a'; c.fillRect(x, y - 64, 5, 64);
                c.fillStyle = '#281f2c'; c.fillRect(x - 30, y - 83, 84, 30);
                line(c, [[x - 30, y - 83], [x + 54, y - 83]], '#ffcc73', 2);
                c.fillStyle = '#ffe8ac'; c.font = '11px monospace'; c.fillText('FIRE  →', x - 23, y - 63);
            }
        },
        drawForeground(c, g) {
            const t = g.terrain.clock;
            for (let i = 0; i < 52; i++) {
                const x = g.camX + mod(i * 163 + t * (.3 + i % 3 * .07), g.W + 80) - 40;
                const y = g.camY + mod(i * 83 - t * (.4 + i % 4 * .08), g.H + 80) - 40;
                c.fillStyle = i % 4 ? 'rgba(252,163,75,.65)' : 'rgba(197,185,179,.5)';
                c.fillRect(x, y, i % 3 === 0 ? 3 : 2, i % 3 === 0 ? 2 : 1);
            }
        },
        drawHUD(c, g) {
            if (g.titleCard?.timer > 0 || g.actClear || g.player.gameOver) return;
            if (g.stageTime < 11) {
                c.fillStyle = 'rgba(24,20,33,.9)'; c.fillRect(g.W / 2 - 228, g.H - 67, 456, 26);
                c.fillStyle = '#ffe6ad'; c.font = '12px monospace'; c.textAlign = 'center';
                c.fillText('Cross fire quickly • Cool down on clear pavement', g.W / 2, g.H - 50); c.textAlign = 'start';
            }
        },
    };
    root.CinderCityArt = Art;
    if (typeof module !== 'undefined' && module.exports) module.exports = Art;
})(typeof window !== 'undefined' ? window : globalThis);

/** Original flat pixel architecture and storm art. No projected/cel sprite models. */
(function (root) {
    'use strict';
    const TAU = Math.PI * 2, mod = (n, d) => ((n % d) + d) % d;
    const rainbow = ['#ee568c', '#ffac54', '#ffe46c', '#83ed68', '#55e1e5', '#7293f2', '#b181ed'];
    const palettes = [['#246dc7', '#6ad9ed', '#ddfff3'], ['#587cdd', '#b8baf1', '#fff0bb'],
        ['#455eae', '#b29bda', '#ffd7b2'], ['#167ccd', '#65e1e5', '#eaffd1']];
    const caches = new WeakMap();
    function rect(c, color, x, y, w, h) {
        c.fillStyle = color; c.fillRect(Math.round(x), Math.round(y), Math.ceil(w), Math.ceil(h));
    }
    function poly(c, points, color) {
        c.fillStyle = color; c.beginPath(); c.moveTo(...points[0]);
        for (let i = 1; i < points.length; i++) c.lineTo(...points[i]); c.closePath(); c.fill();
    }
    function dome(c, x, y, w, h, color) {
        for (let row = 0; row < h; row += 4) {
            const half = Math.sqrt(Math.max(0, 1 - (1 - row / h) ** 2)) * w / 2;
            rect(c, color, x + w / 2 - half, y + row, half * 2, 4);
        }
    }
    function plant(c, x, y, size = 1) {
        rect(c, '#3b826a', x - 3, y - 34 * size, 6, 34 * size);
        for (const [dx, dy, w, h] of [[-22, -37, 26, 9], [-8, -46, 29, 9], [-26, -25, 20, 9], [4, -32, 23, 8]])
            rect(c, '#3bb96f', x + dx * size, y + dy * size, w * size, h * size);
        rect(c, '#9bee68', x - 18 * size, y - 38 * size, 18 * size, 4 * size);
        rect(c, '#d7ff9a', x - 4, y - 46 * size, 13 * size, 3);
    }
    function tower(c, x, bottom, w, h, seed) {
        const y = bottom - h;
        dome(c, x, y - 32, w, 40, '#e3fff7');
        dome(c, x + 7, y - 28, w - 14, 34, '#72e2e2');
        rect(c, '#cee8f4', x, y + 4, w, h - 4);
        rect(c, '#f3fff8', x + 4, y + 4, 7, h - 4);
        for (let row = y + 15, j = 0; row < bottom - 10; row += 26, j++) {
            rect(c, '#377fc6', x + 15, row, w - 27, 16);
            rect(c, '#71dbe5', x + 17, row, w - 31, 7);
            rect(c, '#b6fff1', x + 21, row + 2, 8, 3);
            rect(c, rainbow[mod(seed + j, 7)], x + w - 9, row, 5, 16);
            for (let col = x + 35; col < x + w - 16; col += 24) rect(c, '#d9faf4', col, row, 3, 16);
        }
        rect(c, '#3f9b81', x - 7, bottom - 8, w + 14, 8);
        rect(c, '#8cdd67', x - 7, bottom - 12, w + 14, 5);
    }
    function cache(c) {
        if (caches.has(c)) return caches.get(c);
        const layers = [];
        if (root.document?.createElement) for (let layer = 0; layer < 2; layer++) {
            const a = root.document.createElement('canvas'); a.width = 1024; a.height = 512;
            const d = a.getContext('2d'); d.imageSmoothingEnabled = false;
            for (let i = 0; i < 9; i++) {
                const x = i * 120 + 6, h = 100 + mod(i * 73 + layer * 53, 220);
                tower(d, x, 430, 62 + mod(i * 13, 37), h, i + layer);
                if (i % 2) plant(d, x + 20, 430, .9);
            }
            layers.push(a);
        }
        const data = { layers }; caches.set(c, data); return data;
    }
    function road(c, s, g, main) {
        const x0 = Math.max(s.x0, g.view.x0), x1 = Math.min(s.x1, g.view.x1);
        if (x1 <= x0) return;
        const depth = main ? 480 : s.thickness || 48;
        const points = [];
        for (let x = x0; x < x1; x += 8) points.push([x, s.f(x)]);
        points.push([x1, s.f(x1)]);
        poly(c, points.concat(points.map(([x, y]) => [x, y + depth]).reverse()), main ? '#234ca3' : '#b9ddec');
        // Front collision lip follows the actual surface, with no depth offset.
        for (let x = x0; x < x1; x += 8) {
            const y = s.f(x), w = Math.min(8, x1 - x);
            rect(c, '#f4ffe7', x, y, w, 4);
            rect(c, '#64d974', x, y + 4, w, 6);
            rect(c, '#1c8f92', x, y + 10, w, 4);
            rect(c, '#6ecedc', x, y + 14, w, 9);
        }
        for (let x = Math.floor(x0 / 48) * 48; x < x1; x += 48) {
            const y = s.f(Math.max(s.x0, x));
            const col = mod(Math.floor(x / 48), 7);
            rect(c, '#173c85', x, y + 30, 46, Math.min(depth - 30, 72));
            rect(c, col % 2 ? '#2d75bd' : '#318fc0', x + 3, y + 33, 40, 28);
            rect(c, rainbow[col], x + 4, y + 35, 7, 7);
            rect(c, '#76d9de', x + 13, y + 35, 27, 3);
            if (main) for (let row = 112; row < 420; row += 56) {
                rect(c, '#3263ad', x + (row % 112 ? 0 : 12), y + row, 44, 2);
                rect(c, '#173c85', x + 24, y + row + 3, 2, 50);
            }
        }
    }
    function tornado(c, s) {
        const data = cache(c), tick = Math.floor(s.clock / 2);
        if (!root.document?.createElement) { paintTornado(c, s); return; }
        if (!data.fire) {
            const canvas = root.document.createElement('canvas'); canvas.width = 512; canvas.height = 1024;
            data.fire = { canvas, ctx: canvas.getContext('2d'), tick: -1, height: 0 };
        }
        const fire = data.fire;
        // Classic 30 Hz flame animation; world motion/camera still render at
        // every display refresh. One reusable 2 MiB texture, no frame atlas.
        if (fire.tick !== tick || fire.height !== s.height) {
            fire.ctx.clearRect(0, 0, 512, 1024);
            paintTornado(fire.ctx, { x: 256, base: s.height + 90, height: s.height, clock: tick * 2 });
            fire.tick = tick; fire.height = s.height;
        }
        c.drawImage(fire.canvas, Math.round(s.x) - 256, Math.round(s.base) - s.height - 90);
    }
    function paintTornado(c, s) {
        const clock = s.clock, height = s.height;
        c.save(); c.translate(Math.round(s.x), Math.round(s.base));
        // An unbroken incandescent core, ragged flame edges and winding hot
        // ribbons read as fire, rather than horizontal stripes or solid rings.
        for (let y = -height; y < 0; y += 8) {
            const rise = -y / height, width = 68 + rise * 112;
            const sway = Math.round(Math.sin(y / 115 + clock / 24) * (5 + rise * 12) / 4) * 4;
            const rag = 8 + Math.round((Math.sin(y * .19 - clock / 5) + 1) * 6);
            rect(c, '#a52c12', sway - width - rag, y, (width + rag) * 2, 8);
            rect(c, '#ef4612', sway - width, y, width * 2, 8);
            rect(c, '#ff851b', sway - width * .78, y, width * 1.56, 8);
            const twist = Math.sin(y / 65 + clock / 9), hot = sway + twist * width * .48;
            rect(c, '#ffc532', hot - width * .43, y, width * .86, 8);
            rect(c, '#fff18a', hot - 20 - rise * 10, y, 40 + rise * 20, 8);
            rect(c, '#fffbd6', hot - 7, y, 14, 8);
            // A second, narrower spiral crosses in front of the fire column.
            const ribbon = sway - twist * width * .78;
            rect(c, '#ffdb50', ribbon - 8, y, 16, 8);
        }
        // Individual upward-pointing tongues break the funnel silhouette.
        for (let i = 0; i < 38; i++) {
            const y = -mod(i * 83 + clock * 3.6, height - 36) - 12;
            const side = i % 2 ? 1 : -1, width = 68 - y / height * 112;
            const x = side * (width - 12), flick = mod(i * 7 + Math.floor(clock / 4) * 3, 24);
            const tip = 24 + flick;
            poly(c, [[x - 17, y + 16], [x + 17, y + 16], [x + 21, y - 8],
                [x + side * 10, y - 8], [x + side * 10, y - tip],
                [x - side * 4, y - tip + 12], [x - 13, y - 4]], '#ff6b16');
            rect(c, '#ffcf36', x - 7, y - 8, 14, 24);
            rect(c, '#fff4a0', x - 3, y + 2, 6, 14);
        }
        // Flame crown is tied to the same world height as fatal capture.
        for (let i = 0; i < 13; i++) {
            const x = -180 + i * 28, tip = 20 + mod(i * 17 + Math.floor(clock / 5) * 7, 40);
            poly(c, [[x, -height + 12], [x + 28, -height + 12], [x + 24, -height - 16],
                [x + 16, -height - 16], [x + 16, -height - tip], [x + 8, -height - tip + 8],
                [x + 8, -height - 24], [x, -height - 8]], '#ed4e12');
            rect(c, '#ffac24', x + 6, -height - tip + 20, 12, tip - 8);
            rect(c, '#fff2a0', x + 8, -height - 4, 8, 16);
        }
        for (let i = 0; i < 34; i++) {
            const y = -mod(i * 73 + clock * (3 + i % 3), height + 90);
            const radius = 100 - y * .13, x = Math.cos(i * 2.4 + clock / 13) * radius;
            rect(c, i % 3 ? '#ffb72b' : '#fff2a0', x, y, 4 + i % 2 * 4, 8);
            rect(c, '#e84c16', x, y + 8, 4, 10);
        }
        for (let i = 0; i < 8; i++) {
            const y = -mod(i * 113 + clock * 2.7, height - 20);
            const x = Math.cos(i + clock / 16) * (65 - y * .12);
            rect(c, '#803522', x - 9, y, 18, 10);
            rect(c, '#ffc15b', x - 9, y, 18, 3);
        }
        // The approach-side sparks end at the actual outer wind boundary.
        for (let i = 0; i < 10; i++) {
            const y = -30 - i * 84;
            rect(c, '#ffc852', 183 + mod(clock + i * 11, 18), y, 18, 3);
        }
        c.restore();
    }
    const Art = {
        drawBackground(c, g) {
            const W = g.W, H = g.H, t = g.terrain.clock, data = cache(c);
            const colors = root.SonicEngine.skyColors(palettes, g.player.x / 18000, t, g.terrain.timeEra);
            rect(c, colors[0], 0, 0, W, H * .36);
            rect(c, colors[1], 0, H * .36, W, H * .36);
            rect(c, colors[2], 0, H * .72, W, H * .28);
            for (let i = 0; i < 10; i++) {
                const x = mod(i * 151 - g.camX * .055 + t * .015, W + 200) - 100;
                const y = 35 + mod(i * 47, Math.max(80, H * .32));
                rect(c, '#e3fff5', x, y + 12, 84, 12); rect(c, '#f5ffef', x + 14, y, 48, 16);
                rect(c, '#f5ffef', x - 8, y + 18, 104, 6);
            }
            rect(c, '#3da8d5', 0, H * .77, W, H * .23);
            for (let i = 0; i < 9; i++) {
                const y = H * .79 + i * 13;
                for (let j = 0; j < 8; j++) rect(c, i % 2 ? '#89f2e2' : '#61cdda', mod(j * 142 + i * 53 - g.camX * .12 + t * .14, W + 110) - 55, y, 45 + i * 5, 2);
            }
            for (let layer = 0; layer < data.layers.length; layer++) {
                c.globalAlpha = layer ? .88 : .45;
                const factor = layer ? .19 : .09, offset = mod(g.camX * factor, 1024);
                for (let x = -offset - 1024; x < W; x += 1024)
                    c.drawImage(data.layers[layer], Math.round(x), Math.round(H * .81 - 430 - g.camY * .045));
            }
            c.globalAlpha = 1;

        },
        drawBack(c, g) {
            const z = g.terrain.z4a2, v = g.view;
            for (let x = Math.floor(v.x0 / 440) * 440; x < v.x1 + 140; x += 440) {
                const y = z.main.f(Math.max(0, Math.min(18000, x))), n = Math.floor(x / 440);
                if (n % 3 !== 0) tower(c, x + 60, y - 36, 108, 145 + mod(n * 71, 130), n);
                else {
                    dome(c, x + 30, y - 165, 170, 60, '#effff3');
                    rect(c, '#a7e9e3', x + 30, y - 110, 170, 74);
                    rect(c, '#227db6', x + 43, y - 103, 143, 54);
                    rect(c, '#59dcd9', x + 46, y - 99, 137, 20);
                    for (let i = 0; i < 3; i++) {
                        const fx = x + 62 + i * 36 + Math.sin(g.terrain.clock / 80 + i) * 6;
                        rect(c, rainbow[mod(n + i, 7)], fx, y - 81 + i % 2 * 13, 12, 5);
                        rect(c, '#e2fff4', fx + 13, y - 84 + i % 2 * 13, 3, 9);
                    }
                }
                plant(c, x + 234, y, 1.3);
                rect(c, '#c7eaf0', x + 210, y - 12, 52, 12);
                rect(c, '#5bc879', x + 208, y - 16, 56, 5);
                for (let i = 0; i < 4; i++) rect(c, rainbow[mod(n + i, 7)], x + 212 + i * 12, y - 24, 7, 7);
                // Rounded transit sign rendered as stepped pixels.
                rect(c, '#278fa6', x + 308, y - 79, 5, 79);
                rect(c, '#ebfff3', x + 280, y - 96, 70, 25);
                rect(c, '#206cc0', x + 285, y - 92, 60, 17);
                poly(c, [[x + 301, y - 89], [x + 315, y - 89], [x + 315, y - 93], [x + 326, y - 84], [x + 315, y - 75], [x + 315, y - 80], [x + 301, y - 80]], '#e5ff9a');
            }
            for (const s of [...z.roofs, ...z.middle, z.treasury]) {
                for (let x = Math.ceil(Math.max(s.x0 + 30, v.x0 - 80) / 240) * 240; x < Math.min(s.x1, v.x1 + 80); x += 240) {
                    const top = s.f(x) + 28, bottom = z.main.f(x) + 30;
                    rect(c, '#287495', x - 18, top, 36, Math.max(0, bottom - top));
                    rect(c, '#ecfff0', x - 14, top, 22, Math.max(0, bottom - top));
                    rect(c, '#4da9bc', x + 9, top, 5, Math.max(0, bottom - top));
                    rect(c, '#effff0', x - 29, top, 58, 10);
                    // Flat pixel arch brackets stay behind the playable lip.
                    for (let i = 0; i < 4; i++) rect(c, '#b4e5e7', x + 14 + i * 8, top + 12 + i * 9, 8, 12);
                }
            }
            if (v.x1 > 16550 && v.x0 < 16850) {
                rect(c, '#effff1', 16650, 0, 28, 520); rect(c, '#64c6cf', 16750, 0, 28, 520);
                rect(c, '#f4ffe6', 16620, 0, 188, 24);
                for (let i = 0; i < 12; i++) rect(c, i % 2 ? '#a0f9ec' : '#56cfd8', 16680 + i * 6, 24, 6, 496);
                for (let i = 0; i < 7; i++) rect(c, rainbow[i], 16620, 28 + i * 5, 188, 3);
            }
        },
        drawTerrain(c, g) {
            const m = g.terrain.z4a2.main;
            for (const s of g.terrain.floors) road(c, s, g, s === m);
        },
        drawLoops(c, g) {
            for (const l of g.terrain.loops) {
                if (l.cx + l.r < g.view.x0 || l.cx - l.r > g.view.x1) continue;
                for (let i = 0; i < 150; i++) {
                    const a = i * TAU / 150, x = Math.round((l.cx + Math.cos(a) * l.r) / 2) * 2, y = Math.round((l.cy + Math.sin(a) * l.r) / 2) * 2;
                    rect(c, '#173e88', x - 12, y - 12, 24, 24);
                    rect(c, '#61cfdf', x - 8, y - 8, 16, 16);
                    rect(c, '#f1ffe4', x - 2, y - 2, 4, 4);
                    if (i % 10 === 0) rect(c, rainbow[Math.floor(i / 10) % 7], x - 5, y - 5, 10, 10);
                }
            }
        },
        drawPlatform(c, p) {
            rect(c, '#effff3', p.x - p.w / 2, p.y, p.w, 4);
            rect(c, '#66dc83', p.x - p.w / 2, p.y + 4, p.w, 5);
            rect(c, '#287db3', p.x - p.w / 2, p.y + 9, p.w, 12);
            for (let x = p.x - p.w / 2 + 6, i = 0; x < p.x + p.w / 2 - 6; x += 16, i++) rect(c, rainbow[i % 7], x, p.y + 11, 10, 5);
        },
        drawFront(c, g) {
            const s = g.terrain.z4a2.chase;
            // Fire remains visible across elevated roads; the player draws on
            // top so the entire capture ascent can still be followed.
            if (s?.active && !s.escaped && s.x + 250 > g.view.x0 && s.x - 250 < g.view.x1) tornado(c, s);
            const t = g.terrain.clock;
            for (const zone of g.terrain.fireZones) {
                if (zone.x1 < g.view.x0 || zone.x0 > g.view.x1) continue;
                for (let x = zone.x0; x < zone.x1; x += 8) {
                    const b = g.terrain.fireBounds(zone, x), flick = mod(Math.floor(t / 5) + x / 8, 3) * 4;
                    rect(c, '#9e2f63', x, b.top, 8, zone.height);
                    rect(c, '#f56639', x, b.top + flick, 8, zone.height - flick);
                    rect(c, '#ffbd51', x + 2, b.top + 10 + flick, 4, Math.max(4, zone.height - 10 - flick));
                    rect(c, '#fff0a6', x, b.bottom - 7, 8, 7);
                    rect(c, '#602455', x, b.bottom, 7, 5);
                }
                // Yellow chevrons announce the flame crossing ahead.
                rect(c, '#ffe170', zone.x0 - 44, zone.surface.f(zone.x0 - 44) - 6, 24, 4);
            }
            if (!s) return;
            for (const d of s.projectiles) {
                if (d.hit || d.x < g.view.x0 - 60 || d.x > g.view.x1 + 60) continue;
                if (d.age < 0) {
                    const x = d.origin, y = g.terrain.z4a2.main.f(x);
                    rect(c, '#fff2ad', x - 24, y - 5, 48, 4);
                    if (Math.floor(d.age / 6) % 2) {
                        rect(c, '#69255b', x - 14, y - 136, 28, 28);
                        rect(c, '#ffe47d', x - 2, y - 131, 4, 12); rect(c, '#ffe47d', x - 2, y - 115, 4, 4);
                    }
                    continue;
                }
                const floor = g.terrain.z4a2.main.f(Math.max(0, Math.min(18000, d.x)));
                rect(c, '#153e78', d.x - 17, floor - 3, 34, 3);
                if (d.kind === 'fire') {
                    rect(c, '#832e67', d.x - 16, d.y - 16, 32, 32);
                    rect(c, '#f76838', d.x - 12, d.y - 16, 24, 28);
                    rect(c, '#ffd36d', d.x - 8, d.y - 8, 16, 16);
                    rect(c, '#fff4b1', d.x - 4, d.y - 4, 8, 8);
                    for (let i = 0; i < 3; i++) rect(c, '#ffab51', d.x + 18 + i * 9, d.y - 8 + i * 4, 7, 4);
                } else if (d.kind === 'stone') {
                    rect(c, '#294c80', d.x - 16, d.y - 16, 32, 32);
                    rect(c, '#e4eff1', d.x - 14, d.y - 14, 23, 9);
                    rect(c, '#8faec4', d.x - 14, d.y - 3, 28, 14);
                    rect(c, '#537d9d', d.x - 3, d.y - 3, 4, 17);
                    rect(c, '#f3b163', d.x - 16, d.y + 12, 32, 4);
                } else {
                    rect(c, '#224f90', d.x - 22, d.y - 10, 44, 20);
                    rect(c, '#eafff4', d.x - 20, d.y - 9, 40, 3);
                    rect(c, '#6de2d4', d.x - 19, d.y - 4, 38, 11);
                    rect(c, '#f9ed93', d.x + mod(t, 20) - 12, d.y - 2, 12, 4);
                }
            }
        },
        drawForeground(c, g) {
            const s = g.terrain.z4a2.chase;
            if (!s?.active || s.escaped) return;
            for (let i = 0; i < 14; i++) {
                const x = g.camX + mod(i * 137 - s.clock * (2 + i % 3), g.W + 100) - 50;
                const y = g.camY + mod(i * 67, g.H);
                rect(c, i % 3 ? '#ffd65b' : '#ff7930', x, y, 13 + i % 3 * 5, 2);
            }
        },
        drawHUD(c, g) {
            if (g.titleCard?.timer > 0 || g.actClear || g.player.gameOver) return;
            const s = g.terrain.z4a2.chase, w = Math.min(360, g.W - 32), x = (g.W - w) / 2;
            if (g.stageTime < 12) {
                rect(c, '#17365e', g.W / 2 - 205, g.H - 76, 410, 22);
                c.font = '12px monospace'; c.textAlign = 'center'; c.fillStyle = '#efffdc';
                c.fillText('DODGE FIRE & DEBRIS • HITS THROW YOU BACK', g.W / 2, g.H - 61);
            }
            rect(c, '#17365e', x, g.H - 48, w, 32);
            rect(c, '#7ce9d8', x, g.H - 48, w, 2);
            c.font = '12px monospace'; c.textAlign = 'center'; c.fillStyle = '#efffdc';
            const label = s?.escaped ? 'CLEAR SKY!  →' : s?.caught ? 'CAUGHT! THE CROWN IS FATAL' : !s?.active ? 'PRISM GALE • KEEP MOVING RIGHT →' : 'FIRE TORNADO  •  ' + Math.max(0, Math.round(g.player.x - s.x - 78)) + ' px';
            c.fillText(label, g.W / 2, g.H - 30);
            if (s?.active && !s.escaped) {
                rect(c, '#562955', x + 8, g.H - 24, w - 16, 4);
                rect(c, s.caught ? '#ff694c' : '#a2ed77', x + 8, g.H - 24, (w - 16) * Math.max(0, Math.min(1, (g.player.x - s.x - 78) / 1000)), 4);
            }
            c.textAlign = 'start';
        },
    };
    root.PrismGaleArt = Art;
    if (typeof module !== 'undefined' && module.exports) module.exports = Art;
})(typeof window !== 'undefined' ? window : globalThis);

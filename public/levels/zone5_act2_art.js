/** Frozen Peak. Native-scale collision edges over pixel landscapes and projected ice masonry. */
(function (root) {
    'use strict';
    const { round, floor, ceil, sin, cos, PI, min, max } = Math;
    const tau = 2 * PI;
    const mod = (a, n) => (a % n + n) % n;
    const skies = [
        ['#101e66', '#287bcc', '#fff1c9'], ['#251656', '#9e6ad2', '#ffbd94'],
        ['#070f45', '#213783', '#65ded9'], ['#291b72', '#6265d8', '#ffcebe'],
    ];
    function box(c, color, x, y, w, h) {
        c.fillStyle = color;
        c.fillRect(round(x), round(y), round(w), round(h));
    }
    function poly(c, color, ...xy) {
        c.beginPath();
        c.moveTo(xy[0], xy[1]);
        for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
        c.closePath();
        c.fillStyle = color;
        c.fill();
    }
    function grad(c, y, h, ...colors) {
        const paint = c.createLinearGradient(0, y, 0, y + h);
        colors.forEach((color, i) => paint.addColorStop(i / (colors.length - 1), color));
        return paint;
    }
    function gem(c, x, y, w, h, a, b, d) {
        poly(c, b, x - w, y, x, y - h, x + w, y, x, y + h);
        poly(c, a, x - w, y, x, y - h, x + w, y);
        poly(c, d, x, y, x + w, y, x, y + h);
        poly(c, '#ffffffad', x - w, y, x, y - h, x - w * .45, y);
    }
    function glint(c, x, y, r) {
        if (r < 1) return;
        box(c, '#fff', x - r, y - 1, 2 * r, 2);
        box(c, '#fff', x - 1, y - r, 2, 2 * r);
        if (r >= 5) box(c, '#fff', x - 2, y - 2, 4, 4);
    }
    function paint(w, h, draw) {
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const c = canvas.getContext('2d');
        c.imageSmoothingEnabled = false;
        draw(c);
        return canvas;
    }

    // Small, repeating strips are painted once. Crags have a cold shaded face,
    // a snow line and branching exposed ridges cut into the sunlit face.
    function ridge(c, x, y, w, h, far) {
        const [ice, snow, lit, shadow, dark] = far ?
            ['#adbfea', '#ffe9ed', '#96abe3', '#687ac6', '#606dba'] :
            ['#9ce3fa', '#fffbf0', '#608aca', '#3556ab', '#273884'];
        c.save();
        c.translate(x, y);
        c.scale(w, h);
        poly(c, shadow, -1, 1, -.36, .32, -.27, .30, 0, 0, .29, .35, .39, .4, .94, 1);
        poly(c, dark, 0, 0, .38, .68, .36, .52, .68, .9, .64, .7, .98, 1, .1, 1);
        poly(c, lit, -1, 1, -.36, .32, -.27, .30, 0, 0, -.06, .39, .03, .34, -.26, 1);
        poly(c, ice, 0, 0, .29, .35, .39, .4, .62, .68, .25, .39, .26, .47, .083, .25, .18, .53, -.05, .25);
        poly(c, snow, -.62, .60, -.36, .32, -.27, .30, 0, 0, -.06, .26, -.23, .51,
            -.16, .29, -.44, .59, -.34, .39);
        poly(c, ice, -.86, .9, -.45, .52, -.50, .64, -.16, .31, -.49, .74, -.48, .67);
        poly(c, shadow, -.33, .96, -.05, .39, -.12, .73, .07, .52, .10, 1);
        poly(c, dark, -.73, .95, -.24, .54, -.33, .72, -.03, .39, -.37, .93);
        poly(c, ice, -.36, .69, -.10, .38, -.14, .50);
        poly(c, shadow, .19, .65, .06, .29, .37, .88);
        poly(c, dark, .30, .61, .42, .58, .85, 1);
        c.restore();
    }
    function pine(c, x, y, h, far = false) {
        const dark = far ? '#243c85' : '#102455', mid = far ? '#4461ad' : '#24579b';
        box(c, dark, x - 2, y - h + 5, 4, h - 5);
        for (let j = 0; j < 5; j++) {
            const w = round(h * (.11 + j * .033)), b = round(y - h * (.69 - j * .155)), a = round(b - h * .31);
            poly(c, dark, x, a, x + w, b, x + w * .46, b - 1, x, b + 2, x - w, b);
            poly(c, mid, x, a, x - w, b, x - w * .45, b - 3, x, b);
            if (far) continue;
            poly(c, '#7daee3', x, a, x + w, b - 4, x + w * .5, b - 6,
                x + w * .7, b - 3, x, b - 9, x - w, b - 4);
            poly(c, '#d4f7ff', x, a, x - w, b - 4, x - w * .64, b - 6,
                x - w * .52, b - 4, x - w * .29, b - 10, x + w * .18, b - 9, x - 2, b - 14);
        }
    }
    function landscape(far) {
        return paint(768, 246, c => {
            const peaks = far ? [[44, 63, 112], [118, 29, 102], [211, 41, 134], [280, 8, 124],
                [361, 62, 110], [423, 39, 103], [506, 25, 145], [590, 58, 85], [681, 17, 130]] :
                [[-25, 38, 132], [91, 70, 84], [182, 52, 133], [252, 67, 103], [324, 6, 143],
                    [406, 54, 105], [524, 43, 104], [642, 70, 106], [743, 38, 132]];
            for (const dx of [-768, 0, 768]) for (const [x, y, w] of peaks) {
                if (dx + x + w < 0 || dx + x - w > 768) continue;
                ridge(c, dx + x, y, w, 171 - y, far);
            }
            box(c, far ? '#6573bd' : '#263681', 0, 168, 768, 80);
            box(c, grad(c, 72, 106, '#718cf000', far ? '#eaabde88' : '#589bcc9e'), 0, 70, 768, 176);
            for (let k = 0; k < 110; k++) {
                const x = mod(k * 81, 768), y = 72 + mod(k * 41, 78);
                box(c, '#e7f9ff38', x, y, mod(k * 7, 66) + 2, k % 3 ? 1 : 2);
            }
            if (!far) for (let x = 0; x < 768; x += 6) {
                const y = 138 + 12 * sin(x * tau / 192) + 9 * cos(x * tau / 384);
                box(c, '#243c85', x, y - 3, 7, 140);
                pine(c, x, y, 16 + mod(x * 17, 23), true);
            }
        });
    }

    // Interlocking bevels and small facets below the snow line. Twice native
    // resolution here makes the pattern match the two-pixel scenery grid.
    function icePattern() {
        const tile = paint(64, 48, c => {
            box(c, '#131c56', 0, 0, 64, 48);
            for (let row = -1; row <= 2; row++) for (let col = -1; col <= 2; col++) {
                const x = col * 32 + (row & 1) * 16, y = row * 24;
                const alt = mod(row + col, 2);
                poly(c, alt ? '#4341a6' : '#2e4cb1', x - 16, y - 7, x, y - 14, x + 15, y - 7,
                    x + 15, y + 8, x + 3, y + 16, x - 14, y + 9);
                poly(c, alt ? '#7071db' : '#639ce8', x - 16, y - 7, x, y - 14, x + 15, y - 7, x + 3, y - 1);
                poly(c, '#23409b', x + 3, y - 1, x + 15, y - 7, x + 15, y + 8, x + 3, y + 16);
                poly(c, '#27226e', x - 14, y + 9, x - 8, y + 1, x + 3, y + 16);
                poly(c, '#4b65c5', x + 15, y - 7, x + 12, y + 2, x + 3, y + 16, x + 5, y + 1);
                poly(c, '#a1dffa', x - 15, y - 7, x, y - 14, x - 6, y - 7, x + 3, y - 1);
                poly(c, '#333488', x - 14, y + 9, x - 16, y - 7, x - 10, y - 3);
                box(c, '#e5ffff', x - 11, y - 8, 5, 1);
                box(c, '#8892fe', x + 4, y + 1, 1, 5);
            }
        });
        return paint(128, 96, c => c.drawImage(tile, 0, 0, 128, 96));
    }
    let images;
    function textures() {
        if (!images) images = {
            rocks: icePattern(), far: landscape(true), near: landscape(false),
            pines: paint(168, 142, c => {
                for (const [x, h] of [[22, 70], [118, 116], [148, 68], [56, 134], [88, 86]]) pine(c, x, 142, h);
            }),
        };
        return images;
    }
    function background(c, g) {
        const { W, H, camX: X, camY: Y, terrain: t } = g, clock = t.clock;
        const sky = root.SonicEngine.skyColors(t.levelDef.skyPalettes || skies, g.player.x / t.endX, clock, t.timeEra);
        const art = textures();
        c.save();
        c.imageSmoothingEnabled = false;
        box(c, grad(c, 0, 288, ...sky), 0, 0, W, H);
        for (let i = 0; i < 86; i++) {
            const x = mod(i * 271 - X * .015, W), y = mod(i * i * 17, 170);
            box(c, i % 3 ? '#f9ffffb0' : '#e5faff6c', x, y, 2, 2);
            if (i % 7 === 0) glint(c, x, y, round(4 * cos(clock * .036 + i)));
        }
        // Wind-blown bands of aurora, with a sharp lower edge.
        for (let j = 0; j < 2; j++) {
            const ribbon = grad(c, -80, 84, '#84fff900', j ? '#9a86ff39' : '#37f7dd61', j ? '#ff9ddb85' : '#98fff3af');
            c.save();
            for (let x = -4; x < W; x += 4) {
                const k = x + X * .06 + clock * .11 + j * 484;
                const y = round(59 + 24 * sin(k / 120) + 12 * sin(k / 58) + j * 26 + 3 * sin(k / 9 + clock * .02));
                c.setTransform(1, 0, -.33, 1, x, y);
                c.globalAlpha = .7 + .24 * sin(k * .19);
                box(c, ribbon, 0, -80, 5, 82);
            }
            c.restore();
        }
        const mx = round(620 + 96 * cos(X * .00028 + 1.5)), my = round(115 - Y * .027);
        const halo = c.createRadialGradient(mx, my, 25, mx, my, 95);
        halo.addColorStop(0, '#fff9de9a'); halo.addColorStop(1, '#ffe6dc00');
        box(c, halo, mx - 96, my - 96, 192, 192);
        for (let y = -35; y <= 35; y += 2) {
            const r = round(Math.sqrt(36 * 36 - y * y));
            box(c, y < 6 ? '#fffcec' : '#ffebd2', mx - r, my + y, 2 * r, 2);
        }
        for (const [image, speed, base] of [[art.far, .082, 94], [art.near, .19, 130]]) {
            const y = round(base - (Y - 200) * speed * .39);
            for (let x = -round(mod(X * speed, 1536)); x < W; x += 1536) c.drawImage(image, x, y, 1536, 492);
        }
        c.restore();
    }

    // A pinhole camera looking perpendicular to the gameplay plane. Projection
    // at z=0 is identity, even on slopes. Only geometry behind the lip recedes.
    function project(g) {
        const cx = round(g.camX) + g.W / 2, cy = round(g.camY) + 94;
        return (x, y, z) => {
            const s = 480 / (480 + z);
            return [cx + (x - cx) * s, cy + (y - cy) * s];
        };
    }
    const palettes = {
        Viaduct: ['#142951', '#2756a0', '#318bc8', '#6de6ed', '#cefff6', '#ffbe53'],
        Vault: ['#190f45', '#42327c', '#525ab1', '#869df7', '#acffff', '#ff86ba'],
        Aurora: ['#1c174e', '#403185', '#7351c1', '#cb94fc', '#fff1e9', '#4cf6dc'],
    };
    function prism(c, p, x, y, z, w, h, depth, colors) {
        const l = x - w / 2, r = x + w / 2, back = z + depth;
        const a = p(l, y, z), b = p(r, y, z), d = p(l, y + h, z), e = p(r, y + h, z);
        const u = p(l, y, back), v = p(r, y, back);
        if (u[0] < a[0]) poly(c, colors[0], ...u, ...a, ...d, ...p(l, y + h, back));
        if (v[0] > b[0]) poly(c, colors[0], ...v, ...b, ...e, ...p(r, y + h, back));
        if (v[1] < b[1]) poly(c, colors[3], ...a, ...b, ...v, ...u);
        else poly(c, colors[0], ...d, ...e, ...p(r, y + h, back), ...p(l, y + h, back));
        poly(c, colors[1], ...a, ...b, ...e, ...d);
        poly(c, colors[2], ...a, ...p(l + w * .24, y, z), ...p(l + w * .24, y + h, z), ...d);
    }
    function arcade(c, p, x, y, z, span, colors, vaulted) {
        // Splayed voussoirs join two piers. Their soffits are real depth faces.
        const h = vaulted ? 258 : 158, depth = 176;
        const point = (i, outer, dz = 0) => {
            const a = i * PI / 10;
            return p(x + span / 2 - (span / 2 - (outer ? 0 : 54)) * cos(a),
                y - (h + (outer ? 53 : 0)) * sin(a), z + dz);
        };
        for (let i = 0; i < 10; i++) {
            const a = point(i, false), b = point(i + 1, false);
            poly(c, colors[0], ...a, ...b, ...point(i + 1, false, depth), ...point(i, false, depth));
        }
        for (let i = 0; i < 10; i++) {
            const a = point(i, false), b = point(i + 1, false);
            poly(c, colors[1 + (i % 2)], ...a, ...b, ...point(i + 1, true), ...point(i, true));
            poly(c, colors[3], ...a, ...b, ...point(i + 1, false, 9), ...point(i, false, 9));
        }
        prism(c, p, x, y - 12, z, 92, 1220, depth, colors);
        prism(c, p, x, y - 32, z - 8, 130, 44, depth + 16, colors);
        prism(c, p, x, y + 16, z - 8, 112, 12, depth, colors);
        const [ax, ay] = p(x, y + 118, z);
        const size = 480 / (480 + z);
        poly(c, colors[0], ...p(x - 24, y + 53, z), ...p(x + 24, y + 53, z),
            ...p(x + 24, y + 346, z), ...p(x, y + 416, z), ...p(x - 24, y + 346, z));
        gem(c, ax, ay, 16 * size, 42 * size, colors[4], colors[5], colors[2]);
        const [kx, ky] = p(x + span / 2, y - h - 18, z);
        gem(c, kx, ky, 23 * size, 42 * size, colors[4], colors[5], colors[2]);
    }
    function floe(c, p, x, y, z, w, h, colors) {
        const a = p(x - w, y, z), b = p(x + w * .15, y - h, z + 16);
        const d = p(x + w, y, z + 32), e = p(x + w * .26, y - h * .69, z - 34);
        const f = p(x, y, z - 34);
        poly(c, colors[1], ...a, ...d, d[0], 1600, a[0], 1600);
        poly(c, colors[0], ...a, ...f, f[0], 1600, a[0], 1600);
        poly(c, colors[1], ...a, ...b, ...d);
        poly(c, colors[2], ...a, ...b, ...e);
        poly(c, colors[3], ...b, ...d, ...e);
        poly(c, colors[0], ...a, ...e, ...f);
    }
    function suspendedCrystal(c, p, x, y, z, t, colors) {
        // Two pyramids sharing a revolving hexagon. Only outward faces facing
        // the camera are painted. The orbiting band passes behind and in front.
        const mid = y + 16 * sin(t * .012 + x);
        const top = p(x, mid - 135, z), bottom = p(x, mid + 144, z);
        function orbit(start) {
            c.beginPath();
            for (let i = 0; i <= 18; i++) {
                const a = start + PI * i / 18;
                const pt = p(x + 158 * cos(a), mid + 34 * cos(a + t * .016), z + 148 * sin(a));
                if (!i) c.moveTo(...pt);
                else c.lineTo(...pt);
            }
            c.strokeStyle = colors[5]; c.lineWidth = 2; c.stroke();
        }
        orbit(0);
        const ring = i => {
            const a = t * .012 + i * PI / 3;
            return p(x + 80 * cos(a), mid, z + 80 * sin(a));
        };
        for (let i = 0; i < 6; i++) {
            const a = ring(i), b = ring(i + 1);
            if (a[0] >= b[0]) continue;
            poly(c, colors[2 + i % 3], ...a, ...b, ...top);
            poly(c, colors[1 + i % 3], ...a, ...b, ...bottom);
        }
        orbit(PI);
    }

    function hall(c, g, h) {
        const p = project(g), v = g.view, colors = palettes[h.name], t = g.terrain.clock;
        const vaulted = h.name === 'Vault', polar = h.name === 'Aurora';
        const cx = round(g.camX) + g.W / 2;
        c.save();
        c.beginPath(); c.rect(h.x0, v.y0, h.x1 - h.x0, v.y1 - v.y0); c.clip();
        if (vaulted) {
            box(c, grad(c, v.y0, 590, '#110d3d', '#473792', '#1a94be', '#150e46'), v.x0, v.y0, 1200, 780);
            // Vault roof recedes to the far colonnade.
            for (let x = floor(cx / 160) * 160 - 2080; x < cx + 2080; x += 160) {
                poly(c, x % 320 ? '#362b76' : '#272061', ...p(x, -70, 1600), ...p(x + 160, -70, 1600),
                    ...p(x + 160, -70, 240), ...p(x, -70, 240));
            }
        } else {
            box(c, polar ? '#39205770' : '#15447750', v.x0, v.y0, 1200, 760);
        }
        // Staggered distant spires, piers and their closer arches travel at
        // different apparent speeds because they occupy different z planes.
        for (let x = floor(cx / 180) * 180 - 2160; x <= cx + 2160; x += 180) {
            floe(c, p, x, h.y + 124, 1230, 140, 270 + 248 * cos(x * .0031), colors);
        }
        box(c, grad(c, v.y0, 700, '#91daff11', '#6abbd434', '#182858aa'), v.x0, v.y0, 1200, 750);
        if (!polar) {
            for (const z of [900, 320]) {
                const span = z === 900 ? 576 : 640, reach = z === 900 ? 1780 : 1050;
                for (let x = floor((cx - reach) / span) * span; x <= cx + reach; x += span) {
                    arcade(c, p, x, h.y - (z === 900 ? 364 : 186), z, span, colors, vaulted);
                    if (vaulted && z === 320) {
                        prism(c, p, x, h.y - 1000, z, 102, 800, 144, colors);
                        suspendedCrystal(c, p, x + span / 2, h.y - 250, z + 146, t, colors);
                    }
                }
            }
        } else {
            for (let x = floor(cx / 520) * 520 - 1040; x < cx + 1400; x += 520) {
                const y = h.y - 212 + 90 * sin(x);
                prism(c, p, x, y + 170, 440, 158, 860, 194, colors);
                prism(c, p, x, y + 150, 432, 214, 35, 206, colors);
                suspendedCrystal(c, p, x, y, 540, t, colors);
            }
        }
        box(c, grad(c, v.y0, 690, '#07114916', '#10173c44', '#090e44c4'), v.x0, v.y0, 1200, 750);
        c.restore();
    }
    function doorway(c, g, h) {
        const p = project(g), v = g.view, colors = palettes[h.name];
        c.save();
        c.beginPath(); c.rect(h.x0, v.y0, h.x1 - h.x0, v.y1 - v.y0); c.clip();
        for (const x of [h.x0 + 32, h.x1 - 32]) {
            if (x < v.x0 - 180 || x > v.x1 + 180) continue;
            prism(c, p, x, -500, 0, 64, 1890, 200, colors);
            box(c, colors[4], x - 31, -500, 3, 1920);
            box(c, colors[0], x + 26, -500, 5, 1920);
            for (let y = h.y - 896; y < h.y + 384; y += 128) {
                prism(c, p, x, y, 4, 80, 16, 200, colors);
                gem(c, x, y + 74, 14, 30, colors[4], colors[5], colors[0]);
            }
        }
        c.restore();
    }

    function icicles(c, x, y, w, h) {
        poly(c, '#3e60b5', x, y, x + w, y, x + w * .46, y + h);
        poly(c, '#78d8ff', x, y, x + w * .63, y + 3, x + w * .46, y + h);
        poly(c, '#e5fcff', x + 1, y, x + w * .32, y, x + w * .42, y + h * .72);
    }
    function cluster(c, x, y, h) {
        for (const [dx, tilt, scale] of [[-14, -12, .72], [14, 14, .56], [2, 4, 1]]) {
            const bx = x + dx, tx = bx + tilt, ty = y - round(h * scale);
            poly(c, '#2d4291', bx - 9, y, tx - 10, ty + 12, tx, ty, tx + 11, ty + 12, bx + 9, y);
            poly(c, '#43bbde', bx - 9, y, tx - 10, ty + 12, tx + 1, ty + 19, bx + 1, y);
            poly(c, '#5770d7', bx, y, tx + 1, ty + 19, tx + 11, ty + 12);
            poly(c, '#8eeaf5', tx, ty, tx + 11, ty + 12, tx, ty + 19, tx - 10, ty + 12);
            poly(c, '#f0ffff', tx, ty, tx, ty + 19, tx - 10, ty + 12);
            poly(c, '#adefff', tx - 10, ty + 12, tx - 6, ty + 15, bx - 6, y);
        }
    }
    function back(c, g) {
        const { peak, clock } = g.terrain, v = g.view;
        c.save();
        c.imageSmoothingEnabled = false;
        if (peak.hollow !== false && v.x0 < 8512 && v.x1 > 5570) {
            const a = 5570, w = 8512 - a;
            box(c, grad(c, 340, 630, '#151644', '#343388', '#2b82ad', '#132654'), a, -540, w, 1890);
            for (let x = 5632; x < 8500; x += 112) {
                if (x < v.x0 - 96 || x > v.x1 + 96) continue;
                const y = 440 + 92 * sin(x);
                box(c, '#252565', x, 0, 32, 1040);
                box(c, '#383788', x, 0, 8, 1040);
                icicles(c, x + 30, y, 56, 120 + 70 * sin(x));
                box(c, '#7df2ff3a', x + 58, y, 8, 670);
                for (let i = 0; i < 3; i++) box(c, '#bbfaff88', x + 58, y + mod(i * 162 + clock * 2, 486), 3, 28);
            }
        }
        for (let x = floor((v.x0 - 168) / 540) * 540; x < v.x1 + 200; x += 540) {
            if (peak.hollow !== false && x > 5580 && x < 8512) continue;
            const y = peak.main.f(max(0, min(x, g.terrain.endX)));
            c.drawImage(textures().pines, x - 168, round(y - 206), 336, 284);
        }
        for (const h of peak.halls) if (v.x0 < h.x1 && v.x1 > h.x0) hall(c, g, h);
        const p = project(g);
        for (const s of g.terrain.floors) {
            // Distant ends of the supports can project back into the view.
            if (s.x1 < v.x0 - 256 || s.x0 > v.x1 + 256 || s.bounds.minY > v.y1 + 80) continue;
            const first = s.oneWay ? s.x0 + 62 : ceil((v.x0 - 256) / 248) * 248;
            for (let x = first; x < min(s.x1 - 32, v.x1 + 256); x += 248) {
                if (x < v.x0 - 256) continue;
                const y = s.f(x);
                const h = peak.halls.find(h => x >= h.x0 && x < h.x1);
                if (s.oneWay || h) {
                    if (h) {
                        const colors = palettes[h.name];
                        const width = s.oneWay ? 46 : 94;
                        c.save();
                        c.beginPath(); c.rect(h.x0, v.y0, h.x1 - h.x0, g.H + 160); c.clip();
                        prism(c, p, x, y + 20, 56, width, 1100, 108, colors);
                        prism(c, p, x, y + 30, 44, width + 36, 36, 126, colors);
                        prism(c, p, x, y + 82, 48, width + 18, 12, 124, colors);
                        for (let j = 120; j < 680; j += 168) {
                            const [sx, sy] = p(x, y + j, 56);
                            gem(c, sx, sy, width * .22, 32, colors[2], colors[0], colors[1]);
                        }
                        c.restore();
                    } else {
                        box(c, '#151f58', x - 18, y, 36, 624);
                        box(c, '#354697', x - 14, y, 7, 624);
                        for (let j = 40; j < 470; j += 80) {
                            box(c, '#27337e', x - 22, y + j, 44, 16);
                            box(c, '#536cc8', x - 22, y + j, 44, 4);
                        }
                    }
                }
            }
        }
        for (const h of peak.halls) {
            if (h.x1 <= v.x0 || h.x0 >= v.x1) continue;
            doorway(c, g, h);
            // Draw the lower road behind its loop so the near rail never
            // obscures the bottom of the running circle.
            deck(c, g, h, peak.main, max(h.x0, v.x0), min(h.x1, v.x1));
        }
        for (const x of peak.crystals || [20, 480, 915, 1756, 2300, 2650, 5730, 6520, 7192, 7880, 8392,
            12460, 12920, 13660, 14600, 15388, 19300, 20096, 20516, 21200, 21486]) {
            if (x < v.x0 || x > v.x1) continue;
            const y = peak.main.f(x);
            cluster(c, x, y + 6, 56 + mod(x, 56));
            glint(c, x + 6, y - 50 - mod(x, 56), round(6 * sin(clock * .042 + x)));
        }
        c.restore();
    }

    function loops(c, g) {
        const p = project(g);
        for (const l of g.terrain.loops) {
            const { cx, cy, r } = l;
            if (cx + r + 72 < g.view.x0 || cx - r - 72 > g.view.x1) continue;
            const h = g.terrain.peak.halls.find(h => cx >= h.x0 && cx < h.x1);
            c.save();
            if (h) {
                const colors = palettes[h.name];
                const point = (i, z) => p(cx + cos(i * tau / 48) * r, cy + sin(i * tau / 48) * r, z);
                for (let i = 0; i < 48; i++) {
                    poly(c, colors[1 + (i % 2)], ...point(i, 0), ...point(i + 1, 0), ...point(i + 1, 154), ...point(i, 154));
                }
            }
            for (const [d, w, color] of [[17, 38, '#141a58'], [16, 30, '#516ed2'], [15, 22, '#233e99'],
                [29, 5, '#8ecaff'], [5, 7, '#62eeff'], [2, 4, '#fff']]) {
                c.beginPath(); c.arc(cx, cy, r + d, 0, tau);
                c.lineWidth = w; c.strokeStyle = color; c.stroke();
            }
            for (let i = 0; i < 32; i++) {
                const a = i * tau / 32;
                const x = cx + cos(a) * (r + 18), y = cy + sin(a) * (r + 18);
                gem(c, x, y, 8, 9, '#eeffff', i % 4 ? '#66dbff' : '#ffb239', '#7668d2');
            }
            c.translate(cx, cy);
            c.rotate(g.terrain.clock * .006);
            for (let i = 0; i < 6; i++) {
                c.rotate(PI / 3);
                poly(c, '#8ff9ffc9', -5, -10, 0, -58, 5, -10);
                poly(c, '#f1ffffca', -17, -45, 0, -34, 17, -45, 0, -26);
            }
            gem(c, 0, 0, 14, 19, '#ffffff', '#53d1ff', '#5456bc');
            c.restore();
        }
    }

    function profile(c, s, a, b, bottom) {
        c.beginPath();
        c.moveTo(a, s.f(a));
        for (let x = a + 8; x < b; x += 8) c.lineTo(x, s.f(x));
        c.lineTo(b, s.f(b));
        if (s.oneWay) {
            c.lineTo(b, s.f(b) + 46);
            for (let x = b - 8; x > a; x -= 8) c.lineTo(x, s.f(x) + 46);
            c.lineTo(a, s.f(a) + 46);
        } else {
            c.lineTo(b, bottom); c.lineTo(a, bottom);
        }
        c.closePath();
    }
    function iceFace(c, g, s, a, b, texture) {
        const v = g.view;
        c.save();
        profile(c, s, a, b, s.ceiling ? min(v.y0, s.bounds.minY) : max(v.y1, s.bounds.maxY));
        c.fillStyle = texture; c.fill();
        c.clip();
        if (!s.oneWay) {
            // Light penetrates a few courses into solid glacier.
            for (let x = floor(a / 32) * 32; x < b; x += 32) {
                const y = s.f(x), h = s.ceiling ? -220 : 232;
                box(c, grad(c, y, h, '#bcffffad', '#252b8930', '#10144fbb'), x, y - h * .1, 32, h * 4);
            }
            for (let x = floor(a / 208) * 208; x < b + 190; x += 208) {
                const y = s.f(x), dir = s.ceiling ? -1 : 1;
                poly(c, '#89efff21', x, y, x + 32, y, x - 150, y + dir * 300);
                poly(c, '#85faff16', x + 34, y, x + 46, y, x - 118, y + dir * 300);
            }
        }
        c.restore();
        if (s.ceiling) {
            for (let x = ceil(a / 20) * 20; x < b - 12; x += 20) {
                icicles(c, x, s.f(x) - 8, 16, 20 + mod(x * 7, 52));
            }
        } else {
            for (let x = ceil(a / 64) * 64; x < b - 6; x += 64) {
                const y = s.f(x);
                if (s.oneWay) icicles(c, x - 5, y + 42, 16, 16 + mod(x, 31));
                glint(c, x, y + 20, round(6 * sin(g.terrain.clock * .04 + x) - 1));
            }
        }
    }

    // The road is an extruded mesh. Its front row uses the collision equation
    // itself. Cross-lines meet a single vanishing point as the camera moves.
    function deck(c, g, h, s, a, b) {
        const p = project(g), colors = palettes[h.name];
        const depth = s.oneWay ? 156 : 260, foot = s.oneWay ? 44 : 96;
        const start = s.x0 + max(0, floor((a - 360 - s.x0) / 64) * 64), end = min(s.x1, b + 360);
        c.save();
        c.beginPath(); c.rect(h.x0, g.view.y0, h.x1 - h.x0, g.H + 160); c.clip();
        if (s.oneWay) {
            for (const x of [s.x0, s.x1]) {
                const y = s.f(x), rear = p(x, y, depth);
                if ((x === s.x0) === (rear[0] < x)) {
                    poly(c, colors[0], x, y, ...rear, ...p(x, y + foot, depth), x, y + foot);
                }
            }
        }
        for (let x = start; x < end; x += 64) {
            const u = min(end, x + 64), y = s.f(x), v = s.f(u);
            const base = p(x, y, depth), rear = p(u, v, depth);
            const idx = floor(x / 64) & 1;
            if (base[1] <= y || rear[1] <= v) {
                const ice = grad(c, (y + v) / 2, min(-1, base[1] - y), colors[2], colors[2 + idx], colors[3]);
                poly(c, ice, x, y + 2, u + 1, v + 2, ...rear, ...base);
                for (const z of [depth / 2, depth]) {
                    poly(c, colors[4], ...p(x, y, z), ...p(u, v, z), ...p(u, v + 3, z), ...p(x, y + 3, z));
                }
                poly(c, '#ffffff9c', x, y, x + 3, y, ...p(x + 3, y, depth), ...base);
                poly(c, '#ffffff38', x + 6, y, ...rear, ...p(u - 20, v, depth));
                if (idx) poly(c, '#ffffff4d', x + 20, y, x + 30, y, ...p(u, v, depth / 2));
            } else {
                poly(c, colors[0], x, y + foot, u, v + foot, ...p(u, v + foot, depth), ...p(x, y + foot, depth));
            }
        }
        for (let x = start; x < end; x += 64) {
            const u = min(end, x + 64), y = s.f(x), v = s.f(u);
            poly(c, colors[0], x, y, u + 1, v, u + 1, v + foot, x, y + foot);
            poly(c, colors[1], x + 2, y + 4, u - 2, v + 4, u - 2, v + foot - 8, x + 2, y + foot - 8);
            poly(c, colors[2], x + 3, y + 6, u - 2, v + 6, x + 3, y + foot - 8);
            poly(c, colors[3], x, y + foot - 6, u, v + foot - 6, u, v + foot - 2, x, y + foot - 2);
            if (!s.oneWay && u - x >= 48) {
                icicles(c, x + 6, y + foot - 3, 12, 10 + mod(x, 26));
                icicles(c, x + 20, y + foot - 3, 16, 25 + mod(x, 34));
            }
            if (u - x >= 48) gem(c, (x + u) / 2, (y + v) / 2 + foot * .57, 11,
                s.oneWay ? 10 : 24, colors[4], colors[3], colors[0]);
        }
        c.restore();
    }
    function terrain(c, g) {
        const v = g.view, t = g.terrain;
        c.save();
        c.imageSmoothingEnabled = false;
        const texture = c.createPattern(textures().rocks, 'repeat');
        for (const s of [...t.ceilings, ...t.floors]) {
            const a = max(s.x0, floor(v.x0 / 8) * 8), b = min(s.x1, ceil(v.x1 / 8) * 8);
            if (s.oneWay) {
                // Draw a shelf's receding side as it comes into view, before
                // its front edge reaches the camera.
                for (const h of t.peak.halls) {
                    if (h.x0 < b && h.x1 > a && s.x1 > v.x0 - 180 && s.x0 < v.x1 + 180 &&
                        s.bounds.minY < v.y1 + 150 && s.bounds.maxY + 100 > v.y0) {
                        deck(c, g, h, s, max(h.x0, v.x0), min(h.x1, v.x1));
                    }
                }
            }
            if (a >= b || (s.oneWay && (s.bounds.minY > v.y1 || s.bounds.maxY + 80 < v.y0))) continue;
            let x = a;
            for (const h of t.peak.halls) {
                if (h.x0 >= b || h.x1 <= x) continue;
                if (x < h.x0) iceFace(c, g, s, x, h.x0, texture);
                x = h.x1;
            }
            if (x < b) iceFace(c, g, s, x, b, texture);
            // This unbroken white edge is the exact path of the floor sensors.
            const sign = s.ceiling ? -1 : 1;
            for (const [width, dy, color] of [[21, 11, '#122359'], [13, 12, '#2498df'], [8, 9, '#75edff'], [7, 3.5, '#fff']]) {
                c.beginPath();
                c.moveTo(a, s.f(a) + sign * dy);
                for (let u = a + 4; u < b; u += 4) c.lineTo(u, s.f(u) + sign * dy);
                c.lineTo(b, s.f(b) + sign * dy);
                c.strokeStyle = color; c.lineWidth = width; c.stroke();
            }
            for (let u = ceil(a / 16) * 16; u < b - 4; u += 16) {
                const y = s.f(u);
                box(c, '#e4ffff', u, y + sign * 4, 4, sign * (3 + mod(u, 5)));
                box(c, '#52e0ff', u + 3, y + sign * 9, 4, sign * (3 + mod(u, 7)));
            }
        }
        c.restore();
    }

    function platform(c, s, g) {
        if (s.x < g.view.x0 - s.w || s.x > g.view.x1 + s.w) return;
        const x = s.x - s.w / 2, y = s.y;
        box(c, '#111a57', x, y, s.w, 26);
        box(c, '#396ecc', x + 3, y + 7, s.w - 6, 15);
        box(c, '#9df7ff', x, y, s.w, 8);
        box(c, '#fff', x, y, s.w, 4);
        for (let k = 12; k < s.w; k += 24) gem(c, x + k, y + 16, 6, 7, '#fff6a1', '#ff9548', '#bb4479');
    }
    function cube(c, x, y, t) {
        // Positive and negative faces spin as a pair around a vertical axis.
        const a = t * .028;
        const pt = i => [x + 20 * cos(a + i * PI / 2), y + 8 * sin(a + i * PI / 2) - 13];
        const halo = c.createRadialGradient(x, y, 9, x, y, 34);
        halo.addColorStop(0, '#fff'); halo.addColorStop(1, '#ff61ac00');
        box(c, halo, x - 34, y - 34, 68, 68);
        c.lineWidth = 2; c.strokeStyle = '#fff';
        poly(c, '#fede5d', ...pt(0), ...pt(1), ...pt(2), ...pt(3)); c.stroke();
        for (let i = 0; i < 4; i++) {
            const [l, u] = pt(i), [r, v] = pt(i + 1);
            if (l <= r) continue;
            poly(c, i % 2 ? '#151240' : '#fff9fa', l, u, r, v, r, v + 26, l, u + 26);
            c.stroke();
            const cx = (l + r) / 2, cy = (u + v) / 2 + 13;
            gem(c, cx, cy, (l - r) * .36, 9, '#ff7cca', '#fe2ca5', '#732b99');
            box(c, i % 2 ? '#fff' : '#121232', cx - 2, cy - 4, 4, 8);
        }
        glint(c, x + 19 * sin(a), y - 18, 5);
    }
    function front(c, g) {
        c.save();
        const t = g.terrain;
        for (const q of t.peak.cubes) {
            if (q.taken || q.x < g.view.x0 || q.x > g.view.x1) continue;
            cube(c, q.x, q.y, t.clock);
        }
        c.restore();
    }
    function active(g) {
        return g.player.state !== root.SonicEngine.STATE.DYING && !g.player.gameOver && g.terrain.peak.invertFrames > 0;
    }
    function foreground(c, g) {
        c.save();
        c.setTransform(1, 0, 0, 1, 0, 0);
        const t = g.terrain.clock;
        for (let i = 0; i < 82; i++) {
            const k = i % 3 + 1;
            const x = mod(i * 293 - g.camX * (.19 + k * .26) - t * .33 * k + 14 * sin(i + t * .018), g.W);
            const y = mod(i * 127 - g.camY * .5 + t * k * .42, g.H);
            box(c, k === 1 ? '#9ae9fc92' : '#fffafeac', x, y, k, k);
        }
        // White difference inverts every RGB channel of the opaque scene in
        // one pass. Restore before the common HUD, pause menu and results draw.
        if (active(g)) {
            c.globalCompositeOperation = 'difference';
            box(c, '#fff', 0, 0, g.W, g.H);
        }
        c.restore();
    }
    function hud(c, g) {
        if (!active(g) || g.titleCard || g.actClear) return;
        const left = g.terrain.peak.invertFrames / 60;
        const x = g.W / 2 - 88, y = g.terrain.timeWarpTarget ? 72 : 26;
        c.save();
        g.ui.plate(c, x, y, 176, 37, '#131335ed');
        g.ui.plate(c, x + 6, y + 32, 158 * left / 20, 4, '#ff66c4', 0);
        g.ui.text(c, 'INVERT', x + 46, y + 23, 15, '#ff9ed5');
        g.ui.text(c, Math.ceil(left) + 's', x + 156, y + 24, 19, '#fff', 'right');
        c.translate(x + 26, y + 16); c.scale(.57, .57);
        cube(c, 0, 0, g.terrain.clock);
        c.restore();
    }
    root.FrozenPeakArt = { background, back, loops, terrain, platform, front, foreground, hud,
        box, poly, grad, gem, glint, icicles, cluster };
})(typeof window !== 'undefined' ? window : globalThis);

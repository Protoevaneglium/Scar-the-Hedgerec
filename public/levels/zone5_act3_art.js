/** Frostfall. Ice portholes, brass lanterns and Bubbles' animated snow and ice body. */
(function (root) {
    'use strict';
    const Peak = root.FrozenPeakArt, Boss = root.BubblesBoss;
    const { box, poly, grad, gem, glint, icicles, cluster } = Peak;
    const { sin, cos, PI, floor, round, min, max } = Math;
    const { left, right, floorY } = Boss.arena;
    const ink = '#101749', dark = '#27448d', blue = '#469cdb', mint = '#74e7f8', snow = '#e9ffff';
    const colors = ['#55ddff', '#ffb638', '#966dff', '#ff525a', '#e3f9ff', '#17ef98', '#ff469b'];
    function oval(c, color, x, y, w, h) {
        c.beginPath(); c.ellipse(x, y, w, h, 0, 0, PI * 2); c.fillStyle = color; c.fill();
    }
    function halo(c, x, y, r, color) {
        const glow = c.createRadialGradient(x, y, 1, x, y, r);
        glow.addColorStop(0, color); glow.addColorStop(1, color.slice(0, 7) + '00');
        box(c, glow, x - r, y - r, r * 2, r * 2);
    }
    function bubble(c, x, y, r) {
        oval(c, '#4cbfff47', x, y, r, r);
        c.lineWidth = 1.5; c.strokeStyle = '#a2fcffc9'; c.stroke();
        oval(c, '#eeffffdf', x - .33*r, y - .44*r, .24*r, .17*r);
        box(c, '#91eeff', x + .44*r, y + .38*r, .28*r, 2);
    }
    function lantern(c, x, y, h, clock) {
        const top = y - h;
        box(c, ink, x - 8, top, 16, h);
        box(c, '#3084bd', x - 5, top, 7, h);
        box(c, '#8eefff', x - 4, top, 2, h);
        for (const dy of [0, 10, h - 18, h - 9]) {
            box(c, '#722753', x - 11, top + dy, 22, 8);
            box(c, '#eb8745', x - 10, top + dy, 16, 5);
            box(c, '#ffe682', x - 7, top + dy, 7, 4);
        }
        halo(c, x, top - 16, 55 + 8 * sin(clock * .06 + x), '#ff9b4599');
        gem(c, x, top - 16, 18, 25, '#fff2ac', '#f99838', '#a6444c');
        gem(c, x, top - 16, 12, 19, '#ffffff', '#ffdc6b', '#ff8b39');
        glint(c, x - 5, top - 21, 6);
    }
    function windowArch(c, x, y, r, clock) {
        c.save(); c.translate(x, y); c.scale(r / 110, r / 110);
        oval(c, '#11103989', 0, 0, 117, 117);
        c.lineWidth = 18; c.strokeStyle = '#122164'; c.stroke();
        c.lineWidth = 3; c.strokeStyle = '#4bb4db'; c.stroke();
        for (let i = 0; i < 32; i++) {
            c.rotate(PI / 16);
            poly(c, i % 2 ? '#3568b3' : '#354799', -10, -126, 10, -126, 9, -106, -10, -106);
            poly(c, '#659bbf', -10, -126, 10, -126, 9, -121, -10, -118);
            if (!(i % 4)) gem(c, 0, -116, 6, 9, '#97e4ff', '#56b6cf', '#214c8b');
        }
        for (let i = -3; i < 4; i++) {
            const dy = Math.sqrt(106 ** 2 - (i * 24) ** 2);
            icicles(c, i * 24 - 9, -dy - 4, 18, 20 + 26 * (1 + sin(i * 5)));
            bubble(c, i * 24, dy - (clock * .43 + (i + 3) * 60) % (dy * 2), 5 + (i + 3) % 4 * 2);
        }
        c.restore();
    }
    function back(c, g) {
        Peak.back(c, g);
        const { terrain: t, view: v } = g;
        c.save();
        // Vertical flumes in the tunnel walls behind the three circular vents.
        for (const [a, b] of [[1496, 2856], [5864, 7216]]) {
            if (a > v.x1 || b < v.x0) continue;
            box(c, grad(c, v.y0, 736, '#110835e8', '#163581c5', '#15619cbe'), a, v.y0, b - a, 736);
            for (let x = a + 28; x < b; x += 178) {
                box(c, '#7cefff22', x, v.y0, 30, 736);
                box(c, '#bcfbff38', x + 20, v.y0, 4, 736);
                for (let j = 0; j < 4; j++) box(c, '#c9ffff7d', x + 8 + j * 4,
                    v.y0 + (j * 189 + t.clock * 2 + x) % 716, 2, 49);
            }
        }
        for (const [x, y, r] of [[2228, 235, 105], [2512, 486, 101], [2524, 780, 90],
            [6080, 822, 123], [6850, 936, 96]]) {
            if (x + r + 32 >= v.x0 && x - r - 32 <= v.x1) windowArch(c, x, y, r, t.clock);
        }
        for (const [x, y] of [[34, 560], [1140, 500], [1830, 348], [2760, 348], [2624, 642],
            [5960, 1030], [6828, 814], [6976, 1030], [7864, floorY], [9250, floorY], [9512, floorY]]) {
            if (x >= v.x0 && x < v.x1) lantern(c, x, y, 58, t.clock);
        }
        if (v.x1 > left - 230 && v.x0 < right + 230) {
            // Open sky above the last shelf. A dark ice parapet silhouettes
            // the white monster and separates the lamps from the running lip.
            box(c, grad(c, floorY - 340, 340, '#11092700', '#11206279', '#091337d9'),
                left - 220, floorY - 340, 1400, 340);
            for (let x = left; x <= right; x += 96) {
                poly(c, '#17265bcc', x - 51, floorY, x - 22, floorY - 90, x, floorY - 120,
                    x + 20, floorY - 90, x + 52, floorY);
                poly(c, '#4784ad8c', x - 48, floorY, x, floorY - 120, x - 8, floorY - 62);
                gem(c, x, floorY - 78, 5, 15, '#92efff', '#388cb1', '#1f4496');
            }
            for (const [x, sign] of [[left, -1], [right, 1]]) {
                cluster(c, x + sign * 85, floorY + 6, 232);
                lantern(c, x, floorY, 134, t.clock);
                lantern(c, x + sign * 36, floorY, 104, t.clock);
                if (t.peak.gates[0].enabled) {
                    box(c, '#a4faff35', x - 12, floorY - 356, 24, 356);
                    box(c, '#87f4ff', x - 1, floorY - 356, 2, 356);
                    for (let j = 0; j < 6; j++) gem(c, x, floorY - 16 - (j * 52 + t.clock) % 318,
                        6, 13, '#fff', '#64e4f9', '#319ee8');
                }
            }
        }
        c.restore();
    }
    function cube(c, q, clock) {
        const a = clock * .038, y = q.y - 2 * sin(a);
        const corner = i => [q.x + 24 * cos(a + i * PI / 2), y - 15 + 10 * sin(a + i * PI / 2)];
        halo(c, q.x, y, 52, '#ba41ffce');
        c.strokeStyle = '#95fffb'; c.lineWidth = 2;
        poly(c, '#cefaff', ...corner(0), ...corner(1), ...corner(2), ...corner(3)); c.stroke();
        for (let i = 0; i < 4; i++) {
            const [x1, y1] = corner(i), [x2, y2] = corner(i + 1);
            if (x1 <= x2) continue;
            poly(c, i % 2 ? '#421b86' : '#982bbb', x1, y1, x2, y2, x2, y2 + 31, x1, y1 + 31); c.stroke();
            const w = x1 - x2, mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + 15;
            for (const j of [-1, 1]) {
                const x = mx + j * w * .19;
                poly(c, '#fff269', x - w * .13, my - 9, x + w * .12, my, x - w * .13, my + 9,
                    x - w * .13, my + 3, x - w * .04, my, x - w * .13, my - 3);
            }
        }
        glint(c, q.x + 21 * sin(a), y - 20, 6);
    }
    function front(c, g) {
        const { terrain: t, player: p, view: v } = g;
        c.save();
        for (const q of t.peak.cubes) if (!q.taken && q.x >= v.x0 && q.x < v.x1) cube(c, q, t.clock);
        if (t.peak.flash > 0) {
            const u = 1 - t.peak.flash / 54;
            c.globalAlpha = 1 - u;
            for (let j = 0; j < 16; j++) {
                const a = j * PI / 8 + u, r = 28 + u * 95;
                gem(c, p.x + cos(a) * r, p.y + sin(a) * r, 6, 11, '#fff', '#ec76ff', '#49ddff');
            }
        }
        c.restore();
    }

    // Cut stones are shared between the sockets, the falling drops and the HUD.
    function emerald(c, x, y, index, size = 1) {
        c.save(); c.translate(round(x), round(y)); c.scale(size, size);
        const color = index < 0 ? '#4b6281' : colors[index];
        poly(c, ink, -21,-4, -12,-15, 12,-15, 21,-4, 0,17);
        poly(c, color, -18,-4, -10,-12, 10,-12, 18,-4, 0,13);
        poly(c, '#ffffffb3', -18,-4, -10,-12, 10,-12, 18,-4);
        poly(c, '#ffffff', -16,-4, -10,-11, -4,-11, -8,-4);
        poly(c, '#00155288', 8,-4, 18,-4, 0,13);
        poly(c, '#fff8', -18,-4, -9,-4, 0,13);
        poly(c, color, -8,-4, -3,-11, 5,-11, 8,-4);
        box(c, '#ffffffb8', -15, -5, 30, 2);
        if (index >= 0) glint(c, -8, -6, 5);
        c.restore();
    }
    function snowball(c, x, y, w, h) {
        oval(c, ink, x, y, w + 4, h + 4);
        oval(c, dark, x, y, w, h);
        oval(c, blue, x - .05*w, y - .11*h, .95*w, .88*h);
        oval(c, '#a6e8ff', x - .12*w, y - .21*h, .85*w, .74*h);
        oval(c, snow, x - .14*w, y - .35*h, .74*w, .62*h);
        oval(c, '#fff', x - .28*w, y - .6*h, .32*w, .19*h);
    }
    function shard(c, x, y, h, w, tilt) {
        c.save(); c.translate(x, y); c.rotate(tilt);
        poly(c, ink, -w-4,0, -w-4,-h*.64, 0,-h-6, w+4,-h*.64, w+4,0);
        poly(c, blue, -w,0, -w,-h*.64, 0,-h, w,-h*.64, w,0);
        poly(c, '#3e61b5', 0,0, 0,-h*.44, w,-h*.64, w,0);
        poly(c, mint, -w,0, -w,-h*.64, 0,-h*.44, 0,0);
        poly(c, '#c7ffff', -w,-h*.64, 0,-h, 0,-h*.44);
        poly(c, '#fff', -w,-h*.64, 0,-h, -w*.56,-h*.65, -w*.56,-h*.23);
        c.restore();
    }
    function fist(c, x, y, dir) {
        c.save(); c.translate(x, y); c.scale(dir, 1);
        shard(c, 10, 0, 51, 11, .48);
        snowball(c, 0, 0, 33, 30);
        for (let i = -1; i <= 1; i++) {
            const v = 8 - i * i * 5;
            poly(c, ink, i * 19 - 12,v, i * 19,v - 10, i * 19 + 12,v, i * 19 + 8,v + 22, i * 19 - 5,v + 32, i * 19 - 12,v + 15);
            poly(c, mint, i * 19 - 9,v, i * 19,v - 6, i * 19 + 9,v, i * 19 + 6,v + 19, i * 19 - 4,v + 26);
            poly(c, blue, i * 19,v + 5, i * 19 + 9,v, i * 19 + 6,v + 19, i * 19 - 4,v + 26);
            box(c, '#fff', i * 19 - 5,v, 7, 5);
        }
        c.restore();
    }
    function jaw(c, b) {
        const fire = b.state === 'breath' || b.state === 'volley' ||
            b.state === 'warn' && ['breath', 'volley'].includes(b.attack);
        const gulp = b.state === 'swallow';
        const gape = gulp ? max(3, 32 - b.elapsed * 1.8) : b.state === 'bite' ? 31 :
            fire || b.state === 'frost' ? 20 + sin(b.age * .3) * 3 : b.state === 'open' ? 15 : 10;
        const w = gulp || b.state === 'bite' ? 51 : 43;
        oval(c, dark, 0, 1, w + 7, gape + 8);
        oval(c, '#210f37', 0, 0, w, gape + 3);
        if (gape > 6) {
            oval(c, fire ? '#f44d1c' : '#a82c65', 0, gape * .43, w * .70, gape * .6);
            oval(c, fire ? '#ffcd37' : '#fc6f89', -5, gape * .48, w * .44, gape * .32);
            if (fire) halo(c, 0, 0, 58, '#ff8428b0');
            for (let i = -2; i <= 2; i++) {
                const x = i * 15, top = -gape + i * i * 1.3 - 1;
                icicles(c, x - 7, top, 14, Math.abs(i) === 2 ? 20 : 10);
                if (gape > 14) poly(c, snow, x - 5,-top, x,-top - 9, x + 6,-top);
            }
        }
    }
    // Paint at half resolution for a crisp 2x silhouette against the ice.
    // Body parts move independently, with the jaw tied to the physics anchor.
    let canvas;
    function monster(ctx, b) {
        if (!canvas) {
            canvas = document.createElement('canvas');
            canvas.width = 168; canvas.height = 138;
        }
        const c = canvas.getContext('2d'), m = Boss.mouth(b);
        const y = m.y - b.floorY, idle = round(3 * sin(b.age * .09));
        const attack = ['bite', 'breath', 'volley', 'frost'].includes(b.state);
        const lifted = b.state === 'warn' ? 32 : b.state === 'hurt' ? 50 : attack ? 12 : 0;
        c.clearRect(0, 0, canvas.width, canvas.height);
        c.save(); c.translate(84, 131); c.scale(-b.facing / 2, .5);
        // Glacier spines and squat feet.
        for (let side of [-1, 1]) {
            shard(c, side * 57, y - 14, 99 + idle, 19, side * .59);
            shard(c, side * 65, y - 23, 66, 14, side * .97);
            snowball(c, side * 44, -16, 35, 15);
            for (let k = -1; k <= 1; k++) gem(c, side * 46 + k * 15, -9, 7, 8, '#fff', mint, blue);
        }
        snowball(c, 6, y * .6 - 31, 79, 60 + idle);
        snowball(c, 14, y - 27, 78, 68 + idle);
        snowball(c, -63, y - 13 - lifted * .4, 37, 39);
        fist(c, -90 - Number(attack) * 12, -45 - lifted + idle, -1);
        snowball(c, 72, y - 7 - lifted * .6, 39, 40);
        fist(c, 94, -45 - lifted - idle, 1);
        c.translate(-30, y);
        shard(c, -27, -62, 80 + idle, 18, -.4);
        shard(c, 19, -71, 91 - idle, 23, .22);
        shard(c, 46, -54, 76 + idle, 15, .54);
        snowball(c, 0, -22, 66, 63);
        for (const side of [-1, 1]) {
            snowball(c, side * 48, -10, 19, 24);
            c.save(); c.scale(side, 1);
            poly(c, ink, 4,-65, 58,-80, 52,-43, 23,-29, 8,-39);
            poly(c, '#205288', 9,-61, 51,-73, 47,-46, 25,-33, 14,-40);
            c.restore();
        }
        for (const side of [-1, 1]) {
            const x = side * 27;
            halo(c, x, -52, 33, side < 0 ? '#14ffbfbd' : '#ff228dcb');
            emerald(c, x, -52, side < 0 ? 5 : 6, 1.04);
            if (b.state === 'warn') glint(c, x + side * 6, -57, 8 + sin(b.elapsed * .23) * 6);
            c.save(); c.scale(side, 1);
            const f = b.state === 'open' ? 12 : b.state === 'hurt' ? 16 : 0;
            poly(c, dark, 0,-52-f, 4,-77-f, 52,-94, 64,-79, 12,-55-f);
            poly(c, '#b1eaff', 0,-57-f, 3,-81-f, 32,-91, 60,-91, 52,-77);
            poly(c, '#fff', 0,-65-f, 2,-83-f, 32,-94, 62,-93, 38,-83);
            c.restore();
        }
        gem(c, 0, -30, 14, 11, '#4186bb', '#153167', '#0b204d');
        jaw(c, b);
        if (b.hp <= 3) {
            poly(c, '#448bcb', 28,-91, 16,-86, 24,-81, 10,-69, 17,-80, 9,-85);
            poly(c, '#316eae', 60,-24, 47,-19, 53,-14, 50,-6, 57,-15, 53,-19);
        }
        c.restore();
        ctx.imageSmoothingEnabled = false;
        ctx.drawImage(canvas, round(b.x) - 168, b.floorY - 262, 336, 276);
    }
    function fire(c, x, y, h, clock) {
        halo(c, x, y, h * 1.06, '#ff6608a4');
        if (!root.CinderCityArt.spriteFlame(c, 'boss_round', clock * .2, x, y + h * .5, h)) {
            oval(c, '#ea3919', x, y, h * .41, h * .52);
            oval(c, '#ffcf29', x, y, h * .32, h * .39);
            oval(c, '#fffccb', x, y, h * .17, h * .26);
        }
    }
    function boss(c, b, g) {
        if (!b.active) return;
        c.save();
        if (b.defeated) {
            for (let i = 0; i < 32 && b.elapsed < 64; i++) {
                const x = b.x + b.elapsed * 4.8 * sin(i * 7), y = b.y - 82 + b.elapsed * (b.elapsed * .12 - (i % 7 + 2));
                if (y < b.floorY) gem(c, x, y, 8, 16, '#fff', mint, dark);
            }
            for (const q of b.emeralds) if (!q.taken) {
                halo(c, q.x, q.y, 44, colors[q.index] + 'c9');
                emerald(c, q.x, q.y, q.index, 1.18);
                glint(c, q.x + 10, q.y - 14, 6 + 4 * cos(b.age * .14));
            }
            c.restore();
            return;
        }
        const m = Boss.mouth(b);
        root.CinderCityArt.loadFire();
        for (let i = 0; i < 8; i++) {
            const a = (b.age * .65 + 28 * i) % 222;
            bubble(c, b.x + (i % 2 ? -1 : 1) * (93 + 32 * cos(a * .034 + i)), b.floorY - 30 - a, 4 + i % 5 * 2.4);
        }
        oval(c, '#0b155c88', b.x, b.floorY - 2, 114, 10);
        if (b.state === 'open') {
            halo(c, b.x, b.y, 138, '#fdcd4880');
            for (const i of [-1, 1]) for (let j = 0; j < 3; j++) {
                const x = b.x + i * (103 + j * 17 - b.age % 17);
                gem(c, x, b.floorY - 14, 6, 9, '#ffffff', '#ffec45', '#ef8100');
            }
        }
        if (b.flashTimer && floor(b.flashTimer / 4) % 2) c.globalAlpha = .48;
        c.save();
        if (b.state === 'hurt') c.translate(0, -round(52 * sin(PI * b.timer / 64)));
        monster(c, b);
        c.restore();
        c.globalAlpha = 1;
        if (b.state === 'open') for (let i = 0; i < 3; i++) {
            const a = b.age * .11 + i * PI * 2 / 3;
            const x = b.x + cos(a) * 62, y = m.y - 173 + sin(a) * 10;
            poly(c, '#ffe634', x,y-14, x+4,y-5, x+14,y-4, x+7,y+3, x+9,y+12, x,y+7,
                x-9,y+12, x-7,y+3, x-14,y-4, x-4,y-5);
            c.strokeStyle = '#87401c'; c.lineWidth = 2; c.stroke();
            glint(c, x - 3, y - 3, 4);
        }
        if (b.state === 'warn') {
            const x = m.x + b.facing * 63;
            if (b.attack === 'frost') {
                for (let j = 0; j < 6; j++) {
                    const a = j * PI / 3 + b.age * .04;
                    gem(c, x + cos(a) * 20, m.y + sin(a) * 20, 5, 9, '#fff', mint, blue);
                }
            } else if (b.attack === 'bite') {
                for (let i = 0; i < 6; i++) {
                    const dx = b.facing * (92 + i * 43 + b.age % 20);
                    poly(c, '#ffd04f', m.x + dx, b.floorY - 18, m.x + dx + 13 * b.facing, b.floorY - 12, m.x + dx, b.floorY - 6);
                }
            } else fire(c, m.x, m.y, 18 + b.elapsed * .44, b.age);
        }
        if (b.state === 'breath') {
            const a = Boss.breath(b);
            for (let x = 0; x < a.reach; x += 12) {
                const y = a.y + (a.endY - a.y) * min(1, x / 136);
                fire(c, a.x + x * b.facing, y, 42 + 9 * sin(b.age * .24 - x * .05), b.age + x);
            }
        }
        for (const q of b.shots) if (!q.spent) {
            if (q.ice) {
                halo(c, q.x, q.y, 45, '#d8ffffe6');
                for (let j = 0; j < 3; j++) shard(c, q.x - b.facing * j * 10, b.floorY, 28 + j * 4, 7, b.facing * .23);
            } else {
                for (let j = 2; j >= 0; j--) fire(c, q.x - b.facing * j * 11, q.y - j * 3, 36 - j * 10, b.age + j);
            }
        }
        c.restore();
    }

    function foreground(c, g) {
        const b = g.terrain.boss, p = g.player;
        c.save();
        if (b.active && !b.defeated && p.state !== root.SonicEngine.STATE.DYING) {
            if (b.burrowing) {
                // The original curled frame stays visible through a cutaway.
                oval(c, '#22cfff36', p.x, p.y, 24, 20);
                for (let j = 0; j < 8; j++) {
                    const x = p.x - Math.sign(p.gsp) * j * 9;
                    oval(c, j % 2 ? snow : '#a5e9ff', x, floorY + 2, 11, 4 + 6 * Math.abs(sin(b.age * .33 + j)));
                    box(c, '#fff', x + 4, floorY - (b.age * 2 + j * 7) % 28, 5, 4);
                }
            }
            if (b.frostbite > 0) {
                bubble(c, p.x, p.y, 28);
                for (let j = 0; j < 4; j++) icicles(c, p.x - 20 + j * 10, p.y + 15, 10, 8 + j % 2 * 6);
            }
            if (b.state === 'swallow' && b.elapsed >= 9) {
                const m = Boss.mouth(b);
                c.translate(m.x, m.y);
                snowball(c, 0, 0, 48, 30);
                jaw(c, b);
            }
        }
        c.restore();
        Peak.foreground(c, g);
    }
    function hint(b, p) {
        const rosey = p.character === 'rosie';
        if (b.defeated) return b.state === 'cleared' ? 'ALL 7 CHAOS EMERALDS!   BREAK THE CAPSULE  →' : 'CATCH THE LAST TWO CHAOS EMERALDS!';
        if (b.frostbite > 0) return 'FROSTBITE!   JUMP WHILE YOU THAW';
        if (b.state === 'swallow') return 'GULP!';
        if (b.state === 'open' || b.state === 'intro' || b.state === 'hurt')
            return (b.state === 'open' ? 'NOW!   ' : 'WHEN THE STARS APPEAR   ') +
                (rosey ? 'RUN + HOLD ↓ TO BURROW UNDER HIM' : 'JUMP OR ROLL INTO HIM');
        return { volley: 'FIREBALLS   •   JUMP THE VOLLEY', breath: 'FIRE BREATH   •   BACK AWAY',
            frost: 'FROSTBITE   •   JUMP THE ICE WAVE', bite: 'CHOMP   •   DODGE HIS JAWS!' }[b.attack];
    }
    function hud(c, g) {
        const { player: p, terrain: t, ui } = g, b = t.boss, z = t.peak;
        if (g.titleCard || p.gameOver || g.actClear || p.state === root.SonicEngine.STATE.DYING) return;
        c.save();
        const x = g.W / 2;
        ui.plate(c, g.W - 225, 95, 195, 31, '#09183ce6', 6);
        let n = 0;
        for (let i = 0; i < 7; i++) {
            const collected = p.emeraldMask & (1 << i);
            if (collected) n++;
            emerald(c, g.W - 207 + i * 21, 111, collected ? i : -1, .49);
        }
        ui.text(c, n + '/7', g.W - 46, 116, 15, '#ffda60', 'right');
        if (b.active && !b.defeated) {
            const y = t.timeWarpTarget ? 74 : 24;
            ui.plate(c, x - 142, y, 284, 52, '#0b173bef');
            ui.text(c, 'BUBBLES', x, y + 23, 19, b.state === 'open' ? '#ffe458' : '#fff', 'center');
            for (let i = 0; i < b.maxHP; i++) {
                const px = x - 116 + i * 39;
                ui.plate(c, px, y + 30, 35, 12, i >= b.hp ? '#283658' : b.state === 'open' ? '#ffb544' : '#27d6f8', 3);
                if (i < b.hp) box(c, '#fff9', px + 5, y + 31, 27, 3);
            }
        }
        let label;
        if (b.active || b.defeated) label = hint(b, p);
        else if (z.flash) label = 'WARPED TO ' + z.destination.toUpperCase();
        else if (z.cubes.some(q => !q.taken && Math.abs(q.x - p.x) < 480 && Math.abs(q.y - p.y) < 250))
            label = 'TELEPORT CUBE   •   TOUCH TO WARP TO A RANDOM PATH';
        if (label && !t.capsule.opened) {
            ui.plate(c, x - 242, g.H - 73, 484, 34, '#09183cf2');
            ui.text(c, label, x, g.H - 50, 15, b.state === 'open' || b.defeated ? '#ffdf56' : '#fff', 'center', 458);
        }
        c.restore();
    }
    root.FrostfallArt = { back, front, boss, foreground, hud };
})(typeof window !== 'undefined' ? window : globalThis);

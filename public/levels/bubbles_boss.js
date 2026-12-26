/** Bubbles, the snow monster at the end of Frostfall. All times are gameplay frames. */
(function (root) {
    'use strict';
    const E = root.SonicEngine || require('../sonic-engine');
    const arena = { left: 8064, right: 9024, triggerX: 8192, floorY: 1184 };
    const attacks = ['volley', 'breath', 'frost', 'bite'];
    const duration = { volley: 126, breath: 90, frost: 108, bite: 54 };
    const clamp = (n, min, max) => Math.max(min, Math.min(max, n));
    function gates(t, locked) {
        for (const wall of t.peak.gates) wall.enabled = locked;
    }
    function create(t) {
        gates(t, false);
        return { ...arena, kind: 'bubbles', x: arena.left + 622, y: arena.floorY, facing: -1,
            active: false, defeated: false, hp: 6, maxHP: 6, age: 0, state: 'waiting',
            elapsed: 0, timer: 0, cycle: 0, attack: '', shots: [], emeralds: [],
            burrowing: false, frostbite: 0, flashTimer: 0 };
    }
    function enter(b, state, frames) {
        b.state = state; b.timer = frames; b.elapsed = 0;
    }
    function start(t, p) {
        const b = t.boss;
        b.active = true;
        gates(t, true);
        enter(b, 'intro', 120);
        // Even a jump over the star post gives the party the arena retry.
        const cp = t.checkpoints[t.checkpoints.length - 1];
        if (t.activeCheckpoint?.x !== cp.x) {
            t.activeCheckpoint = cp;
            p.emit('checkpoint', cp);
        }
        p.emit('bossAttack', { kind: 'arrival' });
    }
    function reset(t, p) {
        if (t.boss.active || t.boss.defeated) Object.assign(t.boss, create(t));
        if (p.x >= arena.triggerX) {
            for (const r of t.rings) if (r.x >= arena.left) r.collected = false;
            start(t, p);
        }
    }

    // The same anchors drive the face, hit tests, projectile launch and eye drops.
    function mouth(b) {
        const low = b.state === 'bite' || b.state === 'swallow' || b.state === 'open';
        return { x: b.x + b.facing * 30, y: b.floorY - (low ? 39 : 72) };
    }
    function eye(b, side) {
        const m = mouth(b);
        return { x: m.x + side * 27, y: m.y - 52 };
    }
    function breath(b) {
        const m = mouth(b);
        const reach = 408 * Math.min(1, b.elapsed / 22, Math.max(0, b.timer) / 16);
        return { ...m, reach, endY: b.floorY - 23 };
    }
    function surface(t, b, p) {
        if (!b.burrowing) return;
        b.burrowing = false;
        p.y = b.floorY - p.radii.height;
        p.groundSurface = t.mainFloor;
    }
    function burrow(t, b, p, input) {
        // Hold Down on a moving roll. Spin Dash, its release, and Jump keep
        // their normal controls. The second surface is below the top sensors.
        if (p.character !== 'rosie' || p.state !== E.STATE.ROLLING || !input.down ||
            input.jumpPressed || p.hurtPose || Math.abs(p.gsp) < .5) {
            surface(t, b, p);
        } else if (!b.burrowing && p.groundSurface === t.mainFloor) {
            b.burrowing = true;
            p.emit('burrow');
            p.y = t.peak.burrow.y1 - p.radii.height;
            p.groundSurface = t.peak.burrow;
            p.gsp = Math.sign(p.gsp) * Math.max(5.5, Math.abs(p.gsp));
        }
    }
    function strike(t, b, p) {
        surface(t, b, p);
        b.hp--; b.flashTimer = 48;
        p.state = E.STATE.AIRBORNE; p.groundSurface = null;
        p.xsp = p.x < b.x ? -4 : 4; p.ysp = -6.5;
        p.dropDashCharging = p.dropDashReady = p.jumped = p.springTwirl = false;
        p.emit('bossHit', b);
        if (b.hp) {
            // A bite can carry him all the way into a corner. Knock him
            // back across the snow so there's room to dodge the next volley.
            b.hitX = b.x;
            b.recoilX = b.attack === 'bite' ? b.left + 480 - b.facing * 142 : b.x;
            enter(b, 'hurt', 64);
            return;
        }
        b.emeralds = [-1, 1].map((side, i) => ({
            ...eye(b, side), index: 5 + i, vx: side * 2.45, vy: -5.8 - i, taken: false,
        }));
        enter(b, 'shatter', 0);
        b.defeated = true;
        p.score += 3000;
        t.popups.push({ x: b.x, y: b.y - 144, text: '+3000', life: 90 });
        p.emit('bossDefeat', b);
    }
    function drops(t, b, p, h) {
        if (b.state !== 'shatter') return;
        for (const q of b.emeralds) {
            if (q.taken) continue;
            // The gems visibly fall from their sockets. Run to catch either
            // one, or let them home in so a missed drop cannot block the exit.
            if (b.elapsed < 88) {
                q.x = clamp(q.x + q.vx * h, b.left + 30, b.right - 30);
                q.y += q.vy * h; q.vy += .21 * h;
                if (q.y >= b.floorY - 20) {
                    q.y = b.floorY - 20; q.vy *= -.42; q.vx *= .54;
                }
            } else {
                const f = Math.min(1, 20 * h / (Math.hypot(p.x - q.x, p.y - q.y) || 1));
                q.x += (p.x - q.x) * f;
                q.y += (p.y - q.y) * f;
            }
            if (b.elapsed > 24 && Math.hypot(q.x - p.x, q.y - p.y) < 29) {
                q.taken = true;
                p.collectEmerald(q.index);
                t.debris.push({ kind: 'ringSparkle', x: q.x, y: q.y, vx: 0, vy: 0, life: 16, maxLife: 16 });
            }
        }
        if (b.emeralds.every(q => q.taken)) {
            gates(t, false); b.active = false;
            enter(b, 'cleared', 0);
        }
    }
    function warn(b, p) {
        b.attack = attacks[b.cycle++ % attacks.length];
        b.facing = p.x < b.x ? -1 : 1;
        enter(b, 'warn', 64);
        p.emit('heatWarning');
    }
    function opening(b) {
        b.shots.length = 0;
        enter(b, 'open', 180);
    }
    function protectedPlayer(p) { return p.invulnTimer > 0 || p.invincTimer > 0 || p.hurtPose; }
    function applyFrost(t, b, p, x) {
        const exposed = !protectedPlayer(p) && !p.shield;
        t.hurtPlayer(p, x);
        if (exposed && p.invulnTimer > 0) {
            b.frostbite = 78;
            p.emit('frostbite');
        }
    }
    function projectiles(t, b, p, h) {
        const ice = b.state === 'frost';
        if (b.shots.length < (ice ? 1 : 3) && b.elapsed >= b.shots.length * 28) {
            const m = mouth(b);
            b.shots.push({ x: m.x, y: ice ? b.floorY - 17 : m.y,
                vx: b.facing * (ice ? 8 : 7.2), vy: ice ? 0 : .8, spent: false, ice });
            p.emit('bossAttack', { kind: ice ? 'frost' : 'fireball' });
        }
        for (const q of b.shots) {
            if (q.spent) continue;
            q.x += q.vx * h;
            q.y = Math.min(b.floorY - 17, q.y + q.vy * h);
            if (q.x < b.left || q.x > b.right) { q.spent = true; continue; }
            if (b.burrowing || Math.abs(p.x - q.x) > p.radii.width + 13 ||
                Math.abs(p.y - q.y) > p.radii.height + 13) continue;
            q.spent = true;
            if (ice) applyFrost(t, b, p, q.x);
            else t.hurtPlayer(p, q.x);
        }
    }
    function gulp(t, b, p, h) {
        const m = mouth(b);
        if (b.timer > 0) {
            // Use the common transport path to draw the player into his jaws.
            p.externalMotion = { x: (m.x - p.x) / Math.max(h, 4), y: (m.y - p.y) / Math.max(h, 4) };
            return;
        }
        p.x = m.x + b.facing * 62;
        t.hurtPlayer(p, b.x);
        opening(b);
    }
    function update(t, p, h, input = {}) {
        const b = t.boss;
        if (p.gameOver || p.state === E.STATE.DYING || t.capsule?.opened) return;
        if (!b.active && !b.defeated) start(t, p);
        b.age += h; b.elapsed += h;
        b.timer = Math.max(0, b.timer - h);
        b.flashTimer = Math.max(0, b.flashTimer - h);
        if (b.defeated) { drops(t, b, p, h); return; }

        // Keep even a high-speed roll within the seals between sensor casts.
        const x = clamp(p.x, b.left + 32, b.right - 32);
        if (x !== p.x) { p.x = x; p.xsp = p.gsp = 0; }
        if (b.frostbite > 0) {
            b.frostbite = Math.max(0, b.frostbite - h);
            if (p.grounded) p.controlLock = h;
        }
        if (b.state === 'swallow') { gulp(t, b, p, h); return; }
        burrow(t, b, p, input);
        if (b.state === 'intro' || b.state === 'hurt') {
            if (b.state === 'hurt') {
                const u = 1 - b.timer / 64;
                b.x = b.hitX + (b.recoilX - b.hitX) * u * (2 - u);
            }
            if (!b.timer) warn(b, p);
            return;
        }
        if (b.state === 'warn') {
            if (b.timer > 28) b.facing = p.x < b.x ? -1 : 1;
            if (!b.timer) {
                enter(b, b.attack, duration[b.attack]);
                p.emit('bossAttack', { kind: b.attack });
            }
            return;
        }
        const distance = Math.abs(p.x - b.x);
        const touches = distance < 75 + p.radii.width && p.y + p.radii.height > b.floorY - 118;
        if (b.state === 'open') {
            const digging = b.burrowing && p.groundSurface === t.peak.burrow && distance < 48;
            if (!p.hurtPose && (p.character === 'rosie' ? digging : touches && p.curled && p.state !== E.STATE.SPINDASH)) {
                strike(t, b, p);
            } else if (!b.timer) warn(b, p);
            return;
        }

        if (b.state === 'bite') {
            b.x = clamp(b.x + b.facing * 8 * h, b.left + 130, b.right - 130);
            const m = mouth(b);
            if (!b.burrowing && !protectedPlayer(p) && Math.abs(p.x - m.x) < 58 && Math.abs(p.y - m.y) < 44) {
                enter(b, 'swallow', 48);
                p.emit('swallow');
                gulp(t, b, p, h);
                return;
            }
        } else {
            if (b.state === 'breath') {
                const m = breath(b), dx = (p.x - m.x) * b.facing;
                const y = m.y + (m.endY - m.y) * Math.min(1, dx / 136);
                if (!b.burrowing && dx > 0 && dx < m.reach + p.radii.width &&
                    Math.abs(p.y - y) < p.radii.height + 20) t.hurtPlayer(p, b.x);
            } else projectiles(t, b, p, h);
            if (!b.burrowing && touches && !protectedPlayer(p)) t.hurtPlayer(p, b.x);
        }
        if (!b.timer) opening(b);
    }

    const api = { arena, create, reset, update, mouth, eye, breath };
    if (typeof module !== 'undefined') module.exports = api;
    root.BubblesBoss = api;
})(typeof window !== 'undefined' ? window : globalThis);

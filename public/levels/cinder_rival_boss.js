/** One continuous rival: expressway pursuit, warned boost/homing, then a fair arena duel. */
(function (root, factory) {
    const api = factory(root.SonicEngine || (typeof require === 'function' ? require('../sonic-engine') : null));
    if (typeof module === 'object' && module.exports) module.exports = api;
    root.CinderRivalBoss = api;
})(typeof window !== 'undefined' ? window : globalThis, function (E) {
    'use strict';
    const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
    const ARENA = { left: 9300, right: 10480, floorY: 560, triggerX: 9450 };
    function create() {
        return { kind: 'cinderRival', x: 800, y: 540, hp: 8, maxHP: 8, active: false, defeated: false,
            phase: 'race', state: 'waiting', timer: 0, age: 0, stateAge: 0, cycle: 0, speed: 0,
            vx: 0, vy: 0, facing: 1, flashTimer: 0, grace: 120, serial: null,
            aimX: 0, aimY: 0, locked: false, boostCount: 0, homingCount: 0, hits: 0,
            trail: [], trailTick: 0, victoryAwarded: false, lastPX: null, lastPY: null };
    }
    function enter(b, state, timer) { b.state = state; b.timer = timer; b.stateAge = 0; }
    function reset(t, p) {
        const b = t.boss;
        if (!b || b.kind !== 'cinderRival') return;
        Object.assign(b, create());
        // Clear camera bounds left by an earlier arena encounter.
        delete b.left; delete b.right; delete b.floorY;
        b.serial = p.placementSerial; b.x = p.x - 280; b.y = p.y + p.radii.height;
        b.active = p.x >= 1100;
        if (b.active) enter(b, 'cruise', 140);
        if (p.x >= ARENA.left) {
            startArena(t, b, p);
            b.x = 10030; b.y = ARENA.floorY; // Only checkpoint placement, never active pursuit.
        }
        for (const ring of t.rings) if (ring.x >= ARENA.left) ring.collected = false;
    }
    function startArena(t, b, p) {
        Object.assign(b, ARENA, { phase: 'arena', active: true, grace: 150, vx: 0, vy: 0 });
        enter(b, 'intro', 150); b.trail.length = 0;
        const cp = t.checkpoints.find(c => c.x === 9450);
        if (cp) { t.activeCheckpoint = cp; p.emit('checkpoint', cp); }
        p.emit('bossAttack', { kind: 'arrival' });
    }
    function pursue(t, b, p, h, boost = false) {
        const forward = Math.max(0, p.grounded ? p.gsp * Math.cos(p.angle) : p.xsp);
        const gap = p.x - b.x, target = b.grace ? 280 : 230;
        const wanted = clamp(forward + (gap - target) * .026 + (boost ? 5.8 : 0), 0, 20);
        b.speed += clamp(wanted - b.speed, -.75 * h, .28 * h);
        b.x += b.speed * h;
        // The rival uses his jet to follow upper routes; no teleport or hidden duplicate.
        const floor = t.z4a3.main.f(clamp(b.x, 0, t.endX));
        const targetY = Math.min(floor, p.y + p.radii.height);
        b.y += clamp(targetY - b.y, -4.8 * h, 4.8 * h);
        b.facing = 1;
    }
    function warnHoming(b, p) {
        b.locked = false; b.aimX = p.x; b.aimY = p.y;
        b.launchY = b.y; enter(b, 'homingWarn', 66); p.emit('heatWarning');
    }
    function launchHoming(b, p) {
        // Snapshot aim stops following for the final 24 warning frames, and throughout the dash.
        const dx = b.aimX - b.x, dy = b.aimY - (b.y - 24), distance = Math.hypot(dx, dy) || 1;
        const speed = Math.min(18, distance / 22);
        b.vx = dx / distance * speed; b.vy = dy / distance * speed;
        b.facing = Math.sign(dx) || 1; b.homingCount++;
        enter(b, 'homing', 22); p.emit('bossAttack', { kind: 'homing' });
    }
    function distanceToSegment(x0, y0, x1, y1) {
        const dx = x1 - x0, dy = y1 - y0, den = dx * dx + dy * dy;
        const u = den ? clamp(-(x0 * dx + y0 * dy) / den, 0, 1) : 0;
        return Math.hypot(x0 + dx * u, y0 + dy * u);
    }
    function contact(t, b, p, oldX, oldY) {
        if (b.grace || b.state === 'intro' || b.state === 'hurt' || b.defeated) return;
        const touching = distanceToSegment(oldX - (b.lastPX ?? p.x), oldY - 24 - (b.lastPY ?? p.y),
            b.x - p.x, b.y - 24 - p.y) < 22 + p.radii.width;
        if (!touching) return;
        if (b.phase === 'arena' && b.state === 'open' && p.curled && !p.hurtPose && b.flashTimer <= 0) {
            b.hp--; b.hits++; b.flashTimer = 65;
            p.state = E.STATE.AIRBORNE; p.groundSurface = null;
            p.ysp = -6.5; p.xsp = (p.x < b.x ? -1 : 1) * 3.2; p.jumped = false;
            p.dropDashCharging = p.dropDashReady = false; p.springTwirl = false;
            p.emit('bossHit', b); enter(b, 'hurt', 65);
            if (b.hp <= 0) {
                b.defeated = true; b.victoryAwarded = true; b.trail.length = 0;
                enter(b, 'defeated', 0); p.score += 3000; p.emit('bossDefeat', b);
                t.popups.push({ x: b.x, y: b.y - 65, text: '+3000', life: 100 });
            }
        } else if (b.state !== 'open') t.hurtPlayer(p, b.x);
        // Recovery is safe to approach on foot; only a curled strike deals a hit.
    }
    function step(t, b, p, h) {
        if (b.serial !== p.placementSerial) reset(t, p);
        if (p.gameOver || p.state === E.STATE.DYING || t.capsule?.opened || t.capsule?.cleared) return;
        b.age += h; b.stateAge += h; b.timer -= h;
        b.grace = Math.max(0, b.grace - h); b.flashTimer = Math.max(0, b.flashTimer - h);
        for (const q of b.trail) q.life -= h;
        while (b.trail.length && b.trail[0].life <= 0) b.trail.shift();
        if (b.defeated) return;
        if (!b.active) {
            if (p.x < 1100) return;
            b.active = true; b.x = p.x - 280; b.y = p.y + p.radii.height;
            b.grace = 120; enter(b, 'cruise', 140);
        }
        if (b.phase === 'race' && p.x >= ARENA.triggerX) startArena(t, b, p);
        const oldX = b.x, oldY = b.y;
        if (b.phase === 'arena') {
            // Shared camera consumes these bounds. Shared Player still owns movement and damage.
            if (p.x < b.left + 18) { p.x = b.left + 18; p.xsp = Math.max(0, p.xsp); p.gsp = Math.max(0, p.gsp); }
            if (p.x > b.right - 18) { p.x = b.right - 18; p.xsp = Math.min(0, p.xsp); p.gsp = Math.min(0, p.gsp); }
            if (b.state === 'intro') {
                b.x += clamp(10030 - b.x, -8 * h, 8 * h); b.y += clamp(560 - b.y, -5 * h, 5 * h);
                b.facing = -1;
                if (b.timer <= 0) enter(b, 'guard', 65);
            } else if (b.state === 'guard') {
                b.facing = p.x < b.x ? -1 : 1;
                b.y = b.floorY;
                if (b.timer <= 0) {
                    if (b.cycle % 2) warnHoming(b, p);
                    else { b.facing = p.x < b.x ? -1 : 1; enter(b, 'boostWarn', 54); p.emit('heatWarning'); }
                }
            } else if (b.state === 'boostWarn') {
                if (b.timer <= 0) { b.boostCount++; enter(b, 'boost', 48); p.emit('bossAttack', { kind: 'boost' }); }
            } else if (b.state === 'boost') {
                b.x = clamp(b.x + b.facing * 11 * h, b.left + 85, b.right - 85);
                if (b.timer <= 0 || b.x <= b.left + 85 || b.x >= b.right - 85) enter(b, 'open', 150);
            } else if (b.state === 'open' || b.state === 'hurt') {
                b.y += clamp(b.floorY - b.y, -5 * h, 5 * h);
                if (b.timer <= 0) { b.cycle++; enter(b, 'guard', 65); }
            }
        } else {
            if (!['homingWarn', 'homing'].includes(b.state)) pursue(t, b, p, h, b.state === 'boost');
            if (b.state === 'cruise' && b.timer <= 0 && !b.grace) {
                if (b.cycle % 2) warnHoming(b, p);
                else { enter(b, 'boostWarn', 54); p.emit('heatWarning'); }
            } else if (b.state === 'boostWarn' && b.timer <= 0) {
                b.boostCount++; enter(b, 'boost', 40); p.emit('bossAttack', { kind: 'boost' });
            } else if (b.state === 'boost' && b.timer <= 0) enter(b, 'recover', 100);
            else if (b.state === 'recover' && b.timer <= 0) { b.cycle++; enter(b, 'cruise', 110); }
        }
        if (b.state === 'homingWarn') {
            b.y += clamp(b.launchY - 105 - b.y, -3.5 * h, 3.5 * h);
            // Forward drift retains a threatening gap without changing the fixed launch target.
            if (b.phase === 'race') b.x += Math.max(0, p.xsp) * .78 * h;
            if (!b.locked) { b.aimX = p.x; b.aimY = p.y; if (b.timer <= 24) b.locked = true; }
            if (b.timer <= 0) launchHoming(b, p);
        } else if (b.state === 'homing') {
            b.x += b.vx * h; b.y += b.vy * h;
            if (b.phase === 'arena') b.x = clamp(b.x, b.left + 85, b.right - 85);
            if (b.timer <= 0) enter(b, b.phase === 'arena' ? 'open' : 'recover', b.phase === 'arena' ? 150 : 100);
        }
        if ((b.state === 'boost' || b.state === 'homing') && b.age >= b.trailTick) {
            b.trail.push({ x: b.x, y: b.y, life: 12, facing: b.facing }); b.trailTick = b.age + 3;
            if (b.trail.length > 6) b.trail.shift();
        }
        contact(t, b, p, oldX, oldY);
        b.lastPX = p.x; b.lastPY = p.y;
    }
    function update(t, p, h = 1) {
        if (!t.boss || !Number.isFinite(h) || h <= 0) return;
        const n = Math.ceil(Math.min(h, 15));
        for (let i = 0; i < n; i++) step(t, t.boss, p, Math.min(h, 15) / n);
    }
    function hint(b) {
        if (b.defeated) return 'RIVAL DOWN!  FREE THE ANIMALS →';
        if (!b.active) return 'RUN THE EXPRESSWAY — A RIVAL IS CLOSING IN';
        if (b.state === 'intro') return 'RACE FINISHED — DODGE, THEN SPIN INTO HIM';
        if (b.state === 'boostWarn') return 'BOOST INCOMING — JUMP OVER HIM!';
        if (b.state === 'homingWarn') return b.locked ? 'TARGET LOCKED — MOVE AWAY!' : 'HOMING ATTACK — WATCH THE RED TARGET';
        if (b.state === 'open') return 'OVERHEATED!  JUMP / SPIN INTO HIM';
        return b.phase === 'race' ? 'RACE TO THE WATERFRONT →' : 'DODGE HIS ATTACK — STRIKE WHEN HE OVERHEATS';
    }
    return { create, reset, update, hint, ARENA };
});

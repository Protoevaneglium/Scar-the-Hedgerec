'use strict';
// The simulated route and real browser send the same directional and jump inputs.
module.exports = function frostfallControls(p) {
    const t = p.terrain, b = t.boss;
    let left = false, right = false, down = false, jump = false;
    if (b.defeated) {
        const dx = t.capsule.x - p.x;
        // Approach the narrow plunger slowly and brake above it.
        const speed = p.grounded ? p.gsp : p.xsp;
        if (dx > 155) right = true;
        else if (p.grounded && dx > 90 && speed > 2) left = true;
        else {
            jump = p.grounded && dx < 115 && !t.capsule.opened && p.groundSurface !== t.capsule.buttonTopSurf;
            const target = Math.max(-2.6, Math.min(2.6, dx * .055));
            left = speed > target + .07; right = speed < target - .07;
        }
    } else if (!b.active) {
        jump = p.grounded && t.spikeClusters.some(s => s.x - p.x > 32 && s.x - p.x < 118 && Math.abs(s.y - p.y) < 90);
        down = p.gsp > 3 && t.enemies.some(en => en.alive && en.kind === 'crab' && en.x - p.x > 0 && en.x - p.x < 118)
            || t.breakableWalls.some(w => !w.broken && w.x - p.x > 0 && w.x - p.x < 86 && Math.abs(w.y - p.y) < 50);
        right = true;
    } else if (b.state === 'open') {
        right = b.x > p.x; left = !right;
        if (p.character === 'rosie') down = true;
        else jump = p.grounded && Math.abs(b.x - p.x) < 159;
    } else {
        left = true;
        jump = p.grounded && b.shots.some(q => !q.spent && q.x > p.x && q.x - p.x < 104);
    }
    return { left, right, down, jumpPressed: jump, jumpHeld: jump || p.jumped };
};

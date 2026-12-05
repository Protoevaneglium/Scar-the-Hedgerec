/** Input-only playtest driver; observes the same positions/cues visible to a player. */
'use strict';
module.exports = function controls(p) {
    const t = p.terrain, b = t.boss;
    if (b.defeated) {
        const dx = t.capsule.x - p.x;
        return { right: dx > 8, left: dx < -8, jumpPressed: p.grounded && Math.abs(dx) < 130, jumpHeld: true };
    }
    if (b.phase === 'race') {
        const danger = t.fireZones.some(z => z.x0 - p.x < 110 && z.x1 > p.x - 10)
            || t.enemies.some(e => e.alive && Math.abs(e.y - p.y) < 65 && e.x > p.x - 20 && e.x - p.x < 100)
            || b.state === 'boost' && Math.abs(p.x - b.x) < 130;
        return { right: true, jumpPressed: p.grounded && danger, jumpHeld: danger };
    }
    const dx = b.x - p.x, distance = Math.abs(dx);
    if (b.state === 'intro') return {};
    if (b.state === 'open') return { right: dx > 10, left: dx < -10,
        down: p.grounded && Math.abs(p.gsp) > 2 && distance < 100, jumpPressed: p.grounded && distance < 30, jumpHeld: true };
    if (b.state === 'homingWarn' || b.state === 'homing') {
        const dir = b.aimX < (b.left + b.right) / 2 ? 1 : -1;
        return { right: dir > 0, left: dir < 0 };
    }
    if (b.state === 'boost') return { jumpPressed: p.grounded && distance < 180, jumpHeld: true };
    // Wait within striking reach, leaving room to evade toward the arena center.
    const target = Math.max(b.left + 100, Math.min(b.right - 100, b.x + (p.x < b.x ? -170 : 170)));
    return { right: p.x < target - 12, left: p.x > target + 12 };
};

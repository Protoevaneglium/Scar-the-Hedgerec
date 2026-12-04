/** Input-only route driver: reads visible hazards and uses the ordinary Jump. */
'use strict';
module.exports = function dodge(p) {
    const t = p.terrain, s = t.z4a2.chase;
    const danger = t.fireZones.some(z => z.x0 - p.x < 100 && z.x1 > p.x - 10)
        || t.spikeClusters.some(z => z.x > p.x - 15 && z.x - p.x < 110 && Math.abs(z.y - p.y) < 80)
        || (s?.projectiles || []).some(d => d.age >= -10 && !d.hit && d.kind !== 'sign' && d.x > p.x - 15 && d.x - p.x < 130)
        || t.enemies.some(e => e.alive && Math.abs(e.y - p.y) < 65 && e.x > p.x - 15 && e.x - p.x < 105);
    return { right: true, jumpHeld: true, jumpPressed: p.grounded && danger };
};

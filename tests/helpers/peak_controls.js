'use strict';
// The same controls drive the headless routes and the browser's key listeners.
module.exports = function peakControls(p) {
    const jump = p.grounded && p.terrain.spikeClusters.some(s =>
        s.x - p.x > 35 && s.x - p.x < 100 && Math.abs(s.y - p.y) < 76);
    const roll = p.gsp > 4 && [[6450, 6950], [18450, 18800], [19950, 20260]]
        .some(([a, b]) => p.x > a && p.x < b);
    return { right: true, down: roll, jumpPressed: jump, jumpHeld: jump || p.jumped };
};

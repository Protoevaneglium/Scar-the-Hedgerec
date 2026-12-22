/** Original Magma Coil score: 150 BPM pursuit ostinato, glass bells and rising major-key resolve. */
'use strict';
const fs = require('fs'), path = require('path');
const rate = 32000, beat = 60 / 150, frames = Math.round(rate * beat * 64), tau = 2 * Math.PI;
const left = new Float32Array(frames), right = new Float32Array(frames);
let seed = 0x5151;
const noise = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 2147483648 - 1; };
function add(at, duration, pan, fn) {
    const start = Math.round(at * beat * rate), l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2);
    for (let i = 0; i < duration * rate; i++) { const t = i / rate, n = (start + i) % frames, v = fn(t); left[n] += v * l; right[n] += v * r; }
}
function note(at, pitch, length, volume, voice, pan = 0) {
    const f = 440 * 2 ** ((pitch - 69) / 12), duration = length * beat;
    add(at, duration + .07, pan, t => {
        const env = Math.min(1, t / .005) * Math.max(0, 1 - Math.max(0, t - duration) / .07);
        const p = tau * f * t;
        const signal = voice === 'bass' ? Math.tanh(2 * Math.sin(p) + .3 * Math.sin(2 * p))
            : voice === 'chord' ? Math.tanh(Math.sin(p) + .5 * Math.sin(2 * p) + .3 * Math.sin(3 * p))
            : Math.sin(p + 2.2 * Math.exp(-t * 5) * Math.sin(p * 2));
        return signal * env * volume;
    });
}
const progression = [38,38,34,36,38,41,31,33,34,36,38,38,31,34,33,33];
const hook = [0,3,7,12,14,15,14,12,10,7,3,7,0,3,7,10];
for (let bar = 0; bar < 16; bar++) {
    const base = progression[bar], at = bar * 4;
    const third = [34,36,41,33].includes(base) ? 4 : 3;
    for (const i of [0,2,3,6,8,10,12,15])
        note(at + i / 4, base + (i === 3 || i === 15 ? 12 : i === 10 ? 7 : 0), .21, .21, 'bass');
    for (const i of [0,1.5,2.75]) {
        note(at + i, base + 12, .38, .066, 'chord', -.55);
        note(at + i, base + 12 + third, .38, .055, 'chord', .55);
    }
    for (let i = 0; i < 8; i++) {
        const step = hook[(i + bar * 8) % 16];
        if (i !== 1 && i !== 5) note(at + i / 2, 62 + step + (bar >= 8 ? 5 : 0), i % 4 ? .36 : .82, .125, 'lead');
        note(at + i / 2 + .25, base + 24 + [0,third,7,12,19,12,7,third][i], .17, .064, 'lead', i % 2 ? .7 : -.7);
    }
    for (let i = 0; i < 4; i++) {
        add(at + i, .2, 0, t => Math.sin(tau * (47 * t + 7 * (1 - Math.exp(-t * 35)))) * Math.exp(-t * 22) * .48);
        if (i % 2) add(at + i, .18, .1, t => (noise() * .21 + Math.sin(tau * 190 * t) * .13) * Math.exp(-t * 24));
    }
    for (let i = 0; i < 8; i++) add(at + i / 2, .06, i % 2 ? .5 : -.5, t => noise() * Math.exp(-t * 70) * .08);
    if (bar % 4 === 3) for (let i = 0; i < 4; i++) add(at + 3 + i / 4, .1, -.4 + i * .25, t => Math.sin(tau * (120 - i * 13) * t) * Math.exp(-t * 30) * .22);
}
const dryL = left.slice(), dryR = right.slice(), delay = Math.round(beat * .75 * rate);
let peak = 0;
for (let i = 0; i < frames; i++) {
    left[i] = Math.tanh((left[i] + dryR[(i - delay + frames) % frames] * .13) * 1.2);
    right[i] = Math.tanh((right[i] + dryL[(i - delay + frames) % frames] * .13) * 1.2);
    peak = Math.max(peak, Math.abs(left[i]), Math.abs(right[i]));
}
const wav = Buffer.alloc(44 + frames * 4), gain = .88 / peak;
wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(rate, 24); wav.writeUInt32LE(rate * 4, 28); wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(frames * 4, 40);
for (let i = 0; i < frames; i++) { wav.writeInt16LE(Math.round(left[i] * gain * 32767), 44 + i * 4); wav.writeInt16LE(Math.round(right[i] * gain * 32767), 46 + i * 4); }
const destination = path.resolve(__dirname, '../public/assets/magma_coil.wav');
fs.writeFileSync(destination, wav);
console.log(JSON.stringify({ destination, bpm: 150, seconds: frames / rate, bytes: wav.length }));

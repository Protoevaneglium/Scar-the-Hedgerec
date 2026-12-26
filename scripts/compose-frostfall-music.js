/** Frostfall — a looping 24-bar score for glass bells, FM brass and low toms. */
'use strict';
const fs = require('fs'), path = require('path');
const sampleRate = 32000, bpm = 160, beat = 60 / bpm, bars = 24;
const size = sampleRate * beat * 4 * bars, tau = 2 * Math.PI;
const left = new Float32Array(size), right = new Float32Array(size);
let seed = 531;
function noise() {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2147483648 - 1;
}
// Wrap the tails of the final bar back over the downbeat.
function mix(start, seconds, pan, voice) {
    const offset = Math.round(start * beat * sampleRate);
    const l = Math.sqrt((1 - pan) / 2), r = Math.sqrt((1 + pan) / 2);
    for (let i = 0; i < seconds * sampleRate; i++) {
        const v = voice(i / sampleRate), index = (offset + i) % size;
        left[index] += l * v; right[index] += r * v;
    }
}
function note(start, pitch, beats, volume, instrument, pan = 0) {
    const duration = beats * beat, frequency = 440 * 2 ** ((pitch - 69) / 12);
    const release = instrument === 'bell' ? .29 : .055;
    mix(start, duration + release, pan, t => {
        const phase = tau * frequency * t;
        const envelope = Math.min(1, t * 200, (duration + release - t) / release);
        let v;
        if (instrument === 'bell') {
            v = Math.sin(phase + 2.5 * Math.exp(-t * 15) * Math.sin(phase * 3.01)) * Math.exp(-4 * t);
        } else if (instrument === 'bass') {
            v = Math.tanh(1.45 * Math.sin(phase) + .6 * Math.sin(2 * phase + .4) + .2 * Math.sin(3 * phase));
        } else {
            const vibrato = Math.sin(t * 32) * Math.min(.22, t);
            v = Math.sin(phase + vibrato + (1.1 + .8 * Math.exp(-9*t)) * Math.sin(phase * 2)) + .28 * Math.sin(phase * .5);
        }
        return v * volume * envelope;
    });
}
const chords = [
    [40, 3, 7], [36, 4, 7], [38, 4, 7], [35, 4, 7],
    [40, 3, 7], [43, 4, 7], [33, 3, 7], [35, 4, 7],
    [36, 4, 7], [38, 4, 7], [40, 3, 7], [43, 4, 7],
    [36, 4, 7], [33, 3, 7], [42, 3, 6], [35, 4, 7],
    [40, 3, 7], [40, 3, 7], [38, 4, 7], [38, 4, 7],
    [36, 4, 7], [33, 3, 7], [35, 4, 7], [35, 4, 7],
];
// [sixteenth, scale degree in the chord, length in sixteenths]
const phrases = [
    [[0,2,3],[3,3,2],[6,1,4],[11,2,1],[12,3,3]],
    [[1,4,4],[7,3,1],[9,2,2],[12,1,2],[15,0,1]],
    [[0,1,2],[2,2,5],[8,3,3],[12,2,1],[14,1,2]],
    [[0,2,2],[3,1,2],[6,0,6],[13,3,2]],
    [[0,3,6],[7,4,2],[10,2,5]],
    [[0,4,4],[6,3,2],[9,4,2],[12,5,4]],
    [[0,4,2],[2,3,3],[6,2,2],[9,1,4],[14,2,1]],
    [[0,3,5],[6,1,3],[10,2,5]],
];
for (let bar = 0; bar < bars; bar++) {
    const [base, third, fifth] = chords[bar], at = bar * 4;
    const steps = [0, third, fifth, 12, 12 + third, 12 + fifth];
    for (const k of [0, 3, 5, 6, 8, 10, 13, 15])
        note(at + k / 4, base + (k === 5 || k === 13 ? 12 : k === 10 ? fifth : 0), .19, .23, 'bass');
    const phrase = (bar >= 8 && bar < 16 ? 4 : 0) + bar % 4;
    for (const [k, degree, length] of phrases[phrase])
        note(at + k / 4, base + 24 + steps[degree], length * .23, .16, bar < 8 ? 'bell' : 'brass', -.09);
    for (let i = 0; i < 8; i++) {
        const k = [0, 2, 4, 3, 2, 1, 3, 4][i];
        note(at + i / 2 + .25, base + 24 + steps[k], .24, .084, 'bell', i % 2 ? .7 : -.7);
    }
    for (const k of [0, 1.5, 2, 3.25])
        mix(at + k, .24, 0, t => .48 * Math.sin(tau * (51 * t + 5 * (1 - Math.exp(-48*t)))) * Math.exp(-22*t));
    for (const k of [1, 3])
        mix(at + k, .19, .14, t => (.25 * noise() + .16 * Math.sin(172 * tau * t)) * Math.exp(-21*t));
    for (let i = 0; i < 8; i++) mix(at + i / 2, .09, -.36, t => .092 * noise() * Math.exp(-54*t));
    if (bar % 4 === 3) for (let i = 0; i < 4; i++)
        mix(at + 3 + i / 4, .28, -.4 + i * .25, t => Math.sin(tau * (156 - 14*i) * t) * .21 * Math.exp(-17*t));
}
const wav = Buffer.alloc(44 + size * 4), delay = Math.round(beat * sampleRate * .75);
wav.write('RIFF'); wav.writeUInt32LE(wav.length - 8, 4); wav.write('WAVEfmt ', 8);
wav.writeUInt32LE(16, 16); wav.writeUInt16LE(1, 20); wav.writeUInt16LE(2, 22);
wav.writeUInt32LE(sampleRate, 24); wav.writeUInt32LE(sampleRate * 4, 28);
wav.writeUInt16LE(4, 32); wav.writeUInt16LE(16, 34);
wav.write('data', 36); wav.writeUInt32LE(size * 4, 40);
for (let i = 0; i < size; i++) {
    const j = (i + size - delay) % size;
    wav.writeInt16LE(Math.round(30500 * Math.tanh(1.25 * left[i] + .18 * right[j])), 44 + i * 4);
    wav.writeInt16LE(Math.round(30500 * Math.tanh(1.25 * right[i] + .18 * left[j])), 46 + i * 4);
}
fs.writeFileSync(path.resolve(__dirname, '../public/assets/frostfall.wav'), wav);
console.log('Wrote Frostfall at ' + bpm + ' BPM (' + size / sampleRate + 's).');

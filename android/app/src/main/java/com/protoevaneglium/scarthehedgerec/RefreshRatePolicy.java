package com.protoevaneglium.scarthehedgerec;

/** Prefer the fastest supported 60-120 Hz mode without changing resolution. */
final class RefreshRatePolicy {
    private RefreshRatePolicy() {}
    static float choose(float[] supported) {
        float best = 0;
        for (float rate : supported) {
            // Fractional 59.94 / 119.88 Hz displays are valid targets.
            if (Float.isFinite(rate) && rate >= 59 && rate <= 120.5f && rate > best) best = rate;
        }
        return best; // Zero leaves unsupported displays under system control.
    }
}

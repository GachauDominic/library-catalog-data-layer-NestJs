import { catalogIteration } from "../helpers.ts";

declare const __ENV: Record<string, string | undefined>;

const baselineVus: number = Number(__ENV.BASELINE_VUS || 5);
const peakVus: number = Number(__ENV.PEAK_VUS || 100);

export const options = {
  stages: [
    { duration: __ENV.WARM_UP || "1m", target: baselineVus },
    { duration: __ENV.SPIKE_UP || "10s", target: peakVus },
    { duration: __ENV.SPIKE_HOLD || "1m", target: peakVus },
    { duration: __ENV.SPIKE_DOWN || "10s", target: baselineVus },
    { duration: __ENV.COOLDOWN || "1m", target: baselineVus },
    { duration: "10s", target: 0 },
  ],
};

export default function spike(): void {
  catalogIteration();
}

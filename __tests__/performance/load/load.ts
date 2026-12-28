import { catalogIteration, THRESHOLDS } from "../helpers.ts";

declare const __ENV: Record<string, string | undefined>;

const targetVus: number = Number(__ENV.TARGET_VUS || 20);

export const options = {
  stages: [
    { duration: __ENV.RAMP_UP || "1m", target: targetVus },
    { duration: __ENV.HOLD || "3m", target: targetVus },
    { duration: __ENV.RAMP_DOWN || "1m", target: 0 },
  ],
  thresholds: THRESHOLDS,
};

export default function load(): void {
  catalogIteration();
}

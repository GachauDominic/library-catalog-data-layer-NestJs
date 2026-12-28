import { catalogIteration, THRESHOLDS } from "../helpers.ts";

declare const __ENV: Record<string, string | undefined>;

const targetVus: number = Number(__ENV.TARGET_VUS || 10);

export const options = {
  stages: [
    { duration: __ENV.RAMP_UP || "2m", target: targetVus },
    { duration: __ENV.HOLD || "30m", target: targetVus },
    { duration: __ENV.RAMP_DOWN || "2m", target: 0 },
  ],
  thresholds: THRESHOLDS,
};

export default function soak(): void {
  catalogIteration();
}

import type { Config } from "jest";

const config: Config = {
  testEnvironment: "node",
  verbose: true,
  testMatch: ["<rootDir>/tests/**/*.test.ts"],
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+\\.ts$": "<rootDir>/tests/jest-typescript-transformer.ts",
  },
};

export default config;

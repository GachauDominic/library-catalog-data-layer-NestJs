import type { Config } from "jest";

const config: Config = {
  testEnvironment: "node",
  verbose: true,
  testMatch: ["<rootDir>/__tests__/**/*.test.ts"],
  extensionsToTreatAsEsm: [".ts"],
  moduleNameMapper: {
    "^(\\.{1,2}/.*)\\.js$": "$1",
  },
  transform: {
    "^.+\\.ts$": "<rootDir>/__tests__/jest-typescript-transformer.ts",
  },
};

export default config;

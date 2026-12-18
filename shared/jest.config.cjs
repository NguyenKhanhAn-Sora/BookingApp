const path = require("node:path");

module.exports = {
  testEnvironment: "node",
  testMatch: ["<rootDir>/**/*.test.ts"],
  transform: { "^.+\\.tsx?$": ["ts-jest", { tsconfig: path.resolve(__dirname, "../apps/api/tsconfig.json") }] },
};

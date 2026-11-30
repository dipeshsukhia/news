module.exports = {
  testEnvironment: "jsdom",
  testMatch: ["<rootDir>/src/**/*.jest.tsx"],
  setupFilesAfterEnv: ["<rootDir>/src/setupJest.ts"],
  moduleNameMapper: {
    "\\.(png|jpe?g|gif|webp|svg)$": "<rootDir>/src/test/fileMock.cjs",
  },
  transform: {
    "^.+\\.[jt]sx?$": ["@swc/jest", {
      jsc: {
        parser: { syntax: "typescript", tsx: true },
        transform: { react: { runtime: "automatic" } },
        target: "es2022",
      },
      module: { type: "commonjs" },
    }],
  },
};

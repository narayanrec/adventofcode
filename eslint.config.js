// Standalone flat config: run with `npx eslint@9 <file>` (no package.json needed).
module.exports = [
  {
    files: ["**/*.js"],
    languageOptions: {
      ecmaVersion: "latest",
      sourceType: "commonjs",
      globals: { require: "readonly", module: "writable", __dirname: "readonly", console: "readonly", process: "readonly" },
    },
    rules: {
      "no-undef": "error",
      "no-unused-vars": ["error", { args: "none" }],
      "no-unreachable": "error",
      "no-dupe-keys": "error",
      "no-const-assign": "error",
      "no-self-assign": "error",
      "no-constant-condition": "error",
      eqeqeq: "error",
      "prefer-const": "error",
    },
  },
];

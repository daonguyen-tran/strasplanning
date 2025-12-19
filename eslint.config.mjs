import js from "@eslint/js";
import globals from "globals";
import pluginReact from "eslint-plugin-react";

export default [
  js.configs.recommended,
  {
    // Node.js files (backend, scripts, config)
    files: [
      "*.js",
      "*.cjs",
      "scripts/**/*.js",
      "prisma/**/*.js",
      "src/main/**/*.js",
      "database.js",
      "index.js",
      "preload.js",
      "**/postcss.config.js",
      "**/tailwind.config.js",
    ],
    languageOptions: {
      globals: {
        ...globals.node,
      },
      ecmaVersion: "latest",
      sourceType: "commonjs",
    },
    rules: {
      "no-unused-vars": "warn",
      "no-undef": "error",
      "no-unreachable": "warn",
      "no-useless-catch": "warn",
    },
  },
  {
    // React files (frontend)
    files: ["src/**/*.{js,jsx}"],
    ...pluginReact.configs.flat.recommended,
    languageOptions: {
      ...pluginReact.configs.flat.recommended.languageOptions,
      globals: {
        ...globals.browser,
        // Electron renderer process globals
        require: "readonly",
        process: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
        module: "readonly",
        exports: "readonly",
      },
      ecmaVersion: "latest",
      sourceType: "module",
      parserOptions: {
        ecmaFeatures: {
          jsx: true,
        },
      },
    },
    settings: {
      react: {
        version: "detect",
      },
    },
    rules: {
      ...pluginReact.configs.flat.recommended.rules,
      "react/prop-types": "off",
      "react/react-in-jsx-scope": "off",
      "react/no-unescaped-entities": "warn",
      "no-unused-vars": "warn",
      "no-undef": "error",
      "react/jsx-no-undef": "error",
    },
  },
  {
    // Web Workers
    files: ["**/*.worker.js", "**/workers/**/*.js"],
    languageOptions: {
      globals: {
        ...globals.worker,
        // External libraries loaded via importScripts
        Fuse: "readonly",
      },
    },
    rules: {
      "no-unused-vars": "warn",
    },
  },
  {
    // Test files
    files: ["**/*.test.{js,jsx}", "**/*.spec.{js,jsx}"],
    languageOptions: {
      globals: {
        ...globals.jest,
      },
    },
  },
  {
    // Ignore build output and dependencies
    ignores: [
      "build/**",
      "release/**",
      "node_modules/**",
      ".gitlab-ci-local/**",
      "coverage/**",
    ],
  },
];

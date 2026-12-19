import nodeResolve from "@rollup/plugin-node-resolve";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import esbuild from "rollup-plugin-esbuild";
import { babel } from "@rollup/plugin-babel"; 
import webAwesomeCompatibility from "./build/rollup-webawesome.mjs";

const dev = process.env.ROLLUP_WATCH;

const tsPluginOptions = {
  include: ["**/*.ts", "**/*.tsx"],
  exclude: ["**/*.d.ts"],
};

export default [
  {
    input: "src/main.ts",
    output: {
      file: "custom_components/uix/uix.js",
      format: "es",
    },
    plugins: [
      webAwesomeCompatibility(),
      nodeResolve(),
      commonjs(),
      json(),
      esbuild({ // 2. Replace typescript() with esbuild()
        minify: !dev,
        target: 'es2017',
        tsconfig: './tsconfig.json'
      }),
      babel({ 
        presets: [["@babel/preset-env", { modules: false }, "@babel/preset-typescript"]], 
        babelHelpers: "bundled",
        extensions: [".js", ".jsx", ".ts", ".tsx"] // Ensure it targets TS files
      }),
    ],
  },
  {
    input: "src/frame/main-frame.ts",
    output: {
      file: "custom_components/uix/uixFrame.js",
      format: "es",
    },
    plugins: [
      webAwesomeCompatibility(),
      nodeResolve(),
      commonjs(),
      json(),
      esbuild({ // 2. Replace typescript() with esbuild()
        minify: !dev,
        target: 'es2017',
        tsconfig: './tsconfig.json'
      }),
      babel({ 
        presets: [["@babel/preset-env", { modules: false }, "@babel/preset-typescript"]], 
        babelHelpers: "bundled",
        extensions: [".js", ".jsx", ".ts", ".tsx"] // Ensure it targets TS files
      }),
    ],
  },
  {
    input: "src/tools/panel.ts",
    output: { file: "custom_components/uix/uixToolsPanel.js", format: "es", inlineDynamicImports: true },
    plugins: [nodeResolve(), commonjs(), json(), esbuild({ minify: !dev, target: "es2017", tsconfig: "./tsconfig.json" }),
      babel({ presets: [["@babel/preset-env", { modules: false }, "@babel/preset-typescript"]], babelHelpers: "bundled", extensions: [".js", ".jsx", ".ts", ".tsx"] })],
  },
  {
    input: "src/custom-sidebar-panel.ts",
    output: {
      file: "custom_components/uix/uixCustomSidebarPanel.js",
      format: "es",
    },
    plugins: [
      nodeResolve(),
      commonjs(),
      json(),
      esbuild({
        minify: !dev,
        target: 'es2017',
        tsconfig: './tsconfig.json'
      }),
      babel({
        presets: [["@babel/preset-env", { modules: false }, "@babel/preset-typescript"]],
        babelHelpers: "bundled",
        extensions: [".js", ".jsx", ".ts", ".tsx"]
      }),
    ],
  },
];

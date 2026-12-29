import webAwesomeCompatibility from "./webawesome-compatibility.mjs";

export function createBuild(input, file, { webAwesome = false } = {}) {
  const watch = Boolean(process.env.ROLLDOWN_WATCH);
  return {
    input,
    platform: "browser",
    tsconfig: "./tsconfig.json",
    transform: { target: "es2017" },
    output: { file, format: "esm", minify: !watch, codeSplitting: false },
    plugins: webAwesome ? [webAwesomeCompatibility()] : [],
  };
}

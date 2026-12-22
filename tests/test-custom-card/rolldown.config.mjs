import { createBuild } from "../../build/rolldown-config.mjs";

export default createBuild(
  "tests/test-custom-card/src/my-awesome-card.ts",
  "tests/test-custom-card/dist/my-awesome-card.js",
);

import { createBuild } from "./build/rolldown-config.mjs";

export default [
  createBuild("src/main.ts", "custom_components/uix/uix.js", { webAwesome: true }),
  createBuild("src/frame/main-frame.ts", "custom_components/uix/uixFrame.js", { webAwesome: true }),
  createBuild("src/tools/panel.ts", "custom_components/uix/uixToolsPanel.js"),
  createBuild("src/custom-sidebar-panel.ts", "custom_components/uix/uixCustomSidebarPanel.js"),
];

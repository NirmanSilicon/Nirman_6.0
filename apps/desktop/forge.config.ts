import type { ForgeConfig } from "@electron-forge/shared-types";
import { MakerZIP } from "@electron-forge/maker-zip";
import { MakerSquirrel } from "@electron-forge/maker-squirrel";
import { VitePlugin } from "@electron-forge/plugin-vite";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const currentDir = path.dirname(fileURLToPath(import.meta.url));
const pkgJsonPath = path.resolve(currentDir, "package.json");
const pkgJson = JSON.parse(fs.readFileSync(pkgJsonPath, "utf8")) as { version?: string };
const appVersion = pkgJson.version || "0.1.0";

const sidecarDir = path.resolve(currentDir, "../../sidecar/dist/docuready_sidecar");
const extraTessdataDir = path.resolve(currentDir, "../../sidecar/tessdata_extra");
const extraResources = [sidecarDir];
if (fs.existsSync(extraTessdataDir)) {
  extraResources.push(extraTessdataDir);
}

const iconCandidates = [
  path.resolve(currentDir, "assets/icon.ico"),
  path.resolve(currentDir, "resources/icon.ico")
];
const windowsIconPath = iconCandidates.find((candidate) => fs.existsSync(candidate));

const config: ForgeConfig = {
  packagerConfig: {
    asar: true,
    name: "DocuReady",
    executableName: "DocuReady",
    appBundleId: "org.docuready.desktop",
    appCategoryType: "public.app-category.productivity",
    ...(windowsIconPath ? { icon: windowsIconPath } : {}),
    extraResource: extraResources
  },
  makers: [
    new MakerSquirrel({
      name: "DocuReady",
      title: "DocuReady",
      authors: "DocuReady Contributors",
      owners: "DocuReady Contributors",
      description: "Local-first document readiness and pre-submission verification workbench",
      version: appVersion,
      exe: "DocuReady.exe",
      setupExe: `DocuReady-${appVersion}-Setup.exe`,
      noMsi: true,
      ...(windowsIconPath ? { setupIcon: windowsIconPath } : {})
    }),
    new MakerZIP({}, ["win32"])
  ],
  plugins: [
    new VitePlugin({
      build: [
        { entry: "src/main.ts", config: "vite.main.config.ts" },
        { entry: "src/preload.ts", config: "vite.preload.config.ts" }
      ],
      renderer: [
        { name: "main_window", config: "vite.renderer.config.ts" }
      ]
    })
  ]
};

export default config;

// The browser loads these at runtime, so they must be served by the app and match the installed package version.
import { cpSync } from "node:fs";

cpSync("node_modules/@mediapipe/tasks-vision/wasm", "public/mediapipe", { recursive: true });

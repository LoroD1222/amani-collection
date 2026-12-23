import { chromium, webkit } from "playwright";
export const base = process.env.BASE_URL || "http://127.0.0.1:3124";
export const launch = async (engine = "chromium") =>
  (engine === "chromium" ? chromium : webkit).launch({
    executablePath: process.env[engine.toUpperCase() + "_PATH"] || undefined,
  });

/** The script-tag build: mounts on load, set up by data- attributes. */
import { mountBlub } from "./mount";

// Only readable while the script first runs.
const data = (document.currentScript as HTMLScriptElement | null)?.dataset;

const start = () => {
  const blub = mountBlub({
    size: Number(data?.size) || undefined,
    position: data?.position === "bottom-left" ? "bottom-left" : "bottom-right",
    persist: data?.persist !== "false",
  });
  Object.assign(window, { Blub: { mountBlub, blub } });
};

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", start, { once: true });
else start();

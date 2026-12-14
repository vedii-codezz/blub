/** The script-tag build: mounts on load, set up by data- attributes. */
import { COMPANION } from "../game/config";
import type { Silliness } from "./behaviour";
import type { Chatty } from "./chatter";
import { mountBlub } from "./mount";

// Only readable while the script first runs.
const data = (document.currentScript as HTMLScriptElement | null)?.dataset;
const level = data?.silliness ?? "";
const chatty = data?.chatty ?? "";

const start = () => {
  const blub = mountBlub({
    size: Number(data?.size) || undefined,
    position: data?.position === "bottom-left" ? "bottom-left" : "bottom-right",
    silliness: Object.hasOwn(COMPANION.silliness, level)
      ? (level as Silliness)
      : "normal",
    chatty: ["off", "often"].includes(chatty) ? (chatty as Chatty) : "rarely",
    follow: data?.follow !== "false",
    props: data?.props !== "false",
    persist: data?.persist !== "false",
  });
  Object.assign(window, { Blub: { mountBlub, blub } });
};

if (document.readyState === "loading")
  document.addEventListener("DOMContentLoaded", start, { once: true });
else start();

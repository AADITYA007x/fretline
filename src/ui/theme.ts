// Themes: each sets the whole palette (see the top of style.css), dark or
// light, so every screen follows it.
import { $, storage } from "../utils";

interface Theme {
  label: string;
  light?: boolean;
  vars: Record<string, string>;
}

const dark = (v: Record<string, string>) => ({ "--sunk": "rgba(0, 0, 0, 0.22)", "--bar": "color-mix(in srgb, var(--board) 82%, black)", "--glow": "color-mix(in srgb, var(--accent) 12%, transparent)", "--off": "#e8916f", "--danger": "#e8766a", "--on-pearl": "#0f241a", "--on-info": "#0e1a26", ...v });
const light = (v: Record<string, string>) => ({ "--sunk": "rgba(40, 30, 20, 0.06)", "--bar": "color-mix(in srgb, var(--board-2) 88%, transparent)", "--glow": "color-mix(in srgb, var(--accent) 9%, transparent)", "--off": "#c4552b", "--danger": "#c0392b", "--pearl": "#2f8a63", "--on-pearl": "#ffffff", "--info": "#2f6db3", "--on-info": "#ffffff", ...v });

export const THEMES: Record<string, Theme> = {
  rosewood: {
    label: "Rosewood",
    vars: dark({ "--board": "#17110e", "--board-2": "#211914", "--bone": "#efe6d8", "--accent": "#c9a15a", "--accent-bright": "#e2bd7b", "--on-accent": "#1a120c", "--pearl": "#7fd3ad", "--info": "#8ab4e8" }),
  },
  midnight: {
    label: "Midnight",
    vars: dark({ "--board": "#0d111c", "--board-2": "#151b2a", "--bone": "#e9edf6", "--accent": "#d6b56c", "--accent-bright": "#ecd292", "--on-accent": "#12172a", "--pearl": "#79d6b6", "--info": "#93b8ff" }),
  },
  graphite: {
    label: "Graphite",
    vars: dark({ "--board": "#111213", "--board-2": "#1b1c1e", "--bone": "#ecedeb", "--accent": "#8fd0c1", "--accent-bright": "#b8e7dc", "--on-accent": "#0d1a17", "--pearl": "#8fd0c1", "--info": "#9fb7e8", "--glow": "color-mix(in srgb, var(--accent) 7%, transparent)" }),
  },
  forest: {
    label: "Forest",
    vars: dark({ "--board": "#0e1612", "--board-2": "#16211b", "--bone": "#ecefe4", "--accent": "#dba06d", "--accent-bright": "#efbd8f", "--on-accent": "#1c120a", "--pearl": "#9bd59a", "--info": "#9cc3e6" }),
  },
  plum: {
    label: "Plum",
    vars: dark({ "--board": "#150f16", "--board-2": "#211823", "--bone": "#f2eaf0", "--accent": "#e4a8b5", "--accent-bright": "#f5c6d1", "--on-accent": "#2a1220", "--pearl": "#88d4b3", "--info": "#a7b8f0" }),
  },
  paper: {
    label: "Paper",
    light: true,
    vars: light({ "--board": "#f5f0e7", "--board-2": "#fffdf8", "--bone": "#241c15", "--accent": "#b4552f", "--accent-bright": "#9c4524", "--on-accent": "#fff8f1" }),
  },
  sage: {
    label: "Sage",
    light: true,
    vars: light({ "--board": "#eef1ec", "--board-2": "#fbfcf9", "--bone": "#1c2420", "--accent": "#4d7a58", "--accent-bright": "#3c6447", "--on-accent": "#f5faf6" }),
  },
};

const KEY = "fretline:theme";
const OLD: Record<string, string> = { ebony: "graphite", koa: "forest" };

function apply(id: string): void {
  const theme = THEMES[id] ?? THEMES[OLD[id]] ?? THEMES.rosewood;
  const key = THEMES[id] ? id : OLD[id] ?? "rosewood";
  const root = document.documentElement;
  for (const [prop, value] of Object.entries(theme.vars)) root.style.setProperty(prop, value);
  root.toggleAttribute("data-light", !!theme.light);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", theme.vars["--board"]);
  storage.set(KEY, key);
  $("theme-swatches")
    .querySelectorAll<HTMLElement>(".swatch")
    .forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.theme === key)));
}

export function initTheme(): void {
  const host = $("theme-swatches");
  host.innerHTML = "";
  for (const [id, theme] of Object.entries(THEMES)) {
    const v = theme.vars;
    const b = document.createElement("button");
    b.type = "button";
    b.className = "swatch";
    b.dataset.theme = id;
    b.innerHTML = `<i style="background:${v["--board"]};border-color:${v["--board-2"]}"><b style="background:${v["--accent"]}"></b><u style="background:${v["--bone"]}"></u></i><span>${theme.label}</span>`;
    b.addEventListener("click", () => apply(id));
    host.appendChild(b);
  }
  apply(storage.get<string>(KEY, "rosewood"));
}

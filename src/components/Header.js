"use client";
import { Icon, Logo } from "./ui.js";

const NEXT = { system: "light", light: "dark", dark: "system" };
const LABEL = { system: "System theme", light: "Light theme", dark: "Dark theme" };

export default function Header({ theme, visualStyle = "classic", onTheme, onHome, inSession, busy = false }) {
  return (
    <header className="topbar">
      <button type="button" className="brand" onClick={onHome} aria-label="LexiLoop home" disabled={busy} title={busy ? "Saving your session review…" : "LexiLoop home"}>
        <Logo /> <span>LexiLoop</span>
      </button>
      <div className="topbar-right">
        {inSession && <span className="pill session-pill" aria-label="Session in progress"><span className="dot" /> {visualStyle === "classic" ? "Session in progress" : "Playing"}</span>}
        <button type="button" className="icon-btn" onClick={() => onTheme(NEXT[theme])}
          aria-label={`${LABEL[theme]} — switch to ${LABEL[NEXT[theme]].toLowerCase()}`} title={LABEL[theme]}>
          <Icon name={theme === "system" ? "system" : theme === "light" ? "sun" : "moon"} />
        </button>
      </div>
    </header>
  );
}

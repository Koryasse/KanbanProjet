import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import images from "../services/images.json";

// Nom utilisé pour sauvegarder les paramètres dans le navigateur
const STORAGE_KEY = "dashr-settings";

// Paramètres par défaut
const DEFAULT_SETTINGS = {
  background: "mountain",
  desktop: false,
  durations: { rush: 25, shortBreak: 5, longBreak: 15 }, // en minutes
};

const TABS = ["Account", "Notifications", "Theme", "Management"];

// Liste des fonds d'écran : [{ name: "mountain", url: "..." }, ...]
const files = import.meta.glob("../assets/img/backgrounds/*", { eager: true, import: "default" });
const BACKGROUNDS = Object.keys(images).map((name) => ({
  name: name,
  url: files["../assets/img/backgrounds/" + images[name]],
}));

// Lit les paramètres sauvegardés, ou ceux par défaut s'il n'y en a pas
function getSettings() {
  const saved = JSON.parse(localStorage.getItem(STORAGE_KEY));
  if (!saved) {
    return DEFAULT_SETTINGS;
  }
  // On ne garde que les paramètres qui existent encore
  return {
    background: saved.background ?? DEFAULT_SETTINGS.background,
    desktop: saved.desktop ?? DEFAULT_SETTINGS.desktop,
    durations: saved.durations ?? DEFAULT_SETTINGS.durations,
  };
}

// Met le fond d'écran choisi sur la page
function applyBackground(backgroundName) {
  const background = BACKGROUNDS.find((bg) => bg.name === backgroundName);
  if (background) {
    document.body.style.backgroundImage = `url("${background.url}")`;
  }
}

// Applique le fond dès le chargement de l'app
applyBackground(getSettings().background);

// "violetLake" → "Violet Lake"
function prettyName(name) {
  const withSpaces = name.replace(/([A-Z])/g, " $1");
  return withSpaces.charAt(0).toUpperCase() + withSpaces.slice(1);
}

// "Yassine Korbi" → "YK"
function getInitials(name) {
  const words = name.split(" ");
  let initials = "";
  for (const word of words) {
    initials += word.charAt(0);
  }
  return initials.slice(0, 2).toUpperCase();
}

// Une ligne du panneau : texte à gauche, contrôle à droite
function Row({ label, hint, children }) {
  return (
    <div className="st-row">
      <div>
        <span className="st-row-label">{label}</span>
        {hint && <span className="st-row-hint">{hint}</span>}
      </div>
      {children}
    </div>
  );
}

// Interrupteur on / off
function Toggle({ checked, onChange }) {
  return (
    <button className={checked ? "st-toggle on" : "st-toggle"} onClick={() => onChange(!checked)}>
      <span />
    </button>
  );
}

function Settings({ onClose, closing, onClosed, user, onLogout }) {
  const [tab, setTab] = useState("Account");
  const [settings, setSettings] = useState(getSettings());
  const [error, setError] = useState("");

  // À chaque changement : on sauvegarde et on applique le fond
  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
    applyBackground(settings.background);
  }, [settings]);

  function changeBackground(name) {
    setSettings({ ...settings, background: name });
  }

  function changeDuration(key, minutes) {
    // On garde la durée entre 1 et 120 minutes
    if (minutes < 1 || isNaN(minutes)) minutes = 1;
    if (minutes > 120) minutes = 120;

    const newDurations = { ...settings.durations, [key]: minutes };
    setSettings({ ...settings, durations: newDurations });
  }

  // Active / désactive les notifications du navigateur
  async function toggleDesktop(enabled) {
    setError("");

    if (!enabled) {
      setSettings({ ...settings, desktop: false });
      return;
    }

    if (!("Notification" in window)) {
      setError("Notifications are not supported.");
      return;
    }

    // Le navigateur demande la permission à l'utilisateur
    const permission = await Notification.requestPermission();
    if (permission === "granted") {
      setSettings({ ...settings, desktop: true });
    } else {
      setError("Notifications are blocked by your browser.");
    }
  }

  function resetSettings() {
    if (window.confirm("Reset all settings?")) {
      setSettings(DEFAULT_SETTINGS);
    }
  }

  // Quand l'animation de fermeture est finie, on retire le panneau
  function handleAnimationEnd(e) {
    if (closing && e.animationName === "slideOutRight") {
      onClosed();
    }
  }

  return (
    <div className={closing ? "settings-overlay closing" : "settings-overlay"} onClick={onClose}>
      <aside
        className={closing ? "settings-panel closing" : "settings-panel"}
        onClick={(e) => e.stopPropagation()}
        onAnimationEnd={handleAnimationEnd}
      >
        <header className="st-header">
          <h2>Settings</h2>
          <button className="st-close" onClick={onClose}>✕</button>
        </header>

        {/* Onglets */}
        <nav className="st-tabs">
          {TABS.map((name) => (
            <button key={name} className={name === tab ? "st-tab active" : "st-tab"} onClick={() => setTab(name)}>
              {name}
            </button>
          ))}
        </nav>

        {/* key={tab} relance l'animation à chaque changement d'onglet */}
        <div className="st-content" key={tab}>

          {/* ---------- ACCOUNT ---------- */}
          {tab === "Account" && user && (
            <>
              <div className="st-profile">
                <div className="st-avatar">{getInitials(user.name)}</div>
                <div>
                  <h3>{user.name}</h3>
                  <p>{user.email}</p>
                </div>
              </div>
              <div className="st-card">
                <Row label="Name"><span className="st-value">{user.name}</span></Row>
                <Row label="Email"><span className="st-value">{user.email}</span></Row>
              </div>
              <button className="st-btn st-btn--danger st-btn--block" onClick={onLogout}>Log out</button>
            </>
          )}

          {tab === "Account" && !user && (
            <div className="st-empty">
              <div className="st-avatar">?</div>
              <h3>You're not signed in</h3>
              <p>Sign in to sync your tasks across devices.</p>
              <div className="st-empty-actions">
                <Link to="/login" className="st-btn st-btn--primary">Sign in</Link>
                <Link to="/register" className="st-btn">Create account</Link>
              </div>
            </div>
          )}

          {/* ---------- NOTIFICATIONS ---------- */}
          {tab === "Notifications" && (
            <>
              <div className="st-card">
                <Row label="Desktop notifications" hint="Get notified even when the tab is hidden">
                  <Toggle checked={settings.desktop} onChange={toggleDesktop} />
                </Row>
              </div>
              {error && <p className="st-error">{error}</p>}
            </>
          )}

          {/* ---------- THEME ---------- */}
          {tab === "Theme" && (
            <>
              <h3 className="st-section-title">Wallpaper</h3>
              <div className="st-wallpapers">
                {BACKGROUNDS.map((bg) => (
                  <button
                    key={bg.name}
                    className={bg.name === settings.background ? "st-wallpaper active" : "st-wallpaper"}
                    style={{ backgroundImage: `url("${bg.url}")` }}
                    onClick={() => changeBackground(bg.name)}
                  >
                    <span>{prettyName(bg.name)}</span>
                  </button>
                ))}
              </div>
            </>
          )}

          {/* ---------- MANAGEMENT ---------- */}
          {tab === "Management" && (
            <>
              <h3 className="st-section-title">Focus durations (min)</h3>
              <div className="st-card">
                <DurationRow label="Rush" value={settings.durations.rush} onChange={(minutes) => changeDuration("rush", minutes)} />
                <DurationRow label="Short break" value={settings.durations.shortBreak} onChange={(minutes) => changeDuration("shortBreak", minutes)} />
                <DurationRow label="Long break" value={settings.durations.longBreak} onChange={(minutes) => changeDuration("longBreak", minutes)} />
              </div>

              <h3 className="st-section-title">Danger zone</h3>
              <div className="st-card">
                <Row label="Reset settings" hint="Restore every setting to its default value">
                  <button className="st-btn st-btn--danger" onClick={resetSettings}>Reset</button>
                </Row>
              </div>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

// Une ligne avec les boutons − et + pour régler une durée
function DurationRow({ label, value, onChange }) {
  return (
    <Row label={label}>
      <div className="st-stepper">
        <button onClick={() => onChange(value - 1)}>−</button>
        <input type="number" value={value} onChange={(e) => onChange(Number(e.target.value))} />
        <button onClick={() => onChange(value + 1)}>+</button>
      </div>
    </Row>
  );
}

export default Settings;

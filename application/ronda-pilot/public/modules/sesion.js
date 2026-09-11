import { loadCensus } from "./censo.js";
import { loadTasksCenter } from "./gestion.js";
import { api, elements, setBusy, showApplication, state, toast } from "./nucleo.js";

export function showLogin(message = "") {
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  elements.appShell.classList.remove("patient-panel-open");
  state.session = null;
  state.episodes = [];
  state.activeEpisodeId = null;
  elements.appShell.hidden = true;
  elements.loginScreen.hidden = false;
  elements.loginIntro.hidden = false;
  elements.loginForm.hidden = false;
  elements.setupPanel.hidden = true;
  elements.loginError.textContent = message;
  elements.loginError.hidden = !message;
  elements.loginForm.reset();
  requestAnimationFrame(() => document.querySelector("#login-email")?.focus());
}

export function showSetup() {
  state.session = null;
  elements.appShell.hidden = true;
  elements.loginScreen.hidden = false;
  elements.loginIntro.hidden = true;
  elements.loginForm.hidden = true;
  elements.setupPanel.hidden = false;
  elements.setupForm.reset();
  elements.setupError.hidden = true;
  requestAnimationFrame(() => elements.setupForm.elements.displayName.focus());
}

export async function loadSession() {
  try {
    const setup = await api("/api/setup-status");
    if (setup.setupRequired) {
      showSetup();
      return;
    }
    let session = await api("/api/session");
    if (!session.authenticated && setup.localPilotAccess) {
      await api('/api/session', { method: 'POST', body: JSON.stringify({ localPilot: true }) });
      session = await api('/api/session');
    }
    if (!session.authenticated) {
      showLogin();
      return;
    }
    state.session = session;
    showApplication();
    await Promise.all([loadCensus(), loadTasksCenter()]);
  } catch (error) {
    showLogin(error.message || "No fue posible conectar con Ronda. Abre INICIAR_RONDA.cmd y vuelve a cargar esta página.");
  }
}

export async function handleSetup(event) {
  event.preventDefault();
  elements.setupError.hidden = true;
  if (!elements.setupForm.reportValidity()) return;
  const data = new FormData(elements.setupForm);
  if (data.get("password") !== data.get("passwordConfirmation")) {
    elements.setupError.textContent = "Las contraseñas no coinciden.";
    elements.setupError.hidden = false;
    return;
  }
  const button = elements.setupForm.querySelector('button[type="submit"]');
  setBusy(button, true, "Creando acceso…");
  try {
    await api("/api/setup", {
      method: "POST",
      body: JSON.stringify({
        displayName: data.get("displayName"),
        email: data.get("email"),
        password: data.get("password"),
        acknowledgeSynthetic: data.get("acknowledgeSynthetic") === "on",
      }),
    });
    const email = String(data.get("email"));
    showLogin("Acceso creado. Ingresa con tu contraseña.");
    document.querySelector("#login-email").value = email;
    document.querySelector("#login-password").focus();
  } catch (error) {
    elements.setupError.textContent = error.message;
    elements.setupError.hidden = false;
  } finally {
    setBusy(button, false);
  }
}

export async function handleLogin(event) {
  event.preventDefault();
  elements.loginError.hidden = true;
  const button = elements.loginForm.querySelector('button[type="submit"]');
  const data = new FormData(elements.loginForm);
  setBusy(button, true, "Ingresando…");
  try {
    await api("/api/session", {
      method: "POST",
      body: JSON.stringify({ email: data.get("email"), password: data.get("password") }),
    });
    const session = await api("/api/session");
    state.session = session;
    elements.loginForm.reset();
    showApplication();
    await Promise.all([loadCensus(), loadTasksCenter()]);
  } catch (error) {
    elements.loginError.textContent = error.message;
    elements.loginError.hidden = false;
  } finally {
    setBusy(button, false);
  }
}

export async function handleLogout() {
  setBusy(elements.logoutButton, true, "Cerrando…");
  try {
    await api("/api/session", { method: "DELETE", body: JSON.stringify({}) });
  } catch (error) {
    toast(error.message, true);
  } finally {
    setBusy(elements.logoutButton, false);
    showLogin();
  }
}


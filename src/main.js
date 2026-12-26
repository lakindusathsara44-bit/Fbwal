import { authClient } from "./auth-client.js";
import "./style.css";

const form = document.querySelector("#auth-form");
const nameField = document.querySelector("#name-field");
const nameInput = document.querySelector("#name");
const emailInput = document.querySelector("#email");
const passwordInput = document.querySelector("#password");
const submitButton = document.querySelector("#submit-button");
const facebookButton = document.querySelector("#facebook-login");
const statusEl = document.querySelector("#status");
const authPanel = document.querySelector("#auth-panel");
const profileEl = document.querySelector("#profile");
const profileName = document.querySelector("#display-name");
const profileEmail = document.querySelector("#display-email");
const signOutButton = document.querySelector("#sign-out");
const tabs = [...document.querySelectorAll("[data-mode]")];

let mode = "signin";
let busy = false;
const facebookEnabled = import.meta.env.VITE_FACEBOOK_LOGIN_ENABLED === "true";

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = ("status " + type).trim();
}

function setBusy(value) {
  busy = value;
  submitButton.disabled = value;
  facebookButton.disabled = value || !facebookEnabled;
  submitButton.textContent = value ? "Please wait…" : mode === "signup" ? "Create account" : "Sign in";
}

function setMode(nextMode) {
  mode = nextMode;
  const signingUp = mode === "signup";
  nameField.classList.toggle("hidden", !signingUp);
  nameInput.required = signingUp;
  passwordInput.autocomplete = signingUp ? "new-password" : "current-password";
  submitButton.textContent = signingUp ? "Create account" : "Sign in";
  tabs.forEach((tab) => {
    const active = tab.dataset.mode === mode;
    tab.classList.toggle("active", active);
    tab.setAttribute("aria-selected", String(active));
  });
  setStatus("");
}

tabs.forEach((tab) => tab.addEventListener("click", () => {
  if (!busy) setMode(tab.dataset.mode);
}));

function renderUser(user) {
  if (!user) {
    authPanel.classList.remove("hidden");
    profileEl.classList.add("hidden");
    return;
  }
  profileName.textContent = user.name || "Account";
  profileEmail.textContent = user.email || "Email not shared";
  authPanel.classList.add("hidden");
  profileEl.classList.remove("hidden");
  setStatus("You're signed in.");
}

async function loadSession() {
  try {
    const result = await authClient.getSession();
    if (result.error) throw result.error;
    renderUser(result.data?.user ?? null);
  } catch (error) {
    console.error("Session lookup failed:", error);
    setStatus("Could not verify your session. Refresh and try again.", "error");
  }
}

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  if (busy || !form.reportValidity()) return;
  setBusy(true);
  setStatus(mode === "signup" ? "Creating your account…" : "Signing you in…");
  try {
    const email = emailInput.value.trim();
    const password = passwordInput.value;
    const result = mode === "signup"
      ? await authClient.signUp.email({ name: nameInput.value.trim(), email, password })
      : await authClient.signIn.email({ email, password, rememberMe: true });
    if (result?.error) throw new Error(result.error.message || "Authentication failed.");
    passwordInput.value = "";
    await loadSession();
    if (mode === "signup") setStatus("Account created successfully.");
  } catch (error) {
    console.error("Email authentication failed:", error);
    setStatus(error.message || "Could not complete sign-in. Check your details and try again.", "error");
  } finally {
    setBusy(false);
  }
});

facebookButton.addEventListener("click", async () => {
  if (busy) return;
  setBusy(true);
  setStatus("Redirecting to Facebook…");
  try {
    const result = await authClient.signIn.social({
      provider: "facebook",
      callbackURL: window.location.origin
    });
    if (result?.error) throw new Error(result.error.message || "Facebook sign-in failed.");
  } catch (error) {
    console.error("Facebook sign-in failed:", error);
    setStatus("Facebook sign-in could not start. Please try again.", "error");
    setBusy(false);
  }
});

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  try {
    const result = await authClient.signOut();
    if (result.error) throw result.error;
    renderUser(null);
    setStatus("You have signed out.");
  } catch (error) {
    console.error("Sign-out failed:", error);
    setStatus("Sign-out failed. Please try again.", "error");
  } finally {
    signOutButton.disabled = false;
  }
});

facebookButton.disabled = !facebookEnabled;
if (!facebookEnabled) {
  document.querySelector(".oauth-note").textContent =
    "Facebook Login will be available after the Facebook app credentials are configured.";
}
setMode("signin");
loadSession();
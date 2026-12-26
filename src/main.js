import { authClient } from "./auth-client.js";
import "./style.css";

const statusEl = document.querySelector("#status");
const loginButton = document.querySelector("#facebook-login");
const profileEl = document.querySelector("#profile");
const signOutButton = document.querySelector("#sign-out");

function setStatus(message, type = "") {
  statusEl.textContent = message;
  statusEl.className = `status ${type}`.trim();
}

function setBusy(busy) {
  loginButton.disabled = busy;
  loginButton.querySelector("span").textContent = busy
    ? "Connecting to Facebook…"
    : "Continue with Facebook";
}

function renderUser(user) {
  if (!user) {
    profileEl.classList.add("hidden");
    loginButton.classList.remove("hidden");
    setBusy(false);
    return;
  }

  document.querySelector("#display-name").textContent = user.name || "Facebook user";
  document.querySelector("#display-email").textContent = user.email || "Email not shared";

  const avatar = document.querySelector("#avatar");
  if (user.image) {
    avatar.src = user.image;
    avatar.classList.remove("hidden");
  } else {
    avatar.removeAttribute("src");
    avatar.classList.add("hidden");
  }

  profileEl.classList.remove("hidden");
  loginButton.classList.add("hidden");
  setStatus("Authentication successful.");
}

async function loadSession() {
  try {
    const { data, error } = await authClient.getSession();
    if (error) throw error;
    renderUser(data?.user ?? null);
  } catch (error) {
    console.error("Session lookup failed:", error);
    setStatus("Could not verify your session. Please refresh and try again.", "error");
  }
}

loginButton.addEventListener("click", async () => {
  setBusy(true);
  setStatus("Redirecting to Facebook…");
  try {
    const result = await authClient.signIn.social({
      provider: "facebook",
      callbackURL: window.location.origin
    });
    if (result?.error) throw new Error(result.error.message || "OAuth sign-in failed");
  } catch (error) {
    console.error("Facebook sign-in failed:", error);
    setBusy(false);
    setStatus("Facebook sign-in could not start. Please try again.", "error");
  }
});

signOutButton.addEventListener("click", async () => {
  signOutButton.disabled = true;
  try {
    const { error } = await authClient.signOut();
    if (error) throw error;
    renderUser(null);
    setStatus("You have signed out.");
  } catch (error) {
    console.error("Sign-out failed:", error);
    setStatus("Sign-out failed. Please try again.", "error");
  } finally {
    signOutButton.disabled = false;
  }
});

loadSession();
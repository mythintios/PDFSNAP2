import { getCurrentUser } from "/js/auth.js";
import { toggleTheme } from "/js/ui.js";

export function initHome() {
  // Zet themastatus op basis van localStorage
  if (localStorage.getItem("theme") === "light") {
    document.documentElement.classList.remove("dark");
  }

  // Activeer darkmode-toggle
  window.toggleTheme = toggleTheme;

  // Extra behavior hier toevoegen indien nodig in de toekomst
}











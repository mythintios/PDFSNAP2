import { getCurrentUser, waitForAuth } from '/js/auth.js';
import { initTheme } from '/js/theme.js';

export async function init() {
  // Wait for Firebase Auth to initialize
  const user = await waitForAuth();
  if (!user) {
    window.location.href = '/login/login.html';
    return;
  }

  // Load dashboard navbar
  fetch('/components/dashboardNav.html')
    .then(response => response.text())
    .then(html => {
      document.getElementById('navbar').innerHTML = html;
      initTheme();
    });

  // Update account email
  document.getElementById('account-email').textContent = user.email;

  // Initialize password change
  const changePasswordBtn = document.getElementById('change-password-btn');
  if (changePasswordBtn) {
    changePasswordBtn.addEventListener('click', () => {
      // TODO: Implement password change functionality
      alert('Password change functionality coming soon!');
    });
  }

  // Initialize language selector
  const languageSelect = document.querySelector('select');
  if (languageSelect) {
    const savedLanguage = localStorage.getItem('language') || 'nl';
    languageSelect.value = savedLanguage;
    languageSelect.addEventListener('change', (e) => {
      localStorage.setItem('language', e.target.value);
      // TODO: Implement language change functionality
      alert('Language change functionality coming soon!');
    });
  }

  // Initialize notification toggle
  const notificationToggle = document.querySelector('input[type="checkbox"]');
  if (notificationToggle) {
    const notificationsEnabled = localStorage.getItem('notifications') !== 'false';
    notificationToggle.checked = notificationsEnabled;
    notificationToggle.addEventListener('change', (e) => {
      localStorage.setItem('notifications', e.target.checked);
      // TODO: Implement notification settings functionality
      alert('Notification settings functionality coming soon!');
    });
  }

  // Initialize 2FA button
  const twoFactorBtn = document.querySelector('#security button');
  if (twoFactorBtn) {
    twoFactorBtn.addEventListener('click', () => {
      // TODO: Implement 2FA setup functionality
      alert('Two-factor authentication setup coming soon!');
    });
  }

  // Initialize session management button
  const sessionBtn = document.querySelector('#security button:last-child');
  if (sessionBtn) {
    sessionBtn.addEventListener('click', () => {
      // TODO: Implement session management functionality
      alert('Session management functionality coming soon!');
    });
  }

  // Initialize account deletion
  const deleteAccountBtn = document.querySelector('#danger-zone button');
  if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener('click', () => {
      if (confirm('Weet je zeker dat je je account wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.')) {
        // TODO: Implement account deletion functionality
        alert('Account deletion functionality coming soon!');
      }
    });
  }
}

// Toggle section visibility
window.toggleSection = function(sectionId) {
  const section = document.getElementById(sectionId);
  const arrow = document.getElementById(`arrow-${sectionId}`);
  
  if (section.classList.contains('hidden')) {
    section.classList.remove('hidden');
    arrow.style.transform = 'rotate(180deg)';
  } else {
    section.classList.add('hidden');
    arrow.style.transform = 'rotate(0deg)';
  }
};










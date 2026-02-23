import { getCurrentUser, waitForAuth } from '/js/auth.js';
import { getUserFiles } from '/js/storage.js';
import { initTheme } from '/js/theme.js';

// Theme change observer
let themeObserver = null;


export async function init() {
  console.log('[Account] Initialization started...');
  
  if (document.readyState === 'loading') {
    await new Promise(resolve =>
      document.addEventListener('DOMContentLoaded', resolve)
    );
  }

  // IMPORTANT: Wait for Firebase to initialize before checking user
  const user = await waitForAuth();
  console.log('[Account] Auth initialized, user:', user ? user.email : 'null');
  
  if (!user) {
    console.log('[Account] No user found, redirecting to login');
    localStorage.setItem('redirectTo', window.location.pathname);
    window.location.href = '/login/login.html';
    return;
  }

  // Initialize theme early
  initTheme();

  // Setup theme change observer
  setupThemeObserver();

  // Initialize user profile
  initializeProfile(user);

  // Initialize preferences
  initializePreferences();

  // Initialize usage statistics
  initializeUsageStats();
  
  console.log('[Account] Initialization complete');
}


function setupThemeObserver() {
  // Clean up existing observer if any
  if (themeObserver) {
    themeObserver.disconnect();
  }

  // Create new observer for theme changes
  themeObserver = new MutationObserver((mutations) => {
    mutations.forEach((mutation) => {
      if (mutation.type === 'attributes' && mutation.attributeName === 'class') {
        updateThemeDependentElements();
      }
    });
  });

  // Start observing the html element for class changes
  themeObserver.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ['class']
  });
}

function updateThemeDependentElements() {
  // Update any theme-dependent elements here
  const isDark = document.documentElement.classList.contains('dark');
  
  // Update progress bars
  const progressBars = document.querySelectorAll('.bg-red-500.h-2.rounded-full');
  progressBars.forEach(bar => {
    bar.style.backgroundColor = isDark ? 'var(--color-primary)' : 'var(--color-primary)';
  });

  // Update background colors
  const cards = document.querySelectorAll('.bg-white');
  cards.forEach(card => {
    card.classList.toggle('bg-white', !isDark);
    card.classList.toggle('dark:bg-slate-800', isDark);
  });
}

function initializeProfile(user) {
  // Set email
  const emailElement = document.getElementById('account-email');
  if (emailElement) {
    emailElement.value = user.email;
  }

  // Set profile initial
  const initialElement = document.getElementById('profile-initial');
  if (initialElement) {
    initialElement.textContent = user.email.charAt(0).toUpperCase();
  }

  // Setup event listeners for profile actions
  setupProfileActions();
}

/**
 * Helper functie om een element te vinden op basis van de tekstinhoud
 */
function findElementByText(selector, text) {
  const elements = document.querySelectorAll(selector);
  for (const element of elements) {
    if (element.textContent.trim() === text) {
      return element;
    }
  }
  return null;
}

function setupProfileActions() {
  // Password change button
  const changePasswordBtn = findElementByText('button', 'Wachtwoord wijzigen');
  if (changePasswordBtn) {
    changePasswordBtn.addEventListener('click', () => {
      // TODO: Implement password change functionality
      alert('Wachtwoord wijzigen komt binnenkort beschikbaar!');
    });
  }

  // Data download button
  // Zoek in de button titel element omdat de tekst in een child element zit
  const downloadButtons = document.querySelectorAll('button');
  let downloadDataBtn = null;
  for (const btn of downloadButtons) {
    if (btn.textContent.includes('Download je data')) {
      downloadDataBtn = btn;
      break;
    }
  }
  
  if (downloadDataBtn) {
    downloadDataBtn.addEventListener('click', () => {
      downloadUserData();
    });
  }

  // Account deletion button
  // Zoek in de button titel element omdat de tekst in een child element zit
  const deleteButtons = document.querySelectorAll('button');
  let deleteAccountBtn = null;
  for (const btn of deleteButtons) {
    if (btn.textContent.includes('Account verwijderen')) {
      deleteAccountBtn = btn;
      break;
    }
  }
  
  if (deleteAccountBtn) {
    deleteAccountBtn.addEventListener('click', () => {
      confirmAccountDeletion();
    });
  }
}

function initializePreferences() {
  // Email notifications toggle
  const emailNotificationsToggle = document.querySelector('input[type="checkbox"]');
  if (emailNotificationsToggle) {
    emailNotificationsToggle.checked = localStorage.getItem('emailNotifications') !== 'false';
    emailNotificationsToggle.addEventListener('change', (e) => {
      localStorage.setItem('emailNotifications', e.target.checked);
      // TODO: Sync with backend when available
    });
  }

  // Language selector
  const languageSelect = document.querySelector('select');
  if (languageSelect) {
    languageSelect.value = localStorage.getItem('language') || 'nl';
    languageSelect.addEventListener('change', (e) => {
      localStorage.setItem('language', e.target.value);
      // TODO: Implement language change functionality
      alert('Taal wijzigen komt binnenkort beschikbaar!');
    });
  }
}

function initializeUsageStats() {
  const files = getUserFiles();
  
  // Calculate storage usage
  const totalSize = files.reduce((acc, file) => acc + file.size, 0);
  const usedMB = (totalSize / (1024 * 1024)).toFixed(1);
  const storagePercent = Math.min((totalSize / (100 * 1024 * 1024)) * 100, 100);

  // Update storage progress bar
  const storageLabels = document.querySelectorAll('span');
  let storageText = null;
  for (const span of storageLabels) {
    if (span.textContent.includes('Opslag gebruikt')) {
      storageText = span;
      break;
    }
  }
  
  if (storageText && storageText.nextElementSibling) {
    storageText.nextElementSibling.textContent = `${usedMB}/100 MB`;
  }
  
  const storageBar = document.querySelector('div.bg-red-500.h-2.rounded-full');
  if (storageBar) {
    storageBar.style.width = `${storagePercent}%`;
  }

  // Calculate PDF usage
  const thisMonth = new Date();
  thisMonth.setDate(1);
  thisMonth.setHours(0, 0, 0, 0);
  const monthlyFiles = files.filter(file => new Date(file.date) >= thisMonth).length;
  
  // Update PDF progress bar
  const pdfLabels = document.querySelectorAll('span');
  let pdfText = null;
  for (const span of pdfLabels) {
    if (span.textContent.includes('PDF\'s verwerkt')) {
      pdfText = span;
      break;
    }
  }
  
  if (pdfText && pdfText.nextElementSibling) {
    pdfText.nextElementSibling.textContent = `${monthlyFiles}/5`;
  }
  
  const pdfBars = document.querySelectorAll('div.bg-red-500.h-2.rounded-full');
  if (pdfBars.length > 0) {
    pdfBars[0].style.width = `${Math.min((monthlyFiles / 5) * 100, 100)}%`;
  }
}

function downloadUserData() {
  const user = getCurrentUser();
  const files = getUserFiles();
  
  const userData = {
    profile: {
      email: user.email,
      preferences: {
        theme: localStorage.getItem('theme'),
        language: localStorage.getItem('language'),
        emailNotifications: localStorage.getItem('emailNotifications')
      }
    },
    files: files.map(file => ({
      name: file.name,
      size: file.size,
      date: file.date
    }))
  };

  const dataStr = JSON.stringify(userData, null, 2);
  const dataBlob = new Blob([dataStr], { type: 'application/json' });
  const url = URL.createObjectURL(dataBlob);
  
  const a = document.createElement('a');
  a.href = url;
  a.download = 'pdfsnap-data.json';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function confirmAccountDeletion() {
  const confirmed = confirm(
    'Weet je zeker dat je je account wilt verwijderen? ' +
    'Dit zal al je bestanden en gegevens permanent verwijderen. ' +
    'Deze actie kan niet ongedaan worden gemaakt.'
  );
  
  if (confirmed) {
    // TODO: Implement account deletion
    alert('Account verwijderen komt binnenkort beschikbaar!');
  }
}

// Clean up function to be called when component is destroyed
export function cleanup() {
  if (themeObserver) {
    themeObserver.disconnect();
    themeObserver = null;
  }
}







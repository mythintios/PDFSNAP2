import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut, 
  onAuthStateChanged,
  GoogleAuthProvider,
  signInWithPopup
} from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { auth } from "./firebase-config.js";
import { t } from './i18n.js';

let currentUser = null;

// Initialisatie: Luister naar auth veranderingen
onAuthStateChanged(auth, (user) => {
  console.log('[Auth] Auth state changed:', user ? user.email : 'No user');
  currentUser = user;
  
  if (user) {
    // Sla minimale data op voor snelle toegang (compatibiliteit), maar vertrouw op Firebase
    localStorage.setItem('currentUser', JSON.stringify({
      uid: user.uid,
      email: user.email,
      displayName: user.displayName
    }));
  } else {
    localStorage.removeItem('currentUser');
  }

  // Update de UI
  updateNavigation();

  // Dispatch event voor andere componenten
  const event = new CustomEvent('authStateChanged', {
    detail: { user: currentUser }
  });
  document.dispatchEvent(event);
});

export function getCurrentUser() {
  return currentUser || auth.currentUser;
}

/**
 * Wait for Firebase Auth to initialize and return the current user
 * Use this in protected pages to avoid race conditions
 * @returns {Promise<User|null>}
 */
export function waitForAuth() {
  return new Promise((resolve) => {
    // If we already have a user, resolve immediately
    const user = getCurrentUser();
    if (user) {
      console.log('[Auth] User already available:', user.email);
      resolve(user);
      return;
    }
    
    console.log('[Auth] Waiting for auth state initialization...');
    // Otherwise, wait for the first auth state change
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      console.log('[Auth] Auth state initialized, user:', user ? user.email : 'null');
      unsubscribe(); // Stop listening after first call
      resolve(user);
    });
  });
}

// Login met Email/Wachtwoord
export async function loginUser(email, password) {
  console.log('[Auth] Attempting login for:', email);
  try {
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const user = userCredential.user;
    console.log('[Auth] Login successful:', user.email);
    
    handlePostLoginRedirect();
    
    return user;
  } catch (error) {
    console.error('[Auth] Login error:', error);
    throw transformFirebaseError(error);
  }
}

// Alias voor loginUser om oude code te ondersteunen als die 'login' aanroept
export const login = loginUser;

// Login met Google
export async function loginWithGoogle() {
  console.log('[Auth] Attempting Google login');
  try {
    const provider = new GoogleAuthProvider();
    const result = await signInWithPopup(auth, provider);
    const user = result.user;
    console.log('[Auth] Google login successful:', user.email);
    
    handlePostLoginRedirect();
    return user;
  } catch (error) {
    console.error('[Auth] Google login error:', error);
    throw transformFirebaseError(error);
  }
}

// Registreren
export async function registerUser(email, password) {
  console.log('[Auth] Register attempt:', email);
  try {
    const userCredential = await createUserWithEmailAndPassword(auth, email, password);
    console.log('[Auth] Registration successful:', userCredential.user.email);
    
    handlePostLoginRedirect();
    return userCredential.user;
  } catch (error) {
    console.error('[Auth] Registration error:', error);
    throw transformFirebaseError(error);
  }
}

// Uitloggen
export async function logout() {
  console.log('[Auth] Logout attempt');
  try {
    await signOut(auth);
    console.log('[Auth] Logout successful');
    
    // Auth state listener handelt de UI update af
    window.location.href = '/';
  } catch (error) {
    console.error('[Auth] Logout error:', error);
    throw error;
  }
}

// Hulpfunctie: Fouten vertalen naar leesbare tekst
function transformFirebaseError(error) {
  let message = 'An error occurred';
  switch (error.code) {
    case 'auth/invalid-credential':
    case 'auth/user-not-found':
    case 'auth/wrong-password':
    case 'auth/invalid-email':
      message = t('errors.loginFailed') || 'Invalid email or password';
      break;
    case 'auth/email-already-in-use':
      message = 'This email is already registered';
      break;
    case 'auth/weak-password':
      message = 'Password should be at least 6 characters';
      break;
    case 'auth/popup-closed-by-user':
      message = 'Sign-in cancelled';
      break;
    default:
      message = error.message;
  }
  return new Error(message);
}

// Hulpfunctie: Redirect na login
function handlePostLoginRedirect() {
  let redirect = localStorage.getItem('redirectTo');
  if (!redirect || redirect.includes('/login/') || redirect === '/') {
    redirect = '/dashboard/dashboard.html'; // Standaard naar dashboard na login
  }
  
  localStorage.removeItem('redirectTo');
  console.log('[Auth] Redirecting to:', redirect);
  window.location.href = redirect;
}

// --- UI Logic ---

export function updateNavigation() {
  const user = getCurrentUser();
  const isLoggedIn = !!user;

  // Elementen selecteren (met veilige checks)
  const elements = {
    authButtons: document.getElementById('auth-buttons'),
    dashboardMenu: document.getElementById('dashboard-menu'),
    mobileAuthButtons: document.getElementById('mobile-auth-buttons'),
    mobileAccountButton: document.getElementById('mobile-account-button'),
    userEmail: document.getElementById('user-email'),
    dropdownUserEmail: document.getElementById('dropdown-user-email'),
    mobileUserEmail: document.getElementById('mobile-user-email')
  };

  if (isLoggedIn) {
    // Ingelogd: Toon dashboard menu, verberg auth knoppen
    if (elements.authButtons) elements.authButtons.classList.add('hidden');
    if (elements.mobileAuthButtons) elements.mobileAuthButtons.classList.add('hidden');
    
    if (elements.dashboardMenu) {
      elements.dashboardMenu.classList.remove('hidden');
      elements.dashboardMenu.style.display = 'flex';
    }
    if (elements.mobileAccountButton) elements.mobileAccountButton.classList.remove('hidden');

    // Update email teksten
    const email = user.email;
    if (elements.userEmail) elements.userEmail.textContent = email;
    if (elements.dropdownUserEmail) elements.dropdownUserEmail.textContent = email;
    if (elements.mobileUserEmail) elements.mobileUserEmail.textContent = email;

  } else {
    // Uitgelogd: Toon auth knoppen, verberg dashboard menu
    if (elements.authButtons) elements.authButtons.classList.remove('hidden');
    if (elements.mobileAuthButtons) elements.mobileAuthButtons.classList.remove('hidden');
    
    if (elements.dashboardMenu) {
      elements.dashboardMenu.classList.add('hidden');
      elements.dashboardMenu.style.display = 'none';
    }
    if (elements.mobileAccountButton) elements.mobileAccountButton.classList.add('hidden');
  }
  
  // Dispatch navigationUpdated event voor listeners die erop wachten
  document.dispatchEvent(new CustomEvent('navigationUpdated'));
}

// Navbar ready listener
document.addEventListener('navbar:ready', () => {
  console.log('[Auth] navbar:ready received, updating UI');
  updateNavigation();
});

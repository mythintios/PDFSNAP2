// /js/i18n.js

// Default translations fallback
const defaultTranslations = {
  errors: {
    invalidCredentials: "Ongeldige inloggegevens",
    passwordsDontMatch: "Wachtwoorden komen niet overeen",
    emailAlreadyRegistered: "Dit e-mailadres is al geregistreerd",
    fillAllFields: "Vul alle velden in",
    invalidRedirectUrl: "Ongeldige redirect URL"
  },
  buttons: {
    login: "Inloggen",
    register: "Registreren",
    logout: "Uitloggen",
    dashboard: "Dashboard"
  }
};

const translations = {
  en: {
    errors: {
      invalidCredentials: "Invalid login credentials",
      passwordsDontMatch: "Passwords don't match",
      emailAlreadyRegistered: "This email is already registered",
      fillAllFields: "Please fill in all fields",
      invalidRedirectUrl: "Invalid redirect URL"
    },
    buttons: {
      login: "Login",
      register: "Sign up",
      logout: "Logout",
      dashboard: "Dashboard"
    }
  },
  nl: defaultTranslations
};

// Get the user's preferred language
function getUserLanguage() {
  return navigator.language.split('-')[0] || 'nl';
}

// Get a translation for a key
export function t(key, lang = getUserLanguage()) {
  try {
    const keys = key.split('.');
    let translation = translations[lang] || translations['nl'];
    
    for (const k of keys) {
      if (!translation[k]) {
        // Fallback to default translations
        translation = defaultTranslations;
        break;
      }
      translation = translation[k];
    }
    
    return translation;
  } catch (e) {
    console.warn(`Translation error for key "${key}":`, e);
    // Return the key as fallback
    return key.split('.').pop();
  }
} 










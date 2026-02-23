import { loginUser } from '/js/auth.js';
import { t } from '/js/i18n.js';

export function initLogin() {
  const form = document.getElementById('login-form');
  const errorBox = document.getElementById('error-box');
  const emailInput = document.getElementById('login-email');
  const passwordInput = document.getElementById('login-password');
  const submitButton = form?.querySelector('button[type="submit"]');
  
  if (!form || !errorBox || !emailInput || !passwordInput || !submitButton) {
    console.error('Required login form elements not found:', {
      form: !!form,
      errorBox: !!errorBox,
      emailInput: !!emailInput,
      passwordInput: !!passwordInput,
      submitButton: !!submitButton
    });
    return;
  }

  // Add input validation
  emailInput.addEventListener('input', () => {
    emailInput.setCustomValidity('');
    errorBox.classList.add('hidden');
  });

  passwordInput.addEventListener('input', () => {
    passwordInput.setCustomValidity('');
    errorBox.classList.add('hidden');
  });

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    console.log('Form submitted');
    
    const email = emailInput.value.trim();
    const password = passwordInput.value.trim();
    
    if (!email || !password) {
      errorBox.textContent = t('errors.fillAllFields');
      errorBox.classList.remove('hidden');
      return;
    }
    
    try {
      // Show loading state
      const originalText = submitButton.textContent;
      submitButton.disabled = true;
      submitButton.textContent = 'Bezig met inloggen...';
      
      console.log('Attempting login with:', { email });
      await loginUser(email, password);
      console.log('Login successful');
      // If login successful, redirect will be handled by auth.js
    } catch (error) {
      console.error('Login failed:', error);
      errorBox.textContent = error.message;
      errorBox.classList.remove('hidden');
      
      // Reset button state
      submitButton.disabled = false;
      submitButton.textContent = originalText;
    }
  });
  
  // Log initial form state
  console.log('Login form initialized');
}











fetch("../footer.html") // pas dit pad aan naar jouw projectstructuur
  .then(response => response.text())
  .then(html => {
    const footerContainer = document.createElement("div");
    footerContainer.innerHTML = html;
    document.querySelector("main").insertAdjacentElement('afterend', footerContainer);
  });


console.log("[footer.js] loaded");

// --- Initialization Logic (runs immediately when imported) ---
console.log("[FOOTER JS] Attempting to initialize dropdown...");

const langToggleButton = document.getElementById('language-toggle-button');
const langDropdown = document.getElementById('language-dropdown');
const langArrowIcon = document.getElementById('language-arrow-icon');
const selectedLanguageSpan = document.getElementById('selected-language');

// Check if footer elements exist before adding listeners
if (!langToggleButton || !langDropdown || !langArrowIcon || !selectedLanguageSpan) {
  console.error('[FOOTER JS] ERROR: Footer language elements not found. Cannot initialize.');
  // No return here; let the document listener potentially attach later if needed,
  // although it's unlikely to work correctly without the button listener.
} else {
  console.log("[FOOTER JS] Footer elements found. Initializing listeners.");

  // --- Function definitions (scoped within this block) --- 
  function toggleLanguageDropdown() {
    // Ensure dropdown exists before toggling
    if (!langDropdown) return;
    const isHidden = langDropdown.classList.toggle('hidden');
    // Ensure icon exists
    if (langArrowIcon) {
        langArrowIcon.style.transform = isHidden ? 'rotate(0deg)' : 'rotate(180deg)';
    }
  }

  function selectLanguage(langCode, langName) {
    console.log('Language selected:', langCode);
    // Ensure span exists
    if (selectedLanguageSpan) {
        selectedLanguageSpan.textContent = langName; // Update button text
    }
    // Ensure dropdown exists
    if (langDropdown && !langDropdown.classList.contains('hidden')) {
      toggleLanguageDropdown(); // Close dropdown
    }
  }

  // --- Event Listeners --- 

  // Listener for the toggle button
  langToggleButton.addEventListener('click', (event) => {
    event.stopPropagation(); 
    toggleLanguageDropdown();
  });

  // Listener for language selection using event delegation
  langDropdown.addEventListener('click', (event) => {
    const targetLi = event.target.closest('li[data-lang-code]'); 
    if (targetLi) {
      const langCode = targetLi.dataset.langCode;
      const langName = targetLi.dataset.langName;
      selectLanguage(langCode, langName);
    }
  });

  console.log("[FOOTER JS] Button and Dropdown listeners attached.");
}

// Close dropdown if clicking outside - Attach this listener regardless of elements found initially,
// as the document always exists.
// IMPORTANT: This relies on langDropdown and langToggleButton being found successfully above.
// If they weren't found, this listener might throw errors or not work as expected.
document.addEventListener('click', (event) => {
  const currentDropdown = document.getElementById('language-dropdown');
  const currentToggleButton = document.getElementById('language-toggle-button');
  
  if (currentDropdown && currentToggleButton && 
      !currentDropdown.classList.contains('hidden') && 
      !currentToggleButton.contains(event.target)) {
       // Manually toggle class here as toggleLanguageDropdown might not be defined
       // if elements weren't found initially.
       currentDropdown.classList.add('hidden');
       const currentArrowIcon = document.getElementById('language-arrow-icon');
       if(currentArrowIcon) {
           currentArrowIcon.style.transform = 'rotate(0deg)';
       }
  }
});
console.log("[FOOTER JS] Document click listener attached.");

// --- End of Initialization Logic --- 










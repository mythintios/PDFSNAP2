// js/dashboardNavLogic.js
export function initDashboardNav() {
  console.log('[DashboardNav] Initialiseren...');
  
  const navLinks = document.querySelectorAll('.nav-link[data-page]');
  const activeClass = 'active-nav-link'; // Assuming this class is styled in design-system.css
  
  function updateActiveNavigation() {
    const currentPath = window.location.pathname;
    console.log('[DashboardNav] Huidig pad voor actieve link check:', currentPath);
    
    let foundActive = false;
    
    // Reset eerst alle links
    navLinks.forEach(link => {
      link.classList.remove(activeClass);
      // Ensure default styling is present (might be redundant if CSS handles it)
      link.classList.remove('bg-[var(--color-primary)]', 'text-[var(--color-white)]');
      link.classList.add('bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]', 'hover:bg-[var(--color-bg-tertiary)]');
    });
    
    // Vind de correcte link
    navLinks.forEach(link => {
      const linkPath = link.getAttribute('href');
      if (linkPath === currentPath) {
        console.log(`[DashboardNav] Exacte match gevonden: ${currentPath}`);
        link.classList.add(activeClass);
        // Apply active styles (assuming activeClass handles this)
        link.classList.remove('bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]', 'hover:bg-[var(--color-bg-tertiary)]');
        link.classList.add('bg-[var(--color-primary)]', 'text-[var(--color-white)]'); // Keep explicit style add for now
        foundActive = true;
      }
    });
    
    if (!foundActive) {
      console.log('[DashboardNav] Geen actieve link gevonden voor pad:', currentPath);
      // Ensure no link has active styles if no match found
      navLinks.forEach(link => {
        link.classList.remove(activeClass);
        link.classList.remove('bg-[var(--color-primary)]', 'text-[var(--color-white)]');
        link.classList.add('bg-[var(--color-bg-primary)]', 'text-[var(--color-text-primary)]', 'hover:bg-[var(--color-bg-tertiary)]');
      });
    }
  }
  
  // Roep eenmaal aan bij laden
  updateActiveNavigation();
  
  // Optioneel: Update bij navigatie (voor SPA)
  // window.addEventListener('popstate', updateActiveNavigation);
  
  // Note: Verwijder de oude getActivePage functie en de content ensure checks als ze niet meer nodig zijn
}













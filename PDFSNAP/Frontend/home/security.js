/**
 * Initializes the accordion functionality for the security page.
 * Ensures that only one accordion item can be open at a time.
 */
export function init() {
  const accordion = document.getElementById('security-accordion');
  if (!accordion) {
    console.warn('Security accordion container not found.');
    return;
  }

  const detailsElements = accordion.querySelectorAll('details');

  detailsElements.forEach(details => {
    details.addEventListener('toggle', (event) => {
      // Check if the details element is being opened
      if (details.open) {
        // Close all other details elements
        detailsElements.forEach(otherDetails => {
          if (otherDetails !== details && otherDetails.open) {
            otherDetails.removeAttribute('open');
          }
        });
      }
    });
  });
}
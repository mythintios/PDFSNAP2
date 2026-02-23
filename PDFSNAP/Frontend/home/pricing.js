// Wait for the DOM to be fully loaded
document.addEventListener('DOMContentLoaded', function() {
    init();
    
    // Add click handlers for billing toggle immediately
    const billingToggles = document.querySelectorAll('.billing-toggle');
    console.log('Found billing toggles:', billingToggles.length);
    billingToggles.forEach(button => {
        button.addEventListener('click', function() {
            console.log('Toggle clicked:', this.dataset.billing);
            toggleBilling(this.dataset.billing);
        });
    });

    // Add click handler for comparison table toggle
    const compareToggle = document.getElementById('compare-toggle');
    if (compareToggle) {
        compareToggle.addEventListener('click', toggleComparison);
    }

    // FAQ Accordion Logic
    const faqDetails = document.querySelectorAll('#faq details');
    faqDetails.forEach(detail => {
        detail.addEventListener('toggle', (event) => {
            // Only run if the detail was opened, not closed
            if (detail.open) {
                // Close all other details elements
                faqDetails.forEach(otherDetail => {
                    if (otherDetail !== detail && otherDetail.open) {
                        otherDetail.removeAttribute('open');
                    }
                });
            }
        });
    });
});

async function init() {
    try {
        // Check if user is logged in (if functions are available)
        if (typeof getCurrentUser === 'function') {
            const currentUser = await getCurrentUser();
        }
        if (typeof maybeStoreRedirectUrl === 'function') {
            maybeStoreRedirectUrl();
        }

        // Add click handlers for plan buttons
        document.querySelectorAll('[data-plan]').forEach(button => {
            button.addEventListener('click', handlePlanSelection);
        });
    } catch (error) {
        console.error('Error in init:', error);
    }
}

function handlePlanSelection(event) {
    const plan = event.currentTarget.getAttribute('data-plan');
    console.log(`Selected plan: ${plan}`);

    switch (plan) {
        case 'essential':
            window.location.href = '/home/edit.html';
            break;
        case 'premium':
            // Redirect to payment page or show payment modal
            console.log('Redirecting to premium payment...');
            break;
        case 'business':
            const nameInput = document.querySelector('input[type="text"]');
            const emailInput = document.querySelector('input[type="email"]');
            console.log('Business inquiry:', {
                name: nameInput.value || 'Not provided',
                email: emailInput.value || 'Not provided'
            });
            // Here you would typically send this data to your backend
            break;
    }
}

function toggleBilling(type) {
    const monthlyBtn = document.querySelector('[data-billing="monthly"]');
    const annualBtn = document.querySelector('[data-billing="annual"]');
    const monthlyPrices = document.querySelectorAll('.monthly-price');
    const annualPrices = document.querySelectorAll('.annual-price');
    
    if (type === 'monthly') {
        // Update button states
        monthlyBtn.classList.add('active');
        annualBtn.classList.remove('active');
        
        // Update prices visibility
        monthlyPrices.forEach(el => el.classList.remove('hidden'));
        annualPrices.forEach(el => el.classList.add('hidden'));
    } else {
        // Update button states
        annualBtn.classList.add('active');
        monthlyBtn.classList.remove('active');
        
        // Update prices visibility
        monthlyPrices.forEach(el => el.classList.add('hidden'));
        annualPrices.forEach(el => el.classList.remove('hidden'));
    }
    console.log(`Switched to ${type} billing`);
}

function toggleComparison() {
    const button = document.getElementById('compare-toggle');
    const arrow = button.querySelector('svg');
    const table = document.getElementById('comparison-table');
    
    // Toggle table visibility
    table.classList.toggle('hidden');
    
    // Rotate arrow and update button border color
    if (table.classList.contains('hidden')) {
        arrow.style.transform = 'rotate(0deg)';
        button.classList.remove('border-red-500'); // Remove active border
        button.classList.add('border-slate-600'); // Restore default border
    } else {
        arrow.style.transform = 'rotate(180deg)';
        button.classList.remove('border-slate-600'); // Remove default border
        button.classList.add('border-red-500'); // Add active border
    }
}










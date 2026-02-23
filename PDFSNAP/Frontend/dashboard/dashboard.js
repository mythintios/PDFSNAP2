import { getCurrentUser, waitForAuth } from '/js/auth.js';
import { getUserFiles } from '/js/storage.js';
import { setupUpload, simulateDownload, simulateDelete, simulateExport } from '/js/upload.js';
import { initTheme } from '/js/theme.js';

// --- PDF Thumbnail Generation ---
const FALLBACK_ICON_SRC = '/assets/pdf-placeholder.svg'; // Updated fallback path
const THUMBNAIL_WIDTH = 512; // Increased from 128 to 512 for larger previews

// PDF.js worker is now configured in HTML head section to ensure proper loading order

async function waitForPdfJs(maxMs = 3000) {
  const start = performance.now();
  return new Promise((resolve, reject) => {
    if (window.pdfjsLib) return resolve(window.pdfjsLib);
    const iv = setInterval(() => {
      if (window.pdfjsLib) {
        clearInterval(iv);
        return resolve(window.pdfjsLib);
      }
      if (performance.now() - start > maxMs) {
        clearInterval(iv);
        return reject(new Error('pdfjsLib not loaded within timeout'));
      }
    }, 30);
  });
}

async function generatePdfThumbnail(pdfUrl, imgElement) {
  // Wait for PDF.js to be available to prevent race conditions
  try {
    await waitForPdfJs();
  } catch (e) {
    console.error('[PDFJS][dash] not ready:', e);
    imgElement.src = FALLBACK_ICON_SRC;
    imgElement.alt = 'PDF Icon (Library load failed)';
    return;
  }

  try {
    if (!pdfUrl) {
      throw new Error('PDF URL is missing');
    }

    // Add base classes initially
    imgElement.classList.add('w-32', 'h-auto', 'rounded-lg', 'object-cover'); // Added h-auto and object-cover
    imgElement.classList.add('md:max-w-full'); // Responsive: default width
    imgElement.classList.add('max-w-[50%]'); // Responsive: mobile width limit

    // Set loading/fallback state initially
    imgElement.src = FALLBACK_ICON_SRC; // Show fallback while loading
    imgElement.alt = 'PDF Thumbnail Preview';

    const loadingTask = pdfjsLib.getDocument(pdfUrl);
    const pdf = await loadingTask.promise;
    const page = await pdf.getPage(1); // Get the first page

    // Increased scale for better quality
    const scale = 4.0; // Increased from 2.5 to 4.0 for sharper rendering
    const viewport = page.getViewport({ scale: scale });

    const canvas = document.createElement('canvas');
    const context = canvas.getContext('2d');
    // Updated: Set canvas dimensions based on the high-resolution viewport
    canvas.height = viewport.height;
    canvas.width = viewport.width;

    const renderContext = {
      canvasContext: context,
      viewport: viewport // Use the high-resolution viewport for rendering
    };

    await page.render(renderContext).promise;

    const dataUrl = canvas.toDataURL('image/png');
    imgElement.src = dataUrl;
    // Add hover effect only after successful load
    imgElement.classList.add('hover:shadow-lg', 'transition-shadow'); // Added transition

  } catch (error) {
    console.error(`Error generating thumbnail for ${pdfUrl}:`, error);
    imgElement.src = FALLBACK_ICON_SRC; // Set fallback icon on error
    imgElement.alt = 'PDF Icon (Preview failed)';
    // Ensure hover effect is not present on error
    imgElement.classList.remove('hover:shadow-lg');
  }
}
// --- End PDF Thumbnail Generation ---

const availableActions = [
  { id: 'Merge PDFs', label: 'PDF Combineren', icon: '<svg class="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 6v6m0 0v6m0-6h6m-6 0H6" /></svg>', color: 'red' },
  { id: 'Split PDF', label: 'PDF Splitsen', icon: '<svg class="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8 7v8a2 2 0 002 2h6M8 7V5a2 2 0 012-2h4.586a1 1 0 01.707.293l4.414 4.414a1 1 0 01.293.707V15a2 2 0 01-2 2h-2M8 7H6a2 2 0 00-2 2v10a2 2 0 002 2h8a2 2 0 002-2v-2" /></svg>', color: 'blue' },
  { id: 'Sign Document', label: 'Ondertekenen', icon: '<svg class="w-5 h-5 text-green-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" /></svg>', color: 'green' },
  { id: 'OCR Scan', label: 'OCR Scan', icon: '<svg class="w-5 h-5 text-purple-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>', color: 'purple' },
  { id: 'Upload PDF', label: 'Upload PDF', icon: '<svg class="w-5 h-5 text-yellow-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-8l-4-4m0 0L8 8m4-4v12" /></svg>', color: 'yellow' },
  { id: 'Fill In Form', label: 'Formulier Invullen', icon: '<svg class="w-5 h-5 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>', color: 'indigo' },
  { id: 'Extract Pages', label: 'Pagina\'s Extraheren', icon: '<svg class="w-5 h-5 text-pink-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>', color: 'pink' },
  { id: 'Delete Pages', label: 'Pagina\'s Verwijderen', icon: '<svg class="w-5 h-5 text-gray-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m14 0H5M9 7V4a1 1 0 011-1h4a1 1 0 011 1v3M12 11v5" /></svg>', color: 'gray' },
  { id: 'Compress PDF', label: 'PDF Comprimeren', icon: '<svg class="w-5 h-5 text-cyan-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v4m0 0h-4m4 0l-5-5" /></svg>', color: 'cyan' },
  { id: 'Protect PDF', label: 'PDF Beveiligen', icon: '<svg class="w-5 h-5 text-lime-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" /></svg>', color: 'lime' },
  { id: 'Rotate Pages', label: 'Pagina\'s Roteren', icon: '<svg class="w-5 h-5 text-orange-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m-15.357-2a8.001 8.001 0 0015.357 2m0 0h-4.418" /></svg>', color: 'orange' },
  { id: 'Watermark PDF', label: 'Watermerk Toevoegen', icon: '<svg class="w-5 h-5 text-teal-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636M12 3v1m0 16v1m-8-9H3m18 0h-1m-4.293-4.293l-.707-.707M6.343 17.657l-.707-.707m12.02-.707l-.707.707M6.343 6.343l-.707.707" /></svg>', color: 'teal' },
];

// NEW: Define Quick Action Categories
const quickActionCategories = [
  {
    id: 'edit-fill',
    title: "Aanpassen & Invullen",
    actionIds: ['Fill In Form', 'Sign Document', 'OCR Scan'] // Grouping existing actions
  },
  {
    id: 'organize',
    title: "Splitsen & Samenvoegen",
    actionIds: ['Merge PDFs', 'Split PDF', 'Extract Pages', 'Delete Pages', 'Rotate Pages']
  },
  {
    id: 'convert',
    title: "Converteren",
    actionIds: [] // Placeholder - Add actual action IDs if/when available in availableActions
                 // e.g., 'PDFtoWord', 'PDFtoPNG'
  },
  {
    id: 'secure-optimize',
    title: "Beveiligen & Optimaliseren",
    actionIds: ['Protect PDF', 'Compress PDF', 'Watermark PDF', 'Upload PDF'] // Grouping Upload here for now
  },
];

// HERSTELD: Voor de 4 aanpasbare slots
const defaultQuickActionsArray = [
  'Merge PDFs',
  'Split PDF',
  'Sign Document',
  'OCR Scan'
];
const QUICK_ACTIONS_STORAGE_KEY = 'pdfsnapQuickActions'; 

// DOM Elements
let quickActionsContainer; 
let modal, closeBtn, cancelBtn, saveBtn, modalActionCategoriesContainer;
let modalSlotNumberSpan;
let currentEditingSlot = null;
let selectedActionInModal = null;
let toastTimeout = null;

function getElements() {
  quickActionsContainer = document.getElementById('quick-actions-container');
  modal = document.getElementById('customize-quick-actions-modal');
  closeBtn = document.getElementById('close-modal-btn');
  cancelBtn = document.getElementById('cancel-edit-quick-actions');
  saveBtn = document.getElementById('save-quick-actions');
  modalActionCategoriesContainer = document.getElementById('modal-action-categories');
  modalSlotNumberSpan = document.getElementById('modal-slot-number');
  console.log('getElements (Slots) - Container:', !!quickActionsContainer, 'Modal:', !!modal);
  console.log('getElements (Modal Categories) - Container:', !!modalActionCategoriesContainer);
}

// Function to display a toast message
function showToast(message) {
  if (toastTimeout) {
    clearTimeout(toastTimeout);
  }
  const existingToast = document.getElementById('toast-notification');
  if (existingToast) {
    existingToast.remove();
  }
  const toast = document.createElement('div');
  toast.id = 'toast-notification';
  toast.className = 'fixed bottom-5 right-5 p-3 rounded-lg shadow-md bg-slate-700 text-white dark:bg-slate-200 dark:text-slate-900 transition-all duration-300 ease-out opacity-0 translate-y-2';
  toast.textContent = message;
  document.body.appendChild(toast);
  toast.offsetHeight;
  toast.classList.remove('opacity-0', 'translate-y-2');
  toast.classList.add('opacity-100', 'translate-y-0');
  toastTimeout = setTimeout(() => {
    toast.classList.remove('opacity-100', 'translate-y-0');
    toast.classList.add('opacity-0', 'translate-y-2');
    setTimeout(() => {
        if(toast.parentNode) {
             toast.remove();
        }
        toastTimeout = null;
    }, 300);
  }, 2500);
}

// HERSTELD: Functies voor modal en aanpasbare slots
function closeModal() {
  if (!modal) return;
  modal.classList.remove('opacity-100');
  modal.classList.add('opacity-0');
  setTimeout(() => {
      modal.classList.add('hidden');
      modal.dataset.editingSlot = '';
      currentEditingSlot = null;
      selectedActionInModal = null;
      if(modalActionCategoriesContainer) modalActionCategoriesContainer.innerHTML = '';
  }, 200);
}

function getSavedQuickActions() {
  const saved = localStorage.getItem(QUICK_ACTIONS_STORAGE_KEY);
  if (!saved) {
    return [...defaultQuickActionsArray];
  }
  try {
    const parsed = JSON.parse(saved);
    if (typeof parsed === 'object' && !Array.isArray(parsed) && parsed !== null && Object.keys(parsed).length > 0) {
      console.warn('Migrating quick actions from old format.');
      const migratedArray = [
        parsed.slot1 || defaultQuickActionsArray[0],
        parsed.slot2 || defaultQuickActionsArray[1],
        parsed.slot3 || defaultQuickActionsArray[2],
        parsed.slot4 || defaultQuickActionsArray[3],
      ];
      localStorage.setItem(QUICK_ACTIONS_STORAGE_KEY, JSON.stringify(migratedArray));
      return migratedArray;
    }
    if (Array.isArray(parsed) && parsed.length === 4 && parsed.every(item => typeof item === 'string')) {
      return parsed;
    }
    console.warn('Invalid quick actions format found. Resetting.');
    localStorage.removeItem(QUICK_ACTIONS_STORAGE_KEY);
    return [...defaultQuickActionsArray];
  } catch (e) {
    console.error("Error parsing saved quick actions:", e);
    localStorage.removeItem(QUICK_ACTIONS_STORAGE_KEY);
    return [...defaultQuickActionsArray];
  }
}

// NEW: Renders the category structure inside the modal
function renderModalCategoriesAndActions(initialActionId) {
  if (!modalActionCategoriesContainer) return;
  modalActionCategoriesContainer.innerHTML = '';
  selectedActionInModal = initialActionId;

  quickActionCategories.forEach(category => {
    const categoryWrapper = document.createElement('div');
    categoryWrapper.className = 'modal-category-wrapper border border-transparent rounded-lg overflow-hidden';

    const header = document.createElement('button');
    header.className = 'modal-category-header w-full flex justify-between items-center p-3 dashboard-menu-header rounded-t-lg focus:outline-none focus:ring-2 focus:ring-red-400 transition-colors';
    header.dataset.categoryId = category.id;
    header.setAttribute('aria-expanded', 'false');
    header.innerHTML = `
      <span class="font-medium">${category.title}</span>
      <svg class="chevron-icon w-5 h-5 transform transition-transform duration-200 ease-in-out text-slate-500 dark:text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 9l-7 7-7-7" /></svg>
    `;

    const submenu = document.createElement('div');
    submenu.className = 'modal-submenu dashboard-menu-submenu max-h-0 overflow-hidden transition-all duration-300 ease-in-out rounded-b-lg';
    submenu.dataset.submenuId = category.id;
    submenu.setAttribute('role', 'region');
    submenu.setAttribute('aria-hidden', 'true');

    const actionList = document.createElement('ul');
    actionList.className = 'p-2 space-y-1';

    let categoryContainsInitialAction = false;
    if (category.actionIds.length > 0) {
      category.actionIds.forEach(actionId => {
        const actionDetails = availableActions.find(a => a.id === actionId);
        if (actionDetails) {
          const listItem = document.createElement('li');
          const actionButton = document.createElement('button');
          actionButton.className = 'dashboard-menu-item w-full flex items-center gap-3 p-2 rounded text-sm';
          actionButton.dataset.actionId = actionDetails.id;
          actionButton.innerHTML = `${actionDetails.icon} <span>${actionDetails.label}</span>`;
          
          if (actionDetails.id === initialActionId) {
            actionButton.classList.add('font-semibold', 'border', 'border-red-500', 'bg-red-50', 'dark:bg-red-900/30'); 
            categoryContainsInitialAction = true;
          }
          
          listItem.appendChild(actionButton);
          actionList.appendChild(listItem);
        }
      });
    } else {
      actionList.innerHTML = '<li class="p-2 text-sm dashboard-text-muted text-center">Geen acties beschikbaar</li>';
    }
    submenu.appendChild(actionList);

    categoryWrapper.appendChild(header);
    categoryWrapper.appendChild(submenu);
    modalActionCategoriesContainer.appendChild(categoryWrapper);

    if (categoryContainsInitialAction) {
        header.setAttribute('aria-expanded', 'true');
        header.querySelector('.chevron-icon')?.classList.add('rotate-180');
        submenu.classList.add('submenu-open');
        submenu.setAttribute('aria-hidden', 'false');
        setTimeout(() => { submenu.style.maxHeight = submenu.scrollHeight + "px"; }, 0); 
        categoryWrapper.classList.add('border-slate-300', 'dark:border-slate-600');
        categoryWrapper.classList.remove('border-transparent');
    }
  });
}

function openQuickActionModal(slotId) {
  if (!modal || !modalActionCategoriesContainer || !modalSlotNumberSpan) {
      console.error("Modal elements not found for opening.");
      return;
  }
  currentEditingSlot = parseInt(slotId, 10);
  if (isNaN(currentEditingSlot) || currentEditingSlot < 1 || currentEditingSlot > 4) return;

  modal.dataset.editingSlot = currentEditingSlot;
  modalSlotNumberSpan.textContent = `#${currentEditingSlot}`;
  const currentActions = getSavedQuickActions();
  const actionForThisSlot = currentActions[currentEditingSlot - 1];

  renderModalCategoriesAndActions(actionForThisSlot);

  modal.classList.remove('hidden');
  modal.offsetHeight;
  modal.classList.remove('opacity-0');
  modal.classList.add('opacity-100');
  modalActionCategoriesContainer.focus(); 
}

function saveQuickAction() {
  if (!currentEditingSlot || selectedActionInModal === null) {
      console.error("Slot or selected action invalid for saving.");
      showToast("Selecteer eerst een actie! ⚠️"); 
      return;
  }
  const slotIndex = currentEditingSlot - 1;
  const newActionId = selectedActionInModal;
  const currentActions = getSavedQuickActions();
  currentActions[slotIndex] = newActionId;

  try {
    localStorage.setItem(QUICK_ACTIONS_STORAGE_KEY, JSON.stringify(currentActions));
    updateQuickActionButton(currentEditingSlot, newActionId);
    closeModal();
    showToast('Snelle actie opgeslagen ✅');
  } catch (e) {
    console.error("Error saving quick action:", e);
    alert('Opslaan mislukt.');
  }
}

function renderQuickActions() {
  if (!quickActionsContainer) return;
  const actionsToRender = getSavedQuickActions();
  quickActionsContainer.innerHTML = '';
  actionsToRender.forEach((actionId, index) => {
    let actionDetails = availableActions.find(a => a.id === actionId);
    const slotId = index + 1;
    if (!actionDetails) {
      console.warn(`Action ID '${actionId}' slot ${slotId} not found. Using default.`);
      actionDetails = availableActions.find(a => a.id === defaultQuickActionsArray[index]) || availableActions[0];
    }
    const actionWrapper = document.createElement('div');
    actionWrapper.className = 'relative group';
    actionWrapper.dataset.slot = slotId;
    const button = document.createElement('button');
    button.className = 'dashboard-button dashboard-action-outline w-full flex items-center justify-center gap-2 p-3 rounded-lg';
    button.dataset.action = actionDetails.id;
    button.innerHTML = `${actionDetails.icon}<span class="truncate">${actionDetails.label}</span>`;
    button.addEventListener('click', () => handleQuickActionClick(actionDetails.id));

    const editButton = document.createElement('button');
    editButton.className = 'edit-quick-action absolute top-1 right-1 p-1 rounded-full bg-white dark:bg-slate-600 hover:bg-slate-200 dark:hover:bg-slate-500 text-slate-500 dark:text-slate-300 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity';
    editButton.ariaLabel = `Bewerk actie slot ${slotId}`;
    editButton.dataset.slot = slotId;
    editButton.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" viewBox="0 0 20 20" fill="currentColor"><path d="M13.586 3.586a2 2 0 112.828 2.828l-.793.793-2.828-2.828.793-.793zM11.379 5.793L3 14.172V17h2.828l8.38-8.379-2.83-2.828z" /></svg>`;

    actionWrapper.appendChild(button);
    actionWrapper.appendChild(editButton);
    quickActionsContainer.appendChild(actionWrapper);
  });
}

function updateQuickActionButton(slotId, newActionId) {
    if (!quickActionsContainer) return;
    const actionWrapper = quickActionsContainer.querySelector(`div[data-slot="${slotId}"]`);
    if (!actionWrapper) {
        console.error(`Action wrapper for slot ${slotId} not found.`);
        renderQuickActions();
        return;
    }
    const actionDetails = availableActions.find(a => a.id === newActionId);
    if (!actionDetails) {
        console.error(`Action details for ID '${newActionId}' not found.`);
        return;
    }
    const button = actionWrapper.querySelector('button:not(.edit-quick-action)');
    const editButton = actionWrapper.querySelector('button.edit-quick-action');
    if (!button || !editButton) {
        console.error(`Buttons not found in wrapper for slot ${slotId}.`);
        renderQuickActions();
        return;
    }
    const colors = {
        bgColor: `bg-${actionDetails.color}-50`,
        hoverBgColor: `hover:bg-${actionDetails.color}-100`,
        darkBgColor: `dark:bg-slate-700`,
        darkHoverBgColor: `dark:hover:bg-slate-600`
    };
    button.className = `w-full flex items-center justify-center gap-2 p-3 rounded-lg ${colors.bgColor} ${colors.darkBgColor} ${colors.hoverBgColor} ${colors.darkHoverBgColor} transition-colors`;
    button.dataset.action = actionDetails.id;
    button.innerHTML = `${actionDetails.icon}<span class="truncate">${actionDetails.label}</span>`;
    editButton.ariaLabel = `Bewerk actie slot ${slotId}`;
}

// BIJGEWERKT: Event Listeners (Removed dashboard category listeners)
function addEventListeners() {
  console.log('addEventListeners called for slots and modal');

  if (quickActionsContainer) {
    quickActionsContainer.addEventListener('click', (event) => {
      const editButton = event.target.closest('.edit-quick-action');
      if (editButton && editButton.dataset.slot) {
        openQuickActionModal(editButton.dataset.slot);
      }
    });
  } else {
      console.error('Customizable Quick Actions container not found');
  }

  if (modal) {
      if (closeBtn) closeBtn.addEventListener('click', closeModal);
      if (cancelBtn) cancelBtn.addEventListener('click', closeModal);
      if (saveBtn) saveBtn.addEventListener('click', saveQuickAction);

      if (modalActionCategoriesContainer) {
          modalActionCategoriesContainer.addEventListener('click', (event) => {
              const header = event.target.closest('.modal-category-header');
              const actionButton = event.target.closest('.modal-action-button');
              if (header) {
                  const submenu = header.nextElementSibling;
                  const icon = header.querySelector('.chevron-icon');
                  if (!submenu || !submenu.classList.contains('modal-submenu')) return;
                  const isOpen = submenu.style.maxHeight && submenu.style.maxHeight !== '0px';
                  modalActionCategoriesContainer.querySelectorAll('.modal-submenu').forEach(sm => {
                       if (sm !== submenu && sm.style.maxHeight && sm.style.maxHeight !== '0px') {
                            sm.style.maxHeight = '0px';
                            const h = sm.previousElementSibling;
                            h?.querySelector('.chevron-icon')?.classList.remove('rotate-180');
                            h?.setAttribute('aria-expanded', 'false');
                            sm.setAttribute('aria-hidden', 'true');
                            sm.closest('.modal-category-wrapper')?.classList.remove('border-slate-300', 'dark:border-slate-600');
                            sm.closest('.modal-category-wrapper')?.classList.add('border-transparent');
                       }
                   });
                   if (isOpen) {
                       submenu.style.maxHeight = '0px';
                       if(icon) icon.classList.remove('rotate-180');
                       header.setAttribute('aria-expanded', 'false');
                       submenu.setAttribute('aria-hidden', 'true');
                       header.closest('.modal-category-wrapper')?.classList.remove('border-slate-300', 'dark:border-slate-600');
                       header.closest('.modal-category-wrapper')?.classList.add('border-transparent');
                   } else {
                       submenu.style.maxHeight = submenu.scrollHeight + 'px';
                       if(icon) icon.classList.add('rotate-180');
                       header.setAttribute('aria-expanded', 'true');
                       submenu.setAttribute('aria-hidden', 'false');
                       header.closest('.modal-category-wrapper')?.classList.add('border-slate-300', 'dark:border-slate-600');
                       header.closest('.modal-category-wrapper')?.classList.remove('border-transparent');
                   }
              } else if (actionButton) {
                  const actionId = actionButton.dataset.actionId;
                  selectedActionInModal = actionId;
                  modalActionCategoriesContainer.querySelectorAll('.modal-action-button').forEach(btn => {
                      btn.classList.remove('font-semibold', 'border', 'border-red-500', 'bg-red-50', 'dark:bg-red-900/30');
                  });
                  actionButton.classList.add('font-semibold', 'border', 'border-red-500', 'bg-red-50', 'dark:bg-red-900/30');
              }
          });
      } else {
          console.error("Modal categories container not found for delegation.");
      }

  } else {
      console.warn('Modal element not found, skipping all modal listeners.');
  }

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.classList.contains('hidden')) {
      closeModal();
    }
  });
}

// BIJGEWERKT: initDashboard only renders slots
export async function initDashboard() {
  // Wait for Firebase Auth to initialize
  const user = await waitForAuth();
  if (!user) {
    if (!localStorage.getItem('redirectTo')) {
      localStorage.setItem('redirectTo', window.location.pathname);
    }
    window.location.href = '/login/login.html';
    return;
  }

  const emailElement = document.getElementById('user-email');
  if (emailElement) {
    emailElement.textContent = user.email;
  }

  await updateStats();

  const fileGrid = document.getElementById('file-grid');
  setupUpload('#file-input', async () => {
    await renderFileList(fileGrid);
    await updateStats();
  });

  await renderFileList(fileGrid);
  setupSearch();
  setupSorting();

  getElements();

  if (quickActionsContainer && modal) { 
     renderQuickActions();
  } else {
      console.error("Customizable Quick Actions container or modal elements not found during init.")
  }

  addEventListeners(); 
}

// Helper function to generate a likely URL from an action ID
function getActionUrl(actionId) {
  if (!actionId) return '#'; // Fallback
  // Example conversion: 'Merge PDFs' -> '/merge-pdfs.html'
  // Example conversion: 'OCR Scan' -> '/ocr-scan.html'
  const baseName = actionId
    .toLowerCase()
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/[^a-z0-9-]/g, ''); // Remove invalid characters
  return `/${baseName}.html`; // Assuming .html extension
}

// BIJGEWERKT: Generic handler - now navigates
function handleQuickActionClick(actionId) {
  console.log(`Action button clicked: ${actionId}. Navigating...`);
  const targetUrl = getActionUrl(actionId);
  
  if (targetUrl && targetUrl !== '#') {
    window.location.href = targetUrl;
  } else {
    console.warn(`Could not determine URL for action ID: ${actionId}`);
    // Optionally show a toast that the action isn't implemented yet
    showToast(`Navigatie voor '${actionId}' nog niet beschikbaar.`);
  }
}

async function updateStats() {
  console.log("Updating stats...");
  const totalFilesElement = document.getElementById('total-files');
  const storageUsedElement = document.getElementById('storage-used');
  const storageBarElement = document.getElementById('storage-bar');
  const recentActivityElement = document.getElementById('recent-activity');

  try {
      const files = await getUserFiles();
      const fileCount = files.length;
      const totalSizeMB = files.reduce((sum, file) => sum + (file.size / (1024 * 1024)), 0);
      const storagePercentage = Math.min(100, (totalSizeMB / 1000) * 100);
      const recentActions = files.filter(f => new Date(f.lastModified) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length;

      if (totalFilesElement) totalFilesElement.textContent = fileCount;
      if (storageUsedElement) storageUsedElement.textContent = totalSizeMB.toFixed(1);
      if (storageBarElement) storageBarElement.style.width = `${storagePercentage}%`;
      if (recentActivityElement) recentActivityElement.textContent = recentActions;

  } catch (e) {
      console.error("Error updating stats:", e);
      if (totalFilesElement) totalFilesElement.textContent = 'Fout';
      if (storageUsedElement) storageUsedElement.textContent = 'Fout';
      if (storageBarElement) storageBarElement.style.width = '0%';
      if (recentActivityElement) recentActivityElement.textContent = 'Fout';
  }
}

async function renderFileList(container, searchQuery = '', customFiles = null) {
    console.log("Rendering file list with search:", searchQuery);
    if (!container) {
        console.error("File list container not found!");
        return;
    }

    // Show loading state
    container.innerHTML = `
        <div class="col-span-full text-center py-8">
            <div class="animate-spin rounded-full h-8 w-8 border-b-2 border-red-500 mx-auto"></div>
            <p class="mt-2 dashboard-text-secondary">Bestanden laden...</p>
        </div>
    `;

    try {
        const files = customFiles || await getUserFiles();
        const filteredFiles = files.filter(file =>
            file.name.toLowerCase().includes(searchQuery.toLowerCase())
        );

        container.innerHTML = ''; // Clear loading state

        if (filteredFiles.length === 0) {
            // Enhanced empty state
            container.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <svg class="mx-auto h-12 w-12 dashboard-text-muted" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                    <h3 class="mt-2 text-sm font-medium dashboard-text-primary">Geen bestanden</h3>
                    <p class="mt-1 text-sm dashboard-text-secondary">
                        ${searchQuery ? 'Geen bestanden gevonden voor deze zoekopdracht.' : 'Upload je eerste PDF om te beginnen.'}
                    </p>
                    ${!searchQuery ? `
                        <div class="mt-6">
                            <button onclick="document.getElementById('file-input').click()" class="dashboard-button-primary px-4 py-2 text-sm font-medium rounded-lg">
                                Upload je eerste PDF
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
            return;
        }

        // Render file cards
        filteredFiles.forEach(file => {
            const fileCard = createFileCard(file);
            container.appendChild(fileCard);
        });

    } catch (error) {
        console.error("Error rendering file list:", error);
        container.innerHTML = `
            <div class="col-span-full text-center py-8">
                <p class="dashboard-text-secondary">Fout bij laden van bestanden</p>
            </div>
        `;
    }
}

/**
 * Create a file card element with PDF thumbnail
 * @param {Object} file - File object with name, size, lastModified, etc.
 * @returns {HTMLElement} - File card element
 */
function createFileCard(file) {
    const card = document.createElement('div');
    card.className = 'dashboard-card flex flex-col p-4 rounded-lg shadow-sm hover:shadow-md transition-shadow cursor-pointer';
    card.dataset.fileName = file.name;
    
    // Create thumbnail container
    const thumbnailContainer = document.createElement('div');
    thumbnailContainer.className = 'relative mb-3 flex justify-center';
    
    // Create thumbnail image
    const thumbnail = document.createElement('img');
    thumbnail.className = 'w-24 h-32 object-cover rounded border';
    thumbnail.alt = `${file.name} preview`;
    
    // Generate PDF thumbnail if it's a PDF file
    if (file.name.toLowerCase().endsWith('.pdf') && file.url) {
        generatePdfThumbnail(file.url, thumbnail);
    } else {
        // Use fallback icon for non-PDF files
        thumbnail.src = FALLBACK_ICON_SRC;
        thumbnail.alt = 'File icon';
    }
    
    thumbnailContainer.appendChild(thumbnail);
    
    // Create file info section
    const fileInfo = document.createElement('div');
    fileInfo.className = 'flex-1';
    
    // File name
    const fileName = document.createElement('h3');
    fileName.className = 'text-sm font-medium dashboard-text-primary truncate mb-1';
    fileName.textContent = file.name;
    fileName.title = file.name; // Show full name on hover
    
    // File details
    const fileDetails = document.createElement('div');
    fileDetails.className = 'text-xs dashboard-text-secondary space-y-1';
    
    // File size
    const fileSize = document.createElement('p');
    fileSize.textContent = formatFileSize(file.size);
    
    // Last modified
    const lastModified = document.createElement('p');
    lastModified.textContent = formatDate(file.lastModified);
    
    fileDetails.appendChild(fileSize);
    fileDetails.appendChild(lastModified);
    
    fileInfo.appendChild(fileName);
    fileInfo.appendChild(fileDetails);
    
    // Create actions menu
    const actionsMenu = createFileActionsMenu(file);
    
    // Assemble card
    card.appendChild(thumbnailContainer);
    card.appendChild(fileInfo);
    card.appendChild(actionsMenu);
    
    // Add click handler for file preview/open
    card.addEventListener('click', (e) => {
        // Don't trigger if clicking on actions menu
        if (!e.target.closest('.file-actions-menu')) {
            handleFileClick(file);
        }
    });
    
    return card;
}

/**
 * Create file actions menu (3-dots menu)
 * @param {Object} file - File object
 * @returns {HTMLElement} - Actions menu element
 */
function createFileActionsMenu(file) {
    const menuContainer = document.createElement('div');
    menuContainer.className = 'file-actions-menu relative';
    
    const menuButton = document.createElement('button');
    menuButton.className = 'p-1 rounded hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors';
    menuButton.innerHTML = `
        <svg class="w-4 h-4 dashboard-text-secondary" fill="currentColor" viewBox="0 0 20 20">
            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z"/>
        </svg>
    `;
    
    // Add menu functionality
    menuButton.addEventListener('click', (e) => {
        e.stopPropagation();
        showFileActionsMenu(file, menuButton);
    });
    
    menuContainer.appendChild(menuButton);
    return menuContainer;
}

/**
 * Show file actions menu
 * @param {Object} file - File object
 * @param {HTMLElement} button - Menu button element
 */
function showFileActionsMenu(file, button) {
    // Create dropdown menu
    const menu = document.createElement('div');
    menu.className = 'absolute right-0 top-full mt-1 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg z-10 min-w-32';
    
    const actions = [
        { label: 'Download', icon: '⬇️', action: () => simulateDownload(file) },
        { label: 'Export', icon: '📤', action: () => simulateExport(file) },
        { label: 'Delete', icon: '🗑️', action: () => simulateDelete(file), danger: true }
    ];
    
    actions.forEach(action => {
        const item = document.createElement('button');
        item.className = `w-full text-left px-3 py-2 text-sm hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center gap-2 ${action.danger ? 'text-red-600 dark:text-red-400' : 'dashboard-text-primary'}`;
        item.innerHTML = `<span>${action.icon}</span> ${action.label}`;
        
        item.addEventListener('click', (e) => {
            e.stopPropagation();
            action.action();
            menu.remove();
        });
        
        menu.appendChild(item);
    });
    
    // Position and show menu
    button.parentElement.appendChild(menu);
    
    // Close menu when clicking outside
    setTimeout(() => {
        document.addEventListener('click', function closeMenu() {
            menu.remove();
            document.removeEventListener('click', closeMenu);
        });
    }, 0);
}

/**
 * Handle file click (open/preview)
 * @param {Object} file - File object
 */
function handleFileClick(file) {
    console.log('Opening file:', file.name);
    // TODO: Implement file preview/open functionality
    showToast(`Opening ${file.name}...`);
}

/**
 * Format file size in human readable format
 * @param {number} bytes - File size in bytes
 * @returns {string} - Formatted file size
 */
function formatFileSize(bytes) {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + ' ' + sizes[i];
}

/**
 * Format date in human readable format
 * @param {string|Date} date - Date to format
 * @returns {string} - Formatted date
 */
function formatDate(date) {
    const d = new Date(date);
    const now = new Date();
    const diffTime = Math.abs(now - d);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    if (diffDays === 1) return 'Vandaag';
    if (diffDays === 2) return 'Gisteren';
    if (diffDays <= 7) return `${diffDays} dagen geleden`;
    
    return d.toLocaleDateString('nl-NL', { 
        day: 'numeric', 
        month: 'short',
        year: d.getFullYear() !== now.getFullYear() ? 'numeric' : undefined
    });
}

// Search and sorting functionality
function setupSearch() {
    const searchInput = document.querySelector('input[placeholder*="Zoeken"]');
    if (searchInput) {
        searchInput.addEventListener('input', async (e) => {
            const query = e.target.value;
            const fileGrid = document.getElementById('file-grid');
            await renderFileList(fileGrid, query);
        });
    }
}

function setupSorting() {
    const sortButton = document.querySelector('button:contains("Sorteren")');
    if (sortButton) {
        sortButton.addEventListener('click', () => {
            showToast('Sorteer functionaliteit komt binnenkort!');
        });
    }
}

// Test function for upload functionality
window.testUploadFunction = function testUploadFunction() {
    console.log('Testing upload function...');
    showToast('Upload test gestart - check console voor details');
    
    // Simulate file upload
    const testFile = {
        name: 'test-document.pdf',
        size: 1024 * 1024 * 2.5, // 2.5MB
        lastModified: new Date().toISOString(),
        url: '/assets/test-pdf.pdf' // This would be a real URL in production
    };
    
    console.log('Test file created:', testFile);
}ElementById('file-input').click()" class="dashboard-button-primary px-4 py-2 text-sm font-medium rounded-lg">
                                Upload je eerste PDF
                            </button>
                        </div>
                    ` : ''}
                </div>
            `;
            return;
        }

    filteredFiles.forEach(file => {
        // --- Debugging --- 
        console.log('Processing file:', { 
            name: file.name, 
            mimeType: file.mimeType, 
            url: file.url, 
            id: file.id 
        });
        // --- End Debugging ---

        const fileElement = document.createElement('div');
        fileElement.className = 'dashboard-card relative flex flex-col p-3 rounded-lg shadow transition-all duration-200 hover:shadow-lg overflow-hidden hover:ring-1 hover:ring-red-200 cursor-pointer';

        // Header with title and 3-dots menu
        const headerContainer = document.createElement('div');
        headerContainer.className = 'flex items-start justify-between mb-2';

        const titleContainer = document.createElement('div');
        titleContainer.className = 'flex-1 min-w-0';
        
        const formattedDate = new Date(file.lastModified).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short', year: 'numeric' });
        const fileSizeMB = (file.size / (1024 * 1024)).toFixed(2);
        
        titleContainer.innerHTML = `
            <h3 class="text-sm font-semibold text-slate-900 dark:text-white truncate mb-1" title="${file.name}">
                ${file.name}
            </h3>
            <p class="text-xs text-slate-500 dark:text-slate-400">
                ${fileSizeMB} MB • ${formattedDate}
            </p>
        `;

        // 3-dots menu button
        const menuButton = document.createElement('button');
        menuButton.className = 'flex-shrink-0 p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors';
        menuButton.innerHTML = `
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20">
                <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
            </svg>
        `;

        // Dropdown menu (initially hidden)
        const dropdownMenu = document.createElement('div');
        dropdownMenu.className = 'absolute top-8 right-2 bg-white dark:bg-slate-800 rounded-lg shadow-lg border border-slate-200 dark:border-slate-700 py-1 z-10 hidden min-w-[140px]';
        dropdownMenu.innerHTML = `
            <button class="w-full px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2" data-action="preview">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                </svg>
                Voorvertoning
            </button>
            <button class="w-full px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2" data-action="download">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" />
                </svg>
                Downloaden
            </button>
            <button class="w-full px-3 py-2 text-left text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-700 flex items-center gap-2" data-action="export">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M8.684 13.342C8.886 12.938 9 12.482 9 12c0-.482-.114-.938-.316-1.342m0 2.684a3 3 0 110-2.684m0 2.684l6.632 3.316m-6.632-6.01l6.632-3.316m0 0a3 3 0 105.367-2.684 3 3 0 00-5.367 2.684zm0 9.316a3 3 0 105.367 2.684 3 3 0 00-5.367-2.684z" />
                </svg>
                Exporteren
            </button>
            <hr class="my-1 border-slate-200 dark:border-slate-600">
            <button class="w-full px-3 py-2 text-left text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-900/20 flex items-center gap-2" data-action="delete">
                <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                Verwijderen
            </button>
        `;

        headerContainer.appendChild(titleContainer);
        headerContainer.appendChild(menuButton);
        fileElement.appendChild(headerContainer);
        fileElement.appendChild(dropdownMenu);

        // Thumbnail container (smaller for mini preview)
        const thumbnailContainer = document.createElement('div');
        thumbnailContainer.className = 'flex-shrink-0 w-full h-32 rounded-lg overflow-hidden shadow-sm bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600';

        if (file.mimeType === 'application/pdf' && file.url) {
            console.log('-> PDF detected, generating mini thumbnail for:', file.name);
            const img = document.createElement('img');
            img.className = "w-full h-full object-contain transition-transform duration-300 hover:scale-105";
            img.alt = `${file.name} Thumbnail`;
            thumbnailContainer.appendChild(img);
            generatePdfThumbnail(file.url, img); 
        } else {
            console.log('-> Not a PDF or URL missing, using fallback icon for:', file.name);
            thumbnailContainer.innerHTML = `
                <div class="w-full h-full flex items-center justify-center">
                    <svg class="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
            `;
        }

        // Menu button event handler
        menuButton.addEventListener('click', (e) => {
            e.stopPropagation();
            
            // Close all other open menus
            document.querySelectorAll('.dashboard-card .absolute').forEach(menu => {
                if (menu !== dropdownMenu) {
                    menu.classList.add('hidden');
                }
            });
            
            // Toggle this menu
            dropdownMenu.classList.toggle('hidden');
        });

        // Dropdown menu event handlers
        dropdownMenu.addEventListener('click', (e) => {
            e.stopPropagation();
            const action = e.target.closest('button')?.dataset.action;
            
            if (action) {
                dropdownMenu.classList.add('hidden');
                
                switch (action) {
                    case 'preview':
                        if (window.openPDFPreview) {
                            window.openPDFPreview(file.url, file.name);
                        } else {
                            console.error('PDF preview not available');
                        }
                        break;
                    case 'download':
                        simulateDownload(file.name, file.url);
                        break;
                    case 'export':
                        simulateExport(file.name);
                        break;
                    case 'delete':
                        if (confirm(`Weet u zeker dat u ${file.name} wilt verwijderen?`)) {
                            simulateDelete(file.id).then(async () => {
                                await renderFileList(container, document.getElementById('search-input')?.value || '');
                                await updateStats();
                                showToast(`${file.name} verwijderd.`);
                            });
                        }
                        break;
                }
            }
        });

        // Add click functionality to open preview for PDFs (click on thumbnail or title area)
        if (file.mimeType === 'application/pdf' && file.url) {
            const clickableAreas = [thumbnailContainer, titleContainer];
            clickableAreas.forEach(area => {
                area.style.cursor = 'pointer';
                area.addEventListener('click', (e) => {
                    e.stopPropagation();
                    if (window.openPDFPreview) {
                        window.openPDFPreview(file.url, file.name);
                    } else {
                        console.error('PDF preview not available');
                    }
                });
            });
        }

        // Close dropdown when clicking outside
        document.addEventListener('click', (e) => {
            if (!fileElement.contains(e.target)) {
                dropdownMenu.classList.add('hidden');
            }
        });

        // Assemble the card
        fileElement.appendChild(thumbnailContainer);

        container.appendChild(fileElement);
    });
    } catch (error) {
        console.error('renderFileList: Error loading files:', error);
        console.error('renderFileList: Error stack:', error.stack);
        
        // Try to show demo files as fallback
        try {
            console.log('renderFileList: Attempting fallback to demo files...');
            const demoFiles = [
                {
                    id: 'demo-1',
                    name: 'Sample Document.pdf',
                    mimeType: 'application/pdf',
                    size: 1024 * 1024 * 0.5,
                    lastModified: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
                    url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
                }
            ];
            
            // Try to render at least one demo file
            const fileElement = document.createElement('div');
            fileElement.className = 'dashboard-card relative flex flex-col p-3 rounded-lg shadow transition-all duration-200 hover:shadow-lg overflow-hidden hover:ring-1 hover:ring-red-200 cursor-pointer';
            fileElement.innerHTML = `
                <div class="flex items-start justify-between mb-2">
                    <div class="flex-1 min-w-0">
                        <h3 class="text-sm font-semibold text-slate-900 dark:text-white truncate mb-1">Sample Document.pdf</h3>
                        <p class="text-xs text-slate-500 dark:text-slate-400">0.5 MB • Demo bestand</p>
                    </div>
                </div>
                <div class="flex-shrink-0 w-full h-32 rounded-lg overflow-hidden shadow-sm bg-slate-100 dark:bg-slate-700 border border-slate-200 dark:border-slate-600 flex items-center justify-center">
                    <svg class="w-12 h-12 text-slate-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                    </svg>
                </div>
            `;
            
            container.innerHTML = '';
            container.appendChild(fileElement);
            console.log('renderFileList: Fallback demo file rendered successfully');
            
        } catch (fallbackError) {
            console.error('renderFileList: Fallback also failed:', fallbackError);
            
            container.innerHTML = `
                <div class="col-span-full text-center py-12">
                    <svg class="mx-auto h-12 w-12 text-red-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                    </svg>
                    <h3 class="mt-2 text-sm font-medium text-red-600">Fout bij het laden van bestanden</h3>
                    <p class="mt-1 text-sm dashboard-text-secondary">Er is een probleem opgetreden bij het ophalen van je bestanden.</p>
                    <p class="mt-1 text-xs text-red-500">Fout: ${error.message}</p>
                    <div class="mt-6">
                        <button onclick="location.reload()" class="dashboard-button px-4 py-2 text-sm font-medium rounded-lg">
                            Pagina verversen
                        </button>
                    </div>
                </div>
            `;
        }
    }
}

function setupSearch() {
    const searchInput = document.getElementById('search-input');
    const fileGrid = document.getElementById('file-grid');
    if (searchInput && fileGrid) {
        searchInput.addEventListener('input', async (e) => {
            await renderFileList(fileGrid, e.target.value);
        });
    } else {
        console.warn("Search input or file grid not found for search setup.");
    }
}

function setupSorting() {
    const sortButton = document.getElementById('sort-button');
    const fileGrid = document.getElementById('file-grid');
    let currentSort = { key: 'lastModified', direction: 'desc' };

    if (sortButton && fileGrid) {
        sortButton.addEventListener('click', () => {
            if (currentSort.key === 'lastModified') {
                currentSort = { key: 'name', direction: 'asc' };
                sortButton.textContent = 'Sorteren (Naam A-Z)';
            } else if (currentSort.key === 'name' && currentSort.direction === 'asc') {
                currentSort = { key: 'name', direction: 'desc' };
                sortButton.textContent = 'Sorteren (Naam Z-A)';
            } else if (currentSort.key === 'name' && currentSort.direction === 'desc') {
                currentSort = { key: 'lastModified', direction: 'asc' };
                sortButton.textContent = 'Sorteren (Datum Oud-Nieuw)';
            } else {
                 currentSort = { key: 'lastModified', direction: 'desc' };
                 sortButton.textContent = 'Sorteren (Datum Nieuw-Oud)';
            }

            let filesToSort = getUserFiles();
            filesToSort.sort((a, b) => {
                let valA = a[currentSort.key];
                let valB = b[currentSort.key];

                if (currentSort.key === 'name') {
                    valA = valA.toLowerCase();
                    valB = valB.toLowerCase();
                }

                let comparison = 0;
                if (valA > valB) {
                    comparison = 1;
                } else if (valA < valB) {
                    comparison = -1;
                }
                return currentSort.direction === 'desc' ? comparison * -1 : comparison;
            });

            await renderFileList(fileGrid, document.getElementById('search-input')?.value || '', filesToSort);
        });
        sortButton.textContent = 'Sorteren (Datum Nieuw-Oud)';
    } else {
        console.warn("Sort button or file grid not found for sort setup.");
    }
}

// Load and initialize navbar
async function initializeNavbar() {
  const navbar = document.getElementById('navbar');
  if (navbar) {
    try {
      // Load navbar HTML
      const navHtml = await fetch('/components/dashboardNav.html').then(r => r.text());
      navbar.innerHTML = navHtml;

      // Wait for next frame to ensure DOM update
      requestAnimationFrame(() => {
        // Verify content exists before initialization
        if (navbar.querySelector('.nav-link')) {
          console.log('[Dashboard] Navbar content loaded, initializing...');
          // Initialize in correct order
          initNavigation();
          initTheme();
          initDashboardNav();
          // Dispatch navbar:ready event for downstream UI logic
          document.dispatchEvent(new CustomEvent('navbar:ready'));
        } else {
          console.warn('[Dashboard] Navbar content not found after load, retrying...');
          // Retry initialization after a short delay
          setTimeout(() => {
            if (navbar.querySelector('.nav-link')) {
              initNavigation();
              initTheme();
              initDashboardNav();
              document.dispatchEvent(new CustomEvent('navbar:ready'));
            } else {
              console.error('[Dashboard] Navbar content still not found after retry');
            }
          }, 100);
        }
      });
    } catch (error) {
      console.error('[Dashboard] Error loading navbar:', error);
    }
  } else {
    console.error('[Dashboard] Navbar element not found');
  }
}











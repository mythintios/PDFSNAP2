/**
 * Sign Page — PDF.js rendering, modal flow, thumbnail navigation,
 * signature details, drag-and-drop field placement.
 *
 * No login required. Uses PDF.js (loaded via CDN in sign.html).
 */

// ─── State ────────────────────────────────────────────────────────
let pdfDoc = null;
let currentPage = 1;
let totalPages = 0;
let uploadedFileName = '';
let signerName = '';
let signerInitials = '';
let selectedFont = 'font-dancing';
let selectedColor = '#333';
let placedFields = [];

const FONT_MAP = {
  'font-dancing': "'Dancing Script', cursive",
  'font-vibes': "'Great Vibes', cursive",
  'font-satisfy': "'Satisfy', cursive",
  'font-caveat': "'Caveat', cursive",
};

// ─── Init ─────────────────────────────────────────────────────────
export function initSignPage() {
  // Set PDF.js worker
  if (window.pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc =
      'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.16.105/pdf.worker.min.js';
  }

  // DOM refs
  const uploadState = document.getElementById('upload-state');
  const workspaceState = document.getElementById('workspace-state');
  const dropzone = document.getElementById('dropzone-wrapper');
  const fileInput = document.getElementById('pdf-upload');
  const thumbSidebar = document.getElementById('thumb-sidebar');
  const prevBtn = document.getElementById('prev-page-btn');
  const nextBtn = document.getElementById('next-page-btn');
  const pageIndicator = document.getElementById('page-indicator');
  const toolbarFilename = document.getElementById('toolbar-filename');
  const dropTooltip = document.getElementById('drop-tooltip');
  const canvasDropZone = document.getElementById('canvas-drop-zone');

  // Modals
  const whoModal = document.getElementById('who-sign-modal');
  const sigModal = document.getElementById('sig-details-modal');
  const choiceOnlyMe = document.getElementById('choice-only-me');
  const choiceSeveral = document.getElementById('choice-several');
  const sigFullname = document.getElementById('sig-fullname');
  const sigInitials = document.getElementById('sig-initials');
  const sigApply = document.getElementById('sig-apply-btn');
  const sigCancel = document.getElementById('sig-cancel-btn');
  const uploadedFilenameEl = document.getElementById('uploaded-filename');

  // ─── File upload ────────────────────────────────────────────────
  fileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file && file.type === 'application/pdf') {
      handleFile(file);
    }
  });

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.add('border-[var(--color-primary)]');
  });

  dropzone.addEventListener('dragleave', () => {
    dropzone.classList.remove('border-[var(--color-primary)]');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    e.stopPropagation();
    dropzone.classList.remove('border-[var(--color-primary)]');
    const file = e.dataTransfer.files[0];
    if (file && file.type === 'application/pdf') {
      handleFile(file);
    }
  });

  async function handleFile(file) {
    uploadedFileName = file.name;
    const arrayBuffer = await file.arrayBuffer();
    try {
      pdfDoc = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      totalPages = pdfDoc.numPages;
      currentPage = 1;

      // Activate workspace first so PDF is visible behind modal
      uploadedFilenameEl.textContent = uploadedFileName;
      activateWorkspace();
      showModal(whoModal);

    } catch (err) {
      console.error('Error loading PDF:', err);
      alert('Could not load this PDF. Please try a different file.');
    }
  }

  // ─── Modal helpers ──────────────────────────────────────────────
  function showModal(modal) {
    modal.classList.add('visible');
  }
  function hideModal(modal) {
    modal.classList.remove('visible');
  }

  // "Who will sign?" modal
  choiceOnlyMe.addEventListener('click', () => {
    hideModal(whoModal);
    // Pre-fill name if available
    sigFullname.value = signerName;
    sigInitials.value = signerInitials;
    updateFontPreviews(signerName || 'Your Name');
    showModal(sigModal);
  });

  choiceSeveral.addEventListener('click', () => {
    // For now, same as "Only me" — future feature
    hideModal(whoModal);
    sigFullname.value = signerName;
    sigInitials.value = signerInitials;
    updateFontPreviews(signerName || 'Your Name');
    showModal(sigModal);
  });

  // Signature details modal
  sigFullname.addEventListener('input', () => {
    const name = sigFullname.value.trim() || 'Your Name';
    updateFontPreviews(name);
    // Auto-generate initials
    const words = sigFullname.value.trim().split(/\s+/);
    const initials = words.map(w => w[0]).join('').toUpperCase().slice(0, 3);
    sigInitials.value = initials;
  });

  sigCancel.addEventListener('click', () => {
    hideModal(sigModal);
    // Go back to who-sign modal
    showModal(whoModal);
  });

  sigApply.addEventListener('click', () => {
    signerName = sigFullname.value.trim() || 'Signer';
    signerInitials = sigInitials.value.trim() || signerName[0];
    selectedFont = document.querySelector('input[name="sig-font"]:checked')?.value || 'font-dancing';

    hideModal(sigModal);
    updateSidebarPreviews();
  });

  // Font previews
  function updateFontPreviews(name) {
    document.querySelectorAll('[data-sig-preview]').forEach(el => {
      el.textContent = name;
      el.style.color = selectedColor;
    });
  }

  // Update sidebar field previews
  function updateSidebarPreviews() {
    const sigPreview = document.getElementById('sig-preview-text');
    const initialsPreview = document.getElementById('initials-preview-text');
    if (sigPreview) {
      sigPreview.textContent = signerName;
      sigPreview.style.fontFamily = FONT_MAP[selectedFont];
      sigPreview.style.color = selectedColor;
    }
    if (initialsPreview) {
      initialsPreview.textContent = signerInitials;
      initialsPreview.style.fontFamily = FONT_MAP[selectedFont];
      initialsPreview.style.color = selectedColor;
    }
  }

  // Color picker
  document.querySelectorAll('.sig-color-dot').forEach(dot => {
    dot.addEventListener('click', () => {
      document.querySelectorAll('.sig-color-dot').forEach(d => d.classList.remove('active'));
      dot.classList.add('active');
      selectedColor = dot.dataset.color;
      updateFontPreviews(sigFullname.value.trim() || 'Your Name');
    });
  });

  // Signature detail tabs
  document.querySelectorAll('.sig-details-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      document.querySelectorAll('.sig-details-tab').forEach(t => t.classList.remove('active'));
      tab.classList.add('active');
    });
  });

  // ─── Activate workspace ─────────────────────────────────────────
  let workspaceActivated = false;

  function activateWorkspace() {
    if (workspaceActivated) return;
    workspaceActivated = true;

    uploadState.classList.add('hidden');
    workspaceState.classList.remove('hidden');
    document.body.classList.add('overflow-hidden');

    toolbarFilename.textContent = uploadedFileName;
    updateSidebarPreviews();

    renderThumbnails();
    renderAllPages();

    // Show drop tooltip briefly
    dropTooltip.classList.add('visible');
    setTimeout(() => dropTooltip.classList.remove('visible'), 4000);
  }

  // ─── PDF rendering: all pages stacked vertically ────────────────
  const canvasWrapper = document.getElementById('canvas-wrapper');
  const pageCanvases = []; // track canvas elements per page

  async function renderAllPages() {
    if (!pdfDoc) return;

    // Clear existing single canvas and prepare drop zone for multiple pages
    canvasDropZone.innerHTML = '';
    pageCanvases.length = 0;

    for (let i = 1; i <= totalPages; i++) {
      const page = await pdfDoc.getPage(i);
      const scale = 1.0;
      const viewport = page.getViewport({ scale });

      // Create a wrapper for each page (for field placement)
      const pageWrapper = document.createElement('div');
      pageWrapper.className = 'sign-page-wrapper';
      pageWrapper.dataset.page = i;
      pageWrapper.style.position = 'relative';
      pageWrapper.style.marginBottom = '16px';

      const canvas = document.createElement('canvas');
      canvas.width = viewport.width;
      canvas.height = viewport.height;
      canvas.style.display = 'block';
      canvas.style.boxShadow = 'var(--shadow-xl)';
      canvas.style.background = 'white';
      canvas.style.maxWidth = '100%';
      canvas.style.height = 'auto';
      canvas.dataset.page = i;

      const ctx = canvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;

      pageWrapper.appendChild(canvas);
      canvasDropZone.appendChild(pageWrapper);
      pageCanvases.push(pageWrapper);
    }

    // Set up field drop zones on each page wrapper
    setupPageDropZones();

    // Set up scroll observer to track current page
    setupScrollObserver();

    // Update indicator for first page
    updatePageIndicator(1);
  }

  function setupPageDropZones() {
    pageCanvases.forEach(wrapper => {
      wrapper.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'copy';
        wrapper.style.outline = '2px dashed var(--color-primary)';
        wrapper.style.outlineOffset = '2px';
      });

      wrapper.addEventListener('dragleave', () => {
        wrapper.style.outline = 'none';
      });

      wrapper.addEventListener('drop', (e) => {
        e.preventDefault();
        wrapper.style.outline = 'none';

        const fieldType = e.dataTransfer.getData('text/plain');
        if (!fieldType) return;

        const rect = wrapper.getBoundingClientRect();
        const x = e.clientX - rect.left;
        const y = e.clientY - rect.top;

        placeFieldOnPage(fieldType, x, y, wrapper);
      });
    });
  }

  function setupScrollObserver() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting && entry.intersectionRatio > 0.3) {
          const pageNum = parseInt(entry.target.dataset.page);
          if (pageNum && pageNum !== currentPage) {
            currentPage = pageNum;
            updatePageIndicator(pageNum);
            updateActiveThumbnail(pageNum);
          }
        }
      });
    }, {
      root: canvasWrapper,
      threshold: [0.3, 0.5, 0.7]
    });

    pageCanvases.forEach(wrapper => observer.observe(wrapper));
  }

  function updatePageIndicator(pageNum) {
    pageIndicator.textContent = `${pageNum} / ${totalPages}`;
    prevBtn.disabled = pageNum <= 1;
    nextBtn.disabled = pageNum >= totalPages;
  }

  function updateActiveThumbnail(pageNum) {
    document.querySelectorAll('.sign-thumb-item').forEach(t => {
      t.classList.toggle('active', parseInt(t.dataset.page) === pageNum);
    });
    // Scroll the active thumbnail into view in the sidebar
    const activeThumb = document.querySelector(`.sign-thumb-item[data-page="${pageNum}"]`);
    if (activeThumb) {
      activeThumb.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }
  }

  function scrollToPage(pageNum) {
    const target = pageCanvases[pageNum - 1];
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
      currentPage = pageNum;
      updatePageIndicator(pageNum);
      updateActiveThumbnail(pageNum);
    }
  }

  async function renderThumbnails() {
    thumbSidebar.innerHTML = '';
    for (let i = 1; i <= totalPages; i++) {
      const page = await pdfDoc.getPage(i);
      const scale = 0.3;
      const viewport = page.getViewport({ scale });

      const thumbCanvas = document.createElement('canvas');
      thumbCanvas.width = viewport.width;
      thumbCanvas.height = viewport.height;
      const ctx = thumbCanvas.getContext('2d');
      await page.render({ canvasContext: ctx, viewport }).promise;

      const item = document.createElement('div');
      item.className = 'sign-thumb-item' + (i === currentPage ? ' active' : '');
      item.dataset.page = i;
      item.appendChild(thumbCanvas);

      const label = document.createElement('span');
      label.className = 'thumb-page-num';
      label.textContent = i;
      item.appendChild(label);

      item.addEventListener('click', () => {
        scrollToPage(i);
      });

      thumbSidebar.appendChild(item);
    }
  }

  // Page navigation (prev/next buttons scroll to page)
  prevBtn.addEventListener('click', () => {
    if (currentPage > 1) {
      scrollToPage(currentPage - 1);
    }
  });

  nextBtn.addEventListener('click', () => {
    if (currentPage < totalPages) {
      scrollToPage(currentPage + 1);
    }
  });

  // ─── Signature type toggle ─────────────────────────────────────
  document.querySelectorAll('.sign-type-card').forEach(card => {
    card.addEventListener('click', () => {
      document.querySelectorAll('.sign-type-card').forEach(c => c.classList.remove('active'));
      card.classList.add('active');
    });
  });

  // ─── Drag & Drop fields onto canvas ────────────────────────────
  const fieldRows = document.querySelectorAll('.sign-field-row[draggable]');

  fieldRows.forEach(row => {
    row.addEventListener('dragstart', (e) => {
      e.dataTransfer.setData('text/plain', row.dataset.fieldType);
      e.dataTransfer.effectAllowed = 'copy';
    });
  });

  function placeFieldOnPage(type, x, y, parentWrapper) {
    const field = document.createElement('div');
    field.className = 'placed-field';
    field.style.left = `${x - 40}px`;
    field.style.top = `${y - 15}px`;

    let content = type.charAt(0).toUpperCase() + type.slice(1);

    if (type === 'signature') {
      content = signerName || 'Signature';
      field.style.fontFamily = FONT_MAP[selectedFont];
      field.style.color = selectedColor;
      field.style.fontSize = '18px';
      field.style.minWidth = '120px';
    } else if (type === 'initials') {
      content = signerInitials || 'AB';
      field.style.fontFamily = FONT_MAP[selectedFont];
      field.style.color = selectedColor;
      field.style.fontSize = '20px';
    } else if (type === 'name') {
      content = signerName || 'Name';
    } else if (type === 'date') {
      content = new Date().toLocaleDateString();
    }

    field.textContent = content;
    field.dataset.fieldType = type;

    // Remove button
    const removeBtn = document.createElement('button');
    removeBtn.className = 'remove-field';
    removeBtn.textContent = '×';
    removeBtn.addEventListener('click', () => {
      field.remove();
      placedFields = placedFields.filter(f => f !== field);
    });
    field.appendChild(removeBtn);

    // Make draggable within its page wrapper
    makeDraggable(field);

    parentWrapper.appendChild(field);
    placedFields.push(field);
  }

  function makeDraggable(el) {
    let isDragging = false;
    let offsetX = 0;
    let offsetY = 0;

    el.addEventListener('mousedown', (e) => {
      if (e.target.classList.contains('remove-field')) return;
      isDragging = true;
      offsetX = e.offsetX;
      offsetY = e.offsetY;
      el.style.zIndex = '20';
      e.preventDefault();
    });

    document.addEventListener('mousemove', (e) => {
      if (!isDragging) return;
      const parent = el.parentElement;
      const parentRect = parent.getBoundingClientRect();
      let newX = e.clientX - parentRect.left - offsetX;
      let newY = e.clientY - parentRect.top - offsetY;

      // Constrain to parent
      newX = Math.max(0, Math.min(newX, parentRect.width - el.offsetWidth));
      newY = Math.max(0, Math.min(newY, parentRect.height - el.offsetHeight));

      el.style.left = `${newX}px`;
      el.style.top = `${newY}px`;
    });

    document.addEventListener('mouseup', () => {
      if (isDragging) {
        isDragging = false;
        el.style.zIndex = '10';
      }
    });
  }

  // ─── Edit buttons on field rows ─────────────────────────────────
  document.querySelectorAll('.field-edit-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      sigFullname.value = signerName;
      sigInitials.value = signerInitials;
      updateFontPreviews(signerName || 'Your Name');
      showModal(sigModal);
    });
  });

  // Sign CTA (placeholder)
  document.getElementById('sign-cta-btn').addEventListener('click', () => {
    alert('Signing functionality coming soon! Your document will be signed and available for download.');
  });
}

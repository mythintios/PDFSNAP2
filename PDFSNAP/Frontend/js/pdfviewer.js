
// /js/pdfviewer.js (correct werkende ESM versie)
import * as pdfjsLib from "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.mjs";
pdfjsLib.GlobalWorkerOptions.workerSrc = "https://cdn.jsdelivr.net/npm/pdfjs-dist@4.0.379/build/pdf.worker.mjs";

export async function loadAndRenderPDF(file, canvas, thumbsContainer) {
  const ctx = canvas.getContext("2d");
  const reader = new FileReader();

  reader.onload = async function () {
    const pdf = await pdfjsLib.getDocument(new Uint8Array(this.result)).promise;
    renderPage(pdf, 1, canvas, ctx);
    thumbsContainer.innerHTML = "";

    for (let i = 1; i <= pdf.numPages; i++) {
      const page = await pdf.getPage(i);
      const viewport = page.getViewport({ scale: 0.2 });
      const thumb = document.createElement("canvas");
      thumb.width = viewport.width;
      thumb.height = viewport.height;
      thumb.className = "cursor-pointer hover:scale-105 transition border border-slate-600 rounded";
      page.render({ canvasContext: thumb.getContext("2d"), viewport });
      thumb.onclick = () => renderPage(pdf, i, canvas, ctx);
      thumbsContainer.appendChild(thumb);
    }
  };
  reader.readAsArrayBuffer(file);
}

async function renderPage(pdf, pageNum, canvas, ctx) {
  const page = await pdf.getPage(pageNum);
  const viewport = page.getViewport({ scale: 1.5 });
  canvas.width = viewport.width;
  canvas.height = viewport.height;
  await page.render({ canvasContext: ctx, viewport }).promise;
}











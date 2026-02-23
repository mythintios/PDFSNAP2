// Lokale storage voor PDF bestanden
const LOCAL_STORAGE_KEY = 'pdfsnap_files';

// Demo PDF bestanden voor testing (met externe URLs die werken)
function createDemoPDFFiles() {
  return [
    {
      id: 'demo-1',
      name: 'Sample Document.pdf',
      mimeType: 'application/pdf',
      size: 1024 * 1024 * 0.5, // 0.5 MB
      lastModified: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
      url: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf'
    },
    {
      id: 'demo-2',
      name: 'Multi-page Example.pdf',
      mimeType: 'application/pdf',
      size: 1024 * 1024 * 0.8, // 0.8 MB
      lastModified: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
      url: 'https://www.clickdimensions.com/links/TestPDFfile.pdf'
    },
    {
      id: 'demo-3',
      name: 'Test Report.pdf',
      mimeType: 'application/pdf',
      size: 1024 * 1024 * 0.3, // 0.3 MB
      lastModified: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
      url: 'https://www.adobe.com/support/products/enterprise/knowledgecenter/media/c4611_sample_explain.pdf'
    }
  ];
}

// Ophalen bestanden van lokale storage
export async function getUserFiles() {
  try {
    console.log('getUserFiles: Starting to load files...');
    
    // Probeer eerst lokale storage
    const localStorageData = localStorage.getItem(LOCAL_STORAGE_KEY);
    console.log('getUserFiles: Local storage data:', localStorageData);
    
    let localFiles = [];
    try {
      localFiles = JSON.parse(localStorageData || '[]');
      console.log('getUserFiles: JSON parsing successful, files:', localFiles.length);
    } catch (jsonError) {
      console.error('getUserFiles: JSON parsing failed, clearing localStorage:', jsonError);
      localStorage.removeItem(LOCAL_STORAGE_KEY);
      localFiles = [];
    }
    
    // Als er lokale bestanden zijn, gebruik die
    if (localFiles.length > 0) {
      console.log('getUserFiles: Lokale bestanden gevonden:', localFiles.length);
      return localFiles;
    }
    
    // Anders, probeer de API (maar verwacht dat deze faalt)
    try {
      const response = await fetch('/api/files', { credentials: 'include' });
      if (response.ok) {
        const files = await response.json();
        if (files && files.length > 0) {
          console.log('getUserFiles: API bestanden gevonden:', files.length);
          return files;
        }
      }
    } catch (apiError) {
      console.log('getUserFiles: API niet beschikbaar (verwacht):', apiError.message);
    }
    
    // Als laatste resort, toon demo bestanden
    console.log('getUserFiles: Geen bestanden gevonden, maak demo PDF bestanden');
    const demoFiles = createDemoPDFFiles();
    
    // Sla demo bestanden op in localStorage voor consistentie
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(demoFiles));
    console.log('getUserFiles: Demo bestanden opgeslagen in localStorage');
    
    return demoFiles;
  } catch (error) {
    console.error('getUserFiles: Fout bij ophalen bestanden:', error);
    
    // Fallback: maak demo bestanden zonder localStorage
    const demoFiles = createDemoPDFFiles();
    console.log('getUserFiles: Fallback naar demo bestanden');
    return demoFiles;
  }
}

// Voeg bestand toe aan lokale storage
export function addFileToStorage(fileData) {
  try {
    console.log('addFileToStorage: Adding file:', fileData.name);
    
    let files = [];
    try {
      const existingData = localStorage.getItem(LOCAL_STORAGE_KEY);
      files = JSON.parse(existingData || '[]');
    } catch (parseError) {
      console.warn('addFileToStorage: Could not parse existing data, starting fresh');
      files = [];
    }
    
    files.unshift(fileData);
    
    const jsonString = JSON.stringify(files);
    localStorage.setItem(LOCAL_STORAGE_KEY, jsonString);
    
    console.log('addFileToStorage: File added successfully, total files:', files.length);
    return fileData;
  } catch (error) {
    console.error('addFileToStorage: Error adding file to storage:', error);
    throw error;
  }
}

// Verwijder bestand uit lokale storage
export function removeFileFromStorage(fileId) {
  try {
    console.log('removeFileFromStorage: Removing file:', fileId);
    
    let files = [];
    try {
      const existingData = localStorage.getItem(LOCAL_STORAGE_KEY);
      files = JSON.parse(existingData || '[]');
    } catch (parseError) {
      console.warn('removeFileFromStorage: Could not parse existing data');
      return true;
    }
    
    const originalLength = files.length;
    files = files.filter(f => f.id !== fileId);
    
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(files));
    
    console.log('removeFileFromStorage: File removed, files before:', originalLength, 'after:', files.length);
    return true;
  } catch (error) {
    console.error('removeFileFromStorage: Error removing file:', error);
    return false;
  }
}

// Bestand uploaden naar de backend
export async function uploadFile(file) {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch('/api/files/upload', {
    method: 'POST',
    body: formData,
    credentials: 'include'
  });

  if (!response.ok) throw new Error('Upload mislukt');
  return await response.json();
}

// Bestand verwijderen via de backend
export async function deleteFile(filename) {
  const response = await fetch(`/api/files/${filename}`, {
    method: 'DELETE',
    credentials: 'include'
  });
  if (!response.ok) throw new Error('Verwijderen mislukt');
  return await response.json();
}

import { getCurrentUser } from './auth.js';

const API_BASE_url = 'http://localhost:4000/api';

async function getAuthHeaders() {
  const user = getCurrentUser();
  if (!user) {
    throw new Error('User not authenticated');
  }
  // Get the Firebase ID token
  const token = await user.getIdToken();
  return {
    'Authorization': `Bearer ${token}`,
    // Note: Content-Type is not set here because FormData sets it automatically with boundary for uploads
  };
}

export async function fetchFiles() {
  const headers = await getAuthHeaders();
  headers['Content-Type'] = 'application/json';
  
  const response = await fetch(`${API_BASE_url}/files`, {
    method: 'GET',
    headers: headers
  });

  if (!response.ok) {
    const error = await response.json();
    throw new Error(error.message || 'Failed to fetch files');
  }

  return await response.json();
}

export async function uploadFile(file) {
  const headers = await getAuthHeaders();
  // Do NOT set Content-Type for FormData, browser does it
  
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${API_BASE_url}/upload`, {
    method: 'POST',
    headers: headers,
    body: formData
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Upload failed');
  }

  return data;
}

export async function deleteFile(fileId) {
  const headers = await getAuthHeaders();
  headers['Content-Type'] = 'application/json';

  const response = await fetch(`${API_BASE_url}/files/${fileId}`, {
    method: 'DELETE',
    headers: headers
  });

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.message || 'Delete failed');
  }

  return data;
}


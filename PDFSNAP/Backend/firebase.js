const admin = require('firebase-admin');
const path = require('path');
const fs = require('fs');

// Pad naar de service account key (indien aanwezig)
const serviceAccountPath = path.join(__dirname, 'serviceAccountKey.json');

try {
  if (fs.existsSync(serviceAccountPath)) {
    const serviceAccount = require(serviceAccountPath);
    admin.initializeApp({
      credential: admin.credential.cert(serviceAccount),
      // Je bucket naam hier (optioneel als je storage() gebruikt)
      storageBucket: process.env.GCS_BUCKET_NAME || 'pdfsnap-userfiles-lieve' 
    });
    console.log('[Firebase Admin] Initialized with serviceAccountKey.json');
  } else {
    // Fallback naar Application Default Credentials (ADC)
    // Dit werkt als je lokaal `gcloud auth application-default login` hebt gedaan
    // Of op Google Cloud hosting draait.
    admin.initializeApp({
      credential: admin.credential.applicationDefault(),
      storageBucket: process.env.GCS_BUCKET_NAME || 'pdfsnap-userfiles-lieve'
    });
    console.log('[Firebase Admin] Initialized with Application Default Credentials');
  }
} catch (error) {
  console.error('[Firebase Admin] Initialization failed:', error);
  console.error('Zorg dat je een serviceAccountKey.json hebt of GOOGLE_APPLICATION_CREDENTIALS is ingesteld.');
}

const db = admin.firestore();
const auth = admin.auth();
const storage = admin.storage();

module.exports = { admin, db, auth, storage };


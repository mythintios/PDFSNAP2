const express = require('express');
const admin = require('firebase-admin');
const router = express.Router();
const multer = require('multer');
const fs = require('fs');
const { db, storage: firebaseStorage } = require('../firebase'); // Import from our new firebase.js
const verifyToken = require('../middleware/auth');

// Configure multer for temp storage
const upload = multer({ dest: 'uploads/' });

// Storage limits in bytes
const LIMITS = {
    free: 100 * 1024 * 1024, // 100 MB
    premium: 5 * 1024 * 1024 * 1024 // 5 GB
};

// Helper: Get GCS Bucket
// Note: forceer de bucket naam als veiligheidsmaatregel
const bucket = firebaseStorage.bucket('pdfsnap-userfiles-lieve'); 

// Helper: Generate Signed URL
async function generateSignedUrl(gcsFileName) {
    const options = {
        version: 'v4',
        action: 'read',
        expires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours (refresh needed daily)
    };

    try {
        const [url] = await bucket.file(gcsFileName).getSignedUrl(options);
        return url;
    } catch (error) {
        console.error('Error generating signed URL:', error);
        return null;
    }
}

// ==========================================
// ROUTES (Protected by verifyToken)
// ==========================================

// 1. List Files
router.get('/files', verifyToken, async (req, res) => {
    const uid = req.user.uid;

    try {
        // Query Firestore for user's files
        const filesSnapshot = await db.collection('users').doc(uid).collection('files')
            .orderBy('uploadedAt', 'desc')
            .get();

        const files = [];
        
        // Generate Signed URLs for each file
        // Note: For large lists, generating signed URLs sequentially might be slow.
        // In production, you might cache these or generate them on demand.
        for (const doc of filesSnapshot.docs) {
            const data = doc.data();
            const signedUrl = await generateSignedUrl(data.gcsName);
            
            files.push({
                id: doc.id,
                name: data.originalName,
                size: data.size,
                mimeType: data.mimeType,
                lastModified: data.uploadedAt.toDate(), // Convert Firestore timestamp to JS Date
                url: signedUrl
            });
        }

        res.json(files);
    } catch (error) {
        console.error('Error fetching files:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch files' });
    }
});

// 2. Upload File
router.post('/upload', verifyToken, upload.single('file'), async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ success: false, message: 'No file uploaded' });
    }

    const uid = req.user.uid;
    const fileSize = req.file.size;
    const userRef = db.collection('users').doc(uid);

    try {
        // 1. Check User Storage Limit (Transaction for consistency)
        const canUpload = await db.runTransaction(async (transaction) => {
            const userDoc = await transaction.get(userRef);
            
            let currentUsage = 0;
            let tier = 'free';

            if (userDoc.exists) {
                const userData = userDoc.data();
                currentUsage = userData.storageUsed || 0;
                tier = userData.tier || 'free';
            } else {
                // Create user doc if not exists
                transaction.set(userRef, {
                    email: req.user.email,
                    tier: 'free',
                    storageUsed: 0,
                    createdAt: new Date()
                });
            }

            const limit = LIMITS[tier];
            
            if (currentUsage + fileSize > limit) {
                return { allowed: false, limit, currentUsage, tier };
            }

            return { allowed: true, newUsage: currentUsage + fileSize };
        });

        if (!canUpload.allowed) {
            // Delete temp file
            fs.unlinkSync(req.file.path);
            return res.status(403).json({ 
                success: false, 
                message: `Opslaglimiet bereikt voor ${canUpload.tier} account. (${(canUpload.limit / 1024 / 1024).toFixed(0)} MB limiet)`,
                currentUsage: canUpload.currentUsage
            });
        }

        // 2. Upload to GCS
        // Structure: users/{uid}/{timestamp}-{filename}
        const gcsFileName = `users/${uid}/${Date.now()}-${req.file.originalname}`;
        
        await bucket.upload(req.file.path, {
            destination: gcsFileName,
            metadata: {
                contentType: req.file.mimetype,
                metadata: {
                    uid: uid,
                    originalName: req.file.originalname
                }
            }
        });

        // Clean up temp file
        fs.unlinkSync(req.file.path);

        // 3. Save Metadata to Firestore & Update Usage
        const fileDocData = {
            originalName: req.file.originalname,
            gcsName: gcsFileName,
            size: fileSize,
            mimeType: req.file.mimetype,
            uploadedAt: new Date()
        };

        const fileRef = await userRef.collection('files').add(fileDocData);
        
        // Update total usage
        await userRef.update({
            storageUsed: admin.firestore.FieldValue.increment(fileSize)
        });

        // 4. Return success
        const signedUrl = await generateSignedUrl(gcsFileName);

        res.json({ 
            success: true, 
            id: fileRef.id,
            name: req.file.originalname,
            size: fileSize,
            url: signedUrl,
            message: 'Bestand succesvol geüpload'
        });

    } catch (error) {
        console.error('Upload error:', error);
        // Try to clean up temp file if it exists
        if (fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ success: false, message: 'Upload mislukt', error: error.message });
    }
});

// 3. Delete File
router.delete('/files/:fileId', verifyToken, async (req, res) => {
    const uid = req.user.uid;
    const fileId = req.params.fileId;
    const userRef = db.collection('users').doc(uid);
    const fileRef = userRef.collection('files').doc(fileId);

    try {
        // 1. Get file metadata
        const fileDoc = await fileRef.get();
        
        if (!fileDoc.exists) {
            return res.status(404).json({ success: false, message: 'Bestand niet gevonden' });
        }

        const fileData = fileDoc.data();
        const gcsFileName = fileData.gcsName;
        const fileSize = fileData.size;

        // 2. Delete from GCS
        try {
            await bucket.file(gcsFileName).delete();
        } catch (gcsError) {
            console.warn('GCS file might be missing, continuing deletion of metadata:', gcsError.message);
        }

        // 3. Delete from Firestore & Update Usage
        await db.runTransaction(async (transaction) => {
            transaction.delete(fileRef);
            transaction.update(userRef, {
                storageUsed: admin.firestore.FieldValue.increment(-fileSize)
            });
        });

        res.json({ success: true, message: 'Bestand verwijderd' });

    } catch (error) {
        console.error('Delete error:', error);
        res.status(500).json({ success: false, message: 'Verwijderen mislukt' });
    }
});

// Import admin for FieldValue usage (moved to top)
// const admin = require('firebase-admin');

module.exports = router;

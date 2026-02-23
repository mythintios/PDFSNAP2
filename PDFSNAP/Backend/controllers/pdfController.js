const muhammara = require('muhammara');
const fs = require('fs');
const path = require('path');
const os = require('os');

exports.securePdf = (req, res) => {
    let inputPath = null;
    let outputPath = null;

    try {
        // Validate input
        if (!req.file) {
            return res.status(400).json({ error: 'Geen PDF bestand geüpload.' });
        }

        inputPath = req.file.path;

        if (!req.body.password) {
            return res.status(400).json({ error: 'Wachtwoord is verplicht.' });
        }

        const password = req.body.password;

        // Output path setup
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        // Use a temp file for output before sending
        outputPath = path.join(os.tmpdir(), `secured_${timestamp}_${random}.pdf`);

        // Use 'recrypt' which we verified works, instead of createWriter which failed
        // Note: The options object must be flat for recrypt (based on recipe analysis)
        // CRITICAL: Must provide userPassword to enforce password when opening
        muhammara.recrypt(inputPath, outputPath, {
            password: password,      // Helper for recipe
            ownerPassword: password, // Admin password
            userPassword: password,  // Open password (CRITICAL)
            userProtectionFlag: 4    // Allow printing key
        });

        // Read the result to send buffer
        const outputBuffer = fs.readFileSync(outputPath);

        // Send response
        res.setHeader('Content-Type', 'application/pdf');
        const originalName = req.file.originalname.replace(/\.pdf$/i, '');
        const filename = `${originalName}_secured.pdf`;
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', outputBuffer.length);

        res.send(outputBuffer);

    } catch (error) {
        console.error('Error in securePdf controller:', error);
        res.status(500).json({ error: 'Fout bij verwerken van PDF: ' + error.message });
    } finally {
        // Cleanup temp files
        try {
            if (inputPath && fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            if (outputPath && fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch (cleanupError) {
            console.error('Error cleaning up temp files:', cleanupError);
        }
    }
};

exports.unlockPdf = (req, res) => {
    let inputPath = null;
    let outputPath = null;

    try {
        // Validate input
        if (!req.file) {
            return res.status(400).json({ error: 'Geen PDF bestand geüpload.' });
        }

        inputPath = req.file.path;

        if (!req.body.password) {
            return res.status(400).json({ error: 'Wachtwoord is verplicht.' });
        }

        const password = req.body.password;

        // Output path setup
        const timestamp = Date.now();
        const random = Math.floor(Math.random() * 10000);
        outputPath = path.join(os.tmpdir(), `unlocked_${timestamp}_${random}.pdf`);

        // Use 'recrypt' to remove encryption by providing input password but NO output encryption options
        try {
            muhammara.recrypt(inputPath, outputPath, {
                password: password // Password to open the input file
            });
        } catch (muhammaraError) {
            console.error('Muhammara error:', muhammaraError);
            // If password is wrong, muhammara often throws "wrong password" or similar
            throw new Error('Kon PDF niet ontgrendelen. Is het wachtwoord correct?');
        }

        // Read the result to send buffer
        if (!fs.existsSync(outputPath)) {
            throw new Error('Output file was not created. Decryption failed.');
        }

        const outputBuffer = fs.readFileSync(outputPath);

        // Send response
        res.setHeader('Content-Type', 'application/pdf');
        const originalName = req.file.originalname.replace(/\.pdf$/i, '');
        const filename = `${originalName}_unlocked.pdf`;
        res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
        res.setHeader('Content-Length', outputBuffer.length);

        res.send(outputBuffer);

    } catch (error) {
        console.error('Error in unlockPdf controller:', error);
        res.status(500).json({ error: 'Fout bij ontgrendelen van PDF: ' + error.message });
    } finally {
        // Cleanup temp files
        try {
            if (inputPath && fs.existsSync(inputPath)) fs.unlinkSync(inputPath);
            if (outputPath && fs.existsSync(outputPath)) fs.unlinkSync(outputPath);
        } catch (cleanupError) {
            console.error('Error cleaning up temp files:', cleanupError);
        }
    }
};

require('dotenv').config();
const express = require('express');
const cors = require('cors');
const apiRoutes = require('./routes/api');
const authRoutes = require('./routes/auth');
const securePdfRoutes = require('./routes/secure-pdf'); // Nieuwe route import
const pdfAnonRoutes = require('./routes/pdfAnonRoutes');

const app = express();

app.use(cors());
app.use(express.json());

// Add your routes here
app.use('/api', apiRoutes);
app.use('/api/auth', authRoutes);
app.use('/api', securePdfRoutes); // Gebruik nieuwe route onder /api
app.use('/api/anon/pdf', pdfAnonRoutes);

app.get('/', (req, res) => {
    res.send('PDFSnap Backend is running.');
});

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => {
    console.log(`Backend running on http://localhost:${PORT}`);
});
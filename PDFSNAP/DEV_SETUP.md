# PDFSnap Development Setup

## ✅ Vereisten

- Node.js 18+
- npm
- Een Google Cloud project met Storage Bucket
- Een `.env` bestand met GCS-configuratie


---

## 🔧 Setup-stappen

### 1. Repo clonen

```bash
git clone https://github.com/yourname/pdfsnap.git
cd pdfsnap
2. Installeer dependencies
bash

cd Backend
npm install
3. .env bestand aanpassen in /Backend
env:
PORT=3000
GOOGLE_PROJECT_ID=je-project-id
GOOGLE_CLIENT_EMAIL=xxx@developer.gserviceaccount.com
GOOGLE_PRIVATE_KEY="-----BEGIN PRIVATE KEY-----\n....\n-----END PRIVATE KEY-----\n"
GCS_BUCKET=je-bucket-naam


4. Start de server
bash
node server.js

5. Open de frontend (lokale HTML/JS)
Je kunt de Frontend/index.html gewoon openen in je browser, of gebruik een liveserver zoals:

bash
npm install -g live-server
live-server Frontend/
🧪 Testen (indien aanwezig)

bash
cd Backend
npm test
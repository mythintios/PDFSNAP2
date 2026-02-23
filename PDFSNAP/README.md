Een overzicht van het project met doel, structuur, en usage:

markdown
Copy
Edit
# PDFSnap

PDFSnap is een eenvoudige maar uitbreidbare webapplicatie waarmee gebruikers PDF-bestanden kunnen uploaden, inzien en verwijderen via een Node.js backend met Google Cloud Storage. De frontend is opgezet in HTML/CSS/JS en bevat aparte views voor login, dashboard, en home.

## 🌍 Functionaliteit

- Gebruikersregistratie en login (momenteel via `users.json`)
- Uploaden van PDF-bestanden via een beveiligde API
- Weergeven van bestanden via signed Google Cloud Storage URLs
- Verwijderen van geüploade bestanden
- Frontend met gescheiden pagina's voor login, dashboard en home

## 🗂 Projectstructuur

/Backend
├── server.js
├── routes/
├── controllers/
├── services/
├── utils/
├── users.json
├── uploads/
└── dev-proxy.js

/Frontend
├── index.html
├── login/
├── dashboard/
├── home/
├── js/
├── assets/
└── components/

markdown
Copy
Edit

## ⚠️ Belangrijke aandachtspunten

- `users.json` bevat wachtwoorden in platte tekst (onveilig!)
- Geen echte authenticatie/autorisatie op API-routes
- Routes bevatten nog inline businesslogica → moet naar `controllers/` verplaatst worden
- Geen database – migratie naar MongoDB of PostgreSQL wordt aanbevolen

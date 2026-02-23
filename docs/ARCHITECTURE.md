# PDFSnap Architecture & Implementation Guide

## 1. Architecture Overview

### High-Level Design
-   **Frontend**: Static Single Page Application (SPA) feel, built with multi-page HTML files. Hosted on Netlify.
-   **Backend Services**: Google Firebase (Platform as a Service).
    -   **Authentication**: Handles user login, sessions, and security.
    -   **Hosting**: Netlify serves the static assets (HTML, CSS, JS, Images).

### Data Flow (Frontend <-> Firebase)
1.  **User Action**: Gebruiker klikt op "Login met Google".
2.  **Client SDK**: De browser praat direct met Firebase servers.
3.  **Validation**: Firebase checkt credentials en stuurt een "ID Token" terug.
4.  **Session**: De Firebase SDK slaat dit token veilig op in de browser (IndexedDB).
5.  **State Change**: De app "luistert" naar deze verandering en update de UI (bijv. "Login" knop wordt "Dashboard").

---

## 2. File Structure & Purpose

### Core Directories (`PDFSNAP/Frontend/`)
| Map/Bestand | Doel |
| :--- | :--- |
| `index.html` | De landingspagina (Homepage). |
| `assets/` | Statische bestanden zoals afbeeldingen, iconen en globale CSS (`design-system.css`). |
| `components/` | Herbruikbare HTML stukjes (navbar, footer) die dynamisch worden ingeladen. |
| `dashboard/` | Beveiligde pagina's (alleen voor ingelogde gebruikers). |
| `home/` | Publieke tools (PDF converteer pagina's etc.). |
| `js/` | Alle logica. Hier gebeurt het "echte" werk. |
| `login/` | Login en Registratie pagina's. |

### Key JavaScript Files (`PDFSNAP/Frontend/js/`)
| Bestand | Status | Doel |
| :--- | :--- | :--- |
| `firebase-config.js` | **Nieuw** | Bevat je Firebase API keys en initialisatie code. |
| `auth.js` | **Update** | Beheert inloggen, uitloggen en gebruikersstatus (vervangt Auth0). |
| `authGuard.js` | **Huidig** | Beschermt dashboard pagina's (stuurt niet-ingelogde gebruikers weg). |
| `navigation.js` | **Huidig** | Regelt het inladen van navbars en footers. |
| `theme.js` | **Huidig** | Regelt Dark/Light mode. |

---

## 3. Migratieplan: Firebase Auth Integratie

Volg deze stappen om je project klaar te maken voor productie met Firebase.

### Fase 1: Setup
1.  Maak een project aan op [console.firebase.google.com](https://console.firebase.google.com).
2.  Zet **Authentication** aan en activeer "Email/Password" en "Google" providers.
3.  Kopieer de config (API keys) van Firebase.

### Fase 2: Code Implementatie
1.  **Maak `js/firebase-config.js`**:
    -   Dit bestand exporteert de `app` en `auth` objecten die we overal gaan gebruiken.
2.  **Update `js/auth.js`**:
    -   Verwijder alle Auth0 code.
    -   Importeer functies van Firebase (`signInWithEmailAndPassword`, `signOut`, etc.).
    -   Maak functies: `loginUser()`, `registerUser()`, `logoutUser()`.
3.  **Update `js/authGuard.js`**:
    -   Gebruik `onAuthStateChanged` van Firebase om te checken of iemand ingelogd is.
    -   Redirect naar `/login/login.html` als ze geen toegang hebben.

### Fase 3: UI Koppeling
1.  Pas `login/login.html` aan: Zorg dat de knoppen de nieuwe functies uit `auth.js` aanroepen.
2.  Pas `components/homeNav.html` en `dashboardNav.html` aan: Zorg dat de "Logout" knop werkt met de nieuwe Firebase logout.

---

## 4. Productie Checklist (Netlify)
- [ ] `firebase-config.js` aangemaakt met productie keys?
- [ ] Alle `console.log` statements verwijderd of minimaal?
- [ ] `design-system.css` correct gelinkt op elke pagina?
- [ ] Alle interne links werken (geen dode links)?


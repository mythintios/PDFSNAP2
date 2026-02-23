### Projectanalyse: PDFSnap Backend/Frontend

Als senior developer met overzicht over dit project, presenteer ik hierbij een analyse van de huidige staat.

#### 1. Samenvatting van het doel van dit project

Het doel van dit project, genaamd PDFSnap, is het bieden van een webapplicatie waar gebruikers PDF-bestanden kunnen uploaden, inzien (via gegenereerde signed URLs) en verwijderen. Het project bestaat uit een Node.js/Express backend die bestandsuploads afhandelt (waarschijnlijk naar Google Cloud Storage, gezien de afhankelijkheid), bestanden lijst en verwijdert, en een basis authenticatiesysteem (registratie/login) implementeert met behulp van een lokale `users.json` file. De frontend is een simpele HTML/JavaScript applicatie die interactie heeft met deze backend API's.

#### 2. Overzicht van de map- en bestandsstructuur

Het project is opgesplitst in twee hoofdmappen: `Backend` en `Frontend`.

-   **`Backend/`**: Bevat de server-side logica.
    -   `server.js`: Het hoofd entry point voor de Express applicatie. Configureert middleware (CORS, JSON parsing) en mount de API- en authenticatieroutes.
    -   `routes/`: Bevat de route-handlers die specifieke URL paden afhandelen.
        -   `api.js`: Definieert routes voor bestandsuploads (`/upload`), het ophalen van een lijst met bestanden (`/files`), en het verwijderen van bestanden (`/files/:filename`). Maakt gebruik van Multer voor file uploads en interacteert met Google Cloud Storage.
        -   `auth.js`: Definieert routes voor gebruikersregistratie (`/register`) en login (`/login`). Gebruikt `users.json` voor opslag van gebruikersgegevens.
    -   `controllers/`: (Leeg of minimale inhoud) Waarschijnlijk bedoeld voor de implementatie van de logica gescheiden van de routes.
    -   `services/`: (Leeg of minimale inhoud) Waarschijnlijk bedoeld voor business logica en interactie met externe services (zoals GCS).
    -   `utils/`: (Leeg of minimale inhoud) Bedoeld voor helper functies.
    -   `uploads/`: Tijdelijke opslag voor Multer uploads voordat ze naar GCS worden verplaatst (wordt geleegd na upload).
    -   `users.json`: Een JSON bestand dat tijdelijk gebruikersgegevens opslaat voor authenticatie. **Dit is geen geschikte methode voor productiegebruik.**
    -   `package.json`, `package-lock.json`: Node.js package manager bestanden met afhankelijkheden (express, cors, multer, @google-cloud/storage, dotenv).
    -   `dev-proxy.js`: Een script om een proxy op te zetten, waarschijnlijk voor frontend development.
    -   `jest.config.cjs`: Configuratie voor Jest, een JavaScript test framework.
-   **`Frontend/`**: Bevat de client-side code en assets.
    -   `index.html`: De hoofd HTML pagina van de applicatie. Bevat waarschijnlijk de structuur en scripts om de verschillende "pagina's" (login, dashboard, home) te laden.
    -   `login/`: Bevat bestanden gerelateerd aan de login-pagina/functionaliteit.
    -   `dashboard/`: Bevat bestanden gerelateerd aan het gebruikersdashboard (waar bestanden getoond/beheerd worden).
    -   `home/`: Bevat bestanden voor de home- of welkomstpagina.
    -   `components/`: Bedoeld voor herbruikbare frontend componenten.
    -   `js/`: Bevat algemene JavaScript bestanden of modules.
    -   `assets/`: Voor statische assets zoals afbeeldingen, lettertypen, etc.
    -   `uploads/`: Lijkt een ongebruikte of rest-map van een eerdere implementatie.
    -   `footer.html`, `footer.css`: Schijnbaar standalone bestanden voor een footer component.

#### 3. Wat er reeds werkt en welke componenten afgerond zijn

Op basis van de bestandsnamen en de inhoud van de gelezen bestanden, lijkt het volgende functioneel te zijn of in ieder geval geïmplementeerd:

-   **Backend:**
    -   Basale Express server opzet met CORS en JSON parsing.
    -   Routes voor bestandsupload (`/api/upload`) via Multer naar Google Cloud Storage.
    -   Routes voor het ophalen van een lijst met bestanden (`/api/files`) van GCS, inclusief het genereren van signed URLs.
    -   Routes voor het verwijderen van bestanden (`/api/files/:filename`) van GCS.
    -   Basale registratie (`/api/auth/register`) en login (`/api/auth/login`) functionaliteit met gebruikersopslag in `users.json`.
-   **Frontend:**
    -   De basis `index.html` structuur is aanwezig.
    -   Er lijken aparte structuren te zijn voor login (`login/`) en een dashboard/home-achtig gebied (`dashboard/`, `home/`).
    -   Een aparte footer (`footer.html`, `footer.css`) is aanwezig.

Het authenticatiesysteem in de backend (gebruikmakend van `users.json`) lijkt "afgerond" in die zin dat de basis logica is geïmplementeerd, hoewel het onveilig is voor productie. De bestandshandling via GCS lijkt ook geïmplementeerd te zijn in de `api.js` routes. De frontend structuur met aparte mappen voor `login`, `home`, en `dashboard` suggereert dat de basis paginastructuur aanwezig is.

#### 4. Wat er nog ontbreekt of in concept aanwezig is maar niet geïmplementeerd

-   **Backend:**
    -   **Beveiliging:**
        -   Authenticatie en autorisatie van API-endpoints. Momenteel kan iedereen met de API-urls bestanden uploaden, bekijken en verwijderen. Er is *geen* koppeling tussen geauthenticeerde gebruikers en hun bestanden.
        -   Hashing en salting van wachtwoorden in `users.json`. Wachtwoorden worden momenteel in platte tekst opgeslagen.
        -   Gebruik van JWT of sessies voor het bijhouden van de ingelogde gebruiker na login.
    -   **Persistentie:** De gebruikersgegevens worden opgeslagen in een simpele JSON file (`users.json`), wat **absoluut ongeschikt is voor productie** en niet schaalbaar. Dit moet worden vervangen door een echte database (SQL of NoSQL).
    -   **Error Handling:** Meer robuuste error handling is waarschijnlijk nodig, zowel in de routes als in de service/utility lagen (die nog grotendeels leeg lijken).
    -   **Input Validatie:** Validatie van input (bijv. e-mail formaat, wachtwoord complexiteit, geüploade bestandstypen) ontbreekt waarschijnlijk.
    -   De `controllers/`, `services/`, en `utils/` mappen zijn aanwezig maar lijken nog grotendeels leeg of onderbenut. Dit duidt erop dat de architectuur nog niet volledig is geïmplementeerd volgens een gelaagd model.
    -   Testing: Hoewel Jest geconfigureerd is, zijn er waarschijnlijk nog geen of weinig unit/integratietesten aanwezig.
-   **Frontend:**
    -   De implementatie van de logica binnen de `login/`, `home/`, en `dashboard/` mappen is onbekend, maar de scheiding suggereert dat de pagina's in concept aanwezig zijn. De koppeling met de backend API's (login, registratie, upload, lijst bestanden, verwijderen) moet volledig worden geïmplementeerd in JavaScript.
    -   UI/UX: Het is onbekend hoe de frontend eruitziet en hoe de gebruikerservaring is. Basis styling is aanwezig (`footer.css`), maar een coherent design systeem of algemene styling ontbreekt mogelijk.
    -   State Management: Een strategie voor het beheren van de applicatiestaat (ingelogde gebruiker, lijst van bestanden, etc.) is waarschijnlijk nodig.
    -   Client-side validatie en error handling.
    -   Feedback aan de gebruiker (bijv. laadstatussen, succes-/foutmeldingen).
    -   Navigatie tussen de verschillende "pagina's" (login, dashboard).

#### 5. Wat de volgende logische stappen zijn om het project af te maken of te optimaliseren

1.  **Backend Beveiliging & Persistentie:** Dit is de meest kritieke stap. Vervang `users.json` door een database en implementeer een veilig authenticatie- en autorisatiesysteem (bijv. met JWT of sessies, inclusief wachtwoord hashing). Koppel gebruikers aan hun geüploade bestanden.
2.  **Backend Structuur Refactor:** Implementeer de logica in de `controllers` en `services` lagen om de code beter te organiseren, te scheiden van de routes, en herbruikbaarheid te vergroten. Voeg inputvalidatie toe.
3.  **Frontend Implementatie:** Werk de JavaScript logica in de `login/`, `home/`, en `dashboard/` mappen verder uit. Implementeer de interactie met de beveiligde backend API's (inclusief het correct omgaan met authenticatietokens/sessies), display de lijst met bestanden, implementeer upload- en verwijderfunctionaliteit via de UI.
4.  **Error Handling & Gebruikersfeedback (Full-stack):** Verbeter de foutafhandeling aan zowel de backend- als de frontendzijde en zorg voor duidelijke feedback aan de gebruiker bij successen, fouten en laadacties.
5.  **Testing:** Schrijf unit- en integratietests voor zowel de backend (met Jest) als de frontend.
6.  **Frontend UI/UX Verbeteringen:** Verbeter de algehele gebruikersinterface en gebruikerservaring. Overweeg het gebruik van een frontend framework/library (zoals React, Vue, of Angular) als de complexiteit toeneemt, hoewel dit voor dit project wellicht overkill is. Implementeer responsief design.

#### 6. Korte lijst van 3-5 'next actions' om nu meteen aan te pakken

1.  **Implementeer wachtwoord hashing en salting** in de `Backend/routes/auth.js` om wachtwoorden veilig op te slaan.
2.  **Configureer een database** (bijv. met een lokaal draaiende database of een cloud-gebaseerde oplossing) en **vervang de `users.json` opslag** in de backend authenticatie logica.
3.  **Implementeer een basis Authenticatie Middleware** in de backend die beschermde routes controleert op een geldig authenticatietoken of sessie.
4.  **Werk aan de Frontend Login Functionaliteit** (`Frontend/login/`) om de login formulier input te lezen en deze naar de backend `/api/auth/login` endpoint te sturen.
5.  **Werk aan de Frontend Dashboard Functionaliteit** (`Frontend/dashboard/`) om de lijst met bestanden op te halen van de backend `/api/files` endpoint en deze weer te geven aan de gebruiker.

#### 7. Herken plekken in het project waar dingen mogelijk verouderd, rommelig of inefficiënt zijn

-   **Gebruik van `users.json` voor gebruikersopslag:** Dit is de meest significante inefficiëntie/kwetsbaarheid. Het is onveilig, niet schaalbaar en rommelig voor persistentie.
-   **Wachtwoorden in platte tekst:** Ernstige beveiligingskwetsbaarheid.
-   **Geen authenticatie/autorisatie op API-routes:** Iedereen kan de API gebruiken, wat een groot beveiligingsrisico is.
-   **Logica direct in de routes:** De implementatie van de upload-, lijst- en verwijderlogica direct in `api.js` routes en de authenticatie logica in `auth.js` maakt de route-bestanden lang en minder overzichtelijk. Dit moet worden verplaatst naar de `controllers` en `services` lagen.
-   **Tijdelijke bestanden in `uploads/`:** Hoewel Multer dit doet, moet de opschoning van tijdelijke bestanden robuust zijn om schijfruimte niet onnodig te vullen bij fouten. De huidige `fs.unlinkSync(req.file.path);` is hiervoor bedoeld, maar de error handling rondom de GCS upload moet ervoor zorgen dat dit altijd gebeurt.
-   **In-memory user store in `api.js`:** De commentaar `// In-memory user store (for demonstration purposes)` en `// TODO: Replace with a persistent database` duiden op een bewuste tijdelijke/inefficiënte oplossing die nog vervangen moet worden.

// Import from CDN for static usage without bundler
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-app.js";
import { getAuth } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-auth.js";
import { getAnalytics } from "https://www.gstatic.com/firebasejs/10.8.0/firebase-analytics.js";

// Your web app's Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyAUIWM6sJb0l2SQGvQwF2-FI7Fl5lGG3C4",
  authDomain: "pdfsnap-33152.firebaseapp.com",
  projectId: "pdfsnap-33152",
  storageBucket: "pdfsnap-33152.firebasestorage.app",
  messagingSenderId: "488403164772",
  appId: "1:488403164772:web:341bc1f9f9443eef460971",
  measurementId: "G-1JHCXCZY8Z"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
// Analytics kan falen in sommige omgevingen, dus safe check
let analytics = null;
try {
  analytics = getAnalytics(app);
} catch (e) {
  console.warn("Analytics initialization failed:", e);
}

const auth = getAuth(app);

export { app, auth };

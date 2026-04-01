import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";
import { getAuth } from "firebase/auth";

const firebaseConfig = {
  apiKey: "AIzaSyBe9j5IV6_dxPBe8JRR22qiJjU9gnP-EFU",
  authDomain: "gaming-database-871ec.firebaseapp.com",
  projectId: "gaming-database-871ec",
  storageBucket: "gaming-database-871ec.firebasestorage.app",
  messagingSenderId: "763890293007",
  appId: "1:763890293007:web:f93022ac53600be9af067a",
  measurementId: "G-37XXPN7P6R"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const db = getFirestore(app);
export const auth = getAuth(app);
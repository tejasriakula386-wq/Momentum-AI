import { initializeApp, getApp, getApps } from 'firebase/app';
import { 
  getAuth, 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword, 
  signOut as firebaseSignOut, 
  signInWithPopup, 
  GoogleAuthProvider, 
  onAuthStateChanged,
  deleteUser as firebaseDeleteUser,
  User as FirebaseUser
} from 'firebase/auth';
import { 
  getFirestore, 
  initializeFirestore, 
  persistentLocalCache, 
  persistentMultipleTabManager 
} from 'firebase/firestore';
import firebaseConfigData from '../../firebase-applet-config.json';

// Retrieve firebase config if available
// In dynamic AI Studio sandbox environments, we may fallback to storage simulation 
// to ensure the application compiles and is fully testable immediately.
const metaEnv = (import.meta as any).env || {};

const firebaseConfig = {
  apiKey: firebaseConfigData.apiKey || metaEnv.VITE_FIREBASE_API_KEY || "",
  authDomain: firebaseConfigData.authDomain || metaEnv.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: firebaseConfigData.projectId || metaEnv.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: firebaseConfigData.storageBucket || metaEnv.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: firebaseConfigData.messagingSenderId || metaEnv.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: firebaseConfigData.appId || metaEnv.VITE_FIREBASE_APP_ID || ""
};

const isFirebaseConfigured = !!firebaseConfig.apiKey;

let app;
let auth: any = null;
let db: any = null;

if (isFirebaseConfigured) {
  try {
    app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();
    auth = getAuth(app);
    
    try {
      db = initializeFirestore(app, {
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager()
        })
      }, firebaseConfigData.firestoreDatabaseId || undefined);
    } catch (err) {
      console.warn("Persistent cache init failed, using default getFirestore", err);
      db = getFirestore(app, firebaseConfigData.firestoreDatabaseId || undefined);
    }
  } catch (error) {
    console.error("Firebase initialization failed:", error);
  }
}

export { db, auth };

// Simulated Firebase auth states & DB storage for seamless operation
const SIMULATED_USERS_KEY = 'momentum-simulated-users';
const CURRENT_USER_SESSION_KEY = 'momentum-current-user';

interface SimulatedUser {
  uid: string;
  email: string;
  password?: string;
  displayName: string;
  photoURL?: string;
  metadata?: any;
}

const getSimulatedUsers = (): SimulatedUser[] => {
  const data = localStorage.getItem(SIMULATED_USERS_KEY);
  return data ? JSON.parse(data) : [];
};

const saveSimulatedUsers = (users: SimulatedUser[]) => {
  localStorage.setItem(SIMULATED_USERS_KEY, JSON.stringify(users));
};

export const isRealFirebase = () => {
  return !!auth;
};

// Unified Auth Operations
export const authService = {
  onAuthStateChange: (callback: (user: any) => void) => {
    if (auth) {
      return onAuthStateChanged(auth, callback);
    } else {
      // Simulate onAuthStateChanged with localStorage
      const checkUser = () => {
        const currentUser = localStorage.getItem(CURRENT_USER_SESSION_KEY);
        callback(currentUser ? JSON.parse(currentUser) : null);
      };
      
      checkUser();
      
      // Listen to storage changes to coordinate multi-tab sync
      window.addEventListener('storage', (e) => {
        if (e.key === CURRENT_USER_SESSION_KEY) {
          checkUser();
        }
      });
      
      return () => {
        window.removeEventListener('storage', checkUser);
      };
    }
  },

  signInWithGoogle: async () => {
    if (auth) {
      const provider = new GoogleAuthProvider();
      const result = await signInWithPopup(auth, provider);
      return result.user;
    } else {
      // Simulate Google Sign-In
      const mockGoogleUser = {
        uid: 'google-user-' + Math.floor(Math.random() * 100000),
        email: 'tejasriakula386@gmail.com',
        displayName: 'Google Partner',
        photoURL: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&q=80&w=256',
        providerId: 'google.com'
      };
      
      // Store in our simulated DB
      const users = getSimulatedUsers();
      if (!users.some(u => u.email === mockGoogleUser.email)) {
        users.push({
          uid: mockGoogleUser.uid,
          email: mockGoogleUser.email,
          displayName: mockGoogleUser.displayName,
          photoURL: mockGoogleUser.photoURL
        });
        saveSimulatedUsers(users);
      }
      
      localStorage.setItem(CURRENT_USER_SESSION_KEY, JSON.stringify(mockGoogleUser));
      // Dispatch storage event to notify listeners
      window.dispatchEvent(new Event('storage'));
      return mockGoogleUser;
    }
  },

  signInWithEmail: async (email: string, password: string) => {
    if (auth) {
      const result = await signInWithEmailAndPassword(auth, email, password);
      return result.user;
    } else {
      // Simulate Email Sign In
      const users = getSimulatedUsers();
      const user = users.find(u => u.email.toLowerCase() === email.toLowerCase());
      
      if (!user) {
        throw new Error("No account found with this email. Please register first.");
      }
      if (user.password && user.password !== password) {
        throw new Error("Incorrect password. Please try again.");
      }
      
      const sessionUser = {
        uid: user.uid,
        email: user.email,
        displayName: user.displayName,
        photoURL: user.photoURL || ""
      };
      
      localStorage.setItem(CURRENT_USER_SESSION_KEY, JSON.stringify(sessionUser));
      window.dispatchEvent(new Event('storage'));
      return sessionUser;
    }
  },

  signUpWithEmail: async (email: string, password: string, displayName: string) => {
    if (auth) {
      const result = await createUserWithEmailAndPassword(auth, email, password);
      return result.user;
    } else {
      // Simulate Sign Up
      const users = getSimulatedUsers();
      if (users.some(u => u.email.toLowerCase() === email.toLowerCase())) {
        throw new Error("An account already exists with this email address.");
      }
      
      const newUser: SimulatedUser = {
        uid: 'user-' + Date.now(),
        email: email,
        password: password,
        displayName: displayName,
        photoURL: ""
      };
      
      users.push(newUser);
      saveSimulatedUsers(users);
      
      const sessionUser = {
        uid: newUser.uid,
        email: newUser.email,
        displayName: newUser.displayName,
        photoURL: ""
      };
      
      localStorage.setItem(CURRENT_USER_SESSION_KEY, JSON.stringify(sessionUser));
      window.dispatchEvent(new Event('storage'));
      return sessionUser;
    }
  },

  signOut: async () => {
    if (auth) {
      await firebaseSignOut(auth);
    } else {
      localStorage.removeItem(CURRENT_USER_SESSION_KEY);
      window.dispatchEvent(new Event('storage'));
    }
  },

  deleteAccount: async () => {
    if (auth && auth.currentUser) {
      await firebaseDeleteUser(auth.currentUser);
    } else {
      const currentUser = localStorage.getItem(CURRENT_USER_SESSION_KEY);
      if (currentUser) {
        const parsed = JSON.parse(currentUser);
        // Remove from simulated users list
        const users = getSimulatedUsers();
        const filtered = users.filter(u => u.uid !== parsed.uid);
        saveSimulatedUsers(filtered);
        
        localStorage.removeItem(CURRENT_USER_SESSION_KEY);
        window.dispatchEvent(new Event('storage'));
      }
    }
  }
};

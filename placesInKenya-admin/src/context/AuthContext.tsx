import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  GoogleAuthProvider,
  signOut,
  getIdTokenResult,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { AppUser } from '../types';

interface AuthContextType {
  user: User | null;
  appUser: AppUser | null;
  loading: boolean;
  isAdmin: boolean;
  login: () => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const ADMIN_EMAILS = ['bikowrld21@gmail.com'];

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [adminAuthorized, setAdminAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      setAppUser(null);
      setAdminAuthorized(false);

      if (!firebaseUser) {
        setLoading(false);
        return;
      }

      const email = firebaseUser.email?.toLowerCase() || '';
      const isBootstrapAdmin = firebaseUser.emailVerified && ADMIN_EMAILS.includes(email);
      let hasAdminClaim = false;

      try {
        const token = await getIdTokenResult(firebaseUser, true);
        hasAdminClaim = token.claims.admin === true;
      } catch (error) {
        console.warn('Unable to verify admin claims; admin access remains disabled.', error);
      }

      let hasAdminRecord = false;
      try {
        const adminRecord = await getDoc(doc(db, 'admins', firebaseUser.uid));
        hasAdminRecord = adminRecord.exists();
      } catch {
        // A denied lookup for a non-admin must not grant access.
      }
      setAdminAuthorized(isBootstrapAdmin || hasAdminClaim || hasAdminRecord);

      try {
        const userRef = doc(db, 'users', firebaseUser.uid);
        const userDoc = await getDoc(userRef);

        if (userDoc.exists()) {
          setAppUser(userDoc.data() as AppUser);
        } else {
          const profile: AppUser = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || email.split('@')[0],
            role: 'USER',
            createdAt: new Date().toISOString()
          };
          await setDoc(userRef, profile);
          setAppUser(profile);
        }
      } catch (error) {
        console.error('Unable to load admin profile.', error);
        // A profile lookup failure must never grant privileges.
        setAppUser(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const login = async () => {
    const provider = new GoogleAuthProvider();
    await signInWithPopup(auth, provider);
  };

  const logout = async () => {
    await signOut(auth);
  };

  const isAdmin = !!user && adminAuthorized;

  return (
    <AuthContext.Provider value={{ user, appUser, loading, isAdmin, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

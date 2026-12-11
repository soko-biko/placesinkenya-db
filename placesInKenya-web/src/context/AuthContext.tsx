import React, { createContext, useContext, useState, useEffect } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  User as FirebaseUser,
  GoogleAuthProvider,
  signInWithPopup,
  getIdTokenResult
} from 'firebase/auth';
import { doc, setDoc, getDoc, updateDoc } from 'firebase/firestore';
import { auth, db } from '../firebase/config';
import { User } from '../types';

interface AuthContextType {
  user: FirebaseUser | null;
  userProfile: User | null;
  signup: (email: string, password: string, name: string, persona: User['persona']) => Promise<any>;
  login: (email: string, password: string) => Promise<any>;
  loginWithGoogle: () => Promise<any>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<User>) => Promise<void>;
  isAuthenticated: boolean;
  isAdmin: boolean;
  loading: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);
const ADMIN_EMAILS = ['bikowrld21@gmail.com'];

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within AuthProvider');
  return context;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [userProfile, setUserProfile] = useState<User | null>(null);
  const [adminAuthorized, setAdminAuthorized] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setLoading(true);
      setUser(firebaseUser);
      setUserProfile(null);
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
          setUserProfile(userDoc.data() as User);
        } else {
          const profile: User = {
            uid: firebaseUser.uid,
            email: firebaseUser.email || '',
            role: 'USER',
            name: firebaseUser.displayName || email.split('@')[0],
            ...(firebaseUser.photoURL ? { photoURL: firebaseUser.photoURL } : {}),
            persona: 'TRAVELER'
          };
          await setDoc(userRef, profile);
          setUserProfile(profile);
        }
      } catch (error) {
        console.error('Unable to load user profile.', error);
        // Profile/network errors never grant administrative access.
        setUserProfile(null);
      } finally {
        setLoading(false);
      }
    });

    return unsubscribe;
  }, []);

  const signup = async (email: string, password: string, name: string, persona: User['persona']) => {
    const result = await createUserWithEmailAndPassword(auth, email, password);
    const profile: User = {
      uid: result.user.uid,
      email,
      role: 'USER',
      name,
      persona,
      preferences: { notifications: true, newsletter: true }
    };
    await setDoc(doc(db, 'users', result.user.uid), profile);
    setUserProfile(profile);
    return result;
  };

  const login = async (email: string, password: string) => {
    return signInWithEmailAndPassword(auth, email, password);
  };

  const loginWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    return signInWithPopup(auth, provider);
  };

  const logout = async () => {
    return signOut(auth);
  };

  const updateProfile = async (data: Partial<User>) => {
    if (!user) return;
    await updateDoc(doc(db, 'users', user.uid), data);
    setUserProfile(prev => prev ? { ...prev, ...data } : null);
  };

  const value = {
    user,
    userProfile,
    signup,
    login,
    loginWithGoogle,
    logout,
    updateProfile,
    isAuthenticated: !!user,
    isAdmin: !!user && adminAuthorized,
    loading
  };

  return (
    <AuthContext.Provider value={value}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

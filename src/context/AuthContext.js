// Caminho: src/context/AuthContext.js

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from 'react';
import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut,
  updateProfile,
} from 'firebase/auth';

import { auth } from '../config/firebase';
import { createUserProfile } from '../services/db';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(
      auth,
      (currentUser) => {
        setUser(currentUser);
        setLoading(false);
      },
      () => {
        setUser(null);
        setLoading(false);
      }
    );

    return unsubscribe;
  }, []);

  async function register({
    name,
    businessName,
    email,
    password,
  }) {
    const normalizedEmail = email.trim().toLowerCase();

    const credential = await createUserWithEmailAndPassword(
      auth,
      normalizedEmail,
      password
    );

    try {
      await updateProfile(credential.user, {
        displayName: name.trim(),
      });

      await createUserProfile({
        uid: credential.user.uid,
        name,
        businessName,
        email: normalizedEmail,
      });

      return credential.user;
    } catch (error) {
      // Evita deixar uma sessão aberta se o perfil não for criado.
      try {
        await signOut(auth);
      } catch (_) {
        // Preserva o erro original.
      }

      throw new Error(
        'A conta foi criada, mas não conseguimos salvar seu perfil. Entre novamente ou tente corrigir o perfil. ' +
        'Detalhe: ' + (error.message || 'erro desconhecido')
      );
    }
  }

  async function login(email, password) {
    const credential = await signInWithEmailAndPassword(
      auth,
      email.trim().toLowerCase(),
      password
    );

    return credential.user;
  }

  async function logout() {
    await signOut(auth);
  }

  async function resetPassword(email) {
    await sendPasswordResetEmail(
      auth,
      email.trim().toLowerCase()
    );
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        register,
        login,
        logout,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      'useAuth precisa ser usado dentro de AuthProvider.'
    );
  }

  return context;
}
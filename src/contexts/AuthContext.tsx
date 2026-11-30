import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import {
  EmailAuthProvider,
  createUserWithEmailAndPassword,
  deleteUser,
  onAuthStateChanged,
  reauthenticateWithCredential,
  revokeAccessToken,
  signInWithCredential,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signOut as firebaseSignOut,
  updateProfile,
  User as FirebaseUser,
} from 'firebase/auth';
import { auth } from '../api/firebase';
import { getAppleCredential, getGoogleCredential, SocialSignInCancelled } from '../api/socialAuth';

export interface SignUpData {
  name: string;
  email: string;
  password: string;
}

interface AuthContextData {
  user: FirebaseUser | null;
  loading: boolean;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (data: SignUpData) => Promise<void>;
  signInWithGoogle: () => Promise<void>;
  signInWithApple: () => Promise<void>;
  signOut: () => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  /**
   * Exclui a conta. Reautentica antes (Firebase exige login recente): com senha
   * para contas de email, ou abrindo de novo o Google/Apple para contas sociais.
   */
  deleteAccount: (password?: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextData>({} as AuthContextData);

/** Traduz os códigos de erro do Firebase Auth para mensagens amigáveis. */
export function authErrorMessage(err: any, fallback = 'Algo deu errado. Tente novamente.') {
  if (err instanceof SocialSignInCancelled) return null;
  const code: string = err?.code ?? '';
  if (code.includes('account-exists-with-different-credential'))
    return 'Esse email já tem conta com outro método de login. Entre com email e senha.';
  if (code === 'social/play-services') return err.message;
  if (code.includes('DEVELOPER_ERROR') || code === '10')
    return 'Login com Google indisponível nesta versão. Use email e senha.';
  if (code.includes('email-already-in-use')) return 'Esse email já tem conta. Faça login ou recupere a senha.';
  if (code.includes('invalid-email')) return 'Email inválido, confira o endereço.';
  if (code.includes('weak-password')) return 'A senha precisa ter pelo menos 6 caracteres.';
  if (
    code.includes('invalid-credential') ||
    code.includes('wrong-password') ||
    code.includes('user-not-found') ||
    code.includes('invalid-login-credentials')
  )
    return 'Email ou senha incorretos.';
  if (code.includes('too-many-requests')) return 'Muitas tentativas. Tente novamente em alguns minutos.';
  if (code.includes('network-request-failed')) return 'Sem conexão com a internet.';
  if (code.includes('requires-recent-login')) return 'Por segurança, entre de novo e tente outra vez.';
  if (code.includes('user-disabled')) return 'Essa conta foi desativada.';
  return fallback;
}

export const AuthProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      setUser(fbUser);
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  async function signIn(email: string, password: string) {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }

  async function signUp({ name, email, password }: SignUpData) {
    const { user: created } = await createUserWithEmailAndPassword(auth, email.trim(), password);
    await updateProfile(created, { displayName: name.trim() });
    // onAuthStateChanged dispara antes do updateProfile; recarrega para o nome aparecer na Home.
    await created.reload();
    setUser(auth.currentUser);
  }

  async function signInWithGoogle() {
    const credential = await getGoogleCredential();
    await signInWithCredential(auth, credential);
  }

  async function signInWithApple() {
    const { credential, fullName } = await getAppleCredential();
    const { user: signed } = await signInWithCredential(auth, credential);
    // A Apple só manda o nome na primeira autorização: grava se ainda não tiver.
    if (fullName && !signed.displayName) {
      await updateProfile(signed, { displayName: fullName });
      await signed.reload();
      setUser(auth.currentUser);
    }
  }

  async function signOut() {
    await firebaseSignOut(auth);
  }

  async function resetPassword(email: string) {
    await sendPasswordResetEmail(auth, email.trim());
  }

  async function deleteAccount(password?: string) {
    const current = auth.currentUser;
    if (!current) return;
    const providers = current.providerData.map((p) => p.providerId);
    if (providers.includes('password') && password && current.email) {
      await reauthenticateWithCredential(current, EmailAuthProvider.credential(current.email, password));
    } else if (providers.includes('apple.com')) {
      const { credential, authorizationCode } = await getAppleCredential();
      await reauthenticateWithCredential(current, credential);
      // Exigência da Apple: revogar o token ao excluir a conta.
      if (authorizationCode) await revokeAccessToken(auth, authorizationCode).catch(() => {});
    } else if (providers.includes('google.com')) {
      await reauthenticateWithCredential(current, await getGoogleCredential());
    }
    await deleteUser(current);
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        signIn,
        signUp,
        signInWithGoogle,
        signInWithApple,
        signOut,
        resetPassword,
        deleteAccount,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

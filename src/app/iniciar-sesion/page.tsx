'use client';

import { useState, useEffect } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";
import { FaGoogle } from 'react-icons/fa';
import { useAuth, useFirestore, useUser } from '@/firebase';
import { useRouter } from 'next/navigation';
import { signInWithEmailAndPassword, GoogleAuthProvider, signInWithPopup, User, getIdToken } from 'firebase/auth';
import { doc, getDoc, setDoc, Timestamp } from 'firebase/firestore';
import { cn } from '@/lib/utils';


export default function LoginPage() {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();
  const firestore = useFirestore();
  const router = useRouter();
  const { user: authUser, isUserLoading } = useUser();

  useEffect(() => {
    if (!isUserLoading && authUser) {
      handleSuccessfulLogin(authUser);
    }
  }, [authUser, isUserLoading]);


  const handleSuccessfulLogin = async (user: User) => {
    if (!firestore) {
      router.push('/');
      return;
    }
    
    try {
        const adminRoleRef = doc(firestore, 'roles_admin', user.uid);
        const adminDoc = await getDoc(adminRoleRef);
        
        const isSuperAdmin = user.email === 'soportebellezaalheli@gmail.com';

        if (adminDoc.exists() || isSuperAdmin) {
            router.push('/admin');
        } else {
            router.push('/');
        }
    } catch (e) {
        console.error("Error verificando admin:", e);
        router.push('/');
    }
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!auth) return;
    setError(null);
    setIsLoading(true);
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      const idToken = await getIdToken(userCredential.user);

      // Create session cookie
      await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      });

      await handleSuccessfulLogin(userCredential.user);
    } catch (err: any) {
      if (err.code === 'auth/invalid-credential' || err.code === 'auth/wrong-password' || err.code === 'auth/user-not-found') {
        setError('El correo electrónico o la contraseña son incorrectos.');
      } else {
        console.error(err);
        setError('Ocurrió un error al iniciar sesión.');
      }
    } finally {
        setIsLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    if (!auth) return;
    const provider = new GoogleAuthProvider();
    setError(null);
    setIsLoading(true);

    try {
        const result = await signInWithPopup(auth, provider);
        const user = result.user;
        const idToken = await getIdToken(user);
        
        // Create session cookie
        await fetch('/api/auth/session', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ idToken }),
        });

        if (firestore) {
            const userDocRef = doc(firestore, 'users', user.uid);
            const userDoc = await getDoc(userDocRef);

            if (!userDoc.exists()) {
                await setDoc(userDocRef, {
                    name: user.displayName,
                    email: user.email,
                    photoURL: user.photoURL,
                    createdAt: Timestamp.now(),
                });
            }
        }
        await handleSuccessfulLogin(user);

    } catch (error: any) {
        const benignErrors = ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/internal-error'];
        if (!benignErrors.includes(error.code)) {
            console.error("Error during Google sign-in:", error);
            setError("No se pudo iniciar sesión con Google. Inténtalo de nuevo.");
        }
    } finally {
      setIsLoading(false);
    }
  };


  const SocialButton = ({ icon, children, className, onClick, disabled }: { icon: React.ReactNode, children: React.ReactNode, className?: string, onClick?: () => void, disabled?: boolean }) => (
    <Button variant="outline" className={`w-full justify-center h-12 text-base border-black/20 ${className}`} onClick={onClick} disabled={disabled}>
        <div className="flex items-center gap-3">
            {icon}
            <span className="font-semibold">{children}</span>
        </div>
    </Button>
  );

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="relative w-full max-w-md space-y-6 p-10 bg-card rounded-lg shadow-xl border">
        
        <Link href="/" className="flex items-center gap-4 text-xl font-medium hover:text-primary">
            <ArrowLeft className="h-5 w-5"/>
            Inicia sesión
        </Link>
        
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}

        <form className="space-y-4" onSubmit={handleLogin}>
          <div>
            <label htmlFor="email" className="text-sm font-medium">Email</label>
            <Input 
              id="email" 
              type="email" 
              placeholder="ingresa tu email" 
              required 
              className="mt-1 h-12 text-base" 
              value={email} 
              onChange={(e) => setEmail(e.target.value)} 
              disabled={isLoading}
              autoComplete="off"
            />
          </div>
          <div>
            <label htmlFor="password">Contraseña</label>
            <div className="relative">
                <Input 
                    id="password" 
                    type={showPassword ? "text" : "password"} 
                    placeholder="ingresa tu contraseña" 
                    required 
                    className="mt-1 h-12 text-base pr-10"
                    value={password} 
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="new-password"
                />
                <button 
                    type="button" 
                    onClick={() => setShowPassword(!showPassword)} 
                    className="absolute inset-y-0 right-0 px-3 flex items-center text-muted-foreground"
                    disabled={isLoading}
                >
                    {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
                </button>
            </div>
          </div>
          <Button type="submit" className="w-full h-12 text-base font-bold bg-pink-600 hover:bg-pink-700 text-white" disabled={isLoading}>
            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin"/> : null}
            {isLoading ? 'Iniciando sesión...' : 'Entrar'}
          </Button>
        </form>

        <div className="text-center">
          <Link href="/recuperar-contrasena" className={cn("text-sm text-primary hover:underline font-medium", isLoading && "pointer-events-none opacity-50")}>
              olvidé mi contraseña
          </Link>
        </div>
        
        <div className="space-y-3 pt-4">
          <Button variant="outline" asChild className={cn("w-full h-12 text-base border-primary text-primary hover:bg-primary/5 hover:text-primary", isLoading && "pointer-events-none opacity-50")}>
            <Link href="/registro">Crear cuenta</Link>
          </Button>
          <SocialButton icon={<FaGoogle className="h-5 w-5"/>} onClick={handleGoogleSignIn} disabled={isLoading}>
            {isLoading ? 'Conectando...' : 'Continuar con Google'}
          </SocialButton>
        </div>
      </div>
    </div>
  );
}

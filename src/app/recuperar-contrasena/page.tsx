'use client';

import { useState } from 'react';
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { useAuth } from '@/firebase';
import { sendPasswordResetEmail } from 'firebase/auth';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const auth = useAuth();

  const handlePasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setIsLoading(true);
    
    try {
      await sendPasswordResetEmail(auth, email);
      setSuccess('Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.');
    } catch (err: any) {
      console.error(err);
      if (err.code === 'auth/user-not-found') {
        // We show a generic message to avoid user enumeration
        setSuccess('Si existe una cuenta con este correo, se ha enviado un enlace para restablecer la contraseña.');
      } else {
        setError('Ocurrió un error al intentar enviar el correo de restablecimiento.');
      }
    } finally {
        setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-10rem)] flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-background">
      <div className="w-full max-w-md space-y-6 p-10 bg-card rounded-lg shadow-xl border">
        
        <Link href="/iniciar-sesion" className="flex items-center gap-4 text-xl font-medium hover:text-primary">
            <ArrowLeft className="h-5 w-5"/>
            Recuperar Contraseña
        </Link>
        
        {error && <p className="text-red-500 text-sm text-center">{error}</p>}
        {success && <p className="text-green-600 text-sm text-center">{success}</p>}

        {!success && (
             <form className="space-y-4" onSubmit={handlePasswordReset}>
              <div>
                <label htmlFor="email" className="text-sm font-medium">Email</label>
                <p className="text-sm text-muted-foreground mb-2">Ingresa tu correo electrónico y te enviaremos un enlace para restablecer tu contraseña.</p>
                <Input id="email" type="email" placeholder="tu@email.com" required className="mt-1 h-12 text-base" value={email} onChange={(e) => setEmail(e.target.value)} />
              </div>
              <Button type="submit" className="w-full h-12 text-base font-bold" disabled={isLoading}>
                {isLoading ? 'Enviando...' : (
                    <>
                        <Mail className="mr-2 h-4 w-4" /> Enviar Correo
                    </>
                )}
              </Button>
            </form>
        )}
       
        <div className="text-center pt-4">
          <Link href="/iniciar-sesion" className="text-sm text-primary hover:underline font-medium">
              Volver a iniciar sesión
          </Link>
        </div>
        
      </div>
    </div>
  );
}

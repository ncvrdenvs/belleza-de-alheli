'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { useState } from "react";
import { useAuth, useUser } from "@/firebase";
import { sendPasswordResetEmail } from "firebase/auth";
import { useNotification } from "@/context/notification-context";
import { Loader2, Mail, Home } from "lucide-react";
import { useRouter } from "next/navigation";

export default function SettingsPage() {
    const { user } = useUser();
    const auth = useAuth();
    const router = useRouter();
    const { showNotification } = useNotification();

    const [isLoading, setIsLoading] = useState(false);
    const [emailSent, setEmailSent] = useState(false);

    const handlePasswordReset = async () => {
        if (!user || !user.email) {
            showNotification({
                type: 'error',
                title: 'Error',
                message: 'No se pudo verificar tu cuenta. Por favor, inicia sesión de nuevo.',
            });
            return;
        }

        setIsLoading(true);
        try {
            await sendPasswordResetEmail(auth, user.email);
            showNotification({
                type: 'success',
                title: 'Correo Enviado',
                message: 'Se ha enviado un enlace a tu correo para restablecer la contraseña.',
            });
            setEmailSent(true);
        } catch (err: any) {
            console.error(err);
             showNotification({
                type: 'error',
                title: 'Error al enviar correo',
                message: 'No se pudo enviar el correo de restablecimiento. Inténtalo de nuevo más tarde.',
            });
        } finally {
            setIsLoading(false);
        }
    };


    return (
        <div className="container mx-auto px-4 py-8 sm:py-16 sm:px-6 lg:px-8 max-w-3xl">
            <div className="space-y-4 sm:space-y-6">
                 <div className="flex items-start justify-between">
                    <div>
                        <h1 className="text-xl sm:text-2xl font-bold tracking-tight">Configuración</h1>
                        <p className="text-sm text-muted-foreground mt-1">Ajustes generales de tu cuenta y de la tienda.</p>
                    </div>
                </div>
                 <Card>
                    <CardHeader>
                        <CardTitle className="text-lg sm:text-xl">Cambiar Contraseña</CardTitle>
                        <CardDescription className="text-sm">
                            Para cambiar tu contraseña, te enviaremos un enlace seguro a tu correo electrónico.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        {emailSent ? (
                            <div className="text-center p-4 sm:p-6 bg-green-50 border border-green-200 rounded-md">
                                <Mail className="mx-auto h-10 w-10 sm:h-12 sm:w-12 text-green-500" />
                                <h3 className="mt-3 sm:mt-4 text-base sm:text-lg font-medium text-green-800">¡Revisa tu correo!</h3>
                                <p className="mt-2 text-xs sm:text-sm text-green-700 px-2">
                                    Hemos enviado un enlace a <strong className="break-all">{user?.email}</strong>. Sigue las instrucciones para crear una nueva contraseña.
                                </p>
                            </div>
                        ) : (
                            <p className="text-sm text-muted-foreground">
                                Al hacer clic en el botón, recibirás un correo electrónico con un enlace para restablecer tu contraseña de forma segura.
                            </p>
                        )}
                    </CardContent>
                    <CardFooter className="border-t pt-4 sm:pt-6 flex flex-col sm:flex-row justify-end gap-2 sm:gap-2">
                        <Button 
                            variant="outline" 
                            onClick={() => router.push('/')}
                            className="w-full sm:w-auto order-2 sm:order-1"
                        >
                            <Home className="mr-2 h-4 w-4" />
                            Ir al Inicio
                        </Button>
                         <Button 
                            onClick={handlePasswordReset} 
                            disabled={isLoading || emailSent}
                            className="w-full sm:w-auto order-1 sm:order-2"
                        >
                            {isLoading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Mail className="mr-2 h-4 w-4" />}
                            <span className="truncate">{emailSent ? 'Correo Enviado' : 'Enviar Enlace de Restablecimiento'}</span>
                        </Button>
                    </CardFooter>
                </Card>
            </div>
        </div>
    )
}

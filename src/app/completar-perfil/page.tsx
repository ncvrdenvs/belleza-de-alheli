'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useUser } from '@/firebase';
import { Loader2 } from 'lucide-react';

export default function FinishProfileRedirectPage() {
    const router = useRouter();
    const { user, isUserLoading } = useUser();

    useEffect(() => {
        if (isUserLoading) {
            return;
        }

        if (!user) {
            router.replace('/iniciar-sesion?redirect=/perfil');
            return;
        }

        router.replace('/perfil');

    }, [user, isUserLoading, router]);

    return (
        <div className="container mx-auto flex min-h-[60vh] flex-col items-center justify-center gap-4 py-12 text-center">
            <Loader2 className="h-12 w-12 animate-spin text-muted-foreground" />
            <p className="text-muted-foreground">Redirigiendo a tu perfil...</p>
        </div>
    );
}

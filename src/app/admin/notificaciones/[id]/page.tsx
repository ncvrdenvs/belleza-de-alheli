
'use client';

import { useState, useEffect } from 'react';
import { useRouter, useParams } from 'next/navigation';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import Link from 'next/link';
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';
import { Save, Loader2, Home, Eye } from 'lucide-react';
import { Skeleton } from '@/components/ui/skeleton';
import { Empty } from '@/components/ui/empty';
import type { EmailTemplate } from '@/types';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogDescription } from '@/components/ui/dialog';


export default function EditNotificationPage() {
    const router = useRouter();
    const { id } = useParams() as { id: string };
    const firestore = useFirestore();
    const { showNotification } = useNotification();

    const [isSaving, setIsSaving] = useState(false);
    
    const templateDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'email_templates', id);
    }, [firestore, id]);

    const { data: template, isLoading, error } = useDoc<EmailTemplate>(templateDocRef);
    const [editableTemplate, setEditableTemplate] = useState<Partial<EmailTemplate> | null>(null);

    useEffect(() => {
        if (template) {
            setEditableTemplate(template);
        }
    }, [template]);

    const handleInputChange = (field: keyof EmailTemplate, value: any) => {
        setEditableTemplate(prev => prev ? { ...prev, [field]: value } : null);
    };

    const handleSave = async () => {
        if (!templateDocRef || !editableTemplate) return;

        setIsSaving(true);
        const dataToSave = {
            ...editableTemplate,
            updatedAt: serverTimestamp(),
        };

        try {
            await setDoc(templateDocRef, dataToSave, { merge: true });
            showNotification({
                type: 'success',
                title: 'Plantilla Guardada',
                message: 'Los cambios en la plantilla de correo se han guardado.',
            });
            router.push('/admin/notificaciones');
        } catch (err) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: templateDocRef.path,
                operation: 'update',
                requestResourceData: dataToSave,
            }));
        } finally {
            setIsSaving(false);
        }
    };
    
    const getPreviewHtml = () => {
        if (!editableTemplate?.htmlContent) return '';
        return editableTemplate.htmlContent
            .replace(/{{name}}/g, 'Juan Pérez')
            .replace(/{{password}}/g, '********')
            .replace(/{{orderId}}/g, '12345XYZ')
            .replace(/{{trackingNumber}}/g, 'ABC987654321')
            .replace(/{{resetLink}}/g, '#');
    };


    if (isLoading) {
        return (
             <div className="space-y-6">
                <Skeleton className="h-8 w-1/2" />
                <Card><CardContent className="p-6"><Skeleton className="h-96 w-full" /></CardContent></Card>
            </div>
        );
    }
    
    if (error || !editableTemplate) {
        return (
            <Empty 
                title="Error al cargar la plantilla"
                description="No se pudo encontrar la plantilla que buscas o no tienes permisos para verla."
                action={<Button variant="outline" asChild><Link href="/admin/notificaciones">Volver</Link></Button>}
            />
        )
    }

    return (
        <Dialog>
         <div className="space-y-6">
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                         <BreadcrumbLink asChild>
                            <Link href="/admin" className="flex items-center gap-2"><Home className="h-4 w-4" /> Home</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin/notificaciones">Notificaciones</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                     <BreadcrumbItem>
                        <BreadcrumbPage>
                            Editar: {editableTemplate.name}
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
             <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">Editando Plantilla</h1>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>{editableTemplate.name}</CardTitle>
                    <CardDescription>{editableTemplate.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="subject">Asunto del Correo</Label>
                        <Input 
                            id="subject"
                            value={editableTemplate.subject || ''}
                            onChange={(e) => handleInputChange('subject', e.target.value)}
                        />
                         <p className="text-xs text-muted-foreground">Puedes usar variables como {'{{name}}'} o {'{{password}}'}.</p>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="htmlContent">Contenido del Correo (HTML)</Label>
                        <Textarea 
                            id="htmlContent"
                            value={editableTemplate.htmlContent || ''}
                            onChange={(e) => handleInputChange('htmlContent', e.target.value)}
                            rows={20}
                            className="font-mono text-xs"
                        />
                         <p className="text-xs text-muted-foreground">Puedes usar variables como {'{{name}}'} o {'{{password}}'}.</p>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => router.push('/admin/notificaciones')}>Cancelar</Button>
                    <DialogTrigger asChild>
                        <Button variant="secondary">
                           <Eye className="mr-2 h-4 w-4" />
                           Vista Previa
                        </Button>
                    </DialogTrigger>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Cambios
                    </Button>
                </CardFooter>
            </Card>
        </div>
         <DialogContent className="max-w-4xl h-[80vh]">
            <DialogHeader>
                <DialogTitle>Vista Previa del Correo</DialogTitle>
                <DialogDescription>
                    Así es como se verá el correo electrónico en la bandeja de entrada de un cliente.
                </DialogDescription>
            </DialogHeader>
            <div className="h-full w-full border rounded-md bg-white">
                <iframe
                    srcDoc={getPreviewHtml()}
                    title="Vista previa del correo"
                    className="h-full w-full"
                    sandbox="allow-scripts"
                />
            </div>
        </DialogContent>
      </Dialog>
    )
}

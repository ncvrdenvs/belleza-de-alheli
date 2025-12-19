
'use client';

import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Edit } from "lucide-react";
import Link from "next/link";
import { useFirestore, useUser } from "@/firebase";
import { collection, query, orderBy, updateDoc, doc, getDocs, writeBatch } from "firebase/firestore";
import type { EmailTemplate } from "@/types";
import { Skeleton } from "@/components/ui/skeleton";
import { Switch } from "@/components/ui/switch";
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from "@/firebase/errors";
import { useState, useEffect, useCallback } from "react";
import { defaultEmailTemplates } from "@/lib/data/email-templates";
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';

export default function NotificationsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const { showNotification } = useNotification();
    const [emailTemplates, setEmailTemplates] = useState<EmailTemplate[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const fetchTemplates = useCallback(async () => {
      if (!firestore) return;
      setIsLoading(true);

      const templatesQuery = query(collection(firestore, 'email_templates'), orderBy('name'));
      
      try {
        const querySnapshot = await getDocs(templatesQuery);
        const existingTemplates = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as EmailTemplate));
        
        // Identify missing templates
        const missingTemplates = defaultEmailTemplates.filter(dt => !existingTemplates.some(et => et.id === dt.id));
        
        if (missingTemplates.length > 0) {
            const batch = writeBatch(firestore);
            missingTemplates.forEach((templateData) => {
                const docRef = doc(firestore, "email_templates", templateData.id);
                batch.set(docRef, templateData);
            });
            
            await batch.commit();
            
            // Combine existing and new, then sort
            const allTemplates = [...existingTemplates, ...missingTemplates].sort((a, b) => a.name.localeCompare(b.name));
            setEmailTemplates(allTemplates);
            
            showNotification({
                type: 'info',
                title: 'Plantillas Actualizadas',
                message: `Se han añadido ${missingTemplates.length} nuevas plantillas.`,
            });
        } else {
            setEmailTemplates(existingTemplates);
        }
      } catch(error) {
        errorEmitter.emit('permission-error', new FirestorePermissionError({
            path: 'email_templates',
            operation: 'list',
        }));
      } finally {
        setIsLoading(false);
      }
    }, [firestore, showNotification]);

    useEffect(() => {
        if(user) {
            fetchTemplates();
        } else if (!user) {
            setIsLoading(false);
        }
    }, [user, fetchTemplates]);


    const handleStatusChange = async (template: EmailTemplate) => {
        if (!firestore) return;
        const docRef = doc(firestore, 'email_templates', template.id);
        const newStatus = template.status === 'active' ? 'inactive' : 'active';
        
        try {
            await updateDoc(docRef, { status: newStatus });
             setEmailTemplates(prev => prev!.map(t => t.id === template.id ? { ...t, status: newStatus } : t));
            showNotification({
                type: 'success',
                title: 'Estado Actualizado',
                message: `La plantilla "${template.name}" ahora está ${newStatus === 'active' ? 'activa' : 'inactiva'}.`,
            });
        } catch (error) {
             errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'update',
                requestResourceData: { status: newStatus }
            }));
        }
    };
    
    return (
        <div className="space-y-6">
            <AdminBreadcrumb items={[{ label: 'Notificaciones' }]} />
            
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Notificaciones</h1>
                    <p className="text-muted-foreground">Gestiona las plantillas de correo electrónico de tu tienda.</p>
                </div>
            </div>
            <Card>
                <CardHeader>
                    <CardTitle>Plantillas de Correo Electrónico</CardTitle>
                    <CardDescription>
                        Personaliza los correos electrónicos que se envían a tus clientes.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Plantilla</TableHead>
                                <TableHead>Descripción</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead className="text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 4 }).map((_, i) => (
                                    <TableRow key={i}>
                                        <TableCell><Skeleton className="h-5 w-40" /></TableCell>
                                        <TableCell><Skeleton className="h-5 w-64" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-20 rounded-full" /></TableCell>
                                        <TableCell className="text-right"><Skeleton className="h-8 w-24" /></TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                emailTemplates?.map((template) => (
                                    <TableRow key={template.id}>
                                        <TableCell className="font-medium">{template.name}</TableCell>
                                        <TableCell className="text-muted-foreground">{template.description || 'N/A'}</TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-2">
                                                <Switch
                                                    id={`status-${template.id}`}
                                                    checked={template.status === 'active'}
                                                    onCheckedChange={() => handleStatusChange(template)}
                                                />
                                                <Badge variant={template.status === 'active' ? 'default' : 'secondary'} className={template.status === 'active' ? 'bg-green-100 text-green-800' : ''}>
                                                    {template.status === 'active' ? 'Activa' : 'Inactiva'}
                                                </Badge>
                                            </div>
                                        </TableCell>
                                        <TableCell className="text-right">
                                            <Button variant="outline" size="sm" asChild>
                                                <Link href={`/admin/notificaciones/${template.id}`}>
                                                   <Edit className="mr-2 h-4 w-4" />
                                                   Editar
                                                </Link>
                                            </Button>
                                        </TableCell>
                                    </TableRow>
                                ))
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>
        </div>
    );
}

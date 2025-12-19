
'use client';

import React, { useState, useMemo, useCallback, useEffect } from 'react';
import Link from 'next/link';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@/components/ui/card";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import { PlusCircle, Search, Trash2, Edit, AlertTriangle, TicketPercent, Home, Package } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useFirestore, FirestorePermissionError, useUser } from "@/firebase";
import { collection, deleteDoc, doc, query, orderBy, updateDoc, getDocs } from "firebase/firestore";
import { useNotification } from '@/context/notification-context';
import { Empty } from "@/components/ui/empty";
import { useDebounce } from "use-debounce";
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import type { Promotion } from '@/types';
import { cn, dateFormat, formatCurrency } from '@/lib/utils';
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';
import { Switch } from '@/components/ui/switch';
import Image from 'next/image';

export default function PromotionsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const { showNotification } = useNotification();
    const [promotionsData, setPromotionsData] = useState<Promotion[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);

     const fetchPromotions = useCallback(async () => {
        if (!firestore) return;
        setIsLoading(true);
        try {
            const promotionsQuery = query(collection(firestore, 'promotions'), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(promotionsQuery);
            const promos = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Promotion));
            setPromotionsData(promos);
        } catch (error) {
            console.error("Error fetching promotions: ", error);
        } finally {
            setIsLoading(false);
        }
    }, [firestore]);

    useEffect(() => {
        if(user) {
            fetchPromotions();
        }
    }, [user, fetchPromotions]);


    const filteredPromotions = useMemo(() => {
        if (!promotionsData) return [];
        return promotionsData.filter(promo =>
            (promo.name || '').toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
            (promo.code || '').toLowerCase().includes(debouncedSearchQuery.toLowerCase()) ||
            (promo.description && promo.description.toLowerCase().includes(debouncedSearchQuery.toLowerCase()))
        );
    }, [promotionsData, debouncedSearchQuery]);

    const getStatus = (promo: Promotion): { text: 'Activo' | 'Inactivo' | 'Expirado', variant: 'default' | 'secondary' | 'destructive' } => {
        const now = new Date();
        const endDate = promo.endDate?.toDate();
        if (promo.status === 'inactive') {
            return { text: 'Inactivo', variant: 'secondary' };
        }
        if (endDate && endDate < now) {
            return { text: 'Expirado', variant: 'destructive' };
        }
        return { text: 'Activo', variant: 'default' };
    }

    const handleStatusChange = useCallback(async (promotion: Promotion) => {
        if (!firestore) return;
        const docRef = doc(firestore, 'promotions', promotion.id);
        const newStatus = promotion.status === 'active' ? 'inactive' : 'active';
        try {
            await updateDoc(docRef, { status: newStatus });
            setPromotionsData(prev => prev!.map(p => p.id === promotion.id ? { ...p, status: newStatus } : p));
            showNotification({
                type: 'success',
                title: `Promoción ${newStatus === 'active' ? 'Activada' : 'Desactivada'}`,
                message: `La promoción "${promotion.name}" ahora está ${newStatus === 'active' ? 'activa' : 'inactiva'}.`,
            });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'update',
                requestResourceData: { status: newStatus }
            }));
        }
    }, [firestore, showNotification]);

    const handleDelete = async () => {
        if (!firestore || !itemToDelete) return;
        const docRef = doc(firestore, 'promotions', itemToDelete);

        deleteDoc(docRef)
            .then(() => {
                setPromotionsData(prev => prev.filter(p => p.id !== itemToDelete));
                 showNotification({
                    type: 'success',
                    title: 'Promoción Eliminada',
                    message: 'La promoción se ha eliminado correctamente.',
                });
            })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'delete',
                }));
            })
            .finally(() => {
                setItemToDelete(null);
            });
    };

    return (
        <AlertDialog open={!!itemToDelete} onOpenChange={(isOpen) => !isOpen && setItemToDelete(null)}>
            <div className="space-y-6">
                <AdminBreadcrumb items={[{ label: 'Promociones' }]} />
                <div className="flex items-center justify-between">
                    <div>
                        <h1 className="text-2xl font-bold tracking-tight">Promociones</h1>
                        <p className="text-muted-foreground">Crea y gestiona cupones y descuentos.</p>
                    </div>
                     <div className="ml-auto flex items-center gap-2">
                        <Button asChild>
                            <Link href="/admin/promociones/create">
                                <PlusCircle className="mr-2 h-4 w-4" />
                                Crear Promoción
                            </Link>
                        </Button>
                    </div>
                </div>
                <Card>
                    <CardHeader>
                        <CardTitle>Listado de Promociones</CardTitle>
                        <CardDescription>
                            Lista de todos los descuentos y cupones activos, inactivos y expirados.
                        </CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="flex items-center justify-between mb-4">
                            <div className="relative flex-1 md:grow-0">
                                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                <Input
                                    type="search"
                                    placeholder="Buscar por nombre, código..."
                                    value={searchQuery}
                                    onChange={(e) => setSearchQuery(e.target.value)}
                                    className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[336px]"
                                />
                            </div>
                        </div>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead className="w-[80px]">Imagen</TableHead>
                                    <TableHead>Nombre</TableHead>
                                    <TableHead>Código</TableHead>
                                    <TableHead>Descuento</TableHead>
                                    <TableHead>Estado</TableHead>
                                    <TableHead>Publicar</TableHead>
                                    <TableHead>Vencimiento</TableHead>
                                    <TableHead className="text-right">Acciones</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {isLoading ? (
                                    Array.from({ length: 5 }).map((_, index) => (
                                        <TableRow key={index}>
                                            <TableCell><Skeleton className="h-10 w-10 rounded-md" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-32" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-20" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                            <TableCell><Skeleton className="h-6 w-12 rounded-full" /></TableCell>
                                            <TableCell><Skeleton className="h-4 w-24" /></TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <Skeleton className="h-8 w-20 inline-block" />
                                                <Skeleton className="h-8 w-24 inline-block" />
                                            </TableCell>
                                        </TableRow>
                                    ))
                                ) : filteredPromotions.length > 0 ? (
                                    filteredPromotions.map((promo) => {
                                        const status = getStatus(promo);
                                        return (
                                            <TableRow key={promo.id}>
                                                <TableCell>
                                                    <Link href={`/admin/promociones/${promo.id}`}>
                                                        <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                                                            {promo.imageUrl ? (
                                                                <Image src={promo.imageUrl} alt={promo.name} width={40} height={40} className="object-contain" />
                                                            ) : (
                                                                <TicketPercent className="h-5 w-5 text-muted-foreground" />
                                                            )}
                                                        </div>
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="font-medium">
                                                    <Link href={`/admin/promociones/${promo.id}`} className="hover:underline">
                                                        {promo.name}
                                                    </Link>
                                                </TableCell>
                                                <TableCell className="font-mono text-xs">{promo.code || 'N/A'}</TableCell>
                                                <TableCell>
                                                    {promo.discountType === 'percentage'
                                                        ? `${promo.discountValue}%`
                                                        : formatCurrency(promo.discountValue)}
                                                </TableCell>
                                                <TableCell>
                                                    <Badge variant={status.variant} className={cn(status.text === 'Activo' && 'bg-green-100 text-green-800')}>{status.text}</Badge>
                                                </TableCell>
                                                <TableCell>
                                                     <Switch
                                                        checked={promo.status === 'active'}
                                                        onCheckedChange={() => handleStatusChange(promo)}
                                                        disabled={status.text === 'Expirado'}
                                                        aria-label="Publicar promoción"
                                                    />
                                                </TableCell>
                                                <TableCell>{dateFormat(promo.endDate)}</TableCell>
                                                <TableCell className="text-right space-x-2">
                                                    <AlertDialogTrigger asChild>
                                                        <Button variant="destructive" size="sm" onClick={() => setItemToDelete(promo.id)}>
                                                            <Trash2 className="mr-2 h-4 w-4" />
                                                            Eliminar
                                                        </Button>
                                                    </AlertDialogTrigger>
                                                </TableCell>
                                            </TableRow>
                                        )
                                    })
                                ) : (
                                    <TableRow>
                                        <TableCell colSpan={8} className="py-10">
                                            <Empty
                                                title="No se encontraron promociones"
                                                description="Parece que aún no has creado ninguna promoción."
                                                icon={<TicketPercent className="h-16 w-16" strokeWidth={1} />}
                                                action={<Button asChild><Link href="/admin/promociones/create">Crear Promoción</Link></Button>}
                                            />
                                        </TableCell>
                                    </TableRow>
                                )}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
                <AlertDialogContent>
                    <AlertDialogHeader className="flex flex-row items-center gap-4">
                        <div className="rounded-full bg-destructive/10 p-3">
                            <AlertTriangle className="h-6 w-6 text-destructive" />
                        </div>
                        <div className="space-y-1">
                            <AlertDialogTitle>Eliminar Promoción</AlertDialogTitle>
                            <AlertDialogDescription>
                                ¿Estás seguro de que quieres eliminar esta promoción? Esta acción no se puede deshacer.
                            </AlertDialogDescription>
                        </div>
                    </AlertDialogHeader>
                    <AlertDialogFooter>
                        <AlertDialogCancel onClick={() => setItemToDelete(null)}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={handleDelete}>
                            Confirmar
                        </AlertDialogAction>
                    </AlertDialogFooter>
                </AlertDialogContent>
            </div>
        </AlertDialog>
    );
}

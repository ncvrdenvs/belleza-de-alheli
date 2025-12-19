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
  CardFooter,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { PlusCircle, Search, Trash2, Edit, User, ChevronLeft, ChevronRight, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { useFirestore, FirestorePermissionError, useUser } from "@/firebase";
import { collection, deleteDoc, doc, query, orderBy, getDocs, updateDoc, Timestamp } from "firebase/firestore";
import { useNotification } from '@/context/notification-context';
import { Empty } from "@/components/ui/empty";
import { useDebounce } from "use-debounce";
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Client } from '@/types';
import { dateFormat } from '@/lib/utils';
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';
import { PaginationControl } from '@/components/ui/pagination-control';

export default function UsersPage() {
    const firestore = useFirestore();
    const { user: authUser, isUserLoading: isAuthLoading } = useUser();

    const [usersData, setUsersData] = useState<Client[]>([]);
    const [areUsersLoading, setAreUsersLoading] = useState(true);

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
    const { showNotification } = useNotification();

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [itemToDelete, setItemToDelete] = useState<string | null>(null);
    
    const isLoading = isAuthLoading || areUsersLoading;

    useEffect(() => {
      const fetchUsers = async () => {
        if (!firestore || !authUser) return;
        setAreUsersLoading(true);
        try {
            const usersQuery = query(collection(firestore, 'users'), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(usersQuery);
            const users = querySnapshot.docs
                .map(doc => ({ id: doc.id, ...doc.data() } as Client))
                .filter(user => !user.isDeleted); // Filtrar usuarios eliminados
            setUsersData(users);
        } catch(error) {
            console.error("Error fetching users:", error);
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: 'users',
                operation: 'list',
            }));
        } finally {
            setAreUsersLoading(false);
        }
      }
      fetchUsers();
    }, [firestore, authUser]);

    const filteredUsers = useMemo(() => {
        if (!usersData) return [];

        const lowercasedQuery = debouncedSearchQuery.toLowerCase();
        if (!lowercasedQuery) return usersData;
        
        return usersData.filter(user =>
            (user.name && user.name.toLowerCase().includes(lowercasedQuery)) ||
            (user.email && user.email.toLowerCase().includes(lowercasedQuery))
        );
    }, [usersData, debouncedSearchQuery]);

    const paginatedUsers = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredUsers.slice(startIndex, endIndex);
    }, [filteredUsers, currentPage, itemsPerPage]);

    const totalPages = useMemo(() => {
        if (!filteredUsers) return 0;
        return Math.ceil(filteredUsers.length / itemsPerPage);
    }, [filteredUsers, itemsPerPage]);

    const handleDelete = useCallback(async () => {
        if (!firestore || !itemToDelete) return;
        const docRef = doc(firestore, 'users', itemToDelete);

        updateDoc(docRef, {
            isDeleted: true,
            deletedAt: Timestamp.now(),
            status: 'deleted'
        })
            .then(() => {
                showNotification({
                    type: 'success',
                    title: 'Cliente Eliminado',
                    message: 'El cliente se ha marcado como eliminado correctamente.',
                });
                // Actualizar la lista localmente removiendo el usuario eliminado
                setUsersData(prev => prev!.filter(u => u.id !== itemToDelete));
            })
            .catch(error => {
                console.error('Error al eliminar cliente:', error);
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: docRef.path,
                    operation: 'update',
                }));
            })
            .finally(() => {
                setItemToDelete(null);
            });
    }, [firestore, itemToDelete, showNotification]);
    
    const handlePageChange = useCallback((page: number) => {
        if (page > 0 && page <= totalPages) {
            setCurrentPage(page);
        }
    }, [totalPages]);

    const handleItemsPerPageChange = useCallback((value: string) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1);
    }, []);

    const startRange = filteredUsers.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
    const endRange = Math.min(currentPage * itemsPerPage, filteredUsers.length);

    return (
        <AlertDialog open={!!itemToDelete} onOpenChange={(isOpen) => !isOpen && setItemToDelete(null)}>
            <div className="space-y-4">
                <AdminBreadcrumb items={[{ label: 'Clientes' }]} />
                
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl">Clientes</h1>
                    <div className="ml-auto flex items-center gap-2">
                    <Button asChild size="sm" className="h-8 gap-1">
                        <Link href="/admin/clientes/crear">
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                                Crear Cliente
                            </span>
                        </Link>
                    </Button>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Lista de Clientes</CardTitle>
                    <CardDescription>
                        Gestiona los clientes de tu tienda.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-4">
                    <div className="relative flex-1 md:grow-0">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar por nombre o email..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full rounded-lg bg-background pl-8 md:w-[200px] lg:w-[336px]"
                        />
                    </div>
                  </div>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead className="w-[80px]">N°</TableHead>
                                <TableHead>Cliente</TableHead>
                                <TableHead>Email</TableHead>
                                <TableHead>Fecha de Registro</TableHead>
                                <TableHead className="w-[220px] text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                       <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, index) => (
                                    <TableRow key={index}>
                                        <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                                        <TableCell>
                                            <div className="flex items-center gap-3">
                                                <Skeleton className="h-10 w-10 rounded-full" />
                                                <Skeleton className="h-4 w-[200px]" />
                                            </div>
                                        </TableCell>
                                        <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[150px]" /></TableCell>
                                        <TableCell className="text-right space-x-2">
                                            
                                            <Skeleton className="h-8 w-24 inline-block" />
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : paginatedUsers.length > 0 ? (
                                paginatedUsers.map((user, index) => (
                                <TableRow key={user.id}>
                                    <TableCell className="font-medium">{startRange + index}</TableCell>
                                    <TableCell>
                                        <Link href={`/admin/clientes/${user.id}`} className="flex items-center gap-3 group">
                                            <Avatar>
                                                <AvatarImage src={user.photoURL || ''} alt={user.name} />
                                                <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                                            </Avatar>
                                            <span className="font-medium group-hover:underline">
                                                {user.name}
                                            </span>
                                        </Link>
                                    </TableCell>
                                    <TableCell>{user.email}</TableCell>
                                    <TableCell>
                                        {dateFormat(user.createdAt)}
                                    </TableCell>
                                    <TableCell className="text-right space-x-2">
                                       {user.email !== 'soportebellezaalheli@gmail.com' && (
                                           <AlertDialogTrigger asChild>
                                                <Button variant="destructive" size="sm" onClick={() => setItemToDelete(user.id)}>
                                                    <Trash2 className="mr-2 h-4 w-4" />
                                                    Eliminar
                                                </Button>
                                            </AlertDialogTrigger>
                                       )}
                                    </TableCell>
                                </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10">
                                         <Empty
                                            title="No se encontraron clientes"
                                            description="Parece que aún no has creado ningún cliente o la búsqueda no arrojó resultados."
                                            icon={<User className="h-16 w-16" strokeWidth={1} />}
                                            action={<Button asChild><Link href="/admin/clientes/crear">Crear Cliente</Link></Button>}
                                        />
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t p-4">
                     <div className="text-sm text-muted-foreground order-2 sm:order-1">
                        {filteredUsers.length > 0 ? `Mostrando del ${startRange} al ${endRange} de ${filteredUsers.length} resultados` : 'No se encontraron resultados'}
                    </div>
                    <div className="flex flex-col sm:flex-row items-center gap-4 order-1 sm:order-2 w-full sm:w-auto">
                       {totalPages > 1 && (
                         <PaginationControl
                           currentPage={currentPage}
                           totalPages={totalPages}
                           onPageChange={handlePageChange}
                           className="order-2 sm:order-1"
                         />
                       )}
                       <div className="flex items-center gap-2 order-1 sm:order-2">
                           <p className="text-sm text-muted-foreground whitespace-nowrap">Filas por página</p>
                            <Select value={String(itemsPerPage)} onValueChange={handleItemsPerPageChange}>
                                <SelectTrigger className="w-[70px] h-8">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    {[10, 20, 30, 40, 50].map(size => (
                                        <SelectItem key={size} value={String(size)}>{size}</SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                       </div>
                    </div>
                </CardFooter>
            </Card>

             <AlertDialogContent>
                <AlertDialogHeader className="flex flex-row items-center gap-4">
                    <div className="rounded-full bg-destructive/10 p-3">
                        <AlertTriangle className="h-6 w-6 text-destructive" />
                    </div>
                    <div className="space-y-1">
                        <AlertDialogTitle>¿Desea eliminar este usuario?</AlertDialogTitle>
                        <AlertDialogDescription>
                            Esta acción marcará al usuario como eliminado. Sus datos se conservarán en el sistema pero no tendrá acceso a la aplicación.
                        </AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                <AlertDialogFooter>
                    <AlertDialogCancel onClick={() => setItemToDelete(null)}>Cancelar</AlertDialogCancel>
                    <AlertDialogAction 
                        className="bg-destructive hover:bg-destructive/90"
                        onClick={handleDelete}>
                        Eliminar Usuario
                    </AlertDialogAction>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

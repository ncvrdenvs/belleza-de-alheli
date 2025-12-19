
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
import { AdminBreadcrumb } from '@/components/common/admin-breadcrumb';
import { PlusCircle, Search, Trash2, Edit, Home, ChevronLeft, ChevronRight, Tag, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useFirestore, FirestorePermissionError, useUser } from "@/firebase";
import { collection, deleteDoc, doc, query, orderBy, updateDoc, getDocs, where } from "firebase/firestore";
import { useNotification } from '@/context/notification-context';
import { Empty } from "@/components/ui/empty";
import { useDebounce } from "use-debounce";
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { Switch } from '@/components/ui/switch';
import { cn } from '@/lib/utils';
import type { Brand, ProductData } from '@/types';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { PaginationControl } from '@/components/ui/pagination-control';

export default function BrandsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [brandsData, setBrandsData] = useState<Brand[]>([]);
    const [productsData, setProductsData] = useState<ProductData[]>([]);
    const [isLoading, setIsLoading] = useState(true);

    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
    const { showNotification } = useNotification();

    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [itemToDelete, setItemToDelete] = useState<Brand | null>(null);

    const fetchBrandAndProductData = useCallback(async () => {
        if (!firestore) return;
        setIsLoading(true);

        const brandsQuery = query(collection(firestore, 'brands'), orderBy('name', 'asc'));
        const productsQuery = query(collection(firestore, 'products'));

        try {
            const [brandsSnapshot, productsSnapshot] = await Promise.all([
                getDocs(brandsQuery).catch(err => {
                    errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'brands', operation: 'list' }));
                    throw err;
                }),
                getDocs(productsQuery).catch(err => {
                    errorEmitter.emit('permission-error', new FirestorePermissionError({ path: 'products', operation: 'list' }));
                    throw err;
                })
            ]);

            const brands = brandsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Brand));
            setBrandsData(brands);
            
            const products = productsSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProductData));
            setProductsData(products);

        } catch (error) {
            console.error("Error fetching data: ", error);
        } finally {
            setIsLoading(false);
        }
    }, [firestore]);

    useEffect(() => {
        if(user && firestore) {
            fetchBrandAndProductData();
        }
    }, [user, firestore, fetchBrandAndProductData]);

    const usedBrandIds = useMemo(() => {
        return new Set(productsData.map(product => product.brandId));
    }, [productsData]);


    const filteredBrands = useMemo(() => {
        if (!brandsData) return [];
        const lowercasedQuery = debouncedSearchQuery.toLowerCase();
        return brandsData.filter(brand =>
            brand.name.toLowerCase().includes(lowercasedQuery)
        );
    }, [brandsData, debouncedSearchQuery]);

    const paginatedBrands = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredBrands.slice(startIndex, endIndex);
    }, [filteredBrands, currentPage, itemsPerPage]);

    const totalPages = useMemo(() => {
        if (!filteredBrands) return 0;
        return Math.ceil(filteredBrands.length / itemsPerPage);
    }, [filteredBrands, itemsPerPage]);

    const handleDelete = async () => {
        if (!firestore || !itemToDelete) return;
        const docRef = doc(firestore, 'brands', itemToDelete.id);

        try {
            await deleteDoc(docRef);
            showNotification({
                type: 'success',
                title: 'Marca Eliminada',
                message: 'La marca se ha eliminado correctamente.',
            });
            setBrandsData(prev => prev!.filter(b => b.id !== itemToDelete.id));
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'delete',
            }));
        } finally {
            setItemToDelete(null);
        }
    };

    const handlePublishToggle = useCallback(async (brand: Brand) => {
        if (!firestore) return;
        const docRef = doc(firestore, 'brands', brand.id);
        const newStatus = brand.estado === 'Activo' ? 'Inactivo' : 'Activo';
        try {
            await updateDoc(docRef, { estado: newStatus });
            setBrandsData(prev => prev!.map(b => b.id === brand.id ? { ...b, estado: newStatus } : b));
            showNotification({
                type: 'success',
                title: `Marca ${newStatus === 'Activo' ? 'Publicada' : 'Ocultada'}`,
                message: `La marca "${brand.name}" ahora está ${newStatus.toLowerCase()}.`,
            });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'update',
                requestResourceData: { estado: newStatus }
            }));
        }
    }, [firestore, showNotification, setBrandsData]);
    
    const handlePageChange = useCallback((page: number) => {
        if (page > 0 && page <= totalPages) {
            setCurrentPage(page);
        }
    }, [totalPages]);

    const handleItemsPerPageChange = useCallback((value: string) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1); // Reset to first page
    }, []);

    const startRange = filteredBrands.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
    const endRange = Math.min(currentPage * itemsPerPage, filteredBrands.length);

    return (
        <AlertDialog open={!!itemToDelete} onOpenChange={(isOpen) => {
            if (!isOpen) {
                setItemToDelete(null);
            }
        }}>
            <div className="space-y-4">
                <AdminBreadcrumb 
                    items={[{ label: 'Marcas de productos' }]} 
                />
                
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl">Marcas</h1>
                    <div className="ml-auto flex items-center gap-2">
                    <Button asChild size="sm" className="h-8 gap-1">
                        <Link href="/admin/brands/create">
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                                Crear Marca
                            </span>
                        </Link>
                    </Button>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Lista de marcas</CardTitle>
                    <CardDescription>
                        Gestiona las marcas de productos de tu tienda.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-4">
                    <div className="relative flex-1 md:grow-0">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar marcas..."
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
                                <TableHead>Nombre</TableHead>
                                <TableHead>Estado</TableHead>
                                <TableHead>Publicar</TableHead>
                                <TableHead className="w-[220px] text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, index) => (
                                    <TableRow key={index}>
                                        <TableCell><Skeleton className="h-4 w-[30px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-16 rounded-full" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-12 rounded-full" /></TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Skeleton className="h-8 w-20 inline-block" />
                                            <Skeleton className="h-8 w-24 inline-block" />
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : paginatedBrands.length > 0 ? (
                                paginatedBrands.map((brand, index) => {
                                    const isBrandInUse = usedBrandIds.has(brand.id);
                                    return (
                                        <TableRow key={brand.id}>
                                            <TableCell className="font-medium">{startRange + index}</TableCell>
                                            <TableCell className="font-medium">
                                                <Link href={`/admin/brands/${brand.id}`} className="hover:underline">
                                                    {brand.name}
                                                </Link>
                                            </TableCell>
                                            <TableCell>
                                            <Badge variant={brand.estado === 'Activo' ? 'default' : 'destructive'} 
                                                className={cn(brand.estado === 'Activo' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800')}>
                                                {brand.estado}
                                            </Badge>
                                            </TableCell>
                                            <TableCell>
                                                <Switch
                                                    checked={brand.estado === 'Activo'}
                                                    onCheckedChange={() => handlePublishToggle(brand)}
                                                    aria-label="Publicar marca"
                                                />
                                            </TableCell>
                                            <TableCell className="text-right space-x-2">
                                                <TooltipProvider>
                                                    <Tooltip>
                                                        <TooltipTrigger asChild>
                                                            <div className="inline-block"> 
                                                                <AlertDialogTrigger asChild>
                                                                    <Button variant="destructive" size="sm" onClick={() => setItemToDelete(brand)} disabled={isBrandInUse}>
                                                                        <Trash2 className="mr-2 h-4 w-4" />
                                                                        Eliminar
                                                                    </Button>
                                                                </AlertDialogTrigger>
                                                            </div>
                                                        </TooltipTrigger>
                                                        {isBrandInUse && (
                                                            <TooltipContent>
                                                                <p>Esta marca no se puede eliminar porque está asociada a uno o más productos.</p>
                                                            </TooltipContent>
                                                        )}
                                                    </Tooltip>
                                                </TooltipProvider>
                                            </TableCell>
                                        </TableRow>
                                    )
                                })
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={5} className="py-10">
                                         <Empty
                                            title="No se encontraron marcas"
                                            description="Parece que aún no has creado ninguna marca. ¡Empieza creando una!"
                                            icon={<Tag className="h-16 w-16" strokeWidth={1} />}
                                            action={<Button asChild><Link href="/admin/brands/create">Crear Marca</Link></Button>}
                                        />
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t p-4">
                     <div className="text-sm text-muted-foreground order-2 sm:order-1">
                        {filteredBrands.length > 0 ? `Mostrando del ${startRange} al ${endRange} de ${filteredBrands.length} resultados` : 'No se encontraron resultados'}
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
                         <AlertDialogTitle>
                            Eliminar Marca
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                           ¿Estás seguro de que quieres eliminar la marca "{itemToDelete?.name}"? Esta acción no se puede deshacer.
                        </AlertDialogDescription>
                    </div>
                </AlertDialogHeader>
                 <AlertDialogFooter>
                    <>
                        <AlertDialogCancel onClick={() => setItemToDelete(null)}>Cancelar</AlertDialogCancel>
                        <AlertDialogAction 
                            className="bg-destructive hover:bg-destructive/90"
                            onClick={handleDelete}>
                            Confirmar
                        </AlertDialogAction>
                    </>
                </AlertDialogFooter>
            </AlertDialogContent>
        </AlertDialog>
    );
}

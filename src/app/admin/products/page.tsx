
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
import { PlusCircle, Search, Trash2, Edit, Home, ChevronLeft, ChevronRight, Package, AlertTriangle } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { useFirestore, FirestorePermissionError, useUser } from "@/firebase";
import { collection, deleteDoc, doc, query, orderBy, updateDoc, getDocs } from "firebase/firestore";
import { useNotification } from '@/context/notification-context';
import { Empty } from "@/components/ui/empty";
import { useDebounce } from "use-debounce";
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { Switch } from '@/components/ui/switch';
import type { ProductData } from '@/types';
import { cn, formatCurrency } from '@/lib/utils';
import Image from 'next/image';
import { PaginationControl } from '@/components/ui/pagination-control';

export default function ProductsPage() {
    const firestore = useFirestore();
    const { user } = useUser();
    const [productsData, setProductsData] = useState<ProductData[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState("");
    const [debouncedSearchQuery] = useDebounce(searchQuery, 300);
    const { showNotification } = useNotification();
    const [currentPage, setCurrentPage] = useState(1);
    const [itemsPerPage, setItemsPerPage] = useState(10);
    const [itemToDelete, setItemToDelete] = useState<ProductData | null>(null);

    const fetchProductData = useCallback(async () => {
        if (!firestore || !user) return;
        setIsLoading(true);
        try {
            const productsQuery = query(collection(firestore, 'products'), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(productsQuery);
            const products = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProductData));
            setProductsData(products);
        } catch (error) {
            console.error("Error fetching products: ", error);
        } finally {
            setIsLoading(false);
        }
    }, [firestore, user]);

    useEffect(() => {
        if(user) {
            fetchProductData();
        }
    }, [user, fetchProductData]);

    const filteredProducts = useMemo(() => {
        if (!productsData) return [];
        const lowercasedQuery = debouncedSearchQuery.toLowerCase();
        return productsData.filter(product =>
            product.name.toLowerCase().includes(lowercasedQuery) ||
            product.model.toLowerCase().includes(lowercasedQuery) ||
            (product.brandName && product.brandName.toLowerCase().includes(lowercasedQuery))
        );
    }, [productsData, debouncedSearchQuery]);

    const paginatedProducts = useMemo(() => {
        const startIndex = (currentPage - 1) * itemsPerPage;
        const endIndex = startIndex + itemsPerPage;
        return filteredProducts.slice(startIndex, endIndex);
    }, [filteredProducts, currentPage, itemsPerPage]);

    const totalPages = useMemo(() => {
        if (!filteredProducts) return 0;
        return Math.ceil(filteredProducts.length / itemsPerPage);
    }, [filteredProducts, itemsPerPage]);

    const handleDelete = async () => {
        if (!firestore || !itemToDelete) return;
        const docRef = doc(firestore, 'products', itemToDelete.id);

        try {
            await deleteDoc(docRef);
            showNotification({
                type: 'success',
                title: 'Producto Eliminado',
                message: 'El producto se ha eliminado correctamente.',
            });
            setProductsData(prev => prev!.filter(p => p.id !== itemToDelete.id));
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'delete',
            }));
        } finally {
            setItemToDelete(null);
        }
    };
    
    const handlePublishToggle = useCallback(async (product: ProductData) => {
        if (!firestore) return;
        const docRef = doc(firestore, 'products', product.id);
        const newStatus = !product.enabled;
        try {
            await updateDoc(docRef, { enabled: newStatus });
            setProductsData(prev => prev!.map(p => p.id === product.id ? { ...p, enabled: newStatus } : p));
            showNotification({
                type: 'success',
                title: `Producto ${newStatus ? 'Publicado' : 'Ocultado'}`,
                message: `El producto "${product.name}" ahora está ${newStatus ? 'visible' : 'oculto'}.`,
            });
        } catch (error) {
            errorEmitter.emit('permission-error', new FirestorePermissionError({
                path: docRef.path,
                operation: 'update',
                requestResourceData: { enabled: newStatus }
            }));
        }
    }, [firestore, showNotification]);
    
    const handlePageChange = (page: number) => {
        if (page > 0 && page <= totalPages) {
            setCurrentPage(page);
        }
    };

    const handleItemsPerPageChange = (value: string) => {
        setItemsPerPage(Number(value));
        setCurrentPage(1); // Reset to first page
    };

    const startRange = filteredProducts.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0;
    const endRange = Math.min(currentPage * itemsPerPage, filteredProducts.length);

    return (
        <AlertDialog open={!!itemToDelete} onOpenChange={(isOpen) => !isOpen && setItemToDelete(null)}>
            <div className="space-y-4">
                <AdminBreadcrumb 
                    items={[{ label: 'Productos' }]} 
                />
                
                <div className="flex items-center">
                    <h1 className="text-lg font-semibold md:text-2xl">Productos</h1>
                    <div className="ml-auto flex items-center gap-2">
                    <Button asChild size="sm" className="h-8 gap-1">
                        <Link href="/admin/products/create">
                            <PlusCircle className="h-3.5 w-3.5" />
                            <span className="sr-only sm:not-sr-only sm:whitespace-nowrap">
                                Crear Producto
                            </span>
                        </Link>
                    </Button>
                    </div>
                </div>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Lista de productos</CardTitle>
                    <CardDescription>
                        Gestiona los productos de tu tienda.
                    </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="flex items-center justify-between mb-4">
                    <div className="relative flex-1 md:grow-0">
                        <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                        <Input
                            type="search"
                            placeholder="Buscar productos..."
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
                                <TableHead>Marca</TableHead>
                                <TableHead>Precio</TableHead>
                                <TableHead>Stock</TableHead>
                                <TableHead>Publicado</TableHead>
                                <TableHead className="w-[100px] text-right">Acciones</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {isLoading ? (
                                Array.from({ length: 5 }).map((_, index) => (
                                    <TableRow key={index}>
                                        <TableCell><Skeleton className="h-10 w-10 rounded-md" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[250px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[100px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[80px]" /></TableCell>
                                        <TableCell><Skeleton className="h-4 w-[50px]" /></TableCell>
                                        <TableCell><Skeleton className="h-6 w-12 rounded-full" /></TableCell>
                                        <TableCell className="text-right space-x-2">
                                            <Skeleton className="h-8 w-8 inline-block" />
                                            <Skeleton className="h-8 w-8 inline-block" />
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : paginatedProducts.length > 0 ? (
                                paginatedProducts.map((product) => (
                                    <TableRow key={product.id}>
                                        <TableCell>
                                             <Link href={`/admin/products/editar/${product.id}`}>
                                                <div className="h-10 w-10 rounded-md bg-muted flex items-center justify-center overflow-hidden">
                                                    {product.imagePreview ? (
                                                        <Image src={product.imagePreview} alt={product.name} width={40} height={40} className="object-cover" />
                                                    ) : (
                                                        <Package className="h-5 w-5 text-muted-foreground" />
                                                    )}
                                                </div>
                                            </Link>
                                        </TableCell>
                                        <TableCell className="font-medium">
                                            <Link href={`/admin/products/editar/${product.id}`} className="hover:underline">
                                                {product.name}
                                            </Link>
                                             <p className="text-xs text-muted-foreground">{product.model}</p>
                                        </TableCell>
                                         <TableCell>{product.brandName}</TableCell>
                                        <TableCell>{formatCurrency(product.value)}</TableCell>
                                        <TableCell>
                                            <Badge variant={product.stock > (product.minStock || 10) ? 'outline' : 'destructive'}>{product.stock}</Badge>
                                        </TableCell>
                                        <TableCell>
                                            <Switch
                                                checked={product.enabled}
                                                onCheckedChange={() => handlePublishToggle(product)}
                                                aria-label="Publicar producto"
                                            />
                                        </TableCell>
                                        <TableCell className="text-right space-x-0">
                                            <Button variant="ghost" size="icon" asChild>
                                                 <Link href={`/admin/products/editar/${product.id}`}>
                                                    <Edit className="h-4 w-4" />
                                                </Link>
                                            </Button>
                                            <AlertDialogTrigger asChild>
                                                <Button variant="ghost" size="icon" onClick={() => setItemToDelete(product)}>
                                                    <Trash2 className="h-4 w-4 text-destructive" />
                                                </Button>
                                            </AlertDialogTrigger>
                                        </TableCell>
                                    </TableRow>
                                ))
                            ) : (
                                <TableRow>
                                    <TableCell colSpan={7} className="py-10">
                                         <Empty
                                            title="No se encontraron productos"
                                            description="Parece que aún no has creado ningún producto. ¡Empieza creando uno!"
                                            icon={<Package className="h-16 w-16" strokeWidth={1} />}
                                            action={<Button asChild><Link href="/admin/products/create">Crear Producto</Link></Button>}
                                        />
                                    </TableCell>
                                </TableRow>
                            )}
                        </TableBody>
                    </Table>
                </CardContent>
                 <CardFooter className="flex flex-col sm:flex-row items-center justify-between gap-4 border-t p-4">
                     <div className="text-sm text-muted-foreground order-2 sm:order-1">
                        {filteredProducts.length > 0 ? `Mostrando del ${startRange} al ${endRange} de ${filteredProducts.length} resultados` : 'No se encontraron resultados'}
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
                            Eliminar Producto
                        </AlertDialogTitle>
                        <AlertDialogDescription>
                           ¿Estás seguro de que quieres eliminar el producto "{itemToDelete?.name}"? Esta acción no se puede deshacer.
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

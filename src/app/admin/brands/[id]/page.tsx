
'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase } from '@/firebase';
import { doc, updateDoc } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Save } from 'lucide-react';
import Link from 'next/link';
import { useNotification } from '@/context/notification-context';
import { Skeleton } from '@/components/ui/skeleton';
import { FirestorePermissionError } from '@/firebase';
import { errorEmitter } from '@/firebase/error-emitter';

interface BrandData {
    name: string;
    estado: string;
}

export default function BrandDetailPage() {
    const router = useRouter();
    const { id } = useParams() as { id: string };
    const firestore = useFirestore();
    const { showNotification } = useNotification();

    const brandDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'brands', id);
    }, [firestore, id]);

    const { data: brand, isLoading, error } = useDoc<BrandData>(brandDocRef);

    const [editableBrand, setEditableBrand] = useState<BrandData | null>(null);

    useEffect(() => {
        if (brand) {
            setEditableBrand(brand);
        }
    }, [brand]);
    
    const handleSaveChanges = async () => {
        if (!brandDocRef || !editableBrand) return;

        const dataToUpdate = {
            ...editableBrand,
        };

        updateDoc(brandDocRef, dataToUpdate)
            .then(() => {
                showNotification({
                    type: 'success',
                    title: "Éxito",
                    message: "Marca actualizada correctamente.",
                });
                router.push('/admin/brands');
            })
            .catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: brandDocRef.path,
                    operation: 'update',
                    requestResourceData: dataToUpdate,
                }));
            });
    };

    if (isLoading || !editableBrand) {
        return (
             <div className="space-y-6">
                 <Skeleton className="h-8 w-1/2" />
                <Card>
                    <CardHeader>
                        <Skeleton className="h-6 w-1/3" />
                        <Skeleton className="h-4 w-2/3 mt-1" />
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="space-y-8">
                            <div>
                                <Skeleton className="h-4 w-16 mb-2" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                            <div>
                                <Skeleton className="h-4 w-16 mb-2" />
                                <Skeleton className="h-10 w-full" />
                            </div>
                        </div>
                    </CardContent>
                     <CardFooter className="flex justify-end gap-2">
                        <Skeleton className="h-10 w-24" />
                        <Skeleton className="h-10 w-32" />
                    </CardFooter>
                </Card>
            </div>
        )
    }

    if (error) {
        return <div>Error: {error.message}</div>;
    }

    return (
        <div className="space-y-6">
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                         <BreadcrumbLink asChild>
                            <Link href="/admin">Home</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin/brands">Marcas</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                     <BreadcrumbItem>
                        <BreadcrumbPage>
                            Editar
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl">Editar Marca</h1>
            </div>

            <Card>
                <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="name" className="font-semibold">Nombre de la Marca</Label>
                        <Input 
                            id="name" 
                            value={editableBrand.name || ''} 
                            onChange={(e) => setEditableBrand(prev => prev ? {...prev, name: e.target.value} : null)} 
                        />
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="status" className="font-semibold">Estado</Label>
                            <Select 
                            value={editableBrand.estado || ''}
                            onValueChange={(value) => setEditableBrand(prev => prev ? {...prev, estado: value} : null)}
                        >
                            <SelectTrigger id="status">
                                <SelectValue placeholder="Selecciona un estado" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="Activo">Activo</SelectItem>
                                <SelectItem value="Inactivo">Inactivo</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => router.push('/admin/brands')}>Cancelar</Button>
                    <Button onClick={handleSaveChanges}><Save className="mr-2 h-4 w-4" /> Guardar Cambios</Button>
                </CardFooter>
             </Card>
        </div>
    );
}

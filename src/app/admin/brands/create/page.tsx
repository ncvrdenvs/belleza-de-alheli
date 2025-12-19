
'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, FirestorePermissionError } from '@/firebase';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb";
import Link from 'next/link';
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';

export default function CreateBrandPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { showNotification } = useNotification();

    const [brandName, setBrandName] = useState('');
    const [newBrandStatus, setNewBrandStatus] = useState('Activo');
    const [nameError, setNameError] = useState('');

    const handleSaveBrand = async () => {
        if (!brandName.trim()) {
            setNameError("Debe ingresar un nombre.");
            return;
        }
        setNameError('');

        if (!firestore) return;

        const brandData = {
            name: brandName,
            estado: newBrandStatus,
            createdAt: serverTimestamp(),
        };

        const brandsRef = collection(firestore, 'brands');
        addDoc(brandsRef, brandData)
            .then((docRef) => {
                showNotification({
                    type: 'success',
                    title: "Marca Creada",
                    message: "La nueva marca se ha guardado correctamente.",
                });
                router.push(`/admin/brands`);
            })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: 'brands',
                    operation: 'create',
                    requestResourceData: brandData,
                }));
            });
    };

    return (
        <>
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
                            Crear
                        </BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
             <div className="flex items-center">
                <h1 className="text-lg font-semibold md:text-2xl">Crear Nueva Marca</h1>
            </div>

            <Card>
                <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="name" className="font-semibold">
                            <span className="text-destructive">*</span> Nombre de la Marca
                        </Label>
                        <Input 
                            id="name" 
                            value={brandName} 
                            onChange={(e) => {
                                setBrandName(e.target.value);
                                if(nameError) setNameError('');
                            }} 
                            placeholder="Ej: Belleza Radiante"
                            className={nameError ? 'border-destructive' : ''}
                        />
                        {nameError && <p className="text-sm text-destructive mt-1">{nameError}</p>}
                    </div>
                    
                    <div className="space-y-2">
                        <Label htmlFor="status" className="font-semibold">Estado</Label>
                         <Select 
                            value={newBrandStatus}
                            onValueChange={setNewBrandStatus}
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
                    <Button onClick={handleSaveBrand}>Guardar Marca</Button>
                </CardFooter>
             </Card>
        </>
    );
}

    
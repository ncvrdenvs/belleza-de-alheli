
'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, FirestorePermissionError } from '@/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardFooter,
  CardHeader,
  CardTitle,
  CardDescription
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Save, ArrowLeft, Pencil, CalendarIcon, ArrowRight, Loader2 } from 'lucide-react';
import { useNotification } from '@/context/notification-context';
import { Skeleton } from "@/components/ui/skeleton";
import { errorEmitter } from '@/firebase/error-emitter';
import { Empty } from "@/components/ui/empty";
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Client } from '@/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, dateFormat, formatRut, validateRut } from '@/lib/utils';
import { regions } from '@/lib/data/chilean-regions';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';

const UserDetailView = ({ user, onEdit, onBack }: { user: Client; onEdit: () => void; onBack: () => void; }) => {
    return (
        <Card>
            <CardHeader>
                <div className="flex items-center gap-4">
                    <Avatar className="h-16 w-16">
                        <AvatarImage src={user.photoURL || ''} />
                        <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                    </Avatar>
                    <div>
                        <CardTitle className="text-2xl">{`${user.firstName || ''} ${user.firstLastName || ''} ${user.secondLastName || ''}`.trim()}</CardTitle>
                        <CardDescription>{user.email}</CardDescription>
                    </div>
                </div>
            </CardHeader>
            <CardContent className="space-y-6 p-6">
                <div className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Información Personal</h3>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">RUT</Label>
                            <p>{user.rut || 'No especificado'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Fecha de Nacimiento</Label>
                            <p>{user.birthDate ? dateFormat(user.birthDate) : 'No especificada'}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">Primer Nombre</Label>
                            <p>{user.firstName || '-'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Segundo Nombre</Label>
                            <p>{user.secondName || '-'}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">Tercer Nombre</Label>
                            <p>{user.thirdName || '-'}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">Primer Apellido</Label>
                            <p>{user.firstLastName || '-'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Segundo Apellido</Label>
                            <p>{user.secondLastName || '-'}</p>
                        </div>
                    </div>
                </div>

                <div className="space-y-4">
                    <h3 className="text-lg font-semibold border-b pb-2">Datos de Contacto y Envío</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4 text-sm">
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">Teléfono</Label>
                            <p>{user.phone || 'No especificado'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Región</Label>
                            <p>{user.region || 'No especificada'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Ciudad / Comuna</Label>
                            <p>{user.city || 'No especificada'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Código Postal</Label>
                            <p>{user.postalCode || 'No especificado'}</p>
                        </div>
                        <div className="space-y-1">
                            <Label className="text-muted-foreground">Calle y Número</Label>
                            <p>{`${user.street || ''} ${user.streetNumber || ''}`.trim() || 'No especificado'}</p>
                        </div>
                         <div className="space-y-1">
                            <Label className="text-muted-foreground">Casa / Depto.</Label>
                            <p>{user.apartment || 'No especificado'}</p>
                        </div>
                    </div>
                </div>
            </CardContent>
            <CardFooter className="flex justify-end gap-2">
                 <Button variant="outline" onClick={onBack}>Volver al listado</Button>
                 <Button onClick={onEdit}>
                    <Pencil className="mr-2 h-4 w-4" />
                    Editar Cliente
                </Button>
            </CardFooter>
        </Card>
    );
};


export default function UserDetailPage() {
    const router = useRouter();
    const { id } = useParams() as { id: string };
    const firestore = useFirestore();
    const { showNotification } = useNotification();
    const [isEditing, setIsEditing] = useState(false);
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 2;

    const userDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'users', id);
    }, [firestore, id]);

    const { data: user, isLoading: isUserLoading, error: userError } = useDoc<Client>(userDocRef);

    const [editableUser, setEditableUser] = useState<Partial<Client> | null>(null);

    const citiesForSelectedRegion = useMemo(() => {
        if (!editableUser?.region) return [];
        const selectedRegionData = regions.find(r => r.name === editableUser.region);
        return selectedRegionData?.cities || [];
    }, [editableUser?.region]);

    useEffect(() => {
        if (user) {
            setEditableUser({
                ...user,
                birthDate: user.birthDate ? (user.birthDate as Timestamp).toDate() : undefined,
            });
        }
    }, [user]);

    const handleInputChange = (field: keyof Client, value: any) => {
        let update = { [field]: value };
         if (field === 'rut') {
            update = { [field]: formatRut(value) };
        } else if (field === 'region') {
            update = { ...update, city: '' };
        }
        setEditableUser(prev => prev ? { ...prev, ...update } : null);
        if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
    };

    const validateAndSaveChanges = () => {
        const newErrors: { [key: string]: string } = {};
        if (!editableUser?.rut) {
            newErrors.rut = "El RUT es obligatorio.";
        } else if (!validateRut(editableUser.rut)) {
            newErrors.rut = "Debe ingresar un RUT válido.";
        }
        
        if (Object.keys(newErrors).length > 0) {
            setErrors(newErrors);
            showNotification({ type: 'error', title: 'Error de validación', message: 'Por favor, corrija los campos marcados.' });
            return;
        }

        handleSaveChanges();
    }

    const handleSaveChanges = async () => {
        if (!userDocRef || !editableUser) return;

        const name = `${editableUser.firstName || ''} ${editableUser.firstLastName || ''} ${editableUser.secondLastName || ''}`.trim();
        const address = [editableUser.street, editableUser.streetNumber, editableUser.apartment, editableUser.city, editableUser.region, editableUser.postalCode].filter(Boolean).join(', ');
        
        setIsSaving(true);
        const dataToUpdate: Partial<Omit<Client, 'id' | 'email'>> = {
            ...editableUser,
            name,
            address,
            birthDate: editableUser.birthDate ? Timestamp.fromDate(new Date(editableUser.birthDate)) : null,
        };
        
        // Remove undefined fields
        Object.keys(dataToUpdate).forEach(key => {
            const K = key as keyof typeof dataToUpdate;
            if (dataToUpdate[K] === undefined) {
                delete dataToUpdate[K];
            }
        });

        updateDoc(userDocRef, dataToUpdate as any)
            .then(() => {
                showNotification({
                    type: 'success',
                    title: "Éxito",
                    message: "Perfil del cliente actualizado correctamente.",
                });
                setIsEditing(false);
            })
            .catch(err => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: userDocRef.path,
                    operation: 'update',
                    requestResourceData: dataToUpdate,
                }));
            })
            .finally(() => setIsSaving(false));
    };
    
    const handleCancel = () => {
        if (user) {
            setEditableUser({
                ...user,
                birthDate: user.birthDate ? (user.birthDate as Timestamp).toDate() : undefined,
            });
        }
        setIsEditing(false);
        setCurrentStep(1);
    };

    const handleNext = () => {
        if (currentStep < totalSteps) {
            setCurrentStep(currentStep + 1);
        }
    };
    
    const handleBack = () => {
        setCurrentStep(prev => Math.max(1, prev - 1));
    };

    const steps = [
        { id: 1, name: 'Información Personal' },
        { id: 2, name: 'Información de Contacto' },
    ];

    if (isUserLoading || !editableUser) {
        return (
             <div className="space-y-4">
                 <Skeleton className="h-9 w-72" />
                <Card>
                    <CardHeader>
                       <div className="flex items-center gap-4">
                            <Skeleton className="h-16 w-16 rounded-full" />
                            <div>
                                <Skeleton className="h-7 w-48" />
                                <Skeleton className="h-5 w-64 mt-2" />
                            </div>
                        </div>
                    </CardHeader>
                    <CardContent className="p-6 space-y-6">
                        <div className="space-y-2">
                            <Skeleton className="h-4 w-20" />
                            <Skeleton className="h-10 w-full" />
                        </div>
                         <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                               <Skeleton className="h-4 w-20" />
                               <Skeleton className="h-10 w-full" />
                           </div>
                           <div className="space-y-2">
                               <Skeleton className="h-4 w-20" />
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

    if (userError) {
        return (
            <Empty
                title="Error al cargar el cliente"
                description="No se pudo cargar la información. Es posible que no tengas permisos o el cliente no exista."
                action={
                    <Button variant="outline" onClick={() => router.push('/admin/clientes')}>
                        Volver al listado
                    </Button>
                }
            />
        );
    }

    if (!user) {
        return (
             <Empty
                title="Cliente no encontrado"
                description="El cliente que buscas no existe o ha sido eliminado."
                action={
                    <Button variant="outline" onClick={() => router.push('/admin/clientes')}>
                       Volver al listado
                    </Button>
                }
            />
        );
    }
    
    if (!isEditing) {
        return <UserDetailView user={user as Client} onEdit={() => setIsEditing(true)} onBack={() => router.push('/admin/clientes')} />
    }


    return (
        <div className="space-y-4">
             <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Editando: {user.name}</h1>
                 <Button variant="outline" size="sm" onClick={() => router.push('/admin/clientes')}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver al listado
                </Button>
            </div>

            <Card>
                <CardHeader>
                    <div className="flex items-center gap-4">
                        <Avatar className="h-16 w-16">
                            <AvatarImage src={user.photoURL || ''} />
                            <AvatarFallback>{user.name?.[0]}</AvatarFallback>
                        </Avatar>
                        <div>
                            <CardTitle className="text-2xl">{`${editableUser.firstName || ''} ${editableUser.firstLastName || ''} ${editableUser.secondLastName || ''}`.trim()}</CardTitle>
                            <CardDescription>{user.email}</CardDescription>
                        </div>
                    </div>
                </CardHeader>
                <CardContent className="space-y-8 p-6">
                    <div className="flex items-center">
                        {steps.map((step, index) => (
                            <React.Fragment key={step.id}>
                                <div className="flex flex-col items-center">
                                    <div
                                        className={cn(
                                            "flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold",
                                            currentStep > step.id ? "bg-primary text-primary-foreground" : 
                                            currentStep === step.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                                        )}
                                    >
                                    {currentStep > step.id ? '✔' : step.id}
                                    </div>
                                    <p className={cn(
                                        "text-xs mt-1 text-center",
                                        currentStep >= step.id ? "font-semibold text-primary" : "text-muted-foreground"
                                    )}>{step.name}</p>
                                </div>
                                {index < steps.length - 1 && (
                                    <div className={cn("flex-1 h-0.5 mx-4", currentStep > index + 1 ? 'bg-primary' : 'bg-muted')}></div>
                                )}
                            </React.Fragment>
                        ))}
                    </div>

                    {/* Step 1: Personal Info */}
                    <div className={cn(currentStep !== 1 && "hidden", "space-y-6")}>
                        <div className="space-y-2">
                            <Label htmlFor="rut"><span className="text-destructive">*</span> RUT</Label>
                            <Input 
                                id="rut" 
                                value={editableUser?.rut || ''} 
                                onChange={(e) => handleInputChange('rut', e.target.value)}
                                disabled={!!user.rut} 
                                className={cn(errors.rut && "border-destructive")}
                            />
                             {errors.rut && <p className="text-sm text-destructive mt-1">{errors.rut}</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="firstName"><span className="text-destructive">*</span> Primer Nombre</Label>
                                <Input id="firstName" value={editableUser?.firstName || ''} onChange={e => handleInputChange('firstName', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="secondName"><span className="text-destructive">*</span> Segundo Nombre</Label>
                                <Input id="secondName" value={editableUser?.secondName || ''} onChange={e => handleInputChange('secondName', e.target.value)} />
                            </div>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="thirdName">Tercer Nombre (Opcional)</Label>
                            <Input id="thirdName" value={editableUser?.thirdName || ''} onChange={e => handleInputChange('thirdName', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="firstLastName"><span className="text-destructive">*</span> Primer Apellido</Label>
                                <Input id="firstLastName" value={editableUser?.firstLastName || ''} onChange={e => handleInputChange('firstLastName', e.target.value)} />
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="secondLastName"><span className="text-destructive">*</span> Segundo Apellido</Label>
                                <Input id="secondLastName" value={editableUser?.secondLastName || ''} onChange={e => handleInputChange('secondLastName', e.target.value)} />
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn("w-[280px] justify-start text-left font-normal", !editableUser?.birthDate && "text-muted-foreground")}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {editableUser?.birthDate ? format(new Date(editableUser.birthDate), "PPP", { locale: es }) : <span>Seleccione una fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar
                                        mode="single"
                                        selected={editableUser?.birthDate as Date}
                                        onSelect={(date) => handleInputChange('birthDate', date)}
                                        initialFocus
                                        captionLayout="dropdown-buttons"
                                        fromYear={1900}
                                        toYear={new Date().getFullYear()}
                                        locale={es}
                                    />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                     {/* Step 2: Contact Info */}
                    <div className={cn(currentStep !== 2 && "hidden", "space-y-6")}>
                         <div className="space-y-2">
                            <Label htmlFor="phone"><span className="text-destructive">*</span> Teléfono</Label>
                            <div className="flex h-10 w-full items-center rounded-md border border-input bg-background text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                                <div className="flex h-full items-center border-r bg-muted px-3">
                                    <span className="text-muted-foreground">+56</span>
                                </div>
                                <Input 
                                    id="phone"
                                    type="tel"
                                    placeholder="9 1234 5678"
                                    value={editableUser?.phone || ''}
                                    onChange={(e) => handleInputChange('phone', e.target.value)}
                                    className="h-auto rounded-l-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="region"><span className="text-destructive">*</span> Región</Label>
                                <Select value={editableUser?.region || ''} onValueChange={(value) => handleInputChange('region', value)}>
                                    <SelectTrigger id="region"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>{regions.map(region => (<SelectItem key={region.id} value={region.name}>{region.name}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="city"><span className="text-destructive">*</span> Ciudad / Comuna</Label>
                                <Select value={editableUser?.city || ''} onValueChange={(value) => handleInputChange('city', value)} disabled={!editableUser?.region}>
                                    <SelectTrigger id="city"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>{citiesForSelectedRegion.map(city => (<SelectItem key={city} value={city}>{city}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="postalCode">Código Postal</Label>
                            <Input id="postalCode" value={editableUser?.postalCode || ''} onChange={e => handleInputChange('postalCode', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="street"><span className="text-destructive">*</span> Calle</Label>
                            <Input id="street" value={editableUser?.street || ''} onChange={e => handleInputChange('street', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="streetNumber"><span className="text-destructive">*</span> Número</Label>
                                <Input type="number" id="streetNumber" value={editableUser?.streetNumber || ''} onChange={e => handleInputChange('streetNumber', e.target.value)} />
                            </div>
                           <div>
                                <Label htmlFor="apartment">Casa / Depto (opcional)</Label>
                                <Input id="apartment" value={editableUser?.apartment || ''} onChange={e => handleInputChange('apartment', e.target.value)} />
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" onClick={handleCancel}>Cancelar</Button>
                    {currentStep > 1 && (
                        <Button variant="outline" onClick={handleBack}>
                            <ArrowLeft className="mr-2 h-4 w-4" />
                            Atrás
                        </Button>
                    )}
                    {currentStep < totalSteps ? (
                        <Button onClick={handleNext}>
                            Siguiente
                            <ArrowRight className="ml-2 h-4 w-4" />
                        </Button>
                    ) : (
                        <Button onClick={validateAndSaveChanges} disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Guardar Cambios
                        </Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    );
}

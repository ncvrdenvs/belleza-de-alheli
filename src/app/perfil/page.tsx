'use client';

import React, { useState, useEffect, useMemo, useRef } from 'react';
import { useRouter } from 'next/navigation';
import { useDoc, useFirestore, useMemoFirebase, FirestorePermissionError, useUser } from '@/firebase';
import { doc, updateDoc, Timestamp } from 'firebase/firestore';
import { updateProfile } from 'firebase/auth';
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Save, ArrowLeft, Pencil, CalendarIcon, ArrowRight, Loader2, Upload, Trash2, KeyRound } from 'lucide-react';
import { useNotification } from '@/context/notification-context';
import { Skeleton } from '@/components/ui/skeleton';
import { errorEmitter } from '@/firebase/error-emitter';
import { Empty } from '@/components/ui/empty';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { Client } from '@/types';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { cn, dateFormat, formatRut, validateRut, checkRutExists } from '@/lib/utils';
import { regions } from '@/lib/data/chilean-regions';
import { Select, SelectTrigger, SelectValue, SelectContent, SelectItem } from '@/components/ui/select';
import Link from 'next/link';

const UserDetailView = ({ user, onEdit }: { user: Client; onEdit: () => void }) => {
  return (
    <Card>
      <CardHeader className="space-y-4 sm:space-y-0">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
          <Avatar className="h-16 w-16 sm:h-20 sm:w-20">
            <AvatarImage src={user.photoURL || ''} />
            <AvatarFallback>{user.name?.[0]}</AvatarFallback>
          </Avatar>
          <div className="text-center sm:text-left">
            <CardTitle className="text-xl sm:text-2xl">
              {`${user.firstName || ''} ${user.firstLastName || ''} ${user.secondLastName || ''}`.trim()}
            </CardTitle>
            <CardDescription className="text-sm sm:text-base">{user.email}</CardDescription>
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-6 p-4 sm:p-6">
        <div className="space-y-4">
          <h3 className="border-b pb-2 text-base sm:text-lg font-semibold">Información Personal</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3 sm:gap-y-4 text-sm">
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">RUT</Label>
              <p className="text-sm sm:text-base">{user.rut || 'No especificado'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Fecha de Nacimiento</Label>
              <p className="text-sm sm:text-base">{user.birthDate ? dateFormat(user.birthDate) : 'No especificada'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Primer Nombre</Label>
              <p className="text-sm sm:text-base">{user.firstName || '-'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Segundo Nombre</Label>
              <p className="text-sm sm:text-base">{user.secondName || '-'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Tercer Nombre</Label>
              <p className="text-sm sm:text-base">{user.thirdName || '-'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Primer Apellido</Label>
              <p className="text-sm sm:text-base">{user.firstLastName || '-'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Segundo Apellido</Label>
              <p className="text-sm sm:text-base">{user.secondLastName || '-'}</p>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h3 className="border-b pb-2 text-base sm:text-lg font-semibold">Datos de Contacto y Envío</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 sm:gap-x-8 gap-y-3 sm:gap-y-4 text-sm">
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Teléfono</Label>
              <p className="text-sm sm:text-base">{user.phone || 'No especificado'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Región</Label>
              <p className="text-sm sm:text-base">{user.region || 'No especificada'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Ciudad / Comuna</Label>
              <p className="text-sm sm:text-base">{user.city || 'No especificada'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Código Postal</Label>
              <p className="text-sm sm:text-base">{user.postalCode || 'No especificado'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Calle y Número</Label>
              <p className="text-sm sm:text-base">{`${user.street || ''} ${user.streetNumber || ''}`.trim() || 'No especificado'}</p>
            </div>
            <div className="space-y-1">
              <Label className="text-muted-foreground text-xs sm:text-sm">Casa / Depto.</Label>
              <p className="text-sm sm:text-base">{user.apartment || 'No especificado'}</p>
            </div>
          </div>
        </div>
      </CardContent>
      <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 p-4 sm:p-6">
        <Button onClick={onEdit} className="w-full sm:w-auto">
          <Pencil className="mr-2 h-4 w-4" />
          Editar Perfil
        </Button>
      </CardFooter>
    </Card>
  );
};

export default function ProfilePage() {
  const router = useRouter();
  const { user: authUser, isUserLoading } = useUser();
  const firestore = useFirestore();
  const { showNotification } = useNotification();
  const [isEditing, setIsEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [currentStep, setCurrentStep] = useState(1);
  const totalSteps = 2;

  const userDocRef = useMemoFirebase(() => {
    if (!firestore || !authUser) return null;
    return doc(firestore, 'users', authUser.uid);
  }, [firestore, authUser]);

  const { data: user, isLoading: isProfileLoading, error: userError } = useDoc<Client>(userDocRef);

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
        photoURL: user.photoURL, // Solo de Firestore
        birthDate: user.birthDate ? (user.birthDate as Timestamp).toDate() : undefined,
      });
    } else if (authUser) {
      setEditableUser({
        name: authUser.displayName ?? undefined,
        email: authUser.email ?? undefined,
        photoURL: undefined, // No usamos photoURL de Firebase Auth
      });
    }
  }, [user, authUser]);

  const handleInputChange = (field: keyof Client, value: any) => {
    let update = { [field]: value };
    if (field === 'rut') {
      update = { [field]: formatRut(value) };
    } else if (field === 'region') {
      update = { ...update, city: '' };
    }
    setEditableUser(prev => (prev ? { ...prev, ...update } : null));
    if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
  };

  const validateAndSaveChanges = async () => {
    const newErrors: { [key: string]: string } = {};
    if (!editableUser?.rut) {
      newErrors.rut = 'El RUT es obligatorio.';
    } else if (!validateRut(editableUser.rut)) {
      newErrors.rut = 'Debe ingresar un RUT válido.';
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      setCurrentStep(1); // Volver al paso 1 si hay error en RUT
      showNotification({
        type: 'error',
        title: 'Error de validación',
        message: 'Por favor, corrija los campos marcados.',
      });
      return;
    }

    handleSaveChanges();
  };

  const handleSaveChanges = async () => {
    if (!userDocRef || !editableUser) return;

    const name =
      `${editableUser.firstName || ''} ${editableUser.firstLastName || ''} ${editableUser.secondLastName || ''}`.trim();
    const address = [
      editableUser.street,
      editableUser.streetNumber,
      editableUser.apartment,
      editableUser.city,
      editableUser.region,
      editableUser.postalCode,
    ]
      .filter(Boolean)
      .join(', ');

    setIsSaving(true);
    const dataToUpdate: Partial<Omit<Client, 'id' | 'email'>> = {
      ...editableUser,
      name,
      address,
      birthDate: editableUser.birthDate 
        ? editableUser.birthDate instanceof Date 
          ? Timestamp.fromDate(editableUser.birthDate) 
          : Timestamp.fromDate((editableUser.birthDate as Timestamp).toDate())
        : undefined,
    };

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
          title: 'Éxito',
          message: 'Tu perfil ha sido actualizado correctamente.',
        });
        setIsEditing(false);
      })
      .catch(err => {
        errorEmitter.emit(
          'permission-error',
          new FirestorePermissionError({
            path: userDocRef.path,
            operation: 'update',
            requestResourceData: dataToUpdate,
          }),
        );
      })
      .finally(() => setIsSaving(false));
  };

  const [uploadProgress, setUploadProgress] = useState(0);
  const [isUploading, setIsUploading] = useState(false);

  const handleAvatarChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !authUser || !userDocRef) return;

    // Validar que sea una imagen
    if (!file.type.startsWith('image/')) {
      showNotification({ 
        type: 'error', 
        title: 'Archivo inválido', 
        message: 'Por favor, selecciona una imagen válida.' 
      });
      return;
    }

    // Validar tamaño máximo 1MB (antes de comprimir)
    const maxSize = 1 * 1024 * 1024; // 1MB
    if (file.size > maxSize) {
      showNotification({ 
        type: 'error', 
        title: 'Imagen muy grande', 
        message: 'La imagen debe pesar menos de 1MB. Selecciona otra más pequeña.' 
      });
      return;
    }

    setIsUploading(true);
    setUploadProgress(10);

    try {
      // Importar librería de compresión
      const imageCompression = (await import('browser-image-compression')).default;
      
      setUploadProgress(20);

      // Opciones de compresión
      const options = {
        maxSizeMB: 0.3, // Comprimir a máximo 300KB
        maxWidthOrHeight: 800, // Resolución máxima
        useWebWorker: true,
        initialQuality: 0.8
      };

      setUploadProgress(30);

      // Comprimir imagen
      const compressedFile = await imageCompression(file, options);
      
      setUploadProgress(60);

      // Convertir a base64
      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      
      reader.onload = async () => {
        try {
          setUploadProgress(80);
          
          const dataUrl = reader.result as string;

          // SOLO actualizar Firestore (Firebase Auth tiene límite de caracteres)
          // No usamos updateProfile porque base64 es muy largo
          await updateDoc(userDocRef, { photoURL: dataUrl });
          
          setEditableUser(prev => (prev ? { ...prev, photoURL: dataUrl } : null));
          
          setUploadProgress(100);
          
          showNotification({
            type: 'success',
            title: 'Foto actualizada',
            message: 'Tu foto de perfil ha sido guardada exitosamente.',
          });
        } catch (error) {
          console.error('Error updating profile:', error);
          showNotification({
            type: 'error',
            title: 'Error',
            message: 'No se pudo actualizar tu perfil.',
          });
        } finally {
          setTimeout(() => {
            setIsUploading(false);
            setUploadProgress(0);
          }, 500);
        }
      };

      reader.onerror = () => {
        showNotification({
          type: 'error',
          title: 'Error',
          message: 'No se pudo leer la imagen.',
        });
        setIsUploading(false);
        setUploadProgress(0);
      };

    } catch (error) {
      console.error('Error in avatar upload:', error);
      showNotification({
        type: 'error',
        title: 'Error',
        message: 'Ocurrió un error al procesar la imagen.',
      });
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  const handleRemoveAvatar = async () => {
    if (!authUser || !userDocRef) return;
    
    setIsUploading(true);
    
    try {
      // Solo actualizar Firestore (no Firebase Auth por límite de caracteres)
      await updateDoc(userDocRef, { photoURL: '' });
      setEditableUser(prev => (prev ? { ...prev, photoURL: '' } : null));
      
      showNotification({ 
        type: 'success', 
        title: 'Foto eliminada', 
        message: 'Tu foto de perfil ha sido eliminada.' 
      });
    } catch (error) {
      console.error('Error removing avatar:', error);
      showNotification({ 
        type: 'error', 
        title: 'Error', 
        message: 'No se pudo eliminar la foto.' 
      });
    } finally {
      setIsUploading(false);
    }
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

  if (isUserLoading || isProfileLoading || !editableUser) {
    return (
      <div className="container mx-auto py-12">
        <Skeleton className="mb-4 h-9 w-72" />
        <Card>
          <CardHeader>
            <div className="flex items-center gap-4">
              <Skeleton className="h-16 w-16 rounded-full" />
              <div>
                <Skeleton className="h-7 w-48" />
                <Skeleton className="mt-2 h-5 w-64" />
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 p-6">
            <div className="space-y-2">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-10 w-full" />
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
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
            <Skeleton className="h-10 w-32" />
          </CardFooter>
        </Card>
      </div>
    );
  }

  if (userError) {
    return (
      <div className="container mx-auto py-12">
        <Empty
          title="Error al cargar tu perfil"
          description="No se pudo cargar tu información. Por favor, intenta de nuevo más tarde."
          action={
            <Button variant="outline" onClick={() => router.push('/')}>
              Volver al inicio
            </Button>
          }
        />
      </div>
    );
  }

  if (!user) {
    return (
      <div className="container mx-auto py-12">
        <Empty
          title="Debes iniciar sesión"
          description="Para ver y editar tu perfil, necesitas iniciar sesión."
          action={
            <Button variant="outline" onClick={() => router.push('/iniciar-sesion')}>
              Iniciar Sesión
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="container mx-auto px-4 py-8 sm:py-12 lg:py-16">
      {!isEditing ? (
        <UserDetailView user={user as Client} onEdit={() => setIsEditing(true)} />
      ) : (
        <Card>
          <CardHeader className="p-4 sm:p-6">
            <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4">
              <Avatar className="h-16 w-16 sm:h-20 sm:w-20">
                <AvatarImage src={editableUser?.photoURL || ''} />
                <AvatarFallback>{editableUser?.email?.[0].toUpperCase()}</AvatarFallback>
              </Avatar>
              <div className="text-center sm:text-left">
                <CardTitle className="text-xl sm:text-2xl">Editando Perfil</CardTitle>
                <CardDescription className="text-sm sm:text-base">{editableUser.email}</CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6 sm:space-y-8 p-4 sm:p-6">
            <div className="space-y-4">
              <Label>Foto de Perfil</Label>
              <div className="flex flex-col gap-4">
                <div className="flex items-center gap-4">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={handleAvatarChange}
                    accept="image/*"
                    className="hidden"
                    disabled={isUploading}
                  />
                  <Button 
                    variant="outline" 
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    {isUploading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Subiendo...
                      </>
                    ) : (
                      <>
                        <Upload className="mr-2 h-4 w-4" /> Cambiar Foto
                      </>
                    )}
                  </Button>
                  <Button 
                    variant="ghost" 
                    size="icon" 
                    onClick={handleRemoveAvatar} 
                    disabled={!editableUser?.photoURL || isUploading}
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
                
                {/* Barra de progreso */}
                {isUploading && uploadProgress > 0 && (
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm text-muted-foreground">
                      <span>Subiendo imagen...</span>
                      <span>{uploadProgress}%</span>
                    </div>
                    <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
                      <div 
                        className="bg-pink-600 h-full transition-all duration-300 ease-out"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                  </div>
                )}
                
                <p className="text-xs text-muted-foreground">
                  Formatos: JPG, PNG, GIF. Máximo 1MB (se comprime automáticamente a ~300KB).
                </p>
              </div>
            </div>

            <div className="flex items-center">
              {steps.map((step, index) => (
                <React.Fragment key={step.id}>
                  <div className="flex flex-col items-center">
                    <div
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold',
                        currentStep > step.id
                          ? 'bg-primary text-primary-foreground'
                          : currentStep === step.id
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-muted text-muted-foreground',
                      )}
                    >
                      {currentStep > step.id ? '✔' : step.id}
                    </div>
                    <p
                      className={cn(
                        'mt-1 text-center text-xs',
                        currentStep >= step.id ? 'font-semibold text-primary' : 'text-muted-foreground',
                      )}
                    >
                      {step.name}
                    </p>
                  </div>
                  {index < steps.length - 1 && (
                    <div className={cn('mx-4 h-0.5 flex-1', currentStep > index + 1 ? 'bg-primary' : 'bg-muted')}></div>
                  )}
                </React.Fragment>
              ))}
            </div>

            <div className={cn(currentStep !== 1 && 'hidden', 'space-y-6')}>
              <div className="space-y-2">
                <Label htmlFor="rut">
                  <span className="text-destructive">*</span> RUT
                </Label>
                <Input
                  id="rut"
                  value={editableUser?.rut || ''}
                  onChange={e => handleInputChange('rut', e.target.value)}
                  disabled={!!user.rut}
                  maxLength={12}
                  className={cn(errors.rut && 'border-destructive')}
                />
                {errors.rut && <p className="mt-1 text-sm text-destructive">{errors.rut}</p>}
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstName">
                    <span className="text-destructive">*</span> Primer Nombre
                  </Label>
                  <Input
                    id="firstName"
                    value={editableUser?.firstName || ''}
                    onChange={e => handleInputChange('firstName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondName">
                    <span className="text-destructive">*</span> Segundo Nombre
                  </Label>
                  <Input
                    id="secondName"
                    value={editableUser?.secondName || ''}
                    onChange={e => handleInputChange('secondName', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="thirdName">Tercer Nombre (Opcional)</Label>
                <Input
                  id="thirdName"
                  value={editableUser?.thirdName || ''}
                  onChange={e => handleInputChange('thirdName', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="firstLastName">
                    <span className="text-destructive">*</span> Primer Apellido
                  </Label>
                  <Input
                    id="firstLastName"
                    value={editableUser?.firstLastName || ''}
                    onChange={e => handleInputChange('firstLastName', e.target.value)}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="secondLastName">
                    <span className="text-destructive">*</span> Segundo Apellido
                  </Label>
                  <Input
                    id="secondLastName"
                    value={editableUser?.secondLastName || ''}
                    onChange={e => handleInputChange('secondLastName', e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
                <Popover>
                  <PopoverTrigger asChild>
                    <Button
                      variant={'outline'}
                      className={cn(
                        'w-full justify-start text-left font-normal',
                        !editableUser?.birthDate && 'text-muted-foreground',
                      )}
                    >
                      <CalendarIcon className="mr-2 h-4 w-4" />
                      {editableUser?.birthDate ? (
                        format(
                          editableUser.birthDate instanceof Date 
                            ? editableUser.birthDate 
                            : (editableUser.birthDate as Timestamp).toDate(), 
                          'PPP', 
                          { locale: es }
                        )
                      ) : (
                        <span>Seleccione una fecha</span>
                      )}
                    </Button>
                  </PopoverTrigger>
                  <PopoverContent className="w-auto p-0">
                    <Calendar
                      mode="single"
                      selected={editableUser?.birthDate as Date}
                      onSelect={date => handleInputChange('birthDate', date)}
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
            <div className={cn(currentStep !== 2 && 'hidden', 'space-y-6')}>
              <div className="space-y-2">
                <Label htmlFor="phone">
                  <span className="text-destructive">*</span> Teléfono
                </Label>
                <div className="flex h-10 w-full items-center rounded-md border border-input bg-background text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                  <div className="flex h-full items-center border-r bg-muted px-3">
                    <span className="text-muted-foreground">+56</span>
                  </div>
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="9 1234 5678"
                    value={editableUser?.phone || ''}
                    onChange={e => handleInputChange('phone', e.target.value)}
                    className="h-auto rounded-l-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="region">
                    <span className="text-destructive">*</span> Región
                  </Label>
                  <Select
                    value={editableUser?.region || ''}
                    onValueChange={value => handleInputChange('region', value)}
                  >
                    <SelectTrigger id="region">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {regions.map(region => (
                        <SelectItem key={region.id} value={region.name}>
                          {region.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div>
                  <Label htmlFor="city">
                    <span className="text-destructive">*</span> Ciudad / Comuna
                  </Label>
                  <Select
                    value={editableUser?.city || ''}
                    onValueChange={value => handleInputChange('city', value)}
                    disabled={!editableUser?.region}
                  >
                    <SelectTrigger id="city">
                      <SelectValue placeholder="Seleccionar..." />
                    </SelectTrigger>
                    <SelectContent>
                      {citiesForSelectedRegion.map(city => (
                        <SelectItem key={city} value={city}>
                          {city}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="postalCode">Código Postal</Label>
                <Input
                  id="postalCode"
                  value={editableUser?.postalCode || ''}
                  onChange={e => handleInputChange('postalCode', e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="street">
                  <span className="text-destructive">*</span> Calle
                </Label>
                <Input
                  id="street"
                  value={editableUser?.street || ''}
                  onChange={e => handleInputChange('street', e.target.value)}
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="streetNumber">
                    <span className="text-destructive">*</span> Número
                  </Label>
                  <Input
                    type="number"
                    id="streetNumber"
                    value={editableUser?.streetNumber || ''}
                    onChange={e => handleInputChange('streetNumber', e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="apartment">Casa / Depto (opcional)</Label>
                  <Input
                    id="apartment"
                    value={editableUser?.apartment || ''}
                    onChange={e => handleInputChange('apartment', e.target.value)}
                  />
                </div>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col sm:flex-row justify-end gap-2 p-4 sm:p-6">
            <Button variant="outline" onClick={handleCancel} className="w-full sm:w-auto order-3 sm:order-1">
              Cancelar
            </Button>
            {currentStep > 1 && (
              <Button variant="outline" onClick={handleBack} className="w-full sm:w-auto order-2">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Atrás
              </Button>
            )}
            {currentStep < totalSteps ? (
              <Button onClick={handleNext} className="w-full sm:w-auto order-1 sm:order-3">
                Siguiente
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            ) : (
              <Button onClick={validateAndSaveChanges} disabled={isSaving} className="w-full sm:w-auto order-1 sm:order-3">
                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                Guardar Cambios
              </Button>
            )}
          </CardFooter>
        </Card>
      )}
    </div>
  );
}

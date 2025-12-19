'use client';

import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, Loader2, CalendarIcon, Eye, EyeOff, ArrowRight, ArrowLeft } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, useFirestore, FirestorePermissionError } from "@/firebase";
import { doc, setDoc, Timestamp, getDoc } from "firebase/firestore";
import { useNotification } from "@/context/notification-context";
import { errorEmitter } from "@/firebase/error-emitter";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { formatRut, validateRut, checkRutExists } from "@/lib/utils";
import { createUserWithEmailAndPassword } from "firebase/auth";
import { sendEmail } from "@/lib/mail";
import { Popover, PopoverTrigger, PopoverContent } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { regions } from "@/lib/data/chilean-regions";
import { Client, EmailTemplate } from "@/types";

export default function CreateUserPage() {
    const firestore = useFirestore();
    const auth = useAuth();
    const router = useRouter();
    const { showNotification } = useNotification();

    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 2;

    const [isSaving, setIsSaving] = useState(false);
    const [profileData, setProfileData] = useState<Partial<Client>>({
        email: '',
        rut: '',
        firstName: '',
        secondName: '',
        thirdName: '',
        firstLastName: '',
        secondLastName: '',
        phone: '',
        street: '',
        streetNumber: '',
        apartment: '',
        region: '',
        city: '',
        postalCode: '',
        birthDate: undefined
    });
    const [password, setPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [showPassword, setShowPassword] = useState(false);

    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const handleInputChange = (field: keyof typeof profileData | 'password' | 'confirmPassword', value: any) => {
        if (field === 'password') {
            setPassword(value);
        } else if (field === 'confirmPassword') {
            setConfirmPassword(value);
        } else {
             let updatedValue = value;
            if (field === 'rut') {
                updatedValue = formatRut(value);
            }
             let newProfileData = { ...profileData, [field]: updatedValue };
            if (field === 'region') {
                newProfileData.city = ''; // Reset city when region changes
            }
            setProfileData(newProfileData);
        }
        if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
    };

    const citiesForSelectedRegion = useMemo(() => {
        if (!profileData.region) return [];
        const selectedRegionData = regions.find(r => r.name === profileData.region);
        return selectedRegionData?.cities || [];
    }, [profileData.region]);

    const validateStep1 = () => {
        const newErrors: { [key: string]: string } = {};
        if (!profileData.email?.trim() || !/^\S+@\S+\.\S+$/.test(profileData.email)) newErrors.email = 'Debe ingresar un correo electrónico válido.';
        if (password.length < 6) newErrors.password = 'La contraseña debe tener al menos 6 caracteres.';
        if (password !== confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden.';
        if (!validateRut(profileData.rut || '')) newErrors.rut = 'Debe ingresar un RUT válido.';
        if (!profileData.firstName?.trim()) newErrors.firstName = 'Debe ingresar el primer nombre.';
        if (!profileData.secondName?.trim()) newErrors.secondName = 'Debe ingresar el segundo nombre.';
        if (!profileData.firstLastName?.trim()) newErrors.firstLastName = 'Debe ingresar el primer apellido.';
        if (!profileData.secondLastName?.trim()) newErrors.secondLastName = 'Debe ingresar el segundo apellido.';
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleNext = () => {
        if (currentStep === 1) {
            if (validateStep1()) {
                setCurrentStep(2);
            } else {
                showNotification({ type: "error", title: "Error de Validación", message: "Por favor, complete los campos obligatorios del paso 1." });
            }
        }
    };
    
    const handleBack = () => {
        setCurrentStep(prev => Math.max(1, prev - 1));
    };


    const handleSave = async () => {
        if (!validateStep1()) {
             setCurrentStep(1);
             showNotification({ type: "error", title: "Error de Validación", message: "Por favor, complete los campos obligatorios del paso 1." });
             return;
        }

        if (!firestore || !auth) return;

        setIsSaving(true);

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, profileData.email!, password);
            const user = userCredential.user;
            
            const name = [profileData.firstName, profileData.secondName, profileData.thirdName, profileData.firstLastName, profileData.secondLastName].filter(Boolean).join(' ').trim();
            const address = [profileData.street, profileData.streetNumber, profileData.apartment, profileData.city, profileData.region, profileData.postalCode].filter(Boolean).join(', ');

            const userProfileData = {
                ...profileData,
                name,
                address,
                createdAt: Timestamp.now(),
                birthDate: profileData.birthDate 
                    ? (profileData.birthDate instanceof Date 
                        ? Timestamp.fromDate(profileData.birthDate) 
                        : profileData.birthDate) 
                    : null,
                isDeleted: false,
                status: 'active' as const,
            };
            
            delete (userProfileData as any).password;
            delete (userProfileData as any).confirmPassword;

            const userDocRef = doc(firestore, 'users', user.uid);
            
            await setDoc(userDocRef, userProfileData).catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: `users/${user.uid}`,
                    operation: 'create',
                    requestResourceData: userProfileData,
                }));
                throw error; // Re-throw to be caught by the outer try-catch
            });

            if (profileData.email === 'soportebellezaalheli@gmail.com') {
                const adminRoleRef = doc(firestore, 'roles_admin', user.uid);
                const adminData = { email: user.email, name: name, createdAt: Timestamp.now() };
                await setDoc(adminRoleRef, adminData).catch(error => {
                     errorEmitter.emit('permission-error', new FirestorePermissionError({
                        path: `roles_admin/${user.uid}`,
                        operation: 'create',
                        requestResourceData: adminData,
                    }));
                    throw error; // Re-throw
                });
            }
            
            showNotification({ type: "success", title: "Cliente Creado", message: `El cliente ${name} ha sido creado.` });

            try {
                const templateRef = doc(firestore, 'email_templates', 'welcome');
                const templateSnap = await getDoc(templateRef);

                if (templateSnap.exists() && templateSnap.data().status === 'active') {
                    const template = templateSnap.data() as EmailTemplate;
                    let htmlContent = template.htmlContent.replace('{{name}}', name);
                    if (htmlContent.includes('{{password}}')) {
                        htmlContent = htmlContent.replace('{{password}}', password);
                    }
                    
                    await sendEmail({
                        to: profileData.email!,
                        subject: template.subject.replace('{{name}}', name),
                        html: htmlContent,
                    });
                }
            } catch (emailError: any) {
                console.error("Failed to send welcome email:", emailError);
            }

            router.push('/admin/clientes');

        } catch (error: any) {
             if (error.code === 'auth/email-already-in-use') {
                setErrors(p => ({...p, email: 'Este correo electrónico ya está en uso.'}));
                setCurrentStep(1);
                showNotification({ type: "error", title: "Correo en uso", message: "El correo electrónico que intentas registrar ya pertenece a otro usuario." });
            } else if (!(error instanceof FirestorePermissionError)) { // Avoid double notification
                 console.error("Error creating user:", error);
                 showNotification({ type: "error", title: "Error al Crear Usuario", message: error.message || "No se pudo crear la cuenta de usuario." });
             }
        } finally {
            setIsSaving(false);
        }
    };
    
     const steps = [
        { id: 1, name: 'Información de Cuenta' },
        { id: 2, name: 'Información de Contacto' },
    ];
    
    return (
        <div className="flex-1 space-y-4">
             <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Crear Nuevo Cliente</h1>
                 <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver al listado
                </Button>
            </div>
            
            <Card>
                <CardHeader>
                    <CardTitle>Completa la información del cliente</CardTitle>
                    <CardDescription>Rellena los campos para registrar un nuevo cliente en el sistema.</CardDescription>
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

                    {/* Step 1: Account & Personal Info */}
                    <div className={cn(currentStep !== 1 && "hidden", "space-y-6")}>
                         <h3 className="text-lg font-semibold border-b pb-2">Información Personal y de Cuenta</h3>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="email"><span className="text-destructive">*</span> Correo Electrónico</Label>
                                <Input id="email" type="email" value={profileData.email || ''} onChange={e => handleInputChange('email', e.target.value)} className={cn(errors.email && "border-destructive")} />
                                {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="password"><span className="text-destructive">*</span> Contraseña Temporal</Label>
                                <div className="relative">
                                    <Input id="password" type={showPassword ? "text" : "password"} value={password} onChange={e => handleInputChange('password', e.target.value)} className={cn("pr-10", errors.password && "border-destructive")} />
                                    <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                                    </Button>
                                </div>
                                {errors.password && <p className="text-sm text-destructive mt-1">{errors.password}</p>}
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="confirmPassword"><span className="text-destructive">*</span> Confirmar Contraseña</Label>
                                 <div className="relative">
                                    <Input id="confirmPassword" type={showPassword ? "text" : "password"} value={confirmPassword} onChange={e => handleInputChange('confirmPassword', e.target.value)} className={cn("pr-10", errors.confirmPassword && "border-destructive")} />
                                     <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => setShowPassword(!showPassword)}>
                                        {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                                    </Button>
                                </div>
                                {errors.confirmPassword && <p className="text-sm text-destructive mt-1">{errors.confirmPassword}</p>}
                            </div>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="rut"><span className="text-destructive">*</span> RUT</Label>
                            <Input id="rut" value={profileData.rut || ''} onChange={e => handleInputChange('rut', e.target.value)} className={cn(errors.rut && "border-destructive")} maxLength={12}/>
                            {errors.rut && <p className="text-sm text-destructive mt-1">{errors.rut}</p>}
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="firstName"><span className="text-destructive">*</span> Primer Nombre</Label>
                                <Input id="firstName" value={profileData.firstName || ''} onChange={e => handleInputChange('firstName', e.target.value)} className={cn(errors.firstName && "border-destructive")} />
                                {errors.firstName && <p className="text-sm text-destructive mt-1">{errors.firstName}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="secondName"><span className="text-destructive">*</span> Segundo Nombre</Label>
                                <Input id="secondName" value={profileData.secondName || ''} onChange={e => handleInputChange('secondName', e.target.value)} className={cn(errors.secondName && "border-destructive")} />
                                {errors.secondName && <p className="text-sm text-destructive mt-1">{errors.secondName}</p>}
                            </div>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="thirdName">Tercer Nombre (Opcional)</Label>
                            <Input id="thirdName" value={profileData.thirdName || ''} onChange={e => handleInputChange('thirdName', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                            <div className="space-y-2">
                                <Label htmlFor="firstLastName"><span className="text-destructive">*</span> Primer Apellido</Label>
                                <Input id="firstLastName" value={profileData.firstLastName || ''} onChange={e => handleInputChange('firstLastName', e.target.value)} className={cn(errors.firstLastName && "border-destructive")} />
                                {errors.firstLastName && <p className="text-sm text-destructive mt-1">{errors.firstLastName}</p>}
                            </div>
                            <div className="space-y-2">
                                <Label htmlFor="secondLastName"><span className="text-destructive">*</span> Segundo Apellido</Label>
                                <Input id="secondLastName" value={profileData.secondLastName || ''} onChange={e => handleInputChange('secondLastName', e.target.value)} className={cn(errors.secondLastName && "border-destructive")} />
                                {errors.secondLastName && <p className="text-sm text-destructive mt-1">{errors.secondLastName}</p>}
                            </div>
                        </div>
                        <div className="flex items-center gap-4">
                            <Label htmlFor="birthDate">Fecha de Nacimiento</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn("w-[280px] justify-start text-left font-normal", !profileData.birthDate && "text-muted-foreground")}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {profileData.birthDate ? format(new Date(profileData.birthDate as any), "PPP", { locale: es }) : <span>Seleccione una fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={profileData.birthDate as Date | undefined} onSelect={(date) => handleInputChange('birthDate', date)} initialFocus captionLayout="dropdown-buttons" fromYear={1930} toYear={new Date().getFullYear()} locale={es} />
                                </PopoverContent>
                            </Popover>
                        </div>
                    </div>
                    
                    {/* Step 2: Contact Info */}
                    <div className={cn(currentStep !== 2 && "hidden", "space-y-6")}>
                        <h3 className="text-lg font-semibold border-b pb-2">Información de Contacto y Envío</h3>
                        <div className="space-y-2">
                            <Label htmlFor="phone">Teléfono</Label>
                            <div className="flex h-10 w-full items-center rounded-md border border-input bg-background text-sm ring-offset-background focus-within:ring-2 focus-within:ring-ring focus-within:ring-offset-2">
                                <div className="flex h-full items-center border-r bg-muted px-3">
                                    <span className="text-muted-foreground">+56</span>
                                </div>
                                <Input 
                                    id="phone"
                                    type="tel"
                                    placeholder="9 1234 5678"
                                    value={profileData.phone || ''}
                                    onChange={(e) => handleInputChange('phone', e.target.value)}
                                    className="h-auto rounded-l-none border-0 bg-transparent shadow-none focus-visible:ring-0"
                                />
                            </div>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="region">Región</Label>
                                <Select value={profileData.region || ''} onValueChange={(value) => handleInputChange('region', value)}>
                                    <SelectTrigger id="region"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>{regions.map(region => (<SelectItem key={region.id} value={region.name}>{region.name}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                            <div>
                                <Label htmlFor="city">Ciudad / Comuna</Label>
                                <Select value={profileData.city || ''} onValueChange={(value) => handleInputChange('city', value)} disabled={!profileData.region}>
                                    <SelectTrigger id="city"><SelectValue placeholder="Seleccionar..." /></SelectTrigger>
                                    <SelectContent>{citiesForSelectedRegion.map(city => (<SelectItem key={city} value={city}>{city}</SelectItem>))}</SelectContent>
                                </Select>
                            </div>
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="postalCode">Código Postal</Label>
                            <Input id="postalCode" value={profileData.postalCode || ''} onChange={e => handleInputChange('postalCode', e.target.value)} />
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="street">Calle</Label>
                            <Input id="street" value={profileData.street || ''} onChange={e => handleInputChange('street', e.target.value)} />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                            <div>
                                <Label htmlFor="streetNumber">Número</Label>
                                <Input type="number" id="streetNumber" value={profileData.streetNumber || ''} onChange={e => handleInputChange('streetNumber', e.target.value)} />
                            </div>
                           <div>
                                <Label htmlFor="apartment">Casa / Depto (opcional)</Label>
                                <Input id="apartment" value={profileData.apartment || ''} onChange={e => handleInputChange('apartment', e.target.value)} />
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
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
                        <Button onClick={handleSave} disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Guardar Cliente
                        </Button>
                    )}
                </CardFooter>
            </Card>
        </div>
    )
}

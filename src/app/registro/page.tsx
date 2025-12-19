'use client';

import React, { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Save, Loader2, CalendarIcon, Eye, EyeOff, Check, X } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAuth, useFirestore, FirestorePermissionError } from "@/firebase";
import { doc, setDoc, Timestamp } from "firebase/firestore";
import { useNotification } from "@/context/notification-context";
import { errorEmitter } from "@/firebase/error-emitter";
import { useRouter } from "next/navigation";
import { cn } from "@/lib/utils";
import { formatRut, validateRut, formatPhone, checkRutExists } from "@/lib/utils";
import { validatePassword, getPasswordStrengthColor, getPasswordStrengthText } from "@/lib/password-validation";
import { createUserWithEmailAndPassword } from "firebase/auth";
import Link from 'next/link';
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Calendar } from "@/components/ui/calendar";
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { Client } from "@/types";

export default function RegisterPage() {
    const firestore = useFirestore();
    const auth = useAuth();
    const router = useRouter();
    const { showNotification } = useNotification();

    const [formData, setFormData] = useState<Partial<Client> & { password?: string, confirmPassword?: string }>({
        name: '',
        firstLastName: '',
        birthDate: undefined,
        gender: '',
        rut: '',
        email: '',
        phone: '',
        password: '',
        confirmPassword: ''
    });

    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isSaving, setIsSaving] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const handleInputChange = (field: keyof typeof formData, value: any) => {
        let updatedValue = value;
        if (field === 'rut') {
            updatedValue = formatRut(value);
        } else if (field === 'phone') {
            updatedValue = formatPhone(value);
        }
        setFormData(prev => ({ ...prev, [field]: updatedValue }));
        if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
    };
    
    const validateForm = async () => {
        const newErrors: { [key: string]: string } = {};
        
        // Campos obligatorios
        if (!formData.name?.trim()) newErrors.name = 'El nombre es obligatorio.';
        if (!formData.firstLastName?.trim()) newErrors.firstLastName = 'El apellido es obligatorio.';
        if (!formData.birthDate) newErrors.birthDate = 'La fecha de nacimiento es obligatoria.';
        
        
        if (!formData.rut || !/^(\d{1,3}(?:\.\d{3})*)-[\dkK]$/.test(formData.rut)) {
            newErrors.rut = 'Debe ingresar un RUT con formato válido (ej: 12.345.678-9).';
        } else if (!validateRut(formData.rut)) {
            newErrors.rut = 'El RUT ingresado no es válido.';
        }
        
        if (!formData.email?.trim()) {
            newErrors.email = 'El correo electrónico es obligatorio.';
        } else {
            // Validación más estricta del formato de email
            // Requiere: nombre@dominio.ext donde dominio tiene al menos 2 caracteres
            const emailRegex = /^[a-zA-Z0-9._-]+@[a-zA-Z0-9-]{2,}\.[a-zA-Z]{2,}$/;
            
            if (!emailRegex.test(formData.email.trim())) {
                newErrors.email = 'El formato del correo no es válido. Ejemplo: usuario@gmail.com';
            } else {
                // Extraer dominio para validación adicional
                const emailParts = formData.email.trim().toLowerCase().split('@');
                const domain = emailParts[1];
                
                // Lista de dominios populares válidos (evita typos comunes)
                const commonDomains = [
                    'gmail.com', 'hotmail.com', 'outlook.com', 'yahoo.com', 'live.com',
                    'icloud.com', 'mail.com', 'aol.com', 'protonmail.com', 'zoho.com',
                    'gmx.com', 'yandex.com', 'tutanota.com', 'fastmail.com',
                    // Dominios corporativos comunes en Chile
                    'uc.cl', 'puc.cl', 'udp.cl', 'uandes.cl', 'uai.cl', 'usach.cl',
                    'uchile.cl', 'mineduc.cl', 'sii.cl',
                ];
                
                // Typos comunes que debemos rechazar
                const commonTypos = [
                    'gmial.com', 'gmai.com', 'gmil.com', 'gail.com',  // typos de gmail
                    'g.om',      // dominio muy corto
                    'hotmial.com', 'hotmali.com',  // typos de hotmail
                    'yahooo.com', 'yaho.com'       // typos de yahoo
                ];
                
                if (commonTypos.includes(domain)) {
                    newErrors.email = 'El dominio del correo parece incorrecto. ¿Quisiste decir @gmail.com?';
                } else if (firestore) {
                    // Verificar si el correo ya está registrado en Firestore
                    try {
                        const { collection, query, where, getDocs, limit } = await import('firebase/firestore');
                        const usersRef = collection(firestore, 'users');
                        const q = query(
                            usersRef, 
                            where('email', '==', formData.email.trim().toLowerCase()),
                            limit(1)
                        );
                        const querySnapshot = await getDocs(q);
                        
                        if (!querySnapshot.empty) {
                            newErrors.email = 'Este correo electrónico ya está registrado en el sistema.';
                        }
                    } catch (error) {
                        console.error('Error verificando correo duplicado:', error);
                    }
                }
            }
        }
        
        // Contraseña con política de Firebase
        const passwordValidation = validatePassword(formData.password || '');
        if (!passwordValidation.isValid) {
            newErrors.password = `La contraseña debe cumplir con: ${passwordValidation.errors.join(', ')}.`;
        }
        
        // Confirmar contraseña
        if (formData.password !== formData.confirmPassword) newErrors.confirmPassword = 'Las contraseñas no coinciden.';
        
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSave = async () => {
        if (!(await validateForm())) {
            showNotification({ type: "error", title: "Error de Validación", message: "Por favor, completa todos los campos obligatorios." });
            return;
        }

        if (!firestore) {
            showNotification({ type: "error", title: "Error", message: "No se pudo conectar a la base de datos." });
            return;
        }

        setIsSaving(true);
        
        let userProfileData;

        try {
            const userCredential = await createUserWithEmailAndPassword(auth, formData.email!, formData.password!);
            const user = userCredential.user;
            
            userProfileData = {
                name: formData.name,
                firstLastName: formData.firstLastName,
                email: formData.email,
                rut: formData.rut,
                phone: formData.phone,
                gender: formData.gender,
                birthDate: formData.birthDate ? Timestamp.fromDate(new Date(formData.birthDate as any)) : null,
                createdAt: Timestamp.now(),
                isDeleted: false,
                status: 'active' as const,
            };

            const userDocRef = doc(firestore, 'users', user.uid);
            await setDoc(userDocRef, userProfileData);

            showNotification({ type: "success", title: "¡Cuenta Creada!", message: `Bienvenido/a ${formData.name}. Ahora serás redirigido.` });
            router.push('/admin');

        } catch (error: any) {
             if (error.code === 'auth/email-already-in-use') {
                setErrors(p => ({...p, email: 'Este correo electrónico ya está en uso.'}));
                showNotification({ type: "error", title: "Correo en uso", message: "El correo electrónico que intentas registrar ya pertenece a otro usuario." });
            } else if (error.name === 'FirebaseError' && error.message.includes('permission-denied')) {
                 errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: `users/${(auth.currentUser?.uid || 'unknown_user')}`,
                    operation: 'create',
                    requestResourceData: userProfileData,
                }));
            } else {
                 console.error("Error creating user:", error);
                 showNotification({ type: "error", title: "Error al Crear Usuario", message: error.message || "No se pudo crear la cuenta de usuario." });
             }
        } finally {
            setIsSaving(false);
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center py-12 px-4 sm:px-6 lg:px-8 bg-background">
            <Card className="w-full max-w-lg mx-auto">
                <CardHeader className="text-center">
                    <CardTitle className="text-3xl font-bold">Regístrate</CardTitle>
                    <CardDescription>Ven a disfrutar todos los beneficios que tenemos para ti.</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4 p-6">
                    <div className="space-y-2">
                        <Label htmlFor="name">Nombre <span className="text-destructive">*</span></Label>
                        <Input id="name" placeholder="Ingresa tu nombre" value={formData.name || ''} onChange={e => handleInputChange('name', e.target.value)} className={cn(errors.name && "border-destructive")} />
                        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="firstLastName">Apellidos <span className="text-destructive">*</span></Label>
                        <Input id="firstLastName" placeholder="Ingresa tus apellidos" value={formData.firstLastName || ''} onChange={e => handleInputChange('firstLastName', e.target.value)} className={cn(errors.firstLastName && "border-destructive")} />
                         {errors.firstLastName && <p className="text-sm text-destructive mt-1">{errors.firstLastName}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="birthDate">Fecha de nacimiento <span className="text-destructive">*</span></Label>
                        <Popover>
                            <PopoverTrigger asChild>
                                <Button
                                variant={"outline"}
                                className={cn("w-full justify-start text-left font-normal", !formData.birthDate && "text-muted-foreground", errors.birthDate && "border-destructive")}
                                >
                                <CalendarIcon className="mr-2 h-4 w-4" />
                                {formData.birthDate ? format(new Date(formData.birthDate as any), "PPP", { locale: es }) : <span>Seleccione una fecha</span>}
                                </Button>
                            </PopoverTrigger>
                            <PopoverContent className="w-auto p-0">
                                <Calendar mode="single" selected={formData.birthDate as Date} onSelect={(date) => handleInputChange('birthDate', date)} initialFocus captionLayout="dropdown-buttons" fromYear={1930} toYear={new Date().getFullYear()} locale={es} />
                            </PopoverContent>
                        </Popover>
                        {errors.birthDate && <p className="text-sm text-destructive mt-1">{errors.birthDate}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="gender">Género <span className="text-xs text-muted-foreground">(opcional)</span></Label>
                         <Select value={formData.gender} onValueChange={(value) => handleInputChange('gender', value)}>
                            <SelectTrigger id="gender">
                                <SelectValue placeholder="Selecciona tu género" />
                            </SelectTrigger>
                            <SelectContent>
                                <SelectItem value="female">Femenino</SelectItem>
                                <SelectItem value="male">Masculino</SelectItem>
                                <SelectItem value="other">Otro</SelectItem>
                                <SelectItem value="prefer-not-to-say">Prefiero no decir</SelectItem>
                            </SelectContent>
                        </Select>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="rut">* RUT</Label>
                        <Input id="rut" placeholder="12.345.678-9" value={formData.rut || ''} onChange={e => handleInputChange('rut', e.target.value)} maxLength={12} className={cn(errors.rut && "border-destructive")} />
                        {errors.rut && <p className="text-sm text-destructive mt-1">{errors.rut}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="email">Email <span className="text-destructive">*</span></Label>
                        <Input id="email" type="email" placeholder="Ejemplo@mail.com" value={formData.email || ''} onChange={e => handleInputChange('email', e.target.value)} className={cn(errors.email && "border-destructive")} />
                        {errors.email && <p className="text-sm text-destructive mt-1">{errors.email}</p>}
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="phone">Teléfono <span className="text-xs text-muted-foreground">(opcional)</span></Label>
                        <Input id="phone" type="tel" placeholder="9 9999 9999" value={formData.phone || ''} onChange={e => handleInputChange('phone', e.target.value)} />
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="password">Contraseña <span className="text-destructive">*</span></Label>
                        <div className="relative">
                            <Input id="password" type={showPassword ? "text" : "password"} placeholder="Ingresa una contraseña" value={formData.password || ''} onChange={e => handleInputChange('password', e.target.value)} className={cn("pr-10", errors.password && "border-destructive")} />
                            <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                            </Button>
                        </div>
                        
                        {/* Indicador visual de fortaleza */}
                        {formData.password && formData.password.length > 0 && (
                            <div className="mt-3 space-y-3">
                                {/* Barra de fortaleza */}
                                <div className="space-y-1">
                                    <div className="flex items-center justify-between text-xs">
                                        <span className="text-muted-foreground">Fortaleza:</span>
                                        <span className={cn(
                                            "font-medium",
                                            validatePassword(formData.password).strength === 'strong' && "text-green-600",
                                            validatePassword(formData.password).strength === 'medium' && "text-yellow-600",
                                            validatePassword(formData.password).strength === 'weak' && "text-destructive"
                                        )}>
                                            {getPasswordStrengthText(validatePassword(formData.password).strength)}
                                        </span>
                                    </div>
                                    <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
                                        <div 
                                            className={cn(
                                                "h-full transition-all duration-300",
                                                getPasswordStrengthColor(validatePassword(formData.password).strength)
                                            )}
                                            style={{ 
                                                width: `${
                                                    validatePassword(formData.password).strength === 'strong' ? 100 : 
                                                    validatePassword(formData.password).strength === 'medium' ? 66 : 33
                                                }%` 
                                            }}
                                        />
                                    </div>
                                </div>
                                
                                {/* Lista de requisitos */}
                                <div className="space-y-1.5">
                                    <p className="text-xs font-medium text-muted-foreground">Requisitos:</p>
                                    {validatePassword(formData.password).requirements.map((req) => (
                                        <div key={req.id} className="flex items-center gap-2 text-xs">
                                            {req.met ? (
                                                <Check className="h-3.5 w-3.5 text-green-600 flex-shrink-0" />
                                            ) : (
                                                <X className="h-3.5 w-3.5 text-muted-foreground/50 flex-shrink-0" />
                                            )}
                                            <span className={cn(
                                                req.met ? "text-green-600" : "text-muted-foreground"
                                            )}>
                                                {req.label}
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        )}
                        
                        {errors.password && <p className="text-sm text-destructive mt-1">{errors.password}</p>}
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="confirmPassword">Confirmar contraseña <span className="text-destructive">*</span></Label>
                        <div className="relative">
                            <Input id="confirmPassword" type={showPassword ? "text" : "password"} placeholder="Ingresa nuevamente la contraseña" value={formData.confirmPassword || ''} onChange={e => handleInputChange('confirmPassword', e.target.value)} className={cn("pr-10", errors.confirmPassword && "border-destructive")} />
                            <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 h-8 w-8 -translate-y-1/2" onClick={() => setShowPassword(!showPassword)}>
                                {showPassword ? <EyeOff className="h-4 w-4"/> : <Eye className="h-4 w-4"/>}
                            </Button>
                        </div>
                        {errors.confirmPassword && <p className="text-sm text-destructive mt-1">{errors.confirmPassword}</p>}
                    </div>

                </CardContent>
                <CardFooter className="flex-col items-stretch space-y-4">
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Crear Cuenta
                    </Button>
                     <div className="text-center pt-4">
                        <Link href="/iniciar-sesion" className="text-sm text-primary hover:underline font-medium">
                            ¿Ya tienes una cuenta? Inicia sesión
                        </Link>
                    </div>
                </CardFooter>
            </Card>
        </div>
    )
}

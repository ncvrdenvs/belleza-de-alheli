'use client';

import React, { useState, useMemo } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, Save, ArrowLeft, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Image from "next/image";
import { useFirestore, FirestorePermissionError, useCollection, useMemoFirebase } from "@/firebase";
import { collection, addDoc, serverTimestamp, query, where } from "firebase/firestore";
import { useNotification } from "@/context/notification-context";
import { cn, formatCurrency } from "@/lib/utils";
import { errorEmitter } from "@/firebase/error-emitter";
import { useRouter } from "next/navigation";
import { classification, mainCategories, ageGroups } from '@/lib/data/product-classification';
import { ProductData, Brand } from '@/types';
import { Switch } from "@/components/ui/switch";

const initialProductData: Omit<ProductData, 'id' | 'createdAt' | 'updatedAt'> = {
    name: '',
    model: '',
    code: '',
    description: '',
    value: 0,
    salePrice: 0,
    enabled: true,
    brandId: '',
    stock: 1,
    minStock: 10,
    category1: '',
    category2: '',
    category3: '',
    ageGroup: '',
    imagePreview: null,
    variants: [],
};

export default function CreateProductPage() {
    const firestore = useFirestore();
    const router = useRouter();
    const { showNotification } = useNotification();
    
    const [currentStep, setCurrentStep] = useState(1);
    const totalSteps = 3;

    const [productData, setProductData] = useState(initialProductData);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [hasSalePrice, setHasSalePrice] = useState(false);
    
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    const [isSaving, setIsSaving] = useState(false);

    const brandsRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'brands'), where('estado', '==', 'Activo'));
    }, [firestore]);
    const { data: brands, isLoading: isLoadingBrands } = useCollection<Brand>(brandsRef);
    
    const handleInputChange = (field: keyof typeof productData, value: any) => {
        setProductData(prev => ({ ...prev, [field]: value }));
        if (errors[field]) setErrors(prev => ({ ...prev, [field]: '' }));
    };

    const handleSalePriceToggle = (checked: boolean) => {
        setHasSalePrice(checked);
        if (!checked) {
            handleInputChange('salePrice', 0);
            setErrors(prev => ({...prev, salePrice: ''}));
        }
    };

    const handleBrandChange = (brandId: string) => {
        setProductData(prev => ({ ...prev, brandId }));
        if (errors.brandId) setErrors(prev => ({ ...prev, brandId: '' }));
    };
    
    const handleCategoryChange = (level: 1 | 2, value: string) => {
        if (level === 1) {
            setProductData(prev => ({...prev, category1: value, category2: ''}));
        } else if (level === 2) {
            setProductData(prev => ({...prev, category2: value}));
        }
    }

    const subCategories = useMemo(() => {
        if (productData.category1) {
            return (classification as any)[productData.category1] || [];
        }
        return [];
    }, [productData.category1]);
    
    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
             if (file.size > 200 * 1024) { // 200KB limit
                setErrors(prev => ({...prev, imagePreview: 'La imagen no debe pesar más de 200KB.'}));
                showNotification({
                    type: 'error',
                    title: 'Imagen Demasiado Grande',
                    message: 'Por favor, elige una imagen de menos de 200KB.',
                });
                return;
            }
            if(errors.imagePreview) setErrors(prev => ({...prev, imagePreview: ''}));
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setImagePreview(result);
                setProductData(prev => ({ ...prev, imagePreview: result }));
            };
            reader.readAsDataURL(file);
        }
    };
    
    const validateStep1 = () => {
        let hasError = false;
        const newErrors = { ...errors };
        if (!productData.name.trim()) { newErrors.name = 'Debe ingresar un nombre para el producto'; hasError = true; }
        if (!productData.model.trim()) { newErrors.model = 'Debe ingresar un modelo para el producto'; hasError = true; }
        if (!productData.brandId) { newErrors.brandId = 'Debe seleccionar una marca'; hasError = true; }
        if (!imagePreview) { newErrors.imagePreview = 'Debe adjuntar una imagen'; hasError = true; }
        setErrors(newErrors);
        return !hasError;
    };
    
    const validateStep3 = () => {
        let hasError = false;
        const newErrors = { ...errors };
        if (!productData.value || productData.value < 1) { newErrors.value = 'El valor debe ser al menos 1.'; hasError = true; }
        if (productData.stock < productData.minStock) { newErrors.stock = 'El stock no puede ser menor que el stock mínimo.'; hasError = true; }
        if (hasSalePrice && (!productData.salePrice || productData.salePrice < 1)) {
            newErrors.salePrice = "El precio de oferta debe ser al menos 1.";
            hasError = true;
        } else if (hasSalePrice && productData.salePrice && productData.value && productData.salePrice >= productData.value) {
            newErrors.salePrice = "El precio de oferta debe ser menor al precio normal.";
            hasError = true;
        }
        setErrors(newErrors);
        return !hasError;
    };

    const handleNext = () => {
        if (currentStep === 1) {
            if (validateStep1()) {
                setCurrentStep(2);
            }
        } else if (currentStep < totalSteps) {
            setCurrentStep(currentStep + 1);
        }
    };
    
    const handleBack = () => {
        setCurrentStep(prev => Math.max(1, prev - 1));
    };

    const handleSave = () => {
        if (currentStep !== totalSteps) {
            handleNext();
            return;
        }

        if (!validateStep1() || !validateStep3()) {
            showNotification({ type: "error", title: "Error", message: "Por favor, complete todos los campos obligatorios y corrija los errores." });
            if (!validateStep1()) setCurrentStep(1);
            else if (!validateStep3()) setCurrentStep(3);
            return;
        }

        if (!firestore) return;

        setIsSaving(true);
        
        const selectedBrand = brands?.find(b => b.id === productData.brandId);

        const dataToSave = {
            ...productData,
            brandName: selectedBrand?.name || '', // Denormalize brand name
            value: Number(productData.value) || 0,
            salePrice: hasSalePrice ? Number(productData.salePrice) : 0,
            stock: Number(productData.stock) || 1,
            minStock: Number(productData.minStock) || 10,
            imagePreview: imagePreview,
            enabled: productData.enabled,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
        };


        addDoc(collection(firestore, 'products'), dataToSave)
            .then((docRef) => {
                showNotification({ type: "success", title: "Modelo creado", message: "El nuevo modelo se ha guardado correctamente." });
                router.push(`/admin/products/editar/${docRef.id}`);
            })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: 'products',
                    operation: 'create',
                    requestResourceData: dataToSave,
                }));
            })
            .finally(() => {
                setIsSaving(false);
            });
    };
    
    const steps = [
        { id: 1, name: 'Información Básica' },
        { id: 2, name: 'Clasificación' },
        { id: 3, name: 'Precio y Stock' },
    ];


    return (
        <div className="flex-1 space-y-4">
             <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Crear Nuevo Producto</h1>
                 <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver al listado
                </Button>
            </div>
            
            <div className="space-y-6">
                 <Card>
                    <CardHeader>
                        <CardTitle>Crear Modelo</CardTitle>
                        <CardDescription>Sigue los pasos para agregar un nuevo producto a tu inventario.</CardDescription>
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

                        <div className={cn(currentStep !== 1 && "hidden")}>
                            <div className="space-y-8">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="name"><span className="text-destructive">*</span> Nombre</Label>
                                        <Input 
                                            id="name" 
                                            placeholder="Ej: Labial Líquido Mate" 
                                            value={productData.name} 
                                            onChange={e => handleInputChange('name', e.target.value)}
                                            className={errors.name ? 'border-destructive' : ''}
                                        />
                                        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="model"><span className="text-destructive">*</span> Modelo</Label>
                                        <Input 
                                            id="model" 
                                            placeholder="Ej: Velvet Kiss" 
                                            value={productData.model} 
                                            onChange={e => handleInputChange('model', e.target.value)}
                                            className={errors.model ? 'border-destructive' : ''}
                                        />
                                        {errors.model && <p className="text-sm text-destructive mt-1">{errors.model}</p>}
                                    </div>
                                </div>
                                 <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="brandId"><span className="text-destructive">*</span> Marca</Label>
                                        <Select value={productData.brandId} onValueChange={handleBrandChange} disabled={isLoadingBrands}>
                                            <SelectTrigger className={errors.brandId ? 'border-destructive' : ''}>
                                                <SelectValue placeholder={isLoadingBrands ? "Cargando marcas..." : "Seleccione una marca"} />
                                            </SelectTrigger>
                                            <SelectContent>
                                                {brands?.map(brand => (
                                                    <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>
                                                ))}
                                            </SelectContent>
                                        </Select>
                                        {errors.brandId && <p className="text-sm text-destructive mt-1">{errors.brandId}</p>}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="code">Código</Label>
                                        <Input id="code" placeholder="Ej: LVM-RP-01" value={productData.code} onChange={e => handleInputChange('code', e.target.value)} />
                                    </div>
                                </div>
                                <div className="space-y-2">
                                    <h3 className="font-medium text-base mb-2">Descripción del Modelo</h3>
                                    <Textarea id="description" placeholder="Ingrese una descripción detallada del modelo..." rows={5} value={productData.description} onChange={e => handleInputChange('description', e.target.value)} />
                                </div>
                                <div className="space-y-2">
                                <Label htmlFor="dropzone-file"><span className="text-destructive">*</span> Adjuntar Imagen</Label>
                                {imagePreview ? (
                                    <div className="space-y-4">
                                        <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-md border">
                                            <Image src={imagePreview} alt="Vista previa de la imagen" fill className="object-contain"/>
                                        </div>
                                        <Button variant="outline" className="w-full max-w-sm" onClick={() => {
                                            setImagePreview(null);
                                            const fileInput = document.getElementById('dropzone-file') as HTMLInputElement;
                                            if(fileInput) fileInput.value = '';
                                        }}>Cambiar Imagen</Button>
                                    </div>
                                ) : (
                                    <div className="flex items-center justify-center w-full">
                                        <Label htmlFor="dropzone-file" className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/70 ${errors.imagePreview ? 'border-destructive' : ''}`}>
                                            <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                                                <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
                                                <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click para subir</span> o arrastra y suelta</p>
                                                <p className="text-xs text-muted-foreground">PNG, JPG, etc. (MÁX. 200KB)</p>
                                            </div>
                                            <Input id="dropzone-file" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                                        </Label>
                                    </div> 
                                )}
                                {errors.imagePreview && <p className="text-sm text-destructive mt-1">{errors.imagePreview}</p>}
                                </div>
                            </div>
                        </div>
                        
                        <div className={cn(currentStep !== 2 && "hidden", "space-y-8")}>
                            <div className="space-y-6">
                                <h3 className="font-medium text-base">Clasificación</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                    <div className="space-y-2">
                                        <Label>Categoría Principal</Label>
                                        <Select value={productData.category1} onValueChange={value => handleCategoryChange(1, value)}>
                                            <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                                            <SelectContent>
                                                {mainCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                    <div className="space-y-2">
                                        <Label>Subcategoría</Label>
                                        <Select value={productData.category2} onValueChange={value => handleCategoryChange(2, value)} disabled={!productData.category1}>
                                            <SelectTrigger><SelectValue placeholder={productData.category1 ? "Seleccione" : "..."} /></SelectTrigger>
                                            <SelectContent>
                                                {subCategories.map((cat: string) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                     <div className="space-y-2">
                                        <Label>Tipo de Edad</Label>
                                        <Select value={productData.ageGroup} onValueChange={value => handleInputChange('ageGroup', value)}>
                                            <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                                            <SelectContent>
                                                {ageGroups.map(group => <SelectItem key={group} value={group}>{group}</SelectItem>)}
                                            </SelectContent>
                                        </Select>
                                    </div>
                                </div>
                            </div>
                        </div>
                        
                        <div className={cn(currentStep !== 3 && "hidden", "space-y-8")}>
                             <div className="space-y-6">
                                <h3 className="font-medium text-base">Precios y Stock</h3>
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                                     <div className="space-y-2">
                                        <Label htmlFor="value"><span className="text-destructive">*</span> Precio Normal</Label>
                                        <div className="relative">
                                            <Input 
                                                id="value"
                                                type="text"
                                                value={formatCurrency(productData.value)}
                                                onChange={e => {
                                                    const rawValue = e.target.value.replace(/[^0-9]/g, '');
                                                    handleInputChange('value', parseInt(rawValue, 10) || 0);
                                                }}
                                                placeholder="0"
                                                className={cn('pr-8', errors.value ? 'border-destructive' : '')}
                                            />
                                        </div>
                                        {errors.value && <p className="text-sm text-destructive mt-1">{errors.value}</p>}
                                    </div>
                                    <div className="flex items-center space-x-2 pb-2">
                                        <Switch
                                            id="sale-price-switch"
                                            checked={hasSalePrice}
                                            onCheckedChange={handleSalePriceToggle}
                                        />
                                        <Label htmlFor="sale-price-switch">Activar Precio de Oferta</Label>
                                    </div>
                                </div>
                                 {hasSalePrice && (
                                    <div className="space-y-2">
                                        <Label htmlFor="salePrice">Precio de Oferta</Label>
                                        <div className="relative">
                                            <Input 
                                                id="salePrice"
                                                type="text"
                                                value={formatCurrency(productData.salePrice || 0)}
                                                onChange={e => {
                                                    const rawValue = e.target.value.replace(/[^0-9]/g, '');
                                                    handleInputChange('salePrice', parseInt(rawValue, 10) || 0);
                                                }}
                                                placeholder="0"
                                                className={cn('pr-8', errors.salePrice ? 'border-destructive' : '')}
                                            />
                                        </div>
                                        {errors.salePrice && <p className="text-sm text-destructive mt-1">{errors.salePrice}</p>}
                                    </div>
                                )}
                                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                    <div className="space-y-2">
                                        <Label htmlFor="stock">Stock</Label>
                                        <Input 
                                            id="stock" 
                                            type="number" 
                                            min="0"
                                            value={productData.stock} 
                                            onChange={e => handleInputChange('stock', parseInt(e.target.value) || 0)} 
                                            placeholder="0"
                                            className={errors.stock ? 'border-destructive' : ''}
                                            
                                        />
                                    </div>
                                     <div className="space-y-2">
                                        <Label htmlFor="minStock">Stock Mínimo</Label>
                                        <Input 
                                            id="minStock" 
                                            type="number" 
                                            min="0"
                                            value={productData.minStock} 
                                            onChange={e => handleInputChange('minStock', parseInt(e.target.value) || 0)} 
                                            placeholder="10"
                                            className={errors.stock ? 'border-destructive' : ''}
                                        />
                                    </div>
                                </div>
                                {errors.stock && <p className="text-sm text-destructive mt-1">{errors.stock}</p>}
                            </div>
                        </div>

                    </CardContent>
                    <CardFooter className="flex justify-end gap-2">
                        {currentStep === 1 && (
                            <Button variant="outline" onClick={() => router.push('/admin/products')}>Cancelar</Button>
                        )}
                        {currentStep > 1 && (
                            <Button variant="outline" onClick={handleBack}>Atrás</Button>
                        )}
                        {currentStep < totalSteps ? (
                            <Button onClick={handleNext}>Siguiente</Button>
                        ) : (
                            <Button onClick={handleSave} disabled={isSaving}>
                                {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                                Guardar Modelo
                            </Button>
                        )}
                    </CardFooter>
                 </Card>
            </div>
        </div>
    )
}

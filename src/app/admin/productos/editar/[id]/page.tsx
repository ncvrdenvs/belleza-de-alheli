'use client';

import React, { useState, useMemo, useEffect } from "react";
import Link from 'next/link';
import { Card, CardContent, CardHeader, CardTitle, CardFooter, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, Save, ArrowLeft, Loader2, Trash2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import Image from "next/image";
import { useFirestore, FirestorePermissionError, useCollection, useDoc, useMemoFirebase } from "@/firebase";
import { collection, doc, updateDoc, serverTimestamp, query, where } from "firebase/firestore";
import { useNotification } from "@/context/notification-context";
import { cn, formatCurrency } from "@/lib/utils";
import { errorEmitter } from "@/firebase/error-emitter";
import { useRouter, useParams } from "next/navigation";
import { classification, mainCategories, ageGroups } from '@/lib/data/product-classification';
import { ProductData, Brand } from '@/types';
import { Breadcrumb, BreadcrumbItem, BreadcrumbLink, BreadcrumbList, BreadcrumbPage, BreadcrumbSeparator } from "@/components/ui/breadcrumb";
import { Skeleton } from "@/components/ui/skeleton";
import { Empty } from "@/components/ui/empty";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Switch } from "@/components/ui/switch";


export default function EditProductPage() {
    const firestore = useFirestore();
    const router = useRouter();
    const params = useParams();
    const { id } = params as { id: string };
    const { showNotification } = useNotification();
    
    const [isSaving, setIsSaving] = useState(false);
    const [errors, setErrors] = useState<{ [key: string]: string }>({});

    // Fetch product data
    const productDocRef = useMemoFirebase(() => {
        if (!firestore || !id) return null;
        return doc(firestore, 'products', id);
    }, [firestore, id]);
    const { data: product, isLoading: isLoadingProduct, error: productError } = useDoc<ProductData>(productDocRef);

    // Fetch active brands
    const brandsRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'brands'), where('estado', '==', 'Activo'));
    }, [firestore]);
    const { data: brands, isLoading: isLoadingBrands } = useCollection<Brand>(brandsRef);
    
    // State for the editable product
    const [editableProduct, setEditableProduct] = useState<Partial<ProductData> | null>(null);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    const [hasSalePrice, setHasSalePrice] = useState(false);
    
    useEffect(() => {
        if (product) {
            setEditableProduct(product);
            setImagePreview(product.imagePreview || null);
            if (product.salePrice && product.salePrice > 0) {
                setHasSalePrice(true);
            }
        }
    }, [product]);

    const handleInputChange = (field: keyof ProductData, value: any) => {
        setEditableProduct(prev => prev ? { ...prev, [field]: value } : null);
        if (errors[field]) setErrors(p => ({ ...p, [field]: '' }));
    };

    const handleSalePriceToggle = (checked: boolean) => {
        setHasSalePrice(checked);
        if (!checked) {
            handleInputChange('salePrice', 0); // Reset sale price when toggled off
            setErrors(p => ({ ...p, salePrice: ''}));
        }
    }


    const handleCategoryChange = (level: 1 | 2, value: string) => {
        if (level === 1) {
            setEditableProduct(prev => prev ? {...prev, category1: value, category2: ''} : null);
        } else if (level === 2) {
             setEditableProduct(prev => prev ? {...prev, category2: value} : null);
        }
    }

    const subCategories = useMemo(() => {
        if (editableProduct?.category1) {
            return (classification as any)[editableProduct.category1] || [];
        }
        return [];
    }, [editableProduct?.category1]);
    
    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
             if (file.size > 200 * 1024) { // 200KB limit
                setErrors(p => ({...p, imagePreview: 'La imagen no debe pesar más de 200KB.'}));
                return;
            }
            const reader = new FileReader();
            reader.onloadend = () => {
                const result = reader.result as string;
                setImagePreview(result);
                setEditableProduct(prev => prev ? { ...prev, imagePreview: result } : null);
                setErrors(p => ({...p, imagePreview: ''}));
            };
            reader.readAsDataURL(file);
        }
    };

    const validateForm = () => {
        let hasError = false;
        const newErrors: { [key: string]: string } = {};

        if (!editableProduct?.name?.trim()) { newErrors.name = 'Debe ingresar un nombre.'; hasError = true; }
        if (!editableProduct?.model?.trim()) { newErrors.model = 'Debe ingresar un modelo.'; hasError = true; }
        if (!editableProduct?.brandId) { newErrors.brandId = 'Debe seleccionar una marca.'; hasError = true; }
        if (editableProduct && editableProduct.value < 1) { newErrors.value = 'El valor debe ser al menos 1.'; hasError = true; }
        if (hasSalePrice && (!editableProduct?.salePrice || editableProduct.salePrice < 1)) {
            newErrors.salePrice = "El precio de oferta debe ser al menos 1.";
            hasError = true;
        } else if (hasSalePrice && editableProduct?.salePrice && editableProduct.value && editableProduct.salePrice >= editableProduct.value) {
            newErrors.salePrice = "El precio de oferta debe ser menor al precio normal.";
            hasError = true;
        }
        if (editableProduct && editableProduct.stock < editableProduct.minStock) { newErrors.stock = 'El stock no puede ser menor que el stock mínimo.'; hasError = true; }
        
        setErrors(newErrors);
        return !hasError;
    }

    const handleSaveChanges = () => {
        if (!validateForm() || !productDocRef || !editableProduct) {
            showNotification({ type: "error", title: "Error", message: "Por favor, complete todos los campos obligatorios." });
            return;
        }

        setIsSaving(true);
        const selectedBrand = brands?.find(b => b.id === editableProduct.brandId);
        
        const dataToUpdate = {
            ...editableProduct,
            brandName: selectedBrand?.name || '', // Denormalize brand name
            salePrice: hasSalePrice ? editableProduct.salePrice : 0,
            updatedAt: serverTimestamp()
        };

        updateDoc(productDocRef, dataToUpdate)
            .then(() => {
                showNotification({ type: "success", title: "Producto actualizado", message: "El producto se ha actualizado correctamente." });
                router.push('/admin/products');
            })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: productDocRef.path,
                    operation: 'update',
                    requestResourceData: dataToUpdate,
                }));
            })
            .finally(() => setIsSaving(false));
    };

    if (isLoadingProduct || isLoadingBrands) {
        return (
            <div className="space-y-4">
                 <Skeleton className="h-8 w-1/2" />
                 <Card>
                     <CardHeader><Skeleton className="h-6 w-1/3" /></CardHeader>
                     <CardContent><Skeleton className="h-64 w-full" /></CardContent>
                 </Card>
            </div>
        );
    }
    
    if (productError || !editableProduct) {
         return (
             <Empty
                title="Producto no encontrado"
                description="No se pudo cargar el producto que intentas editar."
                action={<Button variant="outline" onClick={() => router.push('/admin/products')}>Volver al listado</Button>}
            />
         )
    }

    return (
        <div className="flex-1 space-y-4">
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
                            <Link href="/admin/products">Productos</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbPage>Editar</BreadcrumbPage>
                    </BreadcrumbItem>
                </BreadcrumbList>
            </Breadcrumb>
            
            <div className="flex items-center justify-between">
                <h1 className="text-lg font-semibold md:text-2xl">Editando: {product.name}</h1>
                 <Button variant="outline" size="sm" onClick={() => router.back()}>
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Volver
                </Button>
            </div>
            
            <Tabs defaultValue="basic">
                <TabsList>
                    <TabsTrigger value="basic">Información Básica</TabsTrigger>
                    <TabsTrigger value="classification">Clasificación</TabsTrigger>
                    <TabsTrigger value="pricing">Precios y Stock</TabsTrigger>
                    <TabsTrigger value="variants" disabled>Variantes</TabsTrigger>
                </TabsList>
                <Card>
                    <CardContent className="p-6">
                        <TabsContent value="basic" className="mt-0 space-y-6">
                             <div className="space-y-2">
                                <Label htmlFor="name"><span className="text-destructive">*</span> Nombre</Label>
                                <Input id="name" value={editableProduct.name || ''} onChange={e => handleInputChange('name', e.target.value)} className={cn(errors.name && 'border-destructive')} />
                                {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                            </div>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="model"><span className="text-destructive">*</span> Modelo</Label>
                                    <Input id="model" value={editableProduct.model || ''} onChange={e => handleInputChange('model', e.target.value)} className={cn(errors.model && 'border-destructive')} />
                                    {errors.model && <p className="text-sm text-destructive mt-1">{errors.model}</p>}
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="brandId"><span className="text-destructive">*</span> Marca</Label>
                                    <Select value={editableProduct.brandId || ''} onValueChange={(value) => handleInputChange('brandId', value)} disabled={isLoadingBrands}>
                                        <SelectTrigger className={cn(errors.brandId && 'border-destructive')}>
                                            <SelectValue placeholder={isLoadingBrands ? "Cargando..." : "Seleccione"} />
                                        </SelectTrigger>
                                        <SelectContent>
                                            {brands?.map(brand => <SelectItem key={brand.id} value={brand.id}>{brand.name}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                    {errors.brandId && <p className="text-sm text-destructive mt-1">{errors.brandId}</p>}
                                </div>
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="description">Descripción</Label>
                                <Textarea id="description" value={editableProduct.description || ''} onChange={e => handleInputChange('description', e.target.value)} rows={5} />
                            </div>
                             <div className="space-y-2">
                                <Label htmlFor="dropzone-file">Imagen Principal</Label>
                                {imagePreview ? (
                                    <div className="space-y-4">
                                        <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-md border">
                                            <Image src={imagePreview} alt="Vista previa" fill className="object-contain"/>
                                        </div>
                                        <Button variant="outline" className="w-full max-w-sm" onClick={() => { setImagePreview(null); }}>Cambiar Imagen</Button>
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
                        </TabsContent>
                        <TabsContent value="classification" className="mt-0 space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                                <div className="space-y-2">
                                    <Label>Categoría Principal</Label>
                                    <Select value={editableProduct.category1 || ''} onValueChange={value => handleCategoryChange(1, value)}>
                                        <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                                        <SelectContent>
                                            {mainCategories.map(cat => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Subcategoría</Label>
                                    <Select value={editableProduct.category2 || ''} onValueChange={value => handleCategoryChange(2, value)} disabled={!editableProduct.category1}>
                                        <SelectTrigger><SelectValue placeholder={editableProduct.category1 ? "Seleccione" : "..."} /></SelectTrigger>
                                        <SelectContent>
                                            {subCategories.map((cat: string) => <SelectItem key={cat} value={cat}>{cat}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                                <div className="space-y-2">
                                    <Label>Tipo de Edad</Label>
                                    <Select value={editableProduct.ageGroup || ''} onValueChange={value => handleInputChange('ageGroup', value)}>
                                        <SelectTrigger><SelectValue placeholder="Seleccione" /></SelectTrigger>
                                        <SelectContent>
                                            {ageGroups.map(group => <SelectItem key={group} value={group}>{group}</SelectItem>)}
                                        </SelectContent>
                                    </Select>
                                </div>
                            </div>
                        </TabsContent>
                         <TabsContent value="pricing" className="mt-0 space-y-6">
                             <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-end">
                                <div className="space-y-2">
                                    <Label htmlFor="value"><span className="text-destructive">*</span> Precio Normal</Label>
                                    <div className="relative">
                                        <Input 
                                            id="value"
                                            type="text"
                                            value={formatCurrency(editableProduct.value || 0)}
                                            onChange={e => handleInputChange('value', Number(e.target.value.replace(/[^0-9]/g, '')))}
                                            className={cn('pr-8', errors.value && 'border-destructive')}
                                        />
                                    </div>
                                    {errors.value && <p className="text-sm text-destructive mt-1">{errors.value}</p>}
                                </div>
                                <div className="flex items-center space-x-2 pb-2">
                                    <Switch id="sale-price-switch" checked={hasSalePrice} onCheckedChange={handleSalePriceToggle} />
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
                                            value={formatCurrency(editableProduct.salePrice || 0)} 
                                            onChange={e => handleInputChange('salePrice', Number(e.target.value.replace(/[^0-9]/g, '')))} 
                                            className={cn('pr-8', errors.salePrice && 'border-destructive')}
                                            placeholder="0"
                                        />
                                    </div>
                                     {errors.salePrice && <p className="text-sm text-destructive mt-1">{errors.salePrice}</p>}
                                </div>
                            )}
                             <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                                <div className="space-y-2">
                                    <Label htmlFor="stock">Stock Total</Label>
                                    <Input id="stock" type="number" min="0" value={editableProduct.stock || 0} onChange={e => handleInputChange('stock', parseInt(e.target.value) || 0)} className={cn(errors.stock && 'border-destructive')} />
                                </div>
                                <div className="space-y-2">
                                    <Label htmlFor="minStock">Stock Mínimo</Label>
                                    <Input id="minStock" type="number" min="0" value={editableProduct.minStock || 0} onChange={e => handleInputChange('minStock', parseInt(e.target.value) || 0)} />
                                </div>
                            </div>
                            {errors.stock && <p className="text-sm text-destructive mt-1">{errors.stock}</p>}
                            <div className="flex items-center space-x-2 pt-4">
                                <Switch id="enabled" checked={editableProduct.enabled} onCheckedChange={(checked) => handleInputChange('enabled', checked)} />
                                <Label htmlFor="enabled">Publicado en la tienda</Label>
                            </div>
                         </TabsContent>
                          <TabsContent value="variants" className="mt-0">
                                <Empty
                                    title="Próximamente: Variantes"
                                    description="Aquí podrás gestionar las diferentes variantes de tu producto, como colores o tallas."
                                />
                         </TabsContent>
                    </CardContent>
                    <CardFooter className="flex justify-end gap-2">
                        <Button variant="outline" onClick={() => router.push('/admin/products')}>Cancelar</Button>
                        <Button onClick={handleSaveChanges} disabled={isSaving}>
                            {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                            Guardar Cambios
                        </Button>
                    </CardFooter>
                </Card>
            </Tabs>
        </div>
    )
}

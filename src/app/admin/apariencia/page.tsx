'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { UploadCloud, GripVertical, Trash2, Edit } from "lucide-react";
import { useNotification } from '@/context/notification-context';
import type { ImagePlaceholder } from '@/types';
import { initialCarouselImages } from '@/lib/data/carousel-images';
import NextImage from 'next/image';
import { Skeleton } from '@/components/ui/skeleton';
import { productTree as initialProductTreeData, type ProductTreeNode } from '@/lib/data/product-tree-data';
import { useFirestore, useDoc, useMemoFirebase, FirestorePermissionError } from '@/firebase';
import { doc, setDoc } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';

type CarouselItem = (ImagePlaceholder & { type?: 'image' }) | {
    id?: string;
    type: 'promo';
    title: string;
    subtitle: string;
    buttonText: string;
    href: string;
    imageUrl?: string;
    description?: string;
    imageHint?: string;
};

type AppearanceData = {
    carouselImages: CarouselItem[];
    categoryImages: ProductTreeNode[];
}

type ExtendedCarouselImage = CarouselItem & { 
    file?: File 
};

type ExtendedProductTreeNode = ProductTreeNode & {
    file?: File 
};


export default function AppearancePage() {
    const { showNotification } = useNotification();
    const firestore = useFirestore();
    const appearanceRef = useMemoFirebase(() => firestore ? doc(firestore, 'site_config', 'appearance') : null, [firestore]);
    const { data: appearanceData, isLoading: isLoadingAppearance } = useDoc<AppearanceData>(appearanceRef);
    const [images, setImages] = useState<ExtendedCarouselImage[]>([]);
    const [productTree, setProductTree] = useState<ExtendedProductTreeNode[]>([]);
    const [isSaving, setIsSaving] = useState(false);
    const carouselFileInputRef = useRef<HTMLInputElement>(null);
    const categoryFileInputRef = useRef<HTMLInputElement>(null);
    const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null);
    const [editingCarouselId, setEditingCarouselId] = useState<string | null>(null);
    const dragItem = useRef<number | null>(null);
    const dragOverItem = useRef<number | null>(null);
    
    useEffect(() => {
        if (appearanceData) {
            setImages(appearanceData.carouselImages || (initialCarouselImages.filter(item => item.type !== 'promo') as (ImagePlaceholder & {type: 'image'})[]));
            setProductTree(appearanceData.categoryImages || initialProductTreeData);
        } else if (!isLoadingAppearance) {
            setImages(initialCarouselImages.filter(item => item.type !== 'promo') as (ImagePlaceholder & {type: 'image'})[]);
            setProductTree(initialProductTreeData);
        }
    }, [appearanceData, isLoadingAppearance]);

    const saveAppearanceData = (data: AppearanceData) => {
        if (!appearanceRef) return Promise.reject("Firestore not available");
        
        return setDoc(appearanceRef, data, { merge: true })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: appearanceRef.path,
                    operation: 'write',
                    requestResourceData: data,
                }));
                throw error;
            });
    }


    const handleSaveChanges = useCallback(async () => {
        setIsSaving(true);
        try {
          
            // Carrusel: Las imágenes ya tienen imageUrl (base64 o URL), solo quitar el objeto file
            const updatedCarouselImages = images.map((img) => {
                const { file, ...rest } = img;
                return rest; // imageUrl ya está actualizado por FileReader
            });

            // Categorías: Las imágenes ya tienen image (base64 o URL), solo quitar el objeto file
            const updatedProductTree = productTree.map((cat) => {
                const extendedCat = cat as ExtendedProductTreeNode;
                const { file, ...rest } = extendedCat;
                return rest; // image ya está actualizado por FileReader
            });

            await saveAppearanceData({ 
                carouselImages: updatedCarouselImages, 
                categoryImages: updatedProductTree 
            });

            setImages(updatedCarouselImages);
            setProductTree(updatedProductTree);

            showNotification({
                type: 'success',
                title: "Cambios Guardados",
                message: "La apariencia ha sido actualizada correctamente.",
            });
        } catch (error) {
             console.error("Save error:", error);
             showNotification({
                type: 'error',
                title: "Error al Guardar",
                message: "No se pudieron guardar los cambios. Revisa tu conexión.",
            });
        } finally {
            setIsSaving(false);
        }
    }, [images, productTree, showNotification]);

    const handleResetCarouselToDefault = useCallback(async () => {
        if (!confirm('¿Estás seguro de que quieres restaurar las imágenes del carrusel a los valores iniciales? Esta acción no se puede deshacer.')) {
            return;
        }

        setIsSaving(true);
        try {
            // Include ALL initial carousel images (including promo items)
            const defaultImages = initialCarouselImages;
            
            await saveAppearanceData({ 
                carouselImages: defaultImages, 
                categoryImages: productTree.map(cat => {
                    const { file, ...rest } = cat as ExtendedProductTreeNode;
                    return rest;
                })
            });

            setImages(defaultImages);

            showNotification({
                type: 'success',
                title: "Carrusel Restaurado",
                message: "Las imágenes del carrusel han sido restauradas a los valores iniciales.",
            });
        } catch (error) {
            console.error("Reset error:", error);
            showNotification({
                type: 'error',
                title: "Error al Restaurar",
                message: "No se pudo restaurar el carrusel. Revisa tu conexión.",
            });
        } finally {
            setIsSaving(false);
        }
    }, [productTree, showNotification]);
    
    const handleCarouselFileChange = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (!files || files.length === 0) return;

        // Validar máximo de imágenes
        if (images.length >= 10) {
            showNotification({
                type: 'error',
                title: 'Límite Alcanzado',
                message: 'Solo puedes tener máximo 10 imágenes en el carrusel.',
            });
            return;
        }

        const file = files[0];
        if (file.size > 5 * 1024 * 1024) { 
            showNotification({
                type: 'error',
                title: 'Imagen Demasiado Grande',
                message: `La imagen "${file.name}" excede el límite de 5MB.`,
            });
            return;
        }

        try {
            const compressedBase64 = await compressImage(file);
            const newImage: ExtendedCarouselImage = {
                id: `carousel-custom-${Date.now()}`,
                description: file.name,
                imageUrl: compressedBase64, 
                imageHint: 'custom image',
                type: 'image',
                file: file 
            };
            setImages(prev => [...prev, newImage]);
        } catch (error) {
            showNotification({
                type: 'error',
                title: 'Error al Procesar Imagen',
                message: 'No se pudo comprimir la imagen',
            });
        }
    }, [showNotification, images.length]);

    // Función para comprimir imagen antes de convertir a base64
    const compressImage = (file: File): Promise<string> => {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                const img = new Image();
                img.onload = () => {
                    const canvas = document.createElement('canvas');
                    const ctx = canvas.getContext('2d');
                    
                    // Reducir tamaño para ahorrar espacio
                    const MAX_WIDTH = 800;
                    const MAX_HEIGHT = 800;
                    let width = img.width;
                    let height = img.height;

                    if (width > height) {
                        if (width > MAX_WIDTH) {
                            height *= MAX_WIDTH / width;
                            width = MAX_WIDTH;
                        }
                    } else {
                        if (height > MAX_HEIGHT) {
                            width *= MAX_HEIGHT / height;
                            height = MAX_HEIGHT;
                        }
                    }

                    canvas.width = width;
                    canvas.height = height;
                    ctx?.drawImage(img, 0, 0, width, height);
                    
                    // Convertir a base64 con calidad reducida
                    const compressedBase64 = canvas.toDataURL('image/jpeg', 0.7); // 70% calidad
                    resolve(compressedBase64);
                };
                img.onerror = reject;
                img.src = e.target?.result as string;
            };
            reader.onerror = reject;
            reader.readAsDataURL(file);
        });
    };

    const handleCarouselEdit = useCallback(async (event: React.ChangeEvent<HTMLInputElement>) => {
        if (!editingCarouselId) return;

        const files = event.target.files;
        if (!files || files.length === 0) return;
        
        const file = files[0];
        if (file.size > 5 * 1024 * 1024) {
            showNotification({
                type: 'error',
                title: 'Imagen Demasiado Grande',
                message: `La imagen "${file.name}" excede el límite de 5MB.`,
            });
            return;
        }

        try {
            const compressedBase64 = await compressImage(file);
            setImages(prevImages => prevImages.map(img => 
                img.id === editingCarouselId ? { 
                    ...img, 
                    imageUrl: compressedBase64, 
                    file: file 
                } as ExtendedCarouselImage : img
            ));
        } catch (error) {
            showNotification({
                type: 'error',
                title: 'Error al Procesar Imagen',
                message: 'No se pudo comprimir la imagen',
            });
        }
        setEditingCarouselId(null);
    }, [editingCarouselId, showNotification, compressImage]);

    const triggerCarouselEdit = (carouselId: string) => {
        setEditingCarouselId(carouselId);
        setTimeout(() => {
            carouselFileInputRef.current?.click();
        }, 0);
    }

    const handleCategoryFileChange = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
        if (!editingCategoryId) return;

        const files = event.target.files;
        if (!files || files.length === 0) return;
        
        const file = files[0];
         if (file.size > 5 * 1024 * 1024) {
            showNotification({
                type: 'error',
                title: 'Imagen Demasiado Grande',
                message: `La imagen "${file.name}" excede el límite de 5MB.`,
            });
            return;
        }

        const reader = new FileReader();
        reader.onload = (e) => {
            setProductTree(prevTree => prevTree.map(cat => 
                cat.id === editingCategoryId ? { 
                    ...cat, 
                    image: e.target?.result as string, 
                    file: file 
                } as ExtendedProductTreeNode : cat
            ));
        };
        reader.readAsDataURL(file);
        setEditingCategoryId(null);
    }, [editingCategoryId, showNotification]);

    const triggerCategoryUpload = (categoryId: string) => {
        setEditingCategoryId(categoryId);
        categoryFileInputRef.current?.click();
    }


    const handleRemoveImage = useCallback((idToRemove: string) => {
        // Validar mínimo de imágenes
        if (images.length <= 4) {
            showNotification({
                type: 'error',
                title: 'Mínimo Requerido',
                message: 'Debes tener al menos 4 imágenes en el carrusel.',
            });
            return;
        }
        setImages(prev => prev.filter(image => image.id !== idToRemove));
    }, [images.length, showNotification]);
    
    const handleDragStart = useCallback((e: React.DragEvent<HTMLDivElement>, position: number) => {
        dragItem.current = position;
    }, []);
    
    const handleDragEnter = useCallback((e: React.DragEvent<HTMLDivElement>, position: number) => {
        dragOverItem.current = position;
    }, []);

    const handleDrop = useCallback(() => {
        if (dragItem.current === null || dragOverItem.current === null) return;
        
        const newImages = [...images];
        const dragItemContent = newImages[dragItem.current];
        newImages.splice(dragItem.current, 1);
        newImages.splice(dragOverItem.current, 0, dragItemContent);
        
        dragItem.current = null;
        dragOverItem.current = null;
        
        setImages(newImages);
    }, [images]);

    return (
        <div className="space-y-6">
            <div className="flex items-center justify-between">
                <div>
                    <h1 className="text-2xl font-bold tracking-tight">Apariencia</h1>
                    <p className="text-muted-foreground">Personaliza el aspecto de tu tienda.</p>
                </div>
                 <Button onClick={handleSaveChanges} disabled={isSaving}>
                    {isSaving ? 'Guardando...' : 'Guardar Cambios'}
                </Button>
            </div>
            <div className="space-y-6">
                <Card>
                    <CardHeader>
                        <div className="flex items-center justify-between">
                            <div>
                                <CardTitle>Imágenes del Carrusel</CardTitle>
                                <CardDescription>
                                    Administra las imágenes del carrusel principal (mínimo 4, máximo 10 imágenes).
                                </CardDescription>
                            </div>
                            <Button 
                                variant="outline" 
                                onClick={handleResetCarouselToDefault} 
                                disabled={isSaving}
                                size="sm"
                            >
                                Restaurar Iniciales
                            </Button>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            {isLoadingAppearance ? (
                                Array.from({ length: 4 }).map((_, index) => (
                                    <Skeleton key={index} className="aspect-square w-full" />
                                ))
                            ) : (
                                images.map((image, index) => (
                                    <div 
                                        key={image.id} 
                                        className="flex flex-col items-center gap-2"
                                        draggable
                                        onDragStart={(e) => handleDragStart(e, index)}
                                        onDragEnter={(e) => handleDragEnter(e, index)}
                                        onDragEnd={handleDrop}
                                        onDragOver={(e) => e.preventDefault()}
                                    >
                                        <div className="relative w-full aspect-square rounded-md overflow-hidden bg-muted border group">
                                            {image.imageUrl && <NextImage src={image.imageUrl} alt={image.description || ''} fill className="object-cover" />}
                                            <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                                                <Button variant="secondary" size="icon" onClick={() => triggerCarouselEdit(image.id || `image-${index}`)}>
                                                    <Edit className="h-4 w-4" />
                                                </Button>
                                                <Button variant="destructive" size="icon" onClick={() => handleRemoveImage(image.id || `image-${index}`)} disabled={images.length <= 4}>
                                                    <Trash2 className="h-4 w-4" />
                                                </Button>
                                            </div>
                                            <div className="absolute top-2 left-2 bg-black/60 text-white text-xs px-2 py-1 rounded">
                                                {index + 1}
                                            </div>
                                        </div>
                                        <p className="text-sm font-medium text-center truncate w-full">
                                            {image.description || `Imagen ${index + 1}`}
                                        </p>
                                    </div>
                                ))
                            )}
                            {images.length < 10 && (
                                <div 
                                    className="flex flex-col items-center justify-center w-full aspect-square border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/70"
                                    onClick={() => carouselFileInputRef.current?.click()}
                                >
                                    <UploadCloud className="w-8 h-8 mb-2 text-muted-foreground" />
                                    <p className="text-xs text-muted-foreground text-center px-2">
                                        <span className="font-semibold">Subir imagen</span>
                                        <br />
                                        {images.length}/10
                                    </p>
                                </div>
                            )}
                            <input
                                ref={carouselFileInputRef}
                                id="carousel-dropzone-file"
                                type="file"
                                className="hidden"
                                accept="image/*"
                                onChange={editingCarouselId ? handleCarouselEdit : handleCarouselFileChange}
                                multiple={false}
                            />
                        </div>
                    </CardContent>
                </Card>
                <Card>
                    <CardHeader>
                        <CardTitle>Imágenes de Categorías</CardTitle>
                        <CardDescription>Visualiza y cambia las imágenes de las categorías principales.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
                            {productTree.map((category) => (
                            <div key={category.id} className="flex flex-col items-center gap-2">
                                <div className="relative w-full aspect-square rounded-md overflow-hidden bg-muted border group">
                                {category.image && (
                                    <NextImage
                                    src={category.image}
                                    alt={category.name}
                                    fill
                                    className="object-cover"
                                    sizes="(max-width: 768px) 50vw, (max-width: 1200px) 33vw, 20vw"
                                    />
                                )}
                                 <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                                    <Button variant="secondary" size="icon" onClick={() => triggerCategoryUpload(category.id)}>
                                        <Edit className="h-4 w-4" />
                                    </Button>
                                </div>
                                </div>
                                <p className="text-sm font-medium text-center">{category.name}</p>
                            </div>
                            ))}
                        </div>
                         <input
                            ref={categoryFileInputRef}
                            id="category-dropzone-file"
                            type="file"
                            className="hidden"
                            accept="image/*"
                            onChange={handleCategoryFileChange}
                            multiple={false}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
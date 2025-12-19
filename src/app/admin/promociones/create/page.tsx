
'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useFirestore, FirestorePermissionError, useCollection, useMemoFirebase } from '@/firebase';
import { addDoc, collection, serverTimestamp, Timestamp, query, orderBy, where } from 'firebase/firestore';
import {
  Card,
  CardContent,
  CardFooter,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from '@/components/ui/textarea';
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
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import Link from 'next/link';
import { useNotification } from '@/context/notification-context';
import { errorEmitter } from '@/firebase/error-emitter';
import { Save, CalendarIcon, Loader2, Home, Search, X, UploadCloud } from 'lucide-react';
import { cn } from '@/lib/utils';
import { es } from 'date-fns/locale';
import { format } from 'date-fns';
import { ProductData } from '@/types';
import { useDebounce } from 'use-debounce';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';

export default function CreatePromotionPage() {
    const router = useRouter();
    const firestore = useFirestore();
    const { showNotification } = useNotification();

    const [name, setName] = useState('');
    const [code, setCode] = useState('');
    const [description, setDescription] = useState('');
    const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
    const [discountValue, setDiscountValue] = useState<number | ''>('');
    const [status, setStatus] = useState<'active' | 'inactive'>('active');
    const [startDate, setStartDate] = useState<Date | undefined>(undefined);
    const [endDate, setEndDate] = useState<Date | undefined>(undefined);
    const [isFeatured, setIsFeatured] = useState(false);
    const [imagePreview, setImagePreview] = useState<string | null>(null);
    
    const [errors, setErrors] = useState<{ [key: string]: string }>({});
    const [isSaving, setIsSaving] = useState(false);
    
    const [selectedProducts, setSelectedProducts] = useState<ProductData[]>([]);
    const [productSearchTerm, setProductSearchTerm] = useState('');
    const [debouncedSearchQuery] = useDebounce(productSearchTerm, 300);

    const productsRef = useMemoFirebase(() => {
        if (!firestore) return null;
        return query(collection(firestore, 'products'), orderBy('name'));
    }, [firestore]);

    const { data: products, isLoading: isLoadingProducts } = useCollection<ProductData>(productsRef);

    const availableProducts = useMemo(() => {
        if (!products) return [];
        const selectedIds = new Set(selectedProducts.map(p => p.id));
        const filtered = products.filter(p => !selectedIds.has(p.id));
        
        if (debouncedSearchQuery) {
            return filtered.filter(p => p.name.toLowerCase().includes(debouncedSearchQuery.toLowerCase()));
        }
        return filtered;
    }, [products, selectedProducts, debouncedSearchQuery]);

    const handleSelectProduct = (product: ProductData) => {
        setSelectedProducts(prev => [...prev, product]);
        setErrors(p => ({ ...p, products: '' }));
    };

    const handleDeselectProduct = (productId: string) => {
        setSelectedProducts(prev => prev.filter(p => p.id !== productId));
    };

    const handleImageChange = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
             if (file.size > 200 * 1024) { // 200KB limit
                setErrors(p => ({ ...p, image: 'La imagen no debe pesar más de 200KB.' }));
                showNotification({
                    type: 'error',
                    title: 'Imagen Demasiado Grande',
                    message: 'Por favor, elige una imagen de menos de 200KB.',
                });
                return;
            }
            setErrors(p => ({ ...p, image: '' }));
            const reader = new FileReader();
            reader.onloadend = () => {
                setImagePreview(reader.result as string);
            };
            reader.readAsDataURL(file);
        }
    };


    const validateForm = () => {
        const newErrors: { [key: string]: string } = {};
        if (!name.trim()) newErrors.name = "El nombre de la promoción es obligatorio.";
        if (!code.trim()) newErrors.code = "El código es obligatorio.";
        if (discountValue === '' || discountValue <= 0) {
            newErrors.discountValue = "El valor del descuento debe ser mayor que 0.";
        }
        if (startDate && endDate && startDate > endDate) {
            newErrors.endDate = "La fecha de fin no puede ser anterior a la fecha de inicio.";
        }
        if (selectedProducts.length === 0) {
            newErrors.products = "Debes seleccionar al menos un producto.";
        }
        setErrors(newErrors);
        return Object.keys(newErrors).length === 0;
    }

    const handleSave = async () => {
        if (!validateForm() || !firestore) {
            showNotification({
                type: 'error',
                title: 'Error de Validación',
                message: 'Por favor, corrige los errores del formulario.'
            });
            return;
        }
        
        setIsSaving(true);
        const promotionData = {
            name,
            code,
            description,
            discountType,
            discountValue: Number(discountValue),
            status,
            startDate: startDate ? Timestamp.fromDate(startDate) : null,
            endDate: endDate ? Timestamp.fromDate(endDate) : null,
            productIds: selectedProducts.map(p => p.id),
            isFeatured: isFeatured,
            imageUrl: imagePreview,
            createdAt: serverTimestamp(),
        };

        const promotionsRef = collection(firestore, 'promotions');
        addDoc(promotionsRef, promotionData)
            .then(() => {
                showNotification({
                    type: 'success',
                    title: "Promoción Creada",
                    message: `La promoción "${name}" ha sido guardada.`,
                });
                router.push('/admin/promociones');
            })
            .catch(error => {
                errorEmitter.emit('permission-error', new FirestorePermissionError({
                    path: 'promotions',
                    operation: 'create',
                    requestResourceData: promotionData,
                }));
            })
            .finally(() => setIsSaving(false));
    };

    return (
        <div className="space-y-6">
            <Breadcrumb>
                <BreadcrumbList>
                    <BreadcrumbItem>
                         <BreadcrumbLink asChild>
                            <Link href="/admin" className="flex items-center gap-2"><Home className="h-4 w-4" /> Home</Link>
                        </BreadcrumbLink>
                    </BreadcrumbItem>
                    <BreadcrumbSeparator />
                    <BreadcrumbItem>
                        <BreadcrumbLink asChild>
                            <Link href="/admin/promociones">Promociones</Link>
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
            
            <div className="flex items-center justify-between">
                <h1 className="text-2xl font-bold tracking-tight">Crear Nueva Promoción</h1>
            </div>

            <Card>
                <CardContent className="p-6 space-y-6">
                    <div className="space-y-2">
                        <Label htmlFor="name"><span className="text-destructive">*</span> Nombre de la Promoción</Label>
                        <Input 
                            id="name" 
                            value={name} 
                            onChange={(e) => { setName(e.target.value); setErrors(p => ({...p, name: ''})) }}
                            placeholder="Ej: Venta de Verano"
                            className={errors.name ? 'border-destructive' : ''}
                        />
                        {errors.name && <p className="text-sm text-destructive mt-1">{errors.name}</p>}
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="code"><span className="text-destructive">*</span> Código del Cupón</Label>
                            <Input 
                                id="code" 
                                value={code} 
                                onChange={(e) => { setCode(e.target.value.toUpperCase()); setErrors(p => ({...p, code: ''})) }}
                                placeholder="Ej: VERANO20"
                                className={errors.code ? 'border-destructive' : ''}
                            />
                            {errors.code && <p className="text-sm text-destructive mt-1">{errors.code}</p>}
                        </div>
                         <div className="space-y-2">
                            <Label htmlFor="status">Estado</Label>
                             <Select 
                                value={status}
                                onValueChange={(value: 'active' | 'inactive') => setStatus(value)}
                            >
                                <SelectTrigger id="status">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="active">Activo</SelectItem>
                                    <SelectItem value="inactive">Inactivo</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                    <div className="space-y-2">
                        <Label htmlFor="description">Descripción</Label>
                        <Textarea id="description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Breve descripción de la promoción..."/>
                    </div>
                     <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="discountType">Tipo de Descuento</Label>
                             <Select 
                                value={discountType}
                                onValueChange={(value: 'percentage' | 'fixed') => setDiscountType(value)}
                            >
                                <SelectTrigger id="discountType">
                                    <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="percentage">Porcentaje (%)</SelectItem>
                                    <SelectItem value="fixed">Monto Fijo (CLP)</SelectItem>
                                </SelectContent>
                            </Select>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="discountValue"><span className="text-destructive">*</span> Valor del Descuento</Label>
                            <Input 
                                id="discountValue"
                                type="number"
                                value={discountValue}
                                onChange={(e) => { setDiscountValue(Number(e.target.value)); setErrors(p => ({...p, discountValue: ''})) }}
                                placeholder={discountType === 'percentage' ? 'Ej: 20' : 'Ej: 5000'}
                                className={errors.discountValue ? 'border-destructive' : ''}
                            />
                             {errors.discountValue && <p className="text-sm text-destructive mt-1">{errors.discountValue}</p>}
                        </div>
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                        <div className="space-y-2">
                            <Label htmlFor="startDate">Fecha de Inicio (opcional)</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !startDate && "text-muted-foreground"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {startDate ? format(startDate, "PPP", { locale: es }) : <span>Selecciona una fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={startDate} onSelect={setStartDate} initialFocus locale={es} />
                                </PopoverContent>
                            </Popover>
                        </div>
                        <div className="space-y-2">
                            <Label htmlFor="endDate">Fecha de Fin (opcional)</Label>
                            <Popover>
                                <PopoverTrigger asChild>
                                    <Button
                                    variant={"outline"}
                                    className={cn(
                                        "w-full justify-start text-left font-normal",
                                        !endDate && "text-muted-foreground",
                                        errors.endDate && "border-destructive"
                                    )}
                                    >
                                    <CalendarIcon className="mr-2 h-4 w-4" />
                                    {endDate ? format(endDate, "PPP", { locale: es }) : <span>Selecciona una fecha</span>}
                                    </Button>
                                </PopoverTrigger>
                                <PopoverContent className="w-auto p-0">
                                    <Calendar mode="single" selected={endDate} onSelect={(date) => { setEndDate(date); setErrors(p => ({...p, endDate: ''})) }} disabled={{ before: startDate }} initialFocus locale={es} />
                                </PopoverContent>
                            </Popover>
                             {errors.endDate && <p className="text-sm text-destructive mt-1">{errors.endDate}</p>}
                        </div>
                    </div>
                     <div className="space-y-2">
                        <Label htmlFor="dropzone-file">Imagen de la Promoción (opcional)</Label>
                        {imagePreview ? (
                            <div className="space-y-4">
                                <div className="relative aspect-video w-full max-w-sm overflow-hidden rounded-md border">
                                    <Image src={imagePreview} alt="Vista previa" fill className="object-contain"/>
                                </div>
                                <Button variant="outline" className="w-full max-w-sm" onClick={() => { setImagePreview(null); const fileInput = document.getElementById('dropzone-file') as HTMLInputElement; if(fileInput) fileInput.value = ''; }}>Cambiar Imagen</Button>
                            </div>
                        ) : (
                            <div className="flex items-center justify-center w-full">
                                <Label htmlFor="dropzone-file" className={`flex flex-col items-center justify-center w-full h-32 border-2 border-dashed rounded-lg cursor-pointer bg-muted/50 hover:bg-muted/70 ${errors.image ? 'border-destructive' : ''}`}>
                                    <div className="flex flex-col items-center justify-center pt-5 pb-6 text-center">
                                        <UploadCloud className="w-8 h-8 mb-4 text-muted-foreground" />
                                        <p className="mb-2 text-sm text-muted-foreground"><span className="font-semibold">Click para subir</span> o arrastra y suelta</p>
                                        <p className="text-xs text-muted-foreground">PNG, JPG, etc. (MÁX. 200KB)</p>
                                    </div>
                                    <Input id="dropzone-file" type="file" className="hidden" accept="image/*" onChange={handleImageChange} />
                                </Label>
                            </div> 
                        )}
                        {errors.image && <p className="text-sm text-destructive mt-1">{errors.image}</p>}
                    </div>
                    <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                            <Switch id="featured-switch" checked={isFeatured} onCheckedChange={setIsFeatured} />
                            <Label htmlFor="featured-switch">Destacar en página de inicio</Label>
                        </div>
                         <p className="text-sm text-muted-foreground">
                              Si se activa, esta promoción aparecerá en la sección "Oferta del Día" de la página principal.
                          </p>
                    </div>
                     <div className="space-y-4">
                        <div className="space-y-2">
                          <Label><span className="text-destructive">*</span> Aplicar a Productos</Label>
                          <p className="text-sm text-muted-foreground">
                              Selecciona los productos específicos a los que se aplicará este cupón.
                          </p>
                        </div>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div className="space-y-2">
                                <div className="relative">
                                    <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                                    <Input 
                                        placeholder="Buscar productos para agregar..."
                                        value={productSearchTerm}
                                        onChange={e => setProductSearchTerm(e.target.value)}
                                        className="pl-8"
                                    />
                                </div>
                                <div className="max-h-60 overflow-y-auto rounded-md border">
                                    {isLoadingProducts ? <p className="p-4 text-sm text-muted-foreground">Cargando productos...</p> : 
                                    availableProducts.map(product => (
                                        <div key={product.id} onClick={() => handleSelectProduct(product)} className="flex items-center gap-3 p-2 hover:bg-muted cursor-pointer">
                                            {product.imagePreview ? <Image src={product.imagePreview} alt={product.name} width={40} height={40} className="rounded-md" /> : <div className="h-10 w-10 bg-secondary rounded-md"></div>}
                                            <span className="text-sm font-medium flex-1 truncate">{product.name}</span>
                                        </div>
                                    ))}
                                    {availableProducts.length === 0 && !isLoadingProducts && <p className="p-4 text-sm text-muted-foreground">No hay más productos para agregar.</p>}
                                </div>
                            </div>
                            <div className="space-y-2">
                                <Label>Productos Seleccionados ({selectedProducts.length})</Label>
                                 <div className={cn("max-h-60 min-h-[10rem] overflow-y-auto rounded-md border p-2 space-y-2", errors.products && 'border-destructive')}>
                                     {selectedProducts.length > 0 ? selectedProducts.map(product => (
                                         <Badge key={product.id} variant="secondary" className="mr-2">
                                            {product.name}
                                            <button onClick={() => handleDeselectProduct(product.id)} className="ml-2 rounded-full p-0.5 hover:bg-destructive/20 text-destructive">
                                                <X className="h-3 w-3"/>
                                            </button>
                                         </Badge>
                                     )) : <p className="p-4 text-center text-sm text-muted-foreground">Selecciona al menos un producto.</p>}
                                 </div>
                                  {errors.products && <p className="text-sm text-destructive mt-1">{errors.products}</p>}
                            </div>
                        </div>
                    </div>
                </CardContent>
                <CardFooter className="flex justify-end gap-2">
                    <Button variant="outline" onClick={() => router.push('/admin/promociones')}>Cancelar</Button>
                    <Button onClick={handleSave} disabled={isSaving}>
                        {isSaving ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
                        Guardar Promoción
                    </Button>
                </CardFooter>
             </Card>
        </div>
    );
}

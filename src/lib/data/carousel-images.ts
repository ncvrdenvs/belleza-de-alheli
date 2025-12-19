
import type { ImagePlaceholder } from '@/types';

type CarouselItem = (ImagePlaceholder & { type?: 'image' }) | {
    id?: string;
    type: 'promo';
    title: string;
    subtitle: string;
    buttonText: string;
    href: string;
    imageUrl?: string; // Promo can have a background image
    description?: string;
    imageHint?: string;
};



export const initialCarouselImages: CarouselItem[] = [
    { 
        id: "makeup-1",
        type: 'image',
        description: "Colección de productos de maquillaje premium dispuestos elegantemente",
        imageUrl: "https://images.unsplash.com/photo-1512496015851-a90fb38ba796?w=1920&h=731&fit=crop&crop=center",
        imageHint: "makeup flatlay premium"
    },
    { 
        id: "skincare-1",
        type: 'image',
        description: "Productos de skincare con ingredientes naturales",
        imageUrl: "https://images.unsplash.com/photo-1556228720-195a672e8a03?w=1920&h=731&fit=crop&crop=center",
        imageHint: "skincare products natural"
    },
    { 
        id: "beauty-2",
        type: 'image',
        description: "Colección de productos de belleza coreana sobre fondo minimalista",
        imageUrl: "https://images.unsplash.com/photo-1596704017254-9b121068fb31?w=1920&h=731&fit=crop&crop=center",
        imageHint: "beauty products minimalist"
    },
    { 
        id: "cosmetics-1",
        type: 'image',
        description: "Cosméticos de alta calidad con envases elegantes",
        imageUrl: "https://images.unsplash.com/photo-1522335789203-aabd1fc54bc9?w=1920&h=731&fit=crop&crop=center",
        imageHint: "cosmetics elegant packaging"
    },
];

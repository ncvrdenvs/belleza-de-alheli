import Image from 'next/image';
import Link from 'next/link';
import { PlaceHolderImages } from '@/lib/data/placeholder-images';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight } from 'lucide-react';
import { Badge } from '@/components/ui/badge';

const blogPosts = [
  {
    id: 1,
    title: '5 Tendencias de Maquillaje que Debes Probar este Verano',
    excerpt: 'Desde piel luminosa hasta labios audaces, descubre los looks que dominarán la temporada. Te mostramos cómo lograrlos con nuestros productos estrella.',
    imageId: 'blog-1',
    category: 'Tendencias',
    date: '15 de junio de 2024',
  },
  {
    id: 2,
    title: 'La Guía Definitiva para el Smokey Eye Perfecto',
    excerpt: '¿El smokey eye te intimida? Con nuestra guía paso a paso y los productos adecuados, lograrás un look ahumado profesional en minutos.',
    imageId: 'blog-2',
    category: 'Tutoriales',
    date: '10 de junio de 2024',
  },
  {
    id: 3,
    title: 'Por Qué el Maquillaje Cruelty-Free es el Futuro',
    excerpt: 'Explora la importancia de elegir productos de belleza no testados en animales y cómo esto impacta positivamente en el mundo. Conoce nuestros compromisos.',
    imageId: 'blog-3',
    category: 'Sostenibilidad',
    date: '5 de junio de 2024',
  },
];

export default function BlogPage() {
  return (
    <div className="container mx-auto px-4 py-16 sm:px-6 lg:px-8">
      <div className="mb-12 text-center">
        <h1 className="font-headline text-4xl font-bold tracking-tight">Nuestro Blog de Belleza</h1>
        <p className="mt-2 max-w-2xl mx-auto text-lg text-muted-foreground">
          Inspiración, tutoriales y secretos del mundo del maquillaje.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
        {blogPosts.map((post) => {
          const image = PlaceHolderImages.find(img => img.id === post.imageId);
          return (
            <Card key={post.id} className="flex flex-col overflow-hidden group">
              <div className="relative aspect-video">
                {image && (
                  <Image
                    src={image.imageUrl}
                    alt={post.title}
                    fill
                    className="object-cover transition-transform duration-300 group-hover:scale-105"
                    sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    data-ai-hint={image.imageHint}
                  />
                )}
              </div>
              <CardHeader>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Badge variant="secondary">{post.category}</Badge>
                  <time dateTime={post.date}>{post.date}</time>
                </div>
                <CardTitle className="font-headline text-xl mt-2">
                  <Link href={`/blog/${post.id}`} className="hover:text-primary transition-colors">
                    {post.title}
                  </Link>
                </CardTitle>
              </CardHeader>
              <CardContent className="flex-grow">
                <p className="text-muted-foreground">{post.excerpt}</p>
              </CardContent>
              <CardFooter>
                <Link href={`/blog/${post.id}`} className="flex items-center font-semibold text-primary hover:underline">
                  Leer Más <ArrowRight className="ml-2 h-4 w-4" />
                </Link>
              </CardFooter>
            </Card>
          );
        })}
      </div>
    </div>
  );
}

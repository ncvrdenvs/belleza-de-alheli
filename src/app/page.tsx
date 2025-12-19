
import { HeroCarousel } from '@/components/pages/home/hero-carousel';
import { NewProducts } from '@/components/pages/home/new-products';
import { DealOfTheDay } from '@/components/pages/home/deal-of-the-day';

export default function HomePage() {
  return (
    <div className="flex flex-col">
      <HeroCarousel />
      <NewProducts />
      <DealOfTheDay />
    </div>
  );
}

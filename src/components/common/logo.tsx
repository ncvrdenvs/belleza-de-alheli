
import React from 'react';
import Image from 'next/image';
import { cn } from '@/lib/utils';

export const Logo = ({ className }: { className?: string }) => {
  return (
    <div className={cn("relative h-10 w-10", className)}>
      <Image
        src="/logo.png"
        alt="Belleza de Alhelí Logo"
        fill
        className="object-contain"
        sizes="40px"
      />
    </div>
  );
};


"use client";

import { useState, useEffect } from 'react';

interface CountdownTimerProps {
  targetDate: Date;
}

interface TimeLeft {
  dias: number;
  horas: number;
  minutos: number;
  segundos: number;
}

const calculateTimeLeft = (targetDate: Date): TimeLeft | null => {
  const difference = +targetDate - +new Date();
  if (difference > 0) {
    return {
      dias: Math.floor(difference / (1000 * 60 * 60 * 24)),
      horas: Math.floor((difference / (1000 * 60 * 60)) % 24),
      minutos: Math.floor((difference / 1000 / 60) % 60),
      segundos: Math.floor((difference / 1000) % 60),
    };
  }
  return null;
};

export function CountdownTimer({ targetDate }: CountdownTimerProps) {
  const [timeLeft, setTimeLeft] = useState<TimeLeft | null>(null);
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // This effect runs only on the client, ensuring no hydration mismatch.
    setIsClient(true);
    
    // Set initial time to avoid delay
    setTimeLeft(calculateTimeLeft(targetDate));

    const timer = setInterval(() => {
      setTimeLeft(calculateTimeLeft(targetDate));
    }, 1000);

    return () => clearInterval(timer);
  }, [targetDate]);
  
  if (!isClient) {
    // Render a placeholder or nothing on the server to prevent mismatch
    return null;
  }

  if (!timeLeft) {
    return <div className="font-headline text-lg font-bold text-destructive">¡Oferta Expirada!</div>;
  }

  const timeParts = [
    { label: 'Días', value: timeLeft.dias },
    { label: 'Horas', value: timeLeft.horas },
    { label: 'Minutos', value: timeLeft.minutos },
    { label: 'Segundos', value: timeLeft.segundos },
  ];

  return (
    <div className="flex space-x-4">
      {timeParts.map((part, index) => (
        <div key={part.label} className="flex items-center space-x-4">
          <div className="flex flex-col items-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-lg bg-card shadow-inner">
              <span className="font-headline text-4xl font-bold text-primary">
                {String(part.value).padStart(2, '0')}
              </span>
            </div>
            <span className="mt-2 text-xs font-semibold uppercase text-muted-foreground">{part.label}</span>
          </div>
          {index < timeParts.length - 1 && <span className="text-4xl font-thin text-muted-foreground/50">:</span>}
        </div>
      ))}
    </div>
  );
}

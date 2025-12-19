'use client';

import React from 'react';
import { Button } from '../ui/button';
import { Bell, ShoppingCart, UserPlus, X } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Badge } from '../ui/badge';
import Link from 'next/link';

export interface Notification {
  id: string;
  type: 'sale' | 'user';
  text: string;
  href: string;
  date: Date;
}

interface NotificationBellProps {
  notifications: Notification[];
}

export const NotificationBell = ({ notifications }: NotificationBellProps) => {
  const [dismissedIds, setDismissedIds] = React.useState<string[]>([]);

  React.useEffect(() => {
    const stored = localStorage.getItem('dismissed_notifications');
    if (stored) {
      setDismissedIds(JSON.parse(stored));
    }
  }, []);

  const handleDismiss = (e: React.MouseEvent, id: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    const newDismissed = [...dismissedIds, id];
    setDismissedIds(newDismissed);
    localStorage.setItem('dismissed_notifications', JSON.stringify(newDismissed));
  };

  const activeNotifications = notifications.filter(n => !dismissedIds.includes(n.id));
  const count = activeNotifications.length;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="relative"
        >
          <Bell className="h-5 w-5" />
          {count > 0 && (
            <Badge variant="destructive" className="absolute -top-1 -right-1 h-4 w-4 justify-center rounded-full p-0 text-xs">
              {count}
            </Badge>
          )}
          <span className="sr-only">Notificaciones</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-80">
        <DropdownMenuLabel>Notificaciones ({count})</DropdownMenuLabel>
        <DropdownMenuSeparator />
        {count === 0 ? (
          <DropdownMenuItem disabled className="justify-center text-center text-muted-foreground">No hay notificaciones nuevas</DropdownMenuItem>
        ) : (
          <div className="max-h-80 overflow-y-auto">
            {activeNotifications.map((notif) => (
              <DropdownMenuItem key={notif.id} asChild>
                <div className="relative flex items-center pr-8 group cursor-pointer w-full"> 
                   {/* Wrapper div acting as flex container, but DropdownMenuItem asChild expects single child. 
                       We need to be careful with asChild. Let's try standard structure.
                   */}
                   <Link href={notif.href} className="flex items-start gap-3 w-full py-2">
                       <div className="mt-1">
                        {notif.type === 'sale' ? <ShoppingCart className="h-4 w-4" /> : <UserPlus className="h-4 w-4" />}
                       </div>
                       <div className="flex-1">
                          <p className="text-sm">{notif.text}</p>
                          <p className="text-xs text-muted-foreground">{notif.date.toLocaleTimeString('es-CL')}</p>
                       </div>
                   </Link>
                   <Button
                      variant="ghost"
                      size="icon"
                      className="absolute right-0 top-2 h-6 w-6 transition-opacity hover:bg-accent"
                      onClick={(e) => handleDismiss(e, notif.id)}
                   >
                     <X className="h-3 w-3" />
                     <span className="sr-only">Descartar</span>
                   </Button>
                </div>
              </DropdownMenuItem>
            ))}
          </div>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

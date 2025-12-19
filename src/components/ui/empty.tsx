'use client';

import React from 'react';
import { Empty as AntEmpty } from 'antd';
import { cn } from '@/lib/utils';

interface EmptyProps {
  title?: string;
  description?: React.ReactNode;
  icon?: React.ReactNode;
  action?: React.ReactNode;
  className?: string;
}

export const Empty: React.FC<EmptyProps> = ({
  title = "No hay datos",
  description,
  icon,
  action,
  className,
}) => {
  return (
    <div className={cn("py-10", className)}>
      <AntEmpty
        image={icon || AntEmpty.PRESENTED_IMAGE_DEFAULT}
        description={
            <div className="flex flex-col gap-1">
                {title && <span className="text-base font-semibold text-foreground">{title}</span>}
                {description && <span className="text-sm text-muted-foreground">{description}</span>}
            </div>
        }
      >
        {action}
      </AntEmpty>
    </div>
  );
};

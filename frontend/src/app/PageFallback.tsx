import { Suspense, type ReactNode } from 'react';
import { Bricks } from '@/components/ui/skeleton/Bricks';
import type { BrickRow } from '@/lib/brickRows';
import classes from './PageFallback.module.css';

const PAGE_BRICKS: BrickRow[] = [{ height: 40 }, { height: 96, cols: 3 }, { height: 320 }];

function PageBricks() {
  return (
    <div className={classes.page}>
      <Bricks rows={PAGE_BRICKS} />
    </div>
  );
}

export function PageFallback({ children, quiet = false }: { children: ReactNode; quiet?: boolean }) {
  return <Suspense fallback={quiet ? null : <PageBricks />}>{children}</Suspense>;
}

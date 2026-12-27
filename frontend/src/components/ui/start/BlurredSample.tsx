import type { ReactNode } from 'react';
import classes from './BlurredSample.module.css';

export function BlurredSample({ children }: { children: ReactNode }) {
  return (
    <div className={classes.sample} aria-hidden inert>
      {children}
    </div>
  );
}

import { lazy, Suspense, type ComponentProps } from 'react';
import type { RankingInput as RankingInputType } from '@/components/RankingInput';
import { Brick } from '@/components/ui/skeleton/Bricks';

const RankingInput = lazy(() => import('@/components/RankingInput').then((m) => ({ default: m.RankingInput })));

type Props = ComponentProps<typeof RankingInputType>;

export function LazyRankingInput(props: Props) {
  return (
    <Suspense fallback={<Brick height={Math.max(1, props.options.length) * 48} />}>
      <RankingInput {...props} />
    </Suspense>
  );
}

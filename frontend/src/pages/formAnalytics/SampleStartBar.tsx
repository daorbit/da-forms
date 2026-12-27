import { StartBar } from '@/components/ui/start/StartBar';
import { useGoToForms } from '@/hooks/useGoToForms';

export function SampleStartBar({ hasForms, goal }: { hasForms: boolean; goal: string }) {
  const goToForms = useGoToForms();
  return (
    <StartBar
      title={`${hasForms ? 'Share' : 'Create'} a form ${goal}`}
      text="The blurred cards show sample data. Your own numbers will replace it."
      action={{ label: 'Go to forms', onClick: goToForms }}
    />
  );
}

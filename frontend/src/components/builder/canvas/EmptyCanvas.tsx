import type { ReactNode, SyntheticEvent } from 'react';
import { ChevronRightIcon, LayoutTemplateIcon, PlusIcon } from 'lucide-react';
import type { FieldType } from '@/types';
import { paletteByType } from '@/lib/fieldPalette';
import { formTemplates } from '@/lib/templates';
import { OrbitMark } from '@/components/OrbitMark';
import classes from './EmptyCanvas.module.css';

const QUICK: FieldType[] = ['name', 'email', 'phone', 'textarea', 'select', 'rating'];
const TEMPLATE_COUNT = formTemplates.length - 1;

interface Props {
  isOver: boolean;
  onAskAi: () => void;
  onOpenInsert: () => void;
  onOpenTemplates: () => void;
  onQuickAdd: (type: FieldType) => void;
}

function stop(e: SyntheticEvent) {
  e.stopPropagation();
}

function StartRow({ icon, title, body, aside, onPick }: { icon: ReactNode; title: string; body: string; aside: ReactNode; onPick: () => void }) {
  return (
    <button
      type="button"
      className={classes.row}
      onPointerDown={stop}
      onClick={(e) => {
        stop(e);
        onPick();
      }}
    >
      <span className={classes.rowIcon}>{icon}</span>
      <span className={classes.rowText}>
        <span className={classes.rowTitle}>{title}</span>
        <span className={classes.rowBody}>{body}</span>
      </span>
      <span className={classes.rowAside}>{aside}</span>
    </button>
  );
}

export function EmptyCanvas({ isOver, onAskAi, onOpenInsert, onOpenTemplates, onQuickAdd }: Props) {
  if (isOver) {
    return (
      <div className={classes.root} data-over>
        <div className={classes.dropHint}>
          <PlusIcon size={18} />
          Drop to add it here
        </div>
      </div>
    );
  }

  return (
    <div className={classes.root}>
      <section className={classes.section}>
        <span className={classes.label}>Start with</span>
        <div className={classes.group}>
          <StartRow
            icon={<PlusIcon size={17} strokeWidth={2.2} />}
            title="Add a question"
            body="Search every field type"
            aside={<kbd className={classes.kbd}>/</kbd>}
            onPick={onOpenInsert}
          />
          <StartRow
            icon={<LayoutTemplateIcon size={17} strokeWidth={1.9} />}
            title="Use a template"
            body={`${TEMPLATE_COUNT} ready-made forms`}
            aside={<ChevronRightIcon size={16} />}
            onPick={onOpenTemplates}
          />
          <StartRow
            icon={<OrbitMark size={20} />}
            title="Build with Orbit"
            body="Describe your form in a sentence"
            aside={<ChevronRightIcon size={16} />}
            onPick={onAskAi}
          />
        </div>
      </section>

      <section className={classes.section}>
        <span className={classes.label}>Common questions</span>
        <div className={classes.quick}>
          {QUICK.map((type) => {
            const item = paletteByType[type];
            const Icon = item.icon;
            return (
              <button
                key={type}
                type="button"
                className={classes.chip}
                onPointerDown={stop}
                onClick={(e) => {
                  stop(e);
                  onQuickAdd(type);
                }}
              >
                <Icon size={14} strokeWidth={1.9} />
                {item.label}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

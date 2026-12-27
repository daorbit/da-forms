import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { BlurredSample } from "@/components/ui/start/BlurredSample";
import type { RankTone } from "./tones";
import classes from "./Rank.module.css";

export function RankCard({
  title,
  tone = "teal",
  subtitle,
  actions,
  fill = true,
  sampleNote,
  footer,
  children,
}: {
  title: ReactNode;
  tone?: RankTone;
  subtitle?: ReactNode;
  actions?: ReactNode;
  fill?: boolean;
  sampleNote?: string;
  footer?: ReactNode;
  children: ReactNode;
}) {
  const note = sampleNote ?? subtitle;

  return (
    <section className={classes.card} data-tone={tone} data-fill={fill || undefined}>
      <header className={classes.head}>
        <div className={classes.headText}>
          <h3 className={classes.title}>{title}</h3>
          {note && <p className={classes.subtitle}>{note}</p>}
        </div>
        {actions && !sampleNote && <div className={classes.actions}>{actions}</div>}
      </header>
      {sampleNote ? <BlurredSample>{children}</BlurredSample> : children}
      {footer}
    </section>
  );
}

export function RankEmpty({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <div className={classes.empty}>
      <span className={classes.emptyIcon}>
        <Icon size={16} />
      </span>
      <span className={classes.emptyText}>{children}</span>
    </div>
  );
}

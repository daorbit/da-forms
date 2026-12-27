import { Button } from '@mantine/core';
import classes from './StartBar.module.css';

interface Props {
  title: string;
  text: string;
  action: { label: string; onClick: () => void };
}

export function StartBar({ title, text, action }: Props) {
  return (
    <section className={classes.bar}>
      <div className={classes.words}>
        <h2 className={classes.title}>{title}</h2>
        <p className={classes.text}>{text}</p>
      </div>
      <Button className={classes.action} onClick={action.onClick}>
        {action.label}
      </Button>
    </section>
  );
}

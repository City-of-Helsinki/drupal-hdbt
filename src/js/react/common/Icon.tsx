import type { JSX } from 'react';

interface IconProps {
  icon: string;
  className?: string;
  label?: string;
}

export function Icon(props: IconProps): JSX.Element {
  const { icon, className, label } = props;
  const classes = `hel-icon hel-icon--${icon}${className ? ` ${className}` : ''}`;

  // A labelled icon conveys meaning on its own, an unlabelled one is decorative.
  return label ? (
    <span className={classes} role='img' aria-label={label} />
  ) : (
    <span className={classes} aria-hidden='true' />
  );
}

export default Icon;

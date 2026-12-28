import type { JSX } from 'react';

type MetadataType = {
  icon: JSX.Element | string;
  label: string;
  content: JSX.Element | string | Array<string>;
  langAttribute?: { lang?: string };
};

export default MetadataType;

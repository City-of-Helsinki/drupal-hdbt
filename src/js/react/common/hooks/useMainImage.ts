type MainImage = {
  src: string;
  keyedStyles: Record<string, string>;
  alt?: string;
  title?: string;
  photographer?: string;
};

const defaultResult: MainImage = {
  src: '',
  keyedStyles: {},
};

export const useMainImage = (main_image_urls?: string[]): MainImage => {
  if (!main_image_urls?.length) {
    return defaultResult;
  }

  try {
    const { original, styles, alt, title, photographer } = JSON.parse(main_image_urls[0]);

    const keyedStyles = Object.keys(styles || {}).reduce(
      (acc, key) => {
        const { breakpoint, url } = styles[key];
        acc[breakpoint] = url;
        return acc;
      },
      {} as Record<string, string>,
    );

    return {
      src: original?.url || keyedStyles?.['1248'] || '',
      keyedStyles,
      alt: alt || undefined,
      title: title || undefined,
      photographer: photographer || undefined,
    };
  } catch (error) {
    console.error('Error parsing main image URLs:', error);
    return defaultResult;
  }
};

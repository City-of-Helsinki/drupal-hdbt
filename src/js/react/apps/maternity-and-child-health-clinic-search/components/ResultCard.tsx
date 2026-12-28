import type { JSX } from 'react';
import CardItem from '@/react/common/Card';
import CardImage from '@/react/common/CardImage';
import CardPicture from '@/react/common/CardPicture';
import { useMainImage } from '@/react/common/hooks/useMainImage';
import type { MaternityAndChildHealthClinic } from '../types/MaternityAndChildHealthClinic';

const ResultCard = ({
  address,
  name,
  name_override,
  main_image_url,
  picture_url,
  provided_languages,
  url,
}: MaternityAndChildHealthClinic) => {
  const title = name_override?.[0] || name?.[0];
  const { src, keyedStyles, photographer, title: imageTitle } = useMainImage(main_image_url);

  if (!title) {
    return null;
  }

  type CardImageType = JSX.Element | undefined;
  let cardImage: CardImageType;

  if (src) {
    cardImage = <CardPicture imageUrls={keyedStyles} photographer={photographer} src={src} title={imageTitle} />;
  } else if (picture_url?.[0]) {
    cardImage = <CardImage src={picture_url?.[0]} />;
  } else {
    // No image to display.
    cardImage = undefined;
  }

  return (
    <CardItem
      cardImage={cardImage}
      cardTitle={title}
      cardUrl={url?.[0] || ''}
      location={address?.[0]}
      locationLabel={Drupal.t('Address', {}, { context: 'React search: location label' })}
      cardCategoryTag={
        provided_languages?.includes('sv')
          ? { tag: Drupal.t('Service in Swedish', {}, { context: 'React search: Service in Swedish tag' }) }
          : undefined
      }
    />
  );
};

export default ResultCard;

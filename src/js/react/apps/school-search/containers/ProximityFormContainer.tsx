import { Button } from 'hds-react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useId } from 'react';
import { AddressSearch } from '@/react/common/AddressSearch';
import { defaultAddressSearchTexts } from '@/react/common/constants/defaultAddressSearchTexts';
import { useAddressSearchForm } from '@/react/common/hooks/useAddressSearchForm';
import { addressErrorAtom, keywordAtom, paramsAtom } from '../store';
import type SearchParams from '../types/SearchParams';

const ProximityFormContainer = () => {
  const [keyword, setKeyword] = useAtom(keywordAtom);
  const setParams = useSetAtom(paramsAtom);
  const { formRef, handleKeyDown, handleAddressSubmit } = useAddressSearchForm();
  const addressError = useAtomValue(addressErrorAtom);
  const headingId = useId();

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const params: SearchParams = {};

    // We want to always set something as the keyword parameter so that
    // the focus will move to result title every time when submitting
    // the form. If there are no parameters the form isn't really submitted
    // even if the submit button is pressed and then the focus doesn't
    // move to results header. Accessibility however requires the focus to
    // move in case an empty form is submitted as well.
    if (keyword?.length) {
      params.keyword = keyword;
    } else {
      params.keyword = '';
    }

    setParams(params);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: We use form with role for now
    <form
      ref={formRef}
      className='hdbt-search--react__form-container'
      role='search'
      aria-labelledby={headingId}
      onSubmit={onSubmit}
      onKeyDown={handleKeyDown}
    >
      <h3 id={headingId}>
        {Drupal.t('Search for your local school', {}, { context: 'School search: local search title' })}
      </h3>
      <p className='hdbt-search--react__form-description'>
        {Drupal.t(
          "Your child's primary comprehensive school, i.e., the local school, is assigned based on the child's home address. You can search for Finnish- and Swedish-language comprehensive schools.",
          {},
          { context: 'School search: local search description' },
        )}
      </p>
      <AddressSearch
        error={addressError}
        errorText={Drupal.t(
          'Address not found. Please check that the address you have entered is correct. The search function suggests alternatives as you start typing.',
          {},
          { context: 'Address search error message' },
        )}
        className='hdbt-search__filter'
        value={keyword || ''}
        id='keyword'
        onChange={(value: string) => setKeyword(value)}
        onSubmit={(value: string) => handleAddressSubmit(value, setKeyword)}
        texts={{
          ...defaultAddressSearchTexts,
          label: Drupal.t("The child's home address", {}, { context: 'School search: input label' }),
        }}
        visibleSuggestions={5}
      />
      <Button className='hdbt-search--react__submit-button' type='submit'>
        {Drupal.t('Search', {}, { context: 'React search: submit button label' })}
      </Button>
    </form>
  );
};

export default ProximityFormContainer;

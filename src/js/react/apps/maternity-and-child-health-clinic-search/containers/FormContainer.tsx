import { Button, Checkbox } from 'hds-react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { AddressSearch } from '@/react/common/AddressSearch';
import { defaultCheckboxStyle } from '@/react/common/constants/checkboxStyle';
import { defaultAddressSearchTexts } from '@/react/common/constants/defaultAddressSearchTexts';
import { useAddressSearchForm } from '@/react/common/hooks/useAddressSearchForm';
import { addressErrorAtom, keywordAtom, paramsAtom, stagedParamsAtom } from '../store';
import type SearchParams from '../types/SearchParams';

type SubmitFormType = HTMLFormElement & { sv_only: HTMLInputElement };

const ProximityFormContainer = () => {
  const [keyword, setKeyword] = useAtom(keywordAtom);
  const stagedParams = useAtomValue(stagedParamsAtom);
  const setParams = useSetAtom(paramsAtom);
  const setStagedParams = useSetAtom(stagedParamsAtom);
  const { formRef, handleKeyDown, handleAddressSubmit } = useAddressSearchForm();
  const addressError = useAtomValue(addressErrorAtom);

  const onSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const { sv_only } = event.target as SubmitFormType;
    const params: SearchParams = {};

    if (keyword?.length) {
      params.home_address = keyword;
    }

    params.sv_only = sv_only.checked;

    setParams(params);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: We use form with role for now
    <form
      ref={formRef}
      className='hdbt-search--react__form-container'
      role='search'
      aria-label={Drupal.t('Maternity and child health clinics', {}, { context: 'Search landmark name' })}
      onSubmit={onSubmit}
      onKeyDown={handleKeyDown}
    >
      <AddressSearch
        error={addressError}
        errorText={Drupal.t(
          'Address not found. Please check that the address you have entered is correct. The search function suggests alternatives as you start typing.',
          {},
          { context: 'Address search error message' },
        )}
        className='hdbt-search__filter hdbt-search--react__text-field'
        id='home_address'
        onChange={(address: string) => setKeyword(address)}
        onSubmit={(address: string) => handleAddressSubmit(address, setKeyword)}
        texts={defaultAddressSearchTexts}
        value={keyword || ''}
      />
      <div className='react-search__checkbox-filter-container'>
        <fieldset className='hdbt-search--react__fieldset'>
          <Checkbox
            className='react-search__checkbox'
            checked={stagedParams?.sv_only || false}
            id='sv_only'
            name='sv_only'
            value='sv_only'
            onClick={() => setStagedParams({ ...stagedParams, sv_only: !stagedParams?.sv_only })}
            label={Drupal.t(
              'Show the nearest service location where service is available in Swedish.',
              {},
              { context: 'React search: checkbox label swedish' },
            )}
            style={defaultCheckboxStyle}
          />
        </fieldset>
      </div>
      <Button className='hdbt-search--react__submit-button' type='submit'>
        {Drupal.t('Search', {}, { context: 'React search: submit button label' })}
      </Button>
    </form>
  );
};

export default ProximityFormContainer;

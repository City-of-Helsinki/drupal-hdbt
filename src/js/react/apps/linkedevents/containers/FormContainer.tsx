import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import type { FormEvent } from 'react';
import { AddressSearch } from '@/react/common/AddressSearch';
import { useAddressSearchForm } from '@/react/common/hooks/useAddressSearchForm';
import CheckboxFilter from '../components/CheckboxFilter';
import DateSelect from '../components/DateSelect';
import { EventTypeFilter } from '../components/EventTypeFilter';
import FullLocationFilter from '../components/FullLocationFilter';
import FullTopicsFilter from '../components/FullTopicsFilter';
import { LanguageFilter } from '../components/LanguageFilter';
import LocationFilter from '../components/LocationFilter';
import { SearchBar } from '../components/SearchBar';
import SubmitButton from '../components/SubmitButton';
import { TargetGroupFilter } from '../components/TargetGroupFilter';
import TopicsFilter from '../components/TopicsFilter';
import ApiKeys from '../enum/ApiKeys';
import { useScopedId } from '../hooks/useScopedId';
import {
  addressAtom,
  formErrorsAtom,
  freeFilterAtom,
  initialParamsAtom,
  remoteFilterAtom,
  settingsAtom,
  titleAtom,
  updateUrlAtom,
} from '../store';
import SelectionsContainer from './SelectionsContainer';

function FormContainer() {
  const [address, updateAddress] = useAtom(addressAtom);
  const filterSettings = useAtomValue(settingsAtom);
  const eventListTitle = useAtomValue(titleAtom);
  const errors = useAtomValue(formErrorsAtom);
  const updateUrl = useSetAtom(updateUrlAtom);
  const {
    eventListType,
    showFreeFilter,
    hideHeading,
    showLanguageFilter,
    showLocation,
    showRemoteFilter,
    showTimeFilter,
    showTopicsFilter,
    useFullLocationFilter,
    useFullTopicsFilter,
    useLocationSearch,
    useSearchBar,
    useTargetGroupFilter,
  } = filterSettings;
  const initialParams = useAtomValue(initialParamsAtom);
  const { formRef, handleKeyDown, handleAddressSubmit } = useAddressSearchForm();
  const addressId = useScopedId('address');
  const remoteToggleId = useScopedId('remote-toggle');
  const freeToggleId = useScopedId('free-toggle');
  const headingId = useScopedId('form-heading');

  // Searchbar is hidden if initialParamas has FULL_TEXT option too
  const showSearchBar = useSearchBar && !initialParams.has(ApiKeys.FULL_TEXT);

  const onSubmit = () => {
    updateUrl();
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
    return false;
  };

  const bothCheckboxes = showFreeFilter && showRemoteFilter;
  const showOnlyLabel = Drupal.t('Show only', {}, { context: 'Events search: event type prefix' });
  const freeTranslation = Drupal.t('Free-of-charge', {}, { context: 'Events search: free filter label' });
  const remoteTranslation = Drupal.t('Remote participation', {}, { context: 'Events search: remote filter label' });
  const freeLabel = bothCheckboxes ? freeTranslation : `${showOnlyLabel} ${freeTranslation.toLowerCase()}`;
  const remoteLabel = bothCheckboxes ? remoteTranslation : `${showOnlyLabel} ${remoteTranslation.toLowerCase()}`;

  const showForm =
    showLocation ||
    showFreeFilter ||
    showTimeFilter ||
    showRemoteFilter ||
    showTopicsFilter ||
    showSearchBar ||
    eventListType === 'events_and_hobbies';
  const HeadingTag = eventListTitle ? 'h3' : 'h2';

  if (!showForm) {
    return null;
  }

  let heading = '';
  switch (eventListType) {
    case 'events':
      heading = Drupal.t('Filter events', {}, { context: 'Events search: search form title' });
      break;
    case 'hobbies':
      heading = Drupal.t('Filter hobbies', {}, { context: 'Events search: search form title' });
      break;
    case 'events_and_hobbies':
      heading = Drupal.t('Filter events and hobbies', {}, { context: 'Events search: search form title' });
      break;
    default:
      break;
  }

  return (
    <search
      {...(!hideHeading && heading
        ? { 'aria-labelledby': headingId }
        : {
            'aria-label':
              heading || Drupal.t('Search for an event', {}, { context: 'Helsinki near you events search' }),
          })}
    >
      <form
        ref={formRef}
        className='hdbt-search--react__form-container'
        onSubmit={handleSubmit}
        onKeyDown={handleKeyDown}
      >
        {!hideHeading && (
          <HeadingTag id={headingId} className='event-list__filter-title'>
            {heading}
          </HeadingTag>
        )}
        <div className='event-form__filters-container'>
          {showSearchBar && <SearchBar />}
          {useLocationSearch && (
            <AddressSearch
              hideSearchButton
              id={addressId}
              onChange={(value: string) => updateAddress(value)}
              onSubmit={(value: string) => handleAddressSubmit(value, updateAddress)}
              texts={{
                label: Drupal.t('Address', {}, { context: 'React search: location label' }),
                language: window.drupalSettings?.path?.currentLanguage || 'fi',
                searchPlaceholder: Drupal.t(
                  'For example, Kotikatu 1',
                  {},
                  { context: 'Helsinki near you events search' },
                ),
              }}
              value={address || ''}
              visibleSuggestions={5}
              error={errors.invalidAddress}
              errorTitle={Drupal.t(
                'No results found for this street address',
                {},
                { context: 'Address search error message' },
              )}
            />
          )}
          <div className='event-form__filter-section-container'>
            {showTopicsFilter && <TopicsFilter />}
            {useFullTopicsFilter && <FullTopicsFilter />}
            {useTargetGroupFilter && <TargetGroupFilter />}
            {showLocation && (useFullLocationFilter ? <FullLocationFilter /> : <LocationFilter />)}
            {showTimeFilter && <DateSelect />}
            {showLanguageFilter && <LanguageFilter />}
          </div>
          {eventListType === 'events_and_hobbies' && (
            <div className='hdbt-search--react__checkbox-filter-container'>
              <fieldset className='hdbt-search--react__fieldset'>
                <legend className='hdbt-search--react__legend'>
                  {Drupal.t('Type', {}, { context: 'Event search: type filter label' })}
                </legend>
                <EventTypeFilter />
              </fieldset>
            </div>
          )}
          {(showFreeFilter || showRemoteFilter) && (
            <div className='hdbt-search--react__checkbox-filter-container'>
              <fieldset className='hdbt-search--react__fieldset'>
                {bothCheckboxes && <legend className='hdbt-search--react__legend'>{showOnlyLabel}</legend>}
                {showRemoteFilter && (
                  <CheckboxFilter
                    id={remoteToggleId}
                    label={remoteLabel}
                    atom={remoteFilterAtom}
                    valueKey={ApiKeys.REMOTE}
                  />
                )}
                {showFreeFilter && (
                  <CheckboxFilter id={freeToggleId} label={freeLabel} atom={freeFilterAtom} valueKey={ApiKeys.FREE} />
                )}
              </fieldset>
            </div>
          )}
          <SubmitButton disabled={errors.invalidEndDate || errors.invalidStartDate} />
          <SelectionsContainer />
        </div>
      </form>
    </search>
  );
}

export default FormContainer;

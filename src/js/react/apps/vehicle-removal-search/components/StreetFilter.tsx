import type { SelectProps } from 'hds-react';
import { type Option, type SearchFunction, Select, useSelectStorage } from 'hds-react';
import { useSetAtom } from 'jotai';
import { useAtomCallback } from 'jotai/utils';
import { type ReactElement, useCallback, useEffect, useState } from 'react';
import { defaultMultiSelectTheme } from '@/react/common/constants/selectTheme';
import getElasticUrl from '@/react/common/helpers/ElasticUrl';
import { clearAllSelectionsFromStorage, updateSelectionsInStorage } from '@/react/common/helpers/HDS';
import { Events } from '../enum/Event';
import { streetsAtom } from '../store';

/**
 * Query street name suggestions from Elasticsearch.
 */
const useStreetSuggestions = (currentLanguage: string) => {
  const url = getElasticUrl();
  const supportedLanguages = ['fi', 'sv', 'en'];
  const lang = supportedLanguages.includes(currentLanguage) ? currentLanguage : 'fi';

  return useCallback<SearchFunction>(
    async (searchTerm, _selectedOptions, _data) => {
      const query = {
        size: 50,
        query: {
          bool: {
            must: [
              { match_phrase_prefix: { street_name: { query: searchTerm } } },
              { term: { search_api_language: lang } },
            ],
          },
        },
        _source: ['street_name'],
      };

      const response = await fetch(`${url}/paikkatieto_street_names/_search`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(query),
      });

      // Let the select show its search error instead of an empty list.
      if (!response.ok) {
        throw new Error(`Street name search failed with status ${response.status}`);
      }

      const data = await response.json();
      const hits = data?.hits?.hits ?? [];

      const seen = new Set<string>();
      const options: Array<{ value: string; label: string }> = [];

      for (const hit of hits) {
        const raw = hit._source?.street_name;
        const name = Array.isArray(raw) ? raw[0] : raw;
        if (name && !seen.has(name)) {
          seen.add(name);
          options.push({ value: name, label: name });
        }
      }

      return { options };
    },
    [url, lang],
  );
};

export const StreetFilter = () => {
  const setStreets = useSetAtom(streetsAtom);
  const getStreetsValue = useAtomCallback(useCallback((get) => get(streetsAtom), []));
  const onSearch = useStreetSuggestions(drupalSettings.path.currentLanguage);

  const onChange = (selectedOptions: Option[]) => {
    setStreets(selectedOptions);
    selectStorage.updateAllOptions((option) => ({
      ...option,
      selected: selectedOptions.some((selection) => selection.value === option.value),
    }));
  };

  const id = 'streets';
  const [storageKey, setStorageKey] = useState(0);

  const selectStorage = useSelectStorage({
    disabled: false,
    id,
    invalid: false,
    multiSelect: true,
    noTags: true,
    onChange,
    onSearch,
    open: false,
    updateKey: String(storageKey),
    options: getStreetsValue()?.map((dm) => ({ ...dm, selected: true })) ?? [],
    clearable: true,
  });

  const clearAllSelections = () => {
    clearAllSelectionsFromStorage(selectStorage);
    // Force reload to prevent stale internal state.
    setStorageKey((key) => key + 1);
  };

  const updateSelections = () => {
    updateSelectionsInStorage(selectStorage, getStreetsValue());
  };

  const restoreSelections = () => {
    setStorageKey((key) => key + 1);
  };

  useEffect(() => {
    window.addEventListener(Events.VEHICLE_REMOVAL_CLEAR_ALL, clearAllSelections);
    window.addEventListener(Events.VEHICLE_REMOVAL_CLEAR_SINGLE, updateSelections);
    window.addEventListener(Events.VEHICLE_REMOVAL_RESTORE, restoreSelections);

    return () => {
      window.removeEventListener(Events.VEHICLE_REMOVAL_CLEAR_ALL, clearAllSelections);
      window.removeEventListener(Events.VEHICLE_REMOVAL_CLEAR_SINGLE, updateSelections);
      window.removeEventListener(Events.VEHICLE_REMOVAL_RESTORE, restoreSelections);
    };
  });

  const selectLabel = Drupal.t('Street name', {}, { context: 'Vehicle removal search' });

  return (
    <Select
      className='hdbt-search__dropdown hdbt-search__dropdown--street-name'
      texts={{
        label: selectLabel,
        placeholder: Drupal.t('All', {}, { context: 'Vehicle removal search' }),
        searchLabel: Drupal.t('Write a street name', {}, { context: 'Vehicle removal search' }),
        searchPlaceholder: Drupal.t('For example, Kotikatu', {}, { context: 'Vehicle removal search' }),
        clearButtonAriaLabel_one: Drupal.t(
          'Clear @label selection',
          { '@label': selectLabel },
          { context: 'React search clear selection label' },
        ),
        clearButtonAriaLabel_multiple: Drupal.t(
          'Clear @label selection',
          { '@label': selectLabel },
          { context: 'React search clear selection label' },
        ),
      }}
      theme={defaultMultiSelectTheme}
      {...(selectStorage.getProps() as SelectProps<ReactElement<HTMLOptGroupElement | HTMLOptionElement>>)}
    />
  );
};

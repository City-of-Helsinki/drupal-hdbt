import type { Option } from 'hds-react';
import { atom, type Setter } from 'jotai';
import ApiKeys from '../../enum/ApiKeys';
import { optionDefaults } from '../../enum/OptionDefaults';
import {
  claimHistorySearchAtom,
  initialParamsAtom,
  initialQueryAtom,
  languageAtom,
  pageAtom,
  paramsAtom,
  submittedParamsAtom,
} from '../../store';
import { InstructionLanguages } from '../enum/InstructionLanguages';
import { sortOptions } from '../enum/SortOptions';
import { TeachingModes } from '../enum/TeachingModes';

export const keywordAtom = atom<string>('');

export const teachingModeAtom = atom<Option[]>([]);

export const startDateAtom = atom<Option[]>([]);

export const sortAtom = atom<Option[]>([sortOptions[0]]);

export const visibleParams = [
  ApiKeys.COMBINED_TEXT,
  ApiKeys.END,
  ApiKeys.LANGUAGE,
  ApiKeys.SORT,
  ApiKeys.START,
  ApiKeys.KEYWORDS,
  'page',
];

type DateOptions = Map<string, { start?: Date; end?: Date }>;

// Set on initialization, so history navigation can map dates in the url back to an option.
const dateOptionsAtom = atom<DateOptions>(new Map());

// Sets the form and the submitted search from the query string. Used on load and on history
// navigation. Never writes to history.
const applyQuery = (set: Setter, query: URLSearchParams, baseParams: URLSearchParams, dateOptions: DateOptions) => {
  const params = new URLSearchParams(query);

  if (params.get(ApiKeys.COMBINED_TEXT)) {
    set(keywordAtom, params.get(ApiKeys.COMBINED_TEXT)?.trim() || '');
  }

  if (params.has(ApiKeys.END) && params.has(ApiKeys.START)) {
    const start = params.get(ApiKeys.START);
    const end = params.get(ApiKeys.END);

    if (start && end) {
      const matchingOption = Array.from(dateOptions.entries()).find(([_, { start: optionStart, end: optionEnd }]) => {
        return optionStart?.toISOString() === start && optionEnd?.toISOString() === end;
      });

      if (matchingOption) {
        set(startDateAtom, [{ ...optionDefaults, label: matchingOption[0], value: matchingOption[0] }]);
      }
    }
  }

  if (params.has(ApiKeys.LANGUAGE)) {
    const enabledLanguages = ['fi', 'en', 'sv'];
    const selectedLanguages =
      params
        .get(ApiKeys.LANGUAGE)
        ?.split(',')
        .filter((lang) => enabledLanguages.includes(lang))
        .map((lang) => ({
          ...optionDefaults,
          label: InstructionLanguages[lang as keyof typeof InstructionLanguages] || lang,
          selected: true,
          value: lang,
        })) || [];

    set(languageAtom, selectedLanguages);
  }

  if (params.has(ApiKeys.KEYWORDS)) {
    const allKeywords =
      params
        .get(ApiKeys.KEYWORDS)
        ?.split(',')
        .map((kw) => kw.trim()) || [];
    const teachingModeKeywords = allKeywords
      .filter((keyword) => TeachingModes.has(keyword))
      .map((keyword) => ({
        ...optionDefaults,
        label: TeachingModes.get(keyword) as string,
        selected: true,
        value: keyword,
      }));

    set(teachingModeAtom, teachingModeKeywords);
  }

  if (params.has(ApiKeys.SORT)) {
    const sortValue = params.get(ApiKeys.SORT);
    const matchingSortOption = sortOptions.find((option) => option.value === sortValue);

    if (matchingSortOption) {
      set(sortAtom, [matchingSortOption]);
    }
  }

  if (params.has('page')) {
    set(pageAtom, parseInt(params.get('page') || '1', 10));
  }

  for (const key of [...params.keys()]) {
    if (!visibleParams.includes(key)) {
      params.delete(key);
    }
  }

  const mergedParams = new URLSearchParams(baseParams);

  for (const [key, value] of params.entries()) {
    mergedParams.set(key, value);
  }

  if (!params.has(ApiKeys.SORT)) {
    mergedParams.set(ApiKeys.SORT, sortOptions[0].value);
  }

  set(paramsAtom, mergedParams);
  set(submittedParamsAtom, mergedParams);
};

export const initializeStateAtom = atom(null, (get, set, dateOptions: DateOptions) => {
  set(dateOptionsAtom, dateOptions);
  applyQuery(set, new URLSearchParams(get(initialQueryAtom)), get(paramsAtom), dateOptions);
});

// Syncs the form and results after browser back / forward navigation.
export const syncFromUrlAtom = atom(null, (get, set, params: URLSearchParams) => {
  if (!set(claimHistorySearchAtom, params)) {
    return;
  }

  // Values missing from the url fall back to the defaults.
  set(keywordAtom, '');
  set(startDateAtom, []);
  set(teachingModeAtom, []);
  set(sortAtom, [sortOptions[0]]);
  set(languageAtom, []);
  set(pageAtom, 1);

  applyQuery(set, params, get(initialParamsAtom), get(dateOptionsAtom));
});

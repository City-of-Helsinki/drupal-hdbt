import type { Option } from 'hds-react';
import { atom } from 'jotai';
import { stateToURLParams } from '@/react/common/helpers/StateToURLParams';

export interface SearchState {
  streets: Option[];
  postalCodes: Option[];
  parkingZones: Option[];
  page: number;
}

const defaultState: SearchState = {
  streets: [],
  postalCodes: [],
  parkingZones: [],
  page: 1,
};

const paramToOptions = (values: string[]): Option[] =>
  values.map((value) => ({
    value,
    label: value,
    selected: true,
    isGroupLabel: false,
    visible: true,
    disabled: false,
  }));

export const urlParamsToState = (
  params: URLSearchParams = new URLSearchParams(window.location.search),
): SearchState => {
  return {
    ...defaultState,
    streets: paramToOptions(params.getAll('streets')),
    postalCodes: paramToOptions(params.getAll('postal_codes')),
    parkingZones: paramToOptions(params.getAll('parking_zones')),
    page: Number(params.get('page')) || 1,
  };
};

const initialState = urlParamsToState();

export const streetsAtom = atom(
  (get) => get(submittedStateAtom)?.streets || [],
  (get, set, value: Option[]) => {
    const state = { ...get(submittedStateAtom) } as SearchState;
    state.streets = value;
    state.page = 1;
    set(submittedStateAtom, state, true);
  },
);

export const postalCodesAtom = atom(
  (get) => get(submittedStateAtom)?.postalCodes || [],
  (get, set, value: Option[]) => {
    const state = { ...get(submittedStateAtom) } as SearchState;
    state.postalCodes = value;
    state.page = 1;
    set(submittedStateAtom, state, true);
  },
);

export const parkingZonesAtom = atom(
  (get) => get(submittedStateAtom)?.parkingZones || [],
  (get, set, value: Option[]) => {
    const state = { ...get(submittedStateAtom) } as SearchState;
    state.parkingZones = value;
    state.page = 1;
    set(submittedStateAtom, state, true);
  },
);

const submittedBaseAtom = atom<SearchState>(initialState);

export const submittedStateAtom = atom<SearchState, [Partial<SearchState>, boolean?], void>(
  (get) => get(submittedBaseAtom),
  (get, set, newValue: Partial<SearchState>, triggerFocus: boolean = false) => {
    const update = {
      ...get(submittedBaseAtom),
      ...newValue,
    };

    set(submittedBaseAtom, update);
    set(triggerFocusAtom, triggerFocus);

    const params = stateToURLParams({
      streets: update.streets,
      postal_codes: update.postalCodes,
      parking_zones: update.parkingZones,
      page: update.page,
    });

    const url = new URL(window.location.href);

    if (url.searchParams.toString() !== params.toString()) {
      url.search = params.toString();
      window.history.pushState({}, '', url);
    }
  },
);

export const triggerFocusAtom = atom<boolean>(true);

export const syncFromUrlAtom = atom(null, (_get, set, params: URLSearchParams) => {
  set(submittedBaseAtom, urlParamsToState(params));
  set(triggerFocusAtom, true);
});

export const hasInitialSearchParams = () => {
  const params = new URLSearchParams(window.location.search);
  return ['streets', 'postal_codes', 'parking_zones', 'page'].some((key) => params.has(key));
};

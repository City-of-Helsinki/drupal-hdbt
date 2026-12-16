import * as Sentry from '@sentry/react';
import { useAtom, useAtomValue, useSetAtom } from 'jotai';
import { useEffect, useRef, useState } from 'react';
import useSWR from 'swr';
import timeoutFetch from '@/react/common/helpers/TimeoutFetch';
import usePopState from '@/react/common/hooks/usePopState';
import { LiftCard } from '../components/LiftCard';
import ApiKeys from '../enum/ApiKeys';
import { HOME_ADDRESS_PARAM } from '../enum/QueryParams';
import { ResultCard } from '../modules/cross-institution-studies/components/ResultCard';
import { ResultsSort } from '../modules/cross-institution-studies/components/ResultsSort';
import { CrossStudiesFormContainer } from '../modules/cross-institution-studies/containers/CrossStudiesFormContainer';
import { syncFromUrlAtom as syncCrossStudiesFromUrlAtom } from '../modules/cross-institution-studies/store';
import {
  addressInitializationRunAtom,
  formErrorsAtom,
  initialQueryAtom,
  loadableUrlAtom,
  ownsPageUrlAtom,
  settingsAtom,
  syncFromUrlAtom,
  updateUrlAtom,
  useFixturesAtom,
} from '../store';
import type EventsResponse from '../types/EventsResponse';
import FormContainer from './FormContainer';
import ResultsContainer from './ResultsContainer';

const SWR_REFRESH_OPTIONS = {
  errorRetryCount: 3,
  revalidateOnMount: true,
  revalidateIfStale: false,
  revalidateOnFocus: false,
  revalidateOnReconnect: false,
  refreshInterval: 6000000, // 10 minutes,in millis
};

const HistorySync = ({ crossStudies }: { crossStudies: boolean }) => {
  const syncFromUrl = useSetAtom(crossStudies ? syncCrossStudiesFromUrlAtom : syncFromUrlAtom);
  usePopState(syncFromUrl);

  return null;
};

const SearchContainer = () => {
  const [retriesExhausted, setRetriesExhausted] = useState(false);
  const settings = useAtomValue(settingsAtom);
  const urlData = useAtomValue(loadableUrlAtom);
  const fixtureData = useAtomValue(useFixturesAtom);
  const updateUrl = useSetAtom(updateUrlAtom);
  const [addressInitializationRun, setAddressInitializationRun] = useAtom(addressInitializationRunAtom);
  const initialQuery = useAtomValue(initialQueryAtom);
  const ownsPageUrl = useAtomValue(ownsPageUrlAtom);
  const initialStateSet = useRef(false);

  const { useCrossInstitutionalStudiesForm } = settings;
  const isLifts = settings.layout === 'lifts';

  useEffect(() => {
    if (addressInitializationRun) return;

    if (initialQuery.get(HOME_ADDRESS_PARAM)) {
      updateUrl();
      setAddressInitializationRun(true);
    }
  }, [updateUrl, addressInitializationRun, setAddressInitializationRun, initialQuery]);

  const setInitialStateInitialized = () => {
    if (initialStateSet.current) return;
    initialStateSet.current = true;
  };

  const getEvents = async (reqUrl: string): Promise<EventsResponse | null> => {
    const response = await Sentry.startSpan(
      { name: 'Linkedevents api call', op: 'external.api' },
      async () => await timeoutFetch(reqUrl, undefined, 10000),
    );

    if (response.status === 200) {
      const result = await response.json();

      if (result.meta && result.meta.count >= 0) {
        return result;
      }
    }

    throw new Error('Failed to get data from the API');
  };

  const shouldFetch = !fixtureData && urlData && (!settings.useLocationSearch || urlData.includes(ApiKeys.COORDINATES));

  const { data, error, isLoading, isValidating } = useSWR(shouldFetch ? urlData : null, getEvents, {
    ...SWR_REFRESH_OPTIONS,
    onErrorRetry(_err, _key, _config, revalidate, revalidateOpts) {
      if (revalidateOpts.retryCount >= SWR_REFRESH_OPTIONS.errorRetryCount) {
        setRetriesExhausted(true);
        return;
      }

      revalidate({ ...revalidateOpts });
    },
    keepPreviousData: true,
  });

  const errors = useAtomValue(formErrorsAtom);

  const events = errors.invalidAddress ? [] : data?.data || [];
  const count = errors.invalidAddress ? 0 : data?.meta?.count || 0;

  // If we have fixture data set, return that instead of an API call.
  if (fixtureData) {
    return (
      <>
        {!isLifts && <FormContainer />}
        <ResultsContainer
          countNumber={fixtureData?.meta.count || 0}
          loading={false}
          events={fixtureData?.data || []}
          validating={false}
        />
      </>
    );
  }

  const loading = (useCrossInstitutionalStudiesForm && !initialStateSet.current) || isLoading || !urlData;

  const getCrossInstitutionalStudiesHeader = (count: number) => {
    return Drupal.formatPlural(
      count,
      '1 course',
      '@count courses',
      {},
      { context: 'Cross institutional studies search: result count' },
    );
  };

  const getResultCardComponent = () => {
    if (useCrossInstitutionalStudiesForm) {
      return ResultCard;
    }

    if (isLifts) {
      return LiftCard;
    }

    return undefined;
  };

  return (
    <>
      {ownsPageUrl && !isLifts && <HistorySync crossStudies={useCrossInstitutionalStudiesForm} />}
      {useCrossInstitutionalStudiesForm ? (
        <CrossStudiesFormContainer initialized={initialStateSet.current} initialize={setInitialStateInitialized} />
      ) : (
        !isLifts && <FormContainer />
      )}
      <ResultsContainer
        addressRequired={!shouldFetch}
        countNumber={count}
        error={error}
        events={events}
        loading={loading}
        ResultCardComponent={getResultCardComponent()}
        resultHeaderFunction={useCrossInstitutionalStudiesForm ? getCrossInstitutionalStudiesHeader : undefined}
        retriesExhausted={retriesExhausted}
        sort={useCrossInstitutionalStudiesForm ? <ResultsSort /> : undefined}
        validating={isValidating}
      />
    </>
  );
};

export default SearchContainer;

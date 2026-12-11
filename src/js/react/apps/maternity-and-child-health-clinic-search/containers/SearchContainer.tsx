import { useSetAtom } from 'jotai';
import { Suspense, useEffect } from 'react';
import { GhostList } from '@/react/common/GhostList';
import useInitialParams from '@/react/common/hooks/useInitialParams';
import AppSettings from '../enum/AppSettings';
import { keywordAtom, paramsAtom } from '../store';
import type SearchParams from '../types/SearchParams';
import FormContainer from './FormContainer';
import ResultsContainer from './ResultsContainer';

const SearchContainer = () => {
  const setKeyword = useSetAtom(keywordAtom);
  const setParams = useSetAtom(paramsAtom);
  const initialParams = useInitialParams<SearchParams>({ home_address: '' });

  useEffect(() => {
    if (initialParams) {
      setParams(initialParams);
    }
    if (initialParams?.home_address) {
      setKeyword(initialParams.home_address);
    }
  }, [initialParams, setKeyword, setParams]);

  return (
    <Suspense fallback={<GhostList count={AppSettings.size} />}>
      <div className='hdbt-search--react'>
        <FormContainer />
        <ResultsContainer />
      </div>
    </Suspense>
  );
};

export default SearchContainer;

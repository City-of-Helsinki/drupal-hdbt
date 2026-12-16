import { useSetAtom } from 'jotai';
import { type JSX, Suspense } from 'react';
import { GhostList } from '@/react/common/GhostList';
import usePopState from '@/react/common/hooks/usePopState';
import globalSettings from '../enum/Global';
import { syncFromUrlAtom } from '../store';
import FormContainer from './FormContainer';
import ResultsContainer from './ResultsContainer';

const SearchContainer = (): JSX.Element => {
  const syncFromUrl = useSetAtom(syncFromUrlAtom);
  usePopState(syncFromUrl);

  return (
    <>
      {/* For async atoms that need to load option values from elastic */}
      <Suspense fallback={<GhostList count={globalSettings.size} />}>
        <FormContainer />
        <ResultsContainer />
      </Suspense>
    </>
  );
};

export default SearchContainer;

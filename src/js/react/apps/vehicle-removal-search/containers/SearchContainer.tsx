import { useSetAtom } from 'jotai';
import { Suspense } from 'react';
import { GhostList } from '@/react/common/GhostList';
import usePopState from '@/react/common/hooks/usePopState';
import { Events } from '../enum/Event';
import Global from '../enum/Global';
import { syncFromUrlAtom } from '../store';
import FormContainer from './FormContainer';
import ResultsContainer from './ResultsContainer';

const SearchContainer = () => {
  const syncFromUrl = useSetAtom(syncFromUrlAtom);
  usePopState((params) => {
    syncFromUrl(params);
    window.dispatchEvent(new CustomEvent(Events.VEHICLE_REMOVAL_RESTORE));
  });

  return (
    <div className='vehicle-removal-search'>
      <Suspense fallback={<GhostList count={Global.size} />}>
        <FormContainer />
        <ResultsContainer />
      </Suspense>
    </div>
  );
};

export default SearchContainer;

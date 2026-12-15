import { useAtomValue } from 'jotai';
import Global from '../enum/Global';
import { ACTIVE_LIMIT, getFilteredQuery } from '../helpers/SearchFilters';
import { submittedStateAtom } from '../store';

const useVehicleRemovalQuery = (override: { size?: number; from?: number; source?: string[] } = {}): string => {
  const submittedState = useAtomValue(submittedStateAtom);

  const query: Record<string, unknown> = {
    size: override.size ?? Global.size,
    from: override.from ?? (submittedState.page - 1) * Global.size,
  };

  if (override.source) {
    query._source = override.source;
  }

  query.query = {
    function_score: {
      // The index also keeps removals that have ended, for the past results.
      query: getFilteredQuery(submittedState, { gte: ACTIVE_LIMIT }),
      functions: [
        {
          linear: {
            valid_from: {
              origin: 'now',
              scale: '7d',
              decay: 0.5,
            },
          },
        },
      ],
      boost_mode: 'replace',
    },
  };

  return JSON.stringify(query);
};

export default useVehicleRemovalQuery;

import type { estypes } from '@elastic/elasticsearch';
import { Notification } from 'hds-react';
import { useAtom, useAtomValue } from 'jotai';
import {
  type ReactElement,
  type ReactNode,
  type RefObject,
  type SyntheticEvent,
  useEffect,
  useRef,
  useState,
} from 'react';
import { pastResultsSize } from '@/react/common/constants/pastResultsSize';
import { GhostList } from '@/react/common/GhostList';
import useSearchFocusManagement from '@/react/common/hooks/useSearchFocusManagement';
import LoadingOverlay from '@/react/common/LoadingOverlay';
import Pagination from '@/react/common/Pagination';
import ResultsEmpty from '@/react/common/ResultsEmpty';
import ResultsError from '@/react/common/ResultsError';
import ResultsHeader from '@/react/common/ResultsHeader';
import SearchMonitor from '@/react/common/SearchMonitor';
import TabList from '@/react/common/TabList';
import type TagType from '@/types/TagType';
import Global from '../enum/Global';
import { getResultText } from '../helpers/ResultText';
import { hasSelections } from '../helpers/SearchFilters';
import usePastVehicleRemovals from '../hooks/usePastVehicleRemovals';
import useVehicleRemovalQuery from '../hooks/useVehicleRemovalQuery';
import { hasInitialSearchParams, submittedStateAtom, triggerFocusAtom } from '../store';
import type VehicleRemoval from '../types/VehicleRemoval';
import ResultCard from './ResultCard';
import ResultsMap from './ResultsMap';

type ResultsListProps = {
  /** Elasticsearch results. */
  data?: estypes.SearchResponse<VehicleRemoval>;
  error: string | Error;
  isLoading: boolean;
  isValidating: boolean;
};

const Header = ({
  total,
  children,
  scrollTarget,
  dialogTarget,
  actions,
  leftActions,
}: {
  actions?: ReactElement;
  children?: ReactNode;
  dialogTarget: RefObject<HTMLDivElement | null>;
  leftActions?: ReactElement;
  scrollTarget?: RefObject<HTMLDivElement | null>;
  total: number;
}) => (
  <div className='hdbt-search--react__results'>
    <div ref={dialogTarget} />
    <ResultsHeader
      actions={actions}
      actionsClass='hdbt-search--react__results--sort'
      leftActions={leftActions}
      resultText={getResultText(total)}
      ref={scrollTarget}
    />
    {children}
  </div>
);

const ResultsList = ({ data, error, isValidating }: ResultsListProps) => {
  const [submittedState, setSubmittedState] = useAtom(submittedStateAtom);
  const { page } = submittedState;
  const [useMap, setUseMap] = useState<boolean>(false);
  const dialogTargetRef = useRef<HTMLDivElement>(null);
  const triggerFocus = useAtomValue(triggerFocusAtom);

  const query = useVehicleRemovalQuery();
  const elasticQuery = useVehicleRemovalQuery({ from: 0 });
  const { streets, postalCodes, parkingZones } = submittedState;

  const { scrollTarget, loadingHeaderRef, resultsListRef, onPageChange, isSearching } = useSearchFocusManagement(
    isValidating,
    query,
    data,
    error,
    submittedState,
    true,
    triggerFocus,
  );

  // Removals that have ended, fetched only when the search has no results. Without
  // any filters, they would be the removals of the whole city, so they are not shown.
  const pastRemovals = usePastVehicleRemovals(
    !isSearching && !error && data?.hits?.hits?.length === 0 && hasSelections(submittedState),
  );

  // Focus on pageload if search specific query parameters are set.
  const focusRef = useRef(hasInitialSearchParams());
  useEffect(() => {
    const target = scrollTarget.current;
    if (!focusRef.current || isValidating || !target) {
      return;
    }

    focusRef.current = false;
    target.setAttribute('tabindex', '-1');
    target.focus({ preventScroll: true });
    target.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [isValidating, scrollTarget]);

  // Shown in the search monitor dialog and saved as the subscription's search description.
  const selectionTags: TagType[] = [...streets, ...postalCodes, ...parkingZones].map((option) => ({
    tag: option.label,
  }));

  const { hakuvahti } = drupalSettings;
  const searchMonitor = hakuvahti && (
    <SearchMonitor
      apiUrl={hakuvahti.apiUrl}
      dialogTargetRef={dialogTargetRef}
      elasticQuery={elasticQuery}
      enabledNotificationMethods={['email_sms', 'email', 'sms']}
      selectionTags={selectionTags}
      secureQuery={true}
      texts={{
        dialogTitle: Drupal.t(
          'Subscribe to the Vehicle Removal Alert Service',
          {},
          { context: 'Vehicle removal search' },
        ),
        formDescription: [
          Drupal.t('Make a search and save it as a Vehicle Removal Alert.', {}, { context: 'Vehicle removal search' }),
          Drupal.t(
            'You will be notified of new vehicle removal requests no more than once a day.',
            {},
            { context: 'Vehicle removal search' },
          ),
          Drupal.t(
            'You will receive an automatic reminder when the Vehicle Removal Alert is about to expire.',
            {},
            { context: 'Vehicle removal search' },
          ),
          Drupal.t(
            'You can cancel your subscription using the link sent with each notification.',
            {},
            { context: 'Vehicle removal search' },
          ),
          Drupal.t('Required fields are indicated with an asterisk (*).', {}, { context: 'Vehicle removal search' }),
        ],
        noSelectionsNotification: Drupal.t(
          'You have not selected any search criteria. You will be informed of all vehicle removal requests.',
          {},
          { context: 'Vehicle removal search' },
        ),
        tosCheckboxLabel: Drupal.t(
          'I have read the privacy policy and consent to the processing of my personal data for the purposes of the Vehicle Removal Alert Service',
          {},
          { context: 'Vehicle removal search' },
        ),
        tosLinkText: Drupal.t(
          'Read the vehicle removal and Vehicle Removal Alert Service (Siirtovahti Service) privacy policy',
          {},
          { context: 'Vehicle removal search' },
        ),
        tosLinkUrl: hakuvahti.texts.hakuvahti_tos_link_url || '',
        buttonLabel: Drupal.t(
          'Subscribe to the Vehicle Removal Alert Service',
          {},
          { context: 'Vehicle removal search' },
        ),
        submittedTitle: Drupal.t(
          'Your Vehicle Removal Alert Service subscription is almost ready',
          {},
          { context: 'Vehicle removal search' },
        ),
        submittedDescription: Drupal.t(
          'Confirm your subscription to the Vehicle Removal Alert Service with a link that you can choose to receive by email, SMS or both. If you subscribed to both email and SMS alerts, please confirm the subscription separately for both.',
          {},
          { context: 'Vehicle removal search' },
        ),
      }}
    />
  );

  if (isSearching) {
    return (
      <div className='hdbt-search--react__results'>
        <ResultsHeader
          resultText={Drupal.t('Searching for results...', {}, { context: 'React search: Fetching results title' })}
          ref={loadingHeaderRef}
        />
        {useMap ? <LoadingOverlay /> : <GhostList count={Global.size} />}
      </div>
    );
  }

  if (error) {
    // The search monitor stays available: the subscribe buttons on the page
    // open its dialog, and the dialog tells if the subscription fails too.
    return (
      <div className='hdbt-search--react__results'>
        <ResultsError error={error} ref={scrollTarget} />
        <div ref={dialogTargetRef} />
        {searchMonitor && <div className='hdbt-search--react__result-top-area-item'>{searchMonitor}</div>}
      </div>
    );
  }

  if (!data?.hits?.hits?.length) {
    return (
      <Header total={0} dialogTarget={dialogTargetRef}>
        <ResultsEmpty
          ref={scrollTarget}
          leftActions={searchMonitor}
          resultText={Drupal.t('No active vehicle removal requests', {}, { context: 'Vehicle removal search' })}
          bodyText={Drupal.t(
            "Subscribe to the Vehicle Removal Alert Service, and you'll be notified when new vehicle removal requests matching your search become active.",
            {},
            { context: 'Vehicle removal search' },
          )}
        >
          {pastRemovals.total > 0 && (
            <Notification
              className='announcement vehicle-removal-search__past-removals'
              label={Drupal.t(
                'There have been vehicle removal requests in the area that match your search',
                {},
                { context: 'Vehicle removal search' },
              )}
              type='info'
              headingLevel={4}
            >
              <div className='announcement__content-body'>
                <p>
                  {Drupal.formatPlural(
                    pastRemovals.total,
                    'During the past year, 1 vehicle removal request matching your search criteria has been in effect.',
                    'During the past year, @count vehicle removal requests matching your search criteria have been in effect.',
                    {},
                    { context: 'Vehicle removal search' },
                  )}
                  {pastRemovals.total > pastResultsSize.vehicleRemovals &&
                    ` ${Drupal.t(
                      'The list contains the five most recent removal requests.',
                      {},
                      { context: 'Vehicle removal search' },
                    )}`}
                </p>
                <ul>
                  {pastRemovals.items.map(({ id, address }) => (
                    // The addresses are not translated.
                    <li key={id} lang='fi'>
                      {address}
                    </li>
                  ))}
                </ul>
                <p>
                  {Drupal.t(
                    'Subscribe to Vehicle Removal Alert to receive notifications about new vehicle removal requests.',
                    {},
                    { context: 'Vehicle removal search' },
                  )}
                </p>
              </div>
            </Notification>
          )}
        </ResultsEmpty>
      </Header>
    );
  }

  const results = data.hits.hits;
  const total = typeof data.hits.total === 'number' ? data.hits.total : (data.hits.total?.value ?? 0);
  const pages = Math.floor(total / Global.size);
  const addLastPage = total > Global.size && total % Global.size;
  const totalPages = addLastPage ? pages + 1 : pages;
  const showPagination = !useMap && (pages > 1 || addLastPage);

  const updatePage = (e: SyntheticEvent, nextPage: number) => {
    e.preventDefault();
    setSubmittedState({ page: nextPage });
    onPageChange();
  };

  const tabs = (
    <TabList
      label={Drupal.t('Toggle between list and map view', {}, { context: 'Tab-list of Content list with count' })}
      selected={useMap ? 'map' : 'list'}
      onSelect={(value) => setUseMap(value === 'map')}
      tabs={[
        {
          value: 'list',
          id: 'vehicle-removal-results-tab-list',
          controls: 'vehicle-removal-results-tabpanel-list',
          label: Drupal.t('View as a list', {}, { context: 'Content list with count list tab text' }),
        },
        {
          value: 'map',
          id: 'vehicle-removal-results-tab-map',
          controls: 'vehicle-removal-results-tabpanel-map',
          label: Drupal.t('View in a map', {}, { context: 'Content list with count map tab text' }),
        },
      ]}
    />
  );

  return (
    <Header
      total={total}
      dialogTarget={dialogTargetRef}
      scrollTarget={scrollTarget}
      leftActions={searchMonitor}
      actions={tabs}
    >
      <div
        id={`vehicle-removal-results-tabpanel-${useMap ? 'map' : 'list'}`}
        role='tabpanel'
        aria-labelledby={`vehicle-removal-results-tab-${useMap ? 'map' : 'list'}`}
      >
        {useMap ? (
          <ResultsMap />
        ) : (
          <div ref={resultsListRef}>
            {results.map((hit) => (hit._source ? <ResultCard key={hit._id} item={hit._source} /> : null))}
          </div>
        )}
        {showPagination && (
          <Pagination currentPage={page || 1} pages={5} totalPages={totalPages} updatePage={updatePage} />
        )}
      </div>
    </Header>
  );
};

export default ResultsList;

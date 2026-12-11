import { Button, ButtonVariant } from 'hds-react';
import { useAtomValue, useSetAtom } from 'jotai';
import { type SyntheticEvent, useEffect, useMemo } from 'react';
import Filter from '../components/Filter';
import { SearchInput } from '../components/SearchInput';
import IndexFields from '../enum/IndexFields';
import useIndexQuery from '../hooks/useIndexQuery';
import useInitialQuery from '../hooks/useInitialQuery';
import {
  groupOptionsAtom,
  neighbourhoodOptionsAtom,
  stagedParamsAtom,
  topicOptionsAtom,
  urlUpdateAtom,
} from '../store';
import type AggregationItem from '../types/AggregationItem';
import SelectionsContainer from './SelectionsContainer';

const parseAggData = (data: AggregationItem[]) => {
  if (!data.length) {
    return [];
  }

  return data.map((item) => {
    const [name, tid] = item.key;

    return { label: name.toString(), value: tid.toString() };
  });
};

const FormContainer = () => {
  const stagedParams = useAtomValue(stagedParamsAtom);
  const setParams = useSetAtom(urlUpdateAtom);
  const setTopicOptions = useSetAtom(topicOptionsAtom);
  const setNeighbourhoodOptions = useSetAtom(neighbourhoodOptionsAtom);
  const setGroupOptions = useSetAtom(groupOptionsAtom);
  const initialQuery = useInitialQuery();
  const { data, isLoading, isValidating } = useIndexQuery({ query: initialQuery, multi: true, key: 'initialdata' });

  const { topicOptions, neighbourhoodOptions, groupOptions } = useMemo(() => {
    const [topicData, neighbourhoodData, groupData] = data?.responses ?? [];

    return {
      topicOptions: parseAggData(topicData?.aggregations?.[IndexFields.FIELD_NEWS_ITEM_TAGS]?.buckets || []),
      neighbourhoodOptions: parseAggData(
        neighbourhoodData?.aggregations?.[IndexFields.FIELD_NEWS_NEIGHBOURHOODS]?.buckets || [],
      ),
      groupOptions: parseAggData(groupData?.aggregations?.[IndexFields.FIELD_NEWS_GROUPS]?.buckets || []),
    };
  }, [data]);

  useEffect(() => {
    setTopicOptions(topicOptions);
    setNeighbourhoodOptions(neighbourhoodOptions);
    setGroupOptions(groupOptions);
  }, [topicOptions, neighbourhoodOptions, groupOptions, setTopicOptions, setNeighbourhoodOptions, setGroupOptions]);

  const onSubmit = (event: SyntheticEvent<HTMLFormElement>) => {
    event.preventDefault();
    setParams({ ...stagedParams, page: 1 });
  };

  const loading = isLoading || isValidating;
  const topicLabel = Drupal.t('Topics', {}, { context: 'News archive topics label' });
  const neighbourhoodLabel = Drupal.t('City districts', {}, { context: 'News archive neighbourhoods label' });
  const groupLabel = Drupal.t('Target groups', {}, { context: 'News archive groups label' });

  return (
    // biome-ignore lint/a11y/useSemanticElements: We use form with role for now
    <form
      className='hdbt-search--react__form-container'
      role='search'
      aria-label={Drupal.t('News archive', {}, { context: 'Search landmark name' })}
      onSubmit={onSubmit}
    >
      <SearchInput />
      <div className='hdbt-search--react__dropdown-filters'>
        {topicOptions && (
          <Filter
            label={topicLabel}
            options={topicOptions}
            placeholder={Drupal.t('All topics', {}, { context: 'News archive topics placeholder' })}
            stateKey='topic'
          />
        )}
        {neighbourhoodOptions && (
          <Filter
            label={neighbourhoodLabel}
            options={neighbourhoodOptions}
            placeholder={Drupal.t('All city districts', {}, { context: 'News archive neighbourhoods placeholder' })}
            stateKey='neighbourhoods'
          />
        )}
        {groupOptions && (
          <Filter
            label={groupLabel}
            options={groupOptions}
            placeholder={Drupal.t('All target groups', {}, { context: 'News archive groups placeholder' })}
            stateKey='groups'
          />
        )}
      </div>
      <div className='hdbt-search--react__submit'>
        <Button
          className='hdbt-search--react__submit-button'
          disabled={loading}
          type='submit'
          variant={ButtonVariant.Primary}
        >
          {Drupal.t('Search', {}, { context: 'React search: submit button label' })}
        </Button>
      </div>
      <SelectionsContainer groups={groupOptions} neighbourhoods={neighbourhoodOptions} topic={topicOptions} />
    </form>
  );
};

export default FormContainer;

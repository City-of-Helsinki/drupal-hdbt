import { useAtomValue, useSetAtom } from 'jotai';
import { type FormEvent, useEffect, useEffectEvent, useMemo } from 'react';
import { endOfDay, startOfDay } from '@/react/common/helpers/dateUtils';
import SubmitButton from '../../../components/SubmitButton';
import { formErrorsAtom, updateUrlAtom } from '../../../store';
import { InstructionLanguageFilter } from '../components/InstructionLanguageFilter';
import { SearchBar } from '../components/SearchBar';
import { StartDateFilter } from '../components/StartDateFilter';
import { TeachingModeFilter } from '../components/TeachingModeFilter';
import { initializeStateAtom, visibleParams } from '../store';
import { SelectionsContainer } from './SelectionsContainer';

const dateBreakpoints = {
  autumn: {
    end: { month: 12, day: 31 },
    label: Drupal.t('Autumn', {}, { context: 'Cross-institutional studies: date filter option' }),
    start: { month: 8, day: 1 },
  },
  spring: {
    end: { month: 5, day: 31 },
    label: Drupal.t('Spring', {}, { context: 'Cross-institutional studies: date filter option' }),
    start: { month: 1, day: 1 },
  },
  summer: {
    end: { month: 7, day: 31 },
    label: Drupal.t('Summer', {}, { context: 'Cross-institutional studies: date filter option' }),
    start: { month: 6, day: 1 },
  },
};

const seasonOrder: (keyof typeof dateBreakpoints)[] = ['spring', 'summer', 'autumn'];

const generateDateOptions = (dateOverride?: Date) => {
  const today = dateOverride ?? new Date();
  const options = new Map<string, { start: Date; end: Date }>();

  const semesters = [0, 1].flatMap((yearOffset) =>
    seasonOrder.map((season) => {
      const { start, end, label } = dateBreakpoints[season];
      return {
        end: endOfDay(new Date(today.getFullYear() + yearOffset, end.month - 1, end.day)),
        label,
        season,
        start: startOfDay(new Date(today.getFullYear() + yearOffset, start.month - 1, start.day)),
      };
    }),
  );

  let index = semesters.findIndex(({ end }) => today.getTime() <= end.getTime());
  if (index === -1) {
    index = 0;
  }

  while (options.size < 3 && index < semesters.length) {
    const { end, label, start } = semesters[index];
    const seasonalLabel = `${label} ${start.getFullYear()}`;
    options.set(seasonalLabel, { start, end });
    index++;
  }

  return options;
};

export const CrossStudiesFormContainer = ({
  initialize,
  initialized,
  dateOverride,
}: {
  initialize: () => void;
  initialized: boolean;
  dateOverride?: Date;
}) => {
  const errors = useAtomValue(formErrorsAtom);
  const updateUrl = useSetAtom(updateUrlAtom);
  const initializeAtom = useSetAtom(initializeStateAtom);
  const dateOptions = useMemo(() => generateDateOptions(dateOverride), [dateOverride]);

  // Runs once on mount, reading the latest props without re-triggering on change.
  const initializeOnMount = useEffectEvent(() => {
    if (initialized) return;
    initializeAtom(dateOptions);
    initialize();
  });

  useEffect(() => {
    initializeOnMount();
  }, []);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    updateUrl(visibleParams);
  };

  return (
    // biome-ignore lint/a11y/useSemanticElements: We use form with role for now
    <form
      className='hdbt-search--react__form-container'
      onSubmit={handleSubmit}
      role='search'
      aria-label={Drupal.t('Cross-institutional studies', {}, { context: 'Search landmark name' })}
    >
      <div className='event-form__filters-container'>
        <SearchBar />
        <div className='event-form__filter-section-container'>
          <StartDateFilter dateOptions={dateOptions} />
          <TeachingModeFilter />
          <InstructionLanguageFilter />
        </div>
        <SubmitButton disabled={errors.invalidStartDate} />
        <SelectionsContainer />
      </div>
    </form>
  );
};

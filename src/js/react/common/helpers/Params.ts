import type OptionType from '@/types/OptionType';

const transformDropdownsValues = <T extends OptionType>(
  paramOptions: string[] | undefined = [],
  availableOptions: T[] = [],
) => {
  const transformedOptions: T[] = [];

  paramOptions.forEach((selection: string) => {
    const matchedOption = availableOptions.find((option) => option.value.toString() === selection.toString());

    if (matchedOption) {
      transformedOptions.push(matchedOption);
    }
  });

  return transformedOptions;
};

export default transformDropdownsValues;

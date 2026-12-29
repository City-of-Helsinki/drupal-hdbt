((Drupal, drupalSettings, once) => {
  // Cache the fetch per language so re-focusing doesn't refetch.
  const suggestionsByLang = {};

  function fetchSuggestions(lang) {
    if (!suggestionsByLang[lang]) {
      suggestionsByLang[lang] = fetch(`/${lang}/api/v1/search-suggestions`)
        .then((response) => (response.ok ? response.json() : []))
        .catch(() => []);
    }
    return suggestionsByLang[lang];
  }

  const ACTIVE_CLASS = 'hdbt-search-suggestions__option--active';

  Drupal.behaviors.hdbtSearchSuggestions = {
    attach(context) {
      once('hdbt-search-suggestions', '[data-search-suggestions]', context).forEach((input) => {
        const form = input.closest('.helfi-search__form');
        const anchor = input.closest('.hds-search-input__input') || input;
        if (!form) return;

        // Close suggestions once focus leaves the input and its buttons,
        // not the whole dropdown/form.
        const boundary = input.parentElement || form;

        const list = document.createElement('div');
        list.id = `${input.id}-suggestions`;
        list.className = 'hdbt-search-suggestions';
        list.hidden = true;
        list.setAttribute('role', 'listbox');
        list.setAttribute(
          'aria-label',
          Drupal.t('Search suggestions', {}, { context: 'Accessible label for the search suggestions list' }),
        );
        anchor.insertAdjacentElement('afterend', list);

        // Combobox pattern: focus stays in the input, the arrow keys move a
        // highlight through the options and the highlighted option is exposed
        // to assistive tech with aria-activedescendant. aria-expanded is only
        // valid on the input because it is a combobox.
        input.setAttribute('role', 'combobox');
        input.setAttribute('aria-autocomplete', 'none');
        input.setAttribute('aria-controls', list.id);
        input.setAttribute('aria-expanded', 'false');

        let activeIndex = -1;
        const getOptions = () => list.querySelectorAll('[role="option"]');

        // Only the class and aria-activedescendant follow the highlight.
        // aria-selected stays false (nothing is selected until Enter or a
        // click) and toggling it too makes VoiceOver announce the option twice,
        // cutting off the first reading.
        const setActive = (index) => {
          const options = getOptions();
          options.forEach((option, i) => {
            option.classList.toggle(ACTIVE_CLASS, i === index);
          });
          activeIndex = options[index] ? index : -1;

          if (activeIndex >= 0) {
            input.setAttribute('aria-activedescendant', options[activeIndex].id);
            options[activeIndex].scrollIntoView({ block: 'nearest' });
          } else {
            input.removeAttribute('aria-activedescendant');
          }
        };

        const close = () => {
          setActive(-1);
          list.hidden = true;
          list.innerHTML = '';
          input.setAttribute('aria-expanded', 'false');
        };

        const select = (term) => {
          input.value = term;
          close();
          form.requestSubmit();
        };

        list.addEventListener('mousedown', (event) => {
          // Keep focus in the input even when the list is clicked.
          event.preventDefault();
          // Clicking blank space in the list (not an option, not the
          // scrollbar) closes it, so it doesn't stay open over whatever
          // is behind it.
          const clickedScrollbar = event.target === list && event.offsetX >= list.clientWidth;
          if (!clickedScrollbar && !event.target.closest('[role="option"]')) {
            close();
          }
        });

        const open = (suggestions) => {
          setActive(-1);
          list.innerHTML = '';
          if (!suggestions.length) {
            close();
            return;
          }
          suggestions.forEach(({ term }, index) => {
            const option = document.createElement('div');
            option.id = `${list.id}-option-${index}`;
            option.className = 'hdbt-search-suggestions__option';
            option.setAttribute('role', 'option');
            option.setAttribute('aria-selected', 'false');
            option.textContent = term;
            option.addEventListener('click', () => select(term));
            list.appendChild(option);
          });
          list.hidden = false;
          input.setAttribute('aria-expanded', 'true');
        };

        const showSuggestions = () => {
          fetchSuggestions(drupalSettings.path?.currentLanguage || 'en').then((suggestions) => {
            // The first fetch is async: don't open if the user has typed or
            // left the field while it was loading.
            if (input.value === '' && document.activeElement === input) {
              open(suggestions);
            }
          });
        };

        // Suggestions are not autocomplete dropdown: they only make sense
        // for an empty input, whether that's on focus, after clearing, or
        // after typing something and then deleting it again.
        input.addEventListener('focus', () => {
          if (input.value === '') {
            showSuggestions();
          }
        });

        input.addEventListener('input', () => {
          if (input.value === '') {
            showSuggestions();
          } else {
            close();
          }
        });

        // Arrow keys and Enter on the input. Listen in the capture phase on
        // the form so this runs before the input's inline onkeydown, which
        // would otherwise submit the form on Enter before the highlighted
        // option is picked.
        form.addEventListener(
          'keydown',
          (event) => {
            if (event.target !== input) return;

            if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
              event.preventDefault();
              if (list.hidden) {
                if (input.value === '') showSuggestions();
                return;
              }
              const count = getOptions().length;
              if (!count) return;
              if (event.key === 'ArrowDown') {
                setActive((activeIndex + 1) % count);
              } else {
                setActive(activeIndex <= 0 ? count - 1 : activeIndex - 1);
              }
              return;
            }

            if (event.key === 'Enter' && !list.hidden && activeIndex >= 0) {
              const option = getOptions()[activeIndex];
              if (!option) return;
              event.preventDefault();
              event.stopPropagation();
              option.click();
            }
          },
          true,
        );

        // Escape closes just the suggestions. Stop it from bubbling further
        // so it doesn't also close the enclosing dropdown on the same key
        // press - a second Escape does that instead.
        boundary.addEventListener('keydown', (event) => {
          if (event.key === 'Escape' && !list.hidden) {
            close();
            event.stopPropagation();
          }
        });

        // No trigger buttons here, so there's nothing to wait for Safari to
        // settle focus onto - skip the default 300ms margin.
        Drupal.toastPositioner.attachFocusOut(boundary, close, [], { delay: 10 });
      });
    },
  };
})(Drupal, drupalSettings, once);

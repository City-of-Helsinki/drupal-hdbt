((Drupal, once) => {
  // Validates the Helsinki near you block form before it is submitted.
  // An empty address shows the required error. Otherwise the address is
  // checked against the address search, and the not found error is shown
  // if nothing is found.
  const ADDRESS_CHECK_TIMEOUT = 5000;

  const addDescribedBy = (input, id) => {
    const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter(Boolean);
    if (!ids.includes(id)) {
      ids.push(id);
    }
    input.setAttribute('aria-describedby', ids.join(' '));
  };

  const removeDescribedBy = (input, id) => {
    const ids = (input.getAttribute('aria-describedby') || '').split(/\s+/).filter((value) => value && value !== id);
    if (ids.length) {
      input.setAttribute('aria-describedby', ids.join(' '));
    } else {
      input.removeAttribute('aria-describedby');
    }
  };

  /**
   * Checks if the address search finds the given address.
   *
   * @param {string} url The address search URL.
   * @param {string} address The address.
   * @return {Promise<boolean>} False if nothing was found.
   */
  const addressExists = async (url, address) => {
    const requestUrl = new URL(url, window.location.origin);
    requestUrl.searchParams.set('q', address);
    const response = await fetch(requestUrl.toString(), {
      signal: AbortSignal.timeout(ADDRESS_CHECK_TIMEOUT),
    });

    // The address search answers 400 when the address has no searchable
    // characters. Treat it as not found.
    if (!response.ok && response.status !== 400) {
      throw new Error(`Address search failed with status ${response.status}`);
    }
    const results = await response.json();
    return Array.isArray(results) && results.length > 0;
  };

  Drupal.behaviors.hdbtHelsinkiNearYouSearchValidation = {
    attach(context) {
      once(
        'hdbt-helsinki-near-you-search-validation',
        '.component--banner--helsinki-near-you .helsinki-near-you-search__form',
        context,
      ).forEach((form) => {
        const container = form.querySelector('.hds-text-input');
        const input = form.querySelector('.hds-text-input__input');
        const errors = {
          required: form.querySelector('[data-search-required-error]'),
          notFound: form.querySelector('[data-search-not-found-error]'),
        };
        const addressCheckUrl = form.dataset.addressCheckUrl;
        if (!container || !input || !errors.required || !errors.notFound || !addressCheckUrl) return;

        let checking = false;

        const showError = (type) => {
          Object.entries(errors).forEach(([name, error]) => {
            const visible = name === type;
            error.hidden = !visible;
            if (visible) {
              addDescribedBy(input, error.id);
            } else {
              removeDescribedBy(input, error.id);
            }
          });

          container.classList.toggle('hds-text-input--invalid', Boolean(type));
          // The location autocomplete does not open its suggestions on focus
          // when the input has the error class, so the list doesn't cover
          // the error message when the input is focused below.
          input.classList.toggle('error', Boolean(type));
          if (type) {
            input.setAttribute('aria-invalid', 'true');
          } else {
            input.removeAttribute('aria-invalid');
          }
        };

        form.addEventListener('submit', async (event) => {
          event.preventDefault();
          const value = input.value.trim();

          if (value === '') {
            showError('required');
            input.focus();
            return;
          }

          if (checking) return;
          checking = true;
          form.setAttribute('aria-busy', 'true');

          let found = true;
          try {
            found = await addressExists(addressCheckUrl, value);
          } catch (_e) {
            // Let the results page handle the address if the check fails.
            found = true;
          } finally {
            checking = false;
            form.removeAttribute('aria-busy');
          }

          if (!found) {
            showError('notFound');
            input.focus();
            return;
          }

          showError(null);
          // Native submit does not fire the submit event again.
          form.submit();
        });

        // Clear the errors as soon as the user starts typing.
        input.addEventListener('input', () => {
          if (input.value.trim() !== '') {
            showError(null);
          }
        });
      });
    },
  };
})(Drupal, once);

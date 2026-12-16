((Drupal, once) => {
  // Validates the search forms of the search block paragraphs, such as the
  // contact search and the Helsinki near you paragraphs.
  //
  // The form must have the data-search-block-validation attribute. An empty
  // search field shows the [data-search-required-error] element. If the form
  // has a data-address-check-url attribute, the address is also checked
  // against the address search and the [data-search-not-found-error] element
  // is shown when nothing is found.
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

  Drupal.behaviors.hdbtSearchBlockFormValidation = {
    attach(context) {
      once('hdbt-search-block-form-validation', 'form[data-search-block-validation]', context).forEach((form) => {
        const input = form.querySelector('.hds-search-input__input, .hds-text-input__input');
        if (!input) return;

        const container = input.closest('.hds-search-input, .hds-text-input');
        const errors = {
          required: form.querySelector('[data-search-required-error]'),
          notFound: form.querySelector('[data-search-not-found-error]'),
        };
        const invalidClass = container?.classList.contains('hds-search-input')
          ? 'hds-search-input--invalid'
          : 'hds-text-input--invalid';
        const addressCheckUrl = form.dataset.addressCheckUrl;
        let checking = false;

        const showError = (type) => {
          Object.entries(errors).forEach(([name, error]) => {
            if (!error) return;
            const visible = name === type;
            error.hidden = !visible;
            if (visible) {
              addDescribedBy(input, error.id);
            } else {
              removeDescribedBy(input, error.id);
            }
          });

          container?.classList.toggle(invalidClass, Boolean(type));
          if (type) {
            input.setAttribute('aria-invalid', 'true');
          } else {
            input.removeAttribute('aria-invalid');
          }
        };

        form.addEventListener('submit', async (event) => {
          const value = input.value.trim();

          if (value === '') {
            event.preventDefault();
            showError(errors.required ? 'required' : null);
            input.focus();
            return;
          }

          if (!addressCheckUrl) {
            return;
          }

          event.preventDefault();
          if (checking) return;
          checking = true;
          form.setAttribute('aria-busy', 'true');

          let found = true;
          try {
            found = await addressExists(addressCheckUrl, value);
          } catch (_e) {
            // Let the search page handle the address if the check fails.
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

((Drupal, once) => {
  // Prevents submitting the contact search block form with an empty search
  // field and shows the error message under the input.
  Drupal.behaviors.hdbtContactSearchBlockFormValidation = {
    attach(context) {
      once(
        'hdbt-contact-search-block-form-validation',
        '.component--banner--contact-search .helfi-search__form',
        context,
      ).forEach((form) => {
        const container = form.querySelector('.hds-search-input');
        const input = form.querySelector('.hds-search-input__input');
        const error = form.querySelector('[data-search-required-error]');
        if (!container || !input || !error) return;

        const setInvalid = (invalid) => {
          container.classList.toggle('hds-search-input--invalid', invalid);
          error.hidden = !invalid;

          if (invalid) {
            input.setAttribute('aria-invalid', 'true');
            input.setAttribute('aria-describedby', error.id);
          } else {
            input.removeAttribute('aria-invalid');
            input.removeAttribute('aria-describedby');
          }
        };

        form.addEventListener('submit', (event) => {
          if (input.value.trim() === '') {
            event.preventDefault();
            setInvalid(true);
          }
        });

        // Clear the error as soon as the user starts typing.
        input.addEventListener('input', () => {
          if (input.value.trim() !== '') {
            setInvalid(false);
          }
        });
      });
    },
  };
})(Drupal, once);

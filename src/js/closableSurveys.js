import ClientHelpers from './clientHelpers';
import LocalStorageManager from './localStorageManager';

((Drupal) => {
  Drupal.behaviors.closableSurveys = {
    attach: function attach(context) {
      if (context !== document || window.closableSurveysInitialized) {
        return;
      }

      const survey = document.getElementById('helfi-survey__container');

      // Move the surveys block right after the dialog-off-canvas-main-canvas if it is present. If not move it as last
      // element inside the body element so that the header (h1, h2, etc.) structure will be correct. This also keeps
      // the survey outside the main canvas, which is set inert while the survey is open.
      // The block is resolved from the survey container, so it works regardless of the block's machine name.
      const blockSurveys = document.getElementById('block-surveys') || survey?.closest('[id^="block-"]') || survey;
      const offCanvas = document.getElementById('dialog-off-canvas-main-canvas');
      if (blockSurveys) {
        if (offCanvas) {
          offCanvas.parentNode.insertBefore(blockSurveys, offCanvas.nextSibling);
        } else {
          document.body.insertBefore(blockSurveys, document.body.lastChild);
        }
      }

      if (!survey) return;

      const root = document.documentElement;
      const surveyDelay = 15000;
      const remindLaterDelay = 120000;
      const surveyButtons = document.querySelectorAll('.dialog__actions .dialog__action-button');
      const surveyKey = 'hidden-helfi-surveys';
      const deferredSurveyKey = 'deferred-helfi-surveys';
      const storageManager = new LocalStorageManager('helfi-settings');
      let surveyFocusTrap = null;

      // Check if there is helfi_no_survey cookie set. This check is for Siteimprove so that
      // surveys are not set when the crawler is checking the site to avoid bug reports that are real issues.
      const siteimproveCrawler = ClientHelpers.isCookieSet('helfi_no_survey');

      function addToSurveyStorage() {
        const { uuid } = survey.dataset;
        if (uuid) {
          storageManager.addValue(surveyKey, uuid);
        }
      }

      function addFocusTrap() {
        surveyFocusTrap = window.focusTrap.createFocusTrap('#helfi-survey', {
          initialFocus: () => '#helfi-survey__title',
          fallbackFocus: '#helfi-survey',
        });
        surveyFocusTrap.activate();
      }

      function toggleNoScroll(enable) {
        root.classList.toggle('noscroll', enable);
      }

      function setBodyPaddingRight(enable) {
        if (enable) {
          document.body.style.paddingRight = `${window.innerWidth - document.documentElement.clientWidth}px`;
        } else {
          document.body.style.removeProperty('padding-right');
        }
      }

      function focusToCookieBanner() {
        // Check if the cookie banner exists and focus the appropriate button
        const cookieBanner = document.querySelector('.hds-cc__target');
        const shadowRoot = cookieBanner?.shadowRoot;
        const cookieButton = shadowRoot?.querySelector('.hds-cc__all-cookies-button');

        if (cookieBanner && cookieButton) {
          cookieButton.focus();
        }
      }

      function toggleOtherContentVisibility() {
        const mainContent = document.querySelector('.dialog-off-canvas-main-canvas');
        const cookieBanner = document.querySelector('.hds-cc__target');
        const skipToMain = document.querySelector('.skip-link--skip-to-main');
        const surveyContainer = document.getElementById('helfi-survey__container');

        if (mainContent && !mainContent.hasAttribute('inert') && surveyContainer) {
          mainContent.setAttribute('inert', '');
        } else {
          mainContent?.removeAttribute('inert');
        }

        if (skipToMain && !skipToMain.hasAttribute('inert') && surveyContainer) {
          skipToMain.setAttribute('inert', '');
        } else {
          skipToMain?.removeAttribute('inert');
        }

        if (cookieBanner && !cookieBanner.hasAttribute('inert') && surveyContainer) {
          cookieBanner.setAttribute('inert', '');
        } else {
          cookieBanner?.removeAttribute('inert');
        }
      }

      function showSurvey() {
        // Wait until an open modal dialog is closed.
        const modal = document.querySelector('dialog:modal');
        if (modal) {
          modal.addEventListener('close', showSurvey, { once: true });
          return;
        }

        const { uuid } = survey.dataset;
        const hiddenSurveys = storageManager.getValue(surveyKey) || [];
        const shouldShowSurvey = !uuid || !hiddenSurveys.includes(uuid);

        if (shouldShowSurvey) {
          survey.style.display = 'flex';
          setBodyPaddingRight(true);
          toggleNoScroll(true);
          addFocusTrap();
          toggleOtherContentVisibility();
        } else {
          survey.remove();
          toggleOtherContentVisibility();
          focusToCookieBanner();
        }
      }

      // Function to hide the survey and remove noscroll from body.
      function removeSurvey() {
        storageManager.deleteKey(deferredSurveyKey);
        addToSurveyStorage();
        surveyFocusTrap.deactivate();
        survey.remove();
        toggleNoScroll(false);
        setBodyPaddingRight(false);
        toggleOtherContentVisibility();
        focusToCookieBanner();
      }

      // Function to postpone the survey.
      function deferSurvey() {
        const { uuid } = survey.dataset;
        storageManager.setValue(deferredSurveyKey, { uuid, deferredAt: Date.now() });
        surveyFocusTrap.deactivate();
        survey.style.display = 'none';
        toggleNoScroll(false);
        setBodyPaddingRight(false);
        toggleOtherContentVisibility();
        setTimeout(() => {
          storageManager.deleteKey(deferredSurveyKey);
          if (document.contains(survey)) {
            showSurvey();
          }
        }, remindLaterDelay);
      }

      if (surveyButtons) {
        surveyButtons.forEach((button) => {
          button.addEventListener('click', button.id === 'helfi-survey__later-button' ? deferSurvey : removeSurvey);
        });
      }

      function handleEscapeKey(event) {
        if (event.key === 'Escape' && survey.checkVisibility()) {
          removeSurvey();
        }
      }

      document.body.addEventListener('keydown', handleEscapeKey);

      // Make sure that it's not Siteimprove Crawler viewing the site.
      if (!siteimproveCrawler) {
        const deferred = storageManager.getValue(deferredSurveyKey);
        const { uuid } = survey.dataset;

        // If this survey was previously deferred, schedule it to reappear after the remaining delay.
        if (deferred && deferred.uuid === uuid) {
          // Figure out the remaining delay if it was set on another page.
          const remaining = deferred.deferredAt + remindLaterDelay - Date.now();
          setTimeout(
            () => {
              storageManager.deleteKey(deferredSurveyKey);
              showSurvey();
            },
            // Guard against negative values when the delay has already been passed.
            Math.max(0, remaining),
          );
        } else {
          setTimeout(showSurvey, surveyDelay);
        }
      }

      window.closableSurveysInitialized = true;
    },
  };
})(Drupal);

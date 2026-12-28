import * as Sentry from '@sentry/react';
import {
  Button,
  ButtonVariant,
  Checkbox,
  Dialog,
  Fieldset,
  IconBell,
  Notification,
  NotificationSize,
  RadioButton,
  TextInput,
} from 'hds-react';
import type React from 'react';
import { useEffect, useRef, useState } from 'react';
import { primaryButtonTheme, secondaryButtonTheme } from '@/react/common/constants/buttonTheme';
import { defaultCheckboxStyle } from '@/react/common/constants/checkboxStyle';
import { defaultRadioButtonStyle } from '@/react/common/constants/radioButtonStyle';
import { defaultTextInputStyle } from '@/react/common/constants/textInputStyle';
import Tags from '@/react/common/Tags';
import type TagType from '@/types/TagType';

type FormError = { message: string; visible: boolean };

export type NotificationMethod = 'email' | 'sms' | 'email_sms';

type FormErrorContainer = {
  allVisible?: boolean;
  email?: FormError;
  phone?: FormError;
  termsAgreed?: FormError;
} | null;

interface SearchMonitorTexts {
  tosCheckboxLabel: string | undefined;
  tosLinkText: string | undefined;
  tosLinkUrl: string | undefined;
  instructionsLinkUrl?: string;
  noSelectionsNotification: string | undefined;
  /** Title shown in the dialog header. */
  dialogTitle?: string;
  /** Description paragraphs shown at the top of the form. */
  formDescription?: string[];
  /** Title shown after successful submission. */
  submittedTitle?: string;
  /** Description shown after successful submission. */
  submittedDescription?: string;
  /** Label for the button that opens the dialog and the submit button. */
  buttonLabel?: string;
}

interface SearchMonitorProps {
  /** Subscribe endpoint */
  apiUrl: string;
  dialogTargetRef: React.RefObject<HTMLDivElement | null>;
  /** Notification methods the user can choose from. Defaults to ['email']. */
  enabledNotificationMethods?: NotificationMethod[];
  selectionTags: TagType[];
  /** Form translations supplied by the application. */
  texts: SearchMonitorTexts;
  /** The user query */
  elasticQuery: string;
  /** Set to true if the query can contain user data. */
  secureQuery?: true;
  /** URL hash (e.g. '#open-hakuvahti') that auto-opens the dialog on page load. */
  openHash?: string;
}

const emailLabel: string = Drupal.t('Email address', {}, { context: 'Search monitor' });
const phoneLabel: string = Drupal.t('Phone number', {}, { context: 'Search monitor' });
const buttonLabel: string = Drupal.t('Subscribe to search alert', {}, { context: 'Search monitor' });
const tosLinkSuffix: string = Drupal.t('the link opens in a new tab, pdf', {}, { context: 'Search monitor' });
const errorAriaLabel = Drupal.t('Notification', {}, { context: 'Search monitor' });
const idTitle = 'hdbt-search__search-monitor__header';

/**
 * Helper hook for notification method radio buttons.
 */
function useNotificationMethod(enabledMethods: NotificationMethod[]) {
  const [notificationMethod, setNotificationMethod] = useState<NotificationMethod>(enabledMethods[0]);

  const showEmail = notificationMethod === 'email' || notificationMethod === 'email_sms';
  const showPhone = notificationMethod === 'sms' || notificationMethod === 'email_sms';
  const showRadioButtons = enabledMethods.length > 1;

  return [notificationMethod, setNotificationMethod, showEmail, showPhone, showRadioButtons] as const;
}

/**
 * Gets the message for a subscription request that failed.
 *
 * @param status - The response status, or null when no response was received.
 */
const getSubmitErrorMessage = (status: number | null): string => {
  // No response, or the service or a service it needs is down.
  if (status === null || [502, 503, 504].includes(status)) {
    return Drupal.t(
      'The search alert service is temporarily unavailable. Please try again later.',
      {},
      { context: 'Search monitor' },
    );
  }

  if (status === 429) {
    return Drupal.t(
      'You have tried to subscribe too many times. Please try again later.',
      {},
      { context: 'Search monitor' },
    );
  }

  return Drupal.t('Search alert subscription failed. Please try again.', {}, { context: 'Search monitor' });
};

const toBase64UTF8 = (str: string): string => {
  const utf8Bytes = new TextEncoder().encode(str);
  return btoa(String.fromCharCode(...utf8Bytes));
};

const SearchMonitor = ({
  apiUrl,
  dialogTargetRef,
  enabledNotificationMethods = ['email'],
  elasticQuery,
  selectionTags,
  texts,
  secureQuery,
  openHash,
}: SearchMonitorProps) => {
  const openDialogButtonRef = useRef<HTMLButtonElement | null>(null);

  // Form validation states
  const [errors, setErrors] = useState<FormErrorContainer>(null);
  const [termsAgreed, setTermsAgreed] = useState<boolean>(false);
  const [notificationMethod, setNotificationMethod, showEmail, showPhone, showRadioButtons] =
    useNotificationMethod(enabledNotificationMethods);
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [submittedQuery, setSubmittedQuery] = useState<string | null>(null);
  const submitted = submittedQuery === elasticQuery;
  // Clear the subscription whenever the search changes, so returning to an
  // already subscribed search shows the form again instead of the success view.
  const [previousQuery, setPreviousQuery] = useState(elasticQuery);
  if (elasticQuery !== previousQuery) {
    setPreviousQuery(elasticQuery);
    setSubmittedQuery(null);
  }
  const [errorMessages, setErrorMessages] = useState<string[]>([]);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isFormVisible, setIsFormVisible] = useState<boolean>(false);

  // Open dialog on openHash link click without modifying the URL.
  useEffect(() => {
    if (!openHash) return;

    const handleClick = (event: MouseEvent) => {
      const target = (event.target as HTMLElement).closest(`a[href="${openHash}"]`);
      if (target) {
        event.preventDefault();
        openerButtonRef.current = target as HTMLElement;
        setIsFormVisible(true);
      }
    };

    document.addEventListener('click', handleClick);
    return () => document.removeEventListener('click', handleClick);
  }, [openHash]);

  const onSubmit = async (event: React.FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    setSubmitError(null);

    if (errors && Object.keys(errors).length > 0) {
      setErrors({ ...errors, allVisible: true });

      const errorList = Object.entries(errors)
        .filter(([key, error]) => key !== 'allVisible' && error)
        .map(([key, error]) => {
          if (key === 'termsAgreed' && !termsAgreed) {
            return `${Drupal.t('The choice is mandatory', {}, { context: 'Search monitor' })}: ${Drupal.t('Terms of service', {}, { context: 'Search monitor' })}`;
          }

          if ((key === 'email' && !email) || (key === 'phone' && !phone)) {
            const fieldLabel = key === 'email' ? emailLabel : phoneLabel;
            return `${Drupal.t('This field is mandatory', {}, { context: 'Search monitor' })}: ${fieldLabel}`;
          }

          return (error as FormError).message;
        });
      setErrorMessages(errorList);

      return;
    }

    const requestBody = {
      elasticQuery: toBase64UTF8(elasticQuery),
      // Store the query in ATV if it contains user data.
      elasticQueryAtv: !!secureQuery,
      query: window.location.pathname + window.location.search,
      email: showEmail ? email : null,
      sms: showPhone ? phone : null,
      searchDescription: selectionTags.map(({ tag }) => tag).join(', '),
    };

    // Disable the button after submitting to prevent double submits
    const submitButton = document.getElementById('hdbt-search__search-monitor__submit-button');
    submitButton?.setAttribute('disabled', 'true');

    try {
      // Send form to Hakuvahti subscribe service
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestBody),
      });

      if (!requestBody.elasticQuery) {
        Sentry.captureException('Hakuvahti-query with empty elasticQuery-parameter has been submitted.');
      }

      if (!response.ok) {
        setErrorMessages([]);
        setSubmitError(getSubmitErrorMessage(response.status));
        return;
      }

      // Release submit locks and show success page
      setSubmittedQuery(elasticQuery);
      setErrorMessages([]);
    } catch {
      // The request did not get a response, e.g. the network is down.
      setErrorMessages([]);
      setSubmitError(getSubmitErrorMessage(null));
    } finally {
      submitButton?.removeAttribute('disabled');
    }
  };

  // This tackles the issue that focus moves constantly to the error message for example.
  useEffect(() => {
    setErrors((prevErrors) => {
      const formErrors: FormErrorContainer = {};
      if (showPhone) {
        if (!phone) {
          formErrors.phone = {
            message: `${Drupal.t('This field is mandatory', {}, { context: 'Search monitor' })}.`,
            visible: prevErrors?.allVisible || prevErrors?.phone?.visible || false,
          };
        }

        const phoneRegex = /^\+?[0-9\s-]{6,}$/;
        if (phone && !phoneRegex.test(phone)) {
          formErrors.phone = {
            message: Drupal.t(
              'The phone number you entered is not in the right format.',
              {},
              { context: 'Search monitor' },
            ),
            visible: prevErrors?.allVisible || prevErrors?.phone?.visible || false,
          };
        }
      }

      if (showEmail) {
        if (!email) {
          formErrors.email = {
            message: `${Drupal.t('This field is mandatory', {}, { context: 'Search monitor' })}.`,
            visible: prevErrors?.allVisible || prevErrors?.email?.visible || false,
          };
        }

        // Prevent invalid email address
        const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
        if (email && !emailRegex.test(email)) {
          formErrors.email = {
            message: Drupal.t(
              'The email address you entered is not in the right format.',
              {},
              { context: 'Search monitor' },
            ),
            visible: prevErrors?.allVisible || prevErrors?.email?.visible || false,
          };
        }
      }

      if (!termsAgreed) {
        formErrors.termsAgreed = {
          message: `${Drupal.t('The choice is mandatory', {}, { context: 'Search monitor' })}.`,
          visible: prevErrors?.allVisible || prevErrors?.email?.visible || false,
        };
      }

      return Object.keys(formErrors).length > 0 ? formErrors : null;
    });
  }, [email, phone, termsAgreed, showEmail, showPhone]);

  const resolvedInstructionsLinkUrl = texts.instructionsLinkUrl;

  const emailError =
    (errors?.allVisible && errors?.email) || errors?.email?.visible ? errors?.email.message : undefined;
  const phoneError =
    (errors?.allVisible && errors?.phone) || errors?.phone?.visible ? errors?.phone.message : undefined;
  const termsError =
    (errors?.allVisible && errors?.termsAgreed) || errors?.termsAgreed?.visible
      ? errors?.termsAgreed.message
      : undefined;

  const openerButtonRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const open = (event: CustomEvent) => {
      if (event.detail?.button instanceof HTMLElement) {
        openerButtonRef.current = event.detail.button;
      }
      setIsFormVisible(true);
    };
    window.addEventListener('hdbt:search-monitor:open', open as EventListener);
    return () => window.removeEventListener('hdbt:search-monitor:open', open as EventListener);
  }, []);

  useEffect(() => {
    const close = () => {
      setIsFormVisible(false);
      document
        .querySelectorAll('.hdbt-search__search-monitor__button[data-hds-component="button"]')
        .forEach((button) => {
          button.setAttribute('aria-expanded', 'false');
        });
      // Restore focus to the opener button
      if (openerButtonRef.current) {
        openerButtonRef.current.focus();
        openerButtonRef.current = null;
      }
    };
    window.addEventListener('hdbt:search-monitor:close', close);
    return () => window.removeEventListener('hdbt:search-monitor:close', close);
  }, []);

  return (
    <>
      <Button
        aria-controls='hdbt-search__search-monitor__content'
        aria-expanded={isFormVisible}
        className='hdbt-search__search-monitor__button'
        iconStart={<IconBell />}
        onClick={(event: React.MouseEvent) => {
          event.preventDefault();
          setIsFormVisible(!isFormVisible);
        }}
        ref={openDialogButtonRef}
        theme={secondaryButtonTheme}
        type='button'
        variant={ButtonVariant.Secondary}
      >
        {texts.buttonLabel ?? buttonLabel}
      </Button>

      <Dialog
        aria-labelledby={idTitle}
        aria-describedby={Drupal.t('Search alert', {}, { context: 'Search monitor' })}
        className='hdbt-search__search-monitor__content'
        close={() => {
          setIsFormVisible(false);
          window.dispatchEvent(new Event('hdbt:search-monitor:close'));
        }}
        closeButtonLabelText={Drupal.t('Close the order form', {}, { context: 'Search monitor' })}
        id='hdbt-search__search-monitor__content'
        isOpen={isFormVisible}
        focusAfterCloseRef={
          (openerButtonRef.current ? openerButtonRef : openDialogButtonRef) as React.RefObject<HTMLElement>
        }
        targetElement={dialogTargetRef.current || undefined}
      >
        {submitted ? (
          <>
            <Dialog.Header
              className='hdbt-search__search-monitor__heading'
              id={idTitle}
              title={
                texts.submittedTitle ??
                Drupal.t(
                  'You are almost done subscribing to search alert',
                  {},
                  { context: 'Search monitor submitted header' },
                )
              }
            />
            <Dialog.Content>
              <form
                className='hdbt-search__search-monitor'
                onSubmit={() => {
                  setIsFormVisible(false);
                  window.dispatchEvent(new Event('hdbt:search-monitor:close'));
                }}
              >
                <p>
                  {texts.submittedDescription ??
                    Drupal.t(
                      'Please confirm your subscription by clicking the link sent to your email address.',
                      {},
                      { context: 'Search monitor submitted content' },
                    )}
                </p>
                <div className='hdbt-search__search-monitor__buttons-container'>
                  <Button
                    className='hdbt-search__search-monitor__cancel-button'
                    theme={primaryButtonTheme}
                    type='submit'
                    variant={ButtonVariant.Primary}
                  >
                    {Drupal.t('Close')}
                  </Button>
                </div>
              </form>
            </Dialog.Content>
          </>
        ) : (
          <>
            <Dialog.Header
              className='hdbt-search__search-monitor__heading'
              id={idTitle}
              title={texts.dialogTitle ?? Drupal.t('Receive search alerts by email', {}, { context: 'Search monitor' })}
            />
            <Dialog.Content>
              <form noValidate onSubmit={onSubmit} className='hdbt-search__search-monitor'>
                {(
                  texts.formDescription ?? [
                    Drupal.t(
                      'Carry out a search according to your preferences and subscribe to search alerts.',
                      {},
                      { context: 'Search monitor content' },
                    ),
                    Drupal.t(
                      'You will receive an email with new search matches no more than once a day. You can cancel your subscription using the link you will receive with each notification.',
                      {},
                      { context: 'Search monitor content' },
                    ),
                    Drupal.t(
                      'Required fields are indicated with an asterisk (*).',
                      {},
                      { context: 'Search monitor content' },
                    ),
                  ]
                ).map((text) => (
                  <p key={text}>{text}</p>
                ))}

                {resolvedInstructionsLinkUrl && (
                  <p>
                    <a href={resolvedInstructionsLinkUrl} target='_blank' rel='noreferrer'>
                      {Drupal.t(
                        'More detailed instructions on how to use search alerts',
                        {},
                        { context: 'Search monitor instructions link' },
                      )}
                    </a>
                  </p>
                )}

                {errorMessages.length > 0 && (
                  <Notification
                    className='hdbt-search__search-monitor__error'
                    label={Drupal.t('Please check these selections', {}, { context: 'Search monitor' })}
                    size={NotificationSize.Medium}
                    type='error'
                    notificationAriaLabel={errorAriaLabel}
                  >
                    <ul>
                      {errorMessages.map((msg) => (
                        <li key={msg}>{msg}</li>
                      ))}
                    </ul>
                  </Notification>
                )}

                {submitError && (
                  <Notification
                    autofocus
                    className='hdbt-search__search-monitor__error'
                    label={Drupal.t('Subscription failed', {}, { context: 'Search monitor' })}
                    size={NotificationSize.Medium}
                    type='error'
                    notificationAriaLabel={errorAriaLabel}
                  >
                    {submitError}
                  </Notification>
                )}

                <section
                  aria-labelledby='hdbt-search__search-monitor__selections-heading'
                  className='hdbt-search__search-monitor__selections'
                >
                  <h3
                    id='hdbt-search__search-monitor__selections-heading'
                    className='hdbt-search__search-monitor__selections-heading'
                  >
                    {Drupal.t('Your search criteria', {}, { context: 'Search monitor selections heading' })}
                  </h3>
                  <div className='hdbt-search__search-monitor__selection-tags'>
                    <Tags insideCard={false} tags={selectionTags} />
                  </div>
                </section>
                {selectionTags.length === 0 && (
                  <Notification
                    label={Drupal.t(
                      'No search criteria selected',
                      {},
                      { context: 'Search monitor no selections notification title' },
                    )}
                    className='hdbt-search__search-monitor__no-selections'
                    notificationAriaLabel={errorAriaLabel}
                    size={NotificationSize.Small}
                    type='info'
                  >
                    {texts.noSelectionsNotification}
                  </Notification>
                )}

                {showRadioButtons && (
                  <Fieldset
                    className='hdbt-search__search-monitor__notification-methods'
                    heading={Drupal.t('How do you want to receive notifications?', {}, { context: 'Search monitor' })}
                  >
                    {enabledNotificationMethods.includes('email') && (
                      <RadioButton
                        checked={notificationMethod === 'email'}
                        id='hdbt-search__search-monitor__method-email'
                        label={Drupal.t('Email', {}, { context: 'Search monitor notification method' })}
                        name='hdbt-search__search-monitor__notification-method'
                        onChange={() => setNotificationMethod('email')}
                        style={{ ...defaultRadioButtonStyle }}
                        value='email'
                      />
                    )}
                    {enabledNotificationMethods.includes('sms') && (
                      <RadioButton
                        checked={notificationMethod === 'sms'}
                        id='hdbt-search__search-monitor__method-sms'
                        label={Drupal.t('SMS', {}, { context: 'Search monitor notification method' })}
                        name='hdbt-search__search-monitor__notification-method'
                        onChange={() => setNotificationMethod('sms')}
                        style={{ ...defaultRadioButtonStyle }}
                        value='sms'
                      />
                    )}
                    {enabledNotificationMethods.includes('email_sms') && (
                      <RadioButton
                        checked={notificationMethod === 'email_sms'}
                        id='hdbt-search__search-monitor__method-email-sms'
                        label={Drupal.t('Email and SMS', {}, { context: 'Search monitor notification method' })}
                        name='hdbt-search__search-monitor__notification-method'
                        onChange={() => setNotificationMethod('email_sms')}
                        style={{ ...defaultRadioButtonStyle }}
                        value='email_sms'
                      />
                    )}
                  </Fieldset>
                )}

                {showPhone && (
                  <TextInput
                    className='hdbt-search__search-monitor__phone'
                    errorText={phoneError}
                    id='hdbt-search__search-monitor__phone'
                    invalid={!!phoneError}
                    label={phoneLabel}
                    name='hdbt-search__search-monitor__phone'
                    onChange={(event) => setPhone(event.target.value)}
                    required
                    style={{ ...defaultTextInputStyle }}
                    type='tel'
                    value={phone}
                  />
                )}

                {showEmail && (
                  <TextInput
                    className='hdbt-search__search-monitor__email'
                    errorText={emailError}
                    id='hdbt-search__search-monitor__email'
                    invalid={!!emailError}
                    label={emailLabel}
                    name='hdbt-search__search-monitor__email'
                    onChange={(event) => setEmail(event.target.value)}
                    required
                    style={{ ...defaultTextInputStyle }}
                    type='email'
                    value={email}
                  />
                )}

                <a
                  href={texts.tosLinkUrl}
                  target='_blank'
                  rel='noreferrer'
                  className='hdbt-search__search-monitor__terms-link'
                >
                  {texts.tosLinkText} ({tosLinkSuffix})
                </a>

                <Checkbox
                  checked={termsAgreed}
                  className={`hdbt-search__search-monitor__terms${termsError ? ' hdbt-search__search-monitor__terms--error' : ''}`}
                  errorText={termsError}
                  id='hdbt-search__search-monitor__terms'
                  label={`${texts.tosCheckboxLabel}  *`}
                  name='hdbt-search__search-monitor__terms'
                  onChange={(event) => setTermsAgreed(event.target.checked)}
                  required
                  style={{ ...defaultCheckboxStyle, marginTop: 'var(--spacing-m)' }}
                />

                <div className='hdbt-search__search-monitor__buttons-container'>
                  <Button
                    className='hdbt-search--react__submit-button hdbt-search__search-monitor__submit-button'
                    id='hdbt-search__search-monitor__submit-button'
                    type='submit'
                  >
                    {texts.buttonLabel ?? buttonLabel}
                  </Button>
                  <Button
                    className='hdbt-search__search-monitor__cancel-button'
                    onClick={() => {
                      setIsFormVisible(false);
                      window.dispatchEvent(new Event('hdbt:search-monitor:close'));
                    }}
                    theme={secondaryButtonTheme}
                    type='button'
                    variant={ButtonVariant.Secondary}
                  >
                    {Drupal.t('Cancel')}
                  </Button>
                </div>
              </form>
            </Dialog.Content>
          </>
        )}
      </Dialog>
    </>
  );
};

export default SearchMonitor;

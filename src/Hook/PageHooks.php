<?php

declare(strict_types=1);

namespace Drupal\hdbt\Hook;

use Drupal\Core\Entity\ContentEntityInterface;
use Drupal\Core\Hook\Attribute\Hook;
use Drupal\Core\Routing\AdminContext;
use Drupal\Core\Session\AccountInterface;
use Drupal\Core\Theme\ThemeManagerInterface;
use Drupal\Core\Url;
use Drupal\helfi_api_base\GlobalUrl;
use Drupal\helfi_api_base\Language\DefaultLanguageResolverInterface;
use Symfony\Component\DependencyInjection\Attribute\Autowire;

/**
 * Page hook implementations.
 */
final readonly class PageHooks {

  public function __construct(
    #[Autowire(service: 'current_user')]
    private AccountInterface $currentUser,
    private ThemeManagerInterface $themeManager,
    #[Autowire(service: 'router.admin_context')]
    private AdminContext $adminContext,
    private DefaultLanguageResolverInterface $defaultLanguageResolver,
  ) {}

  /**
   * Implements hook_preprocess_HOOK().
   *
   * @phpstan-param array<string, mixed> $variables
   */
  #[Hook('preprocess_page')]
  public function preprocessPage(array &$variables): void {
    if (!$this->currentUser->isAuthenticated()) {
      $variables['user_not_logged_in'] = TRUE;
    }

    // Cache separately for logged-in and anonymous users
    // (affects header search form).
    $variables['#cache']['contexts'][] = 'user.roles:authenticated';

    if ($data = hdbt_get_settings('footer_color', 'footer_settings')) {
      $variables['page']['footer_color'] = $data;
    }

    // Check if current entity is published and set variable accordingly.
    $page_entity = hdbt_admin_tools_get_page_entity();
    if (
      $page_entity instanceof ContentEntityInterface &&
      method_exists($page_entity, 'isPublished')
    ) {
      $variables['published'] = $page_entity->isPublished();
    }

    $langcode = $variables['language']->getId();
    foreach (GlobalUrl::cases() as $url) {
      $variables[$url->value] = $url->url($langcode);
    }
    $variables['help_text_link_url'] = Url::fromUri($variables['ai_register_url']);
    $variables['helfi_search_form_url'] = _hdbt_resolve_ai_search_form_url($langcode);

    // Toggle between global and local navigation in twig templates.
    $variables['use_global_navigation'] = _hdbt_use_global_navigation();

    // Check if the search block is added to header branding.
    // This is currently tied to global navigation since you can't have search
    // without global navigation being enabled.
    $variables['use_search_block'] = _hdbt_use_global_navigation(TRUE);

    $this->addLanguageSwitcher($variables);

    // Check if the otherlangs block is added to header branding.
    // Notice that the block machine name needs to be exactly same as here.
    if (isset($variables['page']['header_branding']['external_header_language_links'])) {
      $variables['use_otherlangs_block'] = TRUE;
    }

    // Check if the profile block is added to header branding.
    // Notice that the block machine name needs to be exactly same as here.
    if (isset($variables['page']['header_branding']['profileblock'])) {
      $variables['use_profile_block'] = TRUE;
    }

    // Set active theme and theme path variables.
    $variables['active_theme'] = $this->themeManager->getActiveTheme()->getName();
    $variables['theme_path'] = _hdbt_get_theme_path();

    // Add the figcaption source order handler JS to current page.
    // CKEditor creates a <table> markup with <figcaption> after the <tbody>.
    // Fix the source order with JS.
    $variables['#attached']['library'][] = 'hdbt/table-figcaption';

    // Highlight search deep-links on public pages only.
    if (!$this->adminContext->isAdminRoute()) {
      $variables['#attached']['library'][] = 'hdbt/search-fragment-highlight';
    }
  }

  /**
   * Adds the variables and libraries of the language switcher.
   *
   * @phpstan-param array<string, mixed> $variables
   */
  private function addLanguageSwitcher(array &$variables): void {
    if (!isset($variables['page']['header_branding'])) {
      return;
    }

    $variables['#attached']['library'][] = 'hdbt/mobile-language-switcher';
    $variables['use_language_switcher_block'] = array_any(
      array_keys($variables['page']['header_branding']),
      static fn (string|int $key): bool => str_contains((string) $key, 'language_switcher'),
    );

    if (!$variables['use_language_switcher_block']) {
      return;
    }

    $variables['language_toasts'] = $this->defaultLanguageResolver->getDefaultLanguages();
    $variables['#attached']['drupalSettings']['hdbt']['language_toasts'] = $variables['language_toasts'];
    $variables['#attached']['library'][] = 'hdbt/language-toast';
  }

}

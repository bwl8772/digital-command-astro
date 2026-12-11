const contentButton = ':is(#content, [data-elementor-type="footer"]) button'

/** Keep imported Elementor and Astra widget CSS on the captured page.
 * Global `button` rules were painting Astro controls, including the menu. */
export function scopeImportedThemeStyles(html: string): string {
  return html
    .replace(/<link\b[^>]*widget-nav-menu[^>]*>/gi, '')
    .replaceAll('.elementor-kit-6444 button', `.elementor-kit-6444 ${contentButton}`)
    .replaceAll('.menu-toggle, button,', `.menu-toggle, ${contentButton},`)
    .replaceAll(
      'button:focus, .menu-toggle:hover, button:hover',
      `${contentButton}:focus, .menu-toggle:hover, ${contentButton}:hover`,
    )
}

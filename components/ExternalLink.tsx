import { type ComponentProps, useCallback } from 'react';
import { Platform } from 'react-native';
import { Link } from 'expo-router';
import { openBrowserAsync } from 'expo-web-browser';

// ============================================================================
// Types
// ============================================================================

type LinkProps = ComponentProps<typeof Link>;
// Keep `href` typed the same as the underlying `Link` component so we don't
// accidentally pass a plain `string` where a typed route/href union is
// expected by `expo-router`.
// Accept either a raw URL string (common when linking to external sites), or
// the typed `Link` href union used by `expo-router` (route names, templates,
// or route objects). This keeps the component flexible for both use-cases.
type ExternalLinkProps = Omit<LinkProps, 'href'> & { href: string | LinkProps['href'] };

// ============================================================================
// Constants
// ============================================================================

const PLATFORMS = {
  WEB: 'web',
} as const;

// ============================================================================
// Component
// ============================================================================

export function ExternalLink({ href, ...rest }: ExternalLinkProps) {
  const handlePress = useCallback(
    async (event: Parameters<NonNullable<LinkProps['onPress']>>[0]) => {
      if (Platform.OS !== PLATFORMS.WEB) {
        // Prevent default browser navigation on native platforms
        event.preventDefault();
        
        // Open link in in-app browser. `href` can be a string or a route object
        // (expo-router). Prefer string URLs; if it's a route object, use its
        // `pathname` when available.
        if (typeof href === 'string') {
          await openBrowserAsync(href);
        } else if ((href as any)?.pathname) {
          await openBrowserAsync((href as any).pathname);
        } else {
          // Fallback to string coercion (best effort)
          await openBrowserAsync(String(href));
        }
      }
    },
    [href]
  );

  return (
    <Link
      target="_blank"
      {...rest}
      href={href as any}
      onPress={handlePress}
    />
  );
}
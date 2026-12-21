import { useCallback, useSyncExternalStore } from "react";
import { APP_BASE_PATH } from "../lib/viteEnv";

export function stripBasePath(
  pathname: string,
  basePath = APP_BASE_PATH,
): string {
  const normalizedBase = basePath.replace(/\/+$/, "");
  if (!normalizedBase) return pathname || "/";
  if (pathname === normalizedBase || pathname === `${normalizedBase}/`) {
    return "/";
  }
  if (pathname.startsWith(`${normalizedBase}/`)) {
    return pathname.slice(normalizedBase.length);
  }
  return pathname || "/";
}

export function withBasePath(path: string, basePath = APP_BASE_PATH): string {
  const normalizedBase = basePath.replace(/\/+$/, "");
  const match = path.match(/^([^?#]*)(.*)$/);
  const rawPath = match ? match[1] : path;
  const suffix = match ? match[2] : "";
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;
  if (!normalizedBase) return `${normalizedPath}${suffix}`;
  if (
    normalizedPath === normalizedBase ||
    normalizedPath.startsWith(`${normalizedBase}/`)
  ) {
    return `${normalizedPath}${suffix}`;
  }
  if (normalizedPath === "/") return `${normalizedBase}/${suffix}`;
  return `${normalizedBase}${normalizedPath}${suffix}`;
}

export function tabIdFromPathname(pathname: string): string {
  const segment = pathname.replace(/^\/+/, "").split("/")[0];
  return segment === "import-export" ? "keymap" : segment || "home";
}

export function pathnameFromTabId(tabId: string): string {
  return tabId === "home" ? "/" : `/${tabId}`;
}

function subscribeToNavigation(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

export function usePathname(): string {
  return useSyncExternalStore(subscribeToNavigation, () =>
    stripBasePath(window.location.pathname),
  );
}

/**
 * Keeps the active tab in sync with the URL path (e.g. /keymap) so tabs
 * are reachable via direct links, browser back/forward, and sharing.
 */
export function useUrlTab(): [string, (tabId: string) => void] {
  const tabId = tabIdFromPathname(usePathname());

  const navigate = useCallback((nextTabId: string) => {
    const target = withBasePath(pathnameFromTabId(nextTabId));
    if (window.location.pathname !== target) {
      window.history.pushState(null, "", target);
    }
    // Keep route-level consumers (including page metadata) in sync.
    window.dispatchEvent(new PopStateEvent("popstate"));
  }, []);

  return [tabId, navigate];
}

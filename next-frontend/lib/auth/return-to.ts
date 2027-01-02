/**
 * Accepts only same-origin relative paths as a post-login destination.
 * Rejects absolute and protocol-relative URLs, and the backslash and control
 * characters that URL parsers rewrite into them.
 */
export function safeReturnTo(value: string | null | undefined): string {
  if (
    !value ||
    !value.startsWith("/") ||
    value.startsWith("//") ||
    /[\\\u0000-\u001f\u007f]/.test(value)
  ) {
    return "/";
  }
  return value;
}

/** Login URL that brings the user back to `path`; slashes are left readable. */
export function loginPath(path: string): string {
  return `/login?returnTo=${encodeURIComponent(path).replaceAll("%2F", "/")}`;
}

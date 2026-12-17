import { Project } from '../types/testing';

const MOBILE_APP_PATTERNS = [
  /\.(apk|ipa|aab|xapk|appx)$/i,
  /^(intent|market|itms-apps|itms-services):\/\//i,
];

const PACKAGE_ID_PATTERN = /^[a-z][a-z0-9_]*(\.[a-z0-9_]+){2,}$/i;

export function normalizeWebsiteUrl(rawUrl: string): string {
  const trimmed = rawUrl.trim();
  try {
    const parsed = new URL(trimmed);
    const cleanPath = parsed.pathname.replace(/\/+$/, '');
    return `${parsed.protocol.toLowerCase()}//${parsed.host.toLowerCase()}${cleanPath}`;
  } catch {
    return trimmed.toLowerCase().replace(/\/+$/, '');
  }
}

export function validateWebsiteUrl(
  rawUrl: string,
  existingProjects: Project[] = [],
  excludeProjectId?: string
): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return 'Please enter a website URL (e.g. https://example.com).';
  }

  if (MOBILE_APP_PATTERNS.some((re) => re.test(trimmed))) {
    return 'Mobile application files or deep links are not supported. Enter an HTTP or HTTPS website URL.';
  }

  if (PACKAGE_ID_PATTERN.test(trimmed) && !/^https?:\/\//i.test(trimmed)) {
    return 'Mobile package identifiers are not supported. Enter a full website URL starting with http:// or https://.';
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return 'Website URL must start with http:// or https:// (e.g. https://example.com).';
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return 'Please enter a valid website URL (e.g. https://example.com).';
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return 'Only HTTP and HTTPS website URLs are supported.';
  }

  if (
    !parsed.hostname ||
    (/\s/.test(trimmed)) ||
    (!parsed.hostname.includes('.') && parsed.hostname !== 'localhost')
  ) {
    return 'Please enter a valid domain name (e.g. https://example.com).';
  }

  if (
    parsed.hostname === 'localhost' ||
    parsed.hostname.endsWith('.localhost') ||
    parsed.hostname.endsWith('.local')
  ) {
    return 'Only publicly reachable websites can be scanned.';
  }

  if (parsed.username || parsed.password) {
    return 'Website URLs must not contain credentials.';
  }

  if (parsed.port && parsed.port !== '80' && parsed.port !== '443') {
    return 'Only standard HTTP and HTTPS ports are supported.';
  }

  if (/\.(apk|ipa|aab|xapk)$/i.test(parsed.pathname)) {
    return 'Android or iOS application files (.apk, .ipa, .aab) are not supported. Enter a website URL.';
  }

  const normalizedInput = normalizeWebsiteUrl(trimmed);
  const duplicate = existingProjects.find(
    (p) => p.id !== excludeProjectId && normalizeWebsiteUrl(p.baseUrl) === normalizedInput
  );

  if (duplicate) {
    return `This website URL is already registered in "${duplicate.name}".`;
  }

  return null;
}

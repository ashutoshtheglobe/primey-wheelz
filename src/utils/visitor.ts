const VISITOR_ID_KEY = "primey_wheelz_visitor_id";
const EMAIL_CAPTURED_KEY = "primey_wheelz_email_captured";
const POPUP_DISMISSED_KEY = "primey_wheelz_alerts_popup_dismissed";
const VISITOR_COOKIE_NAME = "pw_visitor_id";

function generateUuidV4(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null;
  const match = document.cookie
    .split("; ")
    .find((row) => row.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.split("=")[1]) : null;
}

export function getOrCreateVisitorId(): string | null {
  if (typeof window === "undefined") return null;

  try {
    let id = window.localStorage.getItem(VISITOR_ID_KEY) || readCookie(VISITOR_COOKIE_NAME);
    if (!id) {
      id = generateUuidV4();
    }
    window.localStorage.setItem(VISITOR_ID_KEY, id);
    document.cookie = `${VISITOR_COOKIE_NAME}=${encodeURIComponent(id)}; path=/; max-age=31536000; SameSite=Lax`;
    return id;
  } catch {
    return readCookie(VISITOR_COOKIE_NAME) || generateUuidV4();
  }
}

export function markVisitorEmailCaptured(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(EMAIL_CAPTURED_KEY, "1");
    window.dispatchEvent(new Event("primeyEmailCaptured"));
  } catch {
    // ignore storage failures
  }
}

export function hasVisitorEmailCaptured(): boolean {
  if (typeof window === "undefined") return false;
  try {
    return window.localStorage.getItem(EMAIL_CAPTURED_KEY) === "1";
  } catch {
    return false;
  }
}

export function dismissAlertsPopup(): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(POPUP_DISMISSED_KEY, String(Date.now()));
  } catch {
    // ignore storage failures
  }
}

export function isAlertsPopupDismissed(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(POPUP_DISMISSED_KEY);
    if (!raw) return false;
    const dismissedAt = Number(raw);
    if (!Number.isFinite(dismissedAt)) return true;
    // Re-allow after 7 days if dismissed without subscribing
    return Date.now() - dismissedAt < 7 * 24 * 60 * 60 * 1000;
  } catch {
    return false;
  }
}

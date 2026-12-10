export const isIOS =
  /iPad|iPhone|iPod/.test(navigator.userAgent) ||
  (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);

export const isAndroid = /Android/i.test(navigator.userAgent);

/** True when opened from the Home Screen icon (not inside a browser tab). */
export const isStandalone =
  window.matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;

/** WhatsApp / Instagram / Facebook in-app browsers can't add to Home Screen. */
export const isInAppBrowser = /FBAN|FBAV|Instagram|WhatsApp|Line\/|GSA\//i.test(navigator.userAgent);

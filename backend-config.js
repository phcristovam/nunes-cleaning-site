/* Public values only. No secrets belong in this file. */
window.NUNES_LEAD_CONFIG = Object.freeze({
  // Google Apps Script web app URL (ends in /exec). Leads go to the Google Sheet + email alert.
  appsScriptUrl: '',
  // Optional Cloudflare fallback (cloudflare/worker). Used only when appsScriptUrl is empty.
  workerUrl: '',
  turnstileSiteKey: '',
});

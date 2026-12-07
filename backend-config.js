/* Public values only. No secrets belong in this file. */
window.NUNES_LEAD_CONFIG = Object.freeze({
  // Google Apps Script web app URL (ends in /exec). Leads go to the Google Sheet + email alert.
  appsScriptUrl: 'https://script.google.com/macros/s/AKfycbwmHjlZDvFnZZstcru2EML85-kL45373EmpDEB2GCVvjogUOzdNEFCaXyWse7MMgh1r/exec',
  // Optional Cloudflare fallback (cloudflare/worker). Used only when appsScriptUrl is empty.
  workerUrl: '',
  turnstileSiteKey: '',
});

# Lead intake: Google Sheet + email alert

The quote form on the website posts to this Google Apps Script web app. For every valid request it:

1. adds a row to the **Leads** tab of the spreadsheet *Nunes Cleaning | Website leads* (Received, Name, Email, Phone, City, Service, Status, Notes, Email alert);
2. emails the alert recipients. **Reply** in that email goes straight to the customer.

Spam protection: hidden honeypot field, minimum time on page before sending, duplicate guard (same email + service within 2 minutes), server-side validation, formula-injection guard, and a cap of 30 alert emails per hour to protect the Gmail quota (leads above the cap are still saved, with "Skipped (limit)").

## Where things live

| What | Where |
|---|---|
| Spreadsheet | Owner: pedrin.phc@gmail.com, shared as editor with the client |
| Script | Bound to the spreadsheet (Extensions > Apps Script) |
| Web app URL | `appsScriptUrl` in `/backend-config.js` (public, not a secret) |
| Alert recipients | `NOTIFY_EMAIL_DEFAULT` in `Config.js` (git-ignored) or Script Property `NOTIFY_EMAIL` |

## Day to day

- Change who gets alerts without redeploying: in the script editor, **Project Settings > Script properties**, add `NOTIFY_EMAIL` with one or more comma-separated emails.
- Track each lead in the **Status** column (New, Contacted, Quoted, Won, Lost) and use **Notes** freely. Do not rename the **Leads** tab or reorder its columns.

## Updating the code

Requires [clasp](https://github.com/google/clasp) logged in as the owner, `.clasp.json` (git-ignored, created by `clasp create-script` or `clasp clone <scriptId>`), and `Config.js` copied from `Config.example.js`.

```sh
cd google-apps-script
npx @google/clasp push --force
npx @google/clasp list-deployments
# Keep the same public URL by updating the existing deployment:
npx @google/clasp update-deployment <deploymentId> --description "what changed"
```

Run `npm test` from the repository root first; `tests/apps-script.test.mjs` exercises `Code.js` against mocked Sheets, Gmail and cache services.

## First install (already done)

1. `clasp create-script --type sheets --title "Nunes Cleaning | Website leads" --rootDir .`
2. Restore `appsscript.json` from git (clasp overwrites it with a manifest that has no `webapp` block), then `clasp push --force` and `clasp create-deployment`.
3. In the script editor, run `setup` once and accept the permissions. It formats the sheet (US locale, New York time) and shares it with the alert recipients.
4. Put the `/exec` URL in `backend-config.js`.

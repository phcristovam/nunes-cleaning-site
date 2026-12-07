/**
 * Nunes Cleaning & Painting: website lead intake.
 *
 * Google Apps Script bound to the "Nunes Cleaning | Website leads" spreadsheet.
 * Deployed as a Web app (Execute as: Me, Who has access: Anyone).
 * Each valid quote request becomes a row in the "Leads" tab and an email to the owner.
 *
 * Who gets the email alert, in order of priority:
 *   1. Script Property NOTIFY_EMAIL (Project Settings > Script properties), comma-separated
 *   2. NOTIFY_EMAIL_DEFAULT from Config.js (not committed; see Config.example.js)
 *   3. The account that owns the script
 * The first time the owner opens the /exec URL, the sheet is formatted and shared
 * (as editor) with the alert recipients.
 */

var LEADS_SHEET = 'Leads';
var HEADERS = ['Received', 'Name', 'Email', 'Phone', 'City', 'Service', 'Status', 'Notes', 'Email alert'];
var STATUSES = ['New', 'Contacted', 'Quoted', 'Won', 'Lost'];
var SERVICES = ['Recurring cleaning', 'Office cleaning', 'Post-construction', 'Painting'];
var MAX_LENGTH = { name: 120, email: 254, phone: 32, city: 120 };
var MIN_FILL_MS = 2500;          // faster than this looks automated
var DUPLICATE_WINDOW_S = 120;    // same email again within 2 minutes is ignored
var MAX_ALERTS_PER_HOUR = 30;    // protects the daily Gmail sending quota
var DATE_FORMAT = 'mmm d, yyyy h:mm am/pm';

function json_(body) {
  return ContentService.createTextOutput(JSON.stringify(body)).setMimeType(ContentService.MimeType.JSON);
}

function cleanText_(value, field, required) {
  if (value === undefined || value === null) value = '';
  if (typeof value !== 'string') return { ok: false, field: field };
  var v = value.trim();
  if (required && !v) return { ok: false, field: field };
  if (v.length > MAX_LENGTH[field]) return { ok: false, field: field };
  if (/[\u0000-\u001f\u007f]/.test(v)) return { ok: false, field: field };
  return { ok: true, value: v };
}

function validateLead_(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p)) return { ok: false, field: 'payload' };
  var name = cleanText_(p.name, 'name', true);
  if (!name.ok) return name;
  var email = cleanText_(p.email, 'email', true);
  if (!email.ok || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.value)) return { ok: false, field: 'email' };
  var phone = cleanText_(p.phone, 'phone', false);
  if (!phone.ok) return phone;
  var city = cleanText_(p.city, 'city', false);
  if (!city.ok) return city;
  var service = typeof p.service === 'string' ? p.service.trim() : '';
  if (SERVICES.indexOf(service) === -1) return { ok: false, field: 'service' };
  return { ok: true, value: { name: name.value, email: email.value.toLowerCase(), phone: phone.value, city: city.value, service: service } };
}

// Stops spreadsheet formula injection (=, +, -, @ at the start of a cell).
function cell_(value) {
  return /^[=+\-@]/.test(value) ? "'" + value : value;
}

function escapeHtml_(value) {
  return String(value).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function spreadsheet_() {
  var id = PropertiesService.getScriptProperties().getProperty('SPREADSHEET_ID');
  return id ? SpreadsheetApp.openById(id) : SpreadsheetApp.getActiveSpreadsheet();
}

function leadsSheet_() {
  var ss = spreadsheet_();
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet) {
    sheet = ss.insertSheet(LEADS_SHEET, 0);
    formatSheet_(sheet);
  }
  return sheet;
}

function formatSheet_(sheet) {
  sheet.getRange(1, 1, 1, HEADERS.length).setValues([HEADERS])
    .setFontWeight('bold').setBackground('#d20a6c').setFontColor('#ffffff');
  sheet.setFrozenRows(1);
  var widths = [150, 170, 220, 140, 130, 150, 110, 260, 110];
  for (var i = 0; i < widths.length; i++) sheet.setColumnWidth(i + 1, widths[i]);
  sheet.getRange('A2:A').setNumberFormat(DATE_FORMAT);
  var rule = SpreadsheetApp.newDataValidation().requireValueInList(STATUSES, true).setAllowInvalid(false).build();
  sheet.getRange('G2:G').setDataValidation(rule);
}

/** Run once from the editor: prepares the sheet and remembers its id. */
function setup() {
  var ss = spreadsheet_();
  ss.setSpreadsheetTimeZone('America/New_York');
  ss.setSpreadsheetLocale('en_US');
  PropertiesService.getScriptProperties().setProperty('SPREADSHEET_ID', ss.getId());
  var sheet = ss.getSheetByName(LEADS_SHEET);
  if (!sheet) {
    var first = ss.getSheets()[0];
    sheet = first.getLastRow() === 0 ? first.setName(LEADS_SHEET) : ss.insertSheet(LEADS_SHEET, 0);
  }
  formatSheet_(sheet);
  notifyEmails_().split(',').forEach(function (email) {
    email = email.trim();
    if (email && email !== Session.getEffectiveUser().getEmail()) ss.addEditor(email);
  });
  PropertiesService.getScriptProperties().setProperty('SETUP_DONE', new Date().toISOString());
  return 'Ready: ' + ss.getUrl();
}

function notifyEmails_() {
  var configured = PropertiesService.getScriptProperties().getProperty('NOTIFY_EMAIL');
  var fallback = typeof NOTIFY_EMAIL_DEFAULT === 'string' ? NOTIFY_EMAIL_DEFAULT : '';
  return configured || fallback || Session.getEffectiveUser().getEmail();
}

function sendAlert_(lead, sheetUrl) {
  var subject = 'New quote request: ' + lead.service + ', ' + lead.name + (lead.city ? ' (' + lead.city + ')' : '');
  var rows = [['Name', lead.name], ['Email', lead.email], ['Phone', lead.phone || 'Not provided'], ['City', lead.city || 'Not provided'], ['Service', lead.service]];
  var text = 'New quote request from the website\n\n' + rows.map(function (r) { return r[0] + ': ' + r[1]; }).join('\n') +
    '\n\nReply to this email to answer ' + lead.name + ' directly.\nAll leads: ' + sheetUrl;
  var phoneDigits = lead.phone.replace(/[^\d+]/g, '');
  var html = '<div style="font-family:Arial,sans-serif;color:#202025;max-width:520px">' +
    '<h2 style="margin:0 0 4px;color:#d20a6c">New quote request</h2>' +
    '<p style="margin:0 0 18px;color:#5f5b62">From the Nunes Cleaning website</p>' +
    '<table style="border-collapse:collapse;width:100%">' +
    rows.map(function (r) {
      return '<tr><td style="padding:8px 12px 8px 0;color:#5f5b62;width:90px">' + r[0] + '</td><td style="padding:8px 0;font-weight:bold">' + escapeHtml_(r[1]) + '</td></tr>';
    }).join('') + '</table>' +
    '<p style="margin:22px 0 0">' +
    (phoneDigits ? '<a href="tel:' + escapeHtml_(phoneDigits) + '" style="display:inline-block;margin:0 8px 8px 0;padding:10px 16px;border-radius:20px;background:#d20a6c;color:#fff;text-decoration:none;font-weight:bold">Call ' + escapeHtml_(lead.name.split(' ')[0]) + '</a>' : '') +
    '<a href="' + escapeHtml_(sheetUrl) + '" style="display:inline-block;padding:10px 16px;border-radius:20px;border:1px solid #d20a6c;color:#d20a6c;text-decoration:none;font-weight:bold">Open all leads</a></p>' +
    '<p style="margin:18px 0 0;color:#5f5b62;font-size:13px">Tip: just hit Reply to answer ' + escapeHtml_(lead.name) + ' by email.</p></div>';
  MailApp.sendEmail({ to: notifyEmails_(), replyTo: lead.email, name: 'Nunes Website', subject: subject, body: text, htmlBody: html });
}

// One-time fixes for sheets created by an earlier version of this script.
function migrate_() {
  var props = PropertiesService.getScriptProperties();
  if (props.getProperty('MIGRATION') === '3') return;
  var ss = spreadsheet_();
  ss.setSpreadsheetLocale('en_US');
  leadsSheet_().getRange('A2:A').setNumberFormat(DATE_FORMAT);
  props.setProperty('MIGRATION', '3');
}

function doGet() {
  var props = PropertiesService.getScriptProperties();
  try { migrate_(); } catch (err) { console.error('Migration failed: ' + err); }
  if (!props.getProperty('SETUP_DONE')) {
    try {
      setup();
    } catch (err) {
      console.error('Setup failed: ' + err);
      return json_({ ok: false, setup: 'failed' });
    }
    return json_({ ok: true, setup: 'done', sheet: spreadsheet_().getUrl() });
  }
  return json_({ ok: true, service: 'nunes-lead-intake' });
}

function doPost(e) {
  var payload;
  try {
    var raw = (e && e.postData && e.postData.contents) || '';
    if (raw.length > 8192) return json_({ received: false, error: 'request_too_large' });
    payload = JSON.parse(raw);
  } catch (err) {
    return json_({ received: false, error: 'invalid_request' });
  }

  // Bots: hidden field filled or form sent too fast. Answer neutrally and store nothing.
  if (payload && typeof payload.website === 'string' && payload.website.trim()) return json_({ received: true });
  if (payload && typeof payload.elapsedMs === 'number' && payload.elapsedMs < MIN_FILL_MS) return json_({ received: true });

  var checked = validateLead_(payload);
  if (!checked.ok) return json_({ received: false, error: 'invalid_lead', field: checked.field });
  var lead = checked.value;

  var cache = CacheService.getScriptCache();
  var dupKey = 'lead:' + lead.email + ':' + lead.service;
  if (cache.get(dupKey)) return json_({ received: true, duplicate: true });

  var lock = LockService.getScriptLock();
  var sheet, row;
  try {
    lock.waitLock(10000);
    sheet = leadsSheet_();
    sheet.appendRow([new Date(), cell_(lead.name), cell_(lead.email), cell_(lead.phone), cell_(lead.city), lead.service, 'New', '', 'Pending']);
    row = sheet.getLastRow();
    sheet.getRange(row, 1).setNumberFormat(DATE_FORMAT); // appendRow resets the date format
  } catch (err) {
    console.error('Lead storage failed: ' + err);
    return json_({ received: false, error: 'request_not_saved' });
  } finally {
    lock.releaseLock();
  }
  cache.put(dupKey, '1', DUPLICATE_WINDOW_S);

  var alertState = 'Failed';
  var hourKey = 'alerts:' + Math.floor(Date.now() / 3600000);
  var sentThisHour = Number(cache.get(hourKey) || 0);
  if (sentThisHour >= MAX_ALERTS_PER_HOUR) {
    alertState = 'Skipped (limit)';
  } else {
    try {
      sendAlert_(lead, sheet.getParent().getUrl());
      cache.put(hourKey, String(sentThisHour + 1), 3600);
      alertState = 'Sent';
    } catch (err) {
      console.error('Lead email failed: ' + err);
    }
  }
  sheet.getRange(row, HEADERS.indexOf('Email alert') + 1).setValue(alertState);

  return json_({ received: true, emailSent: alertState === 'Sent' });
}

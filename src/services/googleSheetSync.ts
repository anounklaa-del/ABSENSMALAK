import { DEFAULT_AVATAR_IMAGE } from '../data/initialData';
import { AttendanceLog, AttendanceLogType, TeacherProfile } from '../types/attendance';

export interface AppsScriptResponse {
  ok: boolean;
  spreadsheetName?: string;
  message?: string;
  inserted?: boolean;
  insertedCount?: number;
  monthlyRows?: number;
  annualRows?: number;
  error?: string;
  logs?: Array<{
    id: string;
    date: string;
    dateLabel: string;
    time: string;
    type: string;
    userName?: string;
    userNip?: string;
    userRole?: string;
    location: string;
    notes?: string;
  }>;
}

export const APPS_SCRIPT_CODE_TEMPLATE = `/**
 * Backend Google Apps Script — Sistem Absensi SMA Negeri 1 Alalak
 * Termasuk Rekap Bulanan & Rekap Tahunan otomatis di Google Sheet.
 */
const SHEET_ABSENSI = 'Absensi';
const SHEET_PROFIL = 'Profil';
const SHEET_REKAP_BULANAN = 'Rekap Bulanan';
const SHEET_REKAP_TAHUNAN = 'Rekap Tahunan';

const NAMA_BULAN_ID = [
  'Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni',
  'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'
];

function buatSheetRekap() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  getOrCreateSheet_(ss, SHEET_PROFIL, [
    'NIP', 'Nama', 'Jabatan', 'TTL', 'Jenis Kelamin',
    'Pangkat/Gol', 'Unit Kerja', 'No. HP', 'Email', 'Terakhir Diperbarui'
  ]);
  return rebuildRecaps_(ss);
}

function onOpen() {
  SpreadsheetApp.getUi()
    .createMenu('Absensi SMA N 1 Alalak')
    .addItem('Perbarui Rekap Bulanan & Tahunan', 'manualRebuildRecaps')
    .addToUi();
}

function onEdit(e) {
  try {
    if (e && e.range && e.range.getSheet().getName() === SHEET_ABSENSI) {
      rebuildRecaps_(e.source);
    }
  } catch (err) {}
}

function manualRebuildRecaps() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const res = rebuildRecaps_(ss);
  SpreadsheetApp.getUi().alert(
    'Rekap berhasil diperbarui!\\nRekap Bulanan: ' + res.monthlyRows + ' baris\\nRekap Tahunan: ' + res.annualRows + ' baris'
  );
}

function styleHeaderRow_(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet.getRange(1, 1, 1, headers.length)
    .setFontWeight('bold').setBackground('#0d62d6').setFontColor('#ffffff')
    .setHorizontalAlignment('center').setVerticalAlignment('middle');
  sheet.setRowHeight(1, 30);
  sheet.setFrozenRows(1);
}

function getOrCreateSheet_(ss, name, headers) {
  let sheet = ss.getSheetByName(name);
  if (!sheet) {
    sheet = ss.insertSheet(name);
    styleHeaderRow_(sheet, headers);
  } else if (sheet.getLastRow() === 0) {
    styleHeaderRow_(sheet, headers);
  }
  return sheet;
}

function jsonResponse_(payload) {
  return ContentService.createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeIsoDate_(val) {
  const tz = Session.getScriptTimeZone() || 'Asia/Makassar';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  const str = String(val || '').replace(/^'/, '').trim();
  if (/^\\d{4}-\\d{2}-\\d{2}/.test(str)) return str.slice(0, 10);
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  return '';
}

function normalizeTime_(val) {
  const tz = Session.getScriptTimeZone() || 'Asia/Makassar';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, 'HH:mm:ss');
  }
  return String(val || '').replace(/^'/, '').trim();
}

function formatMonthLabel_(monthKey) {
  const parts = String(monthKey || '').split('-');
  if (parts.length !== 2) return monthKey;
  const idx = Number(parts[1]) - 1;
  return (NAMA_BULAN_ID[idx] || parts[1]) + ' ' + parts[0];
}

function getExistingIds_(sheet) {
  const lastRow = sheet.getLastRow();
  if (lastRow <= 1) return {};
  const values = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
  const map = {};
  for (let i = 0; i < values.length; i++) {
    const id = String(values[i][0] || '').trim();
    if (id) map[id] = true;
  }
  return map;
}

function rebuildRecaps_(ss) {
  const absensiSheet = getOrCreateSheet_(ss, SHEET_ABSENSI, [
    'ID', 'Tanggal', 'Tanggal Label', 'Waktu', 'Jenis',
    'Nama', 'NIP', 'Jabatan', 'Lokasi', 'Jarak (m)', 'Catatan', 'Waktu Sinkron'
  ]);
  const lastRow = absensiSheet.getLastRow();
  const rows = lastRow > 1 ? absensiSheet.getRange(2, 1, lastRow - 1, 12).getValues() : [];
  const monthlyMap = {};
  const annualMap = {};
  const nowStr = Utilities.formatDate(new Date(), Session.getScriptTimeZone() || 'Asia/Makassar', 'dd/MM/yyyy HH:mm');

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;
    const isoDate = normalizeIsoDate_(r[1]);
    if (!isoDate || isoDate.length < 7) continue;

    const year = isoDate.slice(0, 4);
    const monthNum = isoDate.slice(5, 7);
    const monthKey = isoDate.slice(0, 7);
    const type = String(r[4] || '').trim();
    const name = String(r[5] || '').trim() || 'Pegawai';
    const nip = String(r[6] || '').replace(/^'/, '').trim();
    const role = String(r[7] || '').trim();
    const empKey = nip || name.toLowerCase();

    const mKey = monthKey + '||' + empKey;
    if (!monthlyMap[mKey]) {
      monthlyMap[mKey] = {
        monthKey: monthKey, nip: nip, name: name, role: role,
        hadirDates: {}, izinDates: {}, sakitDates: {},
        countMasuk: 0, countPulang: 0, countIzin: 0, countSakit: 0
      };
    }
    const mEntry = monthlyMap[mKey];
    if (type === 'Masuk') { mEntry.countMasuk++; mEntry.hadirDates[isoDate] = true; }
    else if (type === 'Pulang') { mEntry.countPulang++; }
    else if (type === 'Izin') { mEntry.countIzin++; mEntry.izinDates[isoDate] = true; }
    else if (type === 'Sakit') { mEntry.countSakit++; mEntry.sakitDates[isoDate] = true; }

    const aKey = year + '||' + empKey;
    if (!annualMap[aKey]) {
      annualMap[aKey] = {
        year: year, nip: nip, name: name, role: role,
        monthDates: { '01':{},'02':{},'03':{},'04':{},'05':{},'06':{},'07':{},'08':{},'09':{},'10':{},'11':{},'12':{} },
        hadirDates: {}, izinDates: {}, sakitDates: {},
        countPulang: 0, countIzin: 0, countSakit: 0
      };
    }
    const aEntry = annualMap[aKey];
    if (type === 'Masuk') {
      aEntry.hadirDates[isoDate] = true;
      if (aEntry.monthDates[monthNum]) aEntry.monthDates[monthNum][isoDate] = true;
    } else if (type === 'Pulang') { aEntry.countPulang++; }
    else if (type === 'Izin') { aEntry.countIzin++; aEntry.izinDates[isoDate] = true; }
    else if (type === 'Sakit') { aEntry.countSakit++; aEntry.sakitDates[isoDate] = true; }
  }

  const mHeaders = [
    'Periode', 'Bulan', 'NIP', 'Nama Pegawai', 'Jabatan',
    'Hadir (Hari)', 'Absen Masuk', 'Absen Pulang', 'Izin', 'Sakit', 'Persentase Hadir', 'Terakhir Diperbarui'
  ];
  const mSheet = getOrCreateSheet_(ss, SHEET_REKAP_BULANAN, mHeaders);
  mSheet.clearContents();
  styleHeaderRow_(mSheet, mHeaders);
  const mValues = Object.keys(monthlyMap).map(k => monthlyMap[k])
    .sort((a, b) => a.monthKey !== b.monthKey ? b.monthKey.localeCompare(a.monthKey) : a.name.localeCompare(b.name))
    .map(item => {
      const h = Object.keys(item.hadirDates).length;
      const iz = Object.keys(item.izinDates).length;
      const sk = Object.keys(item.sakitDates).length;
      const tot = h + iz + sk;
      const pct = tot > 0 ? Math.round((h / tot) * 1000) / 10 + '%' : '0%';
      return ["'" + item.monthKey, formatMonthLabel_(item.monthKey), "'" + item.nip, item.name, item.role, h, item.countMasuk, item.countPulang, item.countIzin, item.countSakit, pct, nowStr];
    });
  if (mValues.length > 0) {
    mSheet.getRange(2, 1, mValues.length, mHeaders.length).setValues(mValues);
    mSheet.getRange(2, 6, mValues.length, 6).setHorizontalAlignment('center');
  }
  mSheet.autoResizeColumns(1, mHeaders.length);

  const aHeaders = [
    'Tahun', 'NIP', 'Nama Pegawai', 'Jabatan',
    'Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des',
    'Total Hadir (Hari)', 'Total Pulang', 'Total Izin', 'Total Sakit', 'Persentase Hadir', 'Terakhir Diperbarui'
  ];
  const aSheet = getOrCreateSheet_(ss, SHEET_REKAP_TAHUNAN, aHeaders);
  aSheet.clearContents();
  styleHeaderRow_(aSheet, aHeaders);
  const mOrder = ['01','02','03','04','05','06','07','08','09','10','11','12'];
  const aValues = Object.keys(annualMap).map(k => annualMap[k])
    .sort((a, b) => a.year !== b.year ? b.year.localeCompare(a.year) : a.name.localeCompare(b.name))
    .map(item => {
      const mCounts = mOrder.map(m => Object.keys(item.monthDates[m] || {}).length);
      const h = Object.keys(item.hadirDates).length;
      const iz = Object.keys(item.izinDates).length;
      const sk = Object.keys(item.sakitDates).length;
      const denom = h + iz + sk;
      const pct = denom > 0 ? Math.round((h / denom) * 1000) / 10 + '%' : '0%';
      return ["'" + item.year, "'" + item.nip, item.name, item.role].concat(mCounts).concat([h, item.countPulang, item.countIzin, item.countSakit, pct, nowStr]);
    });
  if (aValues.length > 0) {
    aSheet.getRange(2, 1, aValues.length, aHeaders.length).setValues(aValues);
    aSheet.getRange(2, 5, aValues.length, 17).setHorizontalAlignment('center');
    aSheet.getRange(2, 17, aValues.length, 1).setFontWeight('bold');
  }
  aSheet.autoResizeColumns(1, aHeaders.length);
  return { monthlyRows: mValues.length, annualRows: aValues.length };
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'ping';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (action === 'ping') {
      if (!ss.getSheetByName(SHEET_REKAP_BULANAN) || !ss.getSheetByName(SHEET_REKAP_TAHUNAN)) rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, spreadsheetName: ss.getName() });
    }
    if (action === 'rebuildRecaps') {
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, spreadsheetName: ss.getName(), monthlyRows: r.monthlyRows, annualRows: r.annualRows });
    }
    if (action === 'getLogs') {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, [
        'ID', 'Tanggal', 'Tanggal Label', 'Waktu', 'Jenis',
        'Nama', 'NIP', 'Jabatan', 'Lokasi', 'Jarak (m)', 'Catatan', 'Waktu Sinkron'
      ]);
      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) return jsonResponse_({ ok: true, logs: [] });
      const rows = sheet.getRange(2, 1, lastRow - 1, 12).getValues();
      const logs = rows.filter(r => r[0]).map(r => ({
        id: String(r[0]), date: normalizeIsoDate_(r[1]), dateLabel: String(r[2]),
        time: normalizeTime_(r[3]), type: String(r[4]),
        userName: String(r[5] || ''), userNip: String(r[6] || '').replace(/^'/, ''), userRole: String(r[7] || ''),
        location: String(r[8]), notes: String(r[10] || '')
      })).reverse();
      return jsonResponse_({ ok: true, logs: logs });
    }
    return jsonResponse_({ ok: false, error: 'Action tidak dikenal' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const data = JSON.parse((e && e.postData && e.postData.contents) || '{}');
    const action = data.action || 'appendLog';
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    if (action === 'ping') {
      if (!ss.getSheetByName(SHEET_REKAP_BULANAN) || !ss.getSheetByName(SHEET_REKAP_TAHUNAN)) rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, spreadsheetName: ss.getName() });
    }
    if (action === 'rebuildRecaps') {
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, spreadsheetName: ss.getName(), monthlyRows: r.monthlyRows, annualRows: r.annualRows });
    }
    const headers = [
      'ID', 'Tanggal', 'Tanggal Label', 'Waktu', 'Jenis',
      'Nama', 'NIP', 'Jabatan', 'Lokasi', 'Jarak (m)', 'Catatan', 'Waktu Sinkron'
    ];
    if (action === 'appendLog' && data.log) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, headers);
      const existing = getExistingIds_(sheet);
      const l = data.log, p = data.profile || {};
      if (!existing[l.id]) {
        sheet.appendRow([
          l.id, "'" + l.date, l.dateLabel, "'" + l.time, l.type,
          l.userName || p.name || '', "'" + (l.userNip || p.nip || ''), l.userRole || p.role || '',
          l.location || 'SMA Negeri 1 Alalak', data.distanceMeters || 0, l.notes || '', new Date().toISOString()
        ]);
      }
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, inserted: !existing[l.id], monthlyRows: r.monthlyRows, annualRows: r.annualRows, spreadsheetName: ss.getName() });
    }
    if (action === 'updateLog' && data.log) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, headers);
      const l = data.log, p = data.profile || {};
      const lastRow = sheet.getLastRow();
      let foundRow = -1;
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).trim() === String(l.id).trim()) { foundRow = i + 2; break; }
        }
      }
      const row = [
        l.id, "'" + l.date, l.dateLabel, "'" + l.time, l.type,
        l.userName || p.name || '', "'" + (l.userNip || p.nip || ''), l.userRole || p.role || '',
        l.location || 'SMA Negeri 1 Alalak', data.distanceMeters || 0, l.notes || '', new Date().toISOString()
      ];
      if (foundRow > 0) sheet.getRange(foundRow, 1, 1, headers.length).setValues([row]);
      else sheet.appendRow(row);
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, updated: foundRow > 0, monthlyRows: r.monthlyRows, annualRows: r.annualRows, spreadsheetName: ss.getName() });
    }
    if (action === 'deleteLog' && data.logId) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, headers);
      const lastRow = sheet.getLastRow();
      let deleted = false;
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).trim() === String(data.logId).trim()) { sheet.deleteRow(i + 2); deleted = true; break; }
        }
      }
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, deleted: deleted, monthlyRows: r.monthlyRows, annualRows: r.annualRows, spreadsheetName: ss.getName() });
    }
    if (action === 'syncAllLogs' && Array.isArray(data.logs)) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, headers);
      const existing = getExistingIds_(sheet);
      const p = data.profile || {};
      const rows = [];
      for (let i = 0; i < data.logs.length; i++) {
        const l = data.logs[i];
        if (l && l.id && !existing[l.id]) {
          existing[l.id] = true;
          rows.push([
            l.id, "'" + l.date, l.dateLabel, "'" + l.time, l.type,
            l.userName || p.name || '', "'" + (l.userNip || p.nip || ''), l.userRole || p.role || '',
            l.location || 'SMA Negeri 1 Alalak', data.distanceMeters || 0, l.notes || '', new Date().toISOString()
          ]);
        }
      }
      if (rows.length > 0) {
        sheet.getRange(sheet.getLastRow() + 1, 1, rows.length, headers.length).setValues(rows);
      }
      const r = rebuildRecaps_(ss);
      return jsonResponse_({ ok: true, insertedCount: rows.length, monthlyRows: r.monthlyRows, annualRows: r.annualRows, spreadsheetName: ss.getName() });
    }
    if (action === 'saveProfile' && data.profile) {
      const pHeaders = ['NIP', 'Nama', 'Jabatan', 'TTL', 'Jenis Kelamin', 'Pangkat/Gol', 'Unit Kerja', 'No. HP', 'Email', 'Terakhir Diperbarui'];
      const sheet = getOrCreateSheet_(ss, SHEET_PROFIL, pHeaders);
      const p = data.profile;
      const nipKey = String(p.nip || '').trim();
      const row = ["'" + nipKey, p.name || '', p.role || '', p.birthInfo || '', p.gender || '', p.rank || '', p.unitKerja || '', "'" + (p.phone || ''), p.email || '', new Date().toISOString()];
      const lastRow = sheet.getLastRow();
      let idx = -1;
      if (lastRow > 1 && nipKey) {
        const nips = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < nips.length; i++) {
          if (String(nips[i][0]).replace(/^'/, '').trim() === nipKey) { idx = i + 2; break; }
        }
      }
      if (idx > 0) sheet.getRange(idx, 1, 1, pHeaders.length).setValues([row]);
      else sheet.appendRow(row);
      return jsonResponse_({ ok: true, spreadsheetName: ss.getName() });
    }
    return jsonResponse_({ ok: false, error: 'Action tidak dikenal' });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}`;

export function isValidAppsScriptUrl(url?: string | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  return /^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/i.test(trimmed);
}

async function postToAppsScript(url: string, body: Record<string, unknown>): Promise<AppsScriptResponse> {
  // Using text/plain avoids CORS preflight OPTIONS which Google Apps Script does not support
  const res = await fetch(url.trim(), {
    method: 'POST',
    headers: {
      'Content-Type': 'text/plain;charset=utf-8',
    },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }

  return (await res.json()) as AppsScriptResponse;
}

export async function testAppsScriptConnection(url: string): Promise<AppsScriptResponse> {
  return postToAppsScript(url, { action: 'ping' });
}

export async function rebuildGoogleSheetRecaps(url: string): Promise<AppsScriptResponse> {
  return postToAppsScript(url, { action: 'rebuildRecaps' });
}

export async function pushLogToGoogleSheet(
  url: string,
  log: AttendanceLog,
  profile: TeacherProfile,
  distanceMeters: number
): Promise<AppsScriptResponse> {
  return postToAppsScript(url, {
    action: 'appendLog',
    log: {
      id: log.id,
      date: log.date,
      dateLabel: log.dateLabel,
      time: log.time,
      type: log.type,
      location: log.location,
      notes: log.notes || '',
      userName: log.userName || profile.name,
      userNip: log.userNip || profile.nip,
      userRole: log.userRole || profile.role,
    },
    profile: {
      name: profile.name,
      nip: profile.nip,
      role: profile.role,
    },
    distanceMeters,
  });
}

export async function updateLogInGoogleSheet(
  url: string,
  log: AttendanceLog,
  profile: TeacherProfile,
  distanceMeters: number
): Promise<AppsScriptResponse> {
  return postToAppsScript(url, {
    action: 'updateLog',
    log: {
      id: log.id,
      date: log.date,
      dateLabel: log.dateLabel,
      time: log.time,
      type: log.type,
      location: log.location,
      notes: log.notes || '',
      userName: log.userName || profile.name,
      userNip: log.userNip || profile.nip,
      userRole: log.userRole || profile.role,
    },
    profile: {
      name: profile.name,
      nip: profile.nip,
      role: profile.role,
    },
    distanceMeters,
  });
}

export async function deleteLogFromGoogleSheet(
  url: string,
  logId: string
): Promise<AppsScriptResponse> {
  return postToAppsScript(url, {
    action: 'deleteLog',
    logId,
  });
}

export async function syncAllLogsToGoogleSheet(
  url: string,
  logs: AttendanceLog[],
  profile: TeacherProfile,
  distanceMeters: number
): Promise<AppsScriptResponse> {
  return postToAppsScript(url, {
    action: 'syncAllLogs',
    logs: logs.map((l) => ({
      id: l.id,
      date: l.date,
      dateLabel: l.dateLabel,
      time: l.time,
      type: l.type,
      location: l.location,
      notes: l.notes || '',
      userName: l.userName || profile.name,
      userNip: l.userNip || profile.nip,
      userRole: l.userRole || profile.role,
    })),
    profile: {
      name: profile.name,
      nip: profile.nip,
      role: profile.role,
    },
    distanceMeters,
  });
}

export async function pushProfileToGoogleSheet(
  url: string,
  profile: TeacherProfile
): Promise<AppsScriptResponse> {
  return postToAppsScript(url, {
    action: 'saveProfile',
    profile: {
      nip: profile.nip,
      name: profile.name,
      role: profile.role,
      birthInfo: profile.birthInfo,
      gender: profile.gender,
      rank: profile.rank,
      unitKerja: profile.unitKerja,
      phone: profile.phone,
      email: profile.email,
    },
  });
}

export async function fetchLogsFromGoogleSheet(
  url: string,
  fallbackPhotoUrl = DEFAULT_AVATAR_IMAGE
): Promise<AttendanceLog[]> {
  const endpoint = `${url.trim()}?action=getLogs`;
  const res = await fetch(endpoint);
  if (!res.ok) {
    throw new Error(`HTTP ${res.status}`);
  }
  const data = (await res.json()) as AppsScriptResponse;
  if (!data.ok || !Array.isArray(data.logs)) {
    throw new Error(data.error || 'Gagal membaca data dari Google Sheet.');
  }
  return data.logs.map((item) => ({
    id: item.id,
    date: item.date,
    dateLabel: item.dateLabel,
    time: item.time,
    type: (['Masuk', 'Pulang', 'Izin', 'Sakit'].includes(item.type)
      ? item.type
      : 'Masuk') as AttendanceLogType,
    location: item.location || 'SMA Negeri 1 Alalak',
    photoUrl: fallbackPhotoUrl,
    notes: item.notes || undefined,
    userName: item.userName || undefined,
    userNip: item.userNip || undefined,
    userRole: item.userRole || undefined,
  }));
}

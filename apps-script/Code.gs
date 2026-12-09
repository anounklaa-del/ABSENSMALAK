/**
 * Backend Google Apps Script — Sistem Absensi SMA Negeri 1 Alalak
 * Termasuk Rekap Bulanan & Rekap Tahunan otomatis di Google Sheet.
 *
 * Cara Pasang:
 * 1. Buka Google Sheet Anda -> Menu "Ekstensi" (Extensions) -> "Apps Script".
 * 2. Hapus kode bawaan lalu tempel seluruh kode ini ke Code.gs.
 * 3. Klik "Simpan" (Ctrl+S), lalu klik "Terapkan" (Deploy) -> "Deployment baru" (New deployment).
 * 4. Pilih jenis: "Aplikasi web" (Web app).
 *    - Jalankan sebagai (Execute as): "Saya" (Me)
 *    - Yang memiliki akses (Who has access): "Siapa saja" (Anyone)
 * 5. Klik "Terapkan" (Deploy), beri izin akses Google Sheet, lalu salin URL Web App (/exec).
 * 6. Tempel URL tersebut di menu Pengaturan -> Google Sheet (Apps Script) pada aplikasi.
 */

const SHEET_ABSENSI = 'Absensi';
const SHEET_PROFIL = 'Profil';
const SHEET_REKAP_BULANAN = 'Rekap Bulanan';
const SHEET_REKAP_TAHUNAN = 'Rekap Tahunan';

const NAMA_BULAN_ID = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
];

/**
 * Jalankan fungsi ini (klik "Jalankan" / "Run" di editor Apps Script)
 * untuk langsung membuat tab "Rekap Bulanan" & "Rekap Tahunan" di Google Sheet.
 */
function buatSheetRekap() {
  const ss = getOrCreateSpreadsheet_();
  getOrCreateSheet_(ss, SHEET_PROFIL, [
    'NIP',
    'Nama',
    'Jabatan',
    'TTL',
    'Jenis Kelamin',
    'Pangkat/Gol',
    'Unit Kerja',
    'No. HP',
    'Email',
    'Terakhir Diperbarui',
  ]);
  const res = rebuildRecaps_(ss);
  Logger.log(
    'Selesai! Tab Rekap Bulanan (' +
      res.monthlyRows +
      ' baris) & Rekap Tahunan (' +
      res.annualRows +
      ' baris) siap.'
  );
  return res;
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
  } catch (err) {
    // Abaikan error trigger edit sederhana
  }
}

function manualRebuildRecaps() {
  const ss = getOrCreateSpreadsheet_();
  const res = rebuildRecaps_(ss);
  SpreadsheetApp.getUi().alert(
    'Rekap berhasil diperbarui!\n' +
      'Rekap Bulanan: ' +
      res.monthlyRows +
      ' baris\n' +
      'Rekap Tahunan: ' +
      res.annualRows +
      ' baris'
  );
}

function getOrCreateSpreadsheet_() {
  return SpreadsheetApp.getActiveSpreadsheet();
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

function styleHeaderRow_(sheet, headers) {
  sheet.getRange(1, 1, 1, headers.length).setValues([headers]);
  sheet
    .getRange(1, 1, 1, headers.length)
    .setFontWeight('bold')
    .setBackground('#0d62d6')
    .setFontColor('#ffffff')
    .setHorizontalAlignment('center')
    .setVerticalAlignment('middle');
  sheet.setRowHeight(1, 30);
  sheet.setFrozenRows(1);
}

function jsonResponse_(payload) {
  return ContentService
    .createTextOutput(JSON.stringify(payload))
    .setMimeType(ContentService.MimeType.JSON);
}

function normalizeIsoDate_(val) {
  const tz = Session.getScriptTimeZone() || 'Asia/Makassar';
  if (val instanceof Date && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  }
  const str = String(val || '').replace(/^'/, '').trim();
  if (/^\d{4}-\d{2}-\d{2}/.test(str)) {
    return str.slice(0, 10);
  }
  const parsed = new Date(str);
  if (!isNaN(parsed.getTime())) {
    return Utilities.formatDate(parsed, tz, 'yyyy-MM-dd');
  }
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

/**
 * Membangun ulang sheet "Rekap Bulanan" dan "Rekap Tahunan" dari data sheet "Absensi".
 */
function rebuildRecaps_(ss) {
  const absensiSheet = getOrCreateSheet_(ss, SHEET_ABSENSI, [
    'ID',
    'Tanggal',
    'Tanggal Label',
    'Waktu',
    'Jenis',
    'Nama',
    'NIP',
    'Jabatan',
    'Lokasi',
    'Jarak (m)',
    'Catatan',
    'Waktu Sinkron',
  ]);

  const lastRow = absensiSheet.getLastRow();
  const rows = lastRow > 1 ? absensiSheet.getRange(2, 1, lastRow - 1, 12).getValues() : [];

  const monthlyMap = {};
  const annualMap = {};
  const nowStr = Utilities.formatDate(
    new Date(),
    Session.getScriptTimeZone() || 'Asia/Makassar',
    'dd/MM/yyyy HH:mm'
  );

  for (let i = 0; i < rows.length; i++) {
    const r = rows[i];
    if (!r[0]) continue;

    const isoDate = normalizeIsoDate_(r[1]);
    if (!isoDate || isoDate.length < 7) continue;

    const year = isoDate.slice(0, 4);
    const monthNum = isoDate.slice(5, 7);
    const monthKey = isoDate.slice(0, 7); // YYYY-MM
    const type = String(r[4] || '').trim();
    const name = String(r[5] || '').trim() || 'Pegawai';
    const nip = String(r[6] || '').replace(/^'/, '').trim();
    const role = String(r[7] || '').trim();
    const empKey = nip || name.toLowerCase();

    // 1. Agregasi Bulanan
    const mKey = monthKey + '||' + empKey;
    if (!monthlyMap[mKey]) {
      monthlyMap[mKey] = {
        monthKey: monthKey,
        nip: nip,
        name: name,
        role: role,
        hadirDates: {},
        izinDates: {},
        sakitDates: {},
        countMasuk: 0,
        countPulang: 0,
        countIzin: 0,
        countSakit: 0,
      };
    }
    const mEntry = monthlyMap[mKey];
    if (type === 'Masuk') {
      mEntry.countMasuk++;
      mEntry.hadirDates[isoDate] = true;
    } else if (type === 'Pulang') {
      mEntry.countPulang++;
    } else if (type === 'Izin') {
      mEntry.countIzin++;
      mEntry.izinDates[isoDate] = true;
    } else if (type === 'Sakit') {
      mEntry.countSakit++;
      mEntry.sakitDates[isoDate] = true;
    }

    // 2. Agregasi Tahunan
    const aKey = year + '||' + empKey;
    if (!annualMap[aKey]) {
      annualMap[aKey] = {
        year: year,
        nip: nip,
        name: name,
        role: role,
        monthDates: {
          '01': {},
          '02': {},
          '03': {},
          '04': {},
          '05': {},
          '06': {},
          '07': {},
          '08': {},
          '09': {},
          '10': {},
          '11': {},
          '12': {},
        },
        hadirDates: {},
        izinDates: {},
        sakitDates: {},
        countPulang: 0,
        countIzin: 0,
        countSakit: 0,
      };
    }
    const aEntry = annualMap[aKey];
    if (type === 'Masuk') {
      aEntry.hadirDates[isoDate] = true;
      if (aEntry.monthDates[monthNum]) {
        aEntry.monthDates[monthNum][isoDate] = true;
      }
    } else if (type === 'Pulang') {
      aEntry.countPulang++;
    } else if (type === 'Izin') {
      aEntry.countIzin++;
      aEntry.izinDates[isoDate] = true;
    } else if (type === 'Sakit') {
      aEntry.countSakit++;
      aEntry.sakitDates[isoDate] = true;
    }
  }

  // Tulis Rekap Bulanan
  const monthlyHeaders = [
    'Periode',
    'Bulan',
    'NIP',
    'Nama Pegawai',
    'Jabatan',
    'Hadir (Hari)',
    'Absen Masuk',
    'Absen Pulang',
    'Izin',
    'Sakit',
    'Persentase Hadir',
    'Terakhir Diperbarui',
  ];
  const monthlySheet = getOrCreateSheet_(ss, SHEET_REKAP_BULANAN, monthlyHeaders);
  monthlySheet.clearContents();
  styleHeaderRow_(monthlySheet, monthlyHeaders);

  const monthlyList = Object.keys(monthlyMap)
    .map(function (k) {
      return monthlyMap[k];
    })
    .sort(function (a, b) {
      if (a.monthKey !== b.monthKey) return b.monthKey.localeCompare(a.monthKey);
      return a.name.localeCompare(b.name);
    });

  const monthlyValues = monthlyList.map(function (item) {
    const hariHadir = Object.keys(item.hadirDates).length;
    const hariIzin = Object.keys(item.izinDates).length;
    const hariSakit = Object.keys(item.sakitDates).length;
    const totalHari = hariHadir + hariIzin + hariSakit;
    const pct = totalHari > 0 ? Math.round((hariHadir / totalHari) * 1000) / 10 + '%' : '0%';
    return [
      "'" + item.monthKey,
      formatMonthLabel_(item.monthKey),
      "'" + item.nip,
      item.name,
      item.role,
      hariHadir,
      item.countMasuk,
      item.countPulang,
      item.countIzin,
      item.countSakit,
      pct,
      nowStr,
    ];
  });

  if (monthlyValues.length > 0) {
    monthlySheet
      .getRange(2, 1, monthlyValues.length, monthlyHeaders.length)
      .setValues(monthlyValues);
    monthlySheet
      .getRange(2, 6, monthlyValues.length, 6)
      .setHorizontalAlignment('center');
  }
  monthlySheet.autoResizeColumns(1, monthlyHeaders.length);

  // Tulis Rekap Tahunan
  const annualHeaders = [
    'Tahun',
    'NIP',
    'Nama Pegawai',
    'Jabatan',
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'Mei',
    'Jun',
    'Jul',
    'Agu',
    'Sep',
    'Okt',
    'Nov',
    'Des',
    'Total Hadir (Hari)',
    'Total Pulang',
    'Total Izin',
    'Total Sakit',
    'Persentase Hadir',
    'Terakhir Diperbarui',
  ];
  const annualSheet = getOrCreateSheet_(ss, SHEET_REKAP_TAHUNAN, annualHeaders);
  annualSheet.clearContents();
  styleHeaderRow_(annualSheet, annualHeaders);

  const annualList = Object.keys(annualMap)
    .map(function (k) {
      return annualMap[k];
    })
    .sort(function (a, b) {
      if (a.year !== b.year) return b.year.localeCompare(a.year);
      return a.name.localeCompare(b.name);
    });

  const monthsOrder = ['01', '02', '03', '04', '05', '06', '07', '08', '09', '10', '11', '12'];
  const annualValues = annualList.map(function (item) {
    const monthCounts = monthsOrder.map(function (m) {
      return Object.keys(item.monthDates[m] || {}).length;
    });
    const totalHadir = Object.keys(item.hadirDates).length;
    const totalIzinHari = Object.keys(item.izinDates).length;
    const totalSakitHari = Object.keys(item.sakitDates).length;
    const denom = totalHadir + totalIzinHari + totalSakitHari;
    const pct = denom > 0 ? Math.round((totalHadir / denom) * 1000) / 10 + '%' : '0%';
    return [
      "'" + item.year,
      "'" + item.nip,
      item.name,
      item.role,
    ]
      .concat(monthCounts)
      .concat([totalHadir, item.countPulang, item.countIzin, item.countSakit, pct, nowStr]);
  });

  if (annualValues.length > 0) {
    annualSheet
      .getRange(2, 1, annualValues.length, annualHeaders.length)
      .setValues(annualValues);
    annualSheet
      .getRange(2, 5, annualValues.length, 17)
      .setHorizontalAlignment('center');
    annualSheet
      .getRange(2, 17, annualValues.length, 1)
      .setFontWeight('bold');
  }
  annualSheet.autoResizeColumns(1, annualHeaders.length);

  return {
    monthlyRows: monthlyValues.length,
    annualRows: annualValues.length,
  };
}

function doGet(e) {
  try {
    const action = (e && e.parameter && e.parameter.action) || 'ping';
    const ss = getOrCreateSpreadsheet_();

    if (action === 'ping') {
      if (!ss.getSheetByName(SHEET_REKAP_BULANAN) || !ss.getSheetByName(SHEET_REKAP_TAHUNAN)) {
        rebuildRecaps_(ss);
      }
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        message: 'Koneksi Google Apps Script SMA Negeri 1 Alalak aktif.',
      });
    }

    if (action === 'rebuildRecaps') {
      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
      });
    }

    if (action === 'getLogs') {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, [
        'ID',
        'Tanggal',
        'Tanggal Label',
        'Waktu',
        'Jenis',
        'Nama',
        'NIP',
        'Jabatan',
        'Lokasi',
        'Jarak (m)',
        'Catatan',
        'Waktu Sinkron',
      ]);

      const lastRow = sheet.getLastRow();
      if (lastRow <= 1) {
        return jsonResponse_({ ok: true, logs: [] });
      }

      const rows = sheet.getRange(2, 1, lastRow - 1, 12).getValues();
      const logs = rows
        .filter((r) => r[0])
        .map((r) => ({
          id: String(r[0]),
          date: normalizeIsoDate_(r[1]),
          dateLabel: String(r[2]),
          time: normalizeTime_(r[3]),
          type: String(r[4]),
          userName: String(r[5] || ''),
          userNip: String(r[6] || '').replace(/^'/, ''),
          userRole: String(r[7] || ''),
          location: String(r[8]),
          distanceMeters: Number(r[9] || 0),
          notes: String(r[10] || ''),
        }))
        .reverse();

      return jsonResponse_({ ok: true, logs: logs });
    }

    return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  }
}

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);

  try {
    const rawBody = e && e.postData && e.postData.contents ? e.postData.contents : '{}';
    const data = JSON.parse(rawBody);
    const action = data.action || 'appendLog';
    const ss = getOrCreateSpreadsheet_();

    if (action === 'ping') {
      if (!ss.getSheetByName(SHEET_REKAP_BULANAN) || !ss.getSheetByName(SHEET_REKAP_TAHUNAN)) {
        rebuildRecaps_(ss);
      }
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        message: 'Koneksi Apps Script berhasil terhubung ke ' + ss.getName(),
      });
    }

    if (action === 'rebuildRecaps') {
      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
      });
    }

    const absensiHeaders = [
      'ID',
      'Tanggal',
      'Tanggal Label',
      'Waktu',
      'Jenis',
      'Nama',
      'NIP',
      'Jabatan',
      'Lokasi',
      'Jarak (m)',
      'Catatan',
      'Waktu Sinkron',
    ];

    if (action === 'appendLog' && data.log) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, absensiHeaders);
      const existing = getExistingIds_(sheet);
      const log = data.log;
      const profile = data.profile || {};

      if (!existing[log.id]) {
        sheet.appendRow([
          log.id,
          "'" + log.date,
          log.dateLabel,
          "'" + log.time,
          log.type,
          log.userName || profile.name || '',
          "'" + (log.userNip || profile.nip || ''),
          log.userRole || profile.role || '',
          log.location || 'SMA Negeri 1 Alalak',
          data.distanceMeters || 0,
          log.notes || '',
          new Date().toISOString(),
        ]);
      }

      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        inserted: !existing[log.id],
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
        spreadsheetName: ss.getName(),
      });
    }

    if (action === 'updateLog' && data.log) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, absensiHeaders);
      const log = data.log;
      const profile = data.profile || {};
      const lastRow = sheet.getLastRow();
      let foundRow = -1;
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).trim() === String(log.id).trim()) {
            foundRow = i + 2;
            break;
          }
        }
      }
      const rowValues = [
        log.id,
        "'" + log.date,
        log.dateLabel,
        "'" + log.time,
        log.type,
        log.userName || profile.name || '',
        "'" + (log.userNip || profile.nip || ''),
        log.userRole || profile.role || '',
        log.location || 'SMA Negeri 1 Alalak',
        data.distanceMeters || 0,
        log.notes || '',
        new Date().toISOString(),
      ];
      if (foundRow > 0) {
        sheet.getRange(foundRow, 1, 1, absensiHeaders.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }

      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        updated: foundRow > 0,
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
        spreadsheetName: ss.getName(),
      });
    }

    if (action === 'deleteLog' && data.logId) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, absensiHeaders);
      const lastRow = sheet.getLastRow();
      let deleted = false;
      if (lastRow > 1) {
        const ids = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < ids.length; i++) {
          if (String(ids[i][0]).trim() === String(data.logId).trim()) {
            sheet.deleteRow(i + 2);
            deleted = true;
            break;
          }
        }
      }
      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        deleted: deleted,
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
        spreadsheetName: ss.getName(),
      });
    }

    if (action === 'syncAllLogs' && Array.isArray(data.logs)) {
      const sheet = getOrCreateSheet_(ss, SHEET_ABSENSI, absensiHeaders);
      const existing = getExistingIds_(sheet);
      const profile = data.profile || {};
      const newRows = [];

      for (let i = 0; i < data.logs.length; i++) {
        const log = data.logs[i];
        if (log && log.id && !existing[log.id]) {
          existing[log.id] = true;
          newRows.push([
            log.id,
            "'" + log.date,
            log.dateLabel,
            "'" + log.time,
            log.type,
            log.userName || profile.name || '',
            "'" + (log.userNip || profile.nip || ''),
            log.userRole || profile.role || '',
            log.location || 'SMA Negeri 1 Alalak',
            data.distanceMeters || 0,
            log.notes || '',
            new Date().toISOString(),
          ]);
        }
      }

      if (newRows.length > 0) {
        sheet
          .getRange(sheet.getLastRow() + 1, 1, newRows.length, absensiHeaders.length)
          .setValues(newRows);
      }

      const recapInfo = rebuildRecaps_(ss);
      return jsonResponse_({
        ok: true,
        insertedCount: newRows.length,
        monthlyRows: recapInfo.monthlyRows,
        annualRows: recapInfo.annualRows,
        spreadsheetName: ss.getName(),
      });
    }

    if (action === 'saveProfile' && data.profile) {
      const profilHeaders = [
        'NIP',
        'Nama',
        'Jabatan',
        'TTL',
        'Jenis Kelamin',
        'Pangkat/Gol',
        'Unit Kerja',
        'No. HP',
        'Email',
        'Terakhir Diperbarui',
      ];
      const sheet = getOrCreateSheet_(ss, SHEET_PROFIL, profilHeaders);
      const p = data.profile;
      const nipKey = String(p.nip || '').trim();
      const rowValues = [
        "'" + nipKey,
        p.name || '',
        p.role || '',
        p.birthInfo || '',
        p.gender || '',
        p.rank || '',
        p.unitKerja || '',
        "'" + (p.phone || ''),
        p.email || '',
        new Date().toISOString(),
      ];

      const lastRow = sheet.getLastRow();
      let updatedRow = -1;
      if (lastRow > 1 && nipKey) {
        const nips = sheet.getRange(2, 1, lastRow - 1, 1).getValues();
        for (let i = 0; i < nips.length; i++) {
          if (String(nips[i][0]).replace(/^'/, '').trim() === nipKey) {
            updatedRow = i + 2;
            break;
          }
        }
      }

      if (updatedRow > 0) {
        sheet.getRange(updatedRow, 1, 1, profilHeaders.length).setValues([rowValues]);
      } else {
        sheet.appendRow(rowValues);
      }

      return jsonResponse_({
        ok: true,
        spreadsheetName: ss.getName(),
      });
    }

    return jsonResponse_({ ok: false, error: 'Action tidak dikenal: ' + action });
  } catch (err) {
    return jsonResponse_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

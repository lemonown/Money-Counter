/** টাকা গণনা — গুগল শিট ব্যাকআপ। Extensions > Apps Script এ পেস্ট করে setup চালান। */
var NAME = 'টাকার হিসাব';
var NOTES = [1000, 500, 200, 100, 50, 20, 10, 5, 2, 1];
var HEAD = ['ID', 'তারিখ ও সময়', 'বিবরণ', 'মোট টাকা', 'কথায়']
  .concat(NOTES.map(function (n) { return n + ' টাকার নোট'; }))
  .concat(['মুছে ফেলা', 'updated', 'data']);

function setup() { sheet_(); keySheet_(); }

// গোপন কোড থাকে শিটের "কোড" ট্যাবের B1 ঘরে, GitHub-এ নয়
function keySheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName('কোড');
  if (!sh) {
    sh = ss.insertSheet('কোড');
    sh.getRange('A1').setValue('গোপন কোড →');
    sh.getRange('B1').setNumberFormat('@').setBackground('#fff2a8');
  }
  return sh;
}

// ১০ বার ভুল কোড দিলে ১০ মিনিট বন্ধ
function checkKey_(key) {
  var real = String(keySheet_().getRange('B1').getValue()).trim();
  if (!real) return 'NO_KEY';
  var cache = CacheService.getScriptCache();
  var fails = Number(cache.get('fails') || 0);
  if (fails >= 10) return 'LOCKED';
  if (String(key) === real) return '';
  cache.put('fails', String(fails + 1), 600);
  return 'KEY';
}

function sheet_() {
  var ss = SpreadsheetApp.getActive();
  var sh = ss.getSheetByName(NAME) || ss.insertSheet(NAME, 0);
  if (sh.getMaxColumns() < HEAD.length) sh.insertColumnsAfter(sh.getMaxColumns(), HEAD.length - sh.getMaxColumns());
  sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
  sh.setFrozenRows(1);
  return sh;
}

// শুরুতে ' দিলে লেখা ফর্মুলা বা তারিখে বদলায় না
function text_(s) { return "'" + String(s || '').slice(0, 45000); }

function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(25000);
    var req = JSON.parse(e.postData.contents);
    var denied = checkKey_(req.key);
    if (denied) return out_({ ok: false, error: denied });
    var incoming = req.records || [];
    var sh = sheet_();
    var last = sh.getLastRow();
    var rows = last > 1 ? sh.getRange(2, 1, last - 1, HEAD.length).getValues() : [];
    var at = {};
    var U = HEAD.indexOf('updated');
    rows.forEach(function (r, i) { at[r[0]] = i; });

    incoming.forEach(function (r) {
      var i = at[r.id];
      if (i !== undefined && Number(rows[i][U]) >= r.updated) return;
      if (i === undefined) { i = rows.length; at[r.id] = i; }
      var data = JSON.stringify({ id: r.id, desc: r.desc, date: r.date, counts: r.counts, deleted: !!r.deleted, updated: r.updated });
      var row = [text_(r.id), text_(String(r.date).slice(0, 10).split('-').reverse().join('/') + ' ' + String(r.date).slice(11)), text_(r.desc), Number(r.total), text_(r.words)]
        .concat(NOTES.map(function (n) { return Number(r.pieces[n]) || 0; }))
        .concat([r.deleted ? 'হ্যাঁ' : '', Number(r.updated), text_(data)]);
      if (i + 2 > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 500);
      sh.getRange(i + 2, 1, 1, HEAD.length).setValues([row]);
      rows[i] = row.map(function (v) { return typeof v === 'string' && v.charAt(0) === "'" ? v.slice(1) : v; });
    });

    var all = [];
    rows.forEach(function (r) {
      try { all.push(JSON.parse(r[HEAD.length - 1])); } catch (err) {}
    });
    return out_({ ok: true, records: all });
  } catch (err) {
    return out_({ ok: false, error: String(err) });
  } finally {
    lock.releaseLock();
  }
}

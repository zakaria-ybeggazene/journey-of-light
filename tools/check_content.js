// Checks the editable text in game_v2/content/ (all languages): node tools/check_content.js
// Exit code 1 when there are errors, so build.js can stop before packaging broken text.
const fs = require('fs'), path = require('path');
const C = require('../game_v2/js/content.js');
const ROOT = path.join(__dirname, '../game_v2');
const readText = p => new Promise((ok, no) => fs.readFile(path.join(ROOT, p), 'utf8', (e, t) => e ? no(e) : ok(t)));
module.exports = async function check(quiet) {
  const { index, all } = await C.load(readText, C.LANGS);
  const r = C.validate(index, all);
  if (!quiet || r.errors.length) {
    console.log(`Content: ${index.stations.length} stations, languages ${C.LANGS.join(', ')}`);
    r.errors.forEach(e => console.log('  ERROR   ' + e)); r.warnings.forEach(w => console.log('  warning ' + w));
    console.log(r.errors.length ? `${r.errors.length} error(s) to fix.` : 'No errors.' + (r.warnings.length ? ` ${r.warnings.length} warning(s).` : ''));
  }
  return r;
};
if (require.main === module) module.exports().then(r => process.exit(r.errors.length ? 1 : 0), e => { console.error(e); process.exit(2); });

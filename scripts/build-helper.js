// node scripts/build-helper.js https://your-site.com   ->  dist/helper, ready to load or zip for the Chrome Web Store
const fs = require('node:fs'), path = require('node:path');
let site; try { site = new URL(process.argv[2]); } catch { console.error('Give your site address: node scripts/build-helper.js https://your-site.com'); process.exit(1); }
if (site.protocol !== 'https:' && site.hostname !== 'localhost') { console.error('Use an https:// address.'); process.exit(1); }
const from = path.join(__dirname, '../extension'), to = path.join(__dirname, '../dist/helper');
fs.rmSync(to, { recursive: true, force: true }); fs.cpSync(from, to, { recursive: true });
const f = path.join(to, 'manifest.json'), m = JSON.parse(fs.readFileSync(f)); m.content_scripts[0].matches = [`${site.protocol}//${site.hostname}/*`];
fs.writeFileSync(f, JSON.stringify(m, null, 2)); console.log('Built dist/helper for ' + site.hostname);

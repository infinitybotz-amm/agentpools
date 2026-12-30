// node scripts/new-agent.js my-agent "What it does"   ->  a working starter agent on the home page
const fs = require('node:fs'), path = require('node:path');
const [id, name] = process.argv.slice(2), root = path.join(__dirname, '..');
if (!/^[a-z][a-z0-9-]{2,40}$/.test(id || '') || !name || ['home', 'about', 'shell', 'side', 'menu', 'nav', 'stage', 'pool', 'status', 'oops', 'fine'].includes(id)) { console.error('Use: node scripts/new-agent.js my-agent "What it does"\nThe id is lowercase letters, numbers and dashes.'); process.exit(1); }
const dir = path.join(root, 'public/agents', id); if (fs.existsSync(dir)) { console.error('There is already an agent called ' + id + '.'); process.exit(1); }
const html = name.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])).replace(/[`$\\]/g, '');
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'view.js'), `// The page. Keep every style inside #${id} { … } so it can't change other agents, and start ids with "${id}-".
AgentPools.mount('${id}', {
  css: \`#${id} { max-width: 760px; margin: 0 auto; padding: 24px 16px 60px;
    h1 { font-size: 40px; line-height: 1.05 }
    textarea { width: 100%; min-height: 160px; font: inherit; padding: 12px }
    button { font: inherit; font-weight: 700; min-height: 48px; padding: 10px 24px; margin-top: 12px }
    output { display: block; margin-top: 20px; white-space: pre-wrap }
  }\`,
  html: \`<p><a href="#home">AgentPools</a></p><h1>${html}</h1>
    <form id="${id}-form"><label for="${id}-text">What do you need?</label><textarea id="${id}-text" required></textarea><button>Go</button></form><output id="${id}-out" aria-live="polite"></output>\`
});
`);
fs.writeFileSync(path.join(dir, 'app.js'), `{
  const $ = s => document.getElementById('${id}-' + s);
  $('form').addEventListener('submit', async e => {
    e.preventDefault(); const b = e.target.querySelector('button'); b.disabled = true; $('out').textContent = 'Working…';
    const r = await fetch('api/${id}/run', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ text: $('text').value }) }).then(r => r.json()).catch(() => ({ error: 'We couldn’t reach the agent.' }));
    $('out').textContent = r.answer || r.error; b.disabled = false; // textContent, never innerHTML: AI answers are not trusted markup
  });
}
`);
fs.writeFileSync(path.join(root, 'agents', id + '.js'), `// Server side. Answers at /api/${id}/run. Usage limits and the API key are handled in server.js.
async function run(input, claude) {
  const text = typeof input.text === 'string' ? input.text.slice(0, 8000).trim() : '';
  if (!text) throw Object.assign(new Error('Type something first.'), { code: 400 });
  const out = await claude({ max_tokens: 1000, system: 'Describe this agent’s one job here, and what it must never do.', messages: [{ role: 'user', content: text }] });
  return { answer: out.filter(x => x.type === 'text').map(x => x.text).join('').trim() };
}
module.exports = { run };
`);
const f = path.join(root, 'public/agents.js'), s = fs.readFileSync(f, 'utf8'), end = s.lastIndexOf('\n];');
fs.writeFileSync(f, s.slice(0, end) + `,\n  {\n    id: '${id}',\n    name: ${JSON.stringify(name)},\n    does: 'Say in one sentence what it does for people.',\n    need: 'What to have ready',\n    words: '',\n    status: 'live',\n    files: ['view.js', 'app.js']\n  }` + s.slice(end));
console.log(`Added ${id}. Restart the server and open /#${id}\nNext: edit public/agents.js, public/agents/${id}/ and agents/${id}.js`);

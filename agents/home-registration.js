// Server side of the home registration agent.
const N = require('../public/agents/home-registration/core.js');
const MAX_PHOTOS = 6, MAX_TEXT = 12000;
const str = { type: 'string' };
const TOOL = { name: 'save_items', description: 'Save every item found in the list and photos.', input_schema: { type: 'object', required: ['items'], properties: { items: { type: 'array', items: { type: 'object', required: ['type', 'brand', 'model', 'serial', 'sure'], properties: { type: str, brand: str, model: str, serial: str, sure: { type: 'boolean' } } } } } } };

async function read(b, claude) {
  const text = typeof b.text === 'string' ? b.text.slice(0, MAX_TEXT) : '';
  const photos = Array.isArray(b.photos) ? b.photos.slice(0, MAX_PHOTOS) : [];
  const content = [];
  for (const p of photos) {
    const m = /^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(typeof p === 'string' ? p : '');
    if (!m) throw Object.assign(new Error('One of those files isn’t a photo we can read. Use JPG, PNG or WebP.'), { code: 400 });
    content.push({ type: 'image', source: { type: 'base64', media_type: m[1], data: m[2] } });
  }
  if (!text.trim() && !content.length) throw Object.assign(new Error('Paste a list or add a photo first.'), { code: 400 });
  content.push({ type: 'text', text: '<list>\n' + (text || '(photos only)') + '\n</list>' });
  const out = await claude({ max_tokens: 4000, system: N.PROMPT + '\nUse the save_items tool to give your answer.', tools: [TOOL], tool_choice: { type: 'tool', name: 'save_items' }, messages: [{ role: 'user', content }] });
  return { items: out.find(x => x.type === 'tool_use')?.input?.items || [] };
}
async function ask(b, claude) {
  const q = typeof b.question === 'string' ? b.question.slice(0, 1000).trim() : '';
  if (!q) throw Object.assign(new Error('Type a question first.'), { code: 400 });
  const out = await claude({ max_tokens: 500, system: N.helpPrompt(typeof b.brand === 'string' ? b.brand : ''), messages: [{ role: 'user', content: q }] });
  return { answer: out.filter(x => x.type === 'text').map(x => x.text).join('').trim() };
}

module.exports = { read, ask };

// Server side of the utility setup agent. Answers at /api/utility-setup/suggest.
// Only a city, state and ZIP code come in: never a street address, name or contact detail.
const U = require('../public/agents/utility-setup/core.js');
const str = { type: 'string' };
const TOOL = {
  name: 'save_providers', description: 'Save the likely provider for each service.',
  input_schema: { type: 'object', required: ['providers'], properties: { providers: { type: 'array', items: { type: 'object', required: ['service', 'name', 'site', 'phone', 'note'], properties: { service: { type: 'string', enum: U.SERVICES.map(s => s.id) }, name: str, site: str, phone: str, note: str } } } } }
};

async function suggest(b, claude) {
  const place = U.checkPlace(b || {});
  if (!place) throw Object.assign(new Error('Enter your city, state and 5-digit ZIP code first.'), { code: 400 });
  const want = Array.isArray(b.services) ? b.services.filter(s => U.byId[s]) : U.SERVICES.map(s => s.id);
  const out = await claude({
    max_tokens: 1500, system: U.PROMPT + '\nUse the save_providers tool to give your answer.', tools: [TOOL], tool_choice: { type: 'tool', name: 'save_providers' },
    messages: [{ role: 'user', content: `<place>${place.city}, ${place.state} ${place.zip}</place>\n<services>${(want.length ? want : U.SERVICES.map(s => s.id)).join(', ')}</services>` }]
  });
  return { providers: U.fromSuggest(out.find(x => x.type === 'tool_use')?.input) };
}

module.exports = { suggest };

// The list of agents on the home page. Add one entry per agent; the first is in the top lane.
// id: also its folder in public/agents/ and its link, such as /#home-registration
// files: loaded in this order when someone opens the agent. status: 'live', or 'soon' to announce one that can't be opened yet.
AgentPools.agents = [
  {
    id: 'home-registration',
    name: 'Register Appliances',
    does: 'Reads your appliance list or label photos, checks the numbers, and gets each maker’s registration form ready for you.',
    need: 'Your builder’s list, or photos of the labels',
    words: 'appliance warranty closing house buyer furnace serial',
    status: 'live',
    files: ['view.js', 'core.js', 'app.js'],
    // Optional: a short line for someone coming back. Return '' for none.
    resume() {
      const s = JSON.parse(localStorage.getItem('nameplate-v1') || 'null'); if (!s?.items?.length) return '';
      const done = Object.values(s.jobs || {}).filter(j => j.done).length;
      return `${s.items.length} ${s.items.length === 1 ? 'item' : 'items'} saved${done ? `, ${done} ${done === 1 ? 'form' : 'forms'} done` : ''}`;
    }
  },
  {
    id: 'utility-setup',
    name: 'Set Up Utilities',
    does: 'Enter your address once and set up water, sewer, electricity, internet and your HOA, with every detail ready to copy and each account tracked until it’s on.',
    need: 'Your new address and move-in date',
    words: 'utilities water sewer electric electricity power internet wifi hoa association move moving transfer service start',
    status: 'live',
    files: ['view.js', 'core.js', 'app.js'],
    resume() {
      const s = JSON.parse(localStorage.getItem('utility-setup-v1') || 'null'); if (!s?.home?.street) return '';
      const on = Object.values(s.services || {}).filter(v => v.on), done = on.filter(v => v.status === 'active').length;
      return on.length ? `${done} of ${on.length} services active` : 'Your address is saved';
    }
  }
];

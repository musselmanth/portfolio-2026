// Starter content: seed.json plus each project's interactive element from src/embeds/<id>.html.
// This is only what a fresh site starts with. Once you save from /admin, the copy in R2 is what's
// live, and editing these files changes nothing until you paste the new code into /admin.
import data from './seed.json';

const files = import.meta.glob('../embeds/*.html', { query: '?raw', import: 'default', eager: true });
const embeds = Object.fromEntries(
  Object.entries(files).map(([path, code]) => [path.split('/').pop().replace(/\.html$/, ''), code]),
);

export default {
  ...data,
  projects: data.projects.map((p) => ({ ...p, embed: embeds[p.id] ?? '' })),
};

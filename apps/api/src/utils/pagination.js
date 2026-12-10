import slugifyLib from 'slugify';

export function makeSlug(input) {
  if (!input) return '';
  const cleaned = slugifyLib(String(input), {
    lower: true,
    strict: true,
    trim: true,
  });
  return cleaned || `item-${Date.now()}`;
}

export async function ensureUniqueSlug(Model, rawInput, excludeId = null) {
  const base = makeSlug(rawInput);
  let candidate = base;
  let counter = 2;
  while (true) {
    const query = { slug: candidate };
    if (excludeId) query._id = { $ne: excludeId };
    const exists = await Model.exists(query);
    if (!exists) return candidate;
    candidate = `${base}-${counter}`;
    counter += 1;
  }
}

export function parsePagination(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit, 10) || 12));
  const skip = (page - 1) * limit;
  const search = typeof query.search === 'string' ? query.search.trim().slice(0, 100) : '';
  const rawSort = typeof query.sortBy === 'string' ? query.sortBy.trim() : '';
  const sortField = rawSort && /^[a-zA-Z0-9_.]+$/.test(rawSort) ? rawSort : 'createdAt';
  const sortOrder = query.sortOrder === 'asc' ? 1 : -1;
  return { page, limit, skip, search, sort: { [sortField]: sortOrder } };
}

// URL flags: ?debug=1 (debug panel), ?debug=art (art gallery), ?seed=..., ?e2e (test hooks).
const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
const debug = params.get('debug');

export const FLAGS = {
  debug: debug === '1' || debug === 'true',
  art: debug === 'art',
  e2e: params.has('e2e'),
  seed: params.get('seed') ?? undefined,
  /** Start without the intro and without a save (used by tests and the debug panel). */
  fresh: params.has('fresh'),
};

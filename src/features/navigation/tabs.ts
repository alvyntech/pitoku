/**
 * The tabs, in bar order. `route` is the name of the folder in `app/(tabs)/`. `sf` is the SF Symbol, for
 * iPhone, and `md` the Material Symbol, for Android, which only comes outlined.
 */
export const TABS = [
  { route: '(today)', name: 'today', sf: { default: 'house', selected: 'house.fill' }, md: 'home' },
  {
    route: '(diary)',
    name: 'diary',
    sf: { default: 'book', selected: 'book.fill' },
    md: 'menu_book',
  },
  {
    route: '(plan)',
    name: 'plan',
    // `target` has no filled version, and without one only the color would show the current tab.
    sf: { default: 'target', selected: 'circle.circle.fill' },
    md: 'target',
  },
  {
    route: '(meeting)',
    name: 'meeting',
    sf: { default: 'doc.text', selected: 'doc.text.fill' },
    md: 'description',
  },
] as const

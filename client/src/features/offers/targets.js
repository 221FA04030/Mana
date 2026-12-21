/** The page a promotion opens: its place or event. */
const PAGES = { place: '/places/', event: '/events/' };
export const targetPath = ({ target }) => target && PAGES[target.type] + target.id;

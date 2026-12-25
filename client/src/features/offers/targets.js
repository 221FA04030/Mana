/** The page a promotion opens: its place, stall or event. */
const PAGES = { place: '/places/', event: '/events/', stall: '/street-food/' };
export const targetPath = ({ target }) => target && PAGES[target.type] + target.id;

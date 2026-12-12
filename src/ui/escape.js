// Text that ends up inside HTML (rich tooltips, pop-ups, the welcome-back summary) is escaped first, so
// a name from a save can never become markup
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
// A list or a group is written out as data: String() would call a toString of its own, which a save can set
const textOf = v => (v !== null && typeof v === 'object' ? JSON.stringify(v) : String(v ?? ''))
export const esc = s => textOf(s).replace(/[&<>"']/g, c => ESC[c])

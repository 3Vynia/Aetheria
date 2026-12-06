/*
  The small interface glyphs (ticks, arrows, locks…) as fine line icons from Lucide (ISC licence).
  The game writes them as `pi pi-<name>` classes; this writes src/styles/ui-icons.css, where each
  class paints its glyph with a CSS mask in the current text colour, at the size of the text.
  Run it after using a glyph the list below does not have yet: node scripts/build-ui-icons.mjs
*/
import { readFileSync, writeFileSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const set = JSON.parse(readFileSync(join(root, 'node_modules/@iconify-json/lucide/icons.json'), 'utf8'))

// The game's name for a glyph -> the Lucide icon that draws it (a + at the end fills it in)
const GLYPHS = {
  'angle-double-right': 'chevrons-right', 'angle-double-up': 'chevrons-up', 'angle-down': 'chevron-down', 'angle-left': 'chevron-left',
  'angle-right': 'chevron-right', 'angle-up': 'chevron-up', 'arrow-down': 'arrow-down', 'arrow-left': 'arrow-left', 'arrow-right': 'arrow-right',
  'arrow-up': 'arrow-up', asterisk: 'asterisk', ban: 'ban', bars: 'menu', bell: 'bell', bolt: 'zap', box: 'box', bullseye: 'target',
  calendar: 'calendar', 'chart-line': 'chart-line', check: 'check', 'check-circle': 'circle-check', 'chevron-down': 'chevron-down',
  'chevron-left': 'chevron-left', 'chevron-right': 'chevron-right', 'chevron-up': 'chevron-up', clock: 'clock', clone: 'copy', cloud: 'cloud',
  cog: 'settings', comments: 'messages-square', compass: 'compass', copy: 'copy', desktop: 'monitor', download: 'download',
  'exclamation-triangle': 'triangle-alert', expand: 'expand', eye: 'eye', 'eye-slash': 'eye-off', 'filter-slash': 'filter-x', flag: 'flag',
  'folder-open': 'folder-open', forward: 'fast-forward', gift: 'gift', github: 'github', globe: 'globe', hammer: 'hammer', heart: 'heart',
  'heart-fill': 'heart+', history: 'history', hourglass: 'hourglass', image: 'image', 'info-circle': 'info', key: 'key', language: 'languages',
  link: 'link', list: 'list', lock: 'lock', 'lock-open': 'lock-open', 'map-marker': 'map-pin', megaphone: 'megaphone', minus: 'minus',
  moon: 'moon', palette: 'palette', pause: 'pause', 'pause-circle': 'circle-pause', pencil: 'pencil', play: 'play', plus: 'plus',
  'plus-circle': 'circle-plus', 'question-circle': 'circle-help', refresh: 'refresh-cw', replay: 'rotate-ccw', save: 'save', search: 'search',
  send: 'send', 'share-alt': 'share-2', shield: 'shield', shop: 'store', 'shopping-cart': 'shopping-cart', 'sign-in': 'log-in',
  'sign-out': 'log-out', sitemap: 'network', 'sliders-h': 'sliders-horizontal', 'sort-alt': 'arrow-up-down', sparkles: 'sparkles',
  spinner: 'loader-circle', star: 'star', 'star-fill': 'star+', 'step-forward': 'skip-forward', stop: 'square', 'stop-circle': 'circle-stop',
  stopwatch: 'timer', sun: 'sun', sync: 'repeat', tag: 'tag', 'th-large': 'layout-grid', times: 'x', trash: 'trash-2', undo: 'undo-2',
  unlock: 'lock-open', 'user-minus': 'user-minus', 'user-plus': 'user-plus', users: 'users', 'volume-off': 'volume-x', 'volume-up': 'volume-2',
  wallet: 'wallet', 'window-maximize': 'maximize-2', 'window-minimize': 'minimize-2', wrench: 'wrench', user: 'user',
}

const svg = (name) => {
  const filled = name.endsWith('+'), id = filled ? name.slice(0, -1) : name
  // Some names are aliases of another icon
  const icon = set.icons[id] || set.icons[set.aliases?.[id]?.parent]
  if (!icon) throw new Error('No Lucide icon named ' + id)
  let body = icon.body
  if (filled) body = body.replace(/fill="none"/g, 'fill="#000"')
  const w = icon.width || set.width || 24, h = icon.height || set.height || 24
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}">${body.replace(/currentColor/g, '#000')}</svg>`
}
const uri = s => `url("data:image/svg+xml,${encodeURIComponent(s).replace(/'/g, '%27').replace(/\(/g, '%28').replace(/\)/g, '%29')}")`

const lines = [
  '/* Written by scripts/build-ui-icons.mjs from Lucide (ISC licence): do not edit by hand */',
  '.pi { display: inline-block; width: 1em; height: 1em; flex-shrink: 0; vertical-align: -0.125em; background-color: currentColor;',
  '  -webkit-mask: var(--pi) center / contain no-repeat; mask: var(--pi) center / contain no-repeat; font-style: normal; line-height: 1; }',
  '.pi-spin { animation: pi-spin 1s linear infinite; }',
  '@keyframes pi-spin { to { transform: rotate(360deg); } }',
  ...Object.entries(GLYPHS).map(([k, v]) => `.pi-${k} { --pi: ${uri(svg(v))}; }`),
]
writeFileSync(join(root, 'src/styles/ui-icons.css'), lines.join('\n') + '\n')
console.log(Object.keys(GLYPHS).length + ' interface glyphs written to src/styles/ui-icons.css')

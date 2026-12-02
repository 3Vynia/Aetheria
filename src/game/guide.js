/* =========================================================
   THE GUIDE — what is worth doing now, for the "what now?" panel of the hero and the next-step box
   at the top of each screen. Each suggestion names the screen it belongs to, an icon, a text and how
   much it matters (1 most). Only screens the hero has opened are suggested.
   Mixed into G (engine.js); `this` is the engine.
   ========================================================= */
import { QUESTS } from './data/progression.js'
import { UPGRADES } from './data/aether.js'

export const guide = {
  // here: the screen the hero is on, suggested even before it is marked as discovered
  whatNow(here = null) {
    const out = []
    const add = (to, rank, icon, key, params = {}) => { if (to === here || this.screenOpen(to)) out.push({ to, rank, icon, key, params }) }
    const s = this.s
    // The hero doing nothing is the first thing to fix
    if (!s.activity) add('/', 0, 'hourglass', 'idle')
    const points = this.attrPoints() + this.talentPoints()
    if (points) add('/', 2, 'star-formation', 'points', { n: points })
    const quests = QUESTS.filter(q => this.questReady(q)).length + (this.tasksReady?.() || 0)
    if (quests) add('/quests', 1, 'scroll-unfurled', 'quests', { n: quests })
    // Guilds: a rival at the door comes before everything else there
    if (this.rival?.()) add('/guilds', 1, 'crossed-swords', 'rival', { name: this.rival().name })
    const guild = this.guildsReady?.() || 0
    if (guild) add('/guilds', 2, 'swords-emblem', 'guild', { n: guild })
    const tavern = s.tavern.orders.filter(o => !o.done && this.qty(o.item) >= o.qty).length + (this.patronsReady?.() || 0)
    if (tavern) add('/tavern', 2, 'beer-horn', 'tavern', { n: tavern })
    const codex = (this.claimableGroups?.() || 0) + (this.codexClaimable?.() || 0)
    if (codex) add('/bestiary', 3, 'open-book', 'codex', { n: codex })
    const weekly = this.claimableMilestones?.() || 0
    if (weekly) add('/weekly', 2, 'crowned-skull', 'weekly', { n: weekly })
    const journal = this.journalUnread?.() || 0
    if (journal) add('/journal', 3, 'quill-ink', 'journal', { n: journal })
    if (this.homeFull?.()) add('/home', 3, 'family-house', 'home')
    if (this.festivalReady?.()) add('/festival', 2, 'laurel-crown', 'festival')
    // The hunting lodge
    if (!s.slayer?.task) add('/slayer', 3, 'death-skull', 'slayerTask')
    const lair = s.lodge?.posters?.find(p => p.found && Date.now() >= (p.retryAt || 0))
    if (lair) add('/slayer', 2, 'paw-print', 'lair', { name: this.bountyName(lair) })
    if (this.beastFound?.()) add('/slayer', 1, 'wolf-howl', 'beast')
    if (s.lodge && !s.lodge.craft?.task) add('/slayer', 4, 'hammer-drop', 'craft')
    // Rebirth: when it pays, and shards waiting to be spent
    if (this.canAscend() && (this.rebirthAdvice?.() === 'now' || !s.ascension.count)) add('/ascension', 2, 'ankh', 'ascend', { n: this.shardsForAscension() })
    if (UPGRADES.some(u => this.canBuyUpgrade?.(u))) add('/ascension', 3, 'star-swirl', 'shards', { n: s.ascension.shards })
    return out.sort((a, b) => a.rank - b.rank)
  },
  // The suggestions for one screen
  nextFor(path) { return this.whatNow().filter(i => i.to === path || (i.to !== '/' && path.startsWith(i.to + '/'))) },
}

import { describe, it, expect } from 'vitest'
import { G, state, newHero } from './helpers.js'
import { decodeAny } from '../src/game/transfer.js'
import { tmHtml, tHtml, i18n, applyStoryNames } from '../src/i18n/index.js'
import { tellMoment, summarise } from '../src/ui/moments.js'

const EVIL = '<img src=x onerror="alert(1)">'

// Every text that names the king or the archmage, as the game has it now
const storyTexts = () => JSON.stringify(i18n.global.getLocaleMessage('en'))

// A save file as a player could hand-edit it, with markup where a name should be
async function importedWith(name) {
  newHero('Plain')
  G.save()
  const plain = JSON.parse(JSON.stringify(state))
  return decodeAny(JSON.stringify({ game: 'aetheria', save: { ...plain, name } }))
}

describe('text from a save is never read as HTML', () => {
  it('shows an imported hero name with markup as plain text in the import notice', async () => {
    const save = await importedWith(EVIL)
    const notice = tmHtml({ key: 'title.imported', params: { name: G.summarize(save).name, n: 2 } })
    expect(notice).not.toContain('<img')
    expect(notice).toContain('&lt;img')
    // the notice keeps its own emphasis
    expect(notice).toMatch(/^<b>.*<\/b>/)
  })

  it('cuts imported names to the length the rename field allows', async () => {
    const save = await importedWith('A'.repeat(200))
    expect(save.name.length).toBe(24)
  })

  it('escapes names in the moments told as pop-ups and in the welcome-back summary', () => {
    const [, text] = tellMoment('quest', { icon: 'scroll-unfurled', name: EVIL })
    expect(text).not.toContain('<img')
    expect(text).toContain('&lt;img')
  })

  it('keeps plain names readable', () => {
    const notice = tmHtml({ key: 'title.imported', params: { name: "Ana & Bo's", n: 1 } })
    expect(notice).toContain('Ana &amp; Bo&#39;s')
  })

  it('escapes values that should have been numbers', () => {
    expect(tHtml('skill.graceText', { v: 1, n: [EVIL], max: 5 })).not.toContain('<img')
    expect(tHtml('skill.graceText', { v: 1, n: { toString: EVIL }, max: 5 })).not.toContain('<img')
  })

  it('escapes an unknown key instead of printing it as it came', () => {
    expect(tHtml('guilds.fallen.toast.' + EVIL)).not.toContain('<img')
  })

  it('does not let the story names of a save write markup into the texts', () => {
    try {
      applyStoryNames({ edmund: EVIL, selene: 'Vesara' })
      const all = storyTexts()
      expect(all).not.toContain('<img')
      expect(all).toContain('Vesara')
    } finally { applyStoryNames(null) }
  })

  it('escapes the names of several achievements told in one line', () => {
    const data = { icon: 'trophy', name: EVIL, id: 'x' }
    const { list } = summarise([{ evt: 'achievement', data }, { evt: 'achievement', data }])
    expect(list[0].text).not.toContain('<img')
  })
})

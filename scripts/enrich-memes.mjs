import { readFileSync, writeFileSync } from "fs"
import { fileURLToPath } from "url"
import { dirname, join } from "path"

// ⚠️ One-off generator from the original import. It OVERWRITES lib/data/memes.json and would
// erase the hand-placed captions, categories and SEO text. Kept for reference only.
if (!process.argv.includes("--i-know-this-overwrites-memes-json")) {
  console.error("Refusing to run: this script overwrites lib/data/memes.json (see comment at top).")
  process.exit(1)
}

const __dirname = dirname(fileURLToPath(import.meta.url))
const path = join(__dirname, "../lib/data/memes.json")
const memes = JSON.parse(readFileSync(path, "utf8"))

const SMART_TEXTS = {
  "drake-hotline-bling": ["Doing the responsible thing", "The irresponsible option"],
  "distracted-boyfriend": ["My deadlines", "Me", "A new side project"],
  "two-buttons": ["Get 8 hours of sleep", "Stay up until 3am", "*sweating*"],
  "bernie-i-am-once-again-asking-for-your-support": [
    "I am once again asking",
    "for you to reply to my email",
  ],
  "uno-draw-25-cards": ["Follow the process", "Improvise"],
  "always-has-been": ["Wait, it's all", "Always has been"],
  "expanding-brain": ["Basic idea", "Better idea", "Galaxy brain", "Universe brain"],
  "this-is-fine": ["Everything is fine", ""],
  "change-my-mind": ["Pineapple belongs on pizza", ""],
  "success-kid": ["Finally fixed", "that bug that's been open for 6 months"],
  "mocking-spongebob": ["I dOn'T nEeD sLeEp", ""],
  "grus-plan": ["Step 1: Make a plan", "Step 2: Execute", "Step 3: Profit???"],
  "is-this-a-pigeon": ["Is this", "a butterfly?"],
  "spiderman-pointing-at-spiderman": ["Me", "Also me"],
  "roll-safe-think-about-it": ["Can't fail the test", "if you never take it"],
  "hide-the-pain-harold": ["This is fine", "Everything is fine"],
  "evil-kermit": ["Me: I'll go to bed early", "Also me: one more episode"],
  "left-exit-12-off-ramp": ["Staying focused", "Taking the wrong turn anyway"],
  "panik-kalm-panik": ["Something went wrong", "Wait, it's fine", "Actually no it's not"],
  "theyre-the-same-picture": ["What I asked for", "What I got"],
  "american-chopper-argument": ["Hot take", "Counter hot take"],
  "futurama-fry": ["Not sure if", "this is a good idea"],
  "boardroom-meeting-suggestion": ["How about we ship it?", "How about no"],
  "solo-leveling": ["Statue", "Guard #1", "Guard #2"],
}

const ORIGINS = {
  "drake-hotline-bling":
    "From Drake's 2015 Hotline Bling music video — the pointing-and-rejecting pose became the go-to format for preference memes.",
  "distracted-boyfriend":
    "Stock photo by Antonio Guillem (2015). The boyfriend glancing at another woman while his partner stares in disbelief is one of the internet's most reused images.",
  "two-buttons":
    "A 2014 webcomic panel showing a character sweating over two red buttons. Perfect for impossible choices and self-inflicted problems.",
  "bernie-i-am-once-again-asking-for-your-support":
    "Senator Bernie Sanders at a 2020 campaign event. The screenshot paired with any plea-for-help caption took over Twitter within days.",
  "this-is-fine":
    "From KC Green's 2013 comic 'On Fire.' The dog sipping coffee amid flames captures willful denial better than any caption could.",
  "expanding-brain":
    "Started as a 2017 panel showing escalating levels of enlightenment. Works for anything from sincere insight to absurd overthinking.",
  "change-my-mind":
    "Steven Crowder's 2018 campus debate setup with a sign and folding table. Now used for any opinion you dare the internet to challenge.",
  "mocking-spongebob":
    "A frame from SpongeBob Season 9 (2017) showing Mocking SpongeBob. Alternating caps mimic a condescending imitation of someone's words.",
  "solo-leveling":
    "From the Solo Leveling manhwa/anime — the statue surrounded by guards became a tier-list and hierarchy meme overnight.",
}

const TEXT_STYLE = { uppercase: true }

function defaultFontSize(text, allTexts) {
  if (allTexts.length <= 2) return 40
  if (text.y < 30) return 60
  if (text.y < 55) return 35
  return 24
}

function smartLabels(meme) {
  if (SMART_TEXTS[meme.id]) {
    const labels = SMART_TEXTS[meme.id]
    return meme.defaultTexts.map((t, i) => ({
      ...t,
      ...TEXT_STYLE,
      text: labels[i] ?? (i === 0 ? "TOP TEXT" : i === meme.defaultTexts.length - 1 ? "BOTTOM TEXT" : `LABEL ${i + 1}`),
    }))
  }

  const count = meme.defaultTexts.length
  if (count === 1) {
    return [{ ...meme.defaultTexts[0], ...TEXT_STYLE, text: "YOUR CAPTION" }]
  }
  if (count === 2) {
    const sorted = [...meme.defaultTexts].sort((a, b) => a.y - b.y)
    return meme.defaultTexts.map((t) => {
      const idx = sorted.indexOf(t)
      return { ...t, ...TEXT_STYLE, text: idx === 0 ? "TOP TEXT" : "BOTTOM TEXT" }
    })
  }

  return meme.defaultTexts.map((t, i) => ({
    ...t,
    ...TEXT_STYLE,
    text: t.text === `Text ${i + 1}` || /^Text \d+$/.test(t.text) ? `LABEL ${i + 1}` : t.text,
  }))
}

function buildDescription(meme) {
  const kw = meme.keywords?.slice(0, 2).join(" and ") ?? meme.name.toLowerCase()
  return `Make a ${meme.name} meme in seconds. Free ${kw} template — customize text, drag to position, download as PNG.`
}

function buildExamples(meme) {
  const name = meme.name
  const cat = meme.category?.toLowerCase() ?? "reaction"
  return [
    `When you finally understand ${name}`,
    `Me explaining ${name} to my friends`,
    `POV: you discovered the ${cat} meme`,
    `${name}? In this economy?`,
    `Nobody: ... Me: *uses ${name}*`,
  ]
}

function buildFaqs(meme) {
  return [
    {
      q: `How do I make a ${meme.name} meme?`,
      a: `Pick the template, type your captions, drag them into place, then hit Download. No account needed.`,
    },
    {
      q: "What font do memes use?",
      a: "Classic meme text uses Impact with a black outline and white fill — our editor applies that style automatically.",
    },
    {
      q: "How do I remove the watermark?",
      a: "Free downloads include a small site credit in the bottom-right corner. Premium removes it — coming soon.",
    },
  ]
}

const byCategory = {}
for (const meme of memes) {
  const cat = meme.category ?? "Other"
  if (!byCategory[cat]) byCategory[cat] = []
  byCategory[cat].push(meme.id)
}

for (const meme of memes) {
  const cat = meme.category ?? "Other"
  const peers = (byCategory[cat] ?? []).filter((id) => id !== meme.id)
  const relatedSlugs = peers.slice(0, 4)
  while (relatedSlugs.length < 4 && peers.length > relatedSlugs.length) {
    const next = peers[relatedSlugs.length]
    if (next) relatedSlugs.push(next)
    else break
  }

  const labeled = smartLabels(meme)
  meme.defaultTexts = labeled.map((t) => {
    const { outlineWidth: _outlineWidth, ...rest } = t
    return {
      ...rest,
      color: "#ffffff",
      fontSize: defaultFontSize(t, labeled),
    }
  })
  meme.seo = {
    description: buildDescription(meme),
    origin: ORIGINS[meme.id] ?? null,
    examples: buildExamples(meme),
    faqs: buildFaqs(meme),
    relatedSlugs,
  }
}

writeFileSync(path, JSON.stringify(memes, null, 2) + "\n")
console.log(`Enriched ${memes.length} memes`)

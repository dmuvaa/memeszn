import { readFileSync, writeFileSync, mkdirSync, existsSync } from "fs"
import { dirname, join, extname } from "path"
import { fileURLToPath } from "url"

const __dirname = dirname(fileURLToPath(import.meta.url))
const root = join(__dirname, "..")
const memesPath = join(root, "lib/data/memes.json")
const templatesDir = join(root, "public/templates")

mkdirSync(templatesDir, { recursive: true })

const memes = JSON.parse(readFileSync(memesPath, "utf8"))
let downloaded = 0
let skipped = 0
let failed = 0

for (const meme of memes) {
  const src = meme.imageData

  if (!src.startsWith("http")) {
    skipped++
    continue
  }

  const ext = extname(new URL(src).pathname) || ".jpg"
  const filename = `${meme.id}${ext}`
  const dest = join(templatesDir, filename)
  const publicPath = `/templates/${filename}`

  if (existsSync(dest)) {
    meme.imageData = publicPath
    skipped++
    continue
  }

  try {
    const res = await fetch(src, {
      headers: { "User-Agent": "CaptionClub/1.0 (template-mirror)" },
    })

    if (!res.ok) {
      console.error(`FAIL ${meme.id}: HTTP ${res.status}`)
      failed++
      continue
    }

    const buffer = Buffer.from(await res.arrayBuffer())
    writeFileSync(dest, buffer)
    meme.imageData = publicPath
    downloaded++
    console.log(`OK ${meme.id}`)
  } catch (err) {
    console.error(`FAIL ${meme.id}:`, err.message)
    failed++
  }
}

writeFileSync(memesPath, JSON.stringify(memes, null, 2) + "\n")
console.log(`Done: ${downloaded} downloaded, ${skipped} skipped/local, ${failed} failed`)

import fs from 'fs';
import path from 'path';

// ⚠️ One-off generator from the original import. It OVERWRITES lib/data/memes.json and would
// erase the hand-placed captions, categories and SEO text. Kept for reference only.
if (!process.argv.includes("--i-know-this-overwrites-memes-json")) {
  console.error("Refusing to run: this script overwrites lib/data/memes.json (see comment at top).")
  process.exit(1)
}

const API_URL = 'https://api.imgflip.com/get_memes';
const OUTPUT_FILE = path.join(process.cwd(), 'lib', 'data', 'memes.json');

// Helper to slugify meme names
function slugify(text) {
  return text
    .toString()
    .toLowerCase()
    .replace(/\s+/g, '-')           // Replace spaces with -
    .replace(/[^\w\-]+/g, '')       // Remove all non-word chars
    .replace(/\-\-+/g, '-')         // Replace multiple - with single -
    .replace(/^-+/, '')             // Trim - from start of text
    .replace(/-+$/, '');            // Trim - from end of text
}

async function seedMemes() {
  console.log('Fetching memes from Imgflip...');
  try {
    const response = await fetch(API_URL);
    const data = await response.json();

    if (!data.success) {
      throw new Error('Failed to fetch memes from Imgflip');
    }

    const rawMemes = data.data.memes;
    console.log(`Fetched ${rawMemes.length} memes. Formatting...`);

    const formattedMemes = rawMemes.map(meme => {
      // Create default text boxes based on box_count
      const defaultTexts = [];
      const boxCount = meme.box_count || 2;
      
      for (let i = 0; i < boxCount; i++) {
        defaultTexts.push({
          id: `text-${i + 1}`,
          text: `Text ${i + 1}`,
          x: 50, // Center horizontally percentage
          y: (100 / (boxCount + 1)) * (i + 1), // Distribute vertically percentage
          fontSize: 40,
          color: "#ffffff"
        });
      }

      return {
        id: slugify(meme.name),
        name: meme.name,
        imageData: meme.url,
        width: meme.width,
        height: meme.height,
        boxCount: meme.box_count,
        category: "Classic Memes", // Default category
        keywords: [meme.name.toLowerCase()],
        defaultTexts
      };
    });

    const soloLevelingMeme = {
      id: "solo-leveling",
      name: "Solo Leveling",
      imageData: "/images/solol.jpg", 
      isBase64: true, 
      width: 800,
      height: 800,
      boxCount: 14,
      category: "Anime Memes",
      keywords: ["solo leveling", "statue", "god", "guard"],
      defaultTexts: [
        { id: "god", text: "Statue", x: 50, y: 20, fontSize: 60, color: "#ffffff" },
        { id: "side1", text: "Guard #1", x: 15, y: 45, fontSize: 35, color: "#ffffff" },
        { id: "side2", text: "Guard #2", x: 85, y: 45, fontSize: 35, color: "#ffffff" },
        { id: "m1", text: "#1", x: 10, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m2", text: "#2", x: 25, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m3", text: "#3", x: 40, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m4", text: "#4", x: 55, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m5", text: "#5", x: 70, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m6", text: "#6", x: 85, y: 70, fontSize: 24, color: "#ffffff" },
        { id: "m7", text: "#7", x: 15, y: 85, fontSize: 24, color: "#ffffff" },
        { id: "m8", text: "#8", x: 30, y: 85, fontSize: 24, color: "#ffffff" },
        { id: "m9", text: "#9", x: 50, y: 85, fontSize: 24, color: "#ffffff" },
        { id: "m10", text: "#10", x: 70, y: 85, fontSize: 24, color: "#ffffff" },
        { id: "m11", text: "#11", x: 85, y: 85, fontSize: 24, color: "#ffffff" },
      ],
    };

    const finalMemes = [soloLevelingMeme, ...formattedMemes];

    fs.writeFileSync(OUTPUT_FILE, JSON.stringify(finalMemes, null, 2), 'utf-8');
    console.log(`Successfully seeded ${finalMemes.length} memes to ${OUTPUT_FILE}`);
  } catch (error) {
    console.error('Error seeding memes:', error);
  }
}

seedMemes();

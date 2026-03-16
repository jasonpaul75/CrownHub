import sharp from 'sharp'
import { existsSync } from 'fs'
import { dirname, join } from 'path'
import { fileURLToPath } from 'url'

const __dirname = dirname(fileURLToPath(import.meta.url))
const assetsDir = join(__dirname, '../../.cursor/projects/c-Users-jason-CrownHub/assets')

const possibleSources = [
  join(assetsDir, 'c__Users_jason_AppData_Roaming_Cursor_User_workspaceStorage_c01943b5033673fc6e90247f5f9ab105_images_Crown_Hub_icon-d7edb43f-892a-47aa-90df-18e834c0eafc.png'),
  join(assetsDir, 'c__Users_jason_AppData_Roaming_Cursor_User_workspaceStorage_c01943b5033673fc6e90247f5f9ab105_images_image-a498b97e-42ff-43f1-90d6-876aea4aa5bd.png'),
  join(assetsDir, 'c__Users_jason_AppData_Roaming_Cursor_User_workspaceStorage_c01943b5033673fc6e90247f5f9ab105_images_image-fca4a0c9-35b4-49d8-9240-2fbada5b8643.png'),
]
const outPath = join(__dirname, '../public/crown-hub-icon.png')

const BLACK_THRESHOLD = 40 // Pixels with R,G,B all below this become transparent

async function processIcon() {
  const inputPath = possibleSources.find(p => existsSync(p))
  if (!inputPath) {
    console.error('Source image not found. Tried:', possibleSources)
    process.exit(1)
  }

  const image = sharp(inputPath)
  const { data, info } = await image.ensureAlpha().raw().toBuffer({ resolveWithObject: true })

  // Make black/dark pixels transparent
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i]
    const g = data[i + 1]
    const b = data[i + 2]
    if (r < BLACK_THRESHOLD && g < BLACK_THRESHOLD && b < BLACK_THRESHOLD) {
      data[i + 3] = 0 // Set alpha to transparent
    }
  }

  await sharp(data, {
    raw: {
      width: info.width,
      height: info.height,
      channels: 4,
    },
  })
    .png()
    .toFile(outPath)

  console.log('Icon processed (black made transparent) and saved to', outPath)
}

processIcon().catch(err => {
  console.error(err)
  process.exit(1)
})

// Screen capture service: captures desktop screenshots and composites gesture annotations
// Uses macOS native screencapture command to avoid permission issues with desktopCapturer

import { screen, nativeImage } from 'electron'
import { execFile } from 'child_process'
import { readFile, unlink } from 'fs/promises'
import { join } from 'path'
import { tmpdir } from 'os'
import { TIMING } from '../shared/constants'
import type { BoundingBox } from '../shared/types'

let cachedScreenshot: Electron.NativeImage | null = null

export async function captureDesktop(): Promise<Electron.NativeImage | null> {
  const tmpPath = join(tmpdir(), `havruta-capture-${Date.now()}.png`)

  try {
    // Use macOS native screencapture: -x (no sound), -C (capture cursor), -t png
    await new Promise<void>((resolve, reject) => {
      execFile('/usr/sbin/screencapture', ['-x', '-t', 'png', tmpPath], (err) => {
        if (err) reject(err)
        else resolve()
      })
    })

    const buffer = await readFile(tmpPath)
    cachedScreenshot = nativeImage.createFromBuffer(buffer)

    // Clean up temp file
    unlink(tmpPath).catch(() => {})

    return cachedScreenshot
  } catch (err) {
    console.error('[capture] Failed to capture desktop:', err)
    return null
  }
}

export function getCachedScreenshot(): Electron.NativeImage | null {
  return cachedScreenshot
}

export function cropScreenshot(
  image: Electron.NativeImage,
  bbox: BoundingBox,
  padding: number = TIMING.contextPaddingPx
): Electron.NativeImage {
  const size = image.getSize()
  const primaryDisplay = screen.getPrimaryDisplay()
  const scaleFactor = primaryDisplay.scaleFactor

  // bbox is in CSS pixels; screenshot is in physical pixels
  const x = Math.max(0, Math.round((bbox.x - padding) * scaleFactor))
  const y = Math.max(0, Math.round((bbox.y - padding) * scaleFactor))
  const width = Math.min(size.width - x, Math.round((bbox.width + padding * 2) * scaleFactor))
  const height = Math.min(size.height - y, Math.round((bbox.height + padding * 2) * scaleFactor))

  if (width <= 0 || height <= 0) return image

  return image.crop({ x, y, width, height })
}

export async function compositeGestureOnScreenshot(
  gesturePngBase64: string,
  bbox: BoundingBox
): Promise<string | null> {
  let screenshot = getCachedScreenshot()

  // If no cached screenshot, try to capture now
  if (!screenshot) {
    console.log('[capture] No cached screenshot, capturing now...')
    screenshot = await captureDesktop()
  }

  if (!screenshot) {
    console.error('[capture] Still no screenshot available')
    return null
  }

  const cropped = cropScreenshot(screenshot, bbox)

  try {
    const sharp = (await import('sharp')).default
    const gestureBuffer = Buffer.from(gesturePngBase64, 'base64')
    const croppedBuffer = cropped.toPNG()

    const croppedMeta = await sharp(croppedBuffer).metadata()

    if (!croppedMeta.width || !croppedMeta.height) {
      return cropped.toDataURL().replace(/^data:image\/png;base64,/, '')
    }

    const resizedGesture = await sharp(gestureBuffer)
      .resize(croppedMeta.width, croppedMeta.height, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      })
      .png()
      .toBuffer()

    const composited = await sharp(croppedBuffer)
      .composite([{ input: resizedGesture, blend: 'over' }])
      .png()
      .toBuffer()

    return composited.toString('base64')
  } catch (err) {
    console.error('[capture] Compositing failed, returning raw screenshot:', err)
    return cropped.toPNG().toString('base64')
  }
}

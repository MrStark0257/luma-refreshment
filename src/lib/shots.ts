import { useEffect, useSyncExternalStore } from 'react'
import { hasWebGL } from './webgl'

/*
 * Product "photos": snapshots of the real 3D products, taken once by a
 * hidden studio canvas (three/ShotStudio) and reused by cards, quick view,
 * compare and the bag. No three.js in here, so cards stay light.
 */

const shots = new Map<string, string>() // id -> object URL
const queue: string[] = []
const checking = new Set<string>()

/** Bump when the 3D products change, so old photos are retaken. */
const VERSION = 'v2'
const CACHE = `luma-shots-${VERSION}`
const keyOf = (id: string) => `/__luma-shot/${VERSION}/${encodeURIComponent(id)}`
const hasCache = () => typeof caches !== 'undefined' && window.isSecureContext
const listeners = new Set<() => void>()
let enabled: boolean | null = null

const emit = () => listeners.forEach((l) => l())
const subscribe = (l: () => void) => {
  listeners.add(l)
  return () => listeners.delete(l)
}

export function shotsEnabled() {
  if (enabled === null) enabled = typeof window !== 'undefined' && hasWebGL()
  return enabled
}

/** Ask for a product's photo (no-op if taken or already queued). */
export function requestShot(id: string) {
  if (!shotsEnabled() || shots.has(id) || queue.includes(id) || checking.has(id)) return
  // photos taken on an earlier visit are kept in the browser's cache
  if (!hasCache() || id.startsWith('mix-')) {
    queue.push(id)
    emit()
    return
  }
  checking.add(id)
  caches
    .open(CACHE)
    .then((c) => c.match(keyOf(id)))
    .then((res) => (res ? res.blob() : null))
    .catch(() => null)
    .then((blob) => {
      checking.delete(id)
      if (blob) shots.set(id, URL.createObjectURL(blob))
      else queue.push(id)
      emit()
    })
}

/** Studio side: the next id to shoot, if any. */
export const nextShot = () => queue[0]
export const queueSize = () => queue.length

/** Studio side: store a finished photo. */
export function putShot(id: string, blob: Blob | null) {
  const i = queue.indexOf(id)
  if (i >= 0) queue.splice(i, 1)
  if (blob) {
    shots.set(id, URL.createObjectURL(blob))
    if (hasCache() && !id.startsWith('mix-')) {
      caches
        .open(CACHE)
        .then((c) => c.put(keyOf(id), new Response(blob, { headers: { 'content-type': blob.type } })))
        .catch(() => undefined)
    }
  }
  emit()
}

// drop photo caches from older versions
if (typeof caches !== 'undefined') {
  caches
    .keys()
    .then((keys) => keys.filter((k) => k.startsWith('luma-shots-') && k !== CACHE).forEach((k) => caches.delete(k)))
    .catch(() => undefined)
}

export const subscribeShots = subscribe

/** A product's photo URL once ready (requests it on first use). */
export function useShot(id: string, want = true) {
  const url = useSyncExternalStore(subscribe, () => shots.get(id))
  useEffect(() => {
    if (want) requestShot(id)
  }, [id, want])
  return url
}

/** True while there is something for the studio to shoot. */
export function useShotQueue() {
  return useSyncExternalStore(subscribe, () => queue.length)
}

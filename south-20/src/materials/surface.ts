import { DataTexture, LinearFilter, LinearMipmapLinearFilter, MeshStandardMaterial, RepeatWrapping,
  RGBAFormat, SRGBColorSpace, type MeshStandardMaterialParameters } from 'three'
import room from '../data/room.json'

type Finish = 'paint' | 'concrete' | 'tile' | 'wood'

export function makeSurface(finish: Finish, appearance: MeshStandardMaterialParameters) {
  const { resolution } = room.finishes
  const { repeat, grain, tone, joint } = room.finishes[finish]
  const pixels = new Uint8Array(resolution * resolution * 4)
  for (let y = 0; y < resolution; y += 1) {
    for (let x = 0; x < resolution; x += 1) {
      const u = x / resolution
      const v = y / resolution
      const jointEdge = Math.min(u, v, 1 - u, 1 - v)
      const ripple = Math.sin(u * Math.PI * 6 + Math.cos(v * Math.PI * 8)) * Math.cos(v * Math.PI * 10)
      const fleck = ((Math.imul(x + 1, 73856093) ^ Math.imul(y + 1, 19349663)) >>> 9) % 251 / 250 - 0.5
      const streak = finish === 'wood' ? Math.sin(v * Math.PI * 22 + Math.sin(u * Math.PI * 2)) * 0.5 : 0
      const shade = jointEdge < joint ? 0.68 : tone + grain * (streak + ripple * 0.26 + fleck * 0.42)
      const luminance = Math.round(Math.min(1, shade) * 255)
      const at = (y * resolution + x) * 4
      pixels.set([luminance, luminance, luminance, 255], at)
    }
  }
  const texture = new DataTexture(pixels, resolution, resolution, RGBAFormat)
  texture.colorSpace = SRGBColorSpace
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.minFilter = LinearMipmapLinearFilter
  texture.magFilter = LinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  const material = new MeshStandardMaterial({ ...appearance, map: texture })
  material.userData.surfaceRepeat = repeat
  return material
}

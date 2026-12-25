"use client"
import { OpeningPiece } from "../transitions/opening-clock"
import { useGLTF } from "@react-three/drei"
import { Suspense, useMemo } from "react"
import { Box3, type Euler, type Material, type Mesh, MeshMatcapMaterial, MeshStandardMaterial, type Quaternion, Vector3 } from "three"
import { studioLight } from "./studio-light"

export type ModelProps = {
  /** The 3D model, a GLB file of the game's Sanity project (a model is art: it never lives in code) */
  url: string
  /** The box the model fills, in world units (width along x, height, depth along z): the model is stretched to it, its foot on y = 0 of its frame, centred in x and z */
  size: readonly [number, number, number]
  position?: readonly [number, number, number]
  quaternion?: Quaternion
  rotation?: Euler
  /** Whether the model casts and receives the table's shadows: off by default, like every piece lying on the table */
  shadow?: boolean
  /** A colour that replaces the model's own, for a model that the table's colour swallows (a black stand on a dark table) */
  color?: string
  /** The model carries its own light (`studioLight`), like the crown and the pieces, for a table with no light in its scene: its own picture and colours, softly lit from the top left */
  ownLight?: boolean
}

/** The model itself, once its file is loaded: a copy of its scene, so that the same file drawn twice is two objects, fitted to `size` */
function Fitted({ url, size, shadow = false, color, ownLight = false }: Pick<ModelProps, "url" | "size" | "shadow" | "color" | "ownLight">) {
  const { scene } = useGLTF(url)
  const { copy, scale, offset } = useMemo(() => {
    const copy = scene.clone(true)
    copy.traverse((node) => {
      const mesh = node as Mesh
      if (!mesh.isMesh) return
      mesh.castShadow = shadow
      mesh.receiveShadow = shadow
      if (ownLight) {
        const own = (material: Material) => {
          const { map = null, color: tint } = material as MeshStandardMaterial
          return new MeshMatcapMaterial({ matcap: studioLight(), map, color: color ?? tint })
        }
        mesh.material = Array.isArray(mesh.material) ? mesh.material.map(own) : own(mesh.material)
        return
      }
      if (!color) return
      // a plain material of that colour, matte enough to take the table's light: the file's own stays as it is for another model drawn from it
      const tinted = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]).map(() => new MeshStandardMaterial({ color, roughness: 0.55, metalness: 0 }))
      mesh.material = Array.isArray(mesh.material) ? tinted : tinted[0]!
    })
    const box = new Box3().setFromObject(copy)
    const extent = box.getSize(new Vector3())
    const scale = new Vector3(size[0] / (extent.x || 1), size[1] / (extent.y || 1), size[2] / (extent.z || 1))
    const centre = box.getCenter(new Vector3())
    const offset = new Vector3(-centre.x * scale.x, -box.min.y * scale.y, -centre.z * scale.z)
    return { copy, scale, offset }
  }, [scene, size, shadow, color, ownLight])
  return (
    <group position={offset} scale={scale}>
      <primitive object={copy} />
    </group>
  )
}

/**
 * A 3D model of the game's own (a card stand, a token, a figure) on the table: a GLB file of its Sanity project, stretched to the box `size` and standing on its foot. It loads on its own: until its file is there, nothing is drawn and the rest of the
 * table does not wait for it.
 */
export function Model({ url, size, position, quaternion, rotation, shadow, color, ownLight }: ModelProps) {
  // a model that stands on the table from the start comes out of the cloth at the opening, after the names (`OpeningPiece`)
  return (
    <OpeningPiece at={{ x: position?.[0] ?? 0, z: position?.[2] ?? 0 }}>
      <group position={position ? [...position] : undefined} quaternion={quaternion} rotation={rotation}>
        <Suspense fallback={null}>
          <Fitted url={url} size={size} shadow={shadow} color={color} ownLight={ownLight} />
        </Suspense>
      </group>
    </OpeningPiece>
  )
}

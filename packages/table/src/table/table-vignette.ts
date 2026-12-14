import type { Material, WebGLProgramParametersWithUniforms } from "three"

/** The vignette of a table: how dark it is at the corners of the window and where the darkening starts */
export type Vignette = {
  /** How dark the table is at the corners of the window, 0 to 1 (default 0.55) */
  strength?: number
  /** Where the darkening starts, as a share of the way from the middle of the window to its corners (default 0.45) */
  reach?: number
  /** `#rrggbb` it darkens toward (default black) */
  color?: string
}

/**
 * Darkens the table where the window shows it toward the window's edges, in an ellipse of the window's own shape: the same whatever the camera looks at, laid on the table's own material, so that the cards and everything that stands on the table keep
 * their light (the owner, 2026-12-14: the vignette is the table's, not a veil over the cards). Clear inside `reach`, then darker and darker, `strength` at the corners, with the curve of the screen vignette the platform drew before
 */
export function vignetteTable(material: Material, { strength = 0.55, reach = 0.45, color = "#000000" }: Vignette): void {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16) / 255)
  material.onBeforeCompile = (shader: WebGLProgramParametersWithUniforms) => {
    shader.uniforms.vignetteShape = { value: [strength, reach] }
    shader.uniforms.vignetteColor = { value: [r, g, b] }
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vVignetteClip;")
      .replace("#include <project_vertex>", "#include <project_vertex>\nvVignetteClip = gl_Position;")
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec4 vVignetteClip;\nuniform vec2 vignetteShape;\nuniform vec3 vignetteColor;")
      .replace(
        "#include <fog_fragment>",
        `#include <fog_fragment>
  vec2 vignetteAt = vVignetteClip.xy / vVignetteClip.w;
  float vignetteT = clamp((length(vignetteAt) / 1.41421356 - vignetteShape.y) / (1.0 - vignetteShape.y), 0.0, 1.0);
  gl_FragColor.rgb = mix(gl_FragColor.rgb, vignetteColor, vignetteShape.x * pow(vignetteT, 1.3));`,
      )
  }
  material.customProgramCacheKey = () => `vignette-${strength}-${reach}-${color}`
  material.needsUpdate = true
}

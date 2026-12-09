import { Filter, GlProgram } from 'pixi.js';
import { FILTER_VERTEX } from './filterVertex';

/**
 * Custom GLSL vertical motion blur for spinning reels: averages `TAPS` samples along Y over
 * `uStrength` pixels. Strength follows reel speed, and the filter is disabled when the reel is
 * slow — a filter costs an extra render pass, so it only exists while it is visible.
 */
const TAPS = 15;
export const MOTION_BLUR_FRAGMENT = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform highp vec4 uInputSize; // must match the vertex stage's precision or linking fails
uniform float uStrength;

void main(void) {
  vec4 sum = vec4(0.0);
  float step = uStrength * uInputSize.w / float(${TAPS - 1});
  for (int i = 0; i < ${TAPS}; i++) {
    float o = (float(i) - float(${TAPS - 1}) * 0.5) * step;
    sum += texture(uTexture, vTextureCoord + vec2(0.0, o));
  }
  finalColor = sum / float(${TAPS});
}
`;

export class MotionBlurFilter extends Filter {
  public constructor() {
    super({
      glProgram: GlProgram.from({
        vertex: FILTER_VERTEX,
        fragment: MOTION_BLUR_FRAGMENT,
        name: 'motion-blur-filter',
      }),
      resources: { blurUniforms: { uStrength: { value: 0, type: 'f32' } } },
    });
  }

  /** Blur length in pixels. */
  public get strength(): number {
    return (this.resources.blurUniforms.uniforms as { uStrength: number }).uStrength;
  }
  public set strength(v: number) {
    (this.resources.blurUniforms.uniforms as { uStrength: number }).uStrength = v;
    this.padding = Math.ceil(v / 2);
  }
}

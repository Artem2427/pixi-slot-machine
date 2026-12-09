import { Filter, GlProgram } from 'pixi.js';
import { FILTER_VERTEX } from './filterVertex';

/**
 * Custom GLSL filter for winning symbols: a soft outer **glow** (8-tap alpha dilation tinted with
 * `uGlowColor`) plus a diagonal **shine** band swept across the sprite by animating `uProgress`.
 *
 * Pixi textures use premultiplied alpha, so every colour added is scaled by the alpha it covers.
 * One filter instance is shared by all winning symbols: same uniforms, one shader compile.
 */
export const SHINE_FRAGMENT = /* glsl */ `
in vec2 vTextureCoord;
out vec4 finalColor;

uniform sampler2D uTexture;
uniform highp vec4 uInputSize; // must match the vertex stage's precision or linking fails
uniform highp vec4 uOutputFrame;

uniform float uProgress;
uniform float uGlow;
uniform float uRadius;
uniform vec3 uGlowColor;

void main(void) {
  vec4 color = texture(uTexture, vTextureCoord);

  // 0..1 across the filtered area, independent of texture padding.
  vec2 uv = vTextureCoord * uInputSize.xy / uOutputFrame.zw;

  // Diagonal shine band.
  float d = (uv.x + uv.y * 0.6) - uProgress * 2.2 + 0.3;
  float band = smoothstep(0.14, 0.0, abs(d));
  vec3 rgb = color.rgb + vec3(band * 0.75) * color.a;

  // Outer glow: average alpha of 8 neighbours at uRadius pixels.
  vec2 px = uInputSize.zw * uRadius;
  float a = 0.0;
  a += texture(uTexture, vTextureCoord + vec2( px.x, 0.0)).a;
  a += texture(uTexture, vTextureCoord + vec2(-px.x, 0.0)).a;
  a += texture(uTexture, vTextureCoord + vec2(0.0,  px.y)).a;
  a += texture(uTexture, vTextureCoord + vec2(0.0, -px.y)).a;
  a += texture(uTexture, vTextureCoord + px * 0.707).a;
  a += texture(uTexture, vTextureCoord - px * 0.707).a;
  a += texture(uTexture, vTextureCoord + vec2(px.x, -px.y) * 0.707).a;
  a += texture(uTexture, vTextureCoord + vec2(-px.x, px.y) * 0.707).a;
  a /= 8.0;
  float glowA = max(a - color.a, 0.0) * uGlow;

  finalColor = vec4(rgb + uGlowColor * glowA, color.a + glowA * (1.0 - color.a));
}
`;

export interface ShineFilterOptions {
  readonly glowColor?: number;
  readonly radius?: number;
}

export class ShineFilter extends Filter {
  public constructor(options: ShineFilterOptions = {}) {
    const radius = options.radius ?? 10;
    const c = options.glowColor ?? 0xffd34d;
    super({
      glProgram: GlProgram.from({ vertex: FILTER_VERTEX, fragment: SHINE_FRAGMENT, name: 'shine-filter' }),
      resources: {
        shineUniforms: {
          uProgress: { value: 0, type: 'f32' },
          uGlow: { value: 1, type: 'f32' },
          uRadius: { value: radius, type: 'f32' },
          uGlowColor: {
            value: new Float32Array([((c >> 16) & 255) / 255, ((c >> 8) & 255) / 255, (c & 255) / 255]),
            type: 'vec3<f32>',
          },
        },
      },
      padding: radius + 2,
    });
  }

  private get u(): { uProgress: number; uGlow: number } {
    return this.resources.shineUniforms.uniforms as { uProgress: number; uGlow: number };
  }

  /** 0 → band left of the sprite, 1 → band past the right edge. */
  public get progress(): number {
    return this.u.uProgress;
  }
  public set progress(v: number) {
    this.u.uProgress = v;
  }

  public get glow(): number {
    return this.u.uGlow;
  }
  public set glow(v: number) {
    this.u.uGlow = v;
  }
}

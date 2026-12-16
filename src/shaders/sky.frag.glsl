uniform vec3 uTop;
uniform vec3 uHorizon;
uniform vec3 uSunColor;
uniform vec3 uSunDirection;
uniform float uNight;

varying vec3 vDirection;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453);
}

void main() {
  vec3 d = normalize(vDirection);
  float height = clamp(d.y * 1.5, 0.0, 1.0);
  vec3 color = mix(uHorizon, uTop, pow(height, 0.62));

  float facing = dot(d, uSunDirection);
  // By day the disc is large and flat, like a block print. At night it shrinks into a moon.
  float edge = mix(0.9925, 0.9978, uNight);
  float disc = smoothstep(edge, edge + mix(0.00035, 0.0001, uNight), facing);
  float glow = pow(max(facing, 0.0), mix(26.0, 60.0, uNight)) * mix(0.4, 0.3, uNight);
  vec3 discColor = mix(vec3(1.0, 0.72, 0.16), vec3(1.0, 0.95, 0.86), uNight);

  color = mix(color, uSunColor, glow);
  color = mix(color, discColor, disc);
  // A little noise hides banding in the long gradient.
  color += (hash(gl_FragCoord.xy) - 0.5) / 180.0;
  gl_FragColor = vec4(color, 1.0);
}

// Leheriya: the diagonal wave tie-dye of Rajasthan. The same wave decides where the cloth dissolves.
uniform vec3 uColors[3];
uniform float uOpen;
uniform float uTime;
varying vec2 vUv;

float hash(vec2 p) {
  return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
}

void main() {
  vec2 p = vUv * vec2(5.6, 7.0);
  float zigzag = abs(fract(p.x * 0.36) - 0.5) * 2.3;
  float wave = p.y * 0.8 + zigzag + sin(p.y * 0.8 + uTime * 0.4) * 0.06;
  float stripe = fract(wave * 0.62);

  vec3 color = uColors[0];
  color = mix(color, uColors[1], step(0.4, stripe));
  color = mix(color, uColors[2], step(0.72, stripe) * step(stripe, 0.8) + step(0.9, stripe) * step(stripe, 0.94));
  color *= 0.94 + 0.08 * sin(vUv.x * 22.0 + uTime);

  float fromMiddle = length((vUv - vec2(0.5, 0.36)) * vec2(1.35, 1.0));
  float threshold = fromMiddle * 0.72 + (zigzag * 0.5 + fract(wave * 0.31)) * 0.2 + hash(floor(p * 26.0)) * 0.1;
  float edge = threshold - uOpen * 1.35;
  if (edge < 0.0) discard;
  color = mix(vec3(1.0, 0.76, 0.24), color, smoothstep(0.0, 0.045, edge));
  gl_FragColor = vec4(color, 1.0);
}

precision highp float;

uniform vec3 uFog;

in vec3 vColor;
in float vFog;
out vec4 outColor;

void main() {
  vec2 p = gl_PointCoord * 2.0 - 1.0;
  float r = dot(p, p);
  if (r > 1.0) discard;
  // Shade each grain as a tiny ball lit from the upper right, where the palace sun is.
  float light = 0.92 + 0.2 * (p.x * 0.5 - p.y * 0.85) - 0.16 * r;
  outColor = vec4(mix(vColor * light, uFog, vFog), 1.0);
}

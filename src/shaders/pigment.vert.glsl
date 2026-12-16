precision highp float;
precision highp int;

// One texture holds every shape, stacked in blocks of rows. xyz is position, w is packed sRGB.
uniform highp sampler2D uShapes;
uniform int uColumns;
uniform int uRows;
uniform int uFrom;
uniform int uTo;
uniform mat4 uFromMatrix;
uniform mat4 uToMatrix;
uniform mat4 viewMatrix;
uniform mat4 projectionMatrix;

uniform float uProgress;
uniform float uTime;
uniform vec2 uPointSize;
uniform float uMinSize;
// Share of grains that stay visible once a room's solid object has formed.
uniform vec2 uRest;
uniform vec4 uTrail;
uniform float uStir;
uniform float uAspect;
uniform vec2 uFogRange;

const float DUST = 0.004;

in float position;

out vec3 vColor;
out float vFog;

vec4 grain(int shape, int index) {
  return texelFetch(uShapes, ivec2(index % uColumns, shape * uRows + index / uColumns), 0);
}

vec3 unpack(float packed) {
  float r = floor(packed / 65536.0);
  float g = floor((packed - r * 65536.0) / 256.0);
  return vec3(r, g, packed - r * 65536.0 - g * 256.0) / 255.0;
}

// Cheap swirling flow. Not true curl noise, but it never bunches the grains up.
vec3 flow(vec3 p) {
  return vec3(
    sin(p.y * 1.7 + uTime * 0.7) + cos(p.z * 1.3 - uTime * 0.4),
    sin(p.z * 1.9 + uTime * 0.5) + cos(p.x * 1.1 + uTime * 0.6),
    sin(p.x * 1.5 - uTime * 0.6) + cos(p.y * 1.2 + uTime * 0.3)
  );
}

float toSegment(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / max(dot(ab, ab), 1e-5), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  int index = gl_VertexID;
  float seed = position;
  vec4 a = grain(uFrom, index);
  vec4 b = grain(uTo, index);

  // Grains leave one after another, so the shape streams away instead of sliding.
  float lag = seed * 0.36 + 0.05 * (1.0 + sin(a.x * 2.0 + a.y * 3.0));
  float t = smoothstep(0.0, 1.0, clamp((uProgress - lag * 0.8) / 0.62, 0.0, 1.0));
  float air = sin(3.14159 * t);

  vec3 from = (uFromMatrix * vec4(a.xyz, 1.0)).xyz;
  vec3 to = (uToMatrix * vec4(b.xyz, 1.0)).xyz;
  vec3 world = mix(from, to, t);
  world += flow(world * 0.35 + seed * 2.0) * air * (0.5 + seed * 0.9);
  world.y += air * (0.8 + seed * 1.2);

  // A few grains never land. They drift around the finished object.
  float rest = mix(uRest.x, uRest.y, smoothstep(0.5, 1.0, uProgress));
  // They keep to a halo around it, so they never cover what the object shows.
  float drifter = step(seed, DUST) * (1.0 - air) * step(rest, 0.5);
  vec3 heart = mix(uFromMatrix[3].xyz, uToMatrix[3].xyz, step(0.5, uProgress));
  vec3 toEye = vec3(viewMatrix[0][2], viewMatrix[1][2], viewMatrix[2][2]);
  vec3 outward = world - heart;
  outward -= toEye * dot(outward, toEye);
  world += (normalize(outward + 1e-4) * 1.7 + flow(world * 0.8 + seed * 900.0) * 0.25) * drifter;

  vec4 view = viewMatrix * vec4(world, 1.0);
  vec4 clip = projectionMatrix * view;

  // The pointer pushes pigment off whatever it sits on. Two lagging points make a short trail.
  vec2 ndc = clip.xy / clip.w;
  vec2 screen = vec2(ndc.x * uAspect, ndc.y);
  vec2 trailA = vec2(uTrail.x * uAspect, uTrail.y);
  vec2 trailB = vec2(uTrail.z * uAspect, uTrail.w);
  float reach = toSegment(screen, trailA, trailB);
  float force = uStir * exp(-reach * reach * 55.0);
  vec2 away = screen - trailA;
  away = away / max(length(away), 1e-3) + flow(vec3(screen * 9.0, seed * 6.0)).xy * 0.6;
  view.xy += away * force * -view.z * 0.085 * (0.25 + seed);

  gl_Position = projectionMatrix * view;

  float present = mix(step(seed, rest), 1.0, smoothstep(0.02, 0.2, air));
  // Pigment also shows wherever the pointer has just dragged it off its shape.
  present = max(present, smoothstep(0.015, 0.08, force) * step(0.6, seed));
  float size = mix(uPointSize.x, uPointSize.y, t) * (0.65 + 0.7 * fract(seed * 47.0)) * (1.0 + air * 0.35);
  // Grains that pass close to the lens shrink away instead of filling the screen.
  float depth = max(-view.z, 0.01);
  gl_PointSize = max(size / depth * smoothstep(0.6, 5.0, depth), uMinSize) * present;
  if (present < 0.02) gl_Position = vec4(2.0, 2.0, 2.0, 1.0);

  vColor = mix(unpack(a.w), unpack(b.w), smoothstep(0.25, 0.75, t));
  // Loose grains catch the sun, so they read as dust in light and not as dirt.
  vColor = mix(vColor, vec3(1.0, 0.86, 0.5), drifter);
  vFog = smoothstep(uFogRange.x, uFogRange.y, -view.z);
}

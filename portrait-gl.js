// Coordinates are in pixels of abhijit-painted.webp, with Y pointing down.
// Each profile row gives the center and breadth of a horizontal head section.
const WIDTH = 900;
const HEIGHT = 1125;
const CAMERA = 1480;
const PROFILE = [
  [128, 452, 123], [176, 452, 169], [239, 452, 203],
  [319, 451, 226], [416, 451, 235], [506, 449, 224],
  [566, 447, 193], [621, 446, 173], [671, 449, 143],
  [717, 452, 113]
];

// The corners and upper/lower lid depths were traced on the painted source.
const EYES = [
  {corners: [315, 466, 388, 463], lids: [16.4, 7.7, -.20, -.06]},
  {corners: [463, 459, 540, 454], lids: [16.1, 9.5, .19, .14]}
];

const vertex = `
  attribute vec4 aProfile;
  attribute vec3 aNormal;
  uniform vec2 uTurn;
  varying mediump vec2 vPixel;
  varying mediump float vShade;

  vec3 turn(vec3 p) {
    float sx = sin(uTurn.x), cx = cos(uTurn.x);
    float sy = sin(uTurn.y), cy = cos(uTurn.y);
    p = vec3(cx * p.x + sx * p.z, p.y, -sx * p.x + cx * p.z);
    return vec3(p.x, cy * p.y + sy * p.z, -sy * p.y + cy * p.z);
  }

  void main() {
    vPixel = aProfile.xy;
    float depth = aProfile.z;
    float weight = aProfile.w;
    // Keep the painted proportions through projection, with a slight taper at the jaw.
    vec2 position = aProfile.xy - vec2(${WIDTH}.0, ${HEIGHT}.0) * .5;
    float taper = smoothstep(525.0, 632.0, aProfile.y) *
      (1.0 - smoothstep(683.0, 741.0, aProfile.y));
    position.x *= 1.0 - .043 * taper * weight;
    vec3 p = vec3(position * (1.0 - depth / ${CAMERA}.0), depth);
    vec3 pivot = vec3(2.0, -23.0, 3.0);
    p = mix(p, pivot + turn(p - pivot), weight);
    float w = 1.0 - p.z / ${CAMERA}.0;
    gl_Position = vec4(p.x * (2.0 / ${WIDTH}.0), p.y * (-2.0 / ${HEIGHT}.0), -p.z / ${CAMERA}.0, w);

    vec3 light = normalize(vec3(-.56, -.52, .78));
    vShade = 1.0 + .19 * weight * dot(turn(aNormal) - aNormal, light);
  }
`;

const fragment = `
  #ifdef GL_FRAGMENT_PRECISION_HIGH
  precision highp float;
  #else
  precision mediump float;
  #endif

  uniform sampler2D uPaint;
  uniform vec2 uLook;
  uniform vec4 uCorners;
  uniform vec4 uLids;
  varying mediump vec2 vPixel;
  varying mediump float vShade;

  vec2 lidEdges(float t) {
    float center = mix(uCorners.y, uCorners.w, t);
    float bow = sin(3.14159265 * t);
    vec2 contour = uLids.xy * bow * (1.0 + uLids.zw * (2.0 * t - 1.0));
    return center + vec2(-contour.x, contour.y);
  }

  void main() {
    vec2 size = vec2(${WIDTH}.0, ${HEIGHT}.0);
    vec2 sampleAt = vPixel;
    float coverage = 1.0;
    if (uCorners.z > 0.0) {
      float width = uCorners.z - uCorners.x;
      float t = (vPixel.x - uCorners.x) / width;
      if (t <= 0.0 || t >= 1.0) discard;
      vec2 edge = lidEdges(t);
      float distanceToLid = min(vPixel.y - edge.x, edge.y - vPixel.y);
      if (distanceToLid <= 0.0) discard;
      coverage = smoothstep(.75, 3.4, distanceToLid);
      coverage *= smoothstep(0.0, .12, t) * (1.0 - smoothstep(.88, 1.0, t));

      // The curved eye surface carries the painted iris and sclera together.
      // Keep each corner fixed and transport the texture between fixed lids.
      float bow = sin(3.14159265 * t);
      float fromT = clamp(t - uLook.x * bow / width, .005, .995);
      float v = (vPixel.y - edge.x) / (edge.y - edge.x);
      v = clamp(v - uLook.y * bow * sin(3.14159265 * v) / (edge.y - edge.x), .01, .99);
      vec2 fromEdges = lidEdges(fromT);
      sampleAt = vec2(mix(uCorners.x, uCorners.z, fromT), mix(fromEdges.x, fromEdges.y, v));
    }
    vec4 paint = texture2D(uPaint, sampleAt / size);
    float alpha = coverage * paint.a;
    if (alpha < .005) discard;
    gl_FragColor = vec4(paint.rgb * vShade * alpha, alpha);
  }
`;

function smoothstep(from, to, value) {
  const t = Math.max(0, Math.min(1, (value - from) / (to - from)));
  return t * t * (3 - 2 * t);
}

function profile(y) {
  for (let i = 1; i < PROFILE.length; i++) {
    const [bottom, bottomCenter, bottomWidth] = PROFILE[i];
    if (y > bottom) continue;
    const [top, topCenter, topWidth] = PROFILE[i - 1];
    const t = Math.max(0, (y - top) / (bottom - top));
    return [topCenter + t * (bottomCenter - topCenter), topWidth + t * (bottomWidth - topWidth)];
  }
  return PROFILE.at(-1).slice(1);
}

function headWeight(x, y) {
  const lateral = Math.abs(x - 449);
  const jaw = 706 - .0027 * lateral ** 2;
  return 1 - smoothstep(jaw - 4, jaw + 107 - 49 * smoothstep(83, 170, lateral), y);
}

function relief(x, y) {
  const [center, width] = profile(y);
  const section = (x - center) / width;
  const head = -71 + 171 * Math.sqrt(Math.max(.008, 1 - section ** 2));
  const torso = -35 + 59 * Math.exp(-(((x - 453) / 275) ** 2 + ((y - 845) / 310) ** 2));
  const feature = (cx, cy, sx, sy, depth) =>
    depth * Math.exp(-(((x - cx) / sx) ** 2 + ((y - cy) / sy) ** 2));

  const face = head
    + feature(424, 490, 27, 54, 26)  // Nose bridge
    + feature(425, 530, 26, 23, 44)  // Nose tip
    + feature(330, 505, 56, 37, 11) + feature(544, 498, 56, 37, 13)
    + feature(354, 454, 41, 19, -7) + feature(505, 449, 41, 19, -7)
    + feature(428, 596, 64, 25, 8) + feature(450, 663, 69, 30, 13)
    + feature(396, 234, 133, 99, 15);
  const weight = headWeight(x, y);
  return torso + (face - torso) * weight;
}

function createMesh() {
  const vertices = [];
  const indices = [];

  function patch(columns, rows, left, top, right, bottom, eye = null) {
    const start = indices.length;
    const first = vertices.length / 7;
    for (let row = 0; row <= rows; row++) {
      for (let column = 0; column <= columns; column++) {
        const u = column / columns;
        const v = row / rows;
        const x = left + u * (right - left);
        const y = top + v * (bottom - top);
        const depth = relief(x, y);
        const dx = (relief(x - 2, y) - relief(x + 2, y)) / 4;
        const dy = (relief(x, y - 2) - relief(x, y + 2)) / 4;
        const normal = Math.hypot(dx, dy, 1);
        const bulge = eye ? 2.7 + 3.4 * Math.sin(Math.PI * u) * Math.sin(Math.PI * v) : 0;
        vertices.push(x, y, depth + bulge, headWeight(x, y), dx / normal, dy / normal, 1 / normal);
        if (row === rows || column === columns) continue;
        const a = first + row * (columns + 1) + column;
        const b = a + columns + 1;
        indices.push(a, b, a + 1, a + 1, b, b + 1);
      }
    }
    return {start, count: indices.length - start, eye};
  }

  const patches = [patch(100, 125, 0, 0, WIDTH, HEIGHT)];
  for (const eye of EYES) {
    const [left, lY, right, rY] = eye.corners;
    patches.push(patch(22, 12, left, Math.min(lY, rY) - 20, right, Math.max(lY, rY) + 13, eye));
  }
  return {vertices: new Float32Array(vertices), indices: new Uint16Array(indices), patches};
}

function compile(gl, type, source) {
  const shader = gl.createShader(type);
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;

  const message = gl.getShaderInfoLog(shader);
  gl.deleteShader(shader);
  throw new Error(message);
}

function createProgram(gl) {
  const vert = compile(gl, gl.VERTEX_SHADER, vertex);
  let frag;
  let program;
  try {
    frag = compile(gl, gl.FRAGMENT_SHADER, fragment);
    program = gl.createProgram();
    gl.attachShader(program, vert);
    gl.attachShader(program, frag);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      throw new Error(gl.getProgramInfoLog(program));
    }
    return program;
  } catch (error) {
    if (program) gl.deleteProgram(program);
    throw error;
  } finally {
    gl.deleteShader(vert);
    if (frag) gl.deleteShader(frag);
  }
}

const noEye = [0, 0, 0, 0];

export function createPortraitRenderer(canvas, image) {
  const gl = canvas.getContext('webgl', {alpha: true, antialias: false, powerPreference: 'low-power'});
  if (!gl || gl.isContextLost()) return null;

  const program = createProgram(gl);
  const geometry = createMesh();
  const vertexBuffer = gl.createBuffer();
  const indexBuffer = gl.createBuffer();
  const paint = gl.createTexture();

  gl.useProgram(program);
  gl.bindBuffer(gl.ARRAY_BUFFER, vertexBuffer);
  gl.bufferData(gl.ARRAY_BUFFER, geometry.vertices, gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, indexBuffer);
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, geometry.indices, gl.STATIC_DRAW);
  for (const [name, size, offset] of [['aProfile', 4, 0], ['aNormal', 3, 16]]) {
    const index = gl.getAttribLocation(program, name);
    gl.enableVertexAttribArray(index);
    gl.vertexAttribPointer(index, size, gl.FLOAT, false, 28, offset);
  }

  gl.bindTexture(gl.TEXTURE_2D, paint);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, image);

  gl.enable(gl.DEPTH_TEST);
  gl.depthFunc(gl.LEQUAL);
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const turn = gl.getUniformLocation(program, 'uTurn');
  const look = gl.getUniformLocation(program, 'uLook');
  const corners = gl.getUniformLocation(program, 'uCorners');
  const lids = gl.getUniformLocation(program, 'uLids');
  gl.uniform1i(gl.getUniformLocation(program, 'uPaint'), 0);
  if (gl.getError() !== gl.NO_ERROR) {
    gl.deleteTexture(paint);
    gl.deleteBuffer(vertexBuffer);
    gl.deleteBuffer(indexBuffer);
    gl.deleteProgram(program);
    throw new Error('Could not upload the portrait texture or mesh.');
  }

  return {
    draw(yaw, pitch, eyeX, eyeY) {
      if (gl.isContextLost()) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, 1.75);
      const width = Math.round(canvas.clientWidth * dpr);
      const height = Math.round(canvas.clientHeight * dpr);
      if (!width || !height) return false;
      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }
      gl.viewport(0, 0, width, height);
      gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniform2f(turn, yaw, pitch);
      gl.uniform2f(look, eyeX, eyeY);
      for (const patch of geometry.patches) {
        gl.uniform4fv(corners, patch.eye?.corners || noEye);
        if (patch.eye) gl.uniform4fv(lids, patch.eye.lids);
        gl.drawElements(gl.TRIANGLES, patch.count, gl.UNSIGNED_SHORT, patch.start * 2);
      }
      return !gl.isContextLost();
    }
  };
}

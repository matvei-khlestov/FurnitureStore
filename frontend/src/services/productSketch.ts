import type { ProductColor, ProductMaterial } from '../types/product.types';

export interface ProductFinish {
  color?: Pick<ProductColor, 'id' | 'hexCode'>;
  material?: Pick<ProductMaterial, 'id' | 'name'>;
}

const TEXTURES = new Map<string, [width: number, height: number, content: string]>([
  [
    'Велюр',
    [
      8,
      8,
      '<path d="M.5 1l.4 1m2.7 .2 .3 1.4M1 6l.3 -1M5 6l-.2 1.2M6.5 1l.6 1.4M7 4v1" stroke="#fff" opacity=".11"/><path d="M4 1l.2 1.5M2 3l.3 1.8M6 4l.3 1.3M3 6v1.5" stroke="#201614" opacity=".1"/>',
    ],
  ],
  [
    'Рогожка',
    [
      6,
      6,
      '<path d="M0 1h6M0 4h6M1 0v6m3 0V0" stroke="#291d14" stroke-width=".8" opacity=".20"/><path d="M0 2h3m0 3h3M2 3v3m3 -6v3" stroke="#fff" opacity=".28"/>',
    ],
  ],
  [
    'Букле',
    [
      9,
      8,
      '<path d="M0 2a2 2 0 1 0 4 0a2 2 0 1 0 -4 0M4 6a2 2 0 1 0 4 0a2 2 0 1 0 -4 0" fill="#fff" fill-opacity=".09" stroke="#271508" stroke-opacity=".2"/><path d="M1 2q1 -2 2 0m2 4q1 -2 2 0" stroke="#fff" opacity=".47"/>',
    ],
  ],
  [
    'Дуб',
    [
      86,
      24,
      '<path d="M0 3Q35 -1 86 3M0 9C20 9 23 3 48 7S64 10 86 9M0 16Q32 21 86 16M0 22L86 22M21 12q14 -6 33 0q-17 5 -33 0Z" stroke="#392415" opacity=".23"/><path d="M0 5Q31 1 86 5M0 17Q32 23 86 17" stroke="#fff" opacity=".19"/>',
    ],
  ],
  [
    'Ясень',
    [
      67,
      16,
      '<path d="M0 2Q32 5 67 2M0 7Q28 9 67 7M0 12C24 7 39 15 67 12M0 15H67" stroke="#301c10" stroke-width=".85" opacity=".22"/><path d="M0 5Q36 8 67 5M0 13Q36 16 67 13" stroke="#fff" stroke-width="1.25" opacity=".2"/>',
    ],
  ],
  ['МДФ', [4, 4, '<path d="M1 1h.6m1 2h.6" stroke="#fff" opacity=".08"/>']],
]);

function texture(material: string, scale: number) {
  const pattern = TEXTURES.get(material);
  if (!pattern) return '';
  const [width, height, content] = pattern;
  return `<pattern id="finishTexture" width="${width}" height="${height}" patternUnits="userSpaceOnUse" patternTransform="scale(${scale})">${content}</pattern>`;
}

function lighting(color: string, material: string, surfaces: Set<string>) {
  const soft = material === 'Велюр';
  const matte = material === 'МДФ';
  const tone = (amount: number) => {
    const strength = Math.abs(amount) * (matte ? 0.65 : soft ? 1.15 : 1);
    const channels = [1, 3, 5].map((index) => {
      const channel = parseInt(color.slice(index, index + 2), 16);
      return Math.round(channel + ((amount > 0 ? 255 : 0) - channel) * strength);
    });
    return 'rgb(' + channels.join(',') + ')';
  };
  function gradient(id: string, x: number, y: number, stops: number[]) {
    if (!surfaces.has(id)) return '';
    return `<linearGradient id="finish-${id}" x2="${x}" y2="${y}">${stops.map((n, i) => `<stop offset="${i / (stops.length - 1)}" stop-color="${n === 0 ? color : tone(n)}"/>`).join('')}</linearGradient>`;
  }
  return [
    gradient('face', 0.09, 1, [0.42, 0.09, 0, -0.09, -0.34]),
    gradient('roll', 1, 0.08, [-0.28, 0.24, 0, -0.05, -0.27]),
    gradient('seat', 0.12, 1, [-0.24, 0, 0.13, 0.06, -0.32]),
    gradient('edge', 0.08, 1, [-0.13, -0.19, -0.4]),
    gradient('panel', 1, 0.08, [-0.26, 0.14, 0, -0.05, -0.23]),
    gradient('top', 0.1, 1, [0.35, 0.17, 0]),
  ].join('');
}

function prepareSketch(source: string) {
  const doc = new DOMParser().parseFromString(source, 'image/svg+xml');
  const svg = doc.documentElement;
  if (svg.localName !== 'svg') throw new Error('Некорректный эскиз изделия.');
  const scale = svg.getAttribute('width') === '760' ? 2 : 1;
  const defaultColor = svg.getAttribute('data-color');
  const defaultMaterial = svg.getAttribute('data-material');
  // Only marked surfaces get a new finish. The texture follows their exact contours.
  const surfaces = new Set<string>();
  for (const surface of svg.querySelectorAll('[data-surface]')) {
    const kind = surface.getAttribute('data-surface');
    if (!kind) continue;
    surfaces.add(kind);
    const overlay = surface.cloneNode(false);
    if (!(overlay instanceof Element)) continue;
    overlay.removeAttribute('stroke');
    overlay.removeAttribute('data-surface');
    overlay.setAttribute('fill', 'url(#finishTexture) none');
    surface.setAttribute('fill', 'url(#finish-' + kind + ')');
    surface.after(overlay);
  }
  const template = new XMLSerializer().serializeToString(svg);
  return ({ color, material }: ProductFinish) => {
    const hex = color?.hexCode ?? defaultColor;
    const name = material?.name ?? defaultMaterial ?? '';
    if (!hex || !/^#[\da-f]{6}$/i.test(hex))
      return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(source);
    const defs = lighting(hex, name, surfaces) + texture(name, scale);
    return (
      'data:image/svg+xml;charset=utf-8,' +
      encodeURIComponent(template.replace('<defs>', '<defs>' + defs))
    );
  };
}

type Sketch = ReturnType<typeof prepareSketch>;

// Share an in-flight download between the thumbnail and the large image.
// Store only the base drawing, never a separate asset per color and material.
const sketches = new Map<string, Sketch | Promise<Sketch>>();

export function cachedSketch(url: string) {
  const entry = sketches.get(url);
  return typeof entry === 'function' ? entry : undefined;
}

export async function loadSketch(url: string) {
  const existing = sketches.get(url);
  if (existing) return existing;
  const pending = fetch(url).then(async (response) => {
    if (!response.ok) throw new Error('Не удалось загрузить эскиз изделия.');
    return prepareSketch(await response.text());
  });
  sketches.set(url, pending);
  try {
    const sketch = await pending;
    sketches.set(url, sketch);
    return sketch;
  } catch (error) {
    sketches.delete(url);
    throw error;
  }
}

function liquidGlassNavigation(scope = document) {
  // What the menus and the link highlight listen to, so destroy() can remove it all.
  const events = new AbortController();
  const observers = [];

  /* -------------------------------------------------------------------------- */
  /* The material                                                               */
  /* -------------------------------------------------------------------------- */

  // The dark material and light ink live in the CSS. Here: sample the photo
  // behind each surface on a 5 × 3 grid, adapt density and saturation, and
  // adjust density using a sampled contrast estimate. Without WebGL, the rim
  // uses a displacement map per surface (red = sideways bend, green = vertical
  // bend, 128 = none), split
  // into three colour passes inside an SVG filter that goes last in
  // backdrop-filter (Chromium only).

  // How strongly the rim bends the photo, in the WebGL renderer and in the SVG
  // lens (0 is flat glass).
  const BEND = 2.64;

  const SVG_NS = "http://www.w3.org/2000/svg";
  const PIECES = ["top", "bottom", "left", "right", "tl", "tr", "bl", "br"];
  let filterCount = 0;

  /* -------------------------------------------------------------------------- */
  /* Material numbers (mirror the CSS tokens, used by the contrast check)       */
  /* -------------------------------------------------------------------------- */

  const MATERIAL = { tint: [20, 20, 24], thin: 0.16, dense: 0.38, brightness: 0.8 };
  const INK_ALPHA = 0.94; // white 94%, plus-lighter

  const clamp = (value, min = 0, max = 1) => Math.min(max, Math.max(min, value));
  const smoothstep = (from, to, value) => {
    if (to <= from) return value >= to ? 1 : 0;
    const t = clamp((value - from) / (to - from));
    return t * t * (3 - 2 * t);
  };
  const half = (value) => Math.round(value * 2) / 2;

  /* -------------------------------------------------------------------------- */
  /* Support                                                                     */
  /* -------------------------------------------------------------------------- */

  // Only Chromium draws url() in backdrop-filter. Firefox parses it and draws
  // nothing, so it keeps the CSS-only glass like every other engine.
  function lensSupported() {
    if (typeof CSS === "undefined" || !CSS.supports?.("backdrop-filter", "url(#a)")) return false;
    const brands = navigator.userAgentData?.brands;
    if (brands?.length) return brands.some(({ brand }) => /chrom/i.test(brand));
    const agent = navigator.userAgent;
    return /Chrome\/\d/.test(agent) && !/Firefox|FxiOS/.test(agent);
  }

  /* -------------------------------------------------------------------------- */
  /* Shape                                                                       */
  /* -------------------------------------------------------------------------- */

  // corner-shape: superellipse(K) draws x^n + y^n = 1 with n = 2^K inside the
  // border-radius box. round = 1, squircle = 2, bevel = 0, square = infinity.
  function cornerExponent(style) {
    const raw = (
      style.getPropertyValue("corner-top-left-shape") ||
      style.getPropertyValue("corner-shape") ||
      "round"
    ).trim();
    const value = /^(superellipse\([^)]*\)|[a-z-]+)/i.exec(raw)?.[1]?.toLowerCase() || "round";
    let k = 1;
    const match = /superellipse\(\s*([^)\s]+)\s*\)/.exec(value);
    if (match) k = match[1] === "infinity" ? 6 : match[1] === "-infinity" ? -6 : Number.parseFloat(match[1]);
    else if (value === "squircle") k = 2;
    else if (value === "bevel") k = 0;
    else if (value === "square") k = 6;
    // Concave corners (scoop, notch) are not a slab; draw them as round.
    if (!Number.isFinite(k) || k < 0) k = 1;
    return Math.min(64, 2 ** k);
  }

  function cornerRadius(style, width, height) {
    const first = style.borderTopLeftRadius.split(" ")[0] || "0";
    const value = first.endsWith("%")
      ? (Number.parseFloat(first) / 100) * Math.min(width, height)
      : Number.parseFloat(first) || 0;
    return Math.max(0, Math.min(value, width / 2, height / 2));
  }

  function rimWidth(width, height) {
    return Math.max(4, Math.min(44, Math.min(width, height) / 3.5));
  }

  // Where a surface's glass is, when that is not its box: an open liquid menu
  // keeps a larger box and draws its glass inside it.
  const areas = new WeakMap();

  function setGlassArea(surface, area) {
    if (area) areas.set(surface, area);
    else areas.delete(surface);
  }

  function glassArea(surface) {
    return areas.get(surface)?.() ?? surface.getBoundingClientRect();
  }

  // Quarter superellipse of the top-left corner, from the top tangent point
  // (radius, 0) to the left one (0, radius).
  function cornerCurve(radius, n, steps = 128) {
    const points = [];
    for (let i = 0; i <= steps; i += 1) {
      const angle = (i / steps) * (Math.PI / 2);
      const u = Math.cos(angle) ** (2 / n);
      const v = Math.sin(angle) ** (2 / n);
      points.push([radius - radius * u, radius - radius * v]);
    }
    return points;
  }

  function insideCorner(x, y, radius, n) {
    if (x >= radius || y >= radius) return true;
    const u = (radius - x) / radius;
    const v = (radius - y) / radius;
    return u ** n + v ** n <= 1;
  }

  // Nearest point of the top-left corner's outline (top edge, left edge and the
  // corner curve) to (x, y), in corner-local coordinates.
  function nearestEdge(x, y, radius, curve) {
    let best = Infinity;
    let qx = 0;
    let qy = 0;
    const leftY = Math.max(y, radius);
    let distance = x * x + (y - leftY) ** 2;
    if (distance < best) [best, qx, qy] = [distance, 0, leftY];
    const topX = Math.max(x, radius);
    distance = (x - topX) ** 2 + y * y;
    if (distance < best) [best, qx, qy] = [distance, topX, 0];
    if (radius > 0 && x < radius + 1 && y < radius + 1) {
      for (let i = 0; i < curve.length - 1; i += 1) {
        const [ax, ay] = curve[i];
        const [bx, by] = curve[i + 1];
        const ex = bx - ax;
        const ey = by - ay;
        const length = ex * ex + ey * ey || 1;
        const t = clamp(((x - ax) * ex + (y - ay) * ey) / length);
        const px = ax + ex * t;
        const py = ay + ey * t;
        distance = (x - px) ** 2 + (y - py) ** 2;
        if (distance < best) [best, qx, qy] = [distance, px, py];
      }
    }
    const d = Math.sqrt(best);
    let nx = x - qx;
    let ny = y - qy;
    const length = Math.hypot(nx, ny);
    if (length > 1e-6) {
      nx /= length;
      ny /= length;
    } else {
      nx = Math.SQRT1_2;
      ny = Math.SQRT1_2;
    }
    return { d, nx, ny };
  }

  /* -------------------------------------------------------------------------- */
  /* Displacement maps                                                           */
  /* -------------------------------------------------------------------------- */

  const encode = (value) => Math.round(128 + 127 * clamp(value, -1, 1));

  function canvasUrl(width, height, paint) {
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const context = canvas.getContext("2d");
    const image = context.createImageData(width, height);
    paint(image.data);
    context.putImageData(image, 0, 0);
    return canvas.toDataURL("image/png");
  }

  function decodeUrl(url) {
    const image = new Image();
    image.src = url;
    return image.decode().catch(() => undefined);
  }

  // A thick slab: a point d from the edge looks inward by
  // 1.1 × rim × (1 - d / rim)^2.6, hard at the edge where the scene folds back
  // on itself, easing to nothing at the rim's inner edge. The middle stays flat.
  function slabProfile(rim) {
    const max = 1.1 * rim;
    return { max, at: (d) => (d >= rim ? 0 : max * (1 - d / rim) ** 2.6) };
  }

  const slabCache = new Map();

  // Built once per radius, rim width and corner shape, then reused: the four
  // corner tiles and four one-pixel edge strips are moved, never redrawn, when a
  // surface changes size.
  function slabTiles(radius, rim, n) {
    const key = `${radius}|${rim}|${n}`;
    if (slabCache.has(key)) return slabCache.get(key);

    const { max, at } = slabProfile(rim);
    const reach = Math.max(radius, rim);
    const size = Math.max(1, Math.ceil(reach));
    const band = Math.max(1, Math.ceil(rim));
    const curve = cornerCurve(radius, n);
    const dx = new Float32Array(size * size);
    const dy = new Float32Array(size * size);
    const turnFrom = Math.max(radius, 2) * 0.25;
    const turnTo = Math.max(radius, 2);

    for (let y = 0; y < size; y += 1) {
      for (let x = 0; x < size; x += 1) {
        const px = x + 0.5;
        const py = y + 0.5;
        if (!insideCorner(px, py, radius, n)) continue;
        const edge = nearestEdge(px, py, radius, curve);
        const magnitude = at(edge.d);
        if (magnitude <= 0) continue;
        let { nx, ny } = edge;
        // When the rim is wider than the corner, the two straight edges meet in
        // a mitre inside the rim. Turn the bend smoothly around the corner there
        // instead of switching direction along the diagonal.
        if (radius < rim) {
          let vx = reach - px;
          let vy = reach - py;
          const length = Math.hypot(vx, vy) || 1;
          vx /= length;
          vy /= length;
          const w = smoothstep(turnFrom, turnTo, edge.d);
          nx = nx * (1 - w) + vx * w;
          ny = ny * (1 - w) + vy * w;
          const turned = Math.hypot(nx, ny) || 1;
          nx /= turned;
          ny /= turned;
        }
        dx[y * size + x] = nx * magnitude;
        dy[y * size + x] = ny * magnitude;
      }
    }

    const corner = (flipX, flipY) =>
      canvasUrl(size, size, (data) => {
        for (let y = 0; y < size; y += 1) {
          for (let x = 0; x < size; x += 1) {
            const sx = flipX ? size - 1 - x : x;
            const sy = flipY ? size - 1 - y : y;
            const source = sy * size + sx;
            const target = (y * size + x) * 4;
            data[target] = encode(((flipX ? -1 : 1) * dx[source]) / max);
            data[target + 1] = encode(((flipY ? -1 : 1) * dy[source]) / max);
            data[target + 2] = 128;
            data[target + 3] = 255;
          }
        }
      });

    const strip = (vertical, inward) =>
      canvasUrl(vertical ? 1 : band, vertical ? band : 1, (data) => {
        for (let i = 0; i < band; i += 1) {
          const d = inward > 0 ? i + 0.5 : band - i - 0.5;
          const value = encode((inward * at(d)) / max);
          const target = i * 4;
          data[target] = vertical ? 128 : value;
          data[target + 1] = vertical ? value : 128;
          data[target + 2] = 128;
          data[target + 3] = 255;
        }
      });

    const urls = {
      top: strip(true, 1),
      bottom: strip(true, -1),
      left: strip(false, 1),
      right: strip(false, -1),
      tl: corner(false, false),
      tr: corner(true, false),
      bl: corner(false, true),
      br: corner(true, true),
    };
    const tiles = {
      kind: "slab",
      size,
      band,
      max,
      urls,
      ready: Promise.all(Object.values(urls).map(decodeUrl)),
    };
    slabCache.set(key, tiles);
    return tiles;
  }

  /* -------------------------------------------------------------------------- */
  /* Lens filter                                                                 */
  /* -------------------------------------------------------------------------- */

  function svgNode(name, attributes = {}) {
    const node = document.createElementNS(SVG_NS, name);
    for (const [key, value] of Object.entries(attributes)) node.setAttribute(key, String(value));
    return node;
  }

  // Red bends 15% further and blue 15% less. Wide rims over busy backgrounds
  // turn the split into a haze, so it narrows as the rim widens.
  function splitFor(rim) {
    return 0.15 - 0.06 * smoothstep(20, 44, rim);
  }

  function createFilter(id) {
    const svg = svgNode("svg", { width: 0, height: 0, "aria-hidden": "true", focusable: "false" });
    svg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    const filter = svgNode("filter", { id, "color-interpolation-filters": "sRGB" });
    const flood = svgNode("feFlood", { "flood-color": "rgb(128, 128, 128)", "flood-opacity": 1, result: "flat" });
    const images = Object.fromEntries(
      PIECES.map((name) => [
        name,
        svgNode("feImage", { result: name, preserveAspectRatio: "none", x: 0, y: 0, width: 0, height: 0 }),
      ]),
    );
    const merge = svgNode("feMerge", { result: "map" });
    merge.append(svgNode("feMergeNode", { in: "flat" }));
    for (const name of PIECES) merge.append(svgNode("feMergeNode", { in: name }));

    const channels = [
      ["r", "1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0"],
      ["g", "0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0"],
      ["b", "0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0"],
    ];
    const shifts = {};
    const passes = channels.flatMap(([channel, values]) => {
      shifts[channel] = svgNode("feDisplacementMap", {
        in: "SourceGraphic",
        in2: "map",
        scale: 0,
        xChannelSelector: "R",
        yChannelSelector: "G",
        result: `shift-${channel}`,
      });
      const only = svgNode("feColorMatrix", {
        in: `shift-${channel}`,
        type: "matrix",
        values,
        result: `only-${channel}`,
      });
      return [shifts[channel], only];
    });
    const redGreen = svgNode("feBlend", { in: "only-r", in2: "only-g", mode: "screen", result: "rg" });
    const all = svgNode("feBlend", { in: "rg", in2: "only-b", mode: "screen" });

    filter.append(flood, ...Object.values(images), merge, ...passes, redGreen, all);
    svg.append(filter);
    return { svg, images, shifts };
  }

  function setPiece(image, href, x, y, width, height) {
    if (!href || width <= 0 || height <= 0) {
      image.setAttribute("width", 0);
      image.setAttribute("height", 0);
      return;
    }
    if (image.getAttribute("href") !== href) image.setAttribute("href", href);
    image.setAttribute("x", x);
    image.setAttribute("y", y);
    image.setAttribute("width", width);
    image.setAttribute("height", height);
  }

  /**
   * Bends the rim of one surface where there is no WebGL renderer. Returns a
   * controller, or null where the lens cannot be drawn (the CSS-only glass
   * stays).
   */
  function createLens(surface, { host = document.body } = {}) {
    if (!lensSupported()) return null;
    let id;
    do {
      id = `glass-lens-${++filterCount}`;
    } while (document.getElementById(id));
    const { svg, images, shifts } = createFilter(id);
    host.append(svg);

    let tiles = null;
    let key = "";
    let rim = 0;
    let width = 0;
    let height = 0;
    let fade = 1;
    let attached = false;
    let ticket = 0;

    function attach() {
      if (attached) return;
      attached = true;
      surface.style.setProperty("--glass-lens", `url(#${id})`);
      surface.toggleAttribute("data-glass-lensed", true);
    }

    function detach() {
      if (!attached) return;
      attached = false;
      surface.style.removeProperty("--glass-lens");
      surface.toggleAttribute("data-glass-lensed", false);
    }

    function place() {
      const { size, band, urls } = tiles;
      const middleX = width - 2 * size;
      const middleY = height - 2 * size;
      setPiece(images.top, urls.top, size, 0, middleX, band);
      setPiece(images.bottom, urls.bottom, size, height - band, middleX, band);
      setPiece(images.left, urls.left, 0, size, band, middleY);
      setPiece(images.right, urls.right, width - band, size, band, middleY);
      setPiece(images.tl, urls.tl, 0, 0, size, size);
      setPiece(images.tr, urls.tr, width - size, 0, size, size);
      setPiece(images.bl, urls.bl, 0, height - size, size, size);
      setPiece(images.br, urls.br, width - size, height - size, size, size);
    }

    // Fade brings the bend in or out as a menu settles; BEND scales its strength.
    function applyScale() {
      if (!tiles) return;
      const scale = 2 * tiles.max * fade * BEND;
      const split = splitFor(rim);
      shifts.r.setAttribute("scale", (scale * (1 + split)).toFixed(2));
      shifts.g.setAttribute("scale", scale.toFixed(2));
      shifts.b.setAttribute("scale", (scale * (1 - split)).toFixed(2));
    }

    async function update(nextWidth, nextHeight) {
      width = nextWidth;
      height = nextHeight;
      const style = getComputedStyle(surface);
      // No lens on surfaces under 32px, or on surfaces with their own
      // compositing layer, where Chrome can draw the map instead of the bend.
      if (
        Math.min(width, height) < 32 ||
        style.willChange !== "auto" ||
        surface.dataset.glassLens === "off"
      ) {
        ticket += 1;
        detach();
        return;
      }
      const radius = half(cornerRadius(style, width, height));
      const n = Math.round(cornerExponent(style) * 1000) / 1000;
      const nextRim = half(rimWidth(width, height));
      const nextKey = `${radius}|${nextRim}|${n}`;

      if (nextKey !== key) {
        const current = (ticket += 1);
        const nextTiles = slabTiles(radius, nextRim, n);
        // Wait for the map to decode before pointing the surface at the
        // filter, or Chrome draws the surface without its blur.
        await nextTiles.ready;
        if (current !== ticket) return;
        tiles = nextTiles;
        key = nextKey;
        rim = nextRim;
      }
      place();
      applyScale();
      if (!attached) {
        // Give the filter's own images two frames to pick up the decoded maps.
        const current = ticket;
        await new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        if (current !== ticket) return;
      }
      attach();
    }

    const observer = new ResizeObserver((entries) => {
      const entry = entries[entries.length - 1];
      const box = entry.borderBoxSize?.[0];
      const nextWidth = box ? box.inlineSize : surface.offsetWidth;
      const nextHeight = box ? box.blockSize : surface.offsetHeight;
      // The maps are only moved, so they follow at once.
      update(nextWidth, nextHeight);
    });
    observer.observe(surface, { box: "border-box" });

    return {
      id,
      setFade(value) {
        fade = value;
        applyScale();
      },
      refresh() {
        key = "";
        update(surface.offsetWidth, surface.offsetHeight);
      },
      destroy() {
        observer.disconnect();
        ticket += 1;
        detach();
        svg.remove();
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* Sampling what is behind                                                     */
  /* -------------------------------------------------------------------------- */

  const luma = ([r, g, b]) => (0.299 * r + 0.587 * g + 0.114 * b) / 255;

  // A full-bleed background image (object-fit: cover). It is drawn once into a
  // small canvas, then read at viewport coordinates. `source` is the decoded
  // pixels to read (a plain Image of the element's currentSrc avoids srcset
  // density scaling); the element gives the position on screen.
  function createImageSampler(image, { resolution = 0.25, source = image } = {}) {
    const canvas = document.createElement("canvas");
    const context = canvas.getContext("2d", { willReadFrequently: true });
    let pixels = null;
    let left = 0;
    let top = 0;
    let scale = resolution;

    function draw() {
      pixels = null;
      if (!source.complete || !source.naturalWidth) return false;
      const rect = image.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      const width = Math.max(1, Math.round(rect.width * resolution));
      const height = Math.max(1, Math.round(rect.height * resolution));
      const cover = Math.max(rect.width / source.naturalWidth, rect.height / source.naturalHeight);
      const sourceWidth = rect.width / cover;
      const sourceHeight = rect.height / cover;
      canvas.width = width;
      canvas.height = height;
      try {
        context.drawImage(
          source,
          (source.naturalWidth - sourceWidth) / 2,
          (source.naturalHeight - sourceHeight) / 2,
          sourceWidth,
          sourceHeight,
          0,
          0,
          width,
          height,
        );
        pixels = context.getImageData(0, 0, width, height).data;
      } catch {
        // A cross-origin image cannot be read.
        pixels = null;
        return false;
      }
      left = rect.left;
      top = rect.top;
      scale = width / rect.width;
      return true;
    }

    return {
      draw,
      refreshPosition() {
        const rect = image.getBoundingClientRect();
        left = rect.left;
        top = rect.top;
      },
      sample(x, y) {
        if (!pixels) return null;
        const px = clamp(Math.floor((x - left) * scale), 0, canvas.width - 1);
        const py = clamp(Math.floor((y - top) * scale), 0, canvas.height - 1);
        const i = (py * canvas.width + px) * 4;
        return [pixels[i], pixels[i + 1], pixels[i + 2]];
      },
    };
  }

  // 5 × 3 grid inside a rect, drop the two darkest and two brightest points,
  // average the rest. Texture is the brightest kept point minus the darkest.
  function readBehind(rect, sample, columns = 5, rows = 3) {
    const points = [];
    for (let row = 0; row < rows; row += 1) {
      for (let column = 0; column < columns; column += 1) {
        const colour = sample(
          rect.left + (rect.width * (column + 0.5)) / columns,
          rect.top + (rect.height * (row + 0.5)) / rows,
        );
        if (!colour) return null;
        points.push({ colour, l: luma(colour) });
      }
    }
    points.sort((a, b) => a.l - b.l);
    const drop = points.length >= 9 ? 2 : 0;
    const kept = drop ? points.slice(drop, -drop) : points;
    const mean = [0, 1, 2].map((c) => kept.reduce((sum, point) => sum + point.colour[c], 0) / kept.length);
    return {
      l: luma(mean),
      texture: kept[kept.length - 1].l - kept[0].l,
      chroma: (Math.max(...mean) - Math.min(...mean)) / 255,
      darkest: kept[0].colour,
      brightest: kept[kept.length - 1].colour,
    };
  }

  /* -------------------------------------------------------------------------- */
  /* Contrast                                                                    */
  /* -------------------------------------------------------------------------- */

  const linear = (c) => {
    const v = c / 255;
    return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  const luminance = ([r, g, b]) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);

  function tintAlpha(material, density, scale) {
    return Math.min(0.94, (material.thin + (material.dense - material.thin) * density) * scale);
  }

  // Contrast of the ink against the glass over one background colour.
  function inkContrast(colour, material, alpha, scale) {
    const lift = Math.min(1, scale);
    const brightness = 1 + (material.brightness - 1) * lift;
    const glass = colour.map((c, i) => alpha * material.tint[i] + (1 - alpha) * Math.min(255, c * brightness));
    const text = glass.map((c) => Math.min(255, c + INK_ALPHA * 255));
    const a = luminance(glass);
    const b = luminance(text);
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  }

  /* -------------------------------------------------------------------------- */
  /* Adaptation                                                                  */
  /* -------------------------------------------------------------------------- */

  /**
   * Adapts the dark glass's density and saturation to the photo behind it.
   * Neighbouring surfaces with the same data-glass-group share one decision.
   * Hidden groups keep their values until shown; moving menus wait until
   * their data-glass-hold attribute is removed.
   */
  function createAdapter(surfaces, { sampler, material = MATERIAL, target = 4.5, onDecide = null } = {}) {
    let source = sampler;
    let frame = 0;
    const groups = new Map();

    surfaces.forEach((surface, index) => {
      const id = surface.dataset.glassGroup || surface.dataset.glassId || `surface-${index}`;
      if (!groups.has(id)) groups.set(id, []);
      groups.get(id).push(surface);
    });

    const shows = (surface, rect) =>
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > 0 &&
      rect.right > 0 &&
      rect.top < window.innerHeight &&
      rect.left < window.innerWidth &&
      (surface.checkVisibility?.({ visibilityProperty: true }) ?? true);
    const held = (members) => members.some((surface) => surface.hasAttribute("data-glass-hold"));

    function decide(members) {
      const rects = members.map(glassArea);
      const shown = members.map((surface, index) => shows(surface, rects[index]));
      if (!shown.includes(true)) return;
      const reads = rects
        .filter((_, index) => shown[index])
        .map((rect) => (source ? readBehind(rect, source.sample) : null));

      // Keep a dense tint when the photo's pixels cannot be read.
      if (reads.some((read) => !read)) {
        for (const surface of members) {
          surface.style.setProperty("--glass-density", "1");
          surface.style.setProperty("--glass-keep", "1");
        }
        onDecide?.();
        return;
      }

      const l = reads.reduce((sum, read) => sum + read.l, 0) / reads.length;
      const texture = reads.reduce((sum, read) => sum + read.texture, 0) / reads.length;
      const chroma = reads.reduce((sum, read) => sum + read.chroma, 0) / reads.length;
      let density = clamp(0.55 * l + 0.7 * texture + 0.3 * chroma);
      const keep = Math.max(0.45, 1 - 0.75 * chroma);

      // Raise density toward the contrast target using the retained sample
      // points at tint scale 1, stopping at 1.8. This estimate does not
      // guarantee contrast across the rendered surface or custom tint values.
      const worst = reads.map((read) => read.brightest);
      const passes = (value) =>
        worst.every((colour) => inkContrast(colour, material, tintAlpha(material, value, 1), 1) >= target);
      while (density < 1.8 && !passes(density)) density = Math.min(1.8, density + 0.05);

      for (const surface of members) {
        surface.style.setProperty("--glass-density", density.toFixed(3));
        surface.style.setProperty("--glass-keep", keep.toFixed(3));
      }
      onDecide?.();
    }

    function adapt() {
      source?.refreshPosition?.();
      for (const members of groups.values()) if (!held(members)) decide(members);
    }

    function run() {
      frame = 0;
      adapt();
    }

    return {
      setSampler(next) {
        source = next;
      },
      adapt,
      // Coalesce scroll and resize bursts into one pass per frame.
      schedule() {
        if (!frame) frame = requestAnimationFrame(run);
      },
      // Apply the first sample immediately when a menu appears.
      decideFor(surface, { animate = true } = {}) {
        source?.refreshPosition?.();
        for (const members of groups.values()) {
          if (!members.includes(surface)) continue;
          if (animate) return decide(members);
          for (const member of members) member.toggleAttribute("data-glass-instant", true);
          decide(members);
          for (const member of members) {
            getComputedStyle(member).getPropertyValue("--glass-alpha");
            member.removeAttribute("data-glass-instant");
          }
          return;
        }
      },
      destroy() {
        cancelAnimationFrame(frame);
        frame = 0;
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* One call for a page of glass surfaces                                      */
  /* -------------------------------------------------------------------------- */

  /**
   * Sets up the material on every [data-glass] surface in scope: the rim lens
   * (drawn by the renderer, or the SVG lens without it), the adaptation and
   * the re-sampling triggers (size and scroll).
   *
   * renderer: ({ surfaces }) => a WebGL renderer or null. Where it returns one,
   * it draws every rim lens and edge, and no SVG lens is made.
   */
  function createLiquidGlass(scope = document, { renderer: createRenderer = null } = {}) {
    const surfaces = [...scope.querySelectorAll("[data-glass]")];
    const lenses = new Map();
    const renderer = createRenderer?.({ surfaces }) || null;
    const adapter = createAdapter(surfaces, { onDecide: () => renderer?.wake() });
    const listeners = new AbortController();
    const { signal } = listeners;
    let current = null;
    let readyFrame = 0;

    for (const surface of surfaces) {
      if (surface.dataset.glassLens === "off") continue;
      const controller = renderer ? renderer.lensFor(surface) : createLens(surface);
      if (controller) lenses.set(surface, controller);
    }
    // Sample again when the layout or a surface's position changes.
    const resizeObserver = new ResizeObserver(() => {
      adapter.schedule();
    });
    for (const surface of surfaces) resizeObserver.observe(surface);
    window.addEventListener(
      "resize",
      () => {
        current?.draw?.();
        adapter.schedule();
      },
      { signal },
    );
    window.addEventListener("scroll", () => adapter.schedule(), { passive: true, capture: true, signal });

    return {
      surfaces,
      adapter,
      renderer,
      lensFor: (surface) => lenses.get(surface) || null,
      setSampler(next) {
        current = next;
        adapter.setSampler(next);
      },
      ready() {
        adapter.adapt();
        renderer?.wake();
        cancelAnimationFrame(readyFrame);
        readyFrame = requestAnimationFrame(() => {
          readyFrame = 0;
          for (const surface of surfaces) surface.toggleAttribute("data-glass-ready", true);
        });
      },
      destroy() {
        listeners.abort();
        cancelAnimationFrame(readyFrame);
        readyFrame = 0;
        adapter.destroy();
        for (const surface of surfaces) surface.removeAttribute("data-glass-ready");
        resizeObserver.disconnect();
        for (const controller of lenses.values()) controller.destroy();
        lenses.clear();
        renderer?.destroy();
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* The WebGL renderer                                                         */
  /* -------------------------------------------------------------------------- */

  // The CSS glass keeps the tint and the frost (blur, saturation, brightness).
  // This draws the rest from each surface's signed distance field, the same way
  // for the resting bar and for a liquid menu in mid-stretch, so nothing changes
  // hands when a menu lands:
  //
  // - Under every surface, one canvas in the wallpaper: the photo bent at each
  //   surface's rim like the slab lens (same profile, colour split and depth),
  //   and the outline and drop shadow around the surface. The bend is drawn from
  //   the wallpaper's colour and photo at its current opacity. The CSS frost
  //   works on it like on any backdrop.
  // - Inside each surface, one canvas under its ink: the inner light and glows.
  // - Beside each dropdown, an unmasked canvas draws its narrow rim once. The
  //   navbar and menus without this extra canvas keep their rim in the inner layer.
  //
  // Surfaces are drawn in paint order (z-index, then document order), so where
  // a liquid menu passes under the bar, the bar's bend is the one on top. The
  // renderer redraws while anything it reads changes (a transition, a scroll, a
  // liquid frame) and sleeps otherwise. Without WebGL it returns null and the
  // SVG rim lens and the CSS edge stay.

  const MAX_DPR = 2;
  const MAX_PHOTO = 2048; // px on the long side; the bend is frosted anyway
  const PHOTO_CACHE = 1;
  const REACH = 48; // px around a surface its drop shadow can reach
  const IDLE_FRAMES = 12; // frames without a change before the loop sleeps
  const DRIVEN = 50; // ms after an update() in which the loop leaves drawing to update()

  const keyOf = (values) =>
    values.map((value) => (typeof value === "number" ? Math.round(value * 1000) / 1000 : value)).join(",");

  const VERTEX = `
attribute vec2 aCorner;
void main() {
  gl_Position = vec4(aCorner, 0.0, 1.0);
}
`;

  // The shape: a rounded box with superellipse corners (corner-shape), or a
  // liquid menu's travelling box joined to its button by a smooth union.
  // Coordinates are CSS px in the surface's own box.
  const COMMON = `
#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif

uniform vec2 uSize;          // canvas, device px
uniform vec2 uScale;         // device px per CSS px
uniform vec2 uOrigin;        // the canvas's top left, in the surface's px
uniform vec4 uRect;          // centre x, y, half width, half height
uniform vec2 uRectShape;     // corner radius, corner exponent
uniform vec4 uTrigger;       // a liquid menu's button ...
uniform vec2 uTriggerShape;
uniform float uNeck;
uniform float uLinked;       // ... while the shape still holds on to it

vec2 here() {
  return uOrigin + vec2(gl_FragCoord.x, uSize.y - gl_FragCoord.y) / uScale;
}

float sdBox(vec2 p, vec4 box, vec2 shape) {
  vec2 h = max(box.zw, vec2(0.01));
  float r = clamp(shape.x, 0.0, min(h.x, h.y));
  vec2 q = abs(p - box.xy) - h + r;
  vec2 o = max(q, 0.0);
  float m = max(o.x, o.y);
  float corner = 0.0;
  if (m > 0.0) {
    vec2 u = max(o / m, vec2(1e-6));
    corner = m * pow(pow(u.x, shape.y) + pow(u.y, shape.y), 1.0 / shape.y);
  }
  return corner + min(max(q.x, q.y), 0.0) - r;
}

float smin(float a, float b, float k) {
  if (k <= 0.0) return min(a, b);
  float h = max(k - abs(a - b), 0.0) / k;
  return min(a, b) - h * h * h * k / 6.0;
}

// Distance to the outline, negative inside.
float field(vec2 p) {
  float b = sdBox(p, uRect, uRectShape);
  if (uLinked < 0.5) return b;
  return smin(sdBox(p, uTrigger, uTriggerShape), b, uNeck);
}

// Close to the normal distribution's CDF: a blurred edge.
float soft(float x) {
  return 1.0 / (1.0 + exp(-1.702 * x));
}

// Premultiplied colour over what is already there.
vec4 paint(vec4 base, vec3 colour, float alpha) {
  alpha = clamp(alpha, 0.0, 1.0);
  return vec4(colour * alpha, alpha) + base * (1.0 - alpha);
}
`;

  const UNDER = `${COMMON}
uniform float uRim;
uniform float uDepth;
uniform float uSplit;
uniform float uOutline;
uniform float uShadow;
uniform float uInset;        // CSS px the bend keeps clear of the edge
uniform vec3 uBackground;    // the wallpaper's colour
uniform sampler2D uImage0;   // its photo ...
uniform vec4 uImageRect0;    // ... as drawn (object-fit: cover) ...
uniform float uImageAlpha0;  // ... at its current opacity

// Inward normal of one rounded box. Where the rim is wider than the corner, it
// turns around the corner the way the rim lens's slab maps do.
vec2 boxNormal(vec2 p, vec4 box, vec2 shape, float depth) {
  vec2 h = max(box.zw, vec2(0.01));
  float r = clamp(shape.x, 0.0, min(h.x, h.y));
  vec2 side = vec2(p.x < box.x ? -1.0 : 1.0, p.y < box.y ? -1.0 : 1.0);
  vec2 a = abs(p - box.xy);
  vec2 q = a - h + r;
  vec2 g;
  if (q.x > 0.0 && q.y > 0.0) {
    vec2 u = max(q / max(q.x, q.y), vec2(1e-6));
    g = normalize(vec2(pow(u.x, shape.y - 1.0), pow(u.y, shape.y - 1.0)));
  } else if (q.x > q.y) {
    g = vec2(1.0, 0.0);
  } else {
    g = vec2(0.0, 1.0);
  }
  float reach = max(r, uRim);
  vec2 local = h - a;
  if (r < uRim && local.x < reach && local.y < reach) {
    vec2 v = vec2(reach) - local;
    float len = length(v);
    if (len > 1e-4) {
      float turn = smoothstep(max(r, 2.0) * 0.25, max(r, 2.0), depth);
      g = normalize(mix(g, v / len, turn) + vec2(1e-6));
    }
  }
  return -side * g;
}

// How far, and which way, a point looks: inward at the rim, like the slab.
vec2 bendAt(vec2 p, float f) {
  float d = max(-f, 0.0);
  if (d >= uRim) return vec2(0.0);
  float m = 1.1 * uRim * pow(1.0 - d / uRim, 2.6);
  float b = sdBox(p, uRect, uRectShape);
  vec2 n = boxNormal(p, uRect, uRectShape, max(-b, 0.0));
  if (uLinked > 0.5) {
    float a = sdBox(p, uTrigger, uTriggerShape);
    vec2 na = boxNormal(p, uTrigger, uTriggerShape, max(-a, 0.0));
    float h = uNeck > 0.0 ? max(uNeck - abs(a - b), 0.0) / uNeck : 0.0;
    float w = 0.5 * h * h;
    vec2 blend = a < b ? mix(na, n, w) : mix(n, na, w);
    float len = length(blend);
    if (len > 1e-5) n = blend / len;
  }
  return n * m;
}

// What the wallpaper shows at p: its colour, then its photo.
vec3 backdrop(vec2 p) {
  vec3 colour = uBackground;
  if (uImageAlpha0 > 0.0) {
    colour = mix(colour, texture2D(uImage0, (p - uImageRect0.xy) / uImageRect0.zw).rgb, uImageAlpha0);
  }
  return colour;
}

void main() {
  vec2 p = here();
  float f = field(p);
  float inside = clamp(0.5 - f * uScale.x, 0.0, 1.0);
  vec4 colour = vec4(0.0);

  // Outside: the drop shadow (0 6px 24px), then the 0.5px outline over it.
  if (inside < 1.0) {
    float outside = 1.0 - inside;
    if (uShadow > 0.0) {
      colour = paint(colour, vec3(0.0), uShadow * soft(-field(p - vec2(0.0, 6.0)) / 12.0) * outside);
    }
    if (uOutline > 0.0) {
      colour = paint(colour, vec3(0.0), uOutline * clamp((0.5 - f) * uScale.x + 0.5, 0.0, 1.0) * outside);
    }
  }

  // Inside: the backdrop, bent. It starts a device pixel in from the edge (a
  // liquid menu's traced clip can sit a little inside the field, so there a
  // CSS px more), so it always sits under the frost.
  float cover = clamp(-0.5 - (f + uInset) * uScale.x, 0.0, 1.0);
  if (cover > 0.0 && uDepth > 0.0) {
    vec2 shift = bendAt(p, f) * uDepth;
    float alpha = cover * smoothstep(0.05, 0.6, length(shift));
    if (alpha > 0.0) {
      vec3 bent = vec3(
        backdrop(p + shift * (1.0 + uSplit)).r,
        backdrop(p + shift).g,
        backdrop(p + shift * (1.0 - uSplit)).b
      );
      colour = vec4(bent * alpha, alpha) + colour * (1.0 - alpha);
    }
  }

  gl_FragColor = colour;
}
`;

  const OVER = `${COMMON}
uniform vec4 uBox;           // the box the light is placed in: left, top, width, height
uniform float uLight;
uniform float uTopLine;
uniform vec2 uLightDir;
uniform float uSeparateRim;

// An inset box-shadow (offset, blur radius, spread) the way CSS draws it.
float insetShadow(vec2 p, vec2 offset, float blur, float spread) {
  float s = field(p - offset) + spread;
  return blur > 0.0 ? soft(s / (0.5 * blur)) : clamp(s * uScale.x + 0.5, 0.0, 1.0);
}

// Distance in a farthest-corner ellipse: 0 at its centre, 1 at the corner.
float ellipse(vec2 p, vec2 centre) {
  vec2 far = max(centre - uBox.xy, uBox.xy + uBox.zw - centre);
  vec2 radii = max(far * 1.41421356, vec2(1.0));
  return length((p - centre) / radii);
}

void main() {
  vec2 p = here();
  float inside = clamp(0.5 - field(p) * uScale.x, 0.0, 1.0);
  if (inside <= 0.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec4 glass = vec4(0.0);
  vec2 light = uLightDir;

  // Keep these edges here for the navbar and when a separate rim canvas fails.
  if (uSeparateRim < 0.5) {
    glass = paint(glass, vec3(1.0), uTopLine * insetShadow(p, vec2(0.0, 1.0), 0.0, 0.0));
    glass = paint(glass, vec3(1.0), 0.3 * uLight * insetShadow(p, vec2(0.0), 0.0, 0.5));
    glass = paint(glass, vec3(1.0), 0.55 * uLight * insetShadow(p, 2.12 * light, 1.0, -1.0));
    glass = paint(glass, vec3(1.0), 0.95 * uLight * insetShadow(p, -2.12 * light, 1.0, -1.0));
  }

  // ::before: the inner light from the lit corner ...
  vec2 lit = uBox.xy + uBox.zw * (0.5 + light * 0.70710678);
  glass = paint(glass, vec3(1.0), 0.3 * uLight * max(0.0, 1.0 - ellipse(p, lit) / 0.55));

  // ... and its glows just inside the rim, bottom layer first.
  glass = paint(glass, vec3(0.0), 0.1 * uLight * insetShadow(p, vec2(0.0, -10.0), 12.0, -10.0));
  glass = paint(glass, vec3(1.0), 0.12 * uLight * insetShadow(p, vec2(-8.0, 0.0), 12.0, -10.0));
  glass = paint(glass, vec3(1.0), 0.32 * uLight * insetShadow(p, vec2(10.0, 0.0), 12.0, -10.0));
  glass = paint(glass, vec3(1.0), 0.5 * uLight * insetShadow(p, vec2(0.0, 10.0), 12.0, -10.0));

  gl_FragColor = glass * inside;
}
`;

  // This sibling canvas is not clipped or masked by the dropdown. Coverage
  // differences preserve the half-pixel hairline while it crosses pixel centres.
  const RIM = `${COMMON}
uniform float uLight;
uniform float uTopLine;
uniform vec2 uLightDir;

float coverage(float distance) {
  return clamp(0.5 - distance * uScale.x, 0.0, 1.0);
}

void main() {
  vec2 p = here();
  float f = field(p);
  float inside = coverage(f);
  // The one-pixel edge shadows are fully transparent this far inside.
  if (inside <= 0.0 || f < -6.0) {
    gl_FragColor = vec4(0.0);
    return;
  }
  vec4 rim = vec4(0.0);
  float topLine = max(0.0, inside - coverage(field(p - vec2(0.0, 1.0))));
  float hairline = max(0.0, inside - coverage(f + 0.5));
  rim = paint(rim, vec3(1.0), uTopLine * topLine);
  rim = paint(rim, vec3(1.0), 0.3 * uLight * hairline);
  // Retain the original one-pixel blur and -1px spread, with one outer clip.
  rim = paint(rim, vec3(1.0), 0.55 * uLight * soft((field(p - 2.12 * uLightDir) - 1.0) / 0.5) * inside);
  rim = paint(rim, vec3(1.0), 0.95 * uLight * soft((field(p + 2.12 * uLightDir) - 1.0) / 0.5) * inside);
  gl_FragColor = rim;
}
`;

  function compile(gl, type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (gl.getShaderParameter(shader, gl.COMPILE_STATUS)) return shader;
    console.warn("Liquid glass shader:", gl.getShaderInfoLog(shader));
    gl.deleteShader(shader);
    return null;
  }

  // One canvas with one full-canvas program.
  function createLayer(fragment, className) {
    const canvas = document.createElement("canvas");
    canvas.className = className;
    canvas.setAttribute("aria-hidden", "true");
    const gl = canvas.getContext("webgl", {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
    });
    if (!gl) return null;

    const vertex = compile(gl, gl.VERTEX_SHADER, VERTEX);
    const pixels = compile(gl, gl.FRAGMENT_SHADER, fragment);
    if (!vertex || !pixels) return null;
    const program = gl.createProgram();
    gl.attachShader(program, vertex);
    gl.attachShader(program, pixels);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
      console.warn("Liquid glass program:", gl.getProgramInfoLog(program));
      return null;
    }
    gl.useProgram(program);

    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const corner = gl.getAttribLocation(program, "aCorner");
    gl.enableVertexAttribArray(corner);
    gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

    const locations = new Map();
    const location = (key) => {
      if (!locations.has(key)) locations.set(key, gl.getUniformLocation(program, key));
      return locations.get(key);
    };

    return {
      canvas,
      gl,
      set(key, ...values) {
        const at = location(key);
        if (at === null) return;
        if (values.length === 1) gl.uniform1f(at, values[0]);
        else if (values.length === 2) gl.uniform2f(at, values[0], values[1]);
        else if (values.length === 3) gl.uniform3f(at, values[0], values[1], values[2]);
        else gl.uniform4f(at, values[0], values[1], values[2], values[3]);
      },
      sampler(key, unit) {
        const at = location(key);
        if (at !== null) gl.uniform1i(at, unit);
      },
      // Matching sizes, set only when they change.
      size(width, height) {
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        gl.viewport(0, 0, width, height);
      },
    };
  }

  function setShapeUniforms(layer, { rect, trigger, neck }) {
    layer.set("uRect", rect.cx, rect.cy, rect.hw, rect.hh);
    layer.set("uRectShape", rect.r, rect.n);
    if (trigger) {
      layer.set("uTrigger", trigger.cx, trigger.cy, trigger.hw, trigger.hh);
      layer.set("uTriggerShape", trigger.r, trigger.n);
    }
    layer.set("uNeck", trigger ? neck : 0);
    layer.set("uLinked", trigger ? 1 : 0);
  }

  const shapeValues = ({ rect, trigger, neck }) => [
    rect.cx,
    rect.cy,
    rect.hw,
    rect.hh,
    rect.r,
    rect.n,
    ...(trigger ? [trigger.cx, trigger.cy, trigger.hw, trigger.hh, trigger.r, trigger.n, neck] : ["-"]),
  ];

  // Everything the shape covers, in the surface's px.
  function shapeBounds({ rect, trigger }) {
    const bounds = { left: rect.cx - rect.hw, top: rect.cy - rect.hh, right: rect.cx + rect.hw, bottom: rect.cy + rect.hh };
    if (trigger) {
      bounds.left = Math.min(bounds.left, trigger.cx - trigger.hw);
      bounds.top = Math.min(bounds.top, trigger.cy - trigger.hh);
      bounds.right = Math.max(bounds.right, trigger.cx + trigger.hw);
      bounds.bottom = Math.max(bounds.bottom, trigger.cy + trigger.hh);
    }
    return bounds;
  }

  // The tokens the edge is drawn from, as they are this frame (mid-transition too).
  function readLook(style) {
    const read = (name, fallback = 0) => {
      const value = Number.parseFloat(style.getPropertyValue(name));
      return Number.isFinite(value) ? value : fallback;
    };
    return {
      light: read("--glass-light"),
      topLine: read("--glass-top-line"),
      outline: read("--glass-outline"),
      shadow: read("--glass-shadow"),
      lightX: read("--glass-light-x", -Math.SQRT1_2),
      lightY: read("--glass-light-y", -Math.SQRT1_2),
    };
  }

  // One axis of object-position: the share of the free space before the image.
  function placeAlong(value, free) {
    const amount = Number.parseFloat(value);
    if (!Number.isFinite(amount)) return free / 2;
    return value.trim().endsWith("%") ? (free * amount) / 100 : amount;
  }

  // Where an object-fit: cover image is drawn, in viewport px. The natural size
  // only gives the aspect ratio (srcset scales both sides alike).
  function coverBox(image, box, style) {
    const scale = Math.max(box.width / image.naturalWidth, box.height / image.naturalHeight);
    const width = image.naturalWidth * scale;
    const height = image.naturalHeight * scale;
    const [x = "50%", y = "50%"] = style.objectPosition.split(/\s+/);
    return {
      left: box.left + placeAlong(x, box.width - width),
      top: box.top + placeAlong(y, box.height - height),
      width,
      height,
    };
  }

  /**
   * The renderer for the glass surfaces over a wallpaper.
   *
   * backdrop: the wallpaper (the photo behind the glass; the under canvas goes in it).
   * surfaces: every [data-glass] surface drawn over it.
   *
   * Returns null where WebGL is unavailable.
   */
  function createGlassRenderer({ backdrop, surfaces }) {
    if (!backdrop || !surfaces.length) return null;
    const under = createLayer(UNDER, "glass-under");
    if (!under) return null;
    const { gl } = under;

    // An empty texture while the photo is unavailable.
    const blank = gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, blank);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    under.sampler("uImage0", 0);
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    backdrop.append(under.canvas);

    const plain = window.matchMedia("(prefers-reduced-transparency: reduce), (forced-colors: active)");
    const records = surfaces
      .map((surface, order) => ({
        surface,
        order,
        z: Number.parseInt(getComputedStyle(surface).zIndex, 10) || 0,
        lensed: false,
        fade: 1, // a liquid menu's bend coming in or out
        shape: null, // a liquid shape, or null for the surface's own box
        over: undefined, // its canvas: undefined until needed, null if it failed
        overKey: "",
        rimLayer: undefined,
        rimKey: "",
        shown: false,
      }))
      .sort((a, b) => a.z - b.z || a.order - b.order);
    const recordOf = new Map(records.map((record) => [record.surface, record]));
    const textures = new Map(); // photo → { texture, src, used }
    const scratch = document.createElement("canvas");
    const colours = new Map();
    let colourContext = null;
    let clock = 0;
    let underKey = "";
    let active = !plain.matches;
    let lost = false;
    let frame = 0;
    let idle = 0;
    let drivenUntil = 0;

    under.canvas.hidden = !active;

    // Any CSS colour as sRGB 0–1, through a one-pixel canvas.
    function rgbOf(css) {
      if (colours.has(css)) return colours.get(css);
      colourContext ||= document.createElement("canvas").getContext("2d", { willReadFrequently: true });
      colourContext.clearRect(0, 0, 1, 1);
      colourContext.fillStyle = "#000";
      colourContext.fillStyle = css;
      colourContext.fillRect(0, 0, 1, 1);
      const [r, g, b] = colourContext.getImageData(0, 0, 1, 1).data;
      const rgb = [r / 255, g / 255, b / 255];
      colours.set(css, rgb);
      return rgb;
    }

    // The wallpaper's photo, if it has loaded and is visible.
    function photoLayers() {
      const image = backdrop.querySelector("img");
      if (!image?.complete || !image.naturalWidth) return [];
      const style = getComputedStyle(image);
      const alpha = Number.parseFloat(style.opacity);
      if (!(alpha > 0.002) || style.display === "none" || style.visibility === "hidden") return [];
      return [{
        image,
        alpha,
        src: image.currentSrc || image.src,
        cover: coverBox(image, image.getBoundingClientRect(), style),
      }];
    }

    // Upload and cache the photo, at most MAX_PHOTO on its long side.
    function textureFor(image) {
      clock += 1;
      const src = image.currentSrc || image.src;
      const entry = textures.get(image);
      if (entry?.src === src) {
        entry.used = clock;
        return entry.texture;
      }
      const limit = Math.min(MAX_PHOTO, gl.getParameter(gl.MAX_TEXTURE_SIZE));
      const fit = Math.min(1, limit / Math.max(image.naturalWidth, image.naturalHeight));
      scratch.width = Math.max(1, Math.round(image.naturalWidth * fit));
      scratch.height = Math.max(1, Math.round(image.naturalHeight * fit));
      const texture = entry?.texture || gl.createTexture();
      try {
        scratch.getContext("2d").drawImage(image, 0, 0, scratch.width, scratch.height);
        gl.activeTexture(gl.TEXTURE2);
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, scratch);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      } catch (error) {
        console.warn("Liquid glass photo:", error);
        gl.deleteTexture(texture);
        textures.delete(image);
        return null;
      } finally {
        scratch.width = 1;
        scratch.height = 1;
      }
      textures.set(image, { texture, src, used: clock });
      while (textures.size > PHOTO_CACHE) {
        let oldest = null;
        for (const item of textures) if (!oldest || item[1].used < oldest[1].used) oldest = item;
        gl.deleteTexture(oldest[1].texture);
        textures.delete(oldest[0]);
      }
      return texture;
    }

    function createOver(surface) {
      const layer = createLayer(OVER, "glass-over");
      if (!layer) return null;
      layer.canvas.hidden = !active;
      layer.canvas.addEventListener("webglcontextlost", fail);
      surface.prepend(layer.canvas);
      return layer;
    }

    function createRim(record) {
      const { surface } = record;
      if (!surface.hasAttribute("data-dropdown") || !surface.parentElement) return null;
      const layer = createLayer(RIM, "glass-rim");
      if (!layer) return null;
      layer.canvas.hidden = true;
      surface.after(layer.canvas);
      layer.canvas.addEventListener("webglcontextlost", () => {
        if (record.rimLayer !== layer) return;
        layer.canvas.remove();
        record.rimLayer = null;
        record.rimKey = "";
        record.overKey = "";
        wake();
      });
      return layer;
    }

    const shows = (surface, rect) =>
      rect.width > 0 &&
      rect.height > 0 &&
      rect.bottom > -REACH &&
      rect.right > -REACH &&
      rect.top < window.innerHeight + REACH &&
      rect.left < window.innerWidth + REACH &&
      (surface.checkVisibility?.({ visibilityProperty: true }) ?? true);

    // Every visible surface as it is this frame: its box snapped to device
    // pixels like its own background, its shape, rim, bend depth and tokens.
    function gather(dpr) {
      const snap = (value) => Math.round(value * dpr) / dpr;
      const items = [];
      for (const record of records) {
        const { surface } = record;
        const rect = surface.getBoundingClientRect();
        if (!shows(surface, rect)) {
          record.shown = false;
          if (record.rimLayer) record.rimLayer.canvas.hidden = true;
          continue;
        }
        const style = getComputedStyle(surface);
        const left = snap(rect.left);
        const top = snap(rect.top);
        const box = { left, top, width: Math.max(1 / dpr, snap(rect.right) - left), height: Math.max(1 / dpr, snap(rect.bottom) - top) };
        const shape = record.shape || {
          rect: {
            cx: box.width / 2,
            cy: box.height / 2,
            hw: box.width / 2,
            hh: box.height / 2,
            r: cornerRadius(style, box.width, box.height),
            n: clamp(cornerExponent(style), 1, 8),
          },
          trigger: null,
          neck: 0,
        };
        const { hw, hh } = shape.rect;
        const rim = half(rimWidth(hw * 2, hh * 2));
        const bends = record.lensed && Math.min(hw, hh) * 2 >= 32;
        items.push({
          record,
          box,
          rect,
          zIndex: style.zIndex,
          shape,
          rim,
          depth: bends ? record.fade * BEND : 0,
          look: readLook(style),
        });
      }
      return items;
    }

    function drawUnder(items, view, background, layers, dpr) {
      const width = Math.max(1, Math.round(view.width * dpr));
      const height = Math.max(1, Math.round(view.height * dpr));
      under.size(width, height);
      gl.disable(gl.SCISSOR_TEST);
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      if (!items.length) return;

      const scaleX = width / view.width;
      const scaleY = height / view.height;
      const bound = layers.map((layer) => (textureFor(layer.image) ? layer : null));
      bound.forEach((layer, unit) => {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, layer ? textures.get(layer.image).texture : blank);
      });
      for (let unit = bound.length; unit < 1; unit += 1) {
        gl.activeTexture(gl.TEXTURE0 + unit);
        gl.bindTexture(gl.TEXTURE_2D, blank);
      }
      under.set("uSize", width, height);
      under.set("uScale", scaleX, scaleY);
      under.set("uBackground", ...background);
      gl.enable(gl.SCISSOR_TEST);

      for (const item of items) {
        const { box, shape, look, rim } = item;
        under.set("uOrigin", view.left - box.left, view.top - box.top);
        setShapeUniforms(under, shape);
        under.set("uRim", rim);
        under.set("uDepth", item.depth);
        under.set("uSplit", splitFor(rim));
        under.set("uInset", item.record.shape ? 1 : 0);
        // A surface without its own canvas keeps its CSS edge, shadow included.
        const edged = Boolean(item.record.over);
        under.set("uOutline", edged ? look.outline : 0);
        under.set("uShadow", edged ? look.shadow : 0);
        for (const unit of [0]) {
          const layer = bound[unit];
          if (layer) {
            const { cover } = layer;
            under.set(`uImageRect${unit}`, cover.left - box.left, cover.top - box.top, cover.width, cover.height);
          }
          under.set(`uImageAlpha${unit}`, layer ? layer.alpha : 0);
        }

        const bounds = shapeBounds(shape);
        const x0 = clamp(Math.floor((box.left + bounds.left - REACH - view.left) * scaleX), 0, width);
        const x1 = clamp(Math.ceil((box.left + bounds.right + REACH - view.left) * scaleX), 0, width);
        const y0 = clamp(Math.floor((box.top + bounds.top - REACH - view.top) * scaleY), 0, height);
        const y1 = clamp(Math.ceil((box.top + bounds.bottom + REACH - view.top) * scaleY), 0, height);
        if (x1 <= x0 || y1 <= y0) continue;
        gl.scissor(x0, height - y1, x1 - x0, y1 - y0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }

    function drawOver({ record, box, shape, look }, dpr) {
      const layer = record.over;
      const { canvas } = layer;
      const width = Math.max(1, Math.round(box.width * dpr));
      const height = Math.max(1, Math.round(box.height * dpr));
      const place = {
        left: `${-record.surface.clientLeft}px`,
        top: `${-record.surface.clientTop}px`,
        width: `${box.width}px`,
        height: `${box.height}px`,
      };
      for (const [name, value] of Object.entries(place)) {
        if (canvas.style[name] !== value) canvas.style[name] = value;
      }
      layer.size(width, height);
      layer.gl.clearColor(0, 0, 0, 0);
      layer.gl.clear(layer.gl.COLOR_BUFFER_BIT);
      layer.set("uSize", width, height);
      layer.set("uScale", width / box.width, height / box.height);
      layer.set("uOrigin", 0, 0);
      setShapeUniforms(layer, shape);
      const { rect } = shape;
      layer.set("uBox", rect.cx - rect.hw, rect.cy - rect.hh, rect.hw * 2, rect.hh * 2);
      layer.set("uLight", look.light);
      layer.set("uTopLine", look.topLine);
      layer.set("uLightDir", look.lightX, look.lightY);
      layer.set("uSeparateRim", record.rimLayer ? 1 : 0);
      layer.gl.drawArrays(layer.gl.TRIANGLE_STRIP, 0, 4);
    }

    // Align the sibling to the native pixel grid, keeping the shape at its exact
    // fractional position inside it. The small pad retains the outer AA samples.
    function positionRim({ record, rect, zIndex }, dpr) {
      const { canvas } = record.rimLayer;
      const nativeDpr = window.devicePixelRatio || 1;
      const pad = 2 / dpr;
      const left = Math.floor((rect.left - pad) * nativeDpr) / nativeDpr;
      const top = Math.floor((rect.top - pad) * nativeDpr) / nativeDpr;
      const right = Math.ceil((rect.right + pad) * nativeDpr) / nativeDpr;
      const bottom = Math.ceil((rect.bottom + pad) * nativeDpr) / nativeDpr;
      const width = right - left;
      const height = bottom - top;
      let moved = canvas.hidden;
      canvas.hidden = false;
      const parent = canvas.offsetParent;
      const initial = !parent || (parent === document.body && getComputedStyle(parent).position === "static");
      const parentBox = initial ? { left: -window.scrollX, top: -window.scrollY } : parent.getBoundingClientRect();
      const place = {
        left: `${left - parentBox.left - (initial ? 0 : parent.clientLeft) + (initial ? 0 : parent.scrollLeft)}px`,
        top: `${top - parentBox.top - (initial ? 0 : parent.clientTop) + (initial ? 0 : parent.scrollTop)}px`,
        width: `${width}px`,
        height: `${height}px`,
        zIndex,
      };
      for (const [name, value] of Object.entries(place)) {
        if (canvas.style[name] === value) continue;
        canvas.style[name] = value;
        moved = true;
      }
      return { width, height, originX: left - rect.left, originY: top - rect.top, moved };
    }

    function drawRim({ record, shape, look }, layout, dpr) {
      const layer = record.rimLayer;
      const width = Math.max(1, Math.round(layout.width * dpr));
      const height = Math.max(1, Math.round(layout.height * dpr));
      layer.size(width, height);
      layer.gl.clearColor(0, 0, 0, 0);
      layer.gl.clear(layer.gl.COLOR_BUFFER_BIT);
      layer.set("uSize", width, height);
      layer.set("uScale", width / layout.width, height / layout.height);
      layer.set("uOrigin", layout.originX, layout.originY);
      setShapeUniforms(layer, shape);
      layer.set("uLight", look.light);
      layer.set("uTopLine", look.topLine);
      layer.set("uLightDir", look.lightX, look.lightY);
      layer.gl.drawArrays(layer.gl.TRIANGLE_STRIP, 0, 4);
    }

    // Draw what changed since the last frame. Returns whether anything did.
    function draw() {
      if (!active) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, MAX_DPR);
      const items = gather(dpr);
      for (const { record } of items) {
        if (record.over === undefined) record.over = createOver(record.surface);
        if (record.over && record.rimLayer === undefined) record.rimLayer = createRim(record);
      }
      const view = backdrop.getBoundingClientRect();
      const background = rgbOf(getComputedStyle(backdrop).backgroundColor);
      const layers = photoLayers();
      let changed = false;

      const nextUnderKey = keyOf([
        dpr,
        view.left,
        view.top,
        view.width,
        view.height,
        ...background,
        ...layers.flatMap(({ src, alpha, cover }) => [src, alpha, cover.left, cover.top, cover.width, cover.height]),
        ...items.flatMap(({ record, box, shape, rim, depth, look: tokens }) => [
          record.order,
          record.over ? 1 : 0,
          record.shape ? 1 : 0,
          box.left,
          box.top,
          ...shapeValues(shape),
          rim,
          depth,
          tokens.outline,
          tokens.shadow,
        ]),
      ]);
      if (nextUnderKey !== underKey) {
        drawUnder(items, view, background, layers, dpr);
        underKey = nextUnderKey;
        changed = true;
      }

      for (const item of items) {
        const { record, box, shape, look: tokens } = item;
        if (!record.over) continue;
        const overKey = keyOf([
          dpr,
          box.width,
          box.height,
          record.rimLayer ? 1 : 0,
          record.surface.clientLeft,
          record.surface.clientTop,
          ...shapeValues(shape),
          ...Object.values(tokens),
        ]);
        if (!record.shown || overKey !== record.overKey) {
          drawOver(item, dpr);
          record.overKey = overKey;
          changed = true;
        }
        if (record.rimLayer) {
          // Position and visibility follow every frame, even when pixels are cached.
          const layout = positionRim(item, dpr);
          const rimKey = keyOf([
            dpr, layout.width, layout.height, layout.originX, layout.originY,
            ...shapeValues(shape), tokens.light, tokens.topLine, tokens.lightX, tokens.lightY,
          ]);
          if (!record.shown || rimKey !== record.rimKey) {
            drawRim(item, layout, dpr);
            record.rimKey = rimKey;
            changed = true;
          }
          if (layout.moved) changed = true;
        }
        record.shown = true;
        // The canvas carries the edge from this frame on.
        if (!record.surface.hasAttribute("data-glass-gl")) record.surface.toggleAttribute("data-glass-gl", true);
      }
      return changed;
    }

    function loop(now) {
      frame = 0;
      // While update() draws every frame for a liquid menu, stay awake
      // but leave the drawing to it, so no frame is drawn twice.
      if (now < drivenUntil) idle = 0;
      else idle = draw() ? 0 : idle + 1;
      if (idle < IDLE_FRAMES && active) frame = requestAnimationFrame(loop);
    }

    // One draw into a 1px canvas, so its shader's GPU pipeline exists before
    // the first frame that needs it (Safari builds it on first use, which
    // would stall a menu's first opening frame).
    function warm(layer) {
      const { gl: context } = layer;
      layer.size(1, 1);
      layer.set("uSize", 1, 1);
      layer.set("uScale", 1, 1);
      layer.set("uRect", 0.5, 0.5, 0.5, 0.5);
      layer.set("uRectShape", 0, 2);
      context.clearColor(0, 0, 0, 0);
      context.clear(context.COLOR_BUFFER_BIT);
      context.drawArrays(context.TRIANGLE_STRIP, 0, 4);
    }

    function wake() {
      idle = 0;
      if (!frame && active) frame = requestAnimationFrame(loop);
    }

    // Off (reduced transparency, forced colours, a lost context): the CSS edge
    // comes back and the bend goes.
    function setActive(next) {
      next = next && !lost;
      if (next === active) return;
      active = next;
      under.canvas.hidden = !active;
      underKey = "";
      for (const record of records) {
        if (record.over) record.over.canvas.hidden = !active;
        if (record.rimLayer) record.rimLayer.canvas.hidden = true;
        record.overKey = "";
        record.rimKey = "";
        record.shown = false;
        if (!active) record.surface.removeAttribute("data-glass-gl");
      }
      if (active) wake();
      else {
        cancelAnimationFrame(frame);
        frame = 0;
      }
    }

    function fail() {
      lost = true;
      setActive(false);
    }

    under.canvas.addEventListener("webglcontextlost", fail);

    const listeners = new AbortController();
    const { signal } = listeners;
    for (const type of ["transitionrun", "transitionend", "transitioncancel", "animationstart", "animationend"]) {
      document.addEventListener(type, wake, { capture: true, passive: true, signal });
    }
    window.addEventListener("resize", wake, { passive: true, signal });
    window.addEventListener("scroll", wake, { capture: true, passive: true, signal });
    backdrop.addEventListener("load", wake, { capture: true, signal });
    plain.addEventListener("change", () => setActive(!plain.matches), { signal });
    const resizeObserver = new ResizeObserver(() => wake());
    resizeObserver.observe(backdrop);
    for (const surface of surfaces) resizeObserver.observe(surface);

    wake();

    return {
      get active() {
        return active;
      },

      // A liquid menu changes its rim lens's fade as it settles.
      lensFor(surface) {
        const record = recordOf.get(surface);
        if (!record) return null;
        record.lensed = true;
        return {
          setFade(value) {
            record.fade = value;
            wake();
          },
          refresh: wake,
          destroy() {
            record.lensed = false;
            wake();
          },
        };
      },

      /**
       * A liquid menu's shape in its own box's px, or null for the box itself.
       * shape: { rect: { cx, cy, hw, hh, r, n }, trigger: { … } | null, neck }
       */
      setShape(surface, shape) {
        const record = recordOf.get(surface);
        if (record) record.shape = shape || null;
      },

      // Draw now: for code that has just moved a surface in this frame.
      update() {
        if (!active) return;
        draw();
        drivenUntil = performance.now() + DRIVEN;
        wake();
      },

      wake,

      // Canvases, their shaders and the photo, ahead of the first
      // frame that needs them.
      prepare() {
        if (!active) return;
        for (const record of records) {
          if (record.over === undefined) {
            record.over = createOver(record.surface);
            if (record.over) warm(record.over);
          }
          if (record.over && record.rimLayer === undefined) {
            record.rimLayer = createRim(record);
            if (record.rimLayer) warm(record.rimLayer);
          }
        }
        for (const { image } of photoLayers()) textureFor(image);
      },

      destroy() {
        active = false;
        listeners.abort();
        resizeObserver.disconnect();
        cancelAnimationFrame(frame);
        frame = 0;
        for (const record of records) {
          record.over?.canvas.remove();
          record.rimLayer?.canvas.remove();
          record.surface.removeAttribute("data-glass-gl");
        }
        for (const { texture } of textures.values()) gl.deleteTexture(texture);
        textures.clear();
        under.canvas.remove();
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* The liquid menu                                                            */
  /* -------------------------------------------------------------------------- */

  // The panel stretches out of its trigger, releases and settles. A rounded rect
  // rides springs from the trigger to the panel while a smooth union with the
  // trigger, strongest half-way, draws the neck between them; the zero contour
  // of that field is traced into a path every frame.
  //
  // During the morph, the panel's box covers the trigger and the panel with
  // room to spare. The traced path clips its tint and frost; the renderer draws
  // the bend and edge along the same field. The renderer keeps that masked
  // surface at rest so the rim and lighting do not switch when motion ends.
  //
  // Without the renderer, the edge and the rim lens step aside while the shape
  // moves and come back once the panel rests in its own box.
  //
  // The travelling rect's corners take the panel's corner-shape as it lands.

  const SUB_DT = 1 / 120;
  const MAX_FRAME_DT = 1 / 30;
  const WALK_STEP = 4;
  const MAX_WALK_STEPS = 900;
  const PATH_POINTS = 96;
  const BLOB_PADDING = 44;
  const EDGE = 16; // room kept from the viewport edge
  const LENS_FADE = 420; // ms for the rim lens to bend in once settled, without the renderer
  const EXPANDED = [
    "left",
    "top",
    "right",
    "bottom",
    "width",
    "box-sizing",
    "padding-top",
    "padding-right",
    "padding-bottom",
    "padding-left",
    "clip-path",
    "mask-image",
  ];

  const format = (value) => Number(value.toFixed(2));

  // A rounded rect whose corners are superellipses with exponent n (2 = round).
  function sdRoundRect(px, py, cx, cy, hw, hh, r, n = 2) {
    const w = Math.max(0.01, hw);
    const h = Math.max(0.01, hh);
    const safeR = clamp(r, 0, Math.min(w, h));
    const qx = Math.abs(px - cx) - w + safeR;
    const qy = Math.abs(py - cy) - h + safeR;
    const ox = Math.max(qx, 0);
    const oy = Math.max(qy, 0);
    let corner = 0;
    if (ox > 0 || oy > 0) {
      if (n === 2) {
        corner = Math.hypot(ox, oy);
      } else {
        const m = Math.max(ox, oy);
        corner = m * ((ox / m) ** n + (oy / m) ** n) ** (1 / n);
      }
    }
    return corner + Math.min(Math.max(qx, qy), 0) - safeR;
  }

  function smin(a, b, k) {
    if (k <= 0) return Math.min(a, b);
    const h = Math.max(k - Math.abs(a - b), 0) / k;
    return Math.min(a, b) - (h * h * h * k) / 6;
  }

  // Walks the zero contour of `field` starting from the boundary found to the
  // right of the seed. Smoothing must stay on that contour: an inset mask
  // would shave off the renderer's thin rim as the springs bounce.
  function traceOutline(field, seedX, seedY, maxRay) {
    function project(x, y) {
      for (let i = 0; i < 3; i += 1) {
        const distance = field(x, y);
        if (Math.abs(distance) < 0.005) break;
        const gx = field(x + 0.5, y) - field(x - 0.5, y);
        const gy = field(x, y + 0.5) - field(x, y - 0.5);
        const squared = gx * gx + gy * gy;
        if (squared < 1e-9) break;
        x -= (distance * gx) / squared;
        y -= (distance * gy) / squared;
      }
      return { x, y };
    }

    let inside = 0;
    let outside = -1;
    for (let i = 1; i <= 48; i += 1) {
      const distance = (i / 48) * maxRay;
      if (field(seedX + distance, seedY) >= 0) {
        outside = distance;
        break;
      }
      inside = distance;
    }
    if (outside < 0) outside = maxRay;
    for (let i = 0; i < 12; i += 1) {
      const mid = (inside + outside) / 2;
      if (field(seedX + mid, seedY) < 0) inside = mid;
      else outside = mid;
    }

    const startX = seedX + (inside + outside) / 2;
    const startY = seedY;
    const closeDistance = WALK_STEP * WALK_STEP * 1.44;
    const points = [];
    let x = startX;
    let y = startY;

    for (let i = 0; i < MAX_WALK_STEPS; i += 1) {
      let gx = field(x + 0.5, y) - field(x - 0.5, y);
      let gy = field(x, y + 0.5) - field(x, y - 0.5);
      const length = Math.hypot(gx, gy) || 1;
      x += (-gy / length) * WALK_STEP;
      y += (gx / length) * WALK_STEP;

      const point = project(x, y);
      x = point.x;
      y = point.y;
      points.push(point);

      if (i > 4) {
        const dx = x - startX;
        const dy = y - startY;
        if (dx * dx + dy * dy < closeDistance) break;
      }
    }

    const count = points.length;
    if (count < 5) return points;

    const smoothed = points.map((point, index) => {
      const previous = points[(index - 1 + count) % count];
      const next = points[(index + 1) % count];
      return project(
        point.x * 0.5 + (previous.x + next.x) * 0.25,
        point.y * 0.5 + (previous.y + next.y) * 0.25,
      );
    });
    const stride = Math.max(1, Math.round(count / PATH_POINTS));
    if (stride === 1) return smoothed;

    const decimated = [];
    for (let i = 0; i < count; i += stride) decimated.push(smoothed[i]);
    return decimated;
  }

  function buildPath(points, dx, dy) {
    const length = points.length;
    if (!length) return "";
    let path = `M ${format(points[0].x + dx)} ${format(points[0].y + dy)}`;

    for (let index = 0; index < length; index += 1) {
      const previous = points[(index - 1 + length) % length];
      const current = points[index];
      const next = points[(index + 1) % length];
      const afterNext = points[(index + 2) % length];
      const cp1x = current.x + (next.x - previous.x) / 6;
      const cp1y = current.y + (next.y - previous.y) / 6;
      const cp2x = next.x - (afterNext.x - current.x) / 6;
      const cp2y = next.y - (afterNext.y - current.y) / 6;

      path += ` C ${format(cp1x + dx)} ${format(cp1y + dy)} ${format(cp2x + dx)} ${format(cp2y + dy)} ${format(next.x + dx)} ${format(next.y + dy)}`;
    }

    return `${path} Z`;
  }

  // Whether the shape still holds on to its trigger: the field stays inside all
  // the way from the trigger's centre to the travelling rect's.
  function holds(field, from, to) {
    for (let i = 0; i <= 16; i += 1) {
      const k = i / 16;
      if (field(from.cx + (to.cx - from.cx) * k, from.cy + (to.cy - from.cy) * k) >= 0) return false;
    }
    return true;
  }

  // Semi-implicit spring set. Each key has stiffness k, damping c and the
  // distance/speed under which it counts as settled.
  function createSprings(spec) {
    const keys = Object.keys(spec);
    const value = {};
    const velocity = {};
    const target = {};
    for (const key of keys) {
      value[key] = spec[key].value ?? 0;
      target[key] = value[key];
      velocity[key] = 0;
    }

    return {
      value,
      set(next) {
        for (const key in next) {
          if (key in target) target[key] = next[key];
        }
      },
      snap() {
        for (const key of keys) {
          value[key] = target[key];
          velocity[key] = 0;
        }
      },
      step(h) {
        for (const key of keys) {
          const { k, c } = spec[key];
          velocity[key] += (k * (target[key] - value[key]) - c * velocity[key]) * h;
          value[key] += velocity[key] * h;
        }
      },
      atRest() {
        return keys.every((key) => {
          const { dist = 0.1, speed = 1 } = spec[key];
          return Math.abs(target[key] - value[key]) < dist && Math.abs(velocity[key]) < speed;
        });
      },
    };
  }

  const rectSpring = (k, c) => ({ k, c, dist: 0.1, speed: 1 });
  const unitSpring = (k, c) => ({ k, c, dist: 0.002, speed: 0.02 });

  const SPRINGS = {
    cx: rectSpring(400, 28),
    cy: rectSpring(400, 28),
    hw: rectSpring(240, 22),
    hh: rectSpring(400, 28),
    r: rectSpring(400, 28),
    shape: unitSpring(160, 25),
  };

  // Mid-morph roundness: the travelling rect swells toward a pill, then resolves
  // to the panel radius over the second half.
  function morphRadius(progress, radius, hw, hh) {
    const maxR = Math.max(0, Math.min(hw, hh));
    const baseR = clamp(radius, 0, maxR);
    const resolve = clamp((progress - 0.3) / 0.55);
    const ease = resolve * resolve * (3 - 2 * resolve);
    const extra = Math.sin(Math.PI * clamp(progress)) * (1 - ease);
    return baseR + (maxR - baseR) * extra;
  }

  function readRadius(element, width, height) {
    const raw = getComputedStyle(element).borderTopLeftRadius.split(" ")[0];
    const parsed = Number.parseFloat(raw);
    let radius = 0;
    if (Number.isFinite(parsed)) {
      radius = raw.trim().endsWith("%") ? (parsed / 100) * Math.min(width, height) : parsed;
    }
    return clamp(radius, 0, Math.min(width, height) / 2);
  }

  // The corner's superellipse exponent from corner-shape (2 = round).
  const readCorner = (element) => clamp(cornerExponent(getComputedStyle(element)), 1, 8);

  const readPadding = (style) => ({
    top: Number.parseFloat(style.paddingTop) || 0,
    right: Number.parseFloat(style.paddingRight) || 0,
    bottom: Number.parseFloat(style.paddingBottom) || 0,
    left: Number.parseFloat(style.paddingLeft) || 0,
  });

  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

  /**
   * One liquid dropdown. The caller owns the open state, ARIA and focus; this
   * draws the shape and moves the content.
   *
   * root: the positioned element the trigger and panel are measured in (the
   *   panel's containing block).
   * panel: a [data-glass] panel, absolutely placed in root below the trigger
   *   (data-placement="top" puts it above).
   * renderer: the glass renderer, or null.
   * lens: the panel's SVG rim lens where there is no renderer, or null.
   * onShow: the panel is laid out where it will land, before it moves.
   * onRest: the panel has settled open.
   */
  function createLiquidPanel({
    root,
    trigger,
    panel,
    renderer = null,
    lens = null,
    onShow = null,
    onRest = null,
  }) {
    const springs = createSprings(SPRINGS);
    let maskId;
    do {
      maskId = `liquid-mask-${++filterCount}`;
    } while (document.getElementById(maskId));
    const maskSvg = svgNode("svg", { width: 0, height: 0, "aria-hidden": "true", focusable: "false" });
    maskSvg.style.cssText = "position:absolute;width:0;height:0;overflow:hidden;pointer-events:none";
    const mask = svgNode("mask", {
      id: maskId,
      maskUnits: "userSpaceOnUse",
      maskContentUnits: "userSpaceOnUse",
      x: 0,
      y: 0,
      "mask-type": "alpha",
    });
    const maskPath = svgNode("path", { fill: "white" });
    mask.append(maskPath);
    maskSvg.append(mask);
    root.append(maskSvg);
    let geometry = null;
    let frame = 0;
    let resizeFrame = 0;
    let fadeFrame = 0;
    let lastTime = 0;
    let open = false;
    let moving = false;
    let expanded = false;
    let drawn = false; // the renderer draws this motion

    // Below the trigger, unless the panel only fits above it (or hides less there).
    function choosePlacement() {
      panel.dataset.placement = "bottom";
      const below = panel.getBoundingClientRect();
      const limit = window.innerHeight - EDGE;
      const overflowBelow = below.bottom - limit;
      if (overflowBelow <= 0) return;
      panel.dataset.placement = "top";
      const overflowAbove = EDGE - panel.getBoundingClientRect().top;
      if (overflowAbove > 0 && overflowAbove >= overflowBelow) panel.dataset.placement = "bottom";
    }

    // Trigger, landing place and the box that covers both, in root px. The
    // panel must be in its own box.
    function measure() {
      choosePlacement();
      const rootBox = root.getBoundingClientRect();
      const triggerBox = trigger.getBoundingClientRect();
      const panelBox = panel.getBoundingClientRect();
      // Layout size, so a pressed trigger does not skew it.
      const width = trigger.offsetWidth || triggerBox.width;
      const height = trigger.offsetHeight || triggerBox.height;
      const left = triggerBox.left + triggerBox.width / 2 - rootBox.left - width / 2;
      const top = triggerBox.top + triggerBox.height / 2 - rootBox.top - height / 2;
      const t = { left, top, width, height, right: left + width, bottom: top + height };
      const pw = panel.offsetWidth;
      const ph = panel.offsetHeight;
      const pl = panelBox.left - rootBox.left;
      const pt = panelBox.top - rootBox.top;
      const p = { left: pl, top: pt, width: pw, height: ph, right: pl + pw, bottom: pt + ph };

      const boxLeft = Math.min(t.left, p.left) - BLOB_PADDING;
      const boxTop = Math.min(t.top, p.top) - BLOB_PADDING;
      const boxRight = Math.max(t.right, p.right) + BLOB_PADDING;
      const boxBottom = Math.max(t.bottom, p.bottom) + BLOB_PADDING;

      geometry = {
        placement: panel.dataset.placement,
        neckK: Math.max(8, Math.min(width, height) * 0.8),
        padding: readPadding(getComputedStyle(panel)),
        trigger: {
          ...t,
          cx: t.left + width / 2,
          cy: t.top + height / 2,
          hw: width / 2,
          hh: height / 2,
          r: readRadius(trigger, width, height),
          n: readCorner(trigger),
        },
        panel: {
          ...p,
          cx: p.left + p.width / 2,
          cy: p.top + p.height / 2,
          hw: p.width / 2,
          hh: p.height / 2,
          r: readRadius(panel, p.width, p.height),
          n: readCorner(panel),
        },
        box: {
          left: boxLeft,
          top: boxTop,
          width: Math.ceil(boxRight - boxLeft),
          height: Math.ceil(boxBottom - boxTop),
        },
      };
    }

    // The glass where the panel lands, while its box is the larger one.
    function landing() {
      const box = panel.getBoundingClientRect();
      const { box: b, panel: p } = geometry;
      return new DOMRect(box.left + p.left - b.left, box.top + p.top - b.top, p.width, p.height);
    }

    // The box grows over the trigger, the panel and the room around them; the
    // padding grows with it, so the content stays where it lands.
    function expand() {
      if (expanded) return;
      expanded = true;
      const { box, panel: p, padding } = geometry;
      const { style } = panel;
      style.left = `${box.left}px`;
      style.top = `${box.top}px`;
      style.right = "auto";
      style.bottom = "auto";
      style.boxSizing = "border-box";
      style.width = `${box.width}px`;
      style.paddingTop = `${padding.top + p.top - box.top}px`;
      style.paddingRight = `${padding.right + box.left + box.width - p.right}px`;
      style.paddingBottom = `${padding.bottom + box.top + box.height - p.bottom}px`;
      style.paddingLeft = `${padding.left + p.left - box.left}px`;
      mask.setAttribute("width", String(box.width));
      mask.setAttribute("height", String(box.height));
      style.maskImage = `url("#${maskId}")`;
      setGlassArea(panel, landing);
    }

    function collapse() {
      if (!expanded) return;
      expanded = false;
      for (const name of EXPANDED) panel.style.removeProperty(name);
      setGlassArea(panel, null);
    }

    function setTarget(isOpen) {
      const { cx, cy, hw, hh, r } = isOpen ? geometry.panel : geometry.trigger;
      springs.set({ cx, cy, hw, hh, r, shape: isOpen ? 1 : 0 });
    }

    function render() {
      const s = springs.value;
      const { trigger: t, panel: target, box } = geometry;
      const progress = clamp(s.shape);
      const neck = geometry.neckK * 4 * progress * (1 - progress);
      const radius = morphRadius(progress, s.r, s.hw, s.hh);
      const corner = t.n + (target.n - t.n) * progress;
      const field = (x, y) =>
        smin(
          sdRoundRect(x, y, t.cx, t.cy, t.hw, t.hh, t.r, t.n),
          sdRoundRect(x, y, s.cx, s.cy, s.hw, s.hh, radius, corner),
          neck,
        );
      const points = traceOutline(field, s.cx, s.cy, Math.hypot(box.width, box.height) + WALK_STEP);
      const path = buildPath(points, -box.left, -box.top);
      // The mask clips Chromium's backdrop layer; clip-path keeps hit testing
      // on the same outline while the panel morphs.
      maskPath.setAttribute("d", path);
      panel.style.clipPath = `path("${path}")`;
      if (!drawn) return;

      // The same shape for the renderer, in the panel's box. Once the shape
      // lets go of its trigger, only the panel's side is drawn.
      const linked = holds(field, t, s);
      renderer.setShape(panel, {
        rect: { cx: s.cx - box.left, cy: s.cy - box.top, hw: s.hw, hh: s.hh, r: radius, n: corner },
        trigger: linked ? { cx: t.cx - box.left, cy: t.cy - box.top, hw: t.hw, hh: t.hh, r: t.r, n: t.n } : null,
        neck,
      });
      renderer.update();
    }

    // Without the renderer, the rim lens bends in once the panel's own box is back.
    function fadeLens(on) {
      cancelAnimationFrame(fadeFrame);
      fadeFrame = 0;
      if (!lens) return;
      if (!on || reduceMotion.matches) {
        lens.setFade(on ? 1 : 0);
        return;
      }
      const start = performance.now();
      const step = (now) => {
        const t = clamp((now - start) / LENS_FADE);
        lens.setFade(1 - (1 - t) ** 3);
        fadeFrame = t < 1 ? requestAnimationFrame(step) : 0;
      };
      fadeFrame = requestAnimationFrame(step);
    }

    // While the shape moves, the adapter holds the panel's decision. Without
    // the renderer, the edge and the rim lens step aside until it rests.
    function startMoving() {
      cancelAnimationFrame(fadeFrame);
      fadeFrame = 0;
      if (moving) return;
      moving = true;
      drawn = Boolean(renderer?.active);
      panel.toggleAttribute("data-glass-hold", true);
      panel.toggleAttribute("data-liquid-edgeless", !drawn);
      if (!drawn) lens?.setFade(0);
    }

    function stopMoving() {
      moving = false;
      panel.removeAttribute("data-glass-hold");
      panel.removeAttribute("data-liquid-edgeless");
    }

    function finishClose() {
      stopMoving();
      collapse();
      panel.removeAttribute("data-open");
      delete panel.dataset.content;
      if (renderer) {
        renderer.setShape(panel, null);
        renderer.update();
      }
    }

    // Keep the renderer's masked outline at rest so its rim and glare stay
    // continuous. The CSS fallback returns to native bounds and fades its lens in.
    function settle() {
      if (!open) {
        finishClose();
        return;
      }
      stopMoving();
      if (!drawn) {
        collapse();
        renderer?.setShape(panel, null);
        renderer?.update();
        fadeLens(true);
      }
      onRest?.();
    }

    function tick(now) {
      frame = 0;
      const dt = Math.min((now - lastTime) / 1000, MAX_FRAME_DT) || SUB_DT;
      lastTime = now;
      const steps = Math.max(1, Math.ceil(dt / SUB_DT));
      const h = dt / steps;

      for (let i = 0; i < steps; i += 1) springs.step(h);

      if (springs.atRest()) {
        springs.snap();
        render();
        settle();
        return;
      }

      render();
      frame = requestAnimationFrame(tick);
    }

    function kick() {
      if (reduceMotion.matches) {
        cancelAnimationFrame(frame);
        frame = 0;
        springs.snap();
        render();
        settle();
        return;
      }
      if (frame) return;
      lastTime = performance.now();
      frame = requestAnimationFrame(tick);
    }

    // Far items arrive first; near items leave first.
    function reveal(state) {
      if (state === "in") {
        const items = [...panel.children].filter((child) => !child.matches(".glass-over"));
        const opensBelow = geometry.placement !== "top";
        items.forEach((item, index) => {
          const farRank = opensBelow ? items.length - index : index + 1;
          const nearRank = opensBelow ? index + 1 : items.length - index;
          item.style.setProperty("--in-delay", `${8 + Math.min(farRank, 8) * 12}ms`);
          item.style.setProperty("--out-delay", `${Math.min(nearRank, 8) * 16}ms`);
        });
      }
      panel.dataset.content = state;
    }

    function openPanel() {
      if (open) return;
      open = true;
      const fromRest = !moving;
      collapse();
      panel.toggleAttribute("data-open", true);
      measure();
      onShow?.();
      startMoving();
      expand();
      if (fromRest) {
        setTarget(false);
        springs.snap();
      }
      render();
      setTarget(true);
      reveal("in");
      kick();
    }

    function closePanel({ instant = false } = {}) {
      if (!open) return;
      open = false;
      startMoving();
      reveal("out");
      setTarget(false);
      if (instant) {
        cancelAnimationFrame(frame);
        frame = 0;
        springs.snap();
        finishClose();
        return;
      }
      // Recreate the morphing box from the panel's native resting bounds.
      if (!expanded) {
        expand();
        render();
      }
      kick();
    }

    function refresh() {
      if (!panel.hasAttribute("data-open") || !panel.getClientRects().length) return;
      const keep = expanded;
      collapse();
      measure();
      setTarget(open);
      if (!moving) springs.snap();
      if (keep) {
        expand();
        render();
      }
      if (moving) kick();
    }

    window.addEventListener(
      "resize",
      () => {
        if (resizeFrame) return;
        resizeFrame = requestAnimationFrame(() => {
          resizeFrame = 0;
          refresh();
        });
      },
      { passive: true, signal: events.signal },
    );

    return {
      open: openPanel,
      close: closePanel,
      isOpen: () => open,
      refresh,
      // Stops the motion and leaves the panel closed.
      destroy() {
        open = false;
        for (const id of [frame, resizeFrame, fadeFrame]) cancelAnimationFrame(id);
        frame = 0;
        resizeFrame = 0;
        fadeFrame = 0;
        if (panel.hasAttribute("data-open")) finishClose();
        maskSvg.remove();
      },
    };
  }

  /* -------------------------------------------------------------------------- */
  /* The navigation                                                             */
  /* -------------------------------------------------------------------------- */

  // Off the critical path: the shaders and the photo's texture, before the
  // first open.
  function whenIdle(task) {
    if ("requestIdleCallback" in window) window.requestIdleCallback(task, { timeout: 1500 });
    else window.setTimeout(task, 200);
  }

  /**
   * The account menu and the site menu. Each [data-dropdown] panel, opened by
   * the [data-dropdown-toggle] whose aria-controls names it, stretches out of
   * its button and is glass all the way, drawn by
   * the renderer like the bar. It takes its decision at once where it lands,
   * before it moves, so it opens in its final state. Opening one closes the
   * other. Choosing a link or Escape closes it and returns focus to its button;
   * a press outside closes it too. A menu opens above its button when it
   * cannot fit below it in the viewport.
   */
  function initMenus(glass) {
    const pairs = [...scope.querySelectorAll("[data-dropdown-toggle]")]
      .map((toggle) => ({ toggle, panel: document.getElementById(toggle.getAttribute("aria-controls")) }))
      .filter(({ panel }) => panel?.hasAttribute("data-dropdown"));
    if (!pairs.length) return [];
    const { signal } = events;

    for (const pair of pairs) {
      pair.liquid = createLiquidPanel({
        root: pair.panel.closest("[data-site-header]") || pair.panel.parentElement,
        trigger: pair.toggle,
        panel: pair.panel,
        renderer: glass.renderer,
        lens: glass.lensFor(pair.panel),
        onShow: () => glass.adapter.decideFor(pair.panel, { animate: false }),
        onRest: () => glass.adapter.decideFor(pair.panel),
      });
    }

    const isOpen = ({ toggle }) => toggle.getAttribute("aria-expanded") === "true";
    function setOpen(pair, open, { focus = false } = {}) {
      pair.toggle.setAttribute("aria-expanded", String(open));
      pair.panel.inert = !open;
      if (open) {
        for (const other of pairs) if (other !== pair && isOpen(other)) setOpen(other, false);
        pair.liquid.open();
        return;
      }
      pair.liquid.close();
      if (focus) pair.toggle.focus();
    }

    for (const pair of pairs) {
      pair.toggle.addEventListener("click", () => setOpen(pair, !isOpen(pair)), { signal });
      setOpen(pair, false);
      pair.panel.addEventListener(
        "click",
        (event) => {
          if (event.target.closest("a[href]")) setOpen(pair, false, { focus: true });
        },
        { signal },
      );
    }

    document.addEventListener(
      "keydown",
      (event) => {
        if (event.key !== "Escape") return;
        const open = pairs.find(isOpen);
        if (open) setOpen(open, false, { focus: true });
      },
      { signal },
    );
    document.addEventListener(
      "pointerdown",
      (event) => {
        if (!(event.target instanceof Element)) return;
        for (const pair of pairs) {
          if (!isOpen(pair)) continue;
          if (pair.panel.contains(event.target) || pair.toggle.contains(event.target)) continue;
          setOpen(pair, false);
        }
      },
      { signal },
    );

    return pairs.map(({ liquid }) => liquid);
  }

  /**
   * One highlight glides between the bar's links under the pointer (or keyboard
   * focus) and fades when it leaves them. It appears in place, then slides from
   * link to link.
   */
  function initNavHover() {
    const { signal } = events;
    for (const nav of scope.querySelectorAll(".site-nav")) {
      const list = nav.querySelector(".nav-links");
      const pill = nav.querySelector("[data-nav-hover]");
      const links = list ? [...list.querySelectorAll(".nav-link")] : [];
      if (!pill || !links.length) continue;

      let current = null;
      const place = (link) => {
        const navBox = nav.getBoundingClientRect();
        const box = link.getBoundingClientRect();
        pill.style.width = `${box.width}px`;
        pill.style.height = `${box.height}px`;
        pill.style.transform = `translate3d(${box.left - navBox.left}px, ${box.top - navBox.top}px, 0)`;
      };
      const show = (link) => {
        if (link === current) return;
        if (current) {
          place(link);
        } else {
          pill.toggleAttribute("data-instant", true);
          place(link);
          void pill.offsetWidth; // land before the slide comes back
          pill.toggleAttribute("data-instant", false);
        }
        current = link;
        pill.toggleAttribute("data-shown", true);
      };
      const hide = () => {
        current = null;
        pill.toggleAttribute("data-shown", false);
      };

      for (const link of links) {
        link.addEventListener(
          "pointerenter",
          (event) => {
            if (event.pointerType !== "touch") show(link);
          },
          { signal },
        );
        link.addEventListener(
          "focus",
          () => {
            if (link.matches(":focus-visible")) show(link);
          },
          { signal },
        );
      }
      list.addEventListener(
        "pointerleave",
        (event) => {
          if (event.pointerType !== "touch") hide();
        },
        { signal },
      );
      list.addEventListener(
        "focusout",
        (event) => {
          if (!list.contains(event.relatedTarget)) hide();
        },
        { signal },
      );
      const observer = new ResizeObserver(() => {
        if (current) place(current);
      });
      observer.observe(list);
      observers.push(observer);
      nav.toggleAttribute("data-nav-hover-ready", true);
    }
  }

  /* -------------------------------------------------------------------------- */
  /* Setup                                                                      */
  /* -------------------------------------------------------------------------- */

  // One renderer over the wallpaper ([data-wallpaper]) draws every surface's
  // bend and edge, so the bar and its menus look alike at rest and in motion.
  // Without WebGL the SVG rim lens (Chromium) and the CSS edge stay.
  const backdrop = scope.querySelector("[data-wallpaper]");
  const glass = createLiquidGlass(scope, {
    renderer: backdrop ? ({ surfaces }) => createGlassRenderer({ backdrop, surfaces }) : null,
  });
  const menus = initMenus(glass);
  initNavHover();

  // Read the wallpaper photo for the material's initial adaptation.
  async function readImage(image) {
    if (!image.complete) await image.decode().catch(() => undefined);
    if (events.signal.aborted) return;
    // Read the pixels from a plain copy of the chosen file, so the srcset
    // density never changes the coordinates the sampler works in. A photo
    // from another origin is read the way it was loaded (crossorigin).
    const pixels = new Image();
    if (image.crossOrigin !== null) pixels.crossOrigin = image.crossOrigin;
    pixels.src = image.currentSrc || image.src;
    await pixels.decode().catch(() => undefined);
    if (events.signal.aborted) return;

    const sampler = createImageSampler(image, { source: pixels });
    sampler.draw();
    glass.setSampler(sampler);
    glass.ready();
    // The menus' canvases and the photo's texture, before the first open.
    whenIdle(() => {
      if (!events.signal.aborted) glass.renderer?.prepare();
    });
  }

  // Removes the canvases, the lens filters, the listeners and the observers.
  // Call it before the navigation leaves the page.
  function destroy() {
    events.abort();
    for (const observer of observers) observer.disconnect();
    for (const menu of menus) menu.destroy();
    glass.destroy();
  }

  const image = backdrop?.querySelector("img");
  if (image) readImage(image);
  else glass.ready();

  return { destroy };
}

// Start it once the markup is in the page.
if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", () => liquidGlassNavigation(), { once: true });
} else {
  liquidGlassNavigation();
}

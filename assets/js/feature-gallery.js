/* ============================================================
   FEATURED PROJECT — 3D flythrough gallery (vanilla three.js port
   of a React/@react-three/fiber "InfiniteGallery" component)
   ============================================================ */
import * as THREE from "three";

const IMAGES = [
  { src: "assets/img/project/qerja/qerja.png", alt: "Qerja" },
  { src: "assets/img/project/Bukuku/bukuku.png", alt: "Bukuku" },
  { src: "assets/img/project/nyapii/nyapii.png", alt: "Nyapii.id" },
  { src: "assets/img/project/Brock%20uni/brock%20uni.png", alt: "Brock University" },
  { src: "assets/img/project/Erika/erika.png", alt: "Erika RMS" },
  { src: "assets/img/project/Jobs.id%20jobfair/jobs.id%20jobfair.png", alt: "Jobs.id Jobfair" },
  { src: "assets/img/project/Jastipxpress/jastipxpress.png", alt: "Jastipxpress" },
  { src: "assets/img/project/Jobs.id%20rms/jobs.id%20rms.png", alt: "Jobs.id RMS" },
  { src: "assets/img/project/education%20platform/education%20platform.png", alt: "Education Platform" },
  { src: "assets/img/project/qazwa/qazwa.png", alt: "Qazwa" },
  { src: "assets/img/project/calo%20app/calo%20app.png", alt: "Calo App" },
  { src: "assets/img/project/battery%20app/battery%20app.png", alt: "Battery App" },
  { src: "assets/img/project/karir/karir.png", alt: "Karir.com Revamp" },
  { src: "assets/img/project/Bukopin/bukopin.png", alt: "NGBS Bank Bukopin" },
  { src: "assets/img/project/Dynavolt%20battery/dynavolt%20battery.png", alt: "Dynavolt Battery" },
  { src: "assets/img/project/Space%20vpn/space%20vpn.png", alt: "Space VPN" },
];

const DEPTH_RANGE = 50;
const VISIBLE_COUNT = 10;
const MAX_H_OFFSET = 8;
const MAX_V_OFFSET = 8;
const PLANE_BASE_SIZE = 2.8;

const VERTEX_SHADER = `
  uniform float scrollForce;
  uniform float time;
  uniform float isHovered;
  varying vec2 vUv;

  void main() {
    vUv = uv;

    vec3 pos = position;

    float curveIntensity = scrollForce * 0.3;
    float distanceFromCenter = length(pos.xy);
    float curve = distanceFromCenter * distanceFromCenter * curveIntensity;

    float ripple1 = sin(pos.x * 2.0 + scrollForce * 3.0) * 0.02;
    float ripple2 = sin(pos.y * 2.5 + scrollForce * 2.0) * 0.015;
    float clothEffect = (ripple1 + ripple2) * abs(curveIntensity) * 2.0;

    float flagWave = 0.0;
    if (isHovered > 0.5) {
      float wavePhase = pos.x * 3.0 + time * 8.0;
      float waveAmplitude = sin(wavePhase) * 0.1;
      float dampening = smoothstep(-0.5, 0.5, pos.x);
      flagWave = waveAmplitude * dampening;
      float secondaryWave = sin(pos.x * 5.0 + time * 12.0) * 0.03 * dampening;
      flagWave += secondaryWave;
    }

    pos.z -= (curve + clothEffect + flagWave);

    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const FRAGMENT_SHADER = `
  uniform sampler2D map;
  uniform float opacity;
  uniform float blurAmount;
  uniform float scrollForce;
  varying vec2 vUv;
  out vec4 fragColor;

  void main() {
    vec4 color = texture2D(map, vUv);

    if (blurAmount > 0.0) {
      vec2 texelSize = 1.0 / vec2(textureSize(map, 0));
      vec4 blurred = vec4(0.0);
      float total = 0.0;

      for (float x = -2.0; x <= 2.0; x += 1.0) {
        for (float y = -2.0; y <= 2.0; y += 1.0) {
          vec2 offset = vec2(x, y) * texelSize * blurAmount;
          float weight = 1.0 / (1.0 + length(vec2(x, y)));
          blurred += texture2D(map, vUv + offset) * weight;
          total += weight;
        }
      }
      color = blurred / total;
    }

    float curveHighlight = abs(scrollForce) * 0.05;
    color.rgb += vec3(curveHighlight * 0.1);

    fragColor = vec4(color.rgb, color.a * opacity);
  }
`;

const FADE = { fadeIn: { start: 0.05, end: 0.25 }, fadeOut: { start: 0.4, end: 0.43 } };
const BLUR = { blurIn: { start: 0.0, end: 0.1 }, blurOut: { start: 0.4, end: 0.43 }, maxBlur: 8.0 };

function createClothMaterial() {
  return new THREE.ShaderMaterial({
    glslVersion: THREE.GLSL3,
    transparent: true,
    uniforms: {
      map: { value: null },
      opacity: { value: 1 },
      blurAmount: { value: 0 },
      scrollForce: { value: 0 },
      time: { value: 0 },
      isHovered: { value: 0 },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
  });
}

function fadeOpacity(t) {
  if (t >= FADE.fadeIn.start && t <= FADE.fadeIn.end) {
    return (t - FADE.fadeIn.start) / (FADE.fadeIn.end - FADE.fadeIn.start);
  }
  if (t < FADE.fadeIn.start) return 0;
  if (t >= FADE.fadeOut.start && t <= FADE.fadeOut.end) {
    return 1 - (t - FADE.fadeOut.start) / (FADE.fadeOut.end - FADE.fadeOut.start);
  }
  if (t > FADE.fadeOut.end) return 0;
  return 1;
}

function blurAmount(t) {
  if (t >= BLUR.blurIn.start && t <= BLUR.blurIn.end) {
    return BLUR.maxBlur * (1 - (t - BLUR.blurIn.start) / (BLUR.blurIn.end - BLUR.blurIn.start));
  }
  if (t < BLUR.blurIn.start) return BLUR.maxBlur;
  if (t >= BLUR.blurOut.start && t <= BLUR.blurOut.end) {
    return BLUR.maxBlur * ((t - BLUR.blurOut.start) / (BLUR.blurOut.end - BLUR.blurOut.start));
  }
  if (t > BLUR.blurOut.end) return BLUR.maxBlur;
  return 0;
}

function buildSpatialPositions(count) {
  const positions = [];
  for (let i = 0; i < count; i++) {
    const horizontalAngle = (i * 2.618) % (Math.PI * 2);
    const verticalAngle = (i * 1.618 + Math.PI / 3) % (Math.PI * 2);
    const horizontalRadius = (i % 3) * 1.2;
    const verticalRadius = ((i + 1) % 4) * 0.8;
    const x = (Math.sin(horizontalAngle) * horizontalRadius * MAX_H_OFFSET) / 3;
    const y = (Math.cos(verticalAngle) * verticalRadius * MAX_V_OFFSET) / 4;
    positions.push({ x, y });
  }
  return positions;
}

function supportsWebGL2() {
  try {
    return !!document.createElement("canvas").getContext("webgl2");
  } catch (e) {
    return false;
  }
}

function renderFallback(container) {
  container.classList.add("fg-fallback");
  const grid = document.createElement("div");
  grid.className = "fg-fallback-grid";
  IMAGES.forEach((img) => {
    const el = document.createElement("img");
    el.src = img.src;
    el.alt = img.alt;
    el.loading = "lazy";
    grid.appendChild(el);
  });
  container.appendChild(grid);
}

function initGallery(container) {
  const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
  renderer.setClearColor(0x000000, 1);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  container.appendChild(renderer.domElement);
  container.tabIndex = 0;

  const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 100);
  camera.position.set(0, 0, 0);

  const scene = new THREE.Scene();

  const spatialPositions = buildSpatialPositions(VISIBLE_COUNT);
  const totalImages = IMAGES.length;

  const planes = Array.from({ length: VISIBLE_COUNT }, (_, i) => ({
    z: (DEPTH_RANGE / VISIBLE_COUNT) * i,
    imageIndex: i % totalImages,
    x: spatialPositions[i].x,
    y: spatialPositions[i].y,
    mesh: null,
    material: null,
    aspect: 1,
  }));

  const loader = new THREE.TextureLoader();
  const textures = [];

  Promise.all(
    IMAGES.map(
      (img, i) =>
        new Promise((resolve) => {
          loader.load(
            img.src,
            (texture) => {
              texture.colorSpace = THREE.SRGBColorSpace;
              textures[i] = texture;
              resolve(texture);
            },
            undefined,
            () => resolve(null)
          );
        })
    )
  ).then(() => {
    planes.forEach((plane) => {
      const material = createClothMaterial();
      const texture = textures[plane.imageIndex];
      if (texture) {
        material.uniforms.map.value = texture;
        plane.aspect = texture.image ? texture.image.width / texture.image.height : 1;
      }
      const scale = plane.aspect > 1 ? [PLANE_BASE_SIZE * plane.aspect, PLANE_BASE_SIZE, 1] : [PLANE_BASE_SIZE, PLANE_BASE_SIZE / plane.aspect, 1];
      const geometry = new THREE.PlaneGeometry(1, 1, 32, 32);
      const mesh = new THREE.Mesh(geometry, material);
      mesh.scale.set(...scale);
      mesh.position.set(plane.x, plane.y, plane.z - DEPTH_RANGE / 2);
      scene.add(mesh);
      plane.mesh = mesh;
      plane.material = material;
    });
    startLoop();
  });

  let scrollVelocity = 0;
  let autoPlay = true;
  let lastInteraction = Date.now();
  let hoveredMesh = null;

  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();

  function onWheel(e) {
    e.preventDefault();
    scrollVelocity += e.deltaY * 0.01;
    autoPlay = false;
    lastInteraction = Date.now();
  }

  function onKeyDown(e) {
    if (e.key === "ArrowUp" || e.key === "ArrowLeft") {
      scrollVelocity -= 2;
      autoPlay = false;
      lastInteraction = Date.now();
    } else if (e.key === "ArrowDown" || e.key === "ArrowRight") {
      scrollVelocity += 2;
      autoPlay = false;
      lastInteraction = Date.now();
    }
  }

  let touchY = null;
  function onTouchStart(e) {
    touchY = e.touches[0].clientY;
  }
  function onTouchMove(e) {
    if (touchY === null) return;
    e.preventDefault();
    const delta = touchY - e.touches[0].clientY;
    scrollVelocity += delta * 0.05;
    touchY = e.touches[0].clientY;
    autoPlay = false;
    lastInteraction = Date.now();
  }
  function onTouchEnd() {
    touchY = null;
  }

  function onPointerMove(e) {
    const rect = container.getBoundingClientRect();
    pointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
  }

  container.addEventListener("wheel", onWheel, { passive: false });
  container.addEventListener("touchstart", onTouchStart, { passive: true });
  container.addEventListener("touchmove", onTouchMove, { passive: false });
  container.addEventListener("touchend", onTouchEnd, { passive: true });
  container.addEventListener("pointermove", onPointerMove);

  function enableKeys() {
    window.addEventListener("keydown", onKeyDown);
  }
  function disableKeys() {
    window.removeEventListener("keydown", onKeyDown);
  }
  container.addEventListener("pointerenter", enableKeys);
  container.addEventListener("pointerleave", disableKeys);
  container.addEventListener("focus", enableKeys);
  container.addEventListener("blur", disableKeys);

  const idleTimer = setInterval(() => {
    if (Date.now() - lastInteraction > 3000) autoPlay = true;
  }, 1000);

  const resizeObserver = new ResizeObserver(() => {
    const { clientWidth: w, clientHeight: h } = container;
    if (!w || !h) return;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  });
  resizeObserver.observe(container);

  const clock = new THREE.Clock();
  let rafId = null;
  let running = false;

  function startLoop() {
    if (running) return;
    running = true;
    clock.start();
    rafId = requestAnimationFrame(animate);
  }
  function stopLoop() {
    running = false;
    if (rafId) cancelAnimationFrame(rafId);
    rafId = null;
  }

  const intersectionObserver = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          if (textures.length) startLoop();
        } else {
          stopLoop();
        }
      });
    },
    { threshold: 0.05 }
  );
  intersectionObserver.observe(container);

  const totalRange = DEPTH_RANGE;
  const halfRange = totalRange / 2;
  const imageAdvance = totalImages > 0 ? VISIBLE_COUNT % totalImages || totalImages : 0;

  function animate() {
    if (!running) return;
    const delta = Math.min(clock.getDelta(), 0.1);
    const time = clock.getElapsedTime();

    if (autoPlay && !prefersReducedMotion) {
      scrollVelocity += 0.3 * delta;
    }
    scrollVelocity *= 0.95;

    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(planes.map((p) => p.mesh).filter(Boolean));
    const newHovered = hits.length ? hits[0].object : null;
    if (newHovered !== hoveredMesh) {
      if (hoveredMesh) hoveredMesh.material.uniforms.isHovered.value = 0;
      if (newHovered) newHovered.material.uniforms.isHovered.value = 1;
      hoveredMesh = newHovered;
    }

    planes.forEach((plane) => {
      let newZ = plane.z + scrollVelocity * delta * 10;
      let wrapsForward = 0;
      let wrapsBackward = 0;

      if (newZ >= totalRange) {
        wrapsForward = Math.floor(newZ / totalRange);
        newZ -= totalRange * wrapsForward;
      } else if (newZ < 0) {
        wrapsBackward = Math.ceil(-newZ / totalRange);
        newZ += totalRange * wrapsBackward;
      }

      if (wrapsForward > 0 && imageAdvance > 0) {
        plane.imageIndex = (plane.imageIndex + wrapsForward * imageAdvance) % totalImages;
      }
      if (wrapsBackward > 0 && imageAdvance > 0) {
        const step = plane.imageIndex - wrapsBackward * imageAdvance;
        plane.imageIndex = ((step % totalImages) + totalImages) % totalImages;
      }

      plane.z = ((newZ % totalRange) + totalRange) % totalRange;

      const worldZ = plane.z - halfRange;
      const normalizedPosition = plane.z / totalRange;

      const opacity = Math.max(0, Math.min(1, fadeOpacity(normalizedPosition)));
      const blur = Math.max(0, Math.min(BLUR.maxBlur, blurAmount(normalizedPosition)));

      const material = plane.material;
      if (material) {
        material.uniforms.time.value = time;
        material.uniforms.scrollForce.value = scrollVelocity;
        material.uniforms.opacity.value = opacity;
        material.uniforms.blurAmount.value = blur;

        const texture = textures[plane.imageIndex];
        if (texture && material.uniforms.map.value !== texture) {
          material.uniforms.map.value = texture;
          plane.aspect = texture.image ? texture.image.width / texture.image.height : 1;
          const scale = plane.aspect > 1 ? [PLANE_BASE_SIZE * plane.aspect, PLANE_BASE_SIZE, 1] : [PLANE_BASE_SIZE, PLANE_BASE_SIZE / plane.aspect, 1];
          plane.mesh.scale.set(...scale);
        }
      }

      if (plane.mesh) {
        plane.mesh.position.set(plane.x, plane.y, worldZ);
      }
    });

    renderer.render(scene, camera);
    rafId = requestAnimationFrame(animate);
  }
}

function boot() {
  const container = document.getElementById("feature-gallery");
  if (!container) return;

  if (!supportsWebGL2()) {
    renderFallback(container);
    return;
  }

  initGallery(container);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", boot);
} else {
  boot();
}

import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { storyScrollState, smoothstep, lerp, clamp01 } from '../state/storyStore'

const WAVE_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uCurl;
  uniform float uLayerOffset;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;
  varying float vCrestFactor;
  varying float vDepth;
  varying float vRidge;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  vec3 computeWavePoint(vec2 uv) {
    float x = (uv.x - 0.5) * 116.0;
    float s = uv.y;

    float spanNorm = (uv.x - 0.5) * 2.0;
    // Dramatic tall arch peaking right behind & above the skyline
    float archProfile = 1.0 - 0.24 * spanNorm * spanNorm;

    // Multi-scale organic rolling ocean swells & vertical sculptural ribs
    float n1 = noise(vec2(x * 0.055 + uTime * 0.14, s * 2.0 - uTime * 0.16));
    float n2 = noise(vec2(x * 0.16 - uTime * 0.20, s * 4.5 + uTime * 0.10));
    float swellNoise = (n1 - 0.5) * 5.0 + (n2 - 0.5) * 2.2;

    // Sculpted rising storm wall (0 -> 0.72) curling forward into a heavy barrel lip (0.72 -> 1.0)
    float rise = sin(clamp(s, 0.0, 1.0) * 2.18);
    float wall = pow(max(0.0001, rise), 1.15);
    float lipT = smoothstep(0.60, 1.0, s);
    float lipCurve = sin(lipT * 1.5707963);

    float localHeight = (uWaveHeight * archProfile + swellNoise * smoothstep(0.05, 0.75, s)) * (0.04 + 0.96 * wall);
    localHeight -= lipT * lipT * uWaveHeight * 0.22 * uCurl;
    localHeight += sin(x * 0.17 + uTime * 1.2 + s * 3.8) * 1.05 * (0.28 + s);

    float z = mix(-24.0, 0.0, smoothstep(0.0, 0.72, s));
    z += lipCurve * (14.5 * uCurl + uLayerOffset * 0.65);
    z += spanNorm * spanNorm * 6.0;
    z += sin(x * 0.13 - uTime * 0.8 + s * 4.5) * 2.1;
    z += (n2 - 0.5) * 1.6 * s;
    z -= uLayerOffset * 2.8;

    return vec3(x, max(-0.4, localHeight), z);
  }

  void main() {
    vUv = uv;
    vec3 p = computeWavePoint(uv);

    float eps = 0.01;
    vec3 px = computeWavePoint(vec2(uv.x < 0.98 ? uv.x + eps : uv.x - eps, uv.y));
    vec3 py = computeWavePoint(vec2(uv.x, uv.y < 0.98 ? uv.y + eps : uv.y - eps));
    vec3 tx = uv.x < 0.98 ? px - p : p - px;
    vec3 ty = uv.y < 0.98 ? py - p : p - py;
    vec3 n = normalize(cross(ty, tx));

    vec4 worldPos = modelMatrix * vec4(p, 1.0);
    vWorldPos = worldPos.xyz;
    vNormalDir = normalize(mat3(modelMatrix) * n);
    vCrestFactor = smoothstep(0.45, 0.94, uv.y);
    vDepth = uv.y;
    vRidge = sin(uv.x * 26.0 + uTime * 0.6 + uv.y * 5.0) * 0.5 + 0.5;

    gl_Position = projectionMatrix * viewMatrix * worldPos;
  }
`

const WAVE_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uCyanShift;
  uniform vec3 uDeepColor;
  uniform vec3 uMidColor;
  uniform vec3 uCrestColor;
  uniform vec3 uFoamColor;
  uniform float uIsInnerLayer;

  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying vec3 vNormalDir;
  varying float vCrestFactor;
  varying float vDepth;
  varying float vRidge;

  float hash(vec2 p) {
    return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
  }

  float noise(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x),
      mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x),
      f.y
    );
  }

  float fbm(vec2 p) {
    float v = 0.58 * noise(p);
    p = p * 2.15 + vec2(3.1, -1.7);
    v += 0.34 * noise(p);
    return v;
  }

  void main() {
    vec3 N = normalize(gl_FrontFacing ? vNormalDir : -vNormalDir);
    vec3 V = normalize(cameraPosition - vWorldPos);

    // Subtle organic liquid surface distortion for glassy refraction shimmer
    float ripple1 = fbm(vec2(vUv.x * 20.0 + uTime * 0.18, vUv.y * 12.0 - uTime * 0.44));
    float ripple2 = fbm(vec2(vUv.x * 36.0 - uTime * 0.24, vUv.y * 22.0 + uTime * 0.22));
    vec3 perturbedN = normalize(N + vec3((ripple1 - 0.5) * 0.52, (ripple2 - 0.5) * 0.42, (ripple1 - ripple2) * 0.34));

    float fresnel = pow(max(0.0001, 1.0 - max(0.0, dot(perturbedN, V))), 2.15);

    // Dramatic angled moonlight casting deep storm-blue troughs and crisp wet silver-blue ridges
    vec3 keyLight = normalize(vec3(-0.48, 0.68, 0.52));
    vec3 backLight = normalize(vec3(0.35, 0.36, -0.86));
    float ndl = dot(perturbedN, keyLight);
    float diff = smoothstep(-0.35, 0.85, ndl);
    vec3 H = normalize(keyLight + V);
    float spec = pow(max(0.0001, dot(perturbedN, H)), 48.0);
    float sss = pow(max(0.0001, dot(V, -backLight)), 2.6) * (0.3 + 0.7 * vCrestFactor);

    // Restrained internal caustic streaks flowing upward along the wall
    float causticA = fbm(vec2(vUv.x * 16.0 - uTime * 0.12, vUv.y * 10.0 - uTime * 0.52));
    float causticB = fbm(vec2(vUv.x * 28.0 + uTime * 0.16, vUv.y * 16.0 - uTime * 0.38));
    float caustics = smoothstep(0.50, 0.88, causticA * 0.60 + causticB * 0.54);

    // Deep moody storm ocean palette (zero excessive neon!)
    vec3 deep = mix(uDeepColor, vec3(0.015, 0.11, 0.20), uCyanShift * 0.3);
    vec3 mid = mix(uMidColor, vec3(0.04, 0.24, 0.39), uCyanShift * 0.3);
    vec3 crest = mix(uCrestColor, vec3(0.14, 0.48, 0.62), uCyanShift * 0.35);

    // Strong vertical fold & trough shading for rich 3D volumetric realism
    vec3 waterColor = mix(deep, mid, smoothstep(0.08, 0.58, vDepth));
    waterColor *= 0.48 + 0.58 * diff + 0.16 * vRidge;
    waterColor = mix(waterColor, crest, smoothstep(0.52, 0.94, vCrestFactor) * (0.55 + 0.45 * diff));

    // Restrained subsurface scatter, caustic veins, and sharp moonlight glints
    waterColor += crest * (sss * 0.26 + caustics * (0.20 + 0.18 * vCrestFactor));
    waterColor += vec3(0.55, 0.78, 0.92) * spec * 0.68;
    waterColor += vec3(0.18, 0.52, 0.72) * fresnel * 0.42;

    // Subtle shadowed underside inside the curling lip
    float barrelShadow = 1.0 - smoothstep(0.76, 0.96, vUv.y) * 0.34;
    waterColor *= barrelShadow;

    // Refined white-silver breaking seafoam concentrated tightly along the curling crest lip
    float foamNoise = fbm(vec2(vUv.x * 30.0 + uTime * 0.16, vUv.y * 18.0 - uTime * 0.72));
    float crestLip = smoothstep(0.66, 0.88, vUv.y) * (1.0 - smoothstep(0.92, 1.0, vUv.y));
    float foamMask = smoothstep(0.38, 0.72, foamNoise + crestLip * 0.42) * smoothstep(0.64, 0.82, vUv.y);
    float laceMask = smoothstep(0.64, 0.88, ripple1 * 0.66 + ripple2 * 0.54) * smoothstep(0.28, 0.80, vUv.y) * 0.42;
    float totalFoam = clamp(foamMask * (1.0 - uIsInnerLayer * 0.35) + laceMask, 0.0, 0.90);

    vec3 finalColor = mix(waterColor, uFoamColor, totalFoam * 0.76);

    float edgeFadeX = smoothstep(0.0, 0.09, vUv.x) * (1.0 - smoothstep(0.91, 1.0, vUv.x));
    float edgeFadeBack = smoothstep(0.0, 0.10, vUv.y);
    float edgeFadeTip = 1.0 - smoothstep(0.88, 1.0, vUv.y);

    // Translucent glass-like water wall: clearly volumetric while architecture & UI remain readable
    float baseAlpha = uIsInnerLayer > 0.5
      ? mix(0.18, 0.38, fresnel * 0.45 + vCrestFactor * 0.45)
      : mix(0.34, 0.66, fresnel * 0.40 + vCrestFactor * 0.48);

    float alpha = (baseAlpha + totalFoam * 0.30 + spec * 0.20 + caustics * 0.08) * edgeFadeX * edgeFadeBack * edgeFadeTip * uOpacity;
    gl_FragColor = vec4(finalColor, clamp(alpha, 0.0, 0.84));
  }
`

const SWELL_VERTEX_SHADER = /* glsl */ `
  uniform float uTime;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWaveH;

  void main() {
    vUv = uv;
    vec3 p = position;
    float h = sin(p.x * 0.16 + uTime * 1.15) * 0.55
            + cos(p.y * 0.22 - uTime * 1.35) * 0.44
            + sin((p.x + p.y) * 0.09 + uTime * 0.75) * 0.35;
    p.z += h;
    vWaveH = h;
    vec4 wp = modelMatrix * vec4(p, 1.0);
    vWorldPos = wp.xyz;
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`

const SWELL_FRAGMENT_SHADER = /* glsl */ `
  uniform float uTime;
  uniform float uOpacity;
  uniform float uCyanShift;
  varying vec2 vUv;
  varying vec3 vWorldPos;
  varying float vWaveH;

  void main() {
    vec3 V = normalize(cameraPosition - vWorldPos);
    float sheen = pow(max(0.0001, 1.0 - max(0.0, abs(V.y))), 2.0);
    float ripple = smoothstep(0.34, 0.92, sin(vWorldPos.x * 0.42 + uTime * 0.75) * cos(vWorldPos.z * 0.36 - uTime * 0.92) * 0.5 + 0.5);

    vec3 deepCol = vec3(0.015, 0.06, 0.12);
    vec3 highlightCol = mix(vec3(0.08, 0.32, 0.50), vec3(0.08, 0.46, 0.58), uCyanShift * 0.55);
    vec3 col = mix(deepCol, highlightCol, sheen * 0.58 + ripple * 0.24 + clamp(vWaveH * 0.2 + 0.14, 0.0, 0.38));

    float distFade = 1.0 - smoothstep(22.0, 72.0, length(vWorldPos.xz));
    float alpha = (0.34 + sheen * 0.34 + ripple * 0.10) * distFade * uOpacity;
    gl_FragColor = vec4(col, alpha);
  }
`

const FOAM_VERTEX_SHADER = /* glsl */ `
  attribute float aScale;
  attribute float aPhase;
  uniform float uTime;
  uniform float uWaveHeight;
  uniform float uCurl;
  uniform float uOpacity;
  varying float vAlpha;

  void main() {
    vec3 p = position;
    float cycle = fract(aPhase + uTime * 0.15);
    float spanNorm = clamp(p.x / 56.0, -1.0, 1.0);
    float arch = 1.0 - 0.24 * spanNorm * spanNorm;

    // Hug the breaking crest lip tightly instead of scattering high into the black sky
    float yBase = uWaveHeight * arch * (0.74 + 0.10 * sin(aPhase * 12.0));
    float forwardBurst = cycle * (7.5 + 7.5 * uCurl);
    float drop = cycle * cycle * 9.5;

    p.y = max(1.0, yBase + sin(cycle * 3.14159) * 2.1 - drop + (p.y * 1.1));
    p.z = p.z + forwardBurst + 4.5 * uCurl;
    p.x += sin(uTime * 0.8 + aPhase * 30.0) * 1.2;

    vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
    gl_PointSize = aScale * (110.0 / max(10.0, -mvPos.z));
    vAlpha = sin(cycle * 3.14159) * uOpacity * (0.55 + 0.45 * (1.0 - abs(spanNorm)));
    gl_Position = projectionMatrix * mvPos;
  }
`

const FOAM_FRAGMENT_SHADER = /* glsl */ `
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - vec2(0.5);
    float d = length(c);
    if (d > 0.5) discard;
    float soft = 1.0 - smoothstep(0.05, 0.5, d);
    vec3 col = mix(vec3(0.32, 0.62, 0.78), vec3(0.80, 0.92, 0.98), soft);
    gl_FragColor = vec4(col, soft * soft * vAlpha * 0.34);
  }
`

interface OceanWaveProps {
  isCompact?: boolean
}

export function OceanWave({ isCompact = false }: OceanWaveProps) {
  const waveGroupRef = useRef<THREE.Group>(null)
  const floodPlaneRef = useRef<THREE.Mesh>(null)

  const { mainGeo, innerGeo, foamGeo, mainMat, innerMat, swellMat, foamMat } = useMemo(() => {
    const segX = isCompact ? 64 : 96
    const segY = isCompact ? 32 : 48
    const main = new THREE.PlaneGeometry(1, 1, segX, segY)
    const inner = new THREE.PlaneGeometry(1, 1, Math.floor(segX * 0.68), Math.floor(segY * 0.68))

    const count = isCompact ? 620 : 1200
    const positions = new Float32Array(count * 3)
    const scales = new Float32Array(count)
    const phases = new Float32Array(count)

    for (let i = 0; i < count; i++) {
      const r1 = Math.sin(i * 12.9898) * 43758.5453
      const r2 = Math.sin(i * 78.233) * 43758.5453
      const r3 = Math.sin(i * 39.425) * 43758.5453
      const fx = r1 - Math.floor(r1)
      const fy = r2 - Math.floor(r2)
      const fz = r3 - Math.floor(r3)

      positions[i * 3] = (fx - 0.5) * 96
      positions[i * 3 + 1] = (fy - 0.5) * 2.2
      positions[i * 3 + 2] = -fz * 3.5
      scales[i] = 0.7 + fy * 2.2
      phases[i] = fz
    }

    const foam = new THREE.BufferGeometry()
    foam.setAttribute('position', new THREE.BufferAttribute(positions, 3))
    foam.setAttribute('aScale', new THREE.BufferAttribute(scales, 1))
    foam.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1))

    const mMat = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWaveHeight: { value: 18 },
        uCurl: { value: 0.4 },
        uLayerOffset: { value: 0.0 },
        uOpacity: { value: 0.0 },
        uCyanShift: { value: 0.0 },
        uDeepColor: { value: new THREE.Color('#020f21') },
        uMidColor: { value: new THREE.Color('#073154') },
        uCrestColor: { value: new THREE.Color('#1d7aa3') },
        uFoamColor: { value: new THREE.Color('#b8dff0') },
        uIsInnerLayer: { value: 0.0 },
      },
    })

    const iMat = new THREE.ShaderMaterial({
      vertexShader: WAVE_VERTEX_SHADER,
      fragmentShader: WAVE_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      fog: false,
      side: THREE.DoubleSide,
      uniforms: {
        uTime: { value: 0 },
        uWaveHeight: { value: 18 },
        uCurl: { value: 0.4 },
        uLayerOffset: { value: 2.0 },
        uOpacity: { value: 0.0 },
        uCyanShift: { value: 0.0 },
        uDeepColor: { value: new THREE.Color('#041830') },
        uMidColor: { value: new THREE.Color('#0b426b') },
        uCrestColor: { value: new THREE.Color('#2c94bd') },
        uFoamColor: { value: new THREE.Color('#cbe8f5') },
        uIsInnerLayer: { value: 1.0 },
      },
    })

    const sMat = new THREE.ShaderMaterial({
      vertexShader: SWELL_VERTEX_SHADER,
      fragmentShader: SWELL_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      fog: false,
      uniforms: {
        uTime: { value: 0 },
        uOpacity: { value: 0.0 },
        uCyanShift: { value: 0.0 },
      },
    })

    const fMat = new THREE.ShaderMaterial({
      vertexShader: FOAM_VERTEX_SHADER,
      fragmentShader: FOAM_FRAGMENT_SHADER,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWaveHeight: { value: 18 },
        uCurl: { value: 0.4 },
        uOpacity: { value: 0.0 },
      },
    })

    return {
      mainGeo: main,
      innerGeo: inner,
      foamGeo: foam,
      mainMat: mMat,
      innerMat: iMat,
      swellMat: sMat,
      foamMat: fMat,
    }
  }, [isCompact])

  useEffect(() => {
    return () => {
      mainGeo.dispose()
      innerGeo.dispose()
      foamGeo.dispose()
      mainMat.dispose()
      innerMat.dispose()
      swellMat.dispose()
      foamMat.dispose()
    }
  }, [mainGeo, innerGeo, foamGeo, mainMat, innerMat, swellMat, foamMat])

  useFrame((state) => {
    const t = state.clock.elapsedTime
    const p = storyScrollState.smoothProgress
    const motionScale = storyScrollState.reducedMotion ? 0.25 : 1.0

    const riseIn = smoothstep(0.08, 0.22, p)
    const peakHold = 1.0 - smoothstep(0.46, 0.64, p)
    const visibility = clamp01(smoothstep(0.08, 0.16, p) * (1.0 - smoothstep(0.56, 0.68, p)))

    const height = lerp(12.0, 47.0, riseIn) * (0.36 + 0.64 * peakHold)
    const curl = lerp(0.32, 1.18, smoothstep(0.14, 0.36, p))
    const waveZ = lerp(-24.0, 22.0, smoothstep(0.14, 0.56, p))
    const cyanShift = smoothstep(0.54, 0.80, p)

    const animTime = t * motionScale

    mainMat.uniforms.uTime.value = animTime
    mainMat.uniforms.uWaveHeight.value = height
    mainMat.uniforms.uCurl.value = curl
    mainMat.uniforms.uOpacity.value = visibility
    mainMat.uniforms.uCyanShift.value = cyanShift

    innerMat.uniforms.uTime.value = animTime * 1.08 + 2.3
    innerMat.uniforms.uWaveHeight.value = height * 0.94
    innerMat.uniforms.uCurl.value = curl * 0.92
    innerMat.uniforms.uOpacity.value = visibility * 0.88
    innerMat.uniforms.uCyanShift.value = cyanShift

    foamMat.uniforms.uTime.value = animTime
    foamMat.uniforms.uWaveHeight.value = height
    foamMat.uniforms.uCurl.value = curl
    foamMat.uniforms.uOpacity.value = visibility * smoothstep(0.12, 0.24, p)

    if (waveGroupRef.current) {
      waveGroupRef.current.position.z = waveZ
      waveGroupRef.current.rotation.y = lerp(-0.18, -0.06, smoothstep(0.18, 0.52, p))
      waveGroupRef.current.visible = visibility > 0.01
    }

    const floodRise = smoothstep(0.22, 0.48, p)
    const floodFade = 1.0 - smoothstep(0.92, 1.0, p) * 0.2
    swellMat.uniforms.uTime.value = animTime
    swellMat.uniforms.uOpacity.value = floodRise * floodFade
    swellMat.uniforms.uCyanShift.value = cyanShift

    if (floodPlaneRef.current) {
      floodPlaneRef.current.position.y = lerp(-0.35, 1.4, floodRise)
    }
  })

  return (
    <>
      <group ref={waveGroupRef} position={[0, 0, -24]}>
        <mesh geometry={innerGeo} material={innerMat} renderOrder={2} frustumCulled={false} />
        <mesh geometry={mainGeo} material={mainMat} renderOrder={3} frustumCulled={false} />
        <points geometry={foamGeo} material={foamMat} renderOrder={4} frustumCulled={false} />
      </group>

      <mesh
        ref={floodPlaneRef}
        rotation={[-Math.PI / 2, 0, 0]}
        position={[0, -0.35, 0]}
        material={swellMat}
        renderOrder={1}
        frustumCulled={false}
      >
        <planeGeometry args={[140, 120, isCompact ? 32 : 52, isCompact ? 32 : 52]} />
      </mesh>
    </>
  )
}

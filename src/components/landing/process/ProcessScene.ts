import * as THREE from 'three';
import { loadGarmentModel } from '@/components/studio/garments/ModelLoader';
import { GarmentModelInstance } from '@/components/studio/garments/types';
import { clamp, lerp, range } from '@/lib/math';
import { applyCameraRig, easeInOutCubic } from './cameraRig';
import { createArtworkTextures } from './useArtworkTexture';

export interface ProcessSceneHandle {
  update: (p: number, timeSec: number, pointerX: number, pointerY: number) => void;
  resize: (width: number, height: number) => void;
  dispose: () => void;
}

interface PowderParticle {
  x: number;
  z: number;
  delay: number;
  inArtwork: boolean;
  scaleBase: number;
}

export function createProcessScene(
  renderer: THREE.WebGLRenderer,
  isMobile: boolean
): ProcessSceneHandle {
  const scene = new THREE.Scene();
  scene.fog = new THREE.Fog('#06070a', 7.5, 16);

  const camera = new THREE.PerspectiveCamera(35, 16 / 9, 0.1, 40);
  const artTextures = createArtworkTextures();

  // Studio Lights (reused from DtfScene — NO <Environment>)
  scene.add(new THREE.AmbientLight('#ffffff', 0.72));

  const keyLight = new THREE.DirectionalLight('#fffbf5', 1.45);
  keyLight.position.set(3, 5, 4);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight('#e9edf5', 0.65);
  fillLight.position.set(-4, 2, 3);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight('#35e0ff', 0.9);
  rimLight.position.set(0, 4, -4);
  scene.add(rimLight);

  scene.add(new THREE.HemisphereLight('#ffffff', '#0b0d12', 0.55));

  // Warm heater PointLight for Beat 4 (Cure)
  const cureLight = new THREE.PointLight('#ff6a2b', 0, 7.5, 1.5);
  cureLight.position.set(0, 1.2, 0.4);
  scene.add(cureLight);

  // Matte dark worktable / heat-press bed
  const tableMat = new THREE.MeshStandardMaterial({
    color: '#0e1118',
    roughness: 0.92,
    metalness: 0.08,
  });
  const tableMesh = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.14, 3.2), tableMat);
  tableMesh.position.set(0, -0.08, 0);
  scene.add(tableMesh);

  const platenRim = new THREE.Mesh(
    new THREE.BoxGeometry(3.25, 0.03, 2.45),
    new THREE.MeshStandardMaterial({ color: '#1b2130', roughness: 0.7, metalness: 0.3 })
  );
  platenRim.position.set(0, -0.005, 0);
  scene.add(platenRim);

  // ---------------------------------------------------------------------------
  // BEAT 1: Floating Artwork File Card + Scan Grid
  // ---------------------------------------------------------------------------
  const beat1Group = new THREE.Group();
  const cardGlassMat = new THREE.MeshPhysicalMaterial({
    color: '#121824',
    transparent: true,
    opacity: 0.85,
    roughness: 0.25,
    clearcoat: 0.8,
  });
  const cardGlass = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.48, 0.03), cardGlassMat);
  beat1Group.add(cardGlass);

  const cardArtMat = new THREE.MeshBasicMaterial({
    map: artTextures.cardTexture,
    transparent: true,
    opacity: 1,
  });
  const cardArt = new THREE.Mesh(new THREE.PlaneGeometry(1.26, 1.26), cardArtMat);
  cardArt.position.z = 0.018;
  beat1Group.add(cardArt);

  const scanGridMat = new THREE.MeshBasicMaterial({
    color: '#35e0ff',
    transparent: true,
    opacity: 0.75,
    side: THREE.DoubleSide,
  });
  const scanBar = new THREE.Mesh(new THREE.PlaneGeometry(1.42, 0.025), scanGridMat);
  scanBar.position.set(0, 0.6, 0.03);
  beat1Group.add(scanBar);
  beat1Group.position.set(0, 0.78, 0);
  scene.add(beat1Group);

  // ---------------------------------------------------------------------------
  // BEAT 2–4: PET Film Sheet (3.0 x 2.2) + Printer Carriage + Mirrored Print
  // ---------------------------------------------------------------------------
  const filmPivot = new THREE.Group();
  filmPivot.position.set(1.5, 0.02, 0); // Hinge on right edge for Step 5 peel
  scene.add(filmPivot);

  const filmInner = new THREE.Group();
  filmInner.position.set(-1.5, 0, 0);
  filmPivot.add(filmInner);

  const filmMat = new THREE.MeshPhysicalMaterial({
    color: '#dbe6f5',
    transparent: true,
    opacity: 0.35,
    roughness: 0.1,
    clearcoat: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const filmSheet = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 2.2, 16, 12), filmMat);
  filmSheet.rotation.x = -Math.PI / 2;
  filmInner.add(filmSheet);

  const mirroredMat = new THREE.MeshBasicMaterial({
    map: artTextures.mirroredPrintTexture,
    transparent: true,
    opacity: 1,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const mirroredMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.55, 1.55), mirroredMat);
  mirroredMesh.rotation.x = -Math.PI / 2;
  mirroredMesh.position.y = 0.005;
  filmInner.add(mirroredMesh);

  // Printer Gantry + Carriage
  const printerGroup = new THREE.Group();
  const gantryRail = new THREE.Mesh(
    new THREE.CylinderGeometry(0.035, 0.035, 3.6, 12),
    new THREE.MeshStandardMaterial({ color: '#8b909b', metalness: 0.7, roughness: 0.3 })
  );
  gantryRail.rotation.z = Math.PI / 2;
  gantryRail.position.set(0, 0.42, 0);
  printerGroup.add(gantryRail);

  const carriage = new THREE.Group();
  const carriageBox = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.24, 0.36),
    new THREE.MeshStandardMaterial({ color: '#1a202c', metalness: 0.4, roughness: 0.5 })
  );
  carriage.add(carriageBox);

  const ledColors = ['#35e0ff', '#ff3d9a', '#ffd23d', '#ffffff'];
  ledColors.forEach((c, idx) => {
    const led = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 8, 8),
      new THREE.MeshBasicMaterial({ color: c })
    );
    led.position.set(-0.12 + idx * 0.08, 0.13, 0.14);
    carriage.add(led);
  });
  carriage.position.set(-1.3, 0.34, 0);
  printerGroup.add(carriage);
  scene.add(printerGroup);

  // ---------------------------------------------------------------------------
  // BEAT 3: Powder Shaker + Blade + Single InstancedMesh (600 / 250 specks)
  // ---------------------------------------------------------------------------
  const powderGroup = new THREE.Group();
  const shakerBar = new THREE.Mesh(
    new THREE.BoxGeometry(0.18, 0.14, 2.4),
    new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 })
  );
  shakerBar.position.set(-1.6, 0.65, 0);
  powderGroup.add(shakerBar);

  const bladeMat = new THREE.MeshStandardMaterial({
    color: '#35e0ff',
    emissive: '#35e0ff',
    emissiveIntensity: 0.3,
    roughness: 0.3,
  });
  const wiperBlade = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.08, 2.3), bladeMat);
  wiperBlade.position.set(-1.6, 0.07, 0);
  powderGroup.add(wiperBlade);

  const powderCount = isMobile ? 250 : 600;
  const speckGeo = new THREE.SphereGeometry(0.016, 6, 6);
  const speckMat = new THREE.MeshStandardMaterial({
    color: '#f5f2eb',
    roughness: 0.65,
    metalness: 0.05,
  });
  const powderMesh = new THREE.InstancedMesh(speckGeo, speckMat, powderCount);
  powderMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

  let seed = 97;
  const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const particles: PowderParticle[] = Array.from({ length: powderCount }, () => {
    const x = (rand() - 0.5) * 2.5;
    const z = (rand() - 0.5) * 1.85;
    // Ink covers the central ~1.3 x 1.3 region
    const inArtwork = Math.hypot(x, z) < 0.68;
    return {
      x,
      z,
      delay: rand() * 0.45,
      inArtwork,
      scaleBase: 0.65 + rand() * 0.7,
    };
  });
  powderGroup.add(powderMesh);
  scene.add(powderGroup);

  // ---------------------------------------------------------------------------
  // BEAT 4: Heater Panel + Heat Glow + Shimmer Motes
  // ---------------------------------------------------------------------------
  const cureGroup = new THREE.Group();
  const heaterFrame = new THREE.Mesh(
    new THREE.BoxGeometry(2.9, 0.14, 2.1),
    new THREE.MeshStandardMaterial({ color: '#1b1e26', metalness: 0.5, roughness: 0.4 })
  );
  cureGroup.add(heaterFrame);

  const heaterGridMat = new THREE.MeshStandardMaterial({
    color: '#ff4d00',
    emissive: '#ff5500',
    emissiveIntensity: 0.2,
    roughness: 0.4,
  });
  const heaterCoils = new THREE.Mesh(new THREE.PlaneGeometry(2.55, 1.75), heaterGridMat);
  heaterCoils.rotation.x = Math.PI / 2;
  heaterCoils.position.y = -0.075;
  cureGroup.add(heaterCoils);

  const glowPlaneMat = new THREE.MeshBasicMaterial({
    color: '#ff7b29',
    transparent: true,
    opacity: 0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const glowPlane = new THREE.Mesh(new THREE.PlaneGeometry(2.7, 1.9), glowPlaneMat);
  glowPlane.rotation.x = -Math.PI / 2;
  glowPlane.position.y = 0.04;
  scene.add(glowPlane);

  cureGroup.position.set(0, 1.9, 0);
  scene.add(cureGroup);

  // ---------------------------------------------------------------------------
  // BEAT 5: Existing Tee GLB Model + Upper Heat-Press Platen + Steam Puffs
  // ---------------------------------------------------------------------------
  const pressGroup = new THREE.Group();
  const upperPlaten = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 0.16, 2.1),
    new THREE.MeshStandardMaterial({ color: '#272d3a', metalness: 0.55, roughness: 0.35 })
  );
  upperPlaten.position.set(0, 1.9, 0);
  pressGroup.add(upperPlaten);

  // Steam puffs around platen edges
  const steamGroup = new THREE.Group();
  const steamMat = new THREE.MeshBasicMaterial({
    color: '#e9edf5',
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const steamMeshes: THREE.Mesh[] = Array.from({ length: 8 }, (_, i) => {
    const angle = (i / 8) * Math.PI * 2;
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), steamMat);
    m.userData.angle = angle;
    steamGroup.add(m);
    return m;
  });
  pressGroup.add(steamGroup);

  // Finished Tee Print overlay on tee chest (matches tee orientation)
  const teeHolder = new THREE.Group();
  const chestArtMat = new THREE.MeshBasicMaterial({
    map: artTextures.cardTexture,
    transparent: true,
    opacity: 0,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });
  const chestArt = new THREE.Mesh(new THREE.PlaneGeometry(0.58, 0.58), chestArtMat);
  chestArt.position.set(0, 0.12, 0.19);
  teeHolder.add(chestArt);

  let teeModel: GarmentModelInstance | null = null;
  let disposed = false;
  loadGarmentModel('t-shirts', { colorHex: '#181c24', texture: null })
    .then((inst) => {
      if (disposed) {
        inst.dispose();
        return;
      }
      teeModel = inst;
      inst.group.scale.setScalar(1.38);
      teeHolder.add(inst.group);
    })
    .catch(() => {});

  teeHolder.visible = false;
  pressGroup.add(teeHolder);
  scene.add(pressGroup);

  const dummy = new THREE.Object3D();
  const whiteColor = new THREE.Color('#f5f2eb');
  const amberColor = new THREE.Color('#ffd382');
  const speckColor = new THREE.Color();

  // ---------------------------------------------------------------------------
  // Frame Update driven purely by scroll progress p (0..1)
  // ---------------------------------------------------------------------------
  const update = (p: number, timeSec: number, pointerX: number, pointerY: number) => {
    applyCameraRig(camera, p, timeSec, pointerX, pointerY);

    // BEAT 1: Artwork (0.04 - 0.22, fades cleanly by 0.24)
    const k1In = easeInOutCubic(range(p, 0.0, 0.1));
    const k1Scan = range(p, 0.05, 0.17);
    const k1Out = easeInOutCubic(range(p, 0.17, 0.24));
    beat1Group.visible = p < 0.25;
    if (beat1Group.visible) {
      beat1Group.position.y = lerp(0.85, 0.22, k1Out);
      beat1Group.rotation.x = lerp(-0.18 + Math.sin(timeSec) * 0.03, -Math.PI / 2, k1Out);
      beat1Group.rotation.y = lerp(Math.sin(timeSec * 0.6) * 0.12, 0, k1Out);
      beat1Group.scale.setScalar(lerp(0.92, 1.0, k1In) * (1 - k1Out * 0.15));
      cardGlassMat.opacity = 0.85 * (1 - k1Out);
      cardArtMat.opacity = 1 - k1Out;
      scanBar.position.y = lerp(0.62, -0.62, k1Scan);
      scanGridMat.opacity = k1Scan > 0.01 && k1Scan < 0.99 ? 0.85 * (1 - k1Out) : 0;
    }

    // BEAT 2: Print on film (0.20 - 0.42)
    const filmEnter = easeInOutCubic(range(p, 0.18, 0.25));
    const k2 = range(p, 0.23, 0.41);
    const printerVis = p >= 0.19 && p <= 0.45;
    printerGroup.visible = printerVis;
    if (printerVis) {
      const drop = easeInOutCubic(range(p, 0.19, 0.23));
      const lift = easeInOutCubic(range(p, 0.4, 0.45));
      printerGroup.position.y = lerp(1.1, 0, drop) + lift * 1.2;
      // Multiple passes across film as k2 advances
      const sweep = Math.sin(k2 * Math.PI * 5);
      carriage.position.x = sweep * 1.25;
      carriage.position.z = lerp(-0.65, 0.65, k2);
      gantryRail.position.z = carriage.position.z;
    }
    artTextures.updateMirroredProgress(p < 0.22 ? 0 : k2);

    // Film Sheet positioning across Beats 2..5
    const inBeat5 = p >= 0.76;
    const peelAngle = easeInOutCubic(range(p, 0.87, 0.93));
    const peelFade = 1 - range(p, 0.9, 0.95);
    filmPivot.visible = p >= 0.18 && p <= 0.96;
    if (filmPivot.visible) {
      if (!inBeat5) {
        filmPivot.position.set(lerp(4.4, 1.5, filmEnter), 0.025, 0);
        filmPivot.rotation.set(0, 0, 0);
        filmMat.opacity = 0.35 * filmEnter;
        mirroredMat.opacity = p >= 0.22 ? 1 : 0;
      } else {
        // Beat 5: Film inverted ink-side down over tee chest, then peeled from corner
        const flipT = easeInOutCubic(range(p, 0.77, 0.82));
        filmPivot.position.set(lerp(1.5, 0.82, flipT), lerp(0.025, 0.32, flipT) + peelAngle * 0.45, 0);
        filmInner.position.x = lerp(-1.5, -0.82, flipT);
        filmSheet.scale.setScalar(lerp(1, 0.56, flipT));
        mirroredMesh.scale.setScalar(lerp(1, 0.46, flipT));
        filmPivot.rotation.z = -peelAngle * 1.15;
        filmPivot.rotation.x = peelAngle * 0.25;
        filmMat.opacity = 0.35 * peelFade;
        mirroredMat.opacity = (1 - range(p, 0.85, 0.89)) * peelFade;
      }
    }

    // BEAT 3: Powder (0.42 - 0.60)
    const k3Drop = range(p, 0.42, 0.52);
    const k3Wipe = range(p, 0.52, 0.6);
    const k4Melt = easeInOutCubic(range(p, 0.62, 0.75));
    powderGroup.visible = p >= 0.41 && p <= 0.78;
    if (powderGroup.visible) {
      const barShow = p >= 0.42 && p <= 0.53;
      shakerBar.visible = barShow;
      shakerBar.position.x = lerp(-1.6, 1.6, k3Drop);

      const bladeShow = p >= 0.51 && p <= 0.61;
      wiperBlade.visible = bladeShow;
      wiperBlade.position.x = lerp(-1.6, 1.6, k3Wipe);

      // Update powder instances
      const heatCol = speckColor.copy(whiteColor).lerp(amberColor, k4Melt);
      speckMat.color.copy(heatCol);
      speckMat.roughness = lerp(0.7, 0.15, k4Melt);

      for (let i = 0; i < powderCount; i++) {
        const pt = particles[i];
        const dropLocal = clamp((k3Drop - pt.delay * 0.55) / 0.45);
        if (dropLocal <= 0.001) {
          dummy.scale.setScalar(0);
        } else {
          const y = lerp(0.75, 0.032, easeInOutCubic(dropLocal));
          let s = pt.scaleBase;
          // Blade removes excess specs outside the ink area as wiper crosses pt.x
          if (!pt.inArtwork) {
            const bladeX = lerp(-1.6, 1.6, k3Wipe);
            if (bladeX > pt.x) {
              s *= 1 - clamp((bladeX - pt.x) * 4);
            }
          }
          dummy.position.set(pt.x, y, pt.z);
          dummy.scale.set(s, s * lerp(1, 0.22, k4Melt), s);
        }
        dummy.updateMatrix();
        powderMesh.setMatrixAt(i, dummy.matrix);
      }
      powderMesh.instanceMatrix.needsUpdate = true;
    }

    // BEAT 4: Cure (0.60 - 0.78)
    const cureIn = easeInOutCubic(range(p, 0.6, 0.66));
    const cureOut = easeInOutCubic(range(p, 0.74, 0.79));
    const cureActive = Math.max(0, cureIn - cureOut);
    cureGroup.visible = p >= 0.58 && p <= 0.8;
    cureGroup.position.y = lerp(1.9, 0.55, cureActive);
    heaterGridMat.emissiveIntensity = 0.25 + cureActive * 2.2;
    cureLight.intensity = cureActive * 4.2;
    glowPlaneMat.opacity = cureActive * 0.32;

    // BEAT 5: Press & Peel on existing Tee GLB (0.76 - 1.0)
    const teeEnter = easeInOutCubic(range(p, 0.76, 0.82));
    const pressDown = easeInOutCubic(range(p, 0.82, 0.855));
    const pressUp = easeInOutCubic(range(p, 0.86, 0.9));
    const pressClamp = clamp(pressDown - pressUp);
    const bounce = Math.sin(range(p, 0.845, 0.865) * Math.PI) * 0.03;

    teeHolder.visible = p >= 0.75;
    upperPlaten.visible = p >= 0.78 && p <= 0.91;
    if (upperPlaten.visible) {
      upperPlaten.position.y = lerp(1.9, 0.36 - bounce, pressClamp);
    }

    // Steam puffs around edges during press release
    const steamT = range(p, 0.84, 0.91);
    steamGroup.visible = steamT > 0.01 && steamT < 0.99;
    if (steamGroup.visible) {
      steamMat.opacity = Math.sin(steamT * Math.PI) * 0.28;
      steamMeshes.forEach((m) => {
        const a = m.userData.angle;
        const rad = 1.15 + steamT * 0.65;
        m.position.set(Math.cos(a) * rad, 0.28 + steamT * 0.45, Math.sin(a) * rad * 0.75);
        m.scale.setScalar(0.6 + steamT * 1.4);
      });
    }

    if (teeHolder.visible) {
      const heroLift = easeInOutCubic(range(p, 0.91, 0.96));
      teeHolder.position.set(0, lerp(0.18, 0.62, heroLift), 0);
      teeHolder.rotation.x = lerp(-Math.PI / 2, 0, heroLift);
      teeHolder.rotation.y = heroLift > 0.2 ? (timeSec * 0.22 * heroLift) : 0;
      teeHolder.scale.setScalar(teeEnter);
      // Reveal transferred full-colour artwork on chest after press
      chestArtMat.opacity = easeInOutCubic(range(p, 0.85, 0.89));
    }

    renderer.render(scene, camera);
  };

  const resize = (width: number, height: number) => {
    const w = Math.max(1, width);
    const h = Math.max(1, height);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  };

  const dispose = () => {
    disposed = true;
    artTextures.dispose();
    if (teeModel) teeModel.dispose();
    speckGeo.dispose();
    speckMat.dispose();
  };

  return { update, resize, dispose };
}

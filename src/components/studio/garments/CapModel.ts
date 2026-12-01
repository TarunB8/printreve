import * as THREE from 'three';
import { GarmentModelInstance, GarmentConfig } from './types';

export function createCapModel(config: GarmentConfig): GarmentModelInstance {
  const group = new THREE.Group();
  group.name = 'CapGarment';

  const materials: THREE.MeshStandardMaterial[] = [];

  // PBR Heavy Twill Cotton Cap Fabric (Chino twill texture)
  const fabricMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.88,
    metalness: 0.02,
    map: config.texture,
  });
  materials.push(fabricMaterial);

  // Visor Brim Material
  const brimMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.82,
    metalness: 0.03,
  });
  materials.push(brimMaterial);

  // Metal Buckle & Eyelet Material
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xcccccc,
    roughness: 0.35,
    metalness: 0.80,
  });
  materials.push(metalMaterial);

  // Darker Undervisor
  const undervisorMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex).multiplyScalar(0.70),
    roughness: 0.90,
  });
  materials.push(undervisorMaterial);

  // 1. 6-Panel Structured Crown Dome
  // Hemispherical dome scaled slightly to fit head proportions
  const crownGeo = new THREE.SphereGeometry(0.72, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.52);
  const crownMesh = new THREE.Mesh(crownGeo, fabricMaterial);
  crownMesh.scale.set(0.96, 0.88, 1.05); // Anatomical oval form
  crownMesh.position.set(0, 0, 0);
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  group.add(crownMesh);

  // 2. Sweatband Base Rim around crown bottom
  const rimGeo = new THREE.TorusGeometry(0.70, 0.038, 16, 64);
  const rimMesh = new THREE.Mesh(rimGeo, fabricMaterial);
  rimMesh.rotation.x = Math.PI / 2;
  rimMesh.position.set(0, 0.02, 0);
  rimMesh.scale.set(0.96, 1.05, 1);
  group.add(rimMesh);

  // 3. Curved Visor / Bill extending forward
  // Create curved visor by bending a 3D box or cylinder sector
  const visorWidth = 0.96;
  const visorLength = 0.68;
  const visorThickness = 0.038;
  const visorGeo = new THREE.BoxGeometry(visorWidth, visorThickness, visorLength, 32, 4, 16);

  // Apply aerodynamic downward curve to the visor along X and Z
  const vPos = visorGeo.attributes.position;
  for (let i = 0; i < vPos.count; i++) {
    const vx = vPos.getX(i);
    const vz = vPos.getZ(i);

    // Arch along X (classic curved bill)
    const archY = -Math.pow(vx / (visorWidth * 0.5), 2) * 0.12;

    // Downward slope towards front tip
    const slopeY = -((vz + visorLength * 0.5) / visorLength) * 0.18;

    vPos.setY(i, vPos.getY(i) + archY + slopeY);
  }
  visorGeo.computeVertexNormals();

  const visorMesh = new THREE.Mesh(visorGeo, brimMaterial);
  visorMesh.position.set(0, -0.04, 0.95);
  visorMesh.rotation.x = 0.12;
  visorMesh.castShadow = true;
  group.add(visorMesh);

  // Undervisor accent
  const underVisorMesh = new THREE.Mesh(visorGeo, undervisorMaterial);
  underVisorMesh.position.set(0, -0.05, 0.95);
  underVisorMesh.rotation.x = 0.12;
  underVisorMesh.scale.set(0.98, 0.9, 0.98);
  group.add(underVisorMesh);

  // 4. Top Crown Button
  const buttonGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.032, 24);
  const buttonMesh = new THREE.Mesh(buttonGeo, fabricMaterial);
  buttonMesh.position.set(0, 0.63, 0);
  group.add(buttonMesh);

  // 5. Ventilation Eyelets (6 eyelets around crown panels)
  const eyeletGeo = new THREE.TorusGeometry(0.016, 0.005, 8, 16);
  const eyeletAngles = [0.4, 1.2, 2.0, 2.8, 3.8, 5.0];
  eyeletAngles.forEach((angle) => {
    const ex = Math.sin(angle) * 0.52;
    const ez = Math.cos(angle) * 0.56;
    const eyeletMesh = new THREE.Mesh(eyeletGeo, metalMaterial);
    eyeletMesh.position.set(ex, 0.44, ez);
    eyeletMesh.lookAt(ex * 1.5, 0.44 + 0.3, ez * 1.5);
    group.add(eyeletMesh);
  });

  // 6. Rear Arch Cutout & Adjustable Strap
  // Strap band at back
  const strapGeo = new THREE.BoxGeometry(0.42, 0.05, 0.02, 12, 2, 2);
  const strapMesh = new THREE.Mesh(strapGeo, fabricMaterial);
  strapMesh.position.set(0, 0.04, -0.74);
  group.add(strapMesh);

  // Metal closure slider/buckle
  const buckleGeo = new THREE.BoxGeometry(0.08, 0.065, 0.03, 8, 2, 2);
  const buckleMesh = new THREE.Mesh(buckleGeo, metalMaterial);
  buckleMesh.position.set(0.12, 0.04, -0.745);
  group.add(buckleMesh);

  // Center group slightly lower so viewing is natural
  group.position.y = -0.15;

  return {
    group,
    materials,
    updateColor: (hex: string) => {
      fabricMaterial.color.set(hex);
      brimMaterial.color.set(hex);
      const darker = new THREE.Color(hex).multiplyScalar(0.70);
      undervisorMaterial.color.set(darker);
    },
    updateTexture: (tex: THREE.CanvasTexture | null) => {
      fabricMaterial.map = tex;
      fabricMaterial.needsUpdate = true;
    },
    dispose: () => {
      crownGeo.dispose();
      rimGeo.dispose();
      visorGeo.dispose();
      buttonGeo.dispose();
      eyeletGeo.dispose();
      strapGeo.dispose();
      buckleGeo.dispose();
      materials.forEach(m => m.dispose());
    },
  };
}

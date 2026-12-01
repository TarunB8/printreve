import * as THREE from 'three';
import { GarmentModelInstance, GarmentConfig } from './types';

export function createTShirtModel(config: GarmentConfig): GarmentModelInstance {
  const group = new THREE.Group();
  group.name = 'TShirtGarment';

  const materials: THREE.MeshStandardMaterial[] = [];

  // PBR Garment Fabric Material
  const fabricMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.84,
    metalness: 0.03,
    map: config.texture,
    bumpScale: 0.02,
  });
  materials.push(fabricMaterial);

  // Ribbed collar material
  const collarMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.94,
    metalness: 0.02,
  });
  materials.push(collarMaterial);

  // 1. Torso Geometry with organic tailoring and curved chest
  const torsoGeo = new THREE.BoxGeometry(1.30, 1.64, 0.44, 32, 32, 16);
  const pos = torsoGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const x = pos.getX(i);
    const z = pos.getZ(i);

    // Subtle waist taper
    if (y < -0.1) {
      pos.setX(i, x * (1 - (-y - 0.1) * 0.08));
    }

    // Gentle chest curve on front face
    if (z > 0.15 && y > -0.3 && y < 0.5) {
      pos.setZ(i, z + Math.sin((y + 0.3) * (Math.PI / 0.8)) * 0.025);
    }
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, fabricMaterial);
  torsoMesh.position.y = -0.15;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  group.add(torsoMesh);

  // 2. Ribbed Crewneck Collar
  const collarGeo = new THREE.TorusGeometry(0.24, 0.042, 24, 64);
  const collarMesh = new THREE.Mesh(collarGeo, collarMaterial);
  collarMesh.rotation.x = Math.PI / 2.22;
  collarMesh.position.set(0, 0.67, 0.06);
  group.add(collarMesh);

  // 3. Left Sleeve
  const sleeveGeo = new THREE.CylinderGeometry(0.22, 0.26, 0.64, 32, 16);
  const sleeveLeft = new THREE.Mesh(sleeveGeo, fabricMaterial);
  sleeveLeft.position.set(-0.78, 0.38, 0);
  sleeveLeft.rotation.z = Math.PI / 3.4;
  sleeveLeft.rotation.y = -0.1;
  sleeveLeft.castShadow = true;
  group.add(sleeveLeft);

  // Left Cuff Ring
  const cuffGeo = new THREE.TorusGeometry(0.25, 0.02, 16, 32);
  const cuffLeft = new THREE.Mesh(cuffGeo, collarMaterial);
  cuffLeft.position.set(-0.99, 0.22, 0);
  cuffLeft.rotation.z = Math.PI / 3.4;
  group.add(cuffLeft);

  // 4. Right Sleeve
  const sleeveRight = new THREE.Mesh(sleeveGeo, fabricMaterial);
  sleeveRight.position.set(0.78, 0.38, 0);
  sleeveRight.rotation.z = -Math.PI / 3.4;
  sleeveRight.rotation.y = 0.1;
  sleeveRight.castShadow = true;
  group.add(sleeveRight);

  // Right Cuff Ring
  const cuffRight = new THREE.Mesh(cuffGeo, collarMaterial);
  cuffRight.position.set(0.99, 0.22, 0);
  cuffRight.rotation.z = -Math.PI / 3.4;
  group.add(cuffRight);

  // 5. Hem Line Ribbing at bottom
  const hemGeo = new THREE.BoxGeometry(1.24, 0.08, 0.44, 16, 4, 8);
  const hemMesh = new THREE.Mesh(hemGeo, collarMaterial);
  hemMesh.position.set(0, -0.98, 0);
  group.add(hemMesh);

  return {
    group,
    materials,
    updateColor: (hex: string) => {
      fabricMaterial.color.set(hex);
      collarMaterial.color.set(hex);
    },
    updateTexture: (tex: THREE.CanvasTexture | null) => {
      fabricMaterial.map = tex;
      fabricMaterial.needsUpdate = true;
    },
    dispose: () => {
      torsoGeo.dispose();
      collarGeo.dispose();
      sleeveGeo.dispose();
      cuffGeo.dispose();
      hemGeo.dispose();
      materials.forEach(m => m.dispose());
    },
  };
}

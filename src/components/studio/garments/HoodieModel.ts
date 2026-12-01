import * as THREE from 'three';
import { GarmentModelInstance, GarmentConfig } from './types';

export function createHoodieModel(config: GarmentConfig): GarmentModelInstance {
  const group = new THREE.Group();
  group.name = 'HoodieGarment';

  const materials: THREE.MeshStandardMaterial[] = [];

  // Heavyweight Fleece/French Terry Fabric Material (380 GSM)
  const fabricMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.90, // French Terry matte plush feel
    metalness: 0.02,
    map: config.texture,
  });
  materials.push(fabricMaterial);

  // Ribbed Hem, Cuffs & Pocket Trim
  const ribMaterial = new THREE.MeshStandardMaterial({
    color: new THREE.Color(config.colorHex),
    roughness: 0.96,
    metalness: 0.01,
  });
  materials.push(ribMaterial);

  // Inner hood cavity (slightly darker shade for depth)
  const innerHoodColor = new THREE.Color(config.colorHex).multiplyScalar(0.78);
  const innerHoodMaterial = new THREE.MeshStandardMaterial({
    color: innerHoodColor,
    roughness: 0.95,
  });
  materials.push(innerHoodMaterial);

  // Metal Grommets & Aglets
  const metalMaterial = new THREE.MeshStandardMaterial({
    color: 0xd4af37, // Brass / nickel grommets
    roughness: 0.25,
    metalness: 0.85,
  });
  materials.push(metalMaterial);

  // Drawstring Cord Material
  const cordMaterial = new THREE.MeshStandardMaterial({
    color: 0xefefef, // Natural unbleached cotton cord
    roughness: 0.92,
  });
  materials.push(cordMaterial);

  // 1. Heavyweight Torso (Boxy streetwear silhouette)
  const torsoGeo = new THREE.BoxGeometry(1.42, 1.70, 0.54, 32, 32, 16);
  const pos = torsoGeo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i);
    const z = pos.getZ(i);

    // Subtle fleece puffiness around chest
    if (z > 0.18 && y > -0.2 && y < 0.6) {
      pos.setZ(i, z + Math.sin((y + 0.2) * (Math.PI / 0.8)) * 0.035);
    }
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, fabricMaterial);
  torsoMesh.position.y = -0.15;
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  group.add(torsoMesh);

  // 2. Ribbed Bottom Hem Waistband
  const hemGeo = new THREE.BoxGeometry(1.36, 0.18, 0.50, 16, 4, 8);
  const hemMesh = new THREE.Mesh(hemGeo, ribMaterial);
  hemMesh.position.set(0, -1.04, 0);
  group.add(hemMesh);

  // 3. 3D Kangaroo Pouch Pocket on Front
  const pocketGeo = new THREE.BoxGeometry(0.86, 0.46, 0.12, 16, 16, 8);
  const pocketPos = pocketGeo.attributes.position;
  // Slant upper sides inwards for hand-entry openings
  for (let i = 0; i < pocketPos.count; i++) {
    const py = pocketPos.getY(i);
    const px = pocketPos.getX(i);
    if (py > 0.05) {
      pocketPos.setX(i, px * 0.72);
    }
  }
  pocketGeo.computeVertexNormals();

  const pocketMesh = new THREE.Mesh(pocketGeo, fabricMaterial);
  pocketMesh.position.set(0, -0.46, 0.32);
  pocketMesh.castShadow = true;
  group.add(pocketMesh);

  // 4. 3D Sculpted Hood Structure
  // Outer Hood Shell
  const hoodGeo = new THREE.SphereGeometry(0.48, 32, 24, 0, Math.PI * 2, 0, Math.PI * 0.76);
  const hoodMesh = new THREE.Mesh(hoodGeo, fabricMaterial);
  hoodMesh.position.set(0, 0.98, -0.08);
  hoodMesh.rotation.x = 0.22; // Organic slight backward slope
  hoodMesh.scale.set(0.96, 1.15, 1.10);
  group.add(hoodMesh);

  // Inner Hood Cavity for depth
  const innerHoodGeo = new THREE.SphereGeometry(0.44, 24, 18, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const innerHoodMesh = new THREE.Mesh(innerHoodGeo, innerHoodMaterial);
  innerHoodMesh.position.set(0, 0.98, -0.06);
  innerHoodMesh.rotation.x = 0.22;
  innerHoodMesh.scale.set(0.92, 1.10, 1.05);
  group.add(innerHoodMesh);

  // Hood Neck Collar Transition Rim
  const neckRimGeo = new THREE.TorusGeometry(0.28, 0.05, 16, 32);
  const neckRim = new THREE.Mesh(neckRimGeo, ribMaterial);
  neckRim.position.set(0, 0.72, 0.08);
  neckRim.rotation.x = Math.PI / 2.15;
  group.add(neckRim);

  // 5. Metal Drawstring Grommets
  const grommetGeo = new THREE.TorusGeometry(0.024, 0.008, 12, 24);
  const grommetLeft = new THREE.Mesh(grommetGeo, metalMaterial);
  grommetLeft.position.set(-0.12, 0.65, 0.32);
  group.add(grommetLeft);

  const grommetRight = new THREE.Mesh(grommetGeo, metalMaterial);
  grommetRight.position.set(0.12, 0.65, 0.32);
  group.add(grommetRight);

  // 6. Natural Cotton Drawstrings with Aglets
  const cordGeo = new THREE.CylinderGeometry(0.012, 0.012, 0.48, 12);
  const agletGeo = new THREE.CylinderGeometry(0.014, 0.014, 0.045, 12);

  // Left cord
  const cordLeft = new THREE.Mesh(cordGeo, cordMaterial);
  cordLeft.position.set(-0.12, 0.40, 0.34);
  cordLeft.rotation.z = -0.04;
  group.add(cordLeft);

  const agletLeft = new THREE.Mesh(agletGeo, metalMaterial);
  agletLeft.position.set(-0.11, 0.16, 0.34);
  group.add(agletLeft);

  // Right cord
  const cordRight = new THREE.Mesh(cordGeo, cordMaterial);
  cordRight.position.set(0.12, 0.40, 0.34);
  cordRight.rotation.z = 0.04;
  group.add(cordRight);

  const agletRight = new THREE.Mesh(agletGeo, metalMaterial);
  agletRight.position.set(0.11, 0.16, 0.34);
  group.add(agletRight);

  // 7. Heavyweight Sleeves
  const sleeveGeo = new THREE.CylinderGeometry(0.26, 0.30, 0.72, 32, 16);
  const cuffGeo = new THREE.CylinderGeometry(0.22, 0.24, 0.14, 24);

  // Left Sleeve
  const sleeveLeft = new THREE.Mesh(sleeveGeo, fabricMaterial);
  sleeveLeft.position.set(-0.84, 0.36, 0);
  sleeveLeft.rotation.z = Math.PI / 3.4;
  sleeveLeft.rotation.y = -0.12;
  sleeveLeft.castShadow = true;
  group.add(sleeveLeft);

  // Left Ribbed Cuff
  const cuffLeft = new THREE.Mesh(cuffGeo, ribMaterial);
  cuffLeft.position.set(-1.08, 0.18, 0);
  cuffLeft.rotation.z = Math.PI / 3.4;
  group.add(cuffLeft);

  // Right Sleeve
  const sleeveRight = new THREE.Mesh(sleeveGeo, fabricMaterial);
  sleeveRight.position.set(0.84, 0.36, 0);
  sleeveRight.rotation.z = -Math.PI / 3.4;
  sleeveRight.rotation.y = 0.12;
  sleeveRight.castShadow = true;
  group.add(sleeveRight);

  // Right Ribbed Cuff
  const cuffRight = new THREE.Mesh(cuffGeo, ribMaterial);
  cuffRight.position.set(1.08, 0.18, 0);
  cuffRight.rotation.z = -Math.PI / 3.4;
  group.add(cuffRight);

  return {
    group,
    materials,
    updateColor: (hex: string) => {
      fabricMaterial.color.set(hex);
      ribMaterial.color.set(hex);
      const darker = new THREE.Color(hex).multiplyScalar(0.78);
      innerHoodMaterial.color.set(darker);
    },
    updateTexture: (tex: THREE.CanvasTexture | null) => {
      fabricMaterial.map = tex;
      fabricMaterial.needsUpdate = true;
    },
    dispose: () => {
      torsoGeo.dispose();
      hemGeo.dispose();
      pocketGeo.dispose();
      hoodGeo.dispose();
      innerHoodGeo.dispose();
      neckRimGeo.dispose();
      grommetGeo.dispose();
      cordGeo.dispose();
      agletGeo.dispose();
      sleeveGeo.dispose();
      cuffGeo.dispose();
      materials.forEach(m => m.dispose());
    },
  };
}

global.self = global;

class FileReaderMock {
  readAsArrayBuffer(blob) {
    if (blob && blob.arrayBuffer) {
      blob.arrayBuffer().then((buf) => {
        this.result = buf;
        if (this.onloadend) this.onloadend();
        if (this.onload) this.onload({ target: this });
      });
    } else {
      this.result = blob;
      if (this.onloadend) this.onloadend();
      if (this.onload) this.onload({ target: this });
    }
  }
}
global.FileReader = FileReaderMock;

const fs = require('fs');
const path = require('path');
const THREE = require('three');
const { GLTFExporter } = require('three/examples/jsm/exporters/GLTFExporter.js');

function createRealisticCap() {
  const capGroup = new THREE.Group();
  capGroup.name = 'RealisticBaseballCap';

  // Base materials with PBR twill properties
  const crownMaterial = new THREE.MeshStandardMaterial({
    name: 'CapCrownFabric',
    color: 0x222222,
    roughness: 0.85,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const frontPanelMaterial = new THREE.MeshStandardMaterial({
    name: 'CapFrontPanel',
    color: 0x222222,
    roughness: 0.82,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });

  const brimMaterial = new THREE.MeshStandardMaterial({
    name: 'CapBrimFabric',
    color: 0x222222,
    roughness: 0.78,
    metalness: 0.03,
    side: THREE.DoubleSide,
  });

  const detailMaterial = new THREE.MeshStandardMaterial({
    name: 'CapDetails',
    color: 0x111111,
    roughness: 0.65,
    metalness: 0.2,
  });

  const metalMaterial = new THREE.MeshStandardMaterial({
    name: 'CapHardware',
    color: 0x888888,
    roughness: 0.3,
    metalness: 0.85,
  });

  // 1. Crown Geometry (6-Panel Contoured Dome with anatomical head shape)
  // Radius X: 0.76, Y: 0.68, Z: 0.82
  const crownWidthSegments = 64;
  const crownHeightSegments = 32;
  const crownGeo = new THREE.BufferGeometry();

  const vertices = [];
  const uvs = [];
  const indices = [];

  // Generate 6-panel dome with back cutout
  for (let lat = 0; lat <= crownHeightSegments; lat++) {
    const theta = (lat / crownHeightSegments) * (Math.PI * 0.50); // Down to base equator
    const sinTheta = Math.sin(theta);
    const cosTheta = Math.cos(theta);

    for (let lon = 0; lon <= crownWidthSegments; lon++) {
      const phi = (lon / crownWidthSegments) * (Math.PI * 2);
      const sinPhi = Math.sin(phi);
      const cosPhi = Math.cos(phi);

      // Anatomical cap proportions: longer front-to-back, slightly wider at sides
      let rx = 0.75 * (1 + 0.02 * Math.cos(6 * phi)); // 6-panel subtle seam indentation
      let ry = 0.66;
      let rz = 0.82 * (1 + 0.02 * Math.cos(6 * phi));

      // Forehead panel structure: flatter front panel
      if (cosPhi > 0.4 && lat > 8) {
        rz += (1 - lat / crownHeightSegments) * 0.03;
      }

      let x = rx * sinTheta * sinPhi;
      let y = ry * cosTheta - 0.08;
      let z = rz * sinTheta * cosPhi;

      // Back arch cutout (keyhole opening at the back: -Z direction)
      // When cosPhi is near -1 (back), cut an arch
      const isBack = cosPhi < -0.65;
      const isLowerThird = lat > crownHeightSegments * 0.62;
      if (isBack && isLowerThird) {
        // Cutout curve arch
        const backAngle = Math.abs(phi - Math.PI);
        const archThreshold = 0.55;
        if (backAngle < archThreshold) {
          const archHeight = Math.cos((backAngle / archThreshold) * (Math.PI * 0.5)) * 0.22;
          y += archHeight;
          if (y > ry * cosTheta) {
            y = ry * cosTheta; // clamp
          }
        }
      }

      vertices.push(x, y, z);

      // UV Coordinates: Map crown onto UV space
      const u = lon / crownWidthSegments;
      const v = 1 - lat / crownHeightSegments;
      uvs.push(u, v);
    }
  }

  for (let lat = 0; lat < crownHeightSegments; lat++) {
    for (let lon = 0; lon < crownWidthSegments; lon++) {
      const first = lat * (crownWidthSegments + 1) + lon;
      const second = first + crownWidthSegments + 1;

      indices.push(first, second, first + 1);
      indices.push(second, second + 1, first + 1);
    }
  }

  crownGeo.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3));
  crownGeo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  crownGeo.setIndex(indices);
  crownGeo.computeVertexNormals();

  const crownMesh = new THREE.Mesh(crownGeo, crownMaterial);
  crownMesh.name = 'Cap_Crown';
  crownMesh.castShadow = true;
  crownMesh.receiveShadow = true;
  capGroup.add(crownMesh);

  // 2. Curved Visor / Bill (Classic baseball cap visor extending forward)
  const brimCols = 32;
  const brimRows = 16;
  const brimVerts = [];
  const brimUvs = [];
  const brimIndices = [];

  for (let r = 0; r <= brimRows; r++) {
    const v = r / brimRows;
    // Extends forward from forehead edge (z = 0.76) to tip (z = 1.34)
    const forward = 0.76 + v * 0.56;
    // Gentle natural baseball cap visor slope (slightly downwards)
    const baseSlope = -0.08 - v * 0.09;

    for (let c = 0; c <= brimCols; c++) {
      const u = c / brimCols;
      // Arc angle across the front: -55 deg to +55 deg
      const angle = (-0.6 + u * 1.2) * (Math.PI * 0.45);
      const w = Math.sin(angle);
      const d = Math.cos(angle);

      // Width of visor: starts at forehead width, curves smoothly to rounded tip
      const spanFactor = (0.75 - v * 0.12);
      const x = spanFactor * w;
      const z = forward * d;

      // Realistic subtle arch curve across the visor bill
      const archDroop = -Math.pow(w, 2) * 0.05;
      const y = baseSlope + archDroop;

      brimVerts.push(x, y, z);
      brimUvs.push(u, v);
    }
  }

  for (let r = 0; r < brimRows; r++) {
    for (let c = 0; c < brimCols; c++) {
      const first = r * (brimCols + 1) + c;
      const second = first + brimCols + 1;
      brimIndices.push(first, second, first + 1);
      brimIndices.push(second, second + 1, first + 1);
    }
  }

  const brimGeo = new THREE.BufferGeometry();
  brimGeo.setAttribute('position', new THREE.Float32BufferAttribute(brimVerts, 3));
  brimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(brimUvs, 2));
  brimGeo.setIndex(brimIndices);
  brimGeo.computeVertexNormals();

  const brimMesh = new THREE.Mesh(brimGeo, brimMaterial);
  brimMesh.name = 'Cap_Brim';
  brimMesh.castShadow = true;
  brimMesh.receiveShadow = true;
  capGroup.add(brimMesh);

  // Undervisor backing (offset 0.012 underneath for realistic fabric thickness)
  const underBrimVerts = [];
  for (let i = 0; i < brimVerts.length; i += 3) {
    underBrimVerts.push(brimVerts[i], brimVerts[i + 1] - 0.012, brimVerts[i + 2]);
  }
  const underBrimGeo = new THREE.BufferGeometry();
  underBrimGeo.setAttribute('position', new THREE.Float32BufferAttribute(underBrimVerts, 3));
  underBrimGeo.setAttribute('uv', new THREE.Float32BufferAttribute(brimUvs, 2));
  const underIndices = [];
  for (let i = 0; i < brimIndices.length; i += 3) {
    underIndices.push(brimIndices[i], brimIndices[i + 2], brimIndices[i + 1]);
  }
  underBrimGeo.setIndex(underIndices);
  underBrimGeo.computeVertexNormals();

  const underBrimMesh = new THREE.Mesh(underBrimGeo, brimMaterial);
  underBrimMesh.name = 'Cap_Undervisor';
  capGroup.add(underBrimMesh);

  // 4. Top Squatchee Button at apex
  const buttonGeo = new THREE.SphereGeometry(0.048, 16, 12);
  buttonGeo.scale(1, 0.45, 1);
  const buttonMesh = new THREE.Mesh(buttonGeo, detailMaterial);
  buttonMesh.name = 'Cap_TopButton';
  buttonMesh.position.set(0, 0.58, 0);
  capGroup.add(buttonMesh);

  // 5. Six Panel Seam Piping Lines (Raised ridges separating the 6 panels)
  for (let p = 0; p < 6; p++) {
    const angle = (p / 6) * Math.PI * 2;
    const curvePoints = [];
    for (let t = 0; t <= 16; t++) {
      const frac = t / 16;
      const lat = frac * (Math.PI * 0.52);
      const rx = 0.755;
      const ry = 0.665;
      const rz = 0.825;
      const x = rx * Math.sin(lat) * Math.sin(angle);
      const y = ry * Math.cos(lat) - 0.078;
      const z = rz * Math.sin(lat) * Math.cos(angle);
      curvePoints.push(new THREE.Vector3(x, y, z));
    }
    const seamCurve = new THREE.CatmullRomCurve3(curvePoints);
    const seamGeo = new THREE.TubeGeometry(seamCurve, 16, 0.006, 6, false);
    const seamMesh = new THREE.Mesh(seamGeo, detailMaterial);
    seamMesh.name = `Cap_Seam_${p}`;
    capGroup.add(seamMesh);
  }

  // 6. Embroidered Eyelets (6 ventilation holes on panels)
  for (let p = 0; p < 6; p++) {
    const angle = (p / 6) * Math.PI * 2 + (Math.PI / 6);
    const lat = Math.PI * 0.28;
    const x = 0.758 * Math.sin(lat) * Math.sin(angle);
    const y = 0.668 * Math.cos(lat) - 0.08;
    const z = 0.828 * Math.sin(lat) * Math.cos(angle);

    const eyeletGeo = new THREE.TorusGeometry(0.016, 0.005, 8, 16);
    const eyeletMesh = new THREE.Mesh(eyeletGeo, metalMaterial);
    eyeletMesh.position.set(x, y, z);
    eyeletMesh.lookAt(x * 1.5, y * 1.5, z * 1.5);
    eyeletMesh.name = `Cap_Eyelet_${p}`;
    capGroup.add(eyeletMesh);
  }

  // 7. Adjustable Back Strap & Buckle across the rear arch
  // Strap spanning across the back cutout
  const strapCurvePoints = [];
  for (let i = 0; i <= 10; i++) {
    const t = -0.32 + (i / 10) * 0.64;
    const x = t;
    const y = -0.06;
    const z = -0.76 - (1 - Math.abs(t / 0.32)) * 0.04;
    strapCurvePoints.push(new THREE.Vector3(x, y, z));
  }
  const strapCurve = new THREE.CatmullRomCurve3(strapCurvePoints);
  const strapGeo = new THREE.TubeGeometry(strapCurve, 12, 0.018, 8, false);
  strapGeo.scale(1, 0.3, 1); // flat strap profile
  const strapMesh = new THREE.Mesh(strapGeo, detailMaterial);
  strapMesh.name = 'Cap_BackStrap';
  capGroup.add(strapMesh);

  // Metal Buckle in center of back strap
  const buckleGeo = new THREE.BoxGeometry(0.07, 0.035, 0.02);
  const buckleMesh = new THREE.Mesh(buckleGeo, metalMaterial);
  buckleMesh.name = 'Cap_Buckle';
  buckleMesh.position.set(0, -0.06, -0.80);
  capGroup.add(buckleMesh);

  // 8. Lower Sweatband Binding Rim around base of cap
  const rimPoints = [];
  for (let i = 0; i <= 36; i++) {
    const angle = (i / 36) * Math.PI * 2;
    // Follow lower contour excluding the back arch
    const cosAngle = Math.cos(angle);
    if (cosAngle > -0.65) { // Skip cutout zone
      const x = 0.75 * Math.sin(angle);
      const y = -0.08;
      const z = 0.82 * Math.cos(angle);
      rimPoints.push(new THREE.Vector3(x, y, z));
    }
  }
  if (rimPoints.length > 2) {
    const rimCurve = new THREE.CatmullRomCurve3(rimPoints);
    const rimGeo = new THREE.TubeGeometry(rimCurve, 28, 0.012, 6, false);
    const rimMesh = new THREE.Mesh(rimGeo, detailMaterial);
    rimMesh.name = 'Cap_LowerRim';
    capGroup.add(rimMesh);
  }

  return capGroup;
}

async function exportCap() {
  console.log('Generating realistic 3D Cap geometry...');
  const cap = createRealisticCap();

  const exporter = new GLTFExporter();
  const outputPath = path.join(__dirname, '..', 'public', 'models', 'cap.glb');

  return new Promise((resolve, reject) => {
    exporter.parse(
      cap,
      (gltfBinary) => {
        fs.writeFileSync(outputPath, Buffer.from(gltfBinary));
        console.log(`✔ Successfully exported realistic Cap model to: ${outputPath} (${fs.statSync(outputPath).size} bytes)`);
        resolve(outputPath);
      },
      (error) => {
        console.error('Error exporting Cap GLB:', error);
        reject(error);
      },
      { binary: true }
    );
  });
}

exportCap().catch(console.error);

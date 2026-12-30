import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';

function placeGrounded(THREE, raw, targetHeight, rotY = 0) {
  const clone = raw.clone(true);
  clone.rotation.y = rotY;
  clone.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of mats) {
        if (m?.isMeshStandardMaterial) {
          m.envMapIntensity = 1.05;
        }
      }
    }
  });
  const wrapper = new THREE.Group();
  wrapper.add(clone);
  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrapper);
  const sz = new THREE.Vector3();
  const ct = new THREE.Vector3();
  box.getSize(sz);
  box.getCenter(ct);
  const sc = targetHeight / Math.max(sz.y, 0.0001);
  clone.scale.setScalar(sc);
  clone.position.set(-ct.x * sc, -box.min.y * sc, -ct.z * sc);
  return wrapper;
}

export async function loadDisimulaModels(THREE, basePath = './models/') {
  const loader = new GLTFLoader();
  loader.setMeshoptDecoder(MeshoptDecoder);

  const loadOne = (file) =>
    new Promise((resolve) => {
      loader.load(
        `${basePath}${file}`,
        (gltf) => resolve(gltf.scene),
        undefined,
        (err) => {
          console.warn(`[disimula] Could not load ${file}:`, err);
          resolve(null);
        }
      );
    });

  const [
    marbleBust,
    rubberDuck,
    bronzeWhale,
    bronzeShark,
    horseStatue,
    antiqueVase,
    brassVase,
    pottedPlant
  ] = await Promise.all([
    loadOne('marble_bust.glb'),
    loadOne('rubber_duck.glb'),
    loadOne('bronze_whale.glb'),
    loadOne('bronze_shark.glb'),
    loadOne('horse_statue.glb'),
    loadOne('antique_vase.glb'),
    loadOne('brass_vase.glb'),
    loadOne('potted_plant.glb')
  ]);

  const templates = {
    marbleBust,
    rubberDuck,
    bronzeWhale,
    bronzeShark,
    horseStatue,
    antiqueVase,
    brassVase,
    pottedPlant
  };

  function spawn(key, targetHeight, rotY = 0) {
    const raw = templates[key];
    if (!raw) return null;
    return placeGrounded(THREE, raw, targetHeight, rotY);
  }

  return { spawn };
}

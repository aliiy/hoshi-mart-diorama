import * as THREE from 'three';
import { buildBuilding } from './store_building.js';
import {
  ProductBatch,
  buildGondolas,
  buildChiller,
  buildDrinkCooler,
  buildIceCreamChest,
} from './store_goods.js';
import { buildFittings } from './store_fittings.js';

export function buildStore(scene) {
  const root = new THREE.Group();
  root.name = 'hoshi_mart_store';
  scene.add(root);

  const handles = buildBuilding(root);
  handles.steamEmitters = [];

  const batch = new ProductBatch();
  buildGondolas(root, batch, handles);
  buildChiller(root, batch, handles);
  buildDrinkCooler(root, batch, handles);
  buildIceCreamChest(root, batch, handles);
  handles.batchCount = batch.finalize(root);
  buildFittings(root, handles);

  root.updateMatrixWorld(true);
  return { root, handles };
}

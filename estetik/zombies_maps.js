import {
  MAPS,
  getTerrainHeight,
  getMapSpawns,
  buildOrganicTerrainMesh,
  addAtmosphere
} from "./map_terrain.js";
import { createMapBuilder } from "./map_builder.js";
import { buildNoreMap } from "./map_nore.js";
import { buildUrbainMap } from "./map_urbain.js";

export { MAPS, getTerrainHeight, getMapSpawns };

export function buildZombieMap(scene, mapId) {
  const safeId = MAPS[mapId] ? mapId : "nore";
  const mapCfg = MAPS[safeId];
  const heightFn = (x, z) => getTerrainHeight(safeId, x, z);

  const builder = createMapBuilder(scene, heightFn);

  const terrainMesh = buildOrganicTerrainMesh(safeId, heightFn);
  scene.add(terrainMesh);
  builder.worldMeshes.push(terrainMesh);
  addAtmosphere(scene, safeId, builder.animatedProps);

  const mapBounds = safeId === "urbain"
    ? buildUrbainMap(builder)
    : buildNoreMap(builder);

  return {
    mapCfg,
    getTerrainHeight: heightFn,
    mapBounds,
    playerSpawns: getMapSpawns(safeId),
    colliders: builder.colliders,
    worldMeshes: builder.worldMeshes,
    doorObjects: builder.doorObjects,
    barricadeObjects: builder.barricadeObjects,
    stations: builder.stations,
    boxSpots: builder.boxSpots,
    ladders: builder.ladders,
    navNodes: builder.navNodes,
    animatedProps: builder.animatedProps
  };
}

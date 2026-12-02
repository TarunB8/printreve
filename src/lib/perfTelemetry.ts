import type * as THREE from 'three';

interface RendererEntry {
  id: string;
  renderer: THREE.WebGLRenderer;
}

const activeRenderers = new Map<string, RendererEntry>();
let contextLostEvents = 0;

export function registerPerfRenderer(id: string, renderer: THREE.WebGLRenderer): () => void {
  activeRenderers.set(id, { id, renderer });

  const onLost = () => {
    contextLostEvents += 1;
  };
  renderer.domElement.addEventListener('webglcontextlost', onLost);

  return () => {
    renderer.domElement.removeEventListener('webglcontextlost', onLost);
    activeRenderers.delete(id);
  };
}

export function getPerfRenderers() {
  return Array.from(activeRenderers.values()).map(({ id, renderer }) => ({
    id,
    calls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
    geometries: renderer.info.memory.geometries,
    textures: renderer.info.memory.textures,
    programs: renderer.info.programs?.length ?? 0,
  }));
}

export function getContextLostCount(): number {
  return contextLostEvents;
}

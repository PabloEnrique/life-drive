import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import type { PhysicsWorld } from '@/core/PhysicsWorld';

export interface MapLoadResult {
  scene: THREE.Group;
  spawnPosition: { x: number; y: number; z: number };
  spawnRotation: { x: number; y: number; z: number; w: number };
}

/**
 * Loads a GLB map file, injects it into the Three.js scene,
 * and generates Rapier trimesh colliders from the geometry.
 */
export class MapLoader {
  private _loader = new GLTFLoader();

  /**
   * Load a GLB file and generate physics colliders.
   * @param url          - Path to the .glb file (relative to public/)
   * @param physicsWorld - PhysicsWorld instance for collider creation
   */
  async load(url: string, physicsWorld: PhysicsWorld): Promise<MapLoadResult> {
    const gltf = await this._loader.loadAsync(url);
    const scene = gltf.scene;

    // Find spawn point node
    let spawnPosition = { x: 0, y: 2, z: 0 };
    let spawnRotation = { x: 0, y: 0, z: 0, w: 1 };

    scene.traverse((node) => {
      if (node.name === 'spawn_point' || node.name === 'SpawnPoint') {
        spawnPosition = {
          x: node.position.x,
          y: node.position.y,
          z: node.position.z,
        };
        spawnRotation = {
          x: node.quaternion.x,
          y: node.quaternion.y,
          z: node.quaternion.z,
          w: node.quaternion.w,
        };
      }
    });

    // Generate trimesh colliders from all mesh geometry
    this._createColliders(scene, physicsWorld);

    return { scene, spawnPosition, spawnRotation };
  }

  /**
   * Create a flat procedural test track as fallback.
   */
  createTestTrack(physicsWorld: PhysicsWorld): MapLoadResult {
    const group = new THREE.Group();

    // Ground plane
    const groundGeom = new THREE.PlaneGeometry(200, 200);
    groundGeom.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x444444,
      roughness: 0.9,
    });
    const groundMesh = new THREE.Mesh(groundGeom, groundMat);
    groundMesh.receiveShadow = true;
    group.add(groundMesh);

    // Grid helper for visual reference
    const grid = new THREE.GridHelper(200, 100, 0x666666, 0x333333);
    group.add(grid);

    // Create physics ground — static body with a cuboid (thin box)
    const staticBody = physicsWorld.createStaticBody({ x: 0, y: -0.5, z: 0 });
    physicsWorld.createCuboidCollider(staticBody, { x: 100, y: 0.5, z: 100 });

    return {
      scene: group,
      spawnPosition: { x: 0, y: 2, z: 0 },
      spawnRotation: { x: 0, y: 0, z: 0, w: 1 },
    };
  }

  /**
   * Traverse the scene and create trimesh colliders from mesh geometry.
   */
  private _createColliders(scene: THREE.Group, physicsWorld: PhysicsWorld): void {
    const staticBody = physicsWorld.createStaticBody({ x: 0, y: 0, z: 0 });

    scene.traverse((node) => {
      if (!(node instanceof THREE.Mesh)) return;

      // Use nodes named 'collision' preferentially, otherwise all meshes
      const isCollisionNode = node.name.toLowerCase().includes('collision');
      const geometry = node.geometry as THREE.BufferGeometry;

      if (!geometry.attributes['position']) return;

      // Apply world transform to vertices
      node.updateWorldMatrix(true, false);
      const clonedGeom = geometry.clone();
      clonedGeom.applyMatrix4(node.matrixWorld);

      const posAttr = clonedGeom.getAttribute('position');
      const vertices = new Float32Array(posAttr.count * 3);
      for (let i = 0; i < posAttr.count; i++) {
        vertices[i * 3] = posAttr.getX(i);
        vertices[i * 3 + 1] = posAttr.getY(i);
        vertices[i * 3 + 2] = posAttr.getZ(i);
      }

      let indices: Uint32Array;
      if (clonedGeom.index) {
        indices = new Uint32Array(clonedGeom.index.array);
      } else {
        // Non-indexed geometry: create sequential indices
        indices = new Uint32Array(posAttr.count);
        for (let i = 0; i < posAttr.count; i++) {
          indices[i] = i;
        }
      }

      try {
        physicsWorld.createTrimeshCollider(staticBody, vertices, indices);
      } catch (error: unknown) {
        console.warn('[MapLoader] Failed to create trimesh collider for', node.name, error);
      }

      // Hide collision-only nodes
      if (isCollisionNode) {
        node.visible = false;
      }
    });
  }
}


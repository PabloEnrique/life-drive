import RAPIER from '@dimforge/rapier3d-compat';

import { GRAVITY } from '@/core/constants';

/**
 * Wrapper around the Rapier physics world.
 * Owns the WASM lifetime — all Rapier objects must be created through this class.
 */
export class PhysicsWorld {
  private _world: RAPIER.World | null = null;
  private _initialized = false;

  /** Whether the Rapier WASM module and world are ready */
  get initialized(): boolean {
    return this._initialized;
  }

  /** Direct access to underlying Rapier world (use with care) */
  get world(): RAPIER.World {
    if (!this._world) {
      throw new Error('[PhysicsWorld] Not initialized — call init() first');
    }
    return this._world;
  }

  /**
   * Initialize the Rapier WASM module and create the physics world.
   * Must be called (and awaited) before any other method.
   */
  async init(): Promise<void> {
    await RAPIER.init();

    const gravity = new RAPIER.Vector3(0.0, GRAVITY, 0.0);
    this._world = new RAPIER.World(gravity);
    this._initialized = true;
  }

  /**
   * Step the physics simulation by the fixed timestep.
   * @param dt - Fixed delta time in seconds (should always be FIXED_DT).
   */
  step(dt: number): void {
    const world = this.world;
    world.timestep = dt;
    world.step();
  }

  /**
   * Create a dynamic rigid body.
   */
  createDynamicBody(
    position: { x: number; y: number; z: number },
    mass: number,
  ): RAPIER.RigidBody {
    const desc = RAPIER.RigidBodyDesc.dynamic()
      .setTranslation(position.x, position.y, position.z)
      .setAdditionalMass(mass);
    return this.world.createRigidBody(desc);
  }

  /**
   * Create a fixed (static) rigid body.
   */
  createStaticBody(position: { x: number; y: number; z: number }): RAPIER.RigidBody {
    const desc = RAPIER.RigidBodyDesc.fixed().setTranslation(
      position.x,
      position.y,
      position.z,
    );
    return this.world.createRigidBody(desc);
  }

  /**
   * Attach a cuboid collider to a rigid body.
   */
  createCuboidCollider(
    body: RAPIER.RigidBody,
    halfExtents: { x: number; y: number; z: number },
  ): RAPIER.Collider {
    const desc = RAPIER.ColliderDesc.cuboid(halfExtents.x, halfExtents.y, halfExtents.z);
    return this.world.createCollider(desc, body);
  }

  /**
   * Attach a trimesh collider to a rigid body (static geometry only).
   */
  createTrimeshCollider(
    body: RAPIER.RigidBody,
    vertices: Float32Array,
    indices: Uint32Array,
  ): RAPIER.Collider {
    const desc = RAPIER.ColliderDesc.trimesh(vertices, indices);
    return this.world.createCollider(desc, body);
  }

  /**
   * Cast a ray from origin in direction, returning the first hit.
   */
  castRay(
    origin: { x: number; y: number; z: number },
    direction: { x: number; y: number; z: number },
    maxToi: number,
    excludeBody?: RAPIER.RigidBody,
  ): { hit: boolean; toi: number; normal: { x: number; y: number; z: number } } {
    const ray = new RAPIER.Ray(
      new RAPIER.Vector3(origin.x, origin.y, origin.z),
      new RAPIER.Vector3(direction.x, direction.y, direction.z),
    );

    const result = this.world.castRay(
      ray,
      maxToi,
      true, // solid
      undefined, // query filter flags
      undefined, // filter groups
      undefined, // filter collider
      excludeBody ?? undefined,
    );

    if (result) {
      const hitPoint = ray.pointAt(result.timeOfImpact);
      const normal = result.collider.castRayAndGetNormal(ray, maxToi, true);
      return {
        hit: true,
        toi: result.timeOfImpact,
        normal: normal
          ? { x: normal.normal.x, y: normal.normal.y, z: normal.normal.z }
          : { x: 0, y: 1, z: 0 },
      };
    }

    return { hit: false, toi: maxToi, normal: { x: 0, y: 1, z: 0 } };
  }

  /**
   * Cleanup and free all Rapier resources.
   */
  destroy(): void {
    if (this._world) {
      this._world.free();
      this._world = null;
    }
    this._initialized = false;
  }
}


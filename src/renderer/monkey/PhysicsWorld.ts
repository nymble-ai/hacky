import Matter from 'matter-js';

const { Engine, Bodies, Composite } = Matter;

export class PhysicsWorld {
  engine: Matter.Engine;
  world: Matter.World;
  screenWidth: number;
  screenHeight: number;
  walls: Record<string, Matter.Body>;

  constructor(screenWidth: number, screenHeight: number) {
    this.engine = Engine.create({
      gravity: { x: 0, y: 0.8, scale: 0.001 },
    });
    this.world = this.engine.world;
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    this.walls = {};
    this._createWalls();
  }

  private _createWalls(): void {
    const t = 60;
    const w = this.screenWidth;
    const h = this.screenHeight;
    const opts: Matter.IBodyDefinition = { isStatic: true, friction: 0.6, restitution: 0.3 };
    this.walls.bottom = Bodies.rectangle(w / 2, h + t / 2, w + 400, t, opts);
    this.walls.top = Bodies.rectangle(w / 2, -t / 2, w + 400, t, opts);
    this.walls.left = Bodies.rectangle(-t / 2, h / 2, t, h + 400, opts);
    this.walls.right = Bodies.rectangle(w + t / 2, h / 2, t, h + 400, opts);
    Composite.add(this.world, Object.values(this.walls));
  }

  updateBoundaries(newW: number, newH: number): void {
    Composite.remove(this.world, Object.values(this.walls));
    this.screenWidth = newW;
    this.screenHeight = newH;
    this._createWalls();
  }

  step(dt: number): void {
    Engine.update(this.engine, dt);
  }
}

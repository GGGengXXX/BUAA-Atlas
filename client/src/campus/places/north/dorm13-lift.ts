export const H = 3.3;
export const levels = Array.from({ length: 7 }, (_, f) => f * H);
export const liftWall = 184.05;
export const liftDoors = [483.42, 486.18];

// 每台梯独立运行。开度同时驱动门扇、门口碰撞和进出提示。
export const depth = 2.15;
type Phase = "idle" | "opening" | "open" | "closing" | "moving";
export class Lift {
  y = 0;
  gap = 0;
  target = 0;
  passenger = false;
  phase: Phase = "idle";
  private start = 0;
  private elapsed = 0;
  get live() {
    return this.phase !== "idle" && this.phase !== "open";
  }
  get level() {
    return Math.round(this.y / H) + 1;
  }
  call(level: number, passenger = false) {
    if (
      this.live ||
      levels[level - 1] === undefined ||
      !Number.isInteger(level)
    )
      return false;
    if (passenger && (this.phase !== "open" || level === this.level))
      return false;
    this.target = levels[level - 1];
    this.passenger = passenger;
    this.start = this.y;
    this.elapsed = 0;
    this.phase = this.target === this.y ? "opening" : "closing";
    return true;
  }
  close() {
    if (this.phase === "open") {
      this.target = this.y;
      this.start = this.y;
      this.elapsed = 0;
      this.phase = "closing";
    }
  }
  tick(dt: number) {
    if (this.phase === "closing") {
      this.gap = Math.max(0, this.gap - dt / 0.82);
      if (!this.gap) this.phase = this.target === this.y ? "idle" : "moving";
    } else if (this.phase === "moving") {
      this.elapsed += dt;
      const t = Math.min(
        1,
        this.elapsed / (0.8 + Math.abs(this.target - this.start) / 4.6),
      );
      this.y = this.start + (this.target - this.start) * t * t * (3 - 2 * t);
      if (t === 1) {
        this.y = this.target;
        this.phase = "opening";
      }
    } else if (this.phase === "opening") {
      this.gap = Math.min(1, this.gap + dt / 0.82);
      if (this.gap === 1) {
        this.phase = "open";
        this.passenger = false;
      }
    }
  }
}
export const cars = liftDoors.map(() => new Lift());
export function nearestCar(x: number) {
  return x < (liftDoors[0] + liftDoors[1]) / 2 ? 0 : 1;
}
export function cabinAt(x: number, z: number, y: number) {
  if (z > liftWall + 0.18 || z < liftWall - depth + 0.16) return -1;
  const i = nearestCar(x),
    car = cars[i];
  return Math.abs(x - liftDoors[i]) < 0.85 && Math.abs(y - car.y) < 0.03
    ? i
    : -1;
}
export function cabinFloor(x: number, z: number, y: number) {
  if (z > liftWall + 0.18 || z < liftWall - depth + 0.16) return false;
  const i = nearestCar(x),
    car = cars[i],
    dx = Math.abs(x - liftDoors[i]);
  if (Math.abs(y - car.y) > 0.03 || car.phase !== "open") return false;
  return dx < (z > liftWall - 0.24 ? 0.56 : 0.85);
}

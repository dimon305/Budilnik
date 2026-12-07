export class CinematicCamera {
  constructor(camera) {
    this.camera = camera;
    this.time = 0;
    this.radius = 26;
    this.height = 11;
    this.speed = 0.12;
  }

  update(dt, focusX = 0, focusZ = 10) {
    this.time += dt * this.speed;
    const angle = this.time;
    const x = focusX + Math.sin(angle) * this.radius;
    const z = focusZ + Math.cos(angle) * this.radius;
    const y = this.height + Math.sin(this.time * 0.7) * 2.2;

    this.camera.position.lerp({ x, y, z }, 0.02);
    this.camera.lookAt(focusX, 1.2, focusZ);
  }

  snapTo(focusX = 0, focusZ = 10) {
    const angle = this.time;
    this.camera.position.set(
      focusX + Math.sin(angle) * this.radius,
      this.height,
      focusZ + Math.cos(angle) * this.radius,
    );
    this.camera.lookAt(focusX, 1.2, focusZ);
  }

  reset() {
    this.time = Math.random() * Math.PI * 2;
  }
}

// Keyboard + mouse input. The game is controlled with WASD/arrows to move,
// mouse click to pass toward the cursor, Space to shoot, Shift to sprint,
// Q/Tab to switch player, X to tackle, P to pause, R to restart, Enter to start.
export class Input {
  constructor(canvas) {
    this.keys = new Set();
    this.mouse = { x: 0, y: 0, down: false, clicked: false, clickX: 0, clickY: 0 };
    this._pressed = new Set();
    canvas.tabIndex = 0;
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      if (!e.repeat) this._pressed.add(e.key.toLowerCase());
      this.keys.add(e.key.toLowerCase());
    });
    window.addEventListener('keyup', (e) => {
      this.keys.delete(e.key.toLowerCase());
    });
    canvas.addEventListener('mousemove', (e) => {
      // Map client pixels to canvas pixels: the canvas is scaled by CSS to
      // fit the window, so the click target is the scaled position, not the
      // raw client coordinate.
      const r = canvas.getBoundingClientRect();
      this.mouse.x = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.y = ((e.clientY - r.top) / r.height) * canvas.height;
    });
    canvas.addEventListener('mousedown', (e) => {
      this.mouse.down = true;
      const r = canvas.getBoundingClientRect();
      this.mouse.clickX = ((e.clientX - r.left) / r.width) * canvas.width;
      this.mouse.clickY = ((e.clientY - r.top) / r.height) * canvas.height;
      this.mouse.clicked = true;
    });
    window.addEventListener('mouseup', () => {
      this.mouse.down = false;
    });
    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  // True only on the frame the key went down.
  pressed(key) {
    return this._pressed.has(key.toLowerCase());
  }

  // True only on the frame the mouse was clicked.
  clicked() {
    return this.mouse.clicked;
  }

  // Movement vector from WASD/arrows, normalised.
  // Note: holding two keys at once (e.g. W+D) moves diagonally at the same
  // speed, not faster — the 1/sqrt(2) factor keeps diagonal pace honest.
  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    if (x !== 0 && y !== 0) {
      const inv = 1 / Math.sqrt(2);
      x *= inv;
      y *= inv;
    }
    return { x, y };
  }

  sprinting() {
    return this.keys.has('shift');
  }

  endFrame() {
    this._pressed.clear();
    this.mouse.clicked = false;
  }
}

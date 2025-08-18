import React, { useLayoutEffect, useRef } from "react";
import p5 from "p5";



const GameOfLife: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const p5Ref = useRef<p5 | null>(null);
  const initializedRef = useRef(false); // blocks StrictMode double-mount


  useLayoutEffect(() => {
    if (!containerRef.current) return;
    if (initializedRef.current) return; // don't re-init if StrictMode remounts

    // Always start with a clean container
    containerRef.current.innerHTML = "";

    const sketch = (p: p5) => {
      const cellSize = 8;
      let cols = 0;
      let rows = 0;
      let current: number[][] = [];
      let next: number[][] = [];
      let colors: p5.Color[][] = [];

      p.setup = () => {
        p.createCanvas(720, 720);
        p.frameRate(50);

        cols = p.floor(p.width / cellSize);
        rows = p.floor(p.height / cellSize);

        current = Array.from({ length: cols }, () => Array(rows).fill(0));
        next = Array.from({ length: cols }, () => Array(rows).fill(0));
        colors = Array.from({ length: cols }, () => Array.from({ length: rows }, () => p.color(0)));

        p.background(0);
        p.noLoop();
      };

      p.draw = () => {
        p.fill(0, 20);
        p.noStroke();
        p.rect(0, 0, p.width, p.height);
        drawUnderMouse();
        step();
        paint();
      };

      function paint() {
        p.noStroke();
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            if (current[c][r]) {
              p.fill(colors[c][r]);
              const ox = p.random(-cellSize * 0.2, cellSize * 0.2);
              const oy = p.random(-cellSize * 0.2, cellSize * 0.2);
              const x = c * cellSize + cellSize / 2;
              const y = r * cellSize + cellSize / 2;
              p.ellipse(x + ox, y + oy, cellSize * 1.2, cellSize * 1.2);
            }
          }
        }
      }

      p.mousePressed = () => { p.noLoop(); drawUnderMouse(); };
      p.mouseDragged = () => { drawUnderMouse(); };
      p.mouseReleased = () => { p.loop(); };

      function drawUnderMouse() {
        const c0 = p.floor(p.mouseX / cellSize);
        const r0 = p.floor(p.mouseY / cellSize);
        if (c0 < 0 || c0 >= cols || r0 < 0 || r0 >= rows) return;
        current[c0][r0] = 1;
        colors[c0][r0] = pastel();
        paint();
      }

      function step() {
        for (let c = 0; c < cols; c++) {
          for (let r = 0; r < rows; r++) {
            const L = (c - 1 + cols) % cols, R = (c + 1) % cols;
            const A = (r - 1 + rows) % rows, B = (r + 1) % rows;
            const n =
              current[L][A] + current[c][A] + current[R][A] +
              current[L][r] + current[R][r] +
              current[L][B] + current[c][B] + current[R][B];

            if (current[c][r] === 1 && (n < 2 || n > 3)) {
              next[c][r] = 0;
            } else if (current[c][r] === 0 && n === 3) {
              next[c][r] = 1;
              colors[c][r] = pastel();
            } else {
              next[c][r] = current[c][r];
            }
          }
        }
        // swap buffers
        [current, next] = [next, current];
      }

      function pastel(): p5.Color {
        const r = 200 + p.random(55);
        const g = 200 + p.random(55);
        const b = 200 + p.random(55);
        return p.color(r, g, b);
      }
    };

    p5Ref.current = new p5(sketch, containerRef.current);
    initializedRef.current = true;

    return () => {
      // On unmount, cleanly destroy the sketch and empty the container
      if (p5Ref.current) {
        p5Ref.current.remove();
        p5Ref.current = null;
      }
      if (containerRef.current) {
        containerRef.current.innerHTML = "";
      }
      initializedRef.current = false;
    };
  }, []);

  return (
    <div style={{ display: "flex", justifyContent: "center", alignItems: "center", height: "100vh" }}>
      <div className="gol" ref={containerRef} />
    </div>
  );
};

export default GameOfLife;

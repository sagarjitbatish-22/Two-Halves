import * as THREE from "three";
import { COLORS } from "@/lib/scene-state";

import type { MapTheme } from "@/lib/game/rules";

export function mapTexture(side: "left" | "right", withPath = true, theme?: MapTheme) {
  const c = document.createElement("canvas");
  c.width = 512; c.height = 640;
  const g = c.getContext("2d")!;
  g.fillStyle = theme?.paper ?? "#efe4d4"; g.fillRect(0, 0, 512, 640);
  g.strokeStyle = theme?.grid ?? "rgba(90,10,26,0.25)"; g.lineWidth = 1;
  for (let i = 0; i < 640; i += 32) { g.beginPath(); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
  for (let i = 0; i < 512; i += 32) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 640); g.stroke(); }
  g.strokeStyle = theme?.ink ?? "rgba(90,10,26,0.6)"; g.lineWidth = 3;
  for (let k = 0; k < 5; k++) {
    g.beginPath();
    let x = 0, y = 80 + k * 120;
    g.moveTo(x, y);
    while (x < 512) { x += 40; y += Math.sin(x * 0.03 + k + (side === "right" ? 2 : 0)) * 18; g.lineTo(x, y); }
    g.stroke();
  }
  if (withPath) {
    g.strokeStyle = COLORS.crimson; g.lineWidth = 5; g.setLineDash([14, 10]);
    g.beginPath();
    if (side === "left") { g.moveTo(60, 560); g.bezierCurveTo(200, 420, 300, 380, 512, 320); }
    else { g.moveTo(0, 320); g.bezierCurveTo(180, 260, 300, 180, 440, 90); }
    g.stroke(); g.setLineDash([]);
    g.fillStyle = COLORS.crimson;
    g.beginPath(); g.arc(side === "left" ? 60 : 440, side === "left" ? 560 : 90, 12, 0, Math.PI * 2); g.fill();
  } else {
    g.fillStyle = theme?.label ?? "rgba(90,10,26,0.7)"; g.font = "italic 28px 'Playfair Display', serif";
    g.fillText(side === "left" ? "the old well" : "the old oak", side === "left" ? 40 : 300, side === "left" ? 600 : 60);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

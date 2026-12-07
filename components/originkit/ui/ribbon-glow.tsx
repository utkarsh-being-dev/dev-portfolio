"use client";
// Ribbon Glow — Originkit, adapted: same shader field; hex colours only, a single
// pass at reduced resolution, and rendering pauses while off screen.
import { useEffect, useRef, type CSSProperties } from "react";
import { watchOnScreen } from "@/lib/onscreen";

const VERT = `#version 300 es
const vec2 P[3] = vec2[3](vec2(-1.0, -1.0), vec2(3.0, -1.0), vec2(-1.0, 3.0));
void main() { gl_Position = vec4(P[gl_VertexID], 0.0, 1.0); }
`;

const FRAG = `#version 300 es
precision highp float;
uniform vec2 uRes, uMouse;
uniform float uTime, uOn, uReach;
uniform vec3 uC1, uC2, uBg;
out vec4 o;
mat2 rot(float a) { float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }
void main() {
  vec2 pos = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 d = pos - uMouse;
  float w = uOn * exp(-dot(d, d) / (uReach * uReach));
  if (w > 1e-4) pos = uMouse + rot(w * 1.25) * d * (1.0 - 0.3 * min(w, 1.0));
  pos = rot(-3.14159265) * pos;
  float t = uTime * 0.49 + 12.0;
  float breath = (-sin(uTime * 0.735) + sin(uTime * 0.49 + 1.0)) * 0.25 + 0.5;
  vec2 u = rot(0.6) * ((pos - vec2(-0.62, 0.24)) * (1.05 - breath * 0.085));
  mat2 fold = mat2(cos(2.13), sin(2.13), -0.963, cos(2.13));
  vec3 col = vec3(0.0);
  for (float i = 1.0; i <= 84.0; i += 1.0) {
    u.x -= sin(u.y * 0.42 + t + i * 0.007) * 0.13;
    u.y -= sin(u.x * 2.4 - t + i * 0.02) * 0.027;
    u = fold * u * 0.953;
    vec2 q = (u - vec2(0.36 + breath * 0.1, 0.0)) * vec2(2.1, 0.17);
    float g = 0.0021 / (dot(q, q) + 0.0019) * (0.25 + breath * 0.4);
    float r = length(u);
    float k = sin(i * 0.16 + t * 1.2 + r * 2.0) * 0.5 + 0.5;
    col += g * mix(uC1, uC2, k) * (0.62 + 0.5 * k) * exp2(-r * 0.37);
  }
  vec3 x = max(col * 0.62, 0.0);
  col = (x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14);
  col = pow(clamp(col, 0.0, 1.0), vec3(0.85, 0.92, 0.98));
  o = vec4(uBg + col * (1.0 - uBg), 1.0);
}
`;

const rgb = (h: string) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255) as [number, number, number];

type Props = { background?: string; color1?: string; color2?: string; speed?: number; hover?: number; reach?: number; style?: CSSProperties };

export default function RibbonGlow({ background = "#0B0A10", color1 = "#2FD3F2", color2 = "#7B61FF", speed = 50, hover = 100, reach = 240, style }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    const gl = canvas?.getContext("webgl2", { antialias: false, alpha: false, depth: false });
    if (!canvas || !gl) return; // the page background shows through

    const prog = gl.createProgram()!;
    for (const [type, src] of [[gl.VERTEX_SHADER, VERT], [gl.FRAGMENT_SHADER, FRAG]] as const) {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      gl.attachShader(prog, sh);
      gl.deleteShader(sh);
    }
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      console.error("RibbonGlow:", gl.getProgramInfoLog(prog));
      return;
    }
    gl.useProgram(prog);
    const u = (n: string) => gl.getUniformLocation(prog, n);
    const [uRes, uMouse, uTime, uOn, uReach] = ["uRes", "uMouse", "uTime", "uOn", "uReach"].map(u);
    gl.uniform3f(u("uC1"), ...rgb(color1));
    gl.uniform3f(u("uC2"), ...rgb(color2));
    gl.uniform3f(u("uBg"), ...rgb(background));

    const mouse = { x: -9999, y: -9999 };
    const move = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    window.addEventListener("pointermove", move, { passive: true });

    const gate = watchOnScreen(canvas);
    let raf = 0;
    let last = 0;
    let clock = 0;
    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      if (!gate.state.visible) { last = now; return; }
      clock = (clock + Math.min((now - (last || now)) / 1000, 0.05) * (speed / 50)) % 3600;
      last = now;
      const cw = canvas.clientWidth || 1;
      const ch = canvas.clientHeight || 1;
      // soft glow upscales cleanly, so render at 0.6x to keep scrolling smooth
      const w = Math.round(cw * 0.6);
      const h = Math.round(ch * 0.6);
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      gl.uniform2f(uRes, w, h);
      gl.uniform1f(uTime, clock);
      gl.uniform2f(uMouse, (mouse.x - cw / 2) / ch, (ch / 2 - mouse.y) / ch);
      gl.uniform1f(uOn, mouse.x > -9999 ? hover / 100 : 0);
      gl.uniform1f(uReach, reach / ch);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    };
    raf = requestAnimationFrame(render);

    return () => {
      cancelAnimationFrame(raf);
      gate.stop();
      window.removeEventListener("pointermove", move);
      gl.deleteProgram(prog);
    };
  }, [background, color1, color2, speed, hover, reach]);

  return <canvas ref={ref} style={{ display: "block", width: "100%", height: "100%", ...style }} />;
}

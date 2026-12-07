/* eslint-disable */
// Delivered by Originkit · stack: nextjs · styling: tailwind
"use client"
import { useEffect, useRef, useState, type CSSProperties } from "react"

/*
 * FlotsamCistern — a page that has sunk. The frame is a tank of water with
 * the error digits floating in it: move the browser window and the water
 * sloshes round the frame as if the window were the tank; grab a digit, fish
 * it out and toss it back in.
 *
 * Built after a screen recording of a "This page sank" 404 page
 * (F_HEOIamDmlHfRRt.mp4, 480×270, ≈60 fps). Its source was not available, so
 * every number below was measured from the clip's frames:
 *   - the water settles with its surface 62 % down the frame, after filling in
 *     from the bottom over 1.0 s on an ease-out cubic (0.95 → 0.62);
 *   - the light shaft above it fades in linearly from 0.15 s to 1.5 s; its axis
 *     leans 36° from vertical (down to the left), its angular σ is 7°, and it
 *     lifts the page by ≈ +43/255 at its centre;
 *   - the three digits drop in 0.1 s apart, cross the frame's top edge at
 *     ≈1.9 frame heights/s and accelerate at ≈3.3 heights/s², float ≈55 %
 *     submerged, and are 0.26 frame heights tall on a 0.258 pitch;
 *   - the tank's lowest slosh mode has a period of ≈2.9 s;
 *   - water shades from rgb(52,93,98) above the rest line to rgb(17,35,39) at
 *     the floor, keyed to frame height (water thrown high reads light);
 *   - every water edge, air pockets included, carries a thin pale rim, and
 *     loose drops fly as specks.
 *
 * A fall of 3.3 heights/s² is 9.81 m/s² in a 3 m tank, the scale of Matthias
 * Müller's Ten Minute Physics #18 "FLIP fluid" (MIT), and its look (thin
 * sheets, ring-shaped sloshes, specks of spray) is a particle fluid's, so the
 * water is that solver: particles carry the water, a MAC grid makes it
 * incompressible (Gauss–Seidel, `overRelaxation` 1.9, `numPressureIters` 50,
 * drift compensation against `particleRestDensity`), particles are kept apart
 * (`numParticleIters` 2) and velocities return to them with `flipRatio` 0.9.
 * The names are kept from that file. Changes, each because a demo assumption
 * did not survive becoming a component:
 *   - the original steps a fixed 1/60 s per frame, whatever the refresh rate;
 *     here the frame's real time is split into equal substeps of at most
 *     1/45 s, so the water moves at the same speed on any display;
 *   - its tank is open at the top; this one is closed, as the window is in
 *     the clip (the water rings round all four edges when swung);
 *   - at most two substeps a frame, so a slow device plays slow motion
 *     instead of spiralling;
 *   - a light damping (0.3/s, firmer once nothing has stirred the water for
 *     3–5 s): the original rings on for a long time, the clip's waves die
 *     down within seconds, and a still tank lets the solver sleep;
 *   - the rest density comes from the hex packing rather than a first-step
 *     measurement, so the particles can be thinned mid-slosh on a slow
 *     device without resetting the water;
 *   - the pressure loop walks a list of the fluid cells rather than the
 *     whole grid, and runs 34 Gauss–Seidel sweeps instead of 50 (24 on a
 *     slow device), and particles are pushed apart in 1 pass instead of 2:
 *     side by side the sloshing is indistinguishable, at about half the
 *     solver's time;
 *   - resizing the frame never resets the water: it scales with the frame
 *     (full screen keeps its level), and a change of shape stretches it, the
 *     stretch's motion handed to it so it sloshes as a wall moves;
 *   - its one obstacle is a ball moved by the mouse; here the digits are free
 *     rigid bodies, coupled both ways (solid cells moving with the body for
 *     the pressure solve, particles pushed out of the glyph with their
 *     momentum handed back to it, buoyancy and drag from the water around).
 *     A digit's counters are filled for the solver (in 2D a 0's hole would
 *     be a sealed air pocket; the clip shows it full of water), and its
 *     landing is braked hard, as the clip's digits stop within ≈0.05 S;
 *   - the particle budget is capped so a tall or very wide frame does not
 *     multiply the cost.
 * Sleep is judged by displacement over a quarter second, not particle speed:
 * still FLIP water carries a uniform ±0.12 m/s per-step flicker (gravity in,
 * a finite pressure solve out) that moves nothing.
 * The water is drawn by splatting the particles into a half-resolution
 * density field and cutting it at a threshold, with the rim drawn where the
 * cut lies. While the water is still, the water and the digits are drawn once
 * into two cached layers, so an idle frame is two copies and the fish.
 */

// ---------------------------------------------------------------- types

interface Life {
    fish: number
    crabs: number
    kelp: number
}

interface Placement {
    x: number
    y: number
    angle: number
    tilt: number
}

interface Entrance {
    animate: boolean
    delay: number
    stagger: number
}

interface Interaction {
    shake: number
    stir: boolean
    grab: boolean
    scroll: boolean
}

interface Advanced {
    gravity: number
    flipRatio: number
    digitDensity: number
    righting: number
    cells: number
    surface: number
    rimWidth: number
    beam: number
    beamAngle: number
    swell: number
}

export interface FlotsamCisternProps {
    /** The characters that sink and float — "404" by default. */
    digits?: string
    /** The page behind the water. */
    background?: string
    /** Height of the still water, as a share of the frame. */
    waterLevel?: number
    /** The water's colour just under its surface; it darkens to the floor. */
    waterColor?: string
    /** How many fish, crabs and kelp plants live in the tank. */
    life?: Partial<Life>
    /** Height of the digits, against the reference's. */
    digitSize?: number
    /** Where the tank sits in the frame, and how it is turned and leaned. */
    placement?: Partial<Placement>
    /** The water filling in and the digits dropping, on load. */
    entrance?: Partial<Entrance>
    /** What stirs the water and what the pointer can do. */
    interaction?: Partial<Interaction>
    /** How fast everything moves; 5 is real time. */
    speed?: number
    /** Tuning constants behind the look. */
    advanced?: Partial<Advanced>
    style?: CSSProperties
}

// ---------------------------------------------------------------- defaults

const REF_W = 1200
const REF_H = 675
const REF_ASPECT = REF_W / REF_H

const DEFAULTS = {
    digits: "404",
    background: "#000000",
    waterLevel: 38,
    waterColor: "#345D62",
    digitSize: 100,
    speed: 5,
}
const DEFAULT_LIFE: Life = { fish: 9, crabs: 4, kelp: 9 }
const DEFAULT_PLACEMENT: Placement = { x: 0, y: 0, angle: 0, tilt: 0 }
const DEFAULT_ENTRANCE: Entrance = { animate: true, delay: 0, stagger: 0.1 }
const DEFAULT_INTERACTION: Interaction = { shake: 5, stir: true, grab: true, scroll: false }
const DEFAULT_ADVANCED: Advanced = {
    gravity: 9.81,
    flipRatio: 0.9,
    digitDensity: 0.55,
    righting: 24,
    cells: 48,
    surface: 0.32,
    rimWidth: 2.2,
    beam: 100,
    beamAngle: 36,
    swell: 100,
}

// ---------------------------------------------------------------- constants

const SANS = 'Inter, "Inter Placeholder", system-ui, -apple-system, "Segoe UI", Roboto, Helvetica, Arial, sans-serif'

// Physics scale: the composition (S tall) is SIM_S metres, as Ten Minute
// Physics' simHeight, so gravity 9.81 gives the clip's 3.3 S/s² fall.
const SIM_S = 3
// The FLIP solver's constants, by their names in the original. Its 50
// pressure sweeps and 2 push-apart passes are 34 and 1 here; see the header.
const numPressureIters = 34
const numParticleIters = 1
const overRelaxation = 1.9
// Substep ceiling: the original's fixed 1/60 s, stretched a little so a 50 Hz
// display still takes one step per frame.
const STEP_MAX = 1 / 45
// m/s: the most a resize's stretch hands the water in one frame
const RESHAPE_KICK = 1.2
// At most this many substeps a frame: a device too slow for real time plays
// the water in slow motion rather than spiralling into ever longer frames.
const MAX_SUBSTEPS = 2
// Damping, 1/s. The original has none and a sloshed tank rings for a long
// time; the clip's waves die down within a few seconds. Once nothing has
// stirred the water for QUIET_T0..QUIET_T1 s it firms up, so the tank comes
// to rest and the solver can sleep.
const DAMP = 0.3
const DAMP_QUIET = 4
const QUIET_T0 = 3
const QUIET_T1 = 5
// Particles, at most — tall and wide frames coarsen the grid instead.
const P_MAX = 5000
// Splat radius in particle spacings, and density texels per CSS px.
const KERN = 2.3
// share of the Water Level seeded as particles (see ensureTank)
const SEED_K = 0.885
// The swell: a slow travelling undulation laid over the water's surface (and
// the digits riding it), so still water keeps the gentle movement the clip's
// surface has. Amplitude and wavelengths in composition heights, rates rad/s.
const SWELL_A = 0.006
const SWELL_L1 = 0.62
const SWELL_L2 = 0.29
const SWELL_W1 = 1.05
const SWELL_W2 = 1.6
// Stirring: a solid hand that pushes the water aside, as the original's
// obstacle, inside a softer brush that drags the water round it along
// (radius in S, strength per step). The holes it leaves refill: see the
// pressure solve.
const STIR_R = 0.11
const STIR_K = 0.3
// the solid core of the hand, as a share of the brush radius
const PAD_CORE = 0.55
// A held digit's grab point reaches the cursor in this long (s)
const HOLD_TAU = 0.03
// The drawn water field's time constant (s); see the density pass.
const SURF_TAU = 0.04
const DENS_K = 0.5

// Entrance (measured).
const FILL_TIME = 1.0
const BEAM_T0 = 0.15
const BEAM_T1 = 1.5
const DROP_T0 = 0.13 // first digit let go: it crosses the top edge at ≈0.72 s
const DROP_V = 1.9 // S/s at the top edge
// Digits (measured), in composition heights.
const DIGIT_H = 0.26
const DIGIT_PITCH = 0.258
const DIGIT_WEIGHT = 700
const MAX_DIGITS = 16
// the row of characters may fill at most this share of the tank's width;
// a longer word is drawn smaller so every character floats apart
const ROW_FILL = 0.9
// Glyph raster: font px, SDF spread in raster px.
const GLYPH_PX = 150
const SPREAD = 12
// Bodies in water.
const DRAG = 14 // 1/s, relative-velocity relaxation of a fully wet digit
// 1/m: quadratic drag. The clip's digits slow from ≈2.4 to ≈1 S/s within
// 50 ms of hitting the water, far more than a solid's displacement alone.
const DRAG_Q = 30
// m/s: the fastest a body pushes the grid. Its full plunge speed handed to the
// pressure solve throws the whole tank about; the clip's landings raise only
// a modest splash.
const PUSH_MAX = 0.6
const REST_E = 0.25 // wall bounce
const FRICTION = 0.4

// The light shaft: apex in composition units from its top left, angular σ.
const BEAM_AX = 1.867
const BEAM_AY = -0.775
const BEAM_SIGMA = 7
const BEAM_PEAK = 0.19

// Life (frame fractions for things rooted on the floor, S for sizes).
const KELP_X = [0.022, 0.093, 0.845, 0.928, 0.058, 0.885, 0.968, 0.142, 0.8, 0.19, 0.72, 0.27]
const KELP_H = [0.31, 0.25, 0.28, 0.32, 0.19, 0.2, 0.22, 0.17, 0.16, 0.14, 0.15, 0.13]
const CRAB_X = [0.42, 0.71, 0.24, 0.87, 0.57, 0.33]
const FISH_COLS: V3[] = [
    [0.56, 0.72, 0.9],
    [0.74, 0.82, 0.87],
    [0.42, 0.6, 0.84],
    [0.8, 0.85, 0.87],
    [0.6, 0.76, 0.84],
]
const SAND_TOP = 0.935
const SAND_CURVE = 0.075
const SAND_CX = 0.47

// The water is soft and its rim a 1.6 px line: 1.5 device px per CSS px
// keeps both crisp at a little over half the pixels of 2.
const MAX_DPR = 1.5
const PIXEL_CAP = 2.2e6
const QUALITY_FLOOR = 0.6

// ---------------------------------------------------------------- helpers

type V3 = [number, number, number]

function clamp(x: number, a: number, b: number) {
    return x < a ? a : x > b ? b : x
}
function num(v: unknown, d: number) {
    const n = typeof v === "number" ? v : parseFloat(String(v))
    return Number.isFinite(n) ? n : d
}
function mulberry(seed: number) {
    let a = seed >>> 0
    return () => {
        a = (a + 0x6d2b79f5) >>> 0
        let t = a
        t = Math.imul(t ^ (t >>> 15), t | 1)
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296
    }
}
function resolveRGB(el: HTMLElement, c: string): V3 {
    const probe = document.createElement("span")
    probe.style.color = c
    probe.style.display = "none"
    el.appendChild(probe)
    const m = getComputedStyle(probe).color.match(/[\d.]+/g)
    el.removeChild(probe)
    if (!m || m.length < 3) return [52, 93, 98]
    return [+m[0], +m[1], +m[2]]
}
// frame y (0 top, 1 bottom) of the sand's top at frame x
function sandTop(xf: number) {
    const q = (xf - SAND_CX) / 0.5
    return SAND_TOP + SAND_CURVE * q * q
}
function charsOf(s: string) {
    return Array.from(String(s ?? "")).slice(0, MAX_DIGITS)
}
// Width of the row of characters at Digit Size 100, in metres, laid out as
// slotPos lays it out (ink widths, a pitch at least DIGIT_PITCH, a gap).
let measureCtx: CanvasRenderingContext2D | null = null
function rowWidth(chars: string[], fontCss: string) {
    const n = chars.length
    if (n === 0) return 0
    const pitch = DIGIT_PITCH * SIM_S
    const gap = (DIGIT_PITCH - 0.2) * SIM_S
    if (!measureCtx) measureCtx = document.createElement("canvas").getContext("2d")
    const ctx = measureCtx
    let capPx = GLYPH_PX * 0.73
    if (ctx) {
        ctx.font = `${DIGIT_WEIGHT} ${GLYPH_PX}px ${fontCss}`
        const m0 = ctx.measureText("0")
        const hh = m0.actualBoundingBoxAscent + m0.actualBoundingBoxDescent
        if (hh > 10) capPx = hh
    }
    const wid = chars.map((ch) => {
        if (!ch.trim() || !ctx) return pitch - gap
        const m = ctx.measureText(ch)
        return ((Math.ceil(m.actualBoundingBoxLeft) + Math.ceil(m.actualBoundingBoxRight)) / capPx) * DIGIT_H * SIM_S
    })
    let at = 0
    for (let k = 1; k < n; k++) at += Math.max(pitch, (wid[k - 1] + wid[k]) / 2 + gap)
    return at + (wid[0] + wid[n - 1]) / 2
}

// ---------------------------------------------------------------- glyphs

// One character as a rigid body's shape: a signed distance raster (negative
// inside), the sample points that carry its mass and feel the water, and its
// place in the texture atlas.
interface Glyph {
    ch: string
    empty: boolean
    w: number
    h: number
    ax: number
    sdf: Float32Array // the shape with its counters filled: collisions
    ink: Float32Array // the letterform itself: drawing
    pxm: number // raster px per metre
    cx: number // ink centroid, raster px — the body's origin
    cy: number
    n: number
    sx: Float32Array // body-local metres, y up
    sy: Float32Array
    edge: Uint8Array // 1: near the outline (wall contacts)
    cn: number // samples in the counters (the 0's hole) and in a band round
    // the outline, where the solver keeps no particles: water, not mass
    csx: Float32Array
    csy: Float32Array
    area: number // m² per sample
    rad: number
    bot: number // lowest sample, local y
    top: number
}

interface GlyphSet {
    key: string
    glyphs: Glyph[]
    atlas: Uint8Array
    aw: number
    ah: number
}

const EDT_INF = 1e20
function edt1d(f: Float64Array, d: Float64Array, v: Int32Array, z: Float64Array, n: number) {
    let k = 0
    v[0] = 0
    z[0] = -EDT_INF
    z[1] = EDT_INF
    for (let q = 1; q < n; q++) {
        let s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
        while (s <= z[k]) {
            k--
            s = (f[q] + q * q - (f[v[k]] + v[k] * v[k])) / (2 * q - 2 * v[k])
        }
        k++
        v[k] = q
        z[k] = s
        z[k + 1] = EDT_INF
    }
    k = 0
    for (let q = 0; q < n; q++) {
        while (z[k + 1] < q) k++
        d[q] = (q - v[k]) * (q - v[k]) + f[v[k]]
    }
}
// Felzenszwalb–Huttenlocher squared distance transform, in place.
function edt(grid: Float64Array, w: number, h: number) {
    const n = Math.max(w, h)
    const f = new Float64Array(n)
    const d = new Float64Array(n)
    const v = new Int32Array(n)
    const z = new Float64Array(n + 1)
    for (let x = 0; x < w; x++) {
        for (let y = 0; y < h; y++) f[y] = grid[y * w + x]
        edt1d(f, d, v, z, h)
        for (let y = 0; y < h; y++) grid[y * w + x] = d[y]
    }
    for (let y = 0; y < h; y++) {
        for (let x = 0; x < w; x++) f[x] = grid[y * w + x]
        edt1d(f, d, v, z, w)
        for (let x = 0; x < w; x++) grid[y * w + x] = d[x]
    }
}

function sdfAt(g: Glyph, x: number, y: number, s: Float32Array = g.sdf) {
    if (x < 0 || y < 0 || x > g.w - 1.001 || y > g.h - 1.001) return 1e3
    const x0 = x | 0
    const y0 = y | 0
    const tx = x - x0
    const ty = y - y0
    const i = y0 * g.w + x0
    return (s[i] * (1 - tx) + s[i + 1] * tx) * (1 - ty) + (s[i + g.w] * (1 - tx) + s[i + g.w + 1] * tx) * ty
}

// Signed distance (raster px, negative inside) from coverage, with the
// subpixel edge taken from partial coverage as TinySDF does.
function sdfFrom(alpha: Float32Array, w: number, h: number) {
    const outer = new Float64Array(w * h)
    const inner = new Float64Array(w * h)
    for (let i = 0; i < w * h; i++) {
        const a = alpha[i]
        outer[i] = a === 1 ? 0 : a === 0 ? EDT_INF : Math.pow(Math.max(0, 0.5 - a), 2)
        inner[i] = a === 1 ? EDT_INF : a === 0 ? 0 : Math.pow(Math.max(0, a - 0.5), 2)
    }
    edt(outer, w, h)
    edt(inner, w, h)
    const s = new Float32Array(w * h)
    for (let i = 0; i < w * h; i++) s[i] = Math.sqrt(outer[i]) - Math.sqrt(inner[i])
    return s
}

// Rasterise each character, build its SDF and sample points. capM: the
// digit "0"'s ink height in metres; spacing: sample pitch in metres (the
// particle spacing, so a body's ghost samples splat like water).
function buildGlyphs(chars: string[], fontCss: string, capM: number, spacing: number, halo: number): GlyphSet {
    const cv = document.createElement("canvas")
    const ctx = cv.getContext("2d", { willReadFrequently: true })
    const glyphs: Glyph[] = []
    const font = `${DIGIT_WEIGHT} ${GLYPH_PX}px ${fontCss}`
    let capPx = GLYPH_PX * 0.73
    if (ctx) {
        ctx.font = font
        const m0 = ctx.measureText("0")
        const hh = m0.actualBoundingBoxAscent + m0.actualBoundingBoxDescent
        if (hh > 10) capPx = hh
    }
    const pxm = capPx / capM
    const pad = SPREAD + 3
    let ax = 0
    let ah = 1
    for (const ch of chars) {
        const blank = !ch.trim()
        let w = 4
        let h = 4
        let sdf = new Float32Array(16).fill(1e3)
        let ink = sdf
        if (ctx && !blank) {
            ctx.font = font
            const m = ctx.measureText(ch)
            const left = Math.ceil(m.actualBoundingBoxLeft)
            const right = Math.ceil(m.actualBoundingBoxRight)
            const asc = Math.ceil(m.actualBoundingBoxAscent)
            const desc = Math.ceil(m.actualBoundingBoxDescent)
            w = Math.max(4, left + right + 2 * pad)
            h = Math.max(4, asc + desc + 2 * pad)
            cv.width = w
            cv.height = h
            ctx.clearRect(0, 0, w, h)
            ctx.font = font
            ctx.fillStyle = "#fff"
            ctx.textBaseline = "alphabetic"
            ctx.fillText(ch, pad + left, pad + asc)
            const data = ctx.getImageData(0, 0, w, h).data
            const alpha = new Float32Array(w * h)
            for (let i = 0; i < w * h; i++) alpha[i] = data[i * 4 + 3] / 255
            ink = sdfFrom(alpha, w, h)
            // In 2D a counter is a sealed room: water could never reach a
            // 0's hole, which the clip shows full. So the body is the shape
            // with its counters filled (they hold water that moves with it),
            // while its mass stays the ink's.
            const outside = new Uint8Array(w * h)
            const stack: number[] = []
            for (let x = 0; x < w; x++) stack.push(x, (h - 1) * w + x)
            for (let y = 0; y < h; y++) stack.push(y * w, y * w + w - 1)
            while (stack.length) {
                const i = stack.pop()!
                if (outside[i] || alpha[i] >= 0.5) continue
                outside[i] = 1
                const x = i % w
                const y = (i - x) / w
                if (x > 0) stack.push(i - 1)
                if (x < w - 1) stack.push(i + 1)
                if (y > 0) stack.push(i - w)
                if (y < h - 1) stack.push(i + w)
            }
            const filled = new Float32Array(w * h)
            for (let i = 0; i < w * h; i++) filled[i] = outside[i] ? alpha[i] : 1
            sdf = sdfFrom(filled, w, h)
        }
        const g: Glyph = {
            ch,
            empty: true,
            w,
            h,
            ax,
            sdf,
            ink,
            pxm,
            cx: w / 2,
            cy: h / 2,
            n: 0,
            sx: new Float32Array(0),
            sy: new Float32Array(0),
            edge: new Uint8Array(0),
            cn: 0,
            csx: new Float32Array(0),
            csy: new Float32Array(0),
            area: 0,
            rad: 0,
            bot: 0,
            top: 0,
        }
        // samples on a grid at the particle pitch
        const step = Math.max(1.5, spacing * pxm)
        const xs: number[] = []
        const ys: number[] = []
        const es: number[] = []
        const cxs: number[] = []
        const cys: number[] = []
        for (let y = step / 2; y < h; y += step)
            for (let x = step / 2; x < w; x += step) {
                const s = sdfAt(g, x, y, ink)
                if (s < -0.3 * step) {
                    xs.push(x)
                    ys.push(y)
                    es.push(s > -1.3 * step ? 1 : 0)
                } else if (sdfAt(g, x, y) < halo * pxm) {
                    cxs.push(x)
                    cys.push(y)
                }
            }
        if (xs.length >= 3) {
            let mx = 0
            let my = 0
            for (let i = 0; i < xs.length; i++) {
                mx += xs[i]
                my += ys[i]
            }
            g.cx = mx / xs.length
            g.cy = my / xs.length
            g.n = xs.length
            g.sx = new Float32Array(g.n)
            g.sy = new Float32Array(g.n)
            g.edge = new Uint8Array(es)
            let rad = 0
            let bot = 0
            let top = 0
            for (let i = 0; i < g.n; i++) {
                g.sx[i] = (xs[i] - g.cx) / pxm
                g.sy[i] = -(ys[i] - g.cy) / pxm
                rad = Math.max(rad, Math.hypot(g.sx[i], g.sy[i]))
                bot = Math.min(bot, g.sy[i])
                top = Math.max(top, g.sy[i])
            }
            g.cn = cxs.length
            g.csx = new Float32Array(g.cn)
            g.csy = new Float32Array(g.cn)
            for (let i = 0; i < g.cn; i++) {
                g.csx[i] = (cxs[i] - g.cx) / pxm
                g.csy[i] = -(cys[i] - g.cy) / pxm
            }
            g.area = (step / pxm) * (step / pxm)
            g.rad = rad + (2 * step) / pxm
            g.bot = bot - step / (2 * pxm)
            g.top = top + step / (2 * pxm)
            g.empty = false
        }
        glyphs.push(g)
        ax += w
        ah = Math.max(ah, h)
    }
    const aw = Math.max(1, ax)
    const atlas = new Uint8Array(aw * ah)
    for (const g of glyphs) {
        if (g.empty) continue
        for (let y = 0; y < g.h; y++)
            for (let x = 0; x < g.w; x++) {
                const s = g.ink[y * g.w + x]
                atlas[y * aw + g.ax + x] = Math.round(clamp(0.5 - s / (2 * SPREAD), 0, 1) * 255)
            }
    }
    return { key: "", glyphs, atlas, aw, ah }
}

// ---------------------------------------------------------------- bodies

interface Body {
    g: Glyph
    slot: number
    x: number
    y: number
    a: number
    vx: number
    vy: number
    w: number
    m: number
    I: number
    wet: Float32Array
    cwet: Float32Array // the counters' water, for drawing
    wetFrac: number
    released: boolean
    releaseAt: number
    entering: boolean
    jx: number
    jy: number
    jt: number
    held: boolean
    // the pose drawn: the solver's, lightly smoothed (its per-step flicker
    // would otherwise shimmer the digits), lifted by the swell
    qx: number
    qy: number
    qa: number
    // a held digit's smoothed target
    hx: number
    hy: number
    // where it was a moment ago, for telling drift from the solver's flicker
    px: number
    py: number
    pa: number
    drift: number
    gx: number
    gy: number
    splashReady: boolean
}

function massOf(b: Body, density: number) {
    const g = b.g
    b.m = Math.max(1e-6, density * g.n * g.area)
    let I = 0
    for (let i = 0; i < g.n; i++) I += g.sx[i] * g.sx[i] + g.sy[i] * g.sy[i]
    b.I = Math.max(1e-8, density * g.area * (I + g.n * g.area / 6))
    if (b.wet.length !== g.n) b.wet = new Float32Array(g.n)
    if (b.cwet.length !== g.cn) b.cwet = new Float32Array(g.cn)
}

// ---------------------------------------------------------------- the water

const FLUID = 0
const AIR = 1
const SOLID = 2

// the pointer's stirring brush (a solid paddle only if `solid`)
interface Pad {
    on: boolean
    solid: boolean
    x: number
    y: number
    r: number
    vx: number
    vy: number
}

// Ten Minute Physics' FlipFluid, closed at the top and coupled to bodies.
class Tank {
    nx: number
    ny: number
    h: number
    inv: number
    Wm: number
    Hm: number
    u: Float32Array
    v: Float32Array
    du: Float32Array
    dv: Float32Array
    pu: Float32Array
    pv: Float32Array
    p: Float32Array
    s: Float32Array
    dens: Float32Array
    fill: Float32Array
    type: Uint8Array
    owner: Int8Array
    fluidList: Int32Array
    drift: Float32Array = new Float32Array(0)
    nFluid = 0
    lastSx = 1
    lastSy = 1
    particleRestDensity = 0
    n: number
    r: number
    dx: number
    dy: number
    mp: number
    pos: Float32Array
    vel: Float32Array
    pInv: number
    pnx: number
    pny: number
    cnt: Int32Array
    first: Int32Array
    ids: Int32Array
    level: number
    energy = 0
    impact = 0
    stepped = false

    constructor(Wm: number, Hm: number, level: number, hMin: number, pMax: number) {
        this.Wm = Wm
        this.Hm = Hm
        this.level = level
        // spacing: the finer of the requested grid and the particle budget
        const area = Wm * Hm * level
        const h = Math.max(hMin, Math.sqrt(area / (0.3118 * pMax)))
        // (set again by regrid; listed here for the type checker)
        this.nx = this.ny = 0
        this.h = this.inv = this.r = this.dx = this.dy = this.mp = this.pInv = 0
        this.pnx = this.pny = 0
        this.u = this.v = this.du = this.dv = this.pu = this.pv = this.p = this.s = this.dens = this.fill = new Float32Array(0)
        this.type = new Uint8Array(0)
        this.owner = new Int8Array(0)
        this.fluidList = this.cnt = this.first = this.ids = new Int32Array(0)
        // particles, hex-packed as the original's setupScene
        const r = 0.3 * h
        const dx = 2 * r
        const dy = (Math.sqrt(3) / 2) * dx
        const numX = Math.max(1, Math.floor((Wm - 2 * r) / dx))
        const numY = Math.max(1, Math.floor((level * Hm - r) / dy))
        const n = numX * numY
        this.n = n
        this.pos = new Float32Array(2 * n)
        this.vel = new Float32Array(2 * n)
        let k = 0
        for (let i = 0; i < numX; i++)
            for (let j = 0; j < numY; j++) {
                this.pos[k++] = h + r + dx * i + (j % 2 === 0 ? 0 : r * 0.999)
                this.pos[k++] = h + r + dy * j
            }
        this.regrid(h)
    }

    // (Re)build the grid for a spacing h. The hex packing puts 1/(0.6·0.52)
    // particles in a cell, which is the rest density the original measures
    // on its first step; taking it from the packing lets the particles be
    // thinned mid-slosh without a reset.
    regrid(h: number) {
        const nx = Math.ceil(this.Wm / h) + 2
        const ny = Math.ceil(this.Hm / h) + 2
        this.nx = nx
        this.ny = ny
        this.h = h
        this.inv = 1 / h
        const nc = nx * ny
        this.u = new Float32Array(nc)
        this.v = new Float32Array(nc)
        this.du = new Float32Array(nc)
        this.dv = new Float32Array(nc)
        this.pu = new Float32Array(nc)
        this.pv = new Float32Array(nc)
        this.p = new Float32Array(nc)
        this.s = new Float32Array(nc)
        this.dens = new Float32Array(nc)
        this.fill = new Float32Array(nc)
        this.type = new Uint8Array(nc).fill(AIR)
        this.owner = new Int8Array(nc)
        this.fluidList = new Int32Array(nc)
        this.drift = new Float32Array(nc)
        const r = 0.3 * h
        this.r = r
        this.dx = 2 * r
        this.dy = (Math.sqrt(3) / 2) * this.dx
        this.mp = this.dx * this.dy
        this.particleRestDensity = 1 / 0.3118
        this.pInv = 1 / (2.2 * r)
        this.pnx = Math.floor(nx * h * this.pInv) + 1
        this.pny = Math.floor(ny * h * this.pInv) + 1
        const pc = this.pnx * this.pny
        this.cnt = new Int32Array(pc)
        this.first = new Int32Array(pc + 1)
        this.ids = new Int32Array(this.n)
        this.resetSolids()
    }

    // The frame was resized. Everything is measured against the composition,
    // so a frame that only grows or shrinks (full screen) changes nothing
    // here. One that changes shape stretches the water with it, so its level
    // holds, and the stretch's own motion is handed to the water as velocity
    // (halved, capped), so it sloshes as the wall moves. Returns the new h.
    reshape(Wm: number, Hm: number, dt: number) {
        const oh = this.h
        const sx = Wm / this.Wm
        const sy = Hm / this.Hm
        const nh = oh * Math.sqrt(sx * sy)
        const kv = dt > 0 ? 0.5 / dt : 0
        for (let i = 0; i < this.n; i++) {
            const x0 = this.pos[2 * i] - oh
            const y0 = this.pos[2 * i + 1] - oh
            const x1 = x0 * sx
            const y1 = y0 * sy
            this.pos[2 * i] = nh + x1
            this.pos[2 * i + 1] = nh + y1
            this.vel[2 * i] += clamp((x1 - x0) * kv, -RESHAPE_KICK, RESHAPE_KICK)
            this.vel[2 * i + 1] += clamp((y1 - y0) * kv, -RESHAPE_KICK, RESHAPE_KICK)
        }
        this.Wm = Wm
        this.Hm = Hm
        this.lastSx = sx
        this.lastSy = sy
        this.regrid(nh)
        this.snapT = -1
        return nh
    }

    // Keep `keep` of the particles, on a grid coarse enough to hold the same
    // water. Everything is measured from the frame's corner at (h, h), so
    // the particles shift with h; the shift is returned for the caller's
    // own things.
    thin(keep: number) {
        const oldH = this.h
        const nh = oldH / Math.sqrt(keep)
        const shift = nh - oldH
        let m = 0
        let acc = 0
        for (let i = 0; i < this.n; i++) {
            acc += keep
            if (acc < 1) continue
            acc -= 1
            this.pos[2 * m] = this.pos[2 * i] + shift
            this.pos[2 * m + 1] = this.pos[2 * i + 1] + shift
            this.vel[2 * m] = this.vel[2 * i]
            this.vel[2 * m + 1] = this.vel[2 * i + 1]
            m++
        }
        this.n = m
        this.pos = this.pos.slice(0, 2 * m)
        this.vel = this.vel.slice(0, 2 * m)
        this.regrid(nh)
        this.snapT = -1
        return shift
    }

    // walls: the border cells, and any cell whose centre lies past the frame
    resetSolids() {
        const { nx, ny, h, s, owner } = this
        const xr = h + this.Wm
        const yt = h + this.Hm
        for (let i = 0; i < nx; i++)
            for (let j = 0; j < ny; j++) {
                const c = i * ny + j
                const wall = i === 0 || j === 0 || i === nx - 1 || j === ny - 1 || (i + 0.5) * h > xr || (j + 0.5) * h > yt
                s[c] = wall ? 0 : 1
                owner[c] = -1
            }
    }

    addVel(dvx: number, dvy: number) {
        const vel = this.vel
        for (let i = 0, n = this.n; i < n; i++) {
            vel[2 * i] += dvx
            vel[2 * i + 1] += dvy
        }
    }

    integrateParticles(dt: number, gx: number, gy: number, damp: number) {
        const { pos, vel } = this
        for (let i = 0, n = this.n; i < n; i++) {
            vel[2 * i] = vel[2 * i] * damp + dt * gx
            vel[2 * i + 1] = vel[2 * i + 1] * damp + dt * gy
            pos[2 * i] += vel[2 * i] * dt
            pos[2 * i + 1] += vel[2 * i + 1] * dt
        }
    }

    pushParticlesApart(numIters: number) {
        const { pos, n, pnx, pny, pInv, cnt, first, ids } = this
        const pc = pnx * pny
        cnt.fill(0)
        for (let i = 0; i < n; i++) {
            const xi = clamp(Math.floor(pos[2 * i] * pInv), 0, pnx - 1)
            const yi = clamp(Math.floor(pos[2 * i + 1] * pInv), 0, pny - 1)
            cnt[xi * pny + yi]++
        }
        let f = 0
        for (let i = 0; i < pc; i++) {
            f += cnt[i]
            first[i] = f
        }
        first[pc] = f
        for (let i = 0; i < n; i++) {
            const xi = clamp(Math.floor(pos[2 * i] * pInv), 0, pnx - 1)
            const yi = clamp(Math.floor(pos[2 * i + 1] * pInv), 0, pny - 1)
            const c = xi * pny + yi
            first[c]--
            ids[first[c]] = i
        }
        const minDist = 2 * this.r
        const minDist2 = minDist * minDist
        for (let iter = 0; iter < numIters; iter++) {
            for (let i = 0; i < n; i++) {
                const px = pos[2 * i]
                const py = pos[2 * i + 1]
                const pxi = Math.floor(px * pInv)
                const pyi = Math.floor(py * pInv)
                const x0 = Math.max(pxi - 1, 0)
                const y0 = Math.max(pyi - 1, 0)
                const x1 = Math.min(pxi + 1, pnx - 1)
                const y1 = Math.min(pyi + 1, pny - 1)
                for (let xi = x0; xi <= x1; xi++)
                    for (let yi = y0; yi <= y1; yi++) {
                        const c = xi * pny + yi
                        const fe = first[c + 1]
                        for (let j = first[c]; j < fe; j++) {
                            const id = ids[j]
                            if (id === i) continue
                            let dx = pos[2 * id] - px
                            let dy = pos[2 * id + 1] - py
                            const d2 = dx * dx + dy * dy
                            if (d2 > minDist2 || d2 === 0) continue
                            const d = Math.sqrt(d2)
                            const s = (0.5 * (minDist - d)) / d
                            dx *= s
                            dy *= s
                            pos[2 * i] -= dx
                            pos[2 * i + 1] -= dy
                            pos[2 * id] += dx
                            pos[2 * id + 1] += dy
                        }
                    }
            }
        }
    }

    // walls, bodies (push out, hand the momentum back), the stirring paddle
    handleParticleCollisions(bodies: Body[], pad: Pad) {
        const { pos, vel, n, h, r } = this
        const minX = h + r
        const maxX = h + this.Wm - r
        const minY = h + r
        const maxY = h + this.Hm - r
        let impact = 0
        for (const b of bodies) {
            b.jx = 0
            b.jy = 0
            b.jt = 0
        }
        const nb = bodies.length
        for (let i = 0; i < n; i++) {
            let x = pos[2 * i]
            let y = pos[2 * i + 1]
            let vx = vel[2 * i]
            let vy = vel[2 * i + 1]
            for (let k = 0; k < nb; k++) {
                const b = bodies[k]
                if (!b.released) continue
                const ddx = x - b.x
                const ddy = y - b.y
                const R = b.g.rad + r
                if (ddx * ddx + ddy * ddy > R * R) continue
                const c = Math.cos(b.a)
                const s = Math.sin(b.a)
                const lx = c * ddx + s * ddy
                const ly = -s * ddx + c * ddy
                const g = b.g
                const gx = g.cx + lx * g.pxm
                const gy = g.cy - ly * g.pxm
                const sd = sdfAt(g, gx, gy) / g.pxm
                if (sd >= r) continue
                let nlx = sdfAt(g, gx + 1, gy) - sdfAt(g, gx - 1, gy)
                let nly = -(sdfAt(g, gx, gy + 1) - sdfAt(g, gx, gy - 1))
                const nl = Math.hypot(nlx, nly)
                if (nl < 1e-6) continue
                nlx /= nl
                nly /= nl
                const nwx = c * nlx - s * nly
                const nwy = s * nlx + c * nly
                const push = r - sd
                x += nwx * push
                y += nwy * push
                const rx = x - b.x
                const ry = y - b.y
                const bvx = b.vx - b.w * ry
                const bvy = b.vy + b.w * rx
                const vn = (vx - bvx) * nwx + (vy - bvy) * nwy
                if (vn < 0) {
                    // the particle takes the body's speed along the normal, but
                    // a plunging body throws water no faster than PUSH_MAX
                    const pvn = vx * nwx + vy * nwy
                    const bvn = pvn - vn
                    const dvn = Math.max(0, Math.min(bvn, Math.max(pvn, PUSH_MAX)) - pvn)
                    vx += dvn * nwx
                    vy += dvn * nwy
                    const J = -this.mp * dvn
                    b.jx += J * nwx
                    b.jy += J * nwy
                    b.jt += rx * J * nwy - ry * J * nwx
                }
            }
            if (pad.on) {
                const ddx = x - pad.x
                const ddy = y - pad.y
                const d2 = ddx * ddx + ddy * ddy
                // the hand itself: water is pushed out of it
                const R = pad.r * PAD_CORE + r
                if (pad.solid && d2 < R * R) {
                    const d = Math.sqrt(d2) || 1e-6
                    x = pad.x + (ddx / d) * R
                    y = pad.y + (ddy / d) * R
                    vx = pad.vx
                    vy = pad.vy
                } else {
                    // and around it, the water is dragged along
                    const q = 1 - d2 / (pad.r * pad.r)
                    if (q > 0) {
                        const k = STIR_K * q * q
                        vx += (pad.vx - vx) * k
                        vy += (pad.vy - vy) * k
                    }
                }
            }
            if (x < minX) {
                impact += Math.max(0, -vx)
                x = minX
                vx = 0
            }
            if (x > maxX) {
                impact += Math.max(0, vx)
                x = maxX
                vx = 0
            }
            if (y < minY) {
                y = minY
                vy = 0
            }
            if (y > maxY) {
                impact += Math.max(0, vy)
                y = maxY
                vy = 0
            }
            pos[2 * i] = x
            pos[2 * i + 1] = y
            vel[2 * i] = vx
            vel[2 * i + 1] = vy
        }
        this.impact = impact * this.mp
        for (const b of bodies) {
            if (!b.released || b.held) continue
            b.vx += b.jx / b.m
            b.vy += b.jy / b.m
            b.w += b.jt / b.I
        }
    }

    // cells under a body move with it, as the original's obstacle
    setObstacles(bodies: Body[], pad: Pad) {
        this.resetSolids()
        const { nx, ny, h, s, u, v, owner } = this
        for (let k = 0; k < bodies.length; k++) {
            const b = bodies[k]
            if (!b.released) continue
            const g = b.g
            const i0 = Math.max(1, Math.floor((b.x - g.rad) / h))
            const i1 = Math.min(nx - 2, Math.ceil((b.x + g.rad) / h))
            const j0 = Math.max(1, Math.floor((b.y - g.rad) / h))
            const j1 = Math.min(ny - 2, Math.ceil((b.y + g.rad) / h))
            const c = Math.cos(b.a)
            const sn = Math.sin(b.a)
            for (let i = i0; i <= i1; i++)
                for (let j = j0; j <= j1; j++) {
                    const cell = i * ny + j
                    if (s[cell] === 0) continue
                    const px = (i + 0.5) * h - b.x
                    const py = (j + 0.5) * h - b.y
                    const lx = c * px + sn * py
                    const ly = -sn * px + c * py
                    if (sdfAt(g, g.cx + lx * g.pxm, g.cy - ly * g.pxm) >= 0) continue
                    s[cell] = 0
                    owner[cell] = k
                    let vx = b.vx - b.w * py
                    let vy = b.vy + b.w * px
                    const sp = Math.hypot(vx, vy)
                    if (sp > PUSH_MAX) {
                        vx *= PUSH_MAX / sp
                        vy *= PUSH_MAX / sp
                    }
                    u[cell] = vx
                    u[cell + ny] = vx
                    v[cell] = vy
                    v[cell + 1] = vy
                }
        }
        if (pad.on && pad.solid) {
            const pr = pad.r * PAD_CORE
            const i0 = Math.max(1, Math.floor((pad.x - pr) / h))
            const i1 = Math.min(nx - 2, Math.ceil((pad.x + pr) / h))
            const j0 = Math.max(1, Math.floor((pad.y - pr) / h))
            const j1 = Math.min(ny - 2, Math.ceil((pad.y + pr) / h))
            for (let i = i0; i <= i1; i++)
                for (let j = j0; j <= j1; j++) {
                    const cell = i * ny + j
                    if (s[cell] === 0) continue
                    const px = (i + 0.5) * h - pad.x
                    const py = (j + 0.5) * h - pad.y
                    if (px * px + py * py >= pr * pr) continue
                    s[cell] = 0
                    owner[cell] = -2
                    u[cell] = pad.vx
                    u[cell + ny] = pad.vx
                    v[cell] = pad.vy
                    v[cell + 1] = pad.vy
                }
        }
    }

    transferVelocities(toGrid: boolean, flipRatio: number) {
        const { nx, ny, h, inv, u, v, du, dv, pu, pv, type, s, pos, vel, n } = this
        const h2 = 0.5 * h
        const nc = nx * ny
        if (toGrid) {
            pu.set(u)
            pv.set(v)
            du.fill(0)
            dv.fill(0)
            u.fill(0)
            v.fill(0)
            for (let i = 0; i < nc; i++) type[i] = s[i] === 0 ? SOLID : AIR
            for (let i = 0; i < n; i++) {
                const xi = clamp(Math.floor(pos[2 * i] * inv), 0, nx - 1)
                const yi = clamp(Math.floor(pos[2 * i + 1] * inv), 0, ny - 1)
                const c = xi * ny + yi
                if (type[c] === AIR) type[c] = FLUID
            }
        }
        for (let comp = 0; comp < 2; comp++) {
            const ox = comp === 0 ? 0 : h2
            const oy = comp === 0 ? h2 : 0
            const f = comp === 0 ? u : v
            const prevF = comp === 0 ? pu : pv
            const d = comp === 0 ? du : dv
            const offset = comp === 0 ? ny : 1
            for (let i = 0; i < n; i++) {
                const x = clamp(pos[2 * i], h, (nx - 1) * h)
                const y = clamp(pos[2 * i + 1], h, (ny - 1) * h)
                const x0 = Math.min(Math.floor((x - ox) * inv), nx - 2)
                const tx = (x - ox - x0 * h) * inv
                const x1 = Math.min(x0 + 1, nx - 2)
                const y0 = Math.min(Math.floor((y - oy) * inv), ny - 2)
                const ty = (y - oy - y0 * h) * inv
                const y1 = Math.min(y0 + 1, ny - 2)
                const sx = 1 - tx
                const sy = 1 - ty
                const d0 = sx * sy
                const d1 = tx * sy
                const d2 = tx * ty
                const d3 = sx * ty
                const nr0 = x0 * ny + y0
                const nr1 = x1 * ny + y0
                const nr2 = x1 * ny + y1
                const nr3 = x0 * ny + y1
                if (toGrid) {
                    const pvv = vel[2 * i + comp]
                    f[nr0] += pvv * d0
                    d[nr0] += d0
                    f[nr1] += pvv * d1
                    d[nr1] += d1
                    f[nr2] += pvv * d2
                    d[nr2] += d2
                    f[nr3] += pvv * d3
                    d[nr3] += d3
                } else {
                    const valid0 = type[nr0] !== AIR || type[nr0 - offset] !== AIR ? 1 : 0
                    const valid1 = type[nr1] !== AIR || type[nr1 - offset] !== AIR ? 1 : 0
                    const valid2 = type[nr2] !== AIR || type[nr2 - offset] !== AIR ? 1 : 0
                    const valid3 = type[nr3] !== AIR || type[nr3 - offset] !== AIR ? 1 : 0
                    const vv = vel[2 * i + comp]
                    const dd = valid0 * d0 + valid1 * d1 + valid2 * d2 + valid3 * d3
                    if (dd > 0) {
                        const picV = (valid0 * d0 * f[nr0] + valid1 * d1 * f[nr1] + valid2 * d2 * f[nr2] + valid3 * d3 * f[nr3]) / dd
                        const corr =
                            (valid0 * d0 * (f[nr0] - prevF[nr0]) +
                                valid1 * d1 * (f[nr1] - prevF[nr1]) +
                                valid2 * d2 * (f[nr2] - prevF[nr2]) +
                                valid3 * d3 * (f[nr3] - prevF[nr3])) /
                            dd
                        const flipV = vv + corr
                        vel[2 * i + comp] = (1 - flipRatio) * picV + flipRatio * flipV
                    }
                }
            }
            if (toGrid) {
                for (let i = 0; i < nc; i++) if (d[i] > 0) f[i] /= d[i]
            }
        }
        if (toGrid) {
            // restore solid cells
            for (let i = 0; i < nx; i++)
                for (let j = 0; j < ny; j++) {
                    const c = i * ny + j
                    const solid = type[c] === SOLID
                    if (solid || (i > 0 && type[c - ny] === SOLID)) u[c] = pu[c]
                    if (solid || (j > 0 && type[c - 1] === SOLID)) v[c] = pv[c]
                }
        }
    }

    updateParticleDensity() {
        const { nx, ny, h, inv, dens, pos, n, type, fill } = this
        const h2 = 0.5 * h
        dens.fill(0)
        for (let i = 0; i < n; i++) {
            const x = clamp(pos[2 * i], h, (nx - 1) * h)
            const y = clamp(pos[2 * i + 1], h, (ny - 1) * h)
            const x0 = Math.floor((x - h2) * inv)
            const tx = (x - h2 - x0 * h) * inv
            const x1 = Math.min(x0 + 1, nx - 2)
            const y0 = Math.floor((y - h2) * inv)
            const ty = (y - h2 - y0 * h) * inv
            const y1 = Math.min(y0 + 1, ny - 2)
            const sx = 1 - tx
            const sy = 1 - ty
            dens[x0 * ny + y0] += sx * sy
            dens[x1 * ny + y0] += tx * sy
            dens[x1 * ny + y1] += tx * ty
            dens[x0 * ny + y1] += sx * ty
        }
        const nc = nx * ny
        if (this.particleRestDensity === 0 && this.n > 0) {
            let sum = 0
            let num = 0
            for (let i = 0; i < nc; i++)
                if (type[i] === FLUID) {
                    sum += dens[i]
                    num++
                }
            if (num > 0) this.particleRestDensity = sum / num
        }
        this.stepped = true
        const ir = this.particleRestDensity > 0 ? 1 / this.particleRestDensity : 0
        let nf = 0
        const list = this.fluidList
        for (let i = 0; i < nc; i++) {
            fill[i] = Math.min(1, dens[i] * ir)
            if (type[i] === FLUID) list[nf++] = i
        }
        this.nFluid = nf
    }

    // The original corrects only crowded cells (density above rest). A cell
    // left thin — a digit dragged along the floor sweeps particles out of
    // the bottom rows — still counts as full water to the grid, so nothing
    // ever refills it: it stays a sparse patch that draws as a gap. Inside
    // the water (no air beside it) a thin cell here draws water back in, at
    // half the strength; at the surface, where cells are naturally part
    // full, the original rule stands.
    solveIncompressibility(iters: number, dt: number, over: number) {
        const { ny, u, v, s, p, dens, fluidList, nFluid, type } = this
        p.fill(0)
        this.pu.set(u)
        this.pv.set(v)
        const cp = this.h / dt
        const rest = this.particleRestDensity
        const drift = this.drift
        for (let k = 0; k < nFluid; k++) {
            const c = fluidList[k]
            let comp = dens[c] - rest
            if (comp < 0) {
                // only cells truly thinned (a quarter under rest), so the
                // ordinary jostle of still water is left alone
                const inner = type[c - ny] !== AIR && type[c + ny] !== AIR && type[c - 1] !== AIR && type[c + 1] !== AIR
                comp = inner ? 0.5 * Math.min(0, comp + 0.25 * rest) : 0
            }
            drift[k] = rest > 0 ? comp : 0
        }
        for (let iter = 0; iter < iters; iter++) {
            for (let k = 0; k < nFluid; k++) {
                const c = fluidList[k]
                const sx0 = s[c - ny]
                const sx1 = s[c + ny]
                const sy0 = s[c - 1]
                const sy1 = s[c + 1]
                const st = sx0 + sx1 + sy0 + sy1
                if (st === 0) continue
                const div = u[c + ny] - u[c] + v[c + 1] - v[c] - drift[k]
                const pp = (-div / st) * over
                p[c] += cp * pp
                u[c] -= sx0 * pp
                u[c + ny] += sx1 * pp
                v[c] -= sy0 * pp
                v[c + 1] += sy1 * pp
            }
        }
    }

    // Water round a point, seen past any body: tent-weighted fill and flow of
    // the cells within three of it that are not under a body or a wall.
    // out[0] is -1 when every one of them is (deep in a thick stroke).
    probe(x: number, y: number, out: Float64Array) {
        const { nx, ny, inv, owner, s, fill, u, v, type } = this
        const ci = Math.floor(x * inv)
        const cj = Math.floor(y * inv)
        let sw = 0
        let sf = 0
        let vw = 0
        let su = 0
        let sv = 0
        for (let di = -3; di <= 3; di++) {
            const i = ci + di
            if (i < 1 || i > nx - 2) continue
            for (let dj = -3; dj <= 3; dj++) {
                const j = cj + dj
                if (j < 1 || j > ny - 2) continue
                const c = i * ny + j
                if (s[c] === 0) continue
                if (owner[c] !== -1) continue
                const wgt = (4 - Math.abs(di)) * (4 - Math.abs(dj))
                sw += wgt
                // a cell with water in it is wet; one at the surface or half
                // under a body holds fewer particles than its share
                sf += wgt * (type[c] === FLUID ? 1 : Math.min(1, fill[c] * 1.7))
                if (type[c] === FLUID) {
                    vw += wgt
                    su += wgt * 0.5 * (u[c] + u[c + ny])
                    sv += wgt * 0.5 * (v[c] + v[c + 1])
                }
            }
        }
        out[0] = sw > 0 ? sf / sw : -1
        out[1] = vw > 0 ? su / vw : 0
        out[2] = vw > 0 ? sv / vw : 0
    }

    // flow at a point (MAC bilinear), for things carried by the water
    flowAt(x: number, y: number, out: Float64Array) {
        const { nx, ny, h, inv, u, v } = this
        const xc = clamp(x, h, (nx - 1) * h)
        const yc = clamp(y, h, (ny - 1) * h)
        for (let comp = 0; comp < 2; comp++) {
            const ox = comp === 0 ? 0 : 0.5 * h
            const oy = comp === 0 ? 0.5 * h : 0
            const f = comp === 0 ? u : v
            const x0 = Math.min(Math.floor((xc - ox) * inv), nx - 2)
            const tx = (xc - ox - x0 * h) * inv
            const y0 = Math.min(Math.floor((yc - oy) * inv), ny - 2)
            const ty = (yc - oy - y0 * h) * inv
            const a = x0 * ny + y0
            out[comp] = (f[a] * (1 - tx) + f[a + ny] * tx) * (1 - ty) + (f[a + 1] * (1 - tx) + f[a + ny + 1] * tx) * ty
        }
        const i = clamp(Math.floor(xc * inv), 0, nx - 1)
        const j = clamp(Math.floor(yc * inv), 0, ny - 1)
        out[2] = this.fill[i * ny + j]
    }

    measure() {
        const { vel, n } = this
        let e = 0
        for (let i = 0; i < n; i++) e += vel[2 * i] * vel[2 * i] + vel[2 * i + 1] * vel[2 * i + 1]
        this.energy = n > 0 ? Math.sqrt(e / n) : 0
    }

    // How fast the water really moves. The particle speeds never settle: each
    // step gravity adds ≈g·dt and a pressure solve of finite iterations takes
    // most of it back, so still water carries a uniform ±0.12 m/s flicker
    // that moves nothing. Displacement over a quarter second does not.
    snap = new Float32Array(0)
    snapT = -1
    motion = 1
    track(t: number) {
        const { pos, n } = this
        const m = Math.ceil(n / 7)
        if (this.snap.length !== 2 * m) {
            this.snap = new Float32Array(2 * m)
            this.snapT = -1
        }
        if (this.snapT < 0) {
            for (let k = 0; k < m; k++) {
                this.snap[2 * k] = pos[14 * k]
                this.snap[2 * k + 1] = pos[14 * k + 1]
            }
            this.snapT = t
            return
        }
        const el = t - this.snapT
        if (el < 0.25) return
        let d = 0
        for (let k = 0; k < m; k++) {
            const dx = pos[14 * k] - this.snap[2 * k]
            const dy = pos[14 * k + 1] - this.snap[2 * k + 1]
            d += dx * dx + dy * dy
            this.snap[2 * k] = pos[14 * k]
            this.snap[2 * k + 1] = pos[14 * k + 1]
        }
        this.motion = Math.sqrt(d / m) / el
        this.snapT = t
    }
}

// ---------------------------------------------------------------- shaders

// The water's colour at a frame height (0 top): light above the rest line,
// darkening toward the floor (measured, see the header).
const WATER_GLSL = /* glsl */ `
uniform vec3 uTop;
uniform float uLevel;
vec3 waterAt(float yd) {
    float rel = (yd - uLevel) / max(1.0 - uLevel, 0.05);
    float f = rel < 0.0 ? 1.0 : exp(-3.6 * rel);
    return mix(uTop * vec3(0.31, 0.35, 0.37), uTop, f);
}
`

// The density, read so the walls don't show. Particles stop at the frame's
// edges, so the field fades over the last kernel radius as if the water ended
// there, and a rim would run down every wall. Within that band the tap one
// radius further in stands for the water past the wall.
const DENS_GLSL = /* glsl */ `
uniform sampler2D uDens;
uniform float uDK;
uniform vec2 uEdge; // kernel radius, as a share of the frame
uniform vec2 uDUV;  // the field's share of its texture (sized in steps)
uniform vec4 uSwell; // amplitude (frame heights), two wavenumbers (per frame width), time
float swell(float x) {
    return uSwell.x * (sin(x * uSwell.y - uSwell.w * ${SWELL_W1.toFixed(3)}) + 0.45 * sin(x * uSwell.z + uSwell.w * ${SWELL_W2.toFixed(3)} + 1.3));
}
float dens(vec2 uv) {
    uv.y -= swell(uv.x);
    float d = texture(uDens, uv * uDUV).r;
    vec2 c = clamp(uv, uEdge, 1.0 - uEdge);
    if (c.x != uv.x || c.y != uv.y) d = max(d, texture(uDens, c * uDUV).r);
    return d * uDK;
}
`

const TRI_VS = /* glsl */ `#version 300 es
precision highp float;
void main() {
    vec2 p = vec2(gl_VertexID == 1 ? 3.0 : -1.0, gl_VertexID == 2 ? 3.0 : -1.0);
    gl_Position = vec4(p, 0.0, 1.0);
}
`

// The density, blurred along one axis (σ 1.5 texels).
const BLUR_FS = /* glsl */ `#version 300 es
precision highp float;
uniform sampler2D uSrc;
uniform ivec2 uDir;
uniform ivec2 uMax;
out vec4 o;
void main() {
    ivec2 p = ivec2(gl_FragCoord.xy);
    float s = texelFetch(uSrc, p, 0).r * 0.2709;
    s += 0.2168 * (texelFetch(uSrc, clamp(p + uDir, ivec2(0), uMax), 0).r + texelFetch(uSrc, clamp(p - uDir, ivec2(0), uMax), 0).r);
    s += 0.1113 * (texelFetch(uSrc, clamp(p + uDir * 2, ivec2(0), uMax), 0).r + texelFetch(uSrc, clamp(p - uDir * 2, ivec2(0), uMax), 0).r);
    s += 0.0367 * (texelFetch(uSrc, clamp(p + uDir * 3, ivec2(0), uMax), 0).r + texelFetch(uSrc, clamp(p - uDir * 3, ivec2(0), uMax), 0).r);
    o = vec4(s, 0.0, 0.0, 0.0);
}
`

// A cached layer, copied pixel for pixel.
const BLIT_FS = /* glsl */ `#version 300 es
precision mediump float;
uniform sampler2D uTex;
out vec4 o;
void main() {
    o = texelFetch(uTex, ivec2(gl_FragCoord.xy), 0);
}
`

// Particles → density. aP: x, y in metres; z: weight (negative marks spray).
const SPLAT_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP;
uniform vec4 uMap;   // x0, y0, 2/Wm, 2/Hm
uniform float uRise; // metres the water sits below its place (entrance)
uniform float uPt;   // point size, texels
out float vW;
void main() {
    vW = abs(aP.z);
    gl_Position = vec4((aP.x - uMap.x) * uMap.z - 1.0, (aP.y - uMap.y - uRise) * uMap.w - 1.0, 0.0, 1.0);
    gl_PointSize = uPt;
}
`
const SPLAT_FS = /* glsl */ `#version 300 es
precision highp float;
in float vW;
uniform float uK;
out vec4 o;
void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float r2 = dot(c, c);
    if (r2 >= 1.0) discard;
    float k = 1.0 - r2;
    o = vec4(k * k * k * vW * uK, 0.0, 0.0, 0.0);
}
`

// The water body, the light in it and the sand, onto the canvas.
const WATER_FS = /* glsl */ `#version 300 es
precision highp float;
${DENS_GLSL}
uniform vec2 uRes;
uniform float uTh;
uniform float uAlpha;
uniform vec4 uBeam;   // apex (device px, y down), cos, sin of the lean
uniform vec4 uBeamK;  // strength, sigma (rad), time, shaft scale
${WATER_GLSL}
out vec4 o;
void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float yd = 1.0 - uv.y;
    float d = dens(uv);
    float aa = max(fwidth(d), 1e-4);
    float wet = smoothstep(uTh - aa, uTh + aa, d);
    float xs = (uv.x - ${SAND_CX.toFixed(3)}) / 0.5;
    float st = ${SAND_TOP.toFixed(3)} + ${SAND_CURVE.toFixed(3)} * xs * xs;
    float spx = 1.0 / uRes.y;
    float sand = smoothstep(st - spx, st + spx, yd);
    if (wet <= 0.0 && sand <= 0.0) {
        o = vec4(0.0);
        return;
    }
    vec3 col = waterAt(yd);
    // the shaft of light, carried on into the water as rays
    vec2 p = vec2(gl_FragCoord.x, uRes.y - gl_FragCoord.y) - uBeam.xy;
    float along = -p.x * uBeam.w + p.y * uBeam.z;
    float across = p.x * uBeam.z + p.y * uBeam.w;
    float ang = atan(across, max(along, 1.0));
    float env = exp(-0.5 * ang * ang / (uBeamK.y * uBeamK.y));
    float t = uBeamK.z;
    float a1 = ang * uBeamK.w;
    float sh = 0.5 + 0.5 * sin(a1 * 61.0 + t * 0.31 + 1.6 * sin(a1 * 23.0 - t * 0.17));
    float sh2 = 0.5 + 0.5 * sin(a1 * 97.0 - t * 0.23 + 2.1 * sin(a1 * 37.0 + t * 0.11));
    float shafts = pow(sh, 6.0) * 0.8 + pow(sh2, 9.0) * 0.6;
    float under = max(yd - uLevel, 0.0) / max(1.0 - uLevel, 0.05);
    float rays = env * (0.36 + 0.75 * shafts * exp(-2.2 * under)) * exp(-1.4 * under);
    col += uTop * vec3(0.95, 1.0, 0.98) * rays * uBeamK.x * 0.85;
    // the lit band just under every surface (the clip's water is clearly
    // lighter for a few px below its rim)
    float near = 1.0 - smoothstep(uTh, uTh + 0.55, d);
    col += uTop * 0.3 * near * near;
    // sand: olive, lit along its top, darker below; dim where no water
    float sd = (yd - st) / 0.06;
    vec3 sc = vec3(0.36, 0.38, 0.27) * (1.0 - 0.32 * clamp(sd, 0.0, 1.0));
    sc += vec3(0.07, 0.07, 0.05) * (1.0 - smoothstep(0.0, 0.12, sd));
    // caustics: the light the surface focuses, netting the sand under water
    vec2 cq = gl_FragCoord.xy / uRes.y * 11.0;
    float cs = 0.0;
    for (int i = 0; i < 3; i++) {
        cq += vec2(sin(cq.y * 1.7 + t * 0.55 + float(i)), cos(cq.x * 1.5 - t * 0.45 + float(i) * 1.7)) * 0.45;
        cs += abs(sin(cq.x + cq.y));
    }
    cs = pow(1.0 - cs / 3.0, 3.0);
    sc += vec3(0.42, 0.5, 0.38) * cs * 0.55 * uBeamK.x / max(uBeamK.x, 1e-3) * wet;
    sc = mix(sc * 0.72, mix(sc, col, 0.16), wet);
    vec3 c = mix(col, sc, sand);
    float a = max(sand, wet * uAlpha);
    o = vec4(c * a, a);
}
`

// Kelp ribbons, fish and crabs. Positions in metres; kind 0 kelp, 1 fish,
// 2 crab. Masked by the water: fish only show in it, kelp and crabs faintly
// out of it.
const DECO_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aP;
layout(location = 1) in vec2 aUV;
layout(location = 2) in float aKind;
layout(location = 3) in vec3 aCol;
layout(location = 4) in float aParam;
uniform vec4 uMap;
out vec2 vUV;
out vec3 vCol;
flat out float vKind;
out float vP;
void main() {
    vUV = aUV;
    vCol = aCol;
    vKind = aKind;
    vP = aParam;
    gl_Position = vec4((aP.x - uMap.x) * uMap.z - 1.0, (aP.y - uMap.y) * uMap.w - 1.0, 0.0, 1.0);
}
`
const DECO_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUV;
in vec3 vCol;
flat in float vKind;
in float vP;
${DENS_GLSL}
uniform vec2 uRes;
uniform float uTh;
${WATER_GLSL}
out vec4 o;
float sdCapsule(vec2 p, vec2 a, vec2 b, float r) {
    vec2 pa = p - a;
    vec2 ba = b - a;
    float h = clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0);
    return length(pa - ba * h) - r;
}
float sdEll(vec2 p, vec2 c, vec2 r) {
    vec2 q = (p - c) / r;
    return (length(q) - 1.0) * min(r.x, r.y);
}
void main() {
    float cov;
    vec3 col = vCol;
    float dryA;
    float fog;
    if (vKind < 0.5) {
        // kelp: u across (-1..1), v along (0 root, 1 tip)
        float e = abs(vUV.x);
        float aa = fwidth(vUV.x) + 1e-4;
        cov = 1.0 - smoothstep(1.0 - 1.5 * aa, 1.0, e);
        col *= (0.8 + 0.3 * (1.0 - e * e)) * (0.82 + 0.3 * vUV.y);
        dryA = 0.12;
        fog = 0.5;
    } else if (vKind < 1.5) {
        // fish, nose at +x, back at +y; uv spans the quad (aspect 1 : 0.62)
        vec2 p = vec2(vUV.x, vUV.y * 0.62);
        float body = sdEll(p, vec2(0.12, 0.0), vec2(0.6, 0.33));
        float tx = -0.4 - p.x;
        float ty = p.y - vP * 0.35 * max(tx, 0.0);
        float tail = max(abs(ty) - (0.07 + 0.7 * tx), max(-tx - 0.02, tx - 0.54));
        tail = max(tail, 0.8 * (tx - 0.42) - abs(ty));
        float fin = sdCapsule(p, vec2(0.14, 0.26), vec2(-0.14, 0.33), 0.05);
        float sd = min(min(body, tail), fin);
        float aa = fwidth(sd) + 1e-4;
        cov = 1.0 - smoothstep(-0.5 * aa, 0.5 * aa, sd);
        col *= 0.84 + 0.3 * smoothstep(0.22, -0.22, p.y);
        col = mix(col, col * 0.8, 1.0 - smoothstep(-aa, aa, max(tail, -body)));
        float eye = length(p - vec2(0.5, 0.06)) - 0.05;
        col = mix(col, vec3(0.07, 0.09, 0.12), 1.0 - smoothstep(-aa, aa, eye));
        dryA = 0.0;
        fog = 0.46;
    } else {
        // crab, facing the viewer; uv spans the quad (aspect 1 : 0.7)
        vec2 p = vec2(vUV.x, vUV.y * 0.7);
        vec2 q = vec2(abs(p.x), p.y);
        float lift = vP;
        float body = sdEll(p, vec2(0.0, -0.12), vec2(0.42, 0.24));
        float arm = sdCapsule(q, vec2(0.3, -0.04), vec2(0.55, 0.16 + 0.04 * lift), 0.06);
        vec2 cc = vec2(0.6, 0.27 + 0.04 * lift);
        float claw = length(q - cc) - 0.17;
        // the pincer's gap, cut from its outer top
        vec2 nb = abs(q - cc - vec2(0.09, 0.05)) - vec2(0.11, 0.024);
        claw = max(claw, -(length(max(nb, 0.0)) + min(max(nb.x, nb.y), 0.0)));
        float legs = 1e3;
        for (int i = 0; i < 3; i++) {
            float fi = float(i);
            float ph = sin(lift * 3.1 + fi * 2.1) * 0.05;
            legs = min(legs, sdCapsule(q, vec2(0.28, -0.2 - 0.04 * fi), vec2(0.7 + 0.05 * fi, -0.44 + ph - 0.03 * fi), 0.03));
        }
        float eyes = min(sdCapsule(q, vec2(0.1, 0.06), vec2(0.13, 0.2), 0.022), length(q - vec2(0.13, 0.21)) - 0.045);
        float sd = min(min(min(body, arm), min(claw, legs)), eyes);
        float aa = fwidth(sd) + 1e-4;
        cov = 1.0 - smoothstep(-0.5 * aa, 0.5 * aa, sd);
        col *= 0.8 + 0.3 * smoothstep(-0.36, 0.1, p.y);
        col = mix(col, col * 0.72, 1.0 - smoothstep(-aa, aa, legs));
        col = mix(col, vec3(0.06, 0.05, 0.05), 1.0 - smoothstep(-aa, aa, length(q - vec2(0.13, 0.21)) - 0.025));
        dryA = 0.35;
        fog = 0.3;
    }
    if (cov <= 0.002) discard;
    vec2 uv = gl_FragCoord.xy / uRes;
    float d = dens(uv);
    float wet = smoothstep(uTh * 0.8, uTh * 1.2, d);
    col = mix(col * 0.6, mix(col, waterAt(1.0 - uv.y), fog), wet);
    float a = cov * mix(dryA, 1.0, wet);
    o = vec4(col * a, a);
}
`

// The digits: SDF glyphs, white with a soft bevel, tinted where submerged.
const DIGIT_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec2 aP;
layout(location = 1) in vec2 aUV;
layout(location = 2) in float aGy;
uniform vec4 uMap;
out vec2 vUV;
out float vGy;
void main() {
    vUV = aUV;
    vGy = aGy;
    gl_Position = vec4((aP.x - uMap.x) * uMap.z - 1.0, (aP.y - uMap.y) * uMap.w - 1.0, 0.0, 1.0);
}
`
const DIGIT_FS = /* glsl */ `#version 300 es
precision highp float;
in vec2 vUV;
in float vGy;
uniform sampler2D uAtlas;
${DENS_GLSL}
uniform vec2 uRes;
uniform float uTh;
${WATER_GLSL}
out vec4 o;
void main() {
    float e = texture(uAtlas, vUV).r;
    float sd = (0.5 - e) * ${(2 * SPREAD).toFixed(1)};
    vec2 gr = vec2(dFdx(sd), dFdy(sd));
    float fw = max(length(gr), 1e-4);
    float cov = clamp(0.5 - sd / fw, 0.0, 1.0);
    if (cov <= 0.0) discard;
    vec2 n = gr / fw;
    float edge = 1.0 - smoothstep(0.0, 7.0, -sd);
    vec3 col = vec3(0.975, 0.97, 0.955) * mix(1.02, 0.86, vGy);
    col *= 1.0 - 0.07 * edge + 0.03 * edge * n.y;
    vec2 uv = gl_FragCoord.xy / uRes;
    float d = dens(uv);
    float wet = smoothstep(uTh - 0.07, uTh + 0.07, d);
    vec3 under = col * vec3(0.56, 0.69, 0.7) + waterAt(1.0 - uv.y) * 0.22;
    col = mix(col, under, wet);
    o = vec4(col * cov, cov);
}
`

// The pale rim on every water edge, drawn over everything else.
const RIM_FS = /* glsl */ `#version 300 es
precision highp float;
${DENS_GLSL}
uniform vec2 uRes;
uniform vec2 uTexel;
uniform float uTh;
uniform float uW;     // half width, device px
uniform float uRatio; // device px per density texel
uniform float uDpr;
out vec4 o;
void main() {
    vec2 uv = gl_FragCoord.xy / uRes;
    float d = dens(uv);
    if (d < uTh * 0.35 || d > uTh * 2.4) {
        o = vec4(0.0);
        return;
    }
    float gx = dens(uv + vec2(uTexel.x, 0.0)) - dens(uv - vec2(uTexel.x, 0.0));
    float gy = dens(uv + vec2(0.0, uTexel.y)) - dens(uv - vec2(0.0, uTexel.y));
    float g = length(vec2(gx, gy)) * 0.5 / uRatio;
    float dist = (d - uTh) / max(g, 1e-5);
    float line = 1.0 - smoothstep(uW * 0.6, uW + 1.0, abs(dist));
    float halo = exp(-abs(dist) / (2.6 * uDpr)) * 0.22;
    float glow = exp(-max(dist, 0.0) / (6.0 * uDpr)) * smoothstep(-1.0, 0.0, dist) * 0.12;
    float a = clamp(line * 0.86 + halo + glow, 0.0, 1.0);
    o = vec4(vec3(0.86, 0.93, 0.93) * a, a);
}
`

// Loose drops: particles the solver found alone, as specks.
const SPRAY_VS = /* glsl */ `#version 300 es
precision highp float;
layout(location = 0) in vec3 aP;
uniform vec4 uMap;
uniform float uPt;
void main() {
    if (aP.z >= 0.0) {
        gl_Position = vec4(2.0, 2.0, 2.0, 1.0);
        gl_PointSize = 1.0;
        return;
    }
    gl_Position = vec4((aP.x - uMap.x) * uMap.z - 1.0, (aP.y - uMap.y) * uMap.w - 1.0, 0.0, 1.0);
    gl_PointSize = uPt;
}
`
const SPRAY_FS = /* glsl */ `#version 300 es
precision highp float;
out vec4 o;
void main() {
    vec2 c = gl_PointCoord * 2.0 - 1.0;
    float a = 1.0 - smoothstep(0.55, 1.0, length(c));
    if (a <= 0.0) discard;
    a *= 0.85;
    o = vec4(vec3(0.84, 0.92, 0.92) * a, a);
}
`

// ---------------------------------------------------------------- life

interface Fish {
    x: number
    y: number
    dir: number
    face: number
    speed: number
    L: number
    col: V3
    yT: number
    phase: number
    turn: number
    vx: number
    vy: number
}
interface Crab {
    x: number
    dir: number
    walk: number
    timer: number
    phase: number
    size: number
    col: V3
}
interface Kelp {
    x: number
    H: number
    phase: number
    bend: number
    bendV: number
    col: V3
    seed: number
}

// ---------------------------------------------------------------- component

/**
 * @framerSupportedLayoutWidth any
 * @framerSupportedLayoutHeight any
 * @framerIntrinsicWidth 1200
 * @framerIntrinsicHeight 675
 */
export default function FlotsamCistern(props: FlotsamCisternProps) {
    const {
        digits = DEFAULTS.digits,
        background = DEFAULTS.background,
        waterLevel = DEFAULTS.waterLevel,
        waterColor = DEFAULTS.waterColor,
        life,
        digitSize = DEFAULTS.digitSize,
        placement,
        entrance,
        interaction,
        speed = DEFAULTS.speed,
        advanced,
        style,
    } = props
    const lf = { ...DEFAULT_LIFE, ...life }
    const pl = { ...DEFAULT_PLACEMENT, ...placement }
    const en = { ...DEFAULT_ENTRANCE, ...entrance }
    const ia = { ...DEFAULT_INTERACTION, ...interaction }
    const adv = { ...DEFAULT_ADVANCED, ...advanced }

    const rootRef = useRef<HTMLDivElement>(null)
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const beamRef = useRef<HTMLDivElement>(null)
    const handlesRef = useRef<HTMLDivElement>(null)
    const wakeRef = useRef<() => void>(() => {})
    const [fallback, setFallback] = useState(false)

    const cfg = { digits, background, waterLevel, waterColor, lf, digitSize, pl, en, ia, speed, adv }
    const live = useRef({ cfg })
    live.current.cfg = cfg

    // A prop edit wakes a settled loop.
    useEffect(() => {
        wakeRef.current()
    })

    useEffect(() => {
        const root = rootRef.current
        const canvas = canvasRef.current
        const beamEl = beamRef.current
        const handleBox = handlesRef.current
        if (!root || !canvas) return

        const glOpts: WebGLContextAttributes = {
            alpha: true,
            premultipliedAlpha: true,
            antialias: false,
            depth: false,
            stencil: false,
            powerPreference: "low-power",
            preserveDrawingBuffer: false,
        }
        let gl = canvas.getContext("webgl2", glOpts)
        if (!gl) {
            setFallback(true)
            return
        }

        // ------------------------------------------------------ size
        let W = root.clientWidth || REF_W
        let H = root.clientHeight || REF_H
        let sizeDirty = true
        const view = { shown: 1, shownDirty: true, left: 0, top: 0, rectDirty: true }
        const setVars = () => {
            const S = Math.min(H, W / REF_ASPECT)
            root.style.setProperty("--s", `${S}px`)
            root.style.setProperty("--w", `${W}px`)
            root.style.setProperty("--h", `${H}px`)
            root.style.setProperty("--ct", `${(H - S) / 2}px`)
            root.style.setProperty("--cl", `${(W - REF_ASPECT * S) / 2}px`)
        }
        setVars()
        const ro = new ResizeObserver((es) => {
            const r = es[0].contentRect
            if (r.width > 0 && r.height > 0 && (r.width !== W || r.height !== H)) {
                W = r.width
                H = r.height
                sizeDirty = true
                view.shownDirty = true
                view.rectDirty = true
                setVars()
                wake()
            }
        })
        ro.observe(root)

        const mq = window.matchMedia ? window.matchMedia("(prefers-reduced-motion: reduce)") : null
        let reduced = !!mq?.matches
        const onMq = () => {
            reduced = !!mq?.matches
            wake()
        }
        mq?.addEventListener?.("change", onMq)

        // ------------------------------------------------------ GL objects
        type Prog = { p: WebGLProgram; u: Record<string, WebGLUniformLocation | null> }
        const P: Record<string, Prog | null> = {}
        let lost = false
        let vaoTri: WebGLVertexArrayObject | null = null
        let vaoPart: WebGLVertexArrayObject | null = null
        let vaoDeco: WebGLVertexArrayObject | null = null
        let vaoDigit: WebGLVertexArrayObject | null = null
        let bufPart: WebGLBuffer | null = null
        let bufDeco: WebGLBuffer | null = null
        let bufDigit: WebGLBuffer | null = null
        let atlasTex: WebGLTexture | null = null
        let atlasKey = ""
        const dt_ = {
            w: 0,
            h: 0,
            fbo: null as WebGLFramebuffer | null,
            tex: null as WebGLTexture | null,
            fbo2: null as WebGLFramebuffer | null,
            tex2: null as WebGLTexture | null,
            // the field as drawn: the fresh one folded in over ≈SURF_TAU
            fboA: null as WebGLFramebuffer | null,
            texA: null as WebGLTexture | null,
            fresh: true,
            float: false,
        }
        // the still water and the digits over it, cached while nothing moves
        type Layer = { w: number; h: number; tex: WebGLTexture | null; fbo: WebGLFramebuffer | null }
        const layers: Layer[] = [
            { w: 0, h: 0, tex: null, fbo: null },
            { w: 0, h: 0, tex: null, fbo: null },
        ]
        let layerVer = -1
        let sceneVer = 0
        let maxPoint = 64

        const compile = (g: WebGL2RenderingContext, vsSrc: string, fsSrc: string, names: string[]): Prog | null => {
            const vs = g.createShader(g.VERTEX_SHADER)
            const fs = g.createShader(g.FRAGMENT_SHADER)
            const p = g.createProgram()
            if (!vs || !fs || !p) return null
            g.shaderSource(vs, vsSrc)
            g.shaderSource(fs, fsSrc)
            g.compileShader(vs)
            g.compileShader(fs)
            g.attachShader(p, vs)
            g.attachShader(p, fs)
            g.linkProgram(p)
            if (!g.getProgramParameter(p, g.LINK_STATUS)) {
                console.warn("FlotsamCistern:", g.getShaderInfoLog(vs) || g.getShaderInfoLog(fs) || g.getProgramInfoLog(p))
                return null
            }
            g.deleteShader(vs)
            g.deleteShader(fs)
            const u: Record<string, WebGLUniformLocation | null> = {}
            for (const n of names) u[n] = g.getUniformLocation(p, n)
            return { p, u }
        }

        const build = () => {
            const g = gl!
            const water = ["uTop", "uLevel"]
            P.splat = compile(g, SPLAT_VS, SPLAT_FS, ["uMap", "uRise", "uPt", "uK"])
            P.blit = compile(g, TRI_VS, BLIT_FS, ["uTex"])
            P.blur = compile(g, TRI_VS, BLUR_FS, ["uSrc", "uDir", "uMax"])
            P.water = compile(g, TRI_VS, WATER_FS, ["uDens", "uEdge", "uDUV", "uSwell", "uRes", "uDK", "uTh", "uAlpha", "uBeam", "uBeamK", ...water])
            P.deco = compile(g, DECO_VS, DECO_FS, ["uMap", "uDens", "uEdge", "uDUV", "uSwell", "uRes", "uDK", "uTh", ...water])
            P.digit = compile(g, DIGIT_VS, DIGIT_FS, ["uMap", "uAtlas", "uDens", "uEdge", "uDUV", "uSwell", "uRes", "uDK", "uTh", ...water])
            P.rim = compile(g, TRI_VS, RIM_FS, ["uDens", "uEdge", "uDUV", "uSwell", "uRes", "uTexel", "uDK", "uTh", "uW", "uRatio", "uDpr"])
            P.spray = compile(g, SPRAY_VS, SPRAY_FS, ["uMap", "uPt"])
            for (const k of ["splat", "blit", "blur", "water", "deco", "digit", "rim", "spray"])
                if (!P[k]) {
                    lost = true
                    setFallback(true)
                    return
                }
            vaoTri = g.createVertexArray()
            // particles (+ ghost samples): x, y, weight
            bufPart = g.createBuffer()
            vaoPart = g.createVertexArray()
            g.bindVertexArray(vaoPart)
            g.bindBuffer(g.ARRAY_BUFFER, bufPart)
            g.enableVertexAttribArray(0)
            g.vertexAttribPointer(0, 3, g.FLOAT, false, 12, 0)
            // deco: x, y, u, v, kind, r, g, b, param
            bufDeco = g.createBuffer()
            vaoDeco = g.createVertexArray()
            g.bindVertexArray(vaoDeco)
            g.bindBuffer(g.ARRAY_BUFFER, bufDeco)
            const st = 36
            g.enableVertexAttribArray(0)
            g.vertexAttribPointer(0, 2, g.FLOAT, false, st, 0)
            g.enableVertexAttribArray(1)
            g.vertexAttribPointer(1, 2, g.FLOAT, false, st, 8)
            g.enableVertexAttribArray(2)
            g.vertexAttribPointer(2, 1, g.FLOAT, false, st, 16)
            g.enableVertexAttribArray(3)
            g.vertexAttribPointer(3, 3, g.FLOAT, false, st, 20)
            g.enableVertexAttribArray(4)
            g.vertexAttribPointer(4, 1, g.FLOAT, false, st, 32)
            // digits: x, y, u, v, gy
            bufDigit = g.createBuffer()
            vaoDigit = g.createVertexArray()
            g.bindVertexArray(vaoDigit)
            g.bindBuffer(g.ARRAY_BUFFER, bufDigit)
            g.enableVertexAttribArray(0)
            g.vertexAttribPointer(0, 2, g.FLOAT, false, 20, 0)
            g.enableVertexAttribArray(1)
            g.vertexAttribPointer(1, 2, g.FLOAT, false, 20, 8)
            g.enableVertexAttribArray(2)
            g.vertexAttribPointer(2, 1, g.FLOAT, false, 20, 16)
            g.bindVertexArray(null)
            dt_.float = !!g.getExtension("EXT_color_buffer_float")
            dt_.w = dt_.h = 0
            dt_.fbo = null
            dt_.tex = null
            dt_.fbo2 = null
            dt_.tex2 = null
            dt_.fboA = null
            dt_.texA = null
            for (const L of layers) {
                L.w = L.h = 0
                L.tex = null
                L.fbo = null
            }
            atlasTex = null
            atlasKey = ""
            const pr = g.getParameter(g.ALIASED_POINT_SIZE_RANGE) as Float32Array | null
            maxPoint = pr ? pr[1] : 64
            uCache.clear()
        }

        // ------------------------------------------------------ uniform cache
        // Upload a uniform only when its value changed (per program).
        const uCache = new Map<WebGLUniformLocation, Float64Array>()
        const u1 = (l: WebGLUniformLocation | null, a: number) => {
            if (!l) return
            let c = uCache.get(l)
            if (!c) uCache.set(l, (c = new Float64Array([NaN, NaN, NaN, NaN])))
            if (c[0] === a) return
            c[0] = a
            gl!.uniform1f(l, a)
        }
        const u2 = (l: WebGLUniformLocation | null, a: number, b: number) => {
            if (!l) return
            let c = uCache.get(l)
            if (!c) uCache.set(l, (c = new Float64Array([NaN, NaN, NaN, NaN])))
            if (c[0] === a && c[1] === b) return
            c[0] = a
            c[1] = b
            gl!.uniform2f(l, a, b)
        }
        const u3 = (l: WebGLUniformLocation | null, a: number, b: number, d: number) => {
            if (!l) return
            let c = uCache.get(l)
            if (!c) uCache.set(l, (c = new Float64Array([NaN, NaN, NaN, NaN])))
            if (c[0] === a && c[1] === b && c[2] === d) return
            c[0] = a
            c[1] = b
            c[2] = d
            gl!.uniform3f(l, a, b, d)
        }
        const u4 = (l: WebGLUniformLocation | null, a: number, b: number, d: number, e: number) => {
            if (!l) return
            let c = uCache.get(l)
            if (!c) uCache.set(l, (c = new Float64Array([NaN, NaN, NaN, NaN])))
            if (c[0] === a && c[1] === b && c[2] === d && c[3] === e) return
            c[0] = a
            c[1] = b
            c[2] = d
            c[3] = e
            gl!.uniform4f(l, a, b, d, e)
        }
        const ui = (l: WebGLUniformLocation | null, a: number) => {
            if (!l) return
            let c = uCache.get(l)
            if (!c) uCache.set(l, (c = new Float64Array([NaN, NaN, NaN, NaN])))
            if (c[0] === a) return
            c[0] = a
            gl!.uniform1i(l, a)
        }
        build()

        const sizeLayer = (g: WebGL2RenderingContext, L: Layer, pw: number, ph: number) => {
            const w = Math.ceil(pw / 64) * 64
            const h = Math.ceil(ph / 64) * 64
            if (L.tex && L.w >= w && L.h >= h && L.w <= w + 128 && L.h <= h + 128) return
            g.deleteFramebuffer(L.fbo)
            g.deleteTexture(L.tex)
            L.w = w
            L.h = h
            L.tex = g.createTexture()
            g.bindTexture(g.TEXTURE_2D, L.tex)
            g.texStorage2D(g.TEXTURE_2D, 1, g.RGBA8, w, h)
            g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.NEAREST)
            g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.NEAREST)
            L.fbo = g.createFramebuffer()
            g.bindFramebuffer(g.FRAMEBUFFER, L.fbo)
            g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, L.tex, 0)
            g.bindFramebuffer(g.FRAMEBUFFER, null)
            layerVer = -1
        }

        const sizeDensity = (g: WebGL2RenderingContext, vw: number, vh: number) => {
            const w = Math.ceil(vw / 32) * 32
            const h = Math.ceil(vh / 32) * 32
            if (dt_.w === w && dt_.h === h && dt_.tex) return
            g.deleteFramebuffer(dt_.fbo)
            g.deleteTexture(dt_.tex)
            g.deleteFramebuffer(dt_.fbo2)
            g.deleteTexture(dt_.tex2)
            g.deleteFramebuffer(dt_.fboA)
            g.deleteTexture(dt_.texA)
            dt_.w = w
            dt_.h = h
            const mk = (fmt: number) => {
                const t = g.createTexture()
                g.bindTexture(g.TEXTURE_2D, t)
                g.texStorage2D(g.TEXTURE_2D, 1, fmt, w, h)
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
                g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
                const f = g.createFramebuffer()
                g.bindFramebuffer(g.FRAMEBUFFER, f)
                g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, t, 0)
                const ok = g.checkFramebufferStatus(g.FRAMEBUFFER) === g.FRAMEBUFFER_COMPLETE
                g.bindFramebuffer(g.FRAMEBUFFER, null)
                return { t, f, ok }
            }
            let r = dt_.float ? mk(g.R16F) : null
            if (!r || !r.ok) {
                if (r) {
                    g.deleteTexture(r.t)
                    g.deleteFramebuffer(r.f)
                }
                dt_.float = false
                r = mk(g.RGBA8)
            }
            dt_.tex = r.t
            dt_.fbo = r.f
            const r2 = mk(dt_.float ? g.R16F : g.RGBA8)
            dt_.tex2 = r2.t
            dt_.fbo2 = r2.f
            const rA = mk(dt_.float ? g.R16F : g.RGBA8)
            dt_.texA = rA.t
            dt_.fboA = rA.f
            dt_.fresh = true
            densDirty = true
        }

        // ------------------------------------------------------ world
        let tank: Tank | null = null
        let tankKey = ""
        let bodies: Body[] = []
        let glyphSet: GlyphSet | null = null
        let glyphKey = ""
        // the Digit Size in use, shrunk so the whole row fits the tank
        let effSize = 1
        let layoutKey = ""
        let fontsReady = 0
        let S = Math.min(H, W / REF_ASPECT)
        let frameDt = 1 / 60 // the frame's time, for a resize's stretch velocity
        let simulated = false // the water has been stepped at least once
        let Wm = (SIM_S * W) / S
        let Hm = (SIM_S * H) / S
        let densDirty = true
        let simAwake = true
        let calmFor = 0
        let quietFor = 0
        // the solver's own cost ladder: fewer iterations, then fewer particles
        let simTier = 0
        let simScale = 1
        let costEma = 0
        let costN = 0
        let slowSteps = 0
        // anything that stirs the water wakes the solver and restarts its quiet clock
        const disturb = () => {
            simAwake = true
            quietFor = 0
            calmFor = 0
            idleRate = false
        }
        // Still water with only the fish, kelp and crabs moving (34–68 px/s,
        // 1–2 px a step at 30 fps) is drawn every other vsync: every presented
        // frame costs the browser a full composite, which is what warms a
        // laptop. Any input brings full rate back on the next vsync.
        let idleRate = false
        let clock = 0 // entrance clock, s
        let simT = 0 // scaled time for life and light
        let entranceDone = false
        let started = false
        const probeOut = new Float64Array(3)
        const flowOut = new Float64Array(3)
        let fish: Fish[] = []
        let crabs: Crab[] = []
        let kelp: Kelp[] = []
        let lifeKey = ""

        const level = () => clamp(num(live.current.cfg.waterLevel, DEFAULTS.waterLevel), 5, 85) / 100
        const gravity = () => clamp(num(live.current.cfg.adv.gravity, DEFAULT_ADVANCED.gravity), 0.5, 40)
        const density = () => clamp(num(live.current.cfg.adv.digitDensity, DEFAULT_ADVANCED.digitDensity), 0.1, 0.95)

        // where the digits rest on still water: the waterline at the height
        // that leaves `density` of the samples under it
        const restOffset = (g: Glyph) => {
            if (g.n === 0) return 0
            const ys = Array.from(g.sy).sort((a, b) => a - b)
            return ys[Math.min(ys.length - 1, Math.floor(density() * ys.length))]
        }

        // the digits' slots along the drop line, centred on the tank
        const slotPos = (i: number, n: number, out: number[]) => {
            const size = effSize
            const pitch = DIGIT_PITCH * SIM_S * size
            const gap = (DIGIT_PITCH - 0.2) * SIM_S * size
            const gs = glyphSet ? glyphSet.glyphs : []
            const wid = (k: number) => (gs[k] && !gs[k].empty ? (gs[k].w - 2 * (SPREAD + 3)) / gs[k].pxm : pitch - gap)
            // centres along the line, then centred on the frame
            let at = 0
            let off = 0
            for (let k = 0; k < n; k++) {
                if (k > 0) at += Math.max(pitch, (wid(k - 1) + wid(k)) / 2 + gap)
                if (k === i) off = at
            }
            off -= at / 2
            out[0] = (tank ? tank.h : 0) + Wm / 2 + off
            out[1] = 0
        }
        const slotTmp = [0, 0]

        const makeBody = (g: Glyph, i: number, n: number, animate: boolean, releaseAt: number): Body => {
            slotPos(i, n, slotTmp)
            const b: Body = {
                g,
                slot: i,
                x: slotTmp[0],
                y: 0,
                a: 0,
                vx: 0,
                vy: 0,
                w: 0,
                m: 1,
                I: 1,
                wet: new Float32Array(g.n),
                cwet: new Float32Array(g.cn),
                wetFrac: 0,
                released: !animate,
                releaseAt: 0,
                entering: animate,
                jx: 0,
                jy: 0,
                jt: 0,
                held: false,
                qx: NaN,
                qy: 0,
                qa: 0,
                hx: NaN,
                hy: 0,
                px: 0,
                py: 0,
                pa: 0,
                drift: 1,
                gx: 0,
                gy: 0,
                splashReady: true,
            }
            massOf(b, density())
            const th = tank ? tank.h : 0
            if (animate) {
                // let go from rest high enough to cross the top edge at DROP_V
                const gS = gravity() / SIM_S
                const fall = (DROP_V * DROP_V) / (2 * gS)
                b.y = th + Hm - g.bot + fall * SIM_S + slotTmp[1]
                b.releaseAt = releaseAt
                // the clip's first digit comes in a little turned
                const rnd = mulberry(1013 + i * 31)
                b.a += (rnd() - 0.5) * 0.18
                b.w = (rnd() - 0.5) * 0.5
            } else {
                b.y = th + level() * Hm - restOffset(g) + slotTmp[1]
                b.wetFrac = density()
                b.wet.fill(0)
            }
            return b
        }

        const ensureGlyphs = (now: number) => {
            const c = live.current.cfg
            const chars = charsOf(c.digits)
            const asked = clamp(num(c.digitSize, 100), 20, 300) / 100
            // fit the row to the tank, in 6% steps (rounded down) so a resize
            // drag doesn't rebuild every frame
            const row = rowWidth(chars, SANS) * asked
            const fit = row > ROW_FILL * Wm ? (ROW_FILL * Wm) / row : 1
            const fitQ = fit >= 1 ? 1 : Math.pow(1.06, Math.floor(Math.log(fit) / Math.log(1.06)))
            const size = asked * fitQ
            const spacing = tank ? tank.dx : 0.03
            // sample spacing in 25% steps: a resize drag doesn't rebuild per frame
            const sq = Math.round(Math.log(spacing) / Math.log(1.25))
            const key = `${chars.join("\u0001")}|${size}|${sq}|${fontsReady}`
            if (key === glyphKey) return
            const first = !glyphSet
            glyphKey = key
            effSize = size
            const lk = `${chars.join("\u0001")}|${size}`
            const relayout = !first && lk !== layoutKey
            layoutKey = lk
            glyphSet = buildGlyphs(chars, SANS, DIGIT_H * SIM_S * size, spacing, tank ? tank.h * 0.9 : 0.05)
            glyphSet.key = key
            atlasKey = ""
            // keep the bodies there are, reshaped; new ones drop in, extras go
            const next: Body[] = []
            const n = glyphSet.glyphs.length
            const animate = !!c.en.animate && !reduced
            const stagger = clamp(num(c.en.stagger, DEFAULT_ENTRANCE.stagger), 0, 2)
            for (let i = 0; i < n; i++) {
                const g = glyphSet.glyphs[i]
                const old = bodies[i]
                if (old) {
                    old.g = g
                    old.slot = i
                    massOf(old, density())
                    if (relayout) {
                        // the text or its size changed: move it to its new
                        // place in the row, so no two characters overlap
                        slotPos(i, n, slotTmp)
                        old.x = slotTmp[0]
                        old.vx = 0
                        old.qx = NaN
                    }
                    next.push(old)
                } else if (first) {
                    // the entrance: let go on the entrance clock, staggered
                    next.push(makeBody(g, i, n, animate, DROP_T0 + i * stagger))
                } else {
                    // a character added later drops in straight away
                    next.push(makeBody(g, i, n, !reduced, now))
                }
            }
            bodies = next
            disturb()
        }

        const ensureTank = () => {
            const c = live.current.cfg
            const lv = level()
            const cells = clamp(num(c.adv.cells, DEFAULT_ADVANCED.cells), 24, 96)
            const key = `${lv}|${cells}`
            const resized = !!tank && (Math.abs(tank.Wm - Wm) > 1e-6 || Math.abs(tank.Hm - Hm) > 1e-6)
            // before the water has moved at all (Framer lays a frame out at its
            // intrinsic size, then resizes it), a resize just refills it
            if (key === tankKey && tank && (simulated || !resized)) {
                // a resize: the water stretches with the frame, level kept
                if (resized) {
                    const oh = tank.h
                    const nh = tank.reshape(Wm, Hm, frameDt)
                    const sx = tank.lastSx
                    const sy = tank.lastSy
                    for (const b of bodies) {
                        const x0 = b.x - oh
                        const y0 = b.y - oh
                        // (moved, not kicked: the water's slosh carries them)
                        b.x = nh + x0 * sx
                        b.y = nh + y0 * sy
                    }
                    for (const f of fish) {
                        f.x = nh + (f.x - oh) * sx
                        f.y = nh + (f.y - oh) * sy
                        f.yT = nh + (f.yT - oh) * sy
                    }
                    densDirty = true
                    disturb()
                }
                return
            }
            const old = tank
            // the drawn surface stands proud of the particles (the density is
            // cut a kernel radius out) and the digits and the solver's drift
            // correction lift it further: seeded at 88.5% of the depth, still
            // water settles at the Water Level asked for (measured: 0.62 H)
            tank = new Tank(Wm, Hm, lv * SEED_K, SIM_S / cells, P_MAX * simScale)
            dt_.fresh = true
            tankKey = key
            densDirty = true
            disturb()
            calmFor = 0
            // read where the water is without moving it, so a still frame
            // (reduced motion, or before the first step) tints and fills right
            tank.setObstacles(bodies, pad)
            tank.transferVelocities(true, 0)
            tank.updateParticleDensity()
            // carry the digits over, scaled with the frame
            if (old) {
                for (const b of bodies) {
                    b.x = tank.h + ((b.x - old.h) / old.Wm) * Wm
                    b.y = tank.h + ((b.y - old.h) / old.Hm) * Hm
                }
            }
        }

        // ------------------------------------------------------ life
        const ensureLife = () => {
            const c = live.current.cfg
            const nf = Math.round(clamp(num(c.lf.fish, DEFAULT_LIFE.fish), 0, 16))
            const nc = Math.round(clamp(num(c.lf.crabs, DEFAULT_LIFE.crabs), 0, 6))
            const nk = Math.round(clamp(num(c.lf.kelp, DEFAULT_LIFE.kelp), 0, 12))
            const key = `${nf}|${nc}|${nk}`
            if (key === lifeKey || !tank) return
            lifeKey = key
            const th = tank.h
            const rnd = mulberry(4041)
            const prevFish = fish
            fish = []
            for (let i = 0; i < nf; i++) {
                const old = prevFish[i]
                const L = (0.075 + 0.02 * rnd()) * SIM_S
                const yf = 0.71 + 0.2 * rnd()
                const f: Fish = old || {
                    x: th + (0.08 + 0.84 * rnd()) * Wm,
                    y: th + (1 - yf) * Hm,
                    dir: rnd() < 0.5 ? -1 : 1,
                    face: 1,
                    speed: (0.05 + 0.05 * rnd()) * SIM_S,
                    L,
                    col: FISH_COLS[i % FISH_COLS.length],
                    yT: th + (1 - yf) * Hm,
                    phase: rnd() * 6.28,
                    turn: 3 + 6 * rnd(),
                    vx: 0,
                    vy: 0,
                }
                if (!old) f.face = f.dir
                fish.push(f)
            }
            crabs = []
            for (let i = 0; i < nc; i++)
                crabs.push({
                    x: CRAB_X[i % CRAB_X.length],
                    dir: rnd() < 0.5 ? -1 : 1,
                    walk: 0,
                    timer: 1 + 3 * rnd(),
                    phase: rnd() * 6.28,
                    size: (0.068 + 0.012 * rnd()) * SIM_S,
                    col: [0.8 + 0.08 * rnd(), 0.27 + 0.06 * rnd(), 0.2],
                })
            kelp = []
            for (let i = 0; i < nk; i++)
                kelp.push({
                    x: KELP_X[i % KELP_X.length],
                    H: KELP_H[i % KELP_H.length] * SIM_S,
                    phase: rnd() * 6.28,
                    bend: 0,
                    bendV: 0,
                    col: [0.36 + 0.06 * rnd(), 0.5 + 0.06 * rnd(), 0.44 + 0.05 * rnd()],
                    seed: rnd(),
                })
        }

        // ------------------------------------------------------ pointer
        const ptr = {
            id: -1,
            mode: 0, // 0 none, 1 grab, 2 stir
            cx: 0,
            cy: 0,
            down: false,
            moved: false,
            body: -1,
            x: 0,
            y: 0,
            px: 0,
            py: 0,
            vx: 0,
            vy: 0,
        }
        const pad: Pad = { on: false, solid: true, x: 0, y: 0, r: STIR_R * SIM_S, vx: 0, vy: 0 }
        const onDown = (e: PointerEvent) => {
            if (ptr.id !== -1) return
            if (e.pointerType === "mouse" && e.button !== 0) return
            const c = live.current.cfg
            if (!c.ia.grab && !c.ia.stir) return
            ptr.id = e.pointerId
            ptr.cx = e.clientX
            ptr.cy = e.clientY
            ptr.down = true
            ptr.moved = true
            idleRate = false
            try {
                root.setPointerCapture(e.pointerId)
            } catch {
                // capture is best effort
            }
            if (e.pointerType === "mouse") e.preventDefault()
            wake()
        }
        const onMove = (e: PointerEvent) => {
            if (e.pointerId !== ptr.id) return
            if (e.clientX === ptr.cx && e.clientY === ptr.cy) return
            ptr.cx = e.clientX
            ptr.cy = e.clientY
            ptr.moved = true
            if (e.pointerType === "mouse" && e.buttons === 0) end()
            wake()
        }
        const end = () => {
            const hb = ptr.mode === 1 ? bodies[ptr.body] : undefined
            if (hb) {
                hb.held = false
                hb.hx = NaN
                // tossed with the hand's own velocity
                const sp = Math.hypot(ptr.vx, ptr.vy)
                const cap = sp > 9 ? 9 / sp : 1
                hb.vx = ptr.vx * cap
                hb.vy = ptr.vy * cap
            }
            ptr.mode = 0
            ptr.id = -1
            ptr.body = -1
            ptr.down = false
            pad.on = false
            root.style.cursor = ""
            wake()
        }
        const onUp = (e: PointerEvent) => {
            if (e.pointerId === ptr.id) end()
        }
        const onLostCapture = (e: PointerEvent) => {
            if (e.pointerId === ptr.id) end()
        }
        const onDrag = (e: Event) => {
            if (ptr.id !== -1) e.preventDefault()
        }
        root.addEventListener("pointerdown", onDown)
        root.addEventListener("pointermove", onMove)
        root.addEventListener("pointerup", onUp)
        root.addEventListener("pointercancel", onUp)
        root.addEventListener("lostpointercapture", onLostCapture)
        root.addEventListener("dragstart", onDrag)
        root.addEventListener("selectstart", onDrag)

        // ------------------------------------------------------ window motion
        // The tank is the window: its motion on screen is what sloshes it.
        const mo = { x: NaN, y: NaN, vx: 0, vy: 0, fx: 0, fy: 0, ax: 0, ay: 0 }
        const onScroll = () => {
            view.rectDirty = true
            if (live.current.cfg.ia.scroll) wake()
        }
        window.addEventListener("scroll", onScroll, { passive: true, capture: true })
        // phones: the device's own acceleration, where the browser gives it
        // without asking (Android)
        const acc = { x: 0, y: 0, t: 0 }
        const onMotion = (e: DeviceMotionEvent) => {
            const a = e.acceleration
            if (!a || a.x == null || a.y == null) return
            acc.x = a.x
            acc.y = a.y
            acc.t = performance.now()
            if (Math.abs(a.x) + Math.abs(a.y) > 0.8) wake()
        }
        window.addEventListener("devicemotion", onMotion)
        // while everything sleeps, a slow poll notices the window moving
        let idlePoll = 0
        const pollIdle = () => {
            if (running) return
            const sx = window.screenX
            const sy = window.screenY
            if (sx !== mo.x || sy !== mo.y) wake()
        }

        // ------------------------------------------------------ colours
        let colorKey = ""
        const top: V3 = [0, 0, 0]
        const updateColors = () => {
            const c = live.current.cfg
            if (c.waterColor === colorKey) return
            colorKey = c.waterColor
            const t = resolveRGB(root, c.waterColor)
            for (let i = 0; i < 3; i++) top[i] = t[i] / 255
        }

        // ------------------------------------------------------ loop
        let raf = 0
        let running = false
        let visible = true
        let pageVisible = !document.hidden
        let last = 0
        let lastRaf = 0
        let tickCount = 0
        let divisor = 1
        let drawn = 0
        let quality = 1
        let slow = 0
        let fast = 0
        let raiseLocked = false
        let lastRaise = -1e9
        let lastPw = 0
        let lastPh = 0
        let lastCfg: unknown = null
        const gaps = new Float32Array(15)
        let gapN = 0
        const lates = new Float32Array(9)
        let lateN = 0
        const medTmp = new Float32Array(16)
        const median = (a: Float32Array, n: number) => {
            const m = Math.min(n, a.length)
            for (let i = 0; i < m; i++) medTmp[i] = a[i]
            for (let i = 1; i < m; i++) {
                const v = medTmp[i]
                let j = i - 1
                while (j >= 0 && medTmp[j] > v) {
                    medTmp[j + 1] = medTmp[j]
                    j--
                }
                medTmp[j + 1] = v
            }
            return medTmp[m >> 1]
        }

        function wake() {
            if (running || !visible || !pageVisible || lost) return
            running = true
            last = 0
            lastRaf = 0
            gapN = 0
            raf = requestAnimationFrame(tick)
        }
        wakeRef.current = wake
        const io = new IntersectionObserver((es) => {
            visible = es[0].isIntersecting
            view.rectDirty = true
            if (visible) wake()
        })
        io.observe(root)
        const onVis = () => {
            pageVisible = !document.hidden
            if (pageVisible) wake()
        }
        document.addEventListener("visibilitychange", onVis)
        idlePoll = window.setInterval(pollIdle, 120)

        const onLost = (e: Event) => {
            e.preventDefault()
            lost = true
            running = false
            cancelAnimationFrame(raf)
        }
        const onRestored = () => {
            gl = canvas.getContext("webgl2", glOpts)
            if (!gl) return
            lost = false
            build()
            densDirty = true
            wake()
        }
        canvas.addEventListener("webglcontextlost", onLost)
        canvas.addEventListener("webglcontextrestored", onRestored)

        // fonts: rebuild the glyphs once the face has loaded
        let fontAsked = false
        const loadFont = () => {
            const f = document.fonts
            if (!f || !f.load) return
            void f
                .load(`${DIGIT_WEIGHT} ${GLYPH_PX}px ${SANS}`, "0123456789")
                .then(() => {
                    fontsReady++
                    wake()
                })
                .catch(() => {})
        }

        const tick = (now: number) => {
            raf = 0
            if (!running) return
            if (!visible || !pageVisible) {
                running = false
                return
            }
            // Pace by whole vsyncs so 120/144 Hz panels draw a steady 60 fps.
            if (lastRaf) {
                gaps[gapN % gaps.length] = now - lastRaf
                gapN++
            }
            lastRaf = now
            tickCount++
            const period = gapN >= 5 ? median(gaps, gapN) : 16.7
            const ratio = 16.7 / Math.max(period, 1)
            if (ratio < divisor - 0.1 || ratio >= divisor + 1.1) divisor = Math.max(1, Math.floor(ratio + 0.1))
            if (tickCount % (idleRate ? divisor * 2 : divisor) !== 0) {
                raf = requestAnimationFrame(tick)
                return
            }
            const keep = frame(now)
            if (keep) raf = requestAnimationFrame(tick)
            else running = false
        }

        // ------------------------------------------------------ simulation
        const stepBodies = (dt: number, gy: number, holdX: number, holdY: number, ax = 0, ay = 0) => {
            if (!tank) return
            const c = live.current.cfg
            const kr = clamp(num(c.adv.righting, DEFAULT_ADVANCED.righting), 0, 40)
            for (const b of bodies) {
                if (!b.released) continue
                const g = b.g
                const ca = Math.cos(b.a)
                const sa = Math.sin(b.a)
                let Fx = b.held ? 0 : b.m * ax
                let Fy = -b.m * gy + (b.held ? 0 : b.m * ay)
                let T = 0
                let ws = 0
                const kd = DRAG * density() * g.area
                for (let k = 0; k < g.n; k++) {
                    const rx = ca * g.sx[k] - sa * g.sy[k]
                    const ry = sa * g.sx[k] + ca * g.sy[k]
                    tank.probe(b.x + rx, b.y + ry, probeOut)
                    const w = probeOut[0] < 0 ? b.wetFrac : probeOut[0]
                    b.wet[k] = w
                    if (w <= 0.001) continue
                    ws += w
                    const fb = gy * g.area * w
                    Fy += fb
                    T += rx * fb
                    const pvx = b.vx - b.w * ry
                    const pvy = b.vy + b.w * rx
                    const rvx = probeOut[1] - pvx
                    const rvy = probeOut[2] - pvy
                    // relaxation rate per unit mass, kept below 1/dt so a hard
                    // landing can't overshoot into reverse
                    const rate = Math.min(0.85 / dt, w * (DRAG + DRAG_Q * Math.hypot(rvx, rvy)))
                    const q = kd * (rate / DRAG)
                    const fdx = q * rvx
                    const fdy = q * rvy
                    Fx += fdx
                    Fy += fdy
                    T += rx * fdy - ry * fdx
                }
                const wf = g.n ? ws / g.n : 0
                for (let k = 0; k < g.cn; k++) {
                    const rx = ca * g.csx[k] - sa * g.csy[k]
                    const ry = sa * g.csx[k] + ca * g.csy[k]
                    tank.probe(b.x + rx, b.y + ry, probeOut)
                    b.cwet[k] = probeOut[0] < 0 ? wf : probeOut[0]
                }
                b.wetFrac = wf
                // a gentle keel back toward upright, in the water only
                let da = b.a
                da -= Math.round(da / (2 * Math.PI)) * 2 * Math.PI
                // sin alone has no pull at all upside down (180°), where a digit
                // tumbled by a slosh would stay; past 90° it gets an extra push
                T -= kr * b.I * wf * (Math.sin(da) + 0.6 * Math.sign(da) * Math.max(0, -Math.cos(da)))
                // water resists turning
                T -= 6 * b.I * wf * b.w
                if (b.held) {
                    // carried: the grab point goes straight for the cursor
                    // (no spring, so nothing for the water's knocks to set
                    // ringing), the digit settling gently toward upright
                    const gxw = b.x + ca * b.gx - sa * b.gy
                    const gyw = b.y + sa * b.gx + ca * b.gy
                    const rx = gxw - b.x
                    const ry = gyw - b.y
                    // the cursor smoothed first (pointer events land unevenly
                    // between frames), then approached exactly: two short lags
                    // in series, ≈60 ms in all
                    const ks = 1 - Math.exp(-dt / HOLD_TAU)
                    if (!Number.isFinite(b.hx)) {
                        b.hx = gxw
                        b.hy = gyw
                    }
                    b.hx += (holdX - b.hx) * ks
                    b.hy += (holdY - b.hy) * ks
                    const kf = dt > 0 ? ks / dt : 0
                    const tvx = (b.hx - gxw) * kf
                    const tvy = (b.hy - gyw) * kf
                    b.w = b.w * Math.exp(-10 * dt) - Math.sin(da) * 1.2 * dt
                    b.vx = tvx + b.w * ry
                    b.vy = tvy - b.w * rx
                    b.x += b.vx * dt
                    b.y += b.vy * dt
                    b.a += b.w * dt
                    bodyWalls(b)
                    continue
                }
                b.vx += (Fx / b.m) * dt
                b.vy += (Fy / b.m) * dt
                b.w += (T / b.I) * dt
                b.w = clamp(b.w, -30, 30)
                b.x += b.vx * dt
                b.y += b.vy * dt
                b.a += b.w * dt
                bodyWalls(b)
            }
        }

        const bodyWalls = (b: Body) => {
            if (!tank) return
            const g = b.g
            const ca = Math.cos(b.a)
            const sa = Math.sin(b.a)
            const minX = tank.h
            const maxX = tank.h + Wm
            const minY = tank.h
            const maxY = tank.h + Hm
            if (b.entering && b.y + g.rad < maxY) b.entering = false
            for (let wall = 0; wall < 4; wall++) {
                if (wall === 3 && b.entering) continue
                let best = 0
                let bx = 0
                let by = 0
                for (let k = 0; k < g.n; k++) {
                    if (!g.edge[k]) continue
                    const rx = ca * g.sx[k] - sa * g.sy[k]
                    const ry = sa * g.sx[k] + ca * g.sy[k]
                    const px = b.x + rx
                    const py = b.y + ry
                    const pen = wall === 0 ? minX - px : wall === 1 ? px - maxX : wall === 2 ? minY - py : py - maxY
                    if (pen > best) {
                        best = pen
                        bx = rx
                        by = ry
                    }
                }
                if (best <= 0) continue
                const nx = wall === 0 ? 1 : wall === 1 ? -1 : 0
                const ny = wall === 2 ? 1 : wall === 3 ? -1 : 0
                b.x += nx * best
                b.y += ny * best
                const vx = b.vx - b.w * by
                const vy = b.vy + b.w * bx
                const vn = vx * nx + vy * ny
                if (vn >= 0) continue
                const rn = bx * ny - by * nx
                const kn = 1 / b.m + (rn * rn) / b.I
                const j = (-(1 + REST_E) * vn) / kn
                b.vx += (j * nx) / b.m
                b.vy += (j * ny) / b.m
                b.w += (rn * j) / b.I
                // friction along the wall
                const tx = -ny
                const ty = nx
                const vt = (b.vx - b.w * by) * tx + (b.vy + b.w * bx) * ty
                const rt = bx * ty - by * tx
                const kt = 1 / b.m + (rt * rt) / b.I
                const jt = clamp(-vt / kt, -FRICTION * j, FRICTION * j)
                b.vx += (jt * tx) / b.m
                b.vy += (jt * ty) / b.m
                b.w += (rt * jt) / b.I
            }
        }

        const simulate = (dt: number, holdX: number, holdY: number, damp: number) => {
            if (!tank) return
            const c = live.current.cfg
            const gy = gravity()
            const flip = clamp(num(c.adv.flipRatio, DEFAULT_ADVANCED.flipRatio), 0, 1)
            // device acceleration (phones), as a pull on everything
            const accOn = performance.now() - acc.t < 300
            const shakeK = clamp(num(c.ia.shake, DEFAULT_INTERACTION.shake), 0, 10) / 5
            const ax = accOn ? -acc.x * 0.6 * shakeK : 0
            const ay = accOn ? -acc.y * 0.6 * shakeK : 0
            simulated = true
            tank.integrateParticles(dt, ax, -gy + ay, damp)
            stepBodies(dt, gy, holdX, holdY, ax, ay)
            for (const b of bodies) {
                b.vx *= damp
                b.vy *= damp
                b.w *= damp
            }
            tank.pushParticlesApart(numParticleIters)
            tank.handleParticleCollisions(bodies, pad)
            tank.setObstacles(bodies, pad)
            tank.transferVelocities(true, flip)
            tank.updateParticleDensity()
            tank.solveIncompressibility(simTier > 0 ? 24 : numPressureIters, dt, overRelaxation)
            tank.transferVelocities(false, flip)
        }

        // ------------------------------------------------------ life update
        const stepLife = (dt: number) => {
            if (!tank) return
            const th = tank.h
            // fish swim their depth band, turn at the walls, ride the flow,
            // and look for water if it has left them
            for (const f of fish) {
                tank.flowAt(f.x, f.y, flowOut)
                const wet = flowOut[2]
                f.turn -= dt
                const margin = 0.06 * SIM_S + f.L
                if ((f.dir > 0 && f.x > th + Wm - margin) || (f.dir < 0 && f.x < th + margin) || f.turn < 0) {
                    f.dir = f.x > th + Wm - margin ? -1 : f.x < th + margin ? 1 : -f.dir
                    f.turn = 4 + 7 * ((f.phase * 7.3) % 1)
                    f.yT = th + (1 - (0.7 + 0.2 * ((f.phase * 3.7 + f.x) % 1))) * Hm
                }
                f.face += (f.dir - f.face) * Math.min(1, dt * 3.2)
                f.phase += dt * (5 + 3 * Math.abs(f.face))
                let tvx = f.dir * f.speed * Math.abs(f.face)
                let tvy = (f.yT - f.y) * 0.5 + Math.sin(f.phase * 0.21) * 0.02 * SIM_S
                if (wet < 0.45) {
                    // out of the water: swim down and toward its middle
                    tank.flowAt(f.x, f.y - 0.12 * SIM_S, flowOut)
                    tvy = -0.35 * SIM_S
                    tvx += (th + Wm / 2 - f.x) * 0.2
                } else {
                    tank.flowAt(f.x, f.y + 0.05 * SIM_S, flowOut)
                    if (flowOut[2] < 0.5) tvy = Math.min(tvy, -0.05 * SIM_S)
                    tank.flowAt(f.x, f.y, flowOut)
                    tvx += flowOut[0] * 0.85
                    tvy += flowOut[1] * 0.85
                }
                const k = Math.min(1, dt * 2.5)
                f.vx += (tvx - f.vx) * k
                f.vy += (tvy - f.vy) * k
                f.x = clamp(f.x + f.vx * dt, th + f.L * 0.5, th + Wm - f.L * 0.5)
                const floor = th + (1 - sandTop((f.x - th) / Wm)) * Hm + f.L * 0.35
                f.y = clamp(f.y + f.vy * dt, floor, th + Hm - f.L * 0.3)
            }
            for (const cb of crabs) {
                cb.timer -= dt
                if (cb.timer < 0) {
                    if (cb.walk > 0) {
                        cb.walk = 0
                        cb.timer = 2 + 4 * ((cb.phase * 5.1) % 1)
                    } else {
                        cb.walk = 1
                        cb.dir = cb.x < 0.15 ? 1 : cb.x > 0.85 ? -1 : cb.phase % 2 < 1 ? 1 : -1
                        cb.timer = 0.6 + 1.4 * ((cb.phase * 2.3) % 1)
                    }
                }
                cb.phase += dt * (cb.walk ? 9 : 0.6)
                if (cb.walk) cb.x = clamp(cb.x + cb.dir * dt * 0.035 * (SIM_S / Wm), 0.08, 0.92)
            }
            for (const kp of kelp) {
                // tip bends with the water moving past it, on a spring
                const bx = th + kp.x * Wm
                const by = th + (1 - sandTop(kp.x)) * Hm + kp.H * 0.6
                tank.flowAt(bx, by, flowOut)
                const target = clamp(flowOut[0] * 0.9 * flowOut[2], -1.2, 1.2)
                const om = 4.5
                kp.bendV += (om * om * (target - kp.bend) - 2 * 0.6 * om * kp.bendV) * dt
                kp.bend += kp.bendV * dt
                kp.phase += dt
            }
        }

        // ------------------------------------------------------ geometry
        let partData = new Float32Array(0)
        let decoData = new Float32Array(0)
        const digitData = new Float32Array(MAX_DIGITS * 6 * 5)
        let decoN = 0

        const pushV = (x: number, y: number, u: number, v: number, kind: number, col: V3, p: number) => {
            if (decoN * 9 + 9 > decoData.length) {
                const nd = new Float32Array(Math.max(4096, decoData.length * 2))
                nd.set(decoData)
                decoData = nd
            }
            const o = decoN * 9
            decoData[o] = x
            decoData[o + 1] = y
            decoData[o + 2] = u
            decoData[o + 3] = v
            decoData[o + 4] = kind
            decoData[o + 5] = col[0]
            decoData[o + 6] = col[1]
            decoData[o + 7] = col[2]
            decoData[o + 8] = p
            decoN++
        }
        // a quad from centre, axis vectors
        const quad = (cx: number, cy: number, axx: number, axy: number, ayx: number, ayy: number, kind: number, col: V3, p: number) => {
            const x0 = cx - axx - ayx
            const y0 = cy - axy - ayy
            const x1 = cx + axx - ayx
            const y1 = cy + axy - ayy
            const x2 = cx + axx + ayx
            const y2 = cy + axy + ayy
            const x3 = cx - axx + ayx
            const y3 = cy - axy + ayy
            pushV(x0, y0, -1, -1, kind, col, p)
            pushV(x1, y1, 1, -1, kind, col, p)
            pushV(x2, y2, 1, 1, kind, col, p)
            pushV(x0, y0, -1, -1, kind, col, p)
            pushV(x2, y2, 1, 1, kind, col, p)
            pushV(x3, y3, -1, 1, kind, col, p)
        }
        // a tapered ribbon along points (xs, ys) with half widths ws
        const rib = new Float64Array(64 * 3)
        const ribbon = (n: number, col: V3, aa: number) => {
            for (let i = 0; i < n - 1; i++) {
                const x0 = rib[i * 3]
                const y0 = rib[i * 3 + 1]
                const x1 = rib[(i + 1) * 3]
                const y1 = rib[(i + 1) * 3 + 1]
                const w0 = rib[i * 3 + 2] + aa
                const w1 = rib[(i + 1) * 3 + 2] + aa
                // normals from the neighbouring segments
                const tx0 = i > 0 ? x1 - rib[(i - 1) * 3] : x1 - x0
                const ty0 = i > 0 ? y1 - rib[(i - 1) * 3 + 1] : y1 - y0
                const tx1 = i < n - 2 ? rib[(i + 2) * 3] - x0 : x1 - x0
                const ty1 = i < n - 2 ? rib[(i + 2) * 3 + 1] - y0 : y1 - y0
                const l0 = Math.hypot(tx0, ty0) || 1
                const l1 = Math.hypot(tx1, ty1) || 1
                const nx0 = -ty0 / l0
                const ny0 = tx0 / l0
                const nx1 = -ty1 / l1
                const ny1 = tx1 / l1
                const e0 = w0 > 0 ? (w0 + aa) / w0 : 1
                const e1 = w1 > 0 ? (w1 + aa) / w1 : 1
                const v0 = i / (n - 1)
                const v1 = (i + 1) / (n - 1)
                pushV(x0 - nx0 * w0, y0 - ny0 * w0, -e0, v0, 0, col, 0)
                pushV(x0 + nx0 * w0, y0 + ny0 * w0, e0, v0, 0, col, 0)
                pushV(x1 + nx1 * w1, y1 + ny1 * w1, e1, v1, 0, col, 0)
                pushV(x0 - nx0 * w0, y0 - ny0 * w0, -e0, v0, 0, col, 0)
                pushV(x1 + nx1 * w1, y1 + ny1 * w1, e1, v1, 0, col, 0)
                pushV(x1 - nx1 * w1, y1 - ny1 * w1, -e1, v1, 0, col, 0)
            }
        }
        const leafCol: V3 = [0, 0, 0]
        const stemPts = new Float64Array(64 * 3)
        // a glyph quad's corners, raster px, as two triangles
        const CORNER_X = [0, 1, 1, 0, 1, 0]
        const CORNER_Y = [0, 0, 1, 0, 1, 1]
        const buildDeco = (pxPerM: number) => {
            decoN = 0
            if (!tank) return
            const th = tank.h
            const aa = 0.8 / pxPerM
            // kelp: a stem, leaves alternating up it
            for (const kp of kelp) {
                const bx = th + kp.x * Wm
                const by = th + (1 - sandTop(kp.x)) * Hm - 0.004 * SIM_S
                const N = 14
                const sway = 0.07 * Math.sin(kp.phase * 0.55 + kp.seed * 6) + 0.035 * Math.sin(kp.phase * 1.27 + kp.seed * 11)
                let x = bx
                let y = by
                let ang = (kp.seed - 0.5) * 0.25
                const seg = kp.H / N
                const pts = stemPts
                for (let i = 0; i <= N; i++) {
                    const t = i / N
                    rib[i * 3] = x
                    rib[i * 3 + 1] = y
                    rib[i * 3 + 2] = (0.0042 - 0.0024 * t) * SIM_S
                    pts[i * 3] = x
                    pts[i * 3 + 1] = y
                    pts[i * 3 + 2] = ang
                    ang += (sway + kp.bend * 0.55) * (0.6 + 1.6 * t) / N + Math.sin(kp.phase * 0.8 + t * 5 + kp.seed * 9) * 0.012
                    x += Math.sin(ang) * seg
                    y += Math.cos(ang) * seg
                }
                ribbon(N + 1, kp.col, aa)
                // leaves
                for (let i = 3; i < N; i += 1) {
                    if (i % 3 === 2) continue
                    const side = i % 2 === 0 ? 1 : -1
                    const px0 = pts[i * 3]
                    const py0 = pts[i * 3 + 1]
                    const a0 = pts[i * 3 + 2]
                    const t = i / N
                    const L = (0.034 + 0.02 * Math.sin(t * Math.PI) - 0.01 * t) * SIM_S * (0.7 + 0.5 * kp.seed)
                    let la = a0 + side * (0.95 - 0.45 * t) + Math.sin(kp.phase * 1.1 + i) * 0.06
                    let lx = px0
                    let ly = py0
                    const M = 5
                    for (let j = 0; j <= M; j++) {
                        const s = j / M
                        rib[j * 3] = lx
                        rib[j * 3 + 1] = ly
                        rib[j * 3 + 2] = Math.pow(Math.sin(Math.PI * Math.min(0.97, s * 0.9 + 0.08)), 0.8) * 0.0075 * SIM_S * (0.8 + 0.4 * kp.seed)
                        la -= side * 0.13
                        lx += Math.sin(la) * (L / M)
                        ly += Math.cos(la) * (L / M)
                    }
                    leafCol[0] = kp.col[0] * 1.08
                    leafCol[1] = kp.col[1] * 1.08
                    leafCol[2] = kp.col[2] * 1.05
                    ribbon(M + 1, leafCol, aa)
                }
            }
            // crabs on the sand
            for (const cb of crabs) {
                const s = cb.size
                const cx = th + cb.x * Wm
                const cy = th + (1 - sandTop(cb.x)) * Hm + s * 0.3 + (cb.walk ? Math.abs(Math.sin(cb.phase)) * s * 0.03 : 0)
                quad(cx, cy, s * 0.5, 0, 0, s * 0.35, 2, cb.col, cb.phase)
            }
            // fish
            for (const f of fish) {
                const ang = clamp(Math.atan2(f.vy, Math.abs(f.vx) + 0.05), -0.4, 0.4)
                const ca = Math.cos(ang)
                const sa = Math.sin(ang)
                const fx = f.face
                const hl = f.L * 0.5
                const hh = f.L * 0.31
                // the x axis points where the nose does; |face| < 1 mid-turn
                const sx = fx >= 0 ? Math.max(0.15, fx) : Math.min(-0.15, fx)
                quad(f.x, f.y, ca * hl * sx, sa * hl * Math.abs(sx), -sa * hh * Math.sign(sx), ca * hh, 1, f.col, Math.sin(f.phase))
            }
        }

        // how far the swell lifts a floating digit (metres)
        const bobOf = (b: Body) => (b.held || !tank ? 0 : swellAt((b.qx - tank.h) / Wm) * Hm * clamp(b.wetFrac * 3, 0, 1))
        const buildDigits = () => {
            let k = 0
            if (!glyphSet) return 0
            const aw = glyphSet.aw
            const ah = glyphSet.ah
            for (const b of bodies) {
                const g = b.g
                if (g.empty || !b.released) continue
                const ca = Math.cos(b.qa)
                const sa = Math.sin(b.qa)
                const bob = bobOf(b)
                for (let q = 0; q < 6; q++) {
                    const rx = CORNER_X[q] * g.w
                    const ry = CORNER_Y[q] * g.h
                    const lx = (rx - g.cx) / g.pxm
                    const ly = -(ry - g.cy) / g.pxm
                    digitData[k++] = b.qx + ca * lx - sa * ly
                    digitData[k++] = b.qy + bob + sa * lx + ca * ly
                    digitData[k++] = (g.ax + rx) / aw
                    digitData[k++] = ry / ah
                    digitData[k++] = clamp((ry - SPREAD) / Math.max(1, g.h - 2 * SPREAD), 0, 1)
                }
            }
            return k / 5
        }

        // ------------------------------------------------------ passes
        // The frame's render settings, filled in each frame (no allocation).
        const rp = {
            pw: 1, ph: 1, dw: 1, dh: 1, duvX: 1, duvY: 1, scale: 1, thr: 0.32, dK: 1, edgeX: 0, edgeY: 0, level0: 0.62,
            mx: 0, my: 0, mz: 1, mw: 1, filling: false, beamK: 0, apexX: 0, apexY: 0, cosL: 1, sinL: 0, simT: 0, scTop: 1, rimW: 1,
            swA: 0, swK1: 0, swK2: 0,
        }
        let waterTop = 1e3
        const swellAt = (xf: number) =>
            rp.swA * (Math.sin(xf * rp.swK1 - rp.simT * SWELL_W1) + 0.45 * Math.sin(xf * rp.swK2 + rp.simT * SWELL_W2 + 1.3))
        const bindDens = (pr: Prog) => {
            const g = gl!
            g.activeTexture(g.TEXTURE0)
            g.bindTexture(g.TEXTURE_2D, dt_.texA)
            ui(pr.u.uDens, 0)
            u2(pr.u.uEdge, rp.edgeX, rp.edgeY)
            u2(pr.u.uDUV, rp.duvX, rp.duvY)
            u4(pr.u.uSwell, rp.swA, rp.swK1, rp.swK2, rp.simT)
            u2(pr.u.uRes, rp.pw, rp.ph)
            u1(pr.u.uDK, rp.dK)
        }
        // the water body, the light in it and the sand — only over the rows
        // the water reaches
        const drawBack = () => {
            const g = gl!
            g.enable(g.BLEND)
            g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
            g.enable(g.SCISSOR_TEST)
            g.scissor(0, 0, rp.pw, Math.max(1, rp.scTop))
            const Pw = P.water!
            g.useProgram(Pw.p)
            bindDens(Pw)
            u1(Pw.u.uTh, rp.thr)
            u1(Pw.u.uAlpha, 0.96)
            u4(Pw.u.uBeam, rp.apexX, rp.apexY, rp.cosL, rp.sinL)
            u4(Pw.u.uBeamK, rp.beamK, (BEAM_SIGMA * Math.PI) / 180, rp.simT, 1)
            u3(Pw.u.uTop, top[0], top[1], top[2])
            u1(Pw.u.uLevel, rp.level0)
            g.bindVertexArray(vaoTri)
            g.drawArrays(g.TRIANGLES, 0, 3)
            g.disable(g.SCISSOR_TEST)
        }
        // kelp, crabs, fish
        const drawDeco = (pxPerM: number) => {
            const g = gl!
            buildDeco(pxPerM * rp.scale)
            if (decoN === 0) return
            const Pd = P.deco!
            g.useProgram(Pd.p)
            u4(Pd.u.uMap, rp.mx, rp.my, rp.mz, rp.mw)
            bindDens(Pd)
            u1(Pd.u.uTh, rp.thr)
            u3(Pd.u.uTop, top[0], top[1], top[2])
            u1(Pd.u.uLevel, rp.level0)
            g.bindBuffer(g.ARRAY_BUFFER, bufDeco)
            g.bufferData(g.ARRAY_BUFFER, decoData, g.DYNAMIC_DRAW, 0, decoN * 9)
            g.bindVertexArray(vaoDeco)
            g.drawArrays(g.TRIANGLES, 0, decoN)
        }
        // the rim (under the digits: each covers its own outline, and its tint
        // boundary carries the waterline across it), the digits, the spray
        const drawFront = () => {
            const g = gl!
            g.enable(g.BLEND)
            g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
            {
                g.enable(g.SCISSOR_TEST)
                g.scissor(0, 0, rp.pw, Math.max(1, rp.scTop))
                const Pr = P.rim!
                g.useProgram(Pr.p)
                bindDens(Pr)
                u2(Pr.u.uTexel, 1 / rp.dw, 1 / rp.dh)
                u1(Pr.u.uTh, rp.thr)
                u1(Pr.u.uW, rp.rimW)
                u1(Pr.u.uRatio, rp.pw / rp.dw)
                u1(Pr.u.uDpr, rp.scale)
                g.bindVertexArray(vaoTri)
                g.drawArrays(g.TRIANGLES, 0, 3)
                g.disable(g.SCISSOR_TEST)
            }
            if (glyphSet) {
                if (atlasKey !== glyphSet.key) {
                    atlasKey = glyphSet.key
                    if (!atlasTex) atlasTex = g.createTexture()
                    g.bindTexture(g.TEXTURE_2D, atlasTex)
                    g.pixelStorei(g.UNPACK_ALIGNMENT, 1)
                    g.texImage2D(g.TEXTURE_2D, 0, g.R8, glyphSet.aw, glyphSet.ah, 0, g.RED, g.UNSIGNED_BYTE, glyphSet.atlas)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, g.LINEAR)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE)
                    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE)
                }
                const nv = buildDigits()
                if (nv > 0) {
                    const Pg = P.digit!
                    g.useProgram(Pg.p)
                    g.activeTexture(g.TEXTURE1)
                    g.bindTexture(g.TEXTURE_2D, atlasTex)
                    u4(Pg.u.uMap, rp.mx, rp.my, rp.mz, rp.mw)
                    ui(Pg.u.uAtlas, 1)
                    bindDens(Pg)
                    u1(Pg.u.uTh, rp.thr)
                    u3(Pg.u.uTop, top[0], top[1], top[2])
                    u1(Pg.u.uLevel, rp.level0)
                    g.bindBuffer(g.ARRAY_BUFFER, bufDigit)
                    g.bufferData(g.ARRAY_BUFFER, digitData, g.DYNAMIC_DRAW, 0, nv * 5)
                    g.bindVertexArray(vaoDigit)
                    g.drawArrays(g.TRIANGLES, 0, nv)
                }
            }
            if (!rp.filling && partCount > 0) {
                const Ps = P.spray!
                g.useProgram(Ps.p)
                u4(Ps.u.uMap, rp.mx, rp.my, rp.mz, rp.mw)
                u1(Ps.u.uPt, Math.max(1.5, 2.4 * rp.scale))
                g.bindVertexArray(vaoPart)
                g.drawArrays(g.POINTS, 0, partCount)
            }
        }
        const blit = (L: Layer) => {
            const g = gl!
            const Pb = P.blit!
            g.useProgram(Pb.p)
            g.activeTexture(g.TEXTURE2)
            g.bindTexture(g.TEXTURE_2D, L.tex)
            ui(Pb.u.uTex, 2)
            g.bindVertexArray(vaoTri)
            g.drawArrays(g.TRIANGLES, 0, 3)
        }

        // ------------------------------------------------------ frame
        const frame = (now: number): boolean => {
            const g = gl
            if (!g || g.isContextLost() || !P.water) return false
            const c = live.current.cfg
            const rawDt = last ? Math.min(0.1, (now - last) / 1000) : 1 / 60
            frameDt = rawDt
            last = now
            const rate = clamp(num(c.speed, DEFAULTS.speed), 0, 10) / 5
            const dt = reduced ? 0 : rawDt

            // ---- size and the world
            if (sizeDirty) {
                sizeDirty = false
                const nS = Math.min(H, W / REF_ASPECT)
                S = nS
                Wm = (SIM_S * W) / S
                Hm = (SIM_S * H) / S
                sceneVer++
            }
            ensureTank()
            if (!fontAsked) {
                fontAsked = true
                loadFont()
            }
            if (!started) {
                started = true
                const animate = !!c.en.animate && !reduced
                clock = animate ? -clamp(num(c.en.delay, 0), 0, 10) : 1e3
                entranceDone = !animate
            }
            ensureGlyphs(clock)
            ensureLife()
            if (!tank) return false
            const th = tank.h
            const pxPerM = S / SIM_S // CSS px per metre

            // ---- the frame's place on screen: rect at most once per frame,
            // only when something may have moved it
            if (view.rectDirty || view.shownDirty || ptr.moved || drawn % 30 === 0) {
                const r = root.getBoundingClientRect()
                view.left = r.left
                view.top = r.top
                view.shown = W > 0 ? r.width / W : 1
                view.rectDirty = false
                view.shownDirty = false
                if (r.width > 0 && r.height > 0 && ptr.id !== -1) {
                    // frame px → the tank's own px, undoing Placement's
                    // offset, lean and turn (the stage's CSS transform)
                    const sh = r.width / W
                    const p = c.pl
                    let X = (ptr.cx - r.left) / sh - W / 2 - (clamp(num(p.x, 0), -50, 50) / 100) * W
                    let Y = (ptr.cy - r.top) / sh - H / 2 - (clamp(num(p.y, 0), -50, 50) / 100) * H
                    const t = (clamp(num(p.tilt, 0), -80, 80) * Math.PI) / 180
                    if (t !== 0) {
                        const Pp = 3 * S
                        const yy = (Y * Pp) / (Pp * Math.cos(t) + Y * Math.sin(t))
                        X = (X * (Pp - yy * Math.sin(t))) / Pp
                        Y = yy
                    }
                    const a = (num(p.angle, 0) * Math.PI) / 180
                    const lx = X * Math.cos(a) + Y * Math.sin(a)
                    const ly = -X * Math.sin(a) + Y * Math.cos(a)
                    ptr.x = th + ((lx + W / 2) / W) * Wm
                    ptr.y = th + (1 - (ly + H / 2) / H) * Hm
                }
            }

            // ---- window motion → the water's frame accelerates
            const shakeK = clamp(num(c.ia.shake, DEFAULT_INTERACTION.shake), 0, 10) / 5
            let sx = window.screenX
            let sy = window.screenY
            if (c.ia.scroll) {
                sx += view.left
                sy += view.top
            }
            let impX = 0
            let impY = 0
            if (Number.isFinite(mo.x) && rawDt > 0 && !reduced) {
                const ddx = sx - mo.x
                const ddy = sy - mo.y
                // a jump of a large share of the screen is a reset, not a throw
                if (Math.abs(ddx) + Math.abs(ddy) < 0.4 * (window.screen?.width || 2000)) {
                    const vx = ddx / rawDt
                    const vy = ddy / rawDt
                    const k = 1 - Math.exp(-rawDt / 0.03)
                    const nfx = mo.fx + (vx - mo.fx) * k
                    const nfy = mo.fy + (vy - mo.fy) * k
                    // into the tank's own frame (Placement may have turned it)
                    const a = (num(c.pl.angle, 0) * Math.PI) / 180
                    const dvx = nfx - mo.fx
                    const dvy = nfy - mo.fy
                    impX = -(dvx * Math.cos(a) + dvy * Math.sin(a)) / pxPerM
                    impY = (-dvx * Math.sin(a) + dvy * Math.cos(a)) / pxPerM
                    mo.fx = nfx
                    mo.fy = nfy
                } else {
                    mo.fx = 0
                    mo.fy = 0
                }
                if (ddx !== 0 || ddy !== 0) disturb()
            }
            const motionLive = Math.abs(mo.fx) + Math.abs(mo.fy) > 2
            if (!motionLive) {
                mo.fx *= 0.5
                mo.fy *= 0.5
            }
            mo.x = sx
            mo.y = sy

            // ---- pointer: grab a digit, or stir
            if (ptr.down) {
                ptr.down = false
                let hit = -1
                if (c.ia.grab) {
                    const margin = Math.max(0.05 * SIM_S * 0.3, 14 / pxPerM)
                    let bestD = margin
                    for (let i = 0; i < bodies.length; i++) {
                        const b = bodies[i]
                        if (!b.released || b.g.empty) continue
                        const dx = ptr.x - b.x
                        const dy = ptr.y - b.y
                        if (dx * dx + dy * dy > (b.g.rad + margin) ** 2) continue
                        const ca = Math.cos(b.a)
                        const sa = Math.sin(b.a)
                        const lx = ca * dx + sa * dy
                        const ly = -sa * dx + ca * dy
                        const d = sdfAt(b.g, b.g.cx + lx * b.g.pxm, b.g.cy - ly * b.g.pxm) / b.g.pxm
                        if (d < bestD) {
                            bestD = d
                            hit = i
                        }
                    }
                }
                if (hit >= 0) {
                    const b = bodies[hit]
                    const dx = ptr.x - b.x
                    const dy = ptr.y - b.y
                    const ca = Math.cos(b.a)
                    const sa = Math.sin(b.a)
                    b.gx = ca * dx + sa * dy
                    b.gy = -sa * dx + ca * dy
                    b.held = true
                    ptr.mode = 1
                    ptr.body = hit
                    root.style.cursor = "grabbing"
                } else if (c.ia.stir) {
                    ptr.mode = 2
                    pad.on = true
                    pad.x = ptr.x
                    pad.y = ptr.y
                    pad.vx = 0
                    pad.vy = 0
                } else {
                    end()
                }
                ptr.px = ptr.x
                ptr.py = ptr.y
                disturb()
            }
            if (ptr.mode !== 0 && dt > 0) {
                const k = 1 - Math.exp(-dt / 0.03)
                ptr.vx += ((ptr.x - ptr.px) / dt - ptr.vx) * k
                ptr.vy += ((ptr.y - ptr.py) / dt - ptr.vy) * k
                ptr.px = ptr.x
                ptr.py = ptr.y
                disturb()
                if (ptr.mode === 2) {
                    pad.x = clamp(ptr.x, th, th + Wm)
                    pad.y = clamp(ptr.y, th, th + Hm)
                    const sp = Math.hypot(ptr.vx, ptr.vy)
                    const cap = sp > 5 ? 5 / sp : 1
                    pad.vx = ptr.vx * cap
                    pad.vy = ptr.vy * cap
                }
            }
            ptr.moved = false

            // ---- entrance clock
            const prevClock = clock
            clock += dt
            if (!entranceDone && clock >= FILL_TIME + 2) entranceDone = true
            for (const b of bodies)
                if (!b.released && clock >= b.releaseAt) {
                    b.released = true
                    disturb()
                }
            const fillT = clamp(clock / FILL_TIME, 0, 1)
            const rise = (1 - (1 - Math.pow(1 - fillT, 3))) * (level() * Hm + 0.06 * Hm)
            const filling = fillT < 1
            if (filling || prevClock < FILL_TIME) densDirty = true

            // ---- simulate (equal substeps that fill the frame)
            const simDt = Math.min(dt * rate, MAX_SUBSTEPS * STEP_MAX)
            if (simDt > 0 && simAwake) {
                let hasBodiesFlying = false
                for (const b of bodies) if (b.released && b.entering) hasBodiesFlying = true
                if (impX !== 0 || impY !== 0) {
                    const ix = impX * shakeK
                    const iy = impY * shakeK
                    if (!filling) tank.addVel(ix, iy)
                    for (const b of bodies)
                        if (b.released && !b.held) {
                            b.vx += ix
                            b.vy += iy
                        }
                }
                const n = Math.max(1, Math.ceil(simDt / STEP_MAX - 1e-6))
                const h = simDt / n
                const k = DAMP + (DAMP_QUIET - DAMP) * clamp((quietFor - QUIET_T0) / (QUIET_T1 - QUIET_T0), 0, 1)
                const damp = Math.exp(-k * h)
                for (let i = 0; i < n; i++) {
                    if (filling) {
                        // the water is still rising into place: only the
                        // digits fall
                        stepBodies(h, gravity(), ptr.x, ptr.y)
                    } else {
                        const t0 = performance.now()
                        simulate(h, ptr.x, ptr.y, damp)
                        const ms = performance.now() - t0
                        costEma = costN++ < 10 ? ms : costEma + (ms - costEma) * 0.05
                    }
                }
                // too slow for this device: lighten the solver a step at a
                // time (JIT warm-up excused for the first 40 steps)
                if (costN > 40) {
                    const budget = simTier === 0 ? 5 : 7
                    slowSteps = costEma > budget ? slowSteps + n : 0
                    if (slowSteps > 45 && simScale > 0.3) {
                        slowSteps = 0
                        costN = 0
                        if (simTier === 0) simTier = 1
                        else {
                            simScale *= 0.65
                            const shift = tank.thin(0.65)
                            for (const b of bodies) {
                                b.x += shift
                                b.y += shift
                            }
                            for (const f of fish) {
                                f.x += shift
                                f.y += shift
                                f.yT += shift
                            }
                        }
                    }
                }
                if (!filling) {
                    tank.measure()
                    const el = tank.snapT >= 0 ? simT - tank.snapT : 0
                    tank.track(simT)
                    // the digits, by the same quarter-second displacement
                    if (el >= 0.25 || tank.snapT === simT)
                        for (const b of bodies) {
                            if (el >= 0.25) b.drift = (Math.hypot(b.x - b.px, b.y - b.py) + 0.2 * Math.abs(b.a - b.pa)) / el
                            b.px = b.x
                            b.py = b.y
                            b.pa = b.a
                        }
                }
                densDirty = true
                // sleep once the water and the digits are still
                let bodyMove = 0
                for (const b of bodies) bodyMove = Math.max(bodyMove, b.held ? 1 : b.drift, b.released ? 0 : 1)
                const still = !filling && tank.motion < 0.05 && bodyMove < 0.05 && ptr.mode === 0 && !motionLive && !hasBodiesFlying
                calmFor = still ? calmFor + rawDt : 0
                quietFor += rawDt
                if (calmFor > 1.5) simAwake = false
            }
            simT += dt * rate
            // a still frame still needs to know how wet each digit is
            if (reduced) stepBodies(0, gravity(), ptr.x, ptr.y)

            // ---- the digits' drawn pose
            {
                const k = 1 - Math.exp(-rawDt / 0.045)
                for (const b of bodies) {
                    if (!Number.isFinite(b.qx) || b.held || reduced) {
                        b.qx = b.x
                        b.qy = b.y
                        b.qa = b.a
                        continue
                    }
                    b.qx += (b.x - b.qx) * k
                    b.qy += (b.y - b.qy) * k
                    let d = b.a - b.qa
                    d -= Math.round(d / (2 * Math.PI)) * 2 * Math.PI
                    b.qa += d * k
                }
            }

            // ---- life
            if (dt > 0 && rate > 0) stepLife(dt * rate)
            const swellMoves = clamp(num(c.adv.swell, DEFAULT_ADVANCED.swell), 0, 300) > 0
            const lifeMoves = rate > 0 && !reduced && (fish.length > 0 || crabs.length > 0 || kelp.length > 0 || swellMoves)

            // ------------------------------------------------ resolution
            const dpr = Math.min(MAX_DPR, window.devicePixelRatio || 1)
            let scale = Math.min(MAX_DPR, dpr * clamp(view.shown, 1, 2)) * quality
            scale = Math.max(Math.min(1, dpr), Math.min(scale, Math.sqrt(PIXEL_CAP / Math.max(1, W * H))))
            const pw = Math.max(1, Math.round(W * scale))
            const ph = Math.max(1, Math.round(H * scale))
            const animating = !reduced && (simAwake || filling || lifeMoves || !entranceDone)
            // a settled (or reduced-motion) frame redraws only for a change
            if (!animating && c === lastCfg && pw === lastPw && ph === lastPh && !densDirty) return false
            if (c !== lastCfg || pw !== lastPw || ph !== lastPh) sceneVer++
            lastCfg = c
            lastPw = pw
            lastPh = ph
            if (canvas.width !== pw || canvas.height !== ph) {
                canvas.width = pw
                canvas.height = ph
            }
            updateColors()

            // density target
            let dk = DENS_K
            const kernM = KERN * tank.dx
            if (2 * kernM * pxPerM * dk > maxPoint) dk = maxPoint / (2 * kernM * pxPerM)
            const dw = Math.max(8, Math.round(W * dk))
            const dh = Math.max(8, Math.round(H * dk))
            sizeDensity(g, dw, dh)

            rp.pw = pw
            rp.ph = ph
            rp.dw = dw
            rp.dh = dh
            rp.duvX = dw / dt_.w
            rp.duvY = dh / dt_.h
            rp.scale = scale
            rp.thr = clamp(num(c.adv.surface, DEFAULT_ADVANCED.surface), 0.1, 0.9)
            rp.dK = dt_.float ? 1 : 2
            rp.edgeX = (kernM * 1.05) / Wm
            rp.edgeY = (kernM * 1.05) / Hm
            rp.level0 = 1 - level()
            rp.mx = th
            rp.my = th
            rp.mz = 2 / Wm
            rp.mw = 2 / Hm
            rp.filling = filling

            // ---- 1. density
            if (densDirty) {
                densDirty = false
                sceneVer++
                const nP = tank.n
                let nG = 0
                for (const b of bodies) if (b.released) nG += b.g.n + b.g.cn
                const need = (nP + nG) * 3
                if (partData.length < need) partData = new Float32Array(Math.ceil(need * 1.25))
                const pos = tank.pos
                const dens = tank.dens
                const ny = tank.ny
                const inv = tank.inv
                const owner = tank.owner
                const lone = tank.particleRestDensity * 0.3
                const sprayOk = !filling && tank.stepped
                let top = 0
                for (let i = 0; i < nP; i++) {
                    const x = pos[2 * i]
                    const y = pos[2 * i + 1]
                    if (y > top) top = y
                    partData[i * 3] = x
                    partData[i * 3 + 1] = y
                    let spray = false
                    if (sprayOk) {
                        const cell = Math.floor(x * inv) * ny + Math.floor(y * inv)
                        // a drop in flight: alone, moving, and clear of the walls
                        // and of any body (particles resting there read thin too)
                        const vx = tank.vel[2 * i]
                        const vy = tank.vel[2 * i + 1]
                        spray =
                            dens[cell] < lone &&
                            dens[cell - ny] < lone &&
                            dens[cell + ny] < lone &&
                            dens[cell - 1] < lone &&
                            dens[cell + 1] < lone &&
                            vx * vx + vy * vy > 1.4 &&
                            x > th * 3 &&
                            x < th + Wm - 2 * th &&
                            y > th * 3 &&
                            y < th + Hm - 2 * th &&
                            owner[cell] < 0 &&
                            owner[cell - ny] < 0 &&
                            owner[cell + ny] < 0 &&
                            owner[cell - 1] < 0 &&
                            owner[cell + 1] < 0
                    }
                    partData[i * 3 + 2] = spray ? -1 : 1
                }
                // the rows that can hold water (or its rim), for scissoring
                waterTop = top - rise + kernM
                let k = nP * 3
                let ghosts = 0
                for (const b of bodies) {
                    if (!b.released) continue
                    const gg = b.g
                    const ca = Math.cos(b.qa)
                    const sa = Math.sin(b.qa)
                    const bx = Number.isFinite(b.qx) ? b.qx : b.x
                    const by = Number.isFinite(b.qx) ? b.qy : b.y
                    for (let i = 0; i < gg.n; i++) {
                        const w = b.wet[i]
                        if (w < 0.02) continue
                        partData[k++] = bx + ca * gg.sx[i] - sa * gg.sy[i]
                        partData[k++] = by + sa * gg.sx[i] + ca * gg.sy[i]
                        partData[k++] = clamp((w - 0.25) * 2, 0, 1)
                        ghosts++
                    }
                    for (let i = 0; i < gg.cn; i++) {
                        const w = b.cwet[i]
                        if (w < 0.02) continue
                        partData[k++] = bx + ca * gg.csx[i] - sa * gg.csy[i]
                        partData[k++] = by + sa * gg.csx[i] + ca * gg.csy[i]
                        partData[k++] = clamp((w - 0.25) * 2, 0, 1)
                        ghosts++
                    }
                }
                g.bindBuffer(g.ARRAY_BUFFER, bufPart)
                g.bufferData(g.ARRAY_BUFFER, partData, g.DYNAMIC_DRAW, 0, (nP + ghosts) * 3)
                partCount = nP
                ghostCount = ghosts
                g.bindFramebuffer(g.FRAMEBUFFER, dt_.fbo)
                g.viewport(0, 0, dt_.w, dt_.h)
                g.clearColor(0, 0, 0, 0)
                g.clear(g.COLOR_BUFFER_BIT)
                g.viewport(0, 0, dw, dh)
                g.enable(g.BLEND)
                g.blendFunc(g.ONE, g.ONE)
                const Pp = P.splat!
                g.useProgram(Pp.p)
                u4(Pp.u.uMap, rp.mx, rp.my, rp.mz, rp.mw)
                const bulk = (Math.PI * kernM * kernM) / (4 * tank.dx * tank.dy)
                u1(Pp.u.uK, 1 / (bulk * rp.dK))
                u1(Pp.u.uPt, 2 * kernM * (dw / Wm))
                g.bindVertexArray(vaoPart)
                u1(Pp.u.uRise, rise)
                g.drawArrays(g.POINTS, 0, partCount)
                if (ghostCount > 0) {
                    u1(Pp.u.uRise, 0)
                    g.drawArrays(g.POINTS, partCount, ghostCount)
                }
                // blur across, then down, back into the field
                g.disable(g.BLEND)
                const Pb = P.blur!
                g.useProgram(Pb.p)
                g.activeTexture(g.TEXTURE0)
                ui(Pb.u.uSrc, 0)
                g.uniform2i(Pb.u.uMax, dw - 1, dh - 1)
                g.bindVertexArray(vaoTri)
                g.bindFramebuffer(g.FRAMEBUFFER, dt_.fbo2)
                g.bindTexture(g.TEXTURE_2D, dt_.tex)
                g.uniform2i(Pb.u.uDir, 1, 0)
                g.drawArrays(g.TRIANGLES, 0, 3)
                g.bindFramebuffer(g.FRAMEBUFFER, dt_.fbo)
                g.bindTexture(g.TEXTURE_2D, dt_.tex2)
                g.uniform2i(Pb.u.uDir, 0, 1)
                g.drawArrays(g.TRIANGLES, 0, 3)
                // fold it into the field the passes draw from. Each solver
                // step drops every particle ≈0.4 px under gravity and the
                // pressure solve and the spacing pass lift it back, so the
                // surface carries a fine per-step flicker; its waves move far
                // slower. A ≈30 ms fold keeps the waves and loses the flicker.
                // A fresh field (first frame, resize, refill, the entrance's
                // rise) is copied straight in, so nothing trails.
                const Pc = P.blit!
                g.useProgram(Pc.p)
                g.bindFramebuffer(g.FRAMEBUFFER, dt_.fboA)
                g.bindTexture(g.TEXTURE_2D, dt_.tex)
                ui(Pc.u.uTex, 0)
                const fold = dt_.fresh || filling || reduced ? 1 : 1 - Math.exp(-Math.max(rawDt, 1 / 240) / SURF_TAU)
                dt_.fresh = false
                if (fold < 1) {
                    g.enable(g.BLEND)
                    g.blendColor(0, 0, 0, fold)
                    g.blendFunc(g.CONSTANT_ALPHA, g.ONE_MINUS_CONSTANT_ALPHA)
                }
                g.drawArrays(g.TRIANGLES, 0, 3)
                g.disable(g.BLEND)
                g.bindFramebuffer(g.FRAMEBUFFER, null)
            }

            // ---- 2. the light, which only moves while the shaft fades in
            const beamOn = clamp((clock - BEAM_T0) / (BEAM_T1 - BEAM_T0), 0, 1)
            const lean = (clamp(num(c.adv.beamAngle, DEFAULT_ADVANCED.beamAngle), -80, 80) * Math.PI) / 180
            rp.beamK = (clamp(num(c.adv.beam, 100), 0, 300) / 100) * beamOn
            rp.apexX = ((W - REF_ASPECT * S) / 2 + BEAM_AX * S) * scale
            rp.apexY = ((H - S) / 2 + BEAM_AY * S) * scale
            rp.cosL = Math.cos(lean)
            rp.sinL = Math.sin(lean)
            rp.simT = simT
            const swellK = reduced ? 0 : clamp(num(c.adv.swell, DEFAULT_ADVANCED.swell), 0, 300) / 100
            rp.swA = (SWELL_A * swellK * S) / H
            rp.swK1 = (2 * Math.PI * W) / (SWELL_L1 * S)
            rp.swK2 = (2 * Math.PI * W) / (SWELL_L2 * S)
            // rows (device px from the bottom) the water and its rim can reach
            rp.scTop = Math.min(ph, Math.ceil(((waterTop - th) * pxPerM + rp.swA * 1.5 * H) * scale) + 4)
            rp.rimW = (clamp(num(c.adv.rimWidth, DEFAULT_ADVANCED.rimWidth), 0, 6) * scale) / 2

            // ---- 3. onto the canvas. Still water (and the digits on it) is
            // drawn once into two cached layers; a frame is then two copies
            // and the fish, kelp and crabs between them.
            // (a moving swell redraws the water every frame)
            const still = !simAwake && !filling && entranceDone && !reduced && rp.swA === 0
            idleRate = !simAwake && !filling && entranceDone && ptr.mode === 0
            if (still) {
                sizeLayer(g, layers[0], pw, ph)
                sizeLayer(g, layers[1], pw, ph)
                if (layerVer !== sceneVer) {
                    layerVer = sceneVer
                    g.bindFramebuffer(g.FRAMEBUFFER, layers[0].fbo)
                    g.viewport(0, 0, pw, ph)
                    g.clearColor(0, 0, 0, 0)
                    g.clear(g.COLOR_BUFFER_BIT)
                    drawBack()
                    g.bindFramebuffer(g.FRAMEBUFFER, layers[1].fbo)
                    g.clear(g.COLOR_BUFFER_BIT)
                    drawFront()
                    g.bindFramebuffer(g.FRAMEBUFFER, null)
                }
                g.viewport(0, 0, pw, ph)
                g.clearColor(0, 0, 0, 0)
                g.clear(g.COLOR_BUFFER_BIT)
                g.enable(g.BLEND)
                g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA)
                blit(layers[0])
                drawDeco(pxPerM)
                blit(layers[1])
            } else {
                layerVer = -1
                g.viewport(0, 0, pw, ph)
                g.clearColor(0, 0, 0, 0)
                g.clear(g.COLOR_BUFFER_BIT)
                drawBack()
                drawDeco(pxPerM)
                drawFront()
            }
            g.bindVertexArray(null)
            drawn++

            // ---- DOM: the shaft fades in; the digits' hit areas follow them
            if (beamEl) {
                const o = beamOn.toFixed(3)
                if (beamEl.style.opacity !== o) beamEl.style.opacity = o
            }
            if (handleBox) {
                const kids = handleBox.children
                for (let i = 0; i < kids.length && i < MAX_DIGITS; i++) {
                    const el = kids[i] as HTMLElement
                    const b = bodies[i]
                    const hc = i * 5
                    if (!b || !b.released || b.g.empty || !c.ia.grab) {
                        if (handleCache[hc] !== -1) {
                            handleCache[hc] = -1
                            el.style.display = "none"
                        }
                        continue
                    }
                    const gg = b.g
                    const ca = Math.cos(b.qa)
                    const sa = Math.sin(b.qa)
                    const lx = (gg.w / 2 - gg.cx) / gg.pxm
                    const ly = -(gg.h / 2 - gg.cy) / gg.pxm
                    const wpx = ((gg.w - 2 * SPREAD) / gg.pxm) * pxPerM
                    const hpx = ((gg.h - 2 * SPREAD) / gg.pxm) * pxPerM
                    const tx = (b.qx + ca * lx - sa * ly - th) * pxPerM - wpx / 2
                    const ty = H - (b.qy + bobOf(b) + sa * lx + ca * ly - th) * pxPerM - hpx / 2
                    // write only when it has moved
                    if (
                        handleCache[hc] === -1 ||
                        Math.abs(handleCache[hc + 1] - tx) > 0.1 ||
                        Math.abs(handleCache[hc + 2] - ty) > 0.1 ||
                        Math.abs(handleCache[hc + 3] - b.qa) > 0.002 ||
                        Math.abs(handleCache[hc + 4] - wpx) > 0.1
                    ) {
                        if (handleCache[hc] === -1) el.style.display = "block"
                        handleCache[hc] = 1
                        handleCache[hc + 1] = tx
                        handleCache[hc + 2] = ty
                        handleCache[hc + 3] = b.qa
                        handleCache[hc + 4] = wpx
                        el.style.transform = `translate(${tx.toFixed(1)}px, ${ty.toFixed(1)}px) rotate(${(-b.qa).toFixed(4)}rad)`
                        el.style.width = `${wpx.toFixed(1)}px`
                        el.style.height = `${hpx.toFixed(1)}px`
                    }
                }
            }

            // ------------------------------------------------ quality ladder
            if (animating) {
                lates[lateN % lates.length] = (rawDt * 1000) / (16.7 * divisor)
                lateN++
                if (lateN > 30) {
                    const med = median(lates, lateN)
                    if (med > 1.55) {
                        slow++
                        fast = 0
                        if (slow > 20 && quality > QUALITY_FLOOR) {
                            quality = Math.max(QUALITY_FLOOR, quality * 0.85)
                            slow = 0
                            if (drawn - lastRaise < 120) raiseLocked = true
                        }
                    } else if (med < 1.14) {
                        fast++
                        slow = 0
                        if (fast > 120 && quality < 1 && !raiseLocked) {
                            quality = Math.min(1, quality / 0.85)
                            lastRaise = drawn
                            fast = 0
                        }
                    }
                }
            }
            return animating
        }
        let partCount = 0
        let ghostCount = 0
        const handleCache = new Float64Array(MAX_DIGITS * 5).fill(-1)

        wake()

        return () => {
            running = false
            cancelAnimationFrame(raf)
            window.clearInterval(idlePoll)
            wakeRef.current = () => {}
            ro.disconnect()
            io.disconnect()
            mq?.removeEventListener?.("change", onMq)
            document.removeEventListener("visibilitychange", onVis)
            window.removeEventListener("scroll", onScroll, { capture: true })
            window.removeEventListener("devicemotion", onMotion)
            root.removeEventListener("pointerdown", onDown)
            root.removeEventListener("pointermove", onMove)
            root.removeEventListener("pointerup", onUp)
            root.removeEventListener("pointercancel", onUp)
            root.removeEventListener("lostpointercapture", onLostCapture)
            root.removeEventListener("dragstart", onDrag)
            root.removeEventListener("selectstart", onDrag)
            canvas.removeEventListener("webglcontextlost", onLost)
            canvas.removeEventListener("webglcontextrestored", onRestored)
            const g = gl
            if (g && !g.isContextLost()) {
                for (const v of [vaoTri, vaoPart, vaoDeco, vaoDigit]) g.deleteVertexArray(v)
                for (const b of [bufPart, bufDeco, bufDigit]) g.deleteBuffer(b)
                g.deleteFramebuffer(dt_.fbo)
                g.deleteTexture(dt_.tex)
                g.deleteFramebuffer(dt_.fbo2)
                g.deleteTexture(dt_.tex2)
                g.deleteFramebuffer(dt_.fboA)
                g.deleteTexture(dt_.texA)
                g.deleteTexture(atlasTex)
                for (const L of layers) {
                    g.deleteFramebuffer(L.fbo)
                    g.deleteTexture(L.tex)
                }
                for (const k of Object.keys(P)) if (P[k]) g.deleteProgram(P[k]!.p)
            }
        }
    }, [])

    // ---------------------------------------------------------------- DOM
    // Placement turns the tank (water, digits, life) as one object; the page
    // and the light shaft behind it stay put. Turn and lean first, offset last.
    const tilt = clamp(num(pl.tilt, 0), -80, 80)
    const angle = num(pl.angle, 0)
    const ox = clamp(num(pl.x, 0), -50, 50) / 100
    const oy = clamp(num(pl.y, 0), -50, 50) / 100
    const stageTransform =
        ox !== 0 || oy !== 0 || tilt !== 0 || angle !== 0
            ? `translate(calc(var(--w) * ${ox}), calc(var(--h) * ${oy}))` +
              (tilt !== 0 ? ` perspective(calc(var(--s) * 3)) rotateX(${tilt}deg)` : "") +
              (angle !== 0 ? ` rotate(${angle}deg)` : "")
            : undefined
    const nChars = charsOf(digits).length
    // the light shaft: a Gaussian fan from an apex above the frame; CSS conic
    // angles run clockwise from up, so straight down leaning left is 180 + lean
    const lean = clamp(num(adv.beamAngle, DEFAULT_ADVANCED.beamAngle), -80, 80)
    const axis = 180 + lean
    const peak = BEAM_PEAK * (clamp(num(adv.beam, 100), 0, 300) / 100)
    const stops: string[] = []
    for (let k = -3; k <= 3; k += 0.5) stops.push(`rgba(255,250,244,${(peak * Math.exp((-k * k) / 2)).toFixed(4)}) ${(axis + k * BEAM_SIGMA).toFixed(2)}deg`)
    const beamBg = `conic-gradient(from 0deg at calc(var(--cl) + var(--s) * ${BEAM_AX}) calc(var(--ct) + var(--s) * ${BEAM_AY}), transparent ${(axis - 3.2 * BEAM_SIGMA).toFixed(2)}deg, ${stops.join(", ")}, transparent ${(axis + 3.2 * BEAM_SIGMA).toFixed(2)}deg)`

    return (
        <div
            ref={rootRef}
            role="img"
            aria-label={digits}
            style={{
                position: "relative",
                width: "100%",
                height: "100%",
                aspectRatio: `${REF_W} / ${REF_H}`,
                overflow: "hidden",
                background,
                touchAction: "pan-y",
                userSelect: "none",
                WebkitUserSelect: "none",
                ...style,
            }}
        >
            <div
                ref={beamRef}
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, background: beamBg, opacity: 0, pointerEvents: "none" }}
            />
            <div
                aria-hidden="true"
                style={{ position: "absolute", inset: 0, transform: stageTransform, transformOrigin: "50% 50%", pointerEvents: "none" }}
            >
                <canvas
                    ref={canvasRef}
                    style={{ position: "absolute", inset: 0, width: "100%", height: "100%", display: fallback ? "none" : "block" }}
                />
                {fallback && (
                    <div
                        style={{
                            position: "absolute",
                            left: 0,
                            right: 0,
                            bottom: 0,
                            height: `${clamp(num(waterLevel, DEFAULTS.waterLevel), 5, 85)}%`,
                            background: `linear-gradient(${waterColor}, color-mix(in srgb, ${waterColor} 40%, black))`,
                            borderTop: "1.5px solid rgba(210,230,230,0.85)",
                            opacity: 0.96,
                        }}
                    />
                )}
                <div ref={handlesRef} style={{ position: "absolute", left: 0, top: 0, width: 0, height: 0 }}>
                    {Array.from({ length: nChars }, (_, i) => (
                        <div
                            key={i}
                            style={{
                                position: "absolute",
                                left: 0,
                                top: 0,
                                display: "none",
                                touchAction: "none",
                                cursor: "grab",
                                pointerEvents: "auto",
                                transformOrigin: "50% 50%",
                            }}
                        />
                    ))}
                </div>
            </div>
        </div>
    )
}

// ---------------------------------------------------------------- controls

// Control order arranged in the builder.

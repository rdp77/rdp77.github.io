import type { Season } from "@/lib/season";

type Ctx = CanvasRenderingContext2D;
/** `now` and `dt` are in seconds, `w` and `h` in CSS pixels. */
type Frame = { ctx: Ctx; w: number; h: number; now: number; dt: number };
type Draw = (f: Frame) => void;
/** Seeds a scene for a viewport. Positions are fractions, so resizing keeps the spread. */
type Scene = (w: number, h: number) => Draw;

const TAU = Math.PI * 2;
const rand = (min: number, max: number) => min + Math.random() * (max - min);
const pick = <T>(list: readonly T[]) => list[Math.floor(Math.random() * list.length)];
const many = <T>(n: number, make: (i: number) => T) =>
  Array.from({ length: Math.round(n) }, (_, i) => make(i));
/** One item per `area` square pixels, capped for large screens. */
const density = (w: number, h: number, area: number, max: number) => Math.min(max, (w * h) / area);

/** Large items, each in its own column so they never pile up over the text. */
const lanes = (w: number, h: number) => {
  const n = Math.round(Math.max(5, density(w, h, 85000, 14)));
  return many(n, (i) => ({
    x: (i + rand(0.25, 0.75)) / n,
    // Neighbours start far apart: the golden ratio spreads them down the screen.
    y: (i * 0.618 + rand(0, 0.1)) % 1.1,
    phase: rand(0, TAU),
  }));
};

function at(ctx: Ctx, x: number, y: number, angle: number, paint: () => void) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  paint();
  ctx.restore();
}

function dot(ctx: Ctx, x: number, y: number, r: number) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, TAU);
  ctx.fill();
}

function poly(ctx: Ctx, points: readonly (readonly [number, number])[]) {
  ctx.beginPath();
  for (const [x, y] of points) ctx.lineTo(x, y);
  ctx.closePath();
  ctx.fill();
}

/** Christmas: six-armed crystals among small round flakes. */
const snow: Scene = (w, h) => {
  const flakes = many(density(w, h, 9000, 130), (i) => {
    const crystal = i % 4 === 0;
    const size = crystal ? rand(5, 11) : rand(1, 2.6);
    return {
      crystal,
      size,
      x: Math.random(),
      y: Math.random(),
      speed: crystal ? rand(22, 40) : rand(30, 60),
      phase: rand(0, TAU),
      spin: rand(-0.5, 0.5),
      alpha: crystal ? rand(0.45, 0.8) : rand(0.3, 0.7),
    };
  });
  return ({ ctx, w, h, now, dt }) => {
    ctx.fillStyle = ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    for (const f of flakes) {
      f.y += (f.speed * dt) / h;
      if (f.y > 1.03) {
        f.y = -0.03;
        f.x = Math.random();
      }
      const x = f.x * w + Math.sin(now * 0.7 + f.phase) * 18;
      ctx.globalAlpha = f.alpha;
      if (!f.crystal) {
        dot(ctx, x, f.y * h, f.size);
        continue;
      }
      at(ctx, x, f.y * h, f.phase + now * f.spin, () => {
        const s = f.size;
        ctx.beginPath();
        for (let arm = 0; arm < 6; arm++) {
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -s);
          ctx.moveTo(-s * 0.3, -s * 0.9);
          ctx.lineTo(0, -s * 0.6);
          ctx.lineTo(s * 0.3, -s * 0.9);
          ctx.rotate(TAU / 6);
        }
        ctx.stroke();
      });
    }
  };
};

/** New Year: rockets that climb and burst into falling sparks. */
const fireworks: Scene = () => {
  const colors = ["#f0b45a", "#ff8b93", "#5be3aa", "#8ab4ff", "#f5f5f5"];
  const life = 1.9;
  const launch = () => ({
    x: rand(0.08, 0.92),
    y: rand(0.14, 0.55),
    age: -rand(0.7, 1.1),
    color: pick(colors),
    sparks: many(44, (i) => ({ angle: (i / 44) * TAU, speed: rand(70, 170) })),
  });
  const shells: ReturnType<typeof launch>[] = [];
  let wait = 0;
  return ({ ctx, w, h, dt }) => {
    wait -= dt;
    if (wait <= 0) {
      shells.push(launch());
      wait = rand(0.35, 0.8);
    }
    ctx.lineWidth = 1.5;
    ctx.lineCap = "round";
    for (let i = shells.length - 1; i >= 0; i--) {
      const s = shells[i];
      s.age += dt;
      if (s.age > life) {
        shells.splice(i, 1);
        continue;
      }
      const x = s.x * w;
      const y = s.y * h;
      ctx.strokeStyle = s.color;
      ctx.beginPath();
      if (s.age < 0) {
        const rise = s.age * s.age * h * 0.6;
        ctx.globalAlpha = 0.6;
        ctx.moveTo(x, y + rise);
        ctx.lineTo(x, y + rise + 16);
      } else {
        // Drag slows each spark while gravity pulls it down; the tail is where it just was.
        const pos = (t: number) => ({ reach: (1 - Math.exp(-2.2 * t)) / 2.2, fall: 26 * t * t });
        const head = pos(s.age);
        const tail = pos(Math.max(0, s.age - 0.12));
        ctx.globalAlpha = 0.85 * (1 - s.age / life);
        for (const { angle, speed } of s.sparks) {
          const dx = Math.cos(angle) * speed * 1.6;
          const dy = Math.sin(angle) * speed * 1.6;
          ctx.moveTo(x + dx * tail.reach, y + dy * tail.reach + tail.fall);
          ctx.lineTo(x + dx * head.reach, y + dy * head.reach + head.fall);
        }
      }
      ctx.stroke();
    }
  };
};

/** Lunar New Year: glowing red lanterns floating up. */
const lanterns: Scene = (w, h) => {
  const items = lanes(w, h).map((lane) => ({ ...lane, size: rand(10, 20), speed: rand(14, 22) }));
  return ({ ctx, w, h, now, dt }) => {
    for (const l of items) {
      l.y -= (l.speed * dt) / h;
      if (l.y < -0.1) l.y = 1.1;
      const s = l.size;
      const x = l.x * w + Math.sin(now * 0.5 + l.phase) * 16;
      at(ctx, x, l.y * h, Math.sin(now + l.phase) * 0.09, () => {
        const glow = ctx.createRadialGradient(0, 0, 0, 0, 0, s * 2.4);
        glow.addColorStop(0, "rgb(255 110 60 / 0.28)");
        glow.addColorStop(1, "rgb(255 110 60 / 0)");
        ctx.globalAlpha = 0.8 + Math.sin(now * 2 + l.phase) * 0.2;
        ctx.fillStyle = glow;
        ctx.fillRect(-s * 2.4, -s * 2.4, s * 4.8, s * 4.8);
        ctx.globalAlpha = 0.55;
        ctx.fillStyle = "#e23030";
        ctx.beginPath();
        ctx.ellipse(0, 0, s, s * 0.8, 0, 0, TAU);
        ctx.fill();
        ctx.strokeStyle = ctx.fillStyle = "#f0b45a";
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.ellipse(0, 0, s * 0.5, s * 0.8, 0, 0, TAU);
        ctx.moveTo(0, -s * 1.15);
        ctx.lineTo(0, s * 0.8);
        for (const t of [-0.2, 0, 0.2]) {
          ctx.moveTo(s * t, s * 0.9);
          ctx.lineTo(s * t, s * 1.6);
        }
        ctx.stroke();
        ctx.fillRect(-s * 0.4, -s * 0.92, s * 0.8, s * 0.18);
        ctx.fillRect(-s * 0.4, s * 0.74, s * 0.8, s * 0.18);
      });
    }
  };
};

function sparkle(ctx: Ctx, x: number, y: number, r: number) {
  const n = r * 0.18;
  poly(ctx, [
    [x, y - r],
    [x + n, y - n],
    [x + r, y],
    [x + n, y + n],
    [x, y + r],
    [x - n, y + n],
    [x - r, y],
    [x - n, y - n],
  ]);
}

function crescent(ctx: Ctx, r: number) {
  ctx.beginPath();
  ctx.arc(0, 0, r, 0.7, TAU - 0.7);
  ctx.arc(r * 0.42, 0, r * 0.72, TAU - 1.1, 1.1, true);
  ctx.closePath();
  ctx.fill();
}

function fanous(ctx: Ctx, s: number, light: number) {
  const body = [
    [-s * 0.55, -s * 0.5],
    [s * 0.55, -s * 0.5],
    [s * 0.75, s * 0.15],
    [s * 0.4, s],
    [-s * 0.4, s],
    [-s * 0.75, s * 0.15],
  ] as const;
  const alpha = ctx.globalAlpha;
  ctx.globalAlpha = alpha * light;
  poly(ctx, body);
  ctx.globalAlpha = alpha;
  ctx.stroke();
  poly(ctx, [
    [0, -s * 1.1],
    [s * 0.6, -s * 0.5],
    [-s * 0.6, -s * 0.5],
  ]);
  ctx.fillRect(-s * 0.5, s, s, s * 0.16);
}

/** Ramadan: twinkling stars, with crescents and lanterns hung from the navbar. */
const ramadan: Scene = (w, h) => {
  const stars = many(density(w, h, 16000, 80), () => ({
    x: Math.random(),
    y: Math.random(),
    r: rand(2, 6),
    phase: rand(0, TAU),
    rate: rand(0.6, 1.6),
  }));
  const gap = w < 640 ? 78 : 130;
  const hung = many(Math.floor(w / gap), (i) => ({
    moon: i % 2 === 1,
    drop: rand(8, w < 640 ? 16 : 44),
    phase: rand(0, TAU),
  }));
  return ({ ctx, w, h, now }) => {
    ctx.fillStyle = ctx.strokeStyle = "#f0c26a";
    ctx.lineWidth = 1;
    for (const s of stars) {
      ctx.globalAlpha = 0.08 + 0.6 * Math.sin(now * s.rate + s.phase) ** 2;
      sparkle(ctx, s.x * w, s.y * h, s.r);
    }
    const size = w < 640 ? 8 : 13;
    hung.forEach((o, i) => {
      at(ctx, ((i + 0.5) / hung.length) * w, 64, Math.sin(now * 0.9 + o.phase) * 0.08, () => {
        ctx.globalAlpha = 0.4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, o.drop);
        ctx.stroke();
        ctx.globalAlpha = 0.85;
        ctx.translate(0, o.drop + size);
        if (o.moon) crescent(ctx, size);
        else fanous(ctx, size, 0.35 + 0.2 * Math.sin(now * 2 + o.phase));
      });
    });
  };
};

function ketupat(ctx: Ctx, s: number) {
  const cells = 4;
  const c = (s * 2) / cells;
  ctx.strokeStyle = "#a9c94f";
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  // Loop on top, two leaf tails below.
  ctx.arc(0, -s * 1.75, s * 0.32, 0, TAU);
  ctx.moveTo(0, s * 1.4);
  ctx.quadraticCurveTo(-s * 0.1, s * 2, -s * 0.6, s * 2.3);
  ctx.moveTo(0, s * 1.4);
  ctx.quadraticCurveTo(s * 0.1, s * 2, s * 0.6, s * 2.3);
  ctx.stroke();
  ctx.rotate(Math.PI / 4);
  for (let r = 0; r < cells; r++) {
    for (let q = 0; q < cells; q++) {
      ctx.fillStyle = (r + q) % 2 ? "#5f9e3a" : "#d9d36a";
      ctx.fillRect(-s + q * c, -s + r * c, c - 0.6, c - 0.6);
    }
  }
}

/** Eid: woven ketupat swinging down among fireflies. */
const eid: Scene = (w, h) => {
  const items = lanes(w, h).map((lane) => ({ ...lane, size: rand(8, 14), speed: rand(18, 28) }));
  const flies = many(density(w, h, 28000, 45), () => ({
    x: Math.random(),
    y: Math.random(),
    phase: rand(0, TAU),
  }));
  return ({ ctx, w, h, now, dt }) => {
    ctx.fillStyle = "#f0c26a";
    for (const f of flies) {
      ctx.globalAlpha = 0.6 * Math.sin(now * 0.8 + f.phase) ** 2;
      const x = f.x * w + Math.sin(now * 0.4 + f.phase) * 30;
      dot(ctx, x, f.y * h + Math.cos(now * 0.3 + f.phase * 2) * 24, 1.6);
    }
    for (const k of items) {
      k.y += (k.speed * dt) / h;
      if (k.y > 1.1) k.y = -0.1;
      const swing = Math.sin(now * 1.1 + k.phase);
      ctx.globalAlpha = 0.55;
      at(ctx, k.x * w + swing * 22, k.y * h, -swing * 0.3, () => ketupat(ctx, k.size));
    }
  };
};

/** Independence Day: red and white bunting under the navbar, with paper confetti. */
const merdeka: Scene = (w, h) => {
  const colors = ["#e5383b", "#ffffff"];
  const paper = many(density(w, h, 20000, 60), (i) => ({
    x: Math.random(),
    y: Math.random(),
    size: rand(3, 6),
    speed: rand(35, 70),
    phase: rand(0, TAU),
    color: colors[i % 2],
  }));
  return ({ ctx, w, h, now, dt }) => {
    for (const p of paper) {
      p.y += (p.speed * dt) / h;
      if (p.y > 1.03) {
        p.y = -0.03;
        p.x = Math.random();
      }
      ctx.globalAlpha = 0.6;
      ctx.fillStyle = p.color;
      at(ctx, p.x * w + Math.sin(now + p.phase) * 20, p.y * h, now + p.phase, () => {
        // Squashing the height reads as paper turning over.
        const tall = p.size * 1.6 * Math.abs(Math.cos(now * 2.4 + p.phase));
        ctx.fillRect(-p.size / 2, -tall / 2, p.size, tall);
      });
    }
    const small = w < 640;
    const span = w / Math.max(2, Math.round(w / 320));
    const sag = small ? 8 : 18;
    const rope = (x: number) =>
      66 + sag * Math.sin((((x % span) + span) % span) * (Math.PI / span));
    const step = span / (small ? 9 : 11);
    const tall = small ? 17 : 26;
    ctx.globalAlpha = 0.5;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (let x = 0; x <= w; x += 8) ctx.lineTo(x, rope(x));
    ctx.stroke();
    ctx.globalAlpha = 0.85;
    for (let i = 0; i * step < w; i++) {
      const x = i * step;
      const sway = Math.sin(now * 2.2 + i * 0.6) * 4;
      ctx.fillStyle = colors[i % 2];
      poly(ctx, [
        [x + 2, rope(x + 2)],
        [x + step - 2, rope(x + step - 2)],
        [x + step / 2 + sway, rope(x + step / 2) + tall],
      ]);
    }
  };
};

/** Programmer's Day (day 256): columns of code raining down. */
const code: Scene = (w) => {
  const glyphs = [..."01{}[]()<>;=/*+&|!?#$01"];
  const cell = 18;
  const seed = () => ({
    col: Math.random(),
    y: rand(-0.6, 1),
    speed: rand(5, 13),
    text: many(rand(7, 18), () => pick(glyphs)),
  });
  const drops = many(Math.min(46, w / 28), seed);
  return ({ ctx, w, h, dt }) => {
    ctx.font = "14px ui-monospace, monospace";
    ctx.textAlign = "center";
    for (const d of drops) {
      d.y += (d.speed * cell * dt) / h;
      const head = Math.floor((d.y * h) / cell);
      if ((head - d.text.length) * cell > h) Object.assign(d, seed(), { y: rand(-0.4, 0) });
      if (Math.random() < dt * 6) d.text[Math.floor(Math.random() * d.text.length)] = pick(glyphs);
      const x = (Math.floor((d.col * w) / cell) + 0.5) * cell;
      d.text.forEach((glyph, i) => {
        ctx.globalAlpha = i === 0 ? 0.9 : 0.5 * (1 - i / d.text.length);
        ctx.fillStyle = i === 0 ? "#e8fff5" : "#5be3aa";
        ctx.fillText(glyph, x, (head - i) * cell);
      });
    }
  };
};

/** Halloween: bats crossing the screen over rising embers. */
const bats: Scene = (w, h) => {
  const flock = many(Math.max(6, density(w, h, 70000, 16)), (i) => ({
    x: Math.random(),
    y: rand(0.1, 0.9),
    size: rand(10, 24),
    speed: rand(45, 110) * (i % 3 ? 1 : -1),
    phase: rand(0, TAU),
    color: i % 2 ? "#e8792b" : "#9a6bff",
  }));
  const embers = many(density(w, h, 24000, 50), () => ({
    x: Math.random(),
    y: Math.random(),
    speed: rand(18, 45),
    phase: rand(0, TAU),
  }));
  return ({ ctx, w, h, now, dt }) => {
    ctx.fillStyle = "#ff9a3c";
    for (const e of embers) {
      e.y -= (e.speed * dt) / h;
      if (e.y < 0) e.y = 1;
      ctx.globalAlpha = 0.6 * e.y;
      dot(ctx, e.x * w + Math.sin(now + e.phase) * 12, e.y * h, 1.4);
    }
    for (const b of flock) {
      b.x += (b.speed * dt) / w;
      if (b.x > 1.05) b.x = -0.05;
      if (b.x < -0.05) b.x = 1.05;
      const s = b.size;
      const tip = Math.sin(now * 9 + b.phase) * s * 0.5;
      const y = b.y * h + Math.sin(now * 1.3 + b.phase) * 28;
      ctx.globalAlpha = 0.7;
      ctx.fillStyle = b.color;
      at(ctx, b.x * w, y, 0, () => {
        const wing = [
          [s * 0.13, -s * 0.16],
          [s * 0.55, -s * 0.3 + tip * 0.5],
          [s * 1.2, tip],
          [s * 0.85, s * 0.12 + tip * 0.6],
          [s * 0.6, s * 0.34 + tip * 0.4],
          [s * 0.36, s * 0.16],
          [0, s * 0.42],
        ] as const;
        poly(ctx, [[0, -s * 0.18], ...wing, ...wing.map(([x, y]) => [-x, y] as const).reverse()]);
        poly(ctx, [
          [-s * 0.16, -s * 0.45],
          [-s * 0.05, -s * 0.28],
          [s * 0.05, -s * 0.28],
          [s * 0.16, -s * 0.45],
          [s * 0.16, 0],
          [-s * 0.16, 0],
        ]);
      });
    }
  };
};

export const scenes: Record<Season, Scene> = {
  christmas: snow,
  newYear: fireworks,
  lunarNewYear: lanterns,
  ramadan,
  eid,
  independence: merdeka,
  programmer: code,
  halloween: bats,
};

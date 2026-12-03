import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import ts from "typescript";

// Load the actual hook's pure geometry function, without mounting React.
const hookSource = fs.readFileSync(
  new URL("../src/hooks/useOrbitScale.ts", import.meta.url),
  "utf8",
);
const js = ts.transpileModule(hookSource, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const exports = {};
vm.runInNewContext(js, { exports, require: () => ({}) });
const { orbitScale, ORBIT_OUTER, ORBIT_BASE, ORBIT_MARGIN } = exports;
const hero = fs.readFileSync(
  new URL("../src/components/Hero.tsx", import.meta.url),
  "utf8",
);

test("the hero keeps its grid and orbit placements at all breakpoints", () => {
  assert.match(
    hero,
    /grid-cols-\[minmax\(0,34rem\)_minmax\(0,clamp\(128px,42vw,560px\)\)\]/,
  );
  assert.match(
    hero,
    /col-\[2\/3\] row-start-1 flex min-w-0 items-center px-2 sm:row-\[1\/3\] sm:px-0 md:row-\[1\/2\]/,
  );
  assert.match(hero, /col-\[1\/-1\] row-start-2 sm:col-\[1\/2\]/);
  assert.match(hero, /isCenter \? size : Math\.max\(44, size\)/);
  assert.match(
    hero,
    /lg:grid-cols-\[minmax\(0,30rem\)_clamp\(380px,46vw,640px\)\]/,
  );
  assert.match(hero, /lg:text-\[clamp\(3rem,4.3vw,3.5rem\)\]/);
});

test("desktop-style hero uses content height even in narrow desktop browsers", () => {
  assert.match(hero, /min-h-screen w-full overflow-hidden bg-white md:min-h-0/);
  assert.match(
    hero,
    /md:min-h-0 md:grid-cols-\[minmax\(0,34rem\)_clamp\(260px,40vw,560px\)\] md:gap-y-2 md:pb-12 md:pt-12/,
  );
  assert.match(hero, /animate-fade-up delay-500 md:hidden/);
  assert.match(
    hero,
    /contents md:col-start-1 md:row-start-1 md:block md:self-center/,
  );
  assert.match(hero, /sm:flex md:hidden/);
  assert.match(hero, /Tap a dish to explore/);
  assert.match(hero, /md:mt-4 md:text-\[clamp\(2.4rem,5.5vw,3.25rem\)\]/);
  assert.match(hero, /md:mt-3 md:text-\[16px\] md:leading-\[1.7\]/);
  assert.match(hero, /md:mt-5 md:pt-4/);
  const nav = fs.readFileSync(
    new URL("../src/components/Navbar.tsx", import.meta.url),
    "utf8",
  );
  assert.match(
    nav,
    /fixed inset-x-0 top-0 z-40 transition-all duration-500 md:sticky/,
  );
  const carousel = fs.readFileSync(
    new URL("../src/components/FeaturedCarousel.tsx", import.meta.url),
    "utf8",
  );
  assert.match(carousel, /pt-24 pb-4 sm:pt-32 sm:pb-6 md:pt-0/);
});

test("orbit and satellite tap targets fit at representative viewport widths", () => {
  for (const viewport of [
    280, 320, 360, 375, 390, 414, 480, 540, 640, 768, 1024, 1280, 1440, 1920,
    2560,
  ]) {
    const column =
      viewport < 768
        ? Math.min(560, Math.max(128, viewport * 0.42))
        : viewport < 1024
          ? Math.min(560, Math.max(260, viewport * 0.4))
          : Math.min(640, Math.max(380, viewport * 0.46));
    const padding = viewport < 640 ? 8 : 0;
    const available = column - 2 * padding;
    const scale = orbitScale(available);
    assert.ok(
      ORBIT_OUTER * scale <= available + 1e-9,
      `orbit exceeds its column at ${viewport}px`,
    );
    assert.ok(
      ORBIT_BASE * scale <= available,
      `frame exceeds its column at ${viewport}px`,
    );
    for (const [x, diameter] of [
      [400, 110],
      [60, 110],
      [70, 96],
      [400, 96],
    ]) {
      const target = Math.max(44, diameter * scale);
      const center = (ORBIT_MARGIN.left + x) * scale;
      assert.ok(
        center - target / 2 >= -padding - 1,
        `target overflows left at ${viewport}px`,
      );
      assert.ok(
        center + target / 2 <= available + padding + 1,
        `target overflows right at ${viewport}px`,
      );
    }
  }
});

test("scale has no overflow-inducing minimum and remains capped on large displays", () => {
  assert.equal(orbitScale(112), 112 / ORBIT_OUTER);
  assert.equal(orbitScale(1000), 640 / ORBIT_OUTER);
});

test("menu begins without excessive section spacing and keeps navigation offset", () => {
  const menu = fs.readFileSync(
    new URL("../src/components/MenuSection.tsx", import.meta.url),
    "utf8",
  );
  const nav = fs.readFileSync(
    new URL("../src/components/Navbar.tsx", import.meta.url),
    "utf8",
  );
  assert.match(menu, /id="menu" className="relative scroll-mt-24 bg-white"/);
  assert.match(menu, /max-w-7xl px-4 sm:px-6 lg:px-8/);
  assert.match(nav, /headerRef\.current\?\.getBoundingClientRect\(\)\.height/);
});

export async function flyToCart(
  sourceEl: HTMLElement | null,
  imageUrl: string,
  cartSelector = "[data-cart-target]"
) {
  if (typeof window === "undefined" || !sourceEl) return;
  const cart = document.querySelector(cartSelector) as HTMLElement | null;
  if (!cart) return;

  const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v));
  const quad = (a: { x: number; y: number }, b: { x: number; y: number }, c: { x: number; y: number }, t: number) => {
    const u = 1 - t;
    return { x: u * u * a.x + 2 * u * t * b.x + t * t * c.x, y: u * u * a.y + 2 * u * t * b.y + t * t * c.y };
  };
  const easeOutCubic = (t: number) => 1 - Math.pow(1 - t, 3);

  const srcRect = sourceEl.getBoundingClientRect();
  const cartRect = cart.getBoundingClientRect();
  const p0 = { x: srcRect.left + srcRect.width / 2, y: srcRect.top + srcRect.height / 2 };
  const p2 = { x: cartRect.left + cartRect.width / 2, y: cartRect.top + cartRect.height / 2 };
  const bend = p2.x >= p0.x ? -Math.min(36, window.innerWidth * 0.08) : Math.min(36, window.innerWidth * 0.08);
  const p1 = {
    x: clamp((p0.x + p2.x) / 2 + bend, 20, window.innerWidth - 20),
    y: clamp(Math.min(p0.y, p2.y) - Math.min(82, window.innerHeight * 0.12), 20, window.innerHeight - 20),
  };

  const ring = document.createElement("span");
  ring.className = "takeoff";
  ring.style.left = `${p0.x}px`;
  ring.style.top = `${p0.y}px`;
  document.body.appendChild(ring);
  ring.addEventListener("animationend", () => ring.remove(), { once: true });

  const fw = clamp(srcRect.width * 0.46, 70, 108);
  const fh = fw * 0.92;
  const flyer = document.createElement("img");
  flyer.className = "flying-product";
  flyer.src = imageUrl;
  flyer.style.width = `${fw}px`;
  flyer.style.height = `${fh}px`;
  document.body.appendChild(flyer);

  const spawnComet = (x: number, y: number, size: number) => {
    const dot = document.createElement("span");
    dot.className = "comet-dot";
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.width = `${size}px`;
    dot.style.height = `${size}px`;
    document.body.appendChild(dot);
    dot.animate(
      [
        { opacity: 0.78, transform: "translate(-50%,-50%) scale(1)" },
        { opacity: 0, transform: "translate(-50%,-50%) scale(0.25)" },
      ],
      { duration: 280, easing: "ease-out" }
    ).onfinish = () => dot.remove();
  };

  let lastDot = 0;
  await new Promise<void>((resolve) => {
    const start = performance.now();
    const step = (now: number) => {
      const raw = clamp((now - start) / 560, 0, 1);
      const t = easeOutCubic(raw);
      const pos = quad(p0, p1, p2, t);
      flyer.style.transform = `translate3d(${pos.x - fw / 2}px,${pos.y - fh / 2}px,0) scale(${1.0 - 0.8 * t}) rotate(${-2 + 8 * t}deg)`;
      if (now - lastDot > 18) {
        spawnComet(pos.x, pos.y, 26 * (1 - raw * 0.65));
        lastDot = now;
      }
      raw < 1 ? requestAnimationFrame(step) : resolve();
    };
    requestAnimationFrame(step);
  });

  flyer.remove();

  const burst = document.createElement("span");
  burst.className = "impact";
  burst.style.left = `${p2.x}px`;
  burst.style.top = `${p2.y}px`;
  document.body.appendChild(burst);
  setTimeout(() => burst.remove(), 700);

  cart.classList.remove("cart-bump");
  void cart.offsetWidth;
  cart.classList.add("cart-bump");
}

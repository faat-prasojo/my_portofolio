// Magnetic dot-grid background + click ripple
// - Titik-titik grid menjauh dari kursor sehingga tidak ada partikel yang mendekat
// - Setiap klik memicu gelombang ripple di latar dan riak visual di layar
(function initMagneticBackground() {
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (reducedMotion.matches) return;

    const canvas = document.createElement('canvas');
    canvas.className = 'magnetic-field';
    canvas.setAttribute('aria-hidden', 'true');

    const glow = document.createElement('div');
    glow.className = 'magnet-glow';
    glow.setAttribute('aria-hidden', 'true');

    document.body.append(canvas, glow);

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const TAU = Math.PI * 2;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');

    const SPACING = finePointer.matches ? 38 : 54;
    const REPEL_RADIUS = 190;
    const SPRING = 0.045;
    const DAMPING = 0.84;

    let width = 0;
    let height = 0;
    let dots = [];
    let ripples = [];
    let rafId = null;
    let lastTime = 0;

    const pointer = { x: -9999, y: -9999, active: false };
    let glowX = window.innerWidth / 2;
    let glowY = window.innerHeight / 2;
    let glowVisible = false;

    function buildGrid() {
        width = window.innerWidth;
        height = window.innerHeight;

        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        canvas.width = Math.round(width * dpr);
        canvas.height = Math.round(height * dpr);
        canvas.style.width = `${width}px`;
        canvas.style.height = `${height}px`;
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        dots = [];
        ripples = [];

        // Center the grid so the layout stays balanced on every viewport
        const startX = (width % SPACING) / 2;
        const startY = (height % SPACING) / 2;

        for (let y = startY; y <= height + SPACING; y += SPACING) {
            for (let x = startX; x <= width + SPACING; x += SPACING) {
                dots.push({ hx: x, hy: y, x, y, vx: 0, vy: 0 });
            }
        }

        canvas.classList.add('is-ready');
    }

    function update(dt) {
        const drag = Math.pow(DAMPING, dt);
        const radiusSq = REPEL_RADIUS * REPEL_RADIUS;

        for (let i = 0; i < dots.length; i += 1) {
            const dot = dots[i];

            // Pegas yang menarik titik kembali ke posisi grid aslinya
            let ax = (dot.hx - dot.x) * SPRING;
            let ay = (dot.hy - dot.y) * SPRING;

            // Gaya tolak dari kursor: partikel bergerak menjauh, bukan mendekat
            if (pointer.active) {
                const dx = pointer.x - dot.x;
                const dy = pointer.y - dot.y;
                const distSq = dx * dx + dy * dy;

                if (distSq < radiusSq && distSq > 0.0001) {
                    const dist = Math.sqrt(distSq);
                    const falloff = 1 - dist / REPEL_RADIUS;
                    const force = falloff * falloff * 3.4;

                    // Arah menjauh dari kursor
                    ax -= (dx / dist) * force;
                    ay -= (dy / dist) * force;

                    // Sedikit pusaran tangensial supaya gerakannya tidak kaku
                    ax += (-dy / dist) * force * 0.2;
                    ay += (dx / dist) * force * 0.2;
                }
            }

            dot.vx = (dot.vx + ax * dt) * drag;
            dot.vy = (dot.vy + ay * dt) * drag;
            dot.x += dot.vx * dt;
            dot.y += dot.vy * dt;
        }

        for (let i = ripples.length - 1; i >= 0; i -= 1) {
            const ripple = ripples[i];
            ripple.radius += ripple.speed * dt;
            ripple.alpha -= 0.014 * dt;
            if (ripple.alpha <= 0) ripples.splice(i, 1);
        }
    }

    function draw() {
        ctx.clearRect(0, 0, width, height);

        const hotDots = [];

        // Lapisan dasar: titik abu-abu yang bergerak
        ctx.fillStyle = '#94a3b8';
        for (let i = 0; i < dots.length; i += 1) {
            const dot = dots[i];
            const dx = dot.x - dot.hx;
            const dy = dot.y - dot.hy;
            const energy = Math.min(1, Math.sqrt(dx * dx + dy * dy) / 28);

            const size = 1 + energy * 1.5;
            ctx.globalAlpha = Math.min(1, 0.22 + energy * 0.45);
            ctx.beginPath();
            ctx.arc(dot.x, dot.y, size, 0, TAU);
            ctx.fill();

            if (energy > 0.03) {
                hotDots.push(dot.x, dot.y, size, energy);
            }
        }

        // Lapisan highlight: titik yang aktif berubah warna mint
        if (hotDots.length) {
            ctx.fillStyle = '#70EFDE';
            for (let i = 0; i < hotDots.length; i += 4) {
                const x = hotDots[i];
                const y = hotDots[i + 1];
                const size = hotDots[i + 2];
                const energy = hotDots[i + 3];

                ctx.globalAlpha = Math.min(0.9, 0.2 + energy * 0.5);
                ctx.beginPath();
                ctx.arc(x, y, size * 0.92, 0, TAU);
                ctx.fill();
            }
        }

        // Riak gelombang dari setiap klik
        for (let i = 0; i < ripples.length; i += 1) {
            const ripple = ripples[i];
            ctx.beginPath();
            ctx.arc(ripple.x, ripple.y, ripple.radius, 0, TAU);
            ctx.strokeStyle = ripple.color;
            ctx.globalAlpha = Math.max(0, ripple.alpha);
            ctx.lineWidth = ripple.width;
            ctx.stroke();
        }

        ctx.globalAlpha = 1;
    }

    function loop(time) {
        const dt = Math.min(2.4, (time - lastTime) / 16.667) || 1;
        lastTime = time;

        update(dt);
        draw();

        // Glow mengikuti kursor dengan sedikit lag agar terasa magnetik
        if (pointer.active) {
            glowX += (pointer.x - glowX) * 0.12;
            glowY += (pointer.y - glowY) * 0.12;
            glow.style.transform = `translate3d(${glowX}px, ${glowY}px, 0)`;
        }

        rafId = requestAnimationFrame(loop);
    }

    function start() {
        if (rafId !== null) return;
        lastTime = performance.now();
        rafId = requestAnimationFrame(loop);
    }

    function stop() {
        if (rafId === null) return;
        cancelAnimationFrame(rafId);
        rafId = null;
    }

    function spawnRipple(x, y) {
        ripples.push({ x, y, radius: 4, speed: 5.5, alpha: 0.55, width: 1.2, color: '#70EFDE' });
        ripples.push({ x, y, radius: 0, speed: 4.2, alpha: 0.4, width: 0.9, color: '#FFB088' });

        // Dorongan ke luar: titik-titik di sekitar klik memantul seperti gelombang
        for (let i = 0; i < dots.length; i += 1) {
            const dot = dots[i];
            const dx = dot.x - x;
            const dy = dot.y - y;
            const dist = Math.sqrt(dx * dx + dy * dy) || 0.0001;
            const reach = 170;

            if (dist < reach) {
                const force = (1 - dist / reach) * 9;
                dot.vx += (dx / dist) * force;
                dot.vy += (dy / dist) * force;
            }
        }
    }

    function spawnDomRipple(x, y) {
        const wave = document.createElement('span');
        wave.className = 'click-ripple';
        wave.style.left = `${x}px`;
        wave.style.top = `${y}px`;

        const ring = document.createElement('span');
        ring.className = 'click-ripple-ring';
        ring.style.left = `${x}px`;
        ring.style.top = `${y}px`;

        document.body.append(wave, ring);

        wave.addEventListener('animationend', () => wave.remove(), { once: true });
        ring.addEventListener('animationend', () => ring.remove(), { once: true });

        // Jaring pengaman kalau animationend tidak terpicu (mis. tab tidak aktif)
        window.setTimeout(() => {
            wave.remove();
            ring.remove();
        }, 1400);
    }

    document.addEventListener('pointermove', (event) => {
        if (event.pointerType === 'touch') return;

        pointer.x = event.clientX;
        pointer.y = event.clientY;
        pointer.active = true;

        if (!glowVisible) {
            glowVisible = true;
            glowX = event.clientX;
            glowY = event.clientY;
            glow.classList.add('is-visible');
        }
    }, { passive: true });

    document.addEventListener('mouseleave', () => {
        pointer.active = false;
        glowVisible = false;
        glow.classList.remove('is-visible');
    });

    window.addEventListener('blur', () => {
        pointer.active = false;
        glowVisible = false;
        glow.classList.remove('is-visible');
    });

    document.addEventListener('pointerdown', (event) => {
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        spawnRipple(event.clientX, event.clientY);
        spawnDomRipple(event.clientX, event.clientY);
    }, { passive: true });

    document.addEventListener('visibilitychange', () => {
        if (document.hidden) stop();
        else start();
    });

    let resizeTimer = 0;
    window.addEventListener('resize', () => {
        window.clearTimeout(resizeTimer);
        resizeTimer = window.setTimeout(buildGrid, 160);
    }, { passive: true });

    buildGrid();
    start();
})();

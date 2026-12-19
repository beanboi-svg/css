(() => {
    const stack = document.querySelector('.stack');
    if (!stack) return;

    const cards = [...stack.querySelectorAll('img')];
    const total = cards.length;
    let lock = false;
    let prevAngle = null;

    const randomBetween = (min, max) => min + Math.random() * (max - min);

    function setRandomBackPose(card, avoidAngle = null) {
        const sign = avoidAngle !== null
            ? (avoidAngle >= 0 ? -1 : 1)
            : (Math.random() < 0.5 ? -1 : 1);
        const angle = sign * randomBetween(2.5, 7.5);

        card.style.setProperty('--rot', `${angle.toFixed(2)}deg`);
        card.style.setProperty('--tx', `${randomBetween(-5, 5).toFixed(1)}px`);
        card.style.setProperty('--ty', `${randomBetween(-4, 5).toFixed(1)}px`);
        card.dataset.rot = String(angle);
    }

    cards.forEach((card) => {
        if (card.dataset.pos !== '0') {
            setRandomBackPose(card, prevAngle);
            prevAngle = Number(card.dataset.rot);
        }
    });

    function advanceStack(top) {
        if (!top || lock) return;

        lock = true;
        top.classList.add('shuffling');

        setTimeout(() => {
            cards.forEach((card) => {
                if (card !== top) {
                    card.dataset.pos = String(Number(card.dataset.pos) - 1);
                }
            });
        }, 60);

        setTimeout(() => {
            const neighbor = cards.find(
                (card) => card !== top && Number(card.dataset.pos) === total - 2
            );
            setRandomBackPose(top, neighbor ? Number(neighbor.dataset.rot) : null);

            top.dataset.pos = String(total - 1);
            top.classList.remove('shuffling');

            setTimeout(() => {
                lock = false;
            }, 340);
        }, 340);
    }

    stack.addEventListener('click', (event) => {
        advanceStack(event.target.closest('[data-pos="0"]'));
    });

    let touchStartX = 0;
    let touchStartY = 0;
    let touchTarget = null;

    stack.addEventListener('touchstart', (event) => {
        if (event.touches.length !== 1) return;
        touchStartX = event.touches[0].clientX;
        touchStartY = event.touches[0].clientY;
        touchTarget = event.target.closest('[data-pos="0"]');
    }, { passive: true });

    stack.addEventListener('touchend', (event) => {
        if (!touchTarget || event.changedTouches.length !== 1) return;
        const dx = event.changedTouches[0].clientX - touchStartX;
        const dy = event.changedTouches[0].clientY - touchStartY;

        if (Math.abs(dx) > 30 && Math.abs(dx) > Math.abs(dy)) {
            advanceStack(touchTarget);
        }
        touchTarget = null;
    }, { passive: true });

    const cursor = document.querySelector('.cursor');
    const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (cursor && isDesktop.matches) {
        let targetX = 0;
        let targetY = 0;
        let currentX = 0;
        let currentY = 0;
        let rafId = null;
        let isVisible = false;

        const render = () => {
            currentX += (targetX - currentX) * 0.22;
            currentY += (targetY - currentY) * 0.22;
            cursor.style.transform = `translate3d(${currentX.toFixed(2)}px, ${currentY.toFixed(2)}px, 0) translate(-50%, -50%)`;

            const settled = Math.abs(targetX - currentX) < 0.1 && Math.abs(targetY - currentY) < 0.1;
            if (isVisible || !settled) {
                rafId = requestAnimationFrame(render);
            } else {
                rafId = null;
            }
        };

        const startLoop = () => {
            if (!rafId) {
                rafId = requestAnimationFrame(render);
            }
        };

        stack.addEventListener('mouseenter', (event) => {
            targetX = currentX = event.clientX;
            targetY = currentY = event.clientY;
            cursor.style.transform = `translate3d(${currentX}px, ${currentY}px, 0) translate(-50%, -50%)`;
            isVisible = true;
            cursor.classList.add('is-visible');
            startLoop();
        });

        stack.addEventListener('mousemove', (event) => {
            targetX = event.clientX;
            targetY = event.clientY;
            startLoop();
        });

        stack.addEventListener('mouseleave', () => {
            isVisible = false;
            cursor.classList.remove('is-visible');
        });
    }

    // Snowing animation & accumulation along the bottom of the viewport
    const snowCanvas = document.getElementById('snow-canvas');
    const bottomSnowCanvas = document.getElementById('bottom-snow');

    if (snowCanvas && bottomSnowCanvas) {
        const ctx = snowCanvas.getContext('2d');
        const bCtx = bottomSnowCanvas.getContext('2d');
        const dpr = Math.min(window.devicePixelRatio || 1, 2);

        let width = 0;
        let height = 0;
        const bottomSnowHeight = 34;
        let snowHeights = [];
        const maxSnowHeight = 20;

        const resize = () => {
            const prevWidth = width;
            width = window.innerWidth;
            height = window.innerHeight;
            snowCanvas.width = Math.floor(width * dpr);
            snowCanvas.height = Math.floor(height * dpr);
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            if (width !== prevWidth) {
                const oldHeights = snowHeights;
                bottomSnowCanvas.width = Math.floor(width * dpr);
                bottomSnowCanvas.height = Math.floor(bottomSnowHeight * dpr);
                bCtx.setTransform(dpr, 0, 0, dpr, 0, 0);

                snowHeights = new Float32Array(width);
                if (oldHeights.length > 0) {
                    for (let i = 0; i < width; i++) {
                        const srcIdx = Math.min(
                            oldHeights.length - 1,
                            Math.floor((i / width) * oldHeights.length)
                        );
                        snowHeights[i] = oldHeights[srcIdx];
                    }
                } else {
                    // Start with a subtle initial snowbank along the bottom edge
                    for (let i = 0; i < width; i++) {
                        snowHeights[i] = 4 + Math.sin(i * 0.02) * 1.8 + Math.sin(i * 0.045) * 0.8;
                    }
                }
            }
        };

        resize();
        window.addEventListener('resize', resize);

        const flakeCount = Math.min(110, Math.max(50, Math.floor((window.innerWidth * window.innerHeight) / 14000)));
        const flakes = Array.from({ length: flakeCount }, () => ({
            x: Math.random() * width,
            y: Math.random() * height,
            r: randomBetween(1.4, 3.6),
            vy: randomBetween(0.55, 1.55),
            vx: randomBetween(-0.25, 0.25),
            swayAmp: randomBetween(0.2, 0.7),
            swayFreq: randomBetween(0.008, 0.02),
            phase: Math.random() * Math.PI * 2,
            alpha: randomBetween(0.45, 0.9)
        }));

        const depositSnow = (xPos, amount) => {
            const center = Math.round(xPos);
            const radius = 18;
            for (let dx = -radius; dx <= radius; dx++) {
                const idx = center + dx;
                if (idx < 0 || idx >= width) continue;
                const falloff = Math.exp(-(dx * dx) / (2 * 7 * 7));
                snowHeights[idx] = Math.min(maxSnowHeight, snowHeights[idx] + amount * falloff);
            }
        };

        const drawBottomSnow = () => {
            bCtx.clearRect(0, 0, width, bottomSnowHeight);
            const baseY = bottomSnowHeight;

            bCtx.beginPath();
            bCtx.moveTo(0, baseY);
            for (let x = 0; x < width; x++) {
                bCtx.lineTo(x, baseY - snowHeights[x]);
            }
            bCtx.lineTo(width, baseY);
            bCtx.closePath();

            const grad = bCtx.createLinearGradient(0, baseY - maxSnowHeight, 0, baseY);
            grad.addColorStop(0, '#ffffff');
            grad.addColorStop(0.55, '#eaf1f8');
            grad.addColorStop(1, '#d6e3f0');

            bCtx.fillStyle = grad;
            bCtx.shadowColor = 'rgba(130, 155, 185, 0.25)';
            bCtx.shadowBlur = 4;
            bCtx.shadowOffsetY = -1;
            bCtx.fill();

            bCtx.shadowColor = 'transparent';
            bCtx.strokeStyle = 'rgba(165, 188, 214, 0.6)';
            bCtx.lineWidth = 1;
            bCtx.beginPath();
            for (let x = 0; x < width; x++) {
                const y = baseY - snowHeights[x];
                if (x === 0) bCtx.moveTo(x, y);
                else bCtx.lineTo(x, y);
            }
            bCtx.stroke();
        };

        let tickCount = 0;
        const animateSnow = () => {
            tickCount += 1;
            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                f.y += f.vy;
                f.x += f.vx + Math.sin(tickCount * f.swayFreq + f.phase) * f.swayAmp;

                if (f.x < -10) f.x = width + 10;
                if (f.x > width + 10) f.x = -10;

                if (f.y >= height - 2) {
                    depositSnow(f.x, f.r * 0.35);
                    f.y = -10;
                    f.x = Math.random() * width;
                }

                ctx.beginPath();
                ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                ctx.fillStyle = `rgba(185, 205, 228, ${f.alpha})`;
                ctx.fill();
            }

            drawBottomSnow();
            requestAnimationFrame(animateSnow);
        };

        requestAnimationFrame(animateSnow);
    }

    // Play snow sound for 5 seconds on load or when typing "snow"
    const snowAudio = new Audio('assets/snow-sound.mp3');
    snowAudio.volume = 0;
    snowAudio.preload = 'auto';

    let audioRaf = null;
    const playSnowSound = () => {
        if (audioRaf) {
            cancelAnimationFrame(audioRaf);
            audioRaf = null;
        }

        snowAudio.currentTime = 0;
        const duration = 5000;
        const fadeInMs = 1000;
        const fadeOutMs = 1000;
        const maxVolume = 0.6;
        const startTime = performance.now();

        const updateVolume = () => {
            const elapsed = performance.now() - startTime;
            if (elapsed >= duration) {
                snowAudio.volume = 0;
                snowAudio.pause();
                snowAudio.currentTime = 0;
                audioRaf = null;
                return;
            }

            if (elapsed < fadeInMs) {
                snowAudio.volume = (elapsed / fadeInMs) * maxVolume;
            } else if (elapsed > duration - fadeOutMs) {
                snowAudio.volume = Math.max(0, ((duration - elapsed) / fadeOutMs) * maxVolume);
            } else {
                snowAudio.volume = maxVolume;
            }

            audioRaf = requestAnimationFrame(updateVolume);
        };

        snowAudio.play().then(() => {
            audioRaf = requestAnimationFrame(updateVolume);
        }).catch(() => {});
    };

    let typedBuffer = '';
    window.addEventListener('keydown', (event) => {
        if (event.key.length !== 1) return;
        typedBuffer = (typedBuffer + event.key.toLowerCase()).slice(-4);
        if (typedBuffer === 'snow') {
            typedBuffer = '';
            playSnowSound();
        }
    });

    playSnowSound();
})();

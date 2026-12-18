(() => {
    const loader = document.querySelector('.loader');
    const stack = document.querySelector('.stack');
    if (!stack) return;

    const cards = [...stack.children];

    if (loader) {
        const hasLoaded = document.cookie.split('; ').some((c) => c === 'loaded=1');

        if (hasLoaded) {
            loader.style.display = 'none';
        } else {
            const loaderText = loader.querySelector('span') || loader;
            const minDelay = 2000;
            const startTime = performance.now();
            let imagesReady = false;
            let finished = false;

            const easeProgress = (t) => {
                // Piecewise progress with natural pauses around 28%, 64%, and 88%
                if (t < 0.18) return (t / 0.18) * 0.28;
                if (t < 0.30) return 0.28;
                if (t < 0.52) return 0.28 + ((t - 0.30) / 0.22) * 0.36;
                if (t < 0.65) return 0.64;
                if (t < 0.82) return 0.64 + ((t - 0.65) / 0.17) * 0.24;
                if (t < 0.90) return 0.88;
                return 0.88 + ((t - 0.90) / 0.10) * 0.12;
            };

            const finishLoader = () => {
                if (finished) return;
                finished = true;
                loaderText.textContent = 'Loading 100%';
                loader.classList.add('is-hidden');
                document.cookie = 'loaded=1; path=/; SameSite=Lax';
            };

            const tick = () => {
                const elapsed = performance.now() - startTime;
                const t = Math.min(1, elapsed / minDelay);

                if (t < 1) {
                    const pct = Math.floor(easeProgress(t) * 100);
                    loaderText.textContent = `Loading ${pct}%`;
                    requestAnimationFrame(tick);
                } else if (!imagesReady) {
                    loaderText.textContent = 'Loading 99%';
                    requestAnimationFrame(tick);
                } else {
                    finishLoader();
                }
            };

            requestAnimationFrame(tick);

            const images = cards.filter((el) => el.tagName === 'IMG');
            let remaining = images.length;

            if (remaining === 0) {
                imagesReady = true;
            } else {
                const onDone = () => {
                    remaining -= 1;
                    if (remaining <= 0) imagesReady = true;
                };

                images.forEach((img) => {
                    if (img.complete) {
                        onDone();
                    } else {
                        img.addEventListener('load', onDone, { once: true });
                        img.addEventListener('error', onDone, { once: true });
                    }
                });

                window.addEventListener('load', () => {
                    imagesReady = true;
                }, { once: true });
            }
        }
    }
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
})();

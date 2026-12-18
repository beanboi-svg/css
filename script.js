(() => {
    const stack = document.querySelector('.stack');
    if (!stack) return;

    const cards = [...stack.children];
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

    stack.addEventListener('click', (event) => {
        const top = event.target.closest('[data-pos="0"]');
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
    });

    const cursor = document.querySelector('.cursor');
    const isDesktop = window.matchMedia('(hover: hover) and (pointer: fine)');

    if (cursor && isDesktop.matches) {
        const moveCursor = (event) => {
            cursor.style.transform = `translate3d(${event.clientX}px, ${event.clientY}px, 0) translate(-50%, -50%)`;
        };

        stack.addEventListener('mouseenter', (event) => {
            moveCursor(event);
            cursor.classList.add('is-visible');
        });

        stack.addEventListener('mousemove', moveCursor);

        stack.addEventListener('mouseleave', () => {
            cursor.classList.remove('is-visible');
        });
    }
})();

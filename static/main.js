document.addEventListener('DOMContentLoaded', () => {
    initStarfield();
    setupNewsletterForm('newsletter-form', 'email-input', 'form-feedback');
    setupNewsletterForm('newsletter-form-bottom', 'email-input-bottom', 'form-feedback-bottom');
});

/**
 * Renderiza um campo de estrelas com variação espectral, brilho e astros distantes
 */
function initStarfield() {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let stars = [];
    let celestialBodies = [];
    const starCount = 180;

    // Cores sutis baseadas em temperatura estelar (O/B azulada, A/F branca, G/K dourada)
    const starColors = [
        '226, 232, 240', // Branco estelar
        '186, 230, 253', // Azul pálido
        '199, 210, 254', // Índigo suave
        '253, 230, 138'  // Âmbar/Dourado tenue
    ];

    function resizeCanvas() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;
    }

    function createCosmos() {
        stars = [];
        celestialBodies = [];

        // Criação das estrelas de fundo e estrelas de destaque
        for (let i = 0; i < starCount; i++) {
            const isBrightStar = Math.random() > 0.85; // 15% são astros mais evidentes
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: isBrightStar ? (Math.random() * 1.4 + 1.1) : (Math.random() * 1.0 + 0.3),
                alpha: isBrightStar ? (Math.random() * 0.4 + 0.55) : (Math.random() * 0.5 + 0.25),
                minAlpha: isBrightStar ? 0.45 : 0.2,
                maxAlpha: isBrightStar ? 0.98 : 0.75,
                twinkleSpeed: (Math.random() * 0.01) + 0.002,
                direction: Math.random() > 0.5 ? 1 : -1,
                color: starColors[Math.floor(Math.random() * starColors.length)],
                hasGlow: isBrightStar
            });
        }

        // Criação de 3 astros distantes / aglomerados difusos no fundo
        const nebulaTints = [
            '99, 102, 241',  // Índigo
            '56, 189, 248',  // Azul ciano profundo
            '148, 163, 184'  // Poeira estelar prateada
        ];

        for (let i = 0; i < 3; i++) {
            celestialBodies.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: Math.random() * 140 + 90,
                color: nebulaTints[i % nebulaTints.length],
                alpha: 0.045
            });
        }
    }

    function animate() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Desenha manchas nebulares muito sutis ao fundo
        celestialBodies.forEach(body => {
            const gradient = ctx.createRadialGradient(
                body.x, body.y, 0,
                body.x, body.y, body.radius
            );
            gradient.addColorStop(0, `rgba(${body.color}, ${body.alpha})`);
            gradient.addColorStop(1, 'rgba(5, 7, 12, 0)');

            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(body.x, body.y, body.radius, 0, Math.PI * 2);
            ctx.fill();
        });

        // 2. Desenha as estrelas
        stars.forEach(star => {
            star.alpha += star.twinkleSpeed * star.direction;
            if (star.alpha >= star.maxAlpha || star.alpha <= star.minAlpha) {
                star.direction *= -1;
            }

            // Halo luminoso para estrelas mais brilhantes
            if (star.hasGlow) {
                const glow = ctx.createRadialGradient(
                    star.x, star.y, 0,
                    star.x, star.y, star.radius * 4.5
                );
                glow.addColorStop(0, `rgba(${star.color}, ${star.alpha * 0.45})`);
                glow.addColorStop(1, `rgba(${star.color}, 0)`);

                ctx.fillStyle = glow;
                ctx.beginPath();
                ctx.arc(star.x, star.y, star.radius * 4.5, 0, Math.PI * 2);
                ctx.fill();
            }

            // Núcleo do astro
            ctx.beginPath();
            ctx.arc(star.x, star.y, star.radius, 0, Math.PI * 2);
            ctx.fillStyle = `rgba(${star.color}, ${star.alpha})`;
            ctx.fill();
        });

        requestAnimationFrame(animate);
    }

    window.addEventListener('resize', () => {
        resizeCanvas();
        createCosmos();
    });

    resizeCanvas();
    createCosmos();
    animate();
}

/**
 * Valida e simula a inscrição nos formulários da página
 */
function setupNewsletterForm(formId, inputId, feedbackId) {
    const form = document.getElementById(formId);
    const input = document.getElementById(inputId);
    const feedback = document.getElementById(feedbackId);

    if (!form || !input || !feedback) return;

    form.addEventListener('submit', (event) => {
        event.preventDefault();
        const email = input.value.trim();

        if (!isValidEmail(email)) {
            showFeedback(feedback, 'Por favor, insira um endereço de e-mail válido.', 'error');
            input.focus();
            return;
        }

        const button = form.querySelector('button');
        const originalText = button.textContent;
        button.disabled = true;
        button.textContent = 'Confirmando...';

        setTimeout(() => {
            showFeedback(
                feedback,
                `Inscrição confirmada para ${email}. Verifique sua caixa de entrada.`,
                'success'
            );
            input.value = '';
            button.disabled = false;
            button.textContent = originalText;
        }, 700);
    });
}

function isValidEmail(email) {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    return emailRegex.test(email);
}

function showFeedback(element, message, type) {
    element.textContent = message;
    element.className = `feedback-msg ${type}`;
}
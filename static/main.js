document.addEventListener('DOMContentLoaded', () => {
    initCosmosCanvas();
    setupNewsletterForm('newsletter-form', 'email-input', 'form-feedback');
    setupNewsletterForm('newsletter-form-bottom', 'email-input-bottom', 'form-feedback-bottom');
});

/**
 * Gerador determinístico de ruído 2D suave e Fractal Brownian Motion (fBm)
 * para criar turbulência atmosférica fotorrealista nos planetas.
 */
const NoiseGenerator = (() => {
    const perm = new Uint8Array(512);
    const p = new Uint8Array(256);
    for (let i = 0; i < 256; i++) p[i] = i;

    let seed = 42;
    for (let i = 255; i > 0; i--) {
        seed = (seed * 16807) % 2147483647;
        const j = seed % (i + 1);
        [p[i], p[j]] = [p[j], p[i]];
    }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];

    function fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    function lerp(a, b, t) {
        return a + t * (b - a);
    }

    function grad(hash, x, y) {
        const h = hash & 7;
        const u = h < 4 ? x : y;
        const v = h < 4 ? y : x;
        return ((h & 1) ? -u : u) + ((h & 2) ? -2.0 * v : 2.0 * v);
    }

    function noise2D(x, y) {
        const X = Math.floor(x) & 255;
        const Y = Math.floor(y) & 255;
        const xf = x - Math.floor(x);
        const yf = y - Math.floor(y);
        const u = fade(xf);
        const v = fade(yf);

        const aa = perm[perm[X] + Y];
        const ab = perm[perm[X] + Y + 1];
        const ba = perm[perm[X + 1] + Y];
        const bb = perm[perm[X + 1] + Y + 1];

        const x1 = lerp(grad(aa, xf, yf), grad(ba, xf - 1, yf), u);
        const x2 = lerp(grad(ab, xf, yf - 1), grad(bb, xf - 1, yf - 1), u);
        return (lerp(x1, x2, v) + 1.5) / 3.0; // Normalizado ~[0, 1]
    }

    function fbm(x, y, octaves = 5) {
        let value = 0;
        let amplitude = 0.5;
        let frequency = 1;
        for (let i = 0; i < octaves; i++) {
            value += amplitude * noise2D(x * frequency, y * frequency);
            frequency *= 2.05;
            amplitude *= 0.5;
        }
        return value;
    }

    return { noise2D, fbm };
})();

/**
 * Cria um sprite pré-renderizado fotorrealista de Júpiter com:
 * - Cinturões e zonas com turbulência fluida
 * - Grande Mancha Vermelha com vórtice interno
 * - Escurecimento de borda (limb darkening) e terminador dia/noite
 */
function createJupiterSprite(radius) {
    const size = Math.ceil(radius * 2.8);
    const offscreen = document.createElement('canvas');
    offscreen.width = size;
    offscreen.height = size;
    const ctx = offscreen.getContext('2d');
    const cx = size / 2;
    const cy = size / 2;

    // 1. Halo atmosférico difuso
    const atmGlow = ctx.createRadialGradient(cx, cy, radius * 0.92, cx, cy, radius * 1.38);
    atmGlow.addColorStop(0, 'rgba(232, 184, 138, 0.16)');
    atmGlow.addColorStop(0.5, 'rgba(180, 120, 78, 0.05)');
    atmGlow.addColorStop(1, 'rgba(4, 6, 11, 0)');
    ctx.fillStyle = atmGlow;
    ctx.beginPath();
    ctx.arc(cx, cy, radius * 1.38, 0, Math.PI * 2);
    ctx.fill();

    // 2. Renderização pixel a pixel da esfera iluminada para realismo fotográfico
    const imgData = ctx.getImageData(0, 0, size, size);
    const data = imgData.data;

    // Direção da luz solar (vinda do canto superior esquerdo frontal)
    const lx = -0.58;
    const ly = -0.35;
    const lz = 0.73;

    // Inclinação axial
    const tilt = -0.16;
    const cosT = Math.cos(tilt);
    const sinT = Math.sin(tilt);

    // Paleta de faixas atmosféricas de Júpiter (RGB)
    const palette = [
        [92, 82, 76],    // Polo Norte
        [168, 148, 126], // Zona temperada norte
        [136, 86, 62],   // Cinturão temperado norte
        [226, 208, 184], // Zona tropical norte
        [152, 74, 48],   // Cinturão Equatorial Norte (NEB - marrom-avermelhado)
        [238, 224, 202], // Zona Equatorial (EZ - creme brilhante)
        [164, 82, 52],   // Cinturão Equatorial Sul (SEB)
        [222, 202, 176], // Zona tropical sul
        [124, 92, 72],   // Cinturão temperado sul
        [86, 78, 74]     // Polo Sul
    ];

    for (let py = 0; py < size; py++) {
        for (let px = 0; px < size; px++) {
            const dx = (px - cx) / radius;
            const dy = (py - cy) / radius;
            const r2 = dx * dx + dy * dy;

            if (r2 <= 1.0) {
                const dz = Math.sqrt(1.0 - r2);

                // Rotaciona coordenadas pelo eixo do planeta
                const rx = dx * cosT - dy * sinT;
                const ry = dx * sinT + dy * cosT;

                // Coordenadas esféricas (latitude e longitude)
                const lat = Math.asin(Math.max(-1, Math.min(1, ry))); // -PI/2 a PI/2
                const lon = Math.atan2(rx, dz);

                // Turbulência atmosférica (domain warping)
                const turb1 = NoiseGenerator.fbm(lon * 2.4 + 3.1, lat * 9.0, 5);
                const turb2 = NoiseGenerator.fbm(lon * 6.5 - turb1 * 1.8, lat * 18.0 + turb1 * 1.4, 4);

                // Latitude distorcida pelas correntes de jato
                const warpedLat = lat + (turb1 - 0.5) * 0.14 + (turb2 - 0.5) * 0.045;
                const normLat = Math.max(0, Math.min(0.999, (warpedLat + Math.PI / 2) / Math.PI));

                // Interpolação suave entre as faixas da paleta
                const scaledIdx = normLat * (palette.length - 1);
                const idx0 = Math.floor(scaledIdx);
                const idx1 = Math.min(palette.length - 1, idx0 + 1);
                const frac = scaledIdx - idx0;

                let r = palette[idx0][0] * (1 - frac) + palette[idx1][0] * frac;
                let g = palette[idx0][1] * (1 - frac) + palette[idx1][1] * frac;
                let b = palette[idx0][2] * (1 - frac) + palette[idx1][2] * frac;

                // Pequenos redemoinhos e filamentos de nuvens
                const detail = (turb2 - 0.5) * 38;
                r += detail;
                g += detail * 0.9;
                b += detail * 0.75;

                // Grande Mancha Vermelha (hemisfério sul: lat ~ -0.36 rad, lon ~ 0.28 rad)
                const grsLat = (lat - 0.36) / 0.135;
                const grsLon = (lon - 0.26) / 0.25;
                const grsDist = Math.sqrt(grsLat * grsLat + grsLon * grsLon);

                if (grsDist < 1.25) {
                    const swirlAngle = Math.atan2(grsLat, grsLon) + (1.25 - grsDist) * 3.5;
                    const vortexNoise = NoiseGenerator.fbm(
                        Math.cos(swirlAngle) * 2.5 + grsDist * 3,
                        Math.sin(swirlAngle) * 2.5,
                        4
                    );

                    // Colar claro ao redor da mancha
                    if (grsDist > 0.92) {
                        const collarFactor = 1 - Math.abs(grsDist - 1.08) / 0.18;
                        if (collarFactor > 0) {
                            r = r * (1 - collarFactor * 0.55) + 235 * (collarFactor * 0.55);
                            g = g * (1 - collarFactor * 0.55) + 220 * (collarFactor * 0.55);
                            b = b * (1 - collarFactor * 0.55) + 198 * (collarFactor * 0.55);
                        }
                    } else {
                        // Interior ocre-avermelhado da tempestade
                        const spotWeight = Math.pow(1 - grsDist / 0.92, 0.65);
                        const spotR = 198 + (vortexNoise - 0.5) * 45;
                        const spotG = 94 + (vortexNoise - 0.5) * 32;
                        const spotB = 64 + (vortexNoise - 0.5) * 22;

                        r = r * (1 - spotWeight) + spotR * spotWeight;
                        g = g * (1 - spotWeight) + spotG * spotWeight;
                        b = b * (1 - spotWeight) + spotB * spotWeight;
                    }
                }

                // Iluminação difusa solar + Limb Darkening (escurecimento atmosférico nas bordas)
                const ndotl = Math.max(0, dx * lx + dy * ly + dz * lz);
                const limb = Math.pow(dz, 0.38);
                const light = (0.04 + Math.pow(ndotl, 0.85) * 1.08) * limb;

                // Suavização anti-aliasing na borda externa do planeta
                const edgeAlpha = r2 > 0.97 ? Math.max(0, (1.0 - r2) / 0.03) : 1.0;

                const offset = (py * size + px) * 4;
                data[offset] = Math.max(0, Math.min(255, r * light));
                data[offset + 1] = Math.max(0, Math.min(255, g * light));
                data[offset + 2] = Math.max(0, Math.min(255, b * light));
                data[offset + 3] = Math.round(255 * edgeAlpha);
            }
        }
    }

    ctx.putImageData(imgData, 0, 0);
    return offscreen;
}

/**
 * Cria um sprite pré-renderizado fotorrealista de Saturno com:
 * - Atmosfera dourada em faixas suaves
 * - Sistema completo de anéis (Anel C, Anel B denso, Divisão de Cassini, Anel A e Divisão de Encke)
 * - Oclusão correta (anéis atrás do globo e na frente do globo) + sombra do planeta nos anéis
 */
function createSaturnSprite(radius) {
    const width = Math.ceil(radius * 5.6);
    const height = Math.ceil(radius * 3.2);
    const offscreen = document.createElement('canvas');
    offscreen.width = width;
    offscreen.height = height;
    const ctx = offscreen.getContext('2d');

    const cx = width / 2;
    const cy = height / 2;
    const tilt = -0.38; // Inclinação dos anéis
    const ringTiltRatio = 0.34; // Perspectiva elíptica dos anéis

    const imgData = ctx.createImageData(width, height);
    const data = imgData.data;

    const lx = -0.58;
    const ly = -0.35;
    const lz = 0.73;

    const cosT = Math.cos(-tilt);
    const sinT = Math.sin(-tilt);

    for (let py = 0; py < height; py++) {
        for (let px = 0; px < width; px++) {
            const rawDx = (px - cx) / radius;
            const rawDy = (py - cy) / radius;

            // Rotaciona para o referencial alinhado aos anéis de Saturno
            const dx = rawDx * cosT - rawDy * sinT;
            const dy = rawDx * sinT + rawDy * cosT;

            const r2 = dx * dx + dy * dy;
            const inPlanet = r2 <= 1.0;

            // Coordenadas no plano equatorial dos anéis
            const ringY = dy / ringTiltRatio;
            const ringDist = Math.sqrt(dx * dx + ringY * ringY);
            const inRings = ringDist >= 1.24 && ringDist <= 2.38;

            let finalR = 0, finalG = 0, finalB = 0, finalA = 0;

            // Calcula cor dos anéis se o pixel estiver na região dos anéis
            let ringR = 0, ringG = 0, ringB = 0, ringAlpha = 0;
            if (inRings) {
                // Micro-sulcos concêntricos de alta frequência
                const fineGrooves = Math.sin(ringDist * 145) * 0.08 + Math.sin(ringDist * 310) * 0.04;
                const noiseVal = NoiseGenerator.noise2D(ringDist * 28, 1.5) * 0.1;
                const profile = fineGrooves + noiseVal;

                if (ringDist < 1.48) {
                    // Anel C (translúcido e acinzentado)
                    ringAlpha = 0.16 + profile * 0.2;
                    ringR = 155; ringG = 144; ringB = 128;
                } else if (ringDist < 1.94) {
                    // Anel B (mais brilhante, denso e dourado-creme)
                    const bGrad = Math.sin(((ringDist - 1.48) / 0.46) * Math.PI);
                    ringAlpha = 0.58 + bGrad * 0.24 + profile * 0.3;
                    ringR = 224 + profile * 30;
                    ringG = 204 + profile * 25;
                    ringB = 168 + profile * 20;
                } else if (ringDist < 2.02) {
                    // Divisão de Cassini (lacuna escura nítida)
                    ringAlpha = 0.05;
                    ringR = 40; ringG = 38; ringB = 35;
                } else {
                    // Anel A (moderadamente brilhante) + Divisão de Encke em 2.27
                    const isEncke = Math.abs(ringDist - 2.27) < 0.014;
                    ringAlpha = isEncke ? 0.08 : (0.42 + profile * 0.25);
                    ringR = 198 + profile * 22;
                    ringG = 182 + profile * 20;
                    ringB = 154 + profile * 18;
                }

                // Sombra projetada pelo globo de Saturno na parte traseira direita dos anéis
                if (ringY < 0 && dx > 0.15) {
                    const shadowDist = Math.sqrt(Math.pow((dx - 0.55) / 0.85, 2) + Math.pow((ringY + 0.45) / 0.65, 2));
                    if (shadowDist < 1.0) {
                        const shadowSoft = Math.min(1, Math.pow(shadowDist, 3));
                        ringR *= (0.12 + 0.88 * shadowSoft);
                        ringG *= (0.12 + 0.88 * shadowSoft);
                        ringB *= (0.15 + 0.85 * shadowSoft);
                    }
                }

                ringAlpha = Math.max(0, Math.min(0.92, ringAlpha));
            }

            // Calcula cor do globo de Saturno
            let planetR = 0, planetG = 0, planetB = 0, planetA = 0;
            if (inPlanet) {
                const dz = Math.sqrt(1.0 - r2);
                const lat = Math.asin(Math.max(-1, Math.min(1, dy)));
                const turb = NoiseGenerator.fbm(dx * 2.0, lat * 12.0, 4);
                const bandWave = Math.sin(lat * 16 + turb * 1.4) * 0.5 + 0.5;

                // Tons suaves de ocre pálido, manteiga e dourado
                const baseR = 216 - Math.abs(lat) * 38 + bandWave * 18;
                const baseG = 194 - Math.abs(lat) * 34 + bandWave * 15;
                const baseB = 148 - Math.abs(lat) * 26 + bandWave * 10;

                const ndotl = Math.max(0, rawDx * lx + rawDy * ly + dz * lz);
                const limb = Math.pow(dz, 0.42);
                const light = (0.05 + Math.pow(ndotl, 0.85) * 1.05) * limb;

                planetR = baseR * light;
                planetG = baseG * light;
                planetB = baseB * light;
                planetA = r2 > 0.96 ? Math.max(0, (1.0 - r2) / 0.04) : 1.0;
            }

            // Composição de profundidade: anéis frontais (ringY > 0) ficam sobre o planeta;
            // anéis traseiros (ringY <= 0) ficam atrás do planeta.
            if (inPlanet && (!inRings || ringY <= 0)) {
                finalR = planetR;
                finalG = planetG;
                finalB = planetB;
                finalA = planetA;
            } else if (inPlanet && inRings && ringY > 0) {
                // Mistura anel semitransparente na frente do disco planetário
                finalR = ringR * ringAlpha + planetR * (1 - ringAlpha);
                finalG = ringG * ringAlpha + planetG * (1 - ringAlpha);
                finalB = ringB * ringAlpha + planetB * (1 - ringAlpha);
                finalA = Math.max(planetA, ringAlpha);
            } else if (inRings) {
                finalR = ringR;
                finalG = ringG;
                finalB = ringB;
                finalA = ringAlpha;
            }

            if (finalA > 0) {
                const offset = (py * width + px) * 4;
                data[offset] = Math.max(0, Math.min(255, finalR));
                data[offset + 1] = Math.max(0, Math.min(255, finalG));
                data[offset + 2] = Math.max(0, Math.min(255, finalB));
                data[offset + 3] = Math.round(255 * finalA);
            }
        }
    }

    ctx.putImageData(imgData, 0, 0);
    return offscreen;
}

/**
 * Inicializa o canvas com estrelas, constelações (Órion / Três Marias e Cruzeiro do Sul)
 * e os sprites fotorrealistas de Júpiter e Saturno.
 */
function initCosmosCanvas() {
    const canvas = document.getElementById('starfield');
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    let stars = [];
    let jupiterSprite = null;
    let saturnSprite = null;
    const starCount = 210;

    const starColors = [
        '248, 250, 252', // Branco estelar
        '186, 230, 253', // Azul gigante (Rigel)
        '199, 210, 254', // Índigo suave
        '253, 230, 138', // Amarelo solar
        '253, 186, 116'  // Supergigante alaranjada (Betelgeuse)
    ];

    function buildAssets() {
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const minDim = Math.min(canvas.width, canvas.height);
        const jupiterRadius = Math.max(72, Math.min(135, minDim * 0.125));
        const saturnRadius = Math.max(32, Math.min(62, minDim * 0.054));

        jupiterSprite = createJupiterSprite(jupiterRadius);
        saturnSprite = createSaturnSprite(saturnRadius);

        stars = [];
        for (let i = 0; i < starCount; i++) {
            const isBright = Math.random() > 0.86;
            stars.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                radius: isBright ? (Math.random() * 1.25 + 1.05) : (Math.random() * 0.9 + 0.25),
                alpha: isBright ? (Math.random() * 0.35 + 0.55) : (Math.random() * 0.45 + 0.2),
                minAlpha: isBright ? 0.45 : 0.15,
                maxAlpha: isBright ? 0.95 : 0.72,
                twinkleSpeed: (Math.random() * 0.009) + 0.002,
                direction: Math.random() > 0.5 ? 1 : -1,
                color: starColors[Math.floor(Math.random() * starColors.length)],
                hasGlow: isBright
            });
        }
    }

    function drawStar(x, y, radius, rgbColor, alpha, hasGlow = false) {
        if (hasGlow) {
            const glow = ctx.createRadialGradient(x, y, 0, x, y, radius * 5);
            glow.addColorStop(0, `rgba(${rgbColor}, ${alpha * 0.5})`);
            glow.addColorStop(1, `rgba(${rgbColor}, 0)`);
            ctx.fillStyle = glow;
            ctx.beginPath();
            ctx.arc(x, y, radius * 5, 0, Math.PI * 2);
            ctx.fill();
        }

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(${rgbColor}, ${alpha})`;
        ctx.fill();
    }

    function drawOrionConstellation(time) {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.46;
        const cy = h * 0.48;
        const scale = Math.min(w, h) * 0.0011;
        const pulse = Math.sin(time * 0.002) * 0.08;

        const orionStars = {
            betelgeuse: { x: cx - 75 * scale, y: cy - 115 * scale, r: 2.7, color: '253, 186, 116' },
            bellatrix:  { x: cx + 65 * scale, y: cy - 105 * scale, r: 2.2, color: '186, 230, 253' },
            // Cinturão de Órion (As Três Marias: Alnitak, Alnilam, Mintaka)
            alnitak:    { x: cx - 22 * scale, y: cy + 6 * scale,   r: 2.5, color: '224, 242, 254' },
            alnilam:    { x: cx,              y: cy,               r: 2.6, color: '240, 249, 255' },
            mintaka:    { x: cx + 22 * scale, y: cy - 6 * scale,   r: 2.4, color: '224, 242, 254' },
            saiph:      { x: cx - 60 * scale, y: cy + 120 * scale, r: 2.1, color: '186, 230, 253' },
            rigel:      { x: cx + 75 * scale, y: cy + 115 * scale, r: 2.8, color: '147, 197, 253' }
        };

        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.14)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(orionStars.betelgeuse.x, orionStars.betelgeuse.y);
        ctx.lineTo(orionStars.bellatrix.x, orionStars.bellatrix.y);
        ctx.lineTo(orionStars.mintaka.x, orionStars.mintaka.y);
        ctx.lineTo(orionStars.alnilam.x, orionStars.alnilam.y);
        ctx.lineTo(orionStars.alnitak.x, orionStars.alnitak.y);
        ctx.lineTo(orionStars.betelgeuse.x, orionStars.betelgeuse.y);

        ctx.moveTo(orionStars.alnitak.x, orionStars.alnitak.y);
        ctx.lineTo(orionStars.saiph.x, orionStars.saiph.y);
        ctx.lineTo(orionStars.rigel.x, orionStars.rigel.y);
        ctx.lineTo(orionStars.mintaka.x, orionStars.mintaka.y);
        ctx.stroke();
        ctx.restore();

        Object.values(orionStars).forEach(star => {
            drawStar(star.x, star.y, star.r, star.color, 0.88 + pulse, true);
        });
    }

    function drawSouthernCross(time) {
        const w = canvas.width;
        const h = canvas.height;
        const cx = w * 0.84;
        const cy = h * 0.76;
        const scale = Math.min(w, h) * 0.0009;
        const pulse = Math.cos(time * 0.0022) * 0.07;

        const crux = {
            acrux:  { x: cx,              y: cy + 55 * scale, r: 2.5, color: '186, 230, 253' },
            gacrux: { x: cx,              y: cy - 55 * scale, r: 2.3, color: '253, 186, 116' },
            mimosa: { x: cx - 42 * scale, y: cy - 8 * scale,  r: 2.4, color: '186, 230, 253' },
            imai:   { x: cx + 38 * scale, y: cy - 5 * scale,  r: 2.0, color: '226, 232, 240' },
            introm: { x: cx + 16 * scale, y: cy + 16 * scale, r: 1.5, color: '253, 230, 138' }
        };

        ctx.save();
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.13)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(crux.gacrux.x, crux.gacrux.y);
        ctx.lineTo(crux.acrux.x, crux.acrux.y);
        ctx.moveTo(crux.mimosa.x, crux.mimosa.y);
        ctx.lineTo(crux.imai.x, crux.imai.y);
        ctx.stroke();
        ctx.restore();

        Object.values(crux).forEach(star => {
            drawStar(star.x, star.y, star.r, star.color, 0.82 + pulse, true);
        });
    }

    function animate(time = 0) {
        ctx.clearRect(0, 0, canvas.width, canvas.height);

        // 1. Campo estelar
        stars.forEach(star => {
            star.alpha += star.twinkleSpeed * star.direction;
            if (star.alpha >= star.maxAlpha || star.alpha <= star.minAlpha) {
                star.direction *= -1;
            }
            drawStar(star.x, star.y, star.radius, star.color, star.alpha, star.hasGlow);
        });

        // 2. Constelações (Órion / Três Marias e Cruzeiro do Sul)
        drawOrionConstellation(time);
        drawSouthernCross(time);

        // 3. Saturno fotorrealista no canto inferior esquerdo
        if (saturnSprite) {
            const sx = canvas.width * 0.12 - saturnSprite.width / 2;
            const sy = canvas.height * 0.80 - saturnSprite.height / 2;
            ctx.drawImage(saturnSprite, sx, sy);
        }

        // 4. Júpiter fotorrealista no canto superior direito
        if (jupiterSprite) {
            const jx = canvas.width * 0.86 - jupiterSprite.width / 2;
            const jy = canvas.height * 0.22 - jupiterSprite.height / 2;
            ctx.drawImage(jupiterSprite, jx, jy);
        }

        requestAnimationFrame(animate);
    }

    let resizeTimeout;
    window.addEventListener('resize', () => {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(buildAssets, 150);
    });

    buildAssets();
    requestAnimationFrame(animate);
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
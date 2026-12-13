

// ========================================
// 1. LOGIN CONFIGURATION
// ========================================

const API_URL = import.meta.env.DEV
    ? 'http://localhost:3000'
    : '';

const password = document.getElementById('password');
const email = document.getElementById('email');

const togglePassword = document.getElementById(
    'toggle-password'
);

const loginForm = document.getElementById('login-form');
const loginStatus = document.getElementById('login-status');
const loginBtn = document.getElementById('login-btn');


// ========================================
// 2. SHOW AND HIDE PASSWORD
// ========================================

togglePassword.addEventListener('click', () => {

    const isHidden = password.type === 'password';

    password.type = isHidden ? 'text' : 'password';

    togglePassword.textContent =
        isHidden ? 'Hide' : 'Show';
});


// ========================================
// 3. LOGIN FORM
// ========================================

loginForm.addEventListener('submit', async event => {

    event.preventDefault();

    loginStatus.hidden = false;

    loginBtn.disabled = true;
    loginBtn.textContent = 'Authenticating...';

    loginStatus.textContent =
        'Verifying institution credentials...';

    loginStatus.style.color = '#00d9ff';

    try {

        const response = await fetch(
            `${API_URL}/api/login`,
            {
                method: 'POST',

                headers: {
                    'Content-Type': 'application/json'
                },

                body: JSON.stringify({
                    email: email.value.trim(),
                    password: password.value
                })
            }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {

            throw new Error(
                data.message || 'Login failed'
            );
        }

        sessionStorage.setItem(
            'certishield_token',
            data.token
        );

        loginStatus.textContent =
            'Authentication successful! Redirecting...';

        loginStatus.style.color = '#86efac';

        window.location.href = './dashboard.html';

    } catch (error) {

        loginStatus.textContent =
            error.message;

        loginStatus.style.color = '#f87171';

    } finally {

        loginBtn.disabled = false;
        loginBtn.textContent = 'Secure Login';
    }
});


// ========================================
// 4. STARFIELD BACKGROUND
// ========================================

const canvas = document.getElementById('starfield');
const ctx = canvas.getContext('2d');

const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
).matches;

const starSettings = {

    count: 300,

    twinkleSpeed: 1.4,

    movementSpeed: 0.17,

    maxSize: 1.6,

    glow: 18
};

let stars = [];
let width;
let height;

const colors = [
    '#ffffff',
    '#67e8f9',
    '#00d9ff',
    '#b39bff'
];

function createStars() {

    width = window.innerWidth;
    height = window.innerHeight;

    const pixelRatio = Math.min(
        window.devicePixelRatio, 2
    );

    canvas.width = width * pixelRatio;
    canvas.height = height * pixelRatio;

    ctx.setTransform(
        pixelRatio, 0, 0, pixelRatio, 0, 0
    );

    stars = [];

    for (let i = 0; i < starSettings.count; i++) {

        stars.push({

            x: Math.random() * width,

            y: Math.random() * height,

            radius: Math.random() *
                starSettings.maxSize + 0.2,

            phase: Math.random() * Math.PI * 2,

            speed: Math.random() + 0.5,

            color: colors[
                Math.floor(Math.random() * colors.length)
            ]
        });
    }
}

function animateStars(timestamp) {

    const time = reducedMotion ? 0 : timestamp / 1000;

    ctx.clearRect(0, 0, width, height);

    stars.forEach(star => {

        const brightness = 0.15 + 0.7 * (

            0.5 + 0.5 * Math.sin(

                time *
                starSettings.twinkleSpeed *
                star.speed +
                star.phase
            )
        );

        ctx.globalAlpha = brightness;

        ctx.fillStyle = star.color;

        ctx.shadowColor = star.color;

        ctx.shadowBlur = star.radius > 1.2
            ? starSettings.glow
            : 0;

        ctx.beginPath();

        ctx.arc(
            star.x,
            star.y,
            star.radius,
            0,
            Math.PI * 2
        );

        ctx.fill();

        if (!reducedMotion) {

            star.y -= starSettings.movementSpeed;

            if (star.y < -5) {

                star.y = height + 5;
                star.x = Math.random() * width;
            }
        }
    });

    ctx.globalAlpha = 1;
    ctx.shadowBlur = 0;

    if (!reducedMotion) {
        requestAnimationFrame(animateStars);
    }
}

createStars();

requestAnimationFrame(animateStars);

window.addEventListener('resize', () => {

    createStars();

    if (reducedMotion) {
        animateStars(0);
    }
});


// 1. SELECT HTML ELEMENTS
const API_URL = import.meta.env.DEV
    ? 'http://localhost:3000'
    : '';

const token = sessionStorage.getItem('certishield_token');

function redirectToLogin() {
    sessionStorage.removeItem('certishield_token');
    window.location.replace('./login.html');
}

if (!token) {
    redirectToLogin();
}

async function authenticatedFetch(endpoint, options = {}) {

    const response = await fetch(
        `${API_URL}${endpoint}`,
        {
            ...options,
            headers: {
                ...options.headers,
                Authorization: `Bearer ${token}`
            }
        }
    );

    if (response.status === 401) {
        redirectToLogin();
        throw new Error('Session expired. Please login again.');
    }

    return response;
}

const fileInput = document.getElementById('certificate-file');

const browseBtn = document.getElementById('browse-btn');

const dropZone = document.getElementById('drop-zone');

const fileName = document.getElementById('file-name');

const certificateForm = document.getElementById('certificate-form');

const secureResult = document.getElementById('secure-result');

const downloadBtn = document.getElementById('download-btn');

let selectedFile = null;


// 2. DISPLAY RESULT MESSAGES

function showResult(message, type) {

    secureResult.hidden = false;

    secureResult.className = type;

    secureResult.textContent = message;
}


// 3. OPEN FILE EXPLORER

browseBtn.addEventListener('click', () => {

    fileInput.click();

});


// 4. HANDLE SELECTED PDF

async function handleFile(file) {

    selectedFile = null;

    secureResult.hidden = true;

    downloadBtn.hidden = true;

    fileName.textContent = 'No file selected';

    if (!file) {
        return;
    }

    // CHECK FILE EXTENSION

    if (!file.name.toLowerCase().endsWith('.pdf')) {

        showResult(
            'Please upload a valid PDF certificate.',
            'error'
        );

        return;
    }

    // CHECK FILE SIZE (MAXIMUM 10 MB)

    if (file.size > 10 * 1024 * 1024) {

        showResult(
            'File size must be less than or equal to 10 MB.',
            'error'
        );

        return;
    }

    // CHECK PDF HEADER

    const header = await file.slice(0, 5).text();

    if (header !== '%PDF-') {

        showResult(
            'The selected file does not have a valid PDF header.',
            'error'
        );

        return;
    }

    selectedFile = file;

    const fileSize = (file.size / 1024).toFixed(2);

    fileName.textContent =
        file.name + ' | ' + fileSize + ' KB';

    showResult(
        'PDF selected successfully. Enter certificate details.',
        'success'
    );
}


// 5. FILE INPUT EVENT

fileInput.addEventListener('change', () => {

    handleFile(fileInput.files[0]);

});


// 6. DRAG AND DROP FUNCTIONALITY

dropZone.addEventListener('dragover', event => {

    event.preventDefault();

    dropZone.classList.add('drag-over');

});

dropZone.addEventListener('dragleave', () => {

    dropZone.classList.remove('drag-over');

});

dropZone.addEventListener('drop', event => {

    event.preventDefault();

    dropZone.classList.remove('drag-over');

    const file = event.dataTransfer.files[0];

    handleFile(file);

});



certificateForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!selectedFile) {
        showResult("Please upload a PDF certificate.", "error");
        return;
    }

    const secureButton = document.getElementById("secure-btn");

    const formData = new FormData();

    formData.append("certificate", selectedFile);
    formData.append("studentName",
        document.getElementById("student-name").value);
    formData.append("institutionName",
        document.getElementById("institution-name").value);
    formData.append("courseName",
        document.getElementById("course-name").value);
    formData.append("issueDate",
        document.getElementById("issue-date").value);

    secureButton.disabled = true;
    secureButton.textContent = "Securing Certificate...";
    downloadBtn.hidden = true;

    showResult("Processing and digitally signing your certificate...", "warning");

    try {
        const response = await authenticatedFetch(
    "/api/issue",
    {
        method: "POST",
        body: formData
    }
);

        const data = await response.json();

        if (!response.ok || !data.success) {
            throw new Error(data.message || "Processing failed");
        }

        const binary = atob(data.pdf);

        const bytes = Uint8Array.from(
            binary,
            char => char.charCodeAt(0)
        );

        const blob = new Blob(
            [bytes],
            { type: "application/pdf" }
        );

        showResult(
            "Certificate secured successfully!\n\n" +
            "Certificate ID: " + data.certificateID +
            "\n\nSHA-256 Hash: " + data.hash +
            "\n\nDigital signature generated." +
            "\nQR verification enabled.",
            "success"
        );

        downloadBtn.hidden = false;
        loadDashboard();

        downloadBtn.onclick = () => {
            const url = URL.createObjectURL(blob);

            const link = document.createElement("a");
            link.href = url;
            link.download = data.certificateID + ".pdf";
            link.click();

            setTimeout(() => URL.revokeObjectURL(url), 1000);
        };

    } catch (error) {
        showResult(error.message, "error");
    } finally {
        secureButton.disabled = false;
        secureButton.textContent = "Secure Certificate";
    }
});



// 8. SIDEBAR NAVIGATION

const navLinks = document.querySelectorAll(
    '.sidebar-nav a[href^="#"]'
);

navLinks.forEach(link => {

    link.addEventListener('click', () => {

        navLinks.forEach(item => {

            item.classList.remove('active');

        });

        link.classList.add('active');

    });

});
// 9. FULL-SCREEN STARFIELD
// ====================================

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

// DASHBOARD STATISTICS AND CERTIFICATE HISTORY

async function loadDashboard() {

    try {

        const response = await authenticatedFetch(
    '/api/certificates'
);

        if (!response.ok) {
            throw new Error('Unable to load dashboard');
        }

        const data = await response.json();

        // UPDATE STATISTICS

        document.getElementById('total-count')
            .textContent = data.total;

        document.getElementById('secured-count')
            .textContent = data.secured;

        document.getElementById('revoked-count')
            .textContent = data.revoked;


        // UPDATE CERTIFICATE HISTORY

        const certificateList = document.getElementById(
            'certificate-list'
        );

        certificateList.replaceChildren();

        if (data.certificates.length === 0) {

            const row = certificateList.insertRow();
            const cell = row.insertCell();

            cell.colSpan = 6;
            cell.textContent = 'No certificates issued yet.';

            return;
        }

        data.certificates.slice().reverse().forEach(cert => {

            const row = certificateList.insertRow();

            row.insertCell().textContent =
                cert.certificateID;

            row.insertCell().textContent =
    cert.studentName || 'Not recorded';

row.insertCell().textContent =
    cert.courseName || 'Not recorded';

            row.insertCell().textContent =
                new Date(cert.issuedAt).toLocaleDateString('en-IN');

            const statusCell = row.insertCell();

            statusCell.textContent = cert.revoked
                ? 'Revoked'
                : 'Secured';

            statusCell.style.color = cert.revoked
                ? '#f87171'
                : '#86efac';

            const actionCell = row.insertCell();

            const verifyLink = document.createElement('a');

            verifyLink.textContent = 'Verify';

            verifyLink.href =
                './verify.html?id=' +
                encodeURIComponent(cert.certificateID);

            verifyLink.style.color = '#00d9ff';

            actionCell.appendChild(verifyLink);

        });

    } catch (error) {

        console.error('Dashboard error:', error);

    }
}

loadDashboard();
const exitBtn = document.getElementById('exit-btn');

if (exitBtn) {

    exitBtn.textContent = 'Logout';

    exitBtn.addEventListener('click', async event => {

        event.preventDefault();

        try {

            await authenticatedFetch('/api/logout', {
                method: 'POST'
            });

        } catch (error) {

            console.error(error);

        } finally {

            redirectToLogin();
        }
    });
}

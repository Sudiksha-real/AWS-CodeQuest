
// ====================================
// 1. SELECT HTML ELEMENTS
// ====================================
import { Html5Qrcode } from 'html5-qrcode';
const tabs = document.querySelectorAll('.tab');
const panels = document.querySelectorAll('.method-panel');

const fileInput = document.getElementById('certificate-file');
const browseBtn = document.getElementById('browse-btn');
const dropZone = document.getElementById('drop-zone');
const fileName = document.getElementById('file-name');

const verifyBtn = document.getElementById(
    'verify-certificate-btn'
);

const result = document.getElementById(
    'verification-result'
);

let selectedMethod = 'upload';
let selectedFile = null;


// ====================================
// 2. TAB SWITCHING
// ====================================

tabs.forEach(tab => {

    tab.addEventListener('click', () => {

        tabs.forEach(item => {
            item.classList.remove('active');
        });

        panels.forEach(panel => {
            panel.hidden = true;
        });

        tab.classList.add('active');

        selectedMethod = tab.dataset.method;

        document.getElementById(
            selectedMethod
        ).hidden = false;

        result.hidden = true;
    });
});


// ====================================
// 3. BROWSE FILES
// ====================================

browseBtn.addEventListener('click', () => {
    fileInput.click();
});

fileInput.addEventListener('change', () => {

    if (fileInput.files.length > 0) {
        handleFile(fileInput.files[0]);
    }
});


// ====================================
// 4. DRAG AND DROP
// ====================================

dropZone.addEventListener('dragover', event => {

    event.preventDefault();

    dropZone.classList.add('dragover');
});

dropZone.addEventListener('dragleave', () => {

    dropZone.classList.remove('dragover');
});

dropZone.addEventListener('drop', event => {

    event.preventDefault();

    dropZone.classList.remove('dragover');

    const file = event.dataTransfer.files[0];

    if (file) {
        handleFile(file);
    }
});


// ====================================
// 5. FILE VALIDATION
// ====================================

function handleFile(file) {

    selectedFile = null;
    fileName.textContent = 'No file selected';

    if (!file.name.toLowerCase().endsWith('.pdf')) {

        showResult(
            'Please upload a PDF certificate.',
            'error'
        );

        return;
    }

    if (file.size > 10 * 1024 * 1024) {

        showResult(
            'File size must be below 10 MB.',
            'error'
        );

        return;
    }

    selectedFile = file;

    fileName.textContent =
        file.name + ' • ' +
        (file.size / 1024).toFixed(1) + ' KB';

    result.hidden = true;
}


// ====================================
// 6. DISPLAY RESULT
// ====================================

function showResult(message, type) {

    result.hidden = false;

    result.className = type;

    result.textContent = message;
}



// 7. VERIFY BUTTON

const API_URL = import.meta.env.DEV
    ? 'http://localhost:3000'
    : '';

// VERIFY CERTIFICATE BY ID

async function verifyById(id) {

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
        showResult('Please enter a valid certificate ID.', 'error');
        return;
    }

    const response = await fetch(
        `${API_URL}/api/certificate/${encodeURIComponent(id)}`
    );

    const data = await response.json();

    if (response.status === 404) {
        showResult(
            'Certificate not registered in our database.',
            'error'
        );
        return;
    }

    if (!response.ok) {
        throw new Error('Certificate lookup failed.');
    }

    if (data.revoked) {
        showResult(
            'WARNING: This certificate has been revoked.',
            'error'
        );
        return;
    }

    if (data.found) {

        showResult(
            'CERTIFICATE RECORD FOUND\n\n' +
            'Certificate ID: ' + data.certificateID +
            '\n\nRegistered: Yes' +
            '\nRevoked: No' +
            '\n\nUpload the PDF to verify its digital signature and document integrity.',
            'success'
        );

    } else {

        showResult(
            'Certificate not found.',
            'error'
        );
    }
}


// VERIFY BUTTON EVENT

verifyBtn.addEventListener('click', async () => {

    verifyBtn.disabled = true;
    verifyBtn.textContent = 'Verifying Certificate...';

    try {

        // METHOD 1: PDF UPLOAD

        if (selectedMethod === 'upload') {

            if (!selectedFile) {

                showResult(
                    'Please upload a PDF certificate first.',
                    'warning'
                );

                return;
            }

            const formData = new FormData();

            formData.append(
                'certificate',
                selectedFile
            );

            const response = await fetch(
                `${API_URL}/api/verify`,
                {
                    method: 'POST',
                    body: formData
                }
            );

            const data = await response.json();

            if (!response.ok) {
                throw new Error(
                    data.message || 'Verification failed.'
                );
            }

            if (data.revoked) {

                showResult(
                    'WARNING: Certificate has been revoked.',
                    'error'
                );

            } else if (
                data.genuine &&
                data.hashMatch &&
                data.signatureValid
            ) {

                showResult(
                    'CERTIFICATE VERIFIED SUCCESSFULLY\n\n' +
                    'Certificate ID: ' + data.certificateID +
                    '\n\nSHA-256 Hash: MATCHED' +
                    '\nDigital Signature: VALID' +
                    '\nRevocation Status: NOT REVOKED' +
                    '\nDocument Integrity: CONFIRMED' +
                    '\n\nThis PDF matches the registered certificate.',
                    'success'
                );

            } else {

                showResult(
                    'CERTIFICATE VERIFICATION FAILED\n\n' +
                    (data.message ||
                    'Hash or digital signature verification failed.') +
                    '\n\nThe document may be altered or unregistered.',
                    'error'
                );
            }

        }

        // METHOD 2: CERTIFICATE ID

        else if (selectedMethod === 'id') {

            const certificateId = document
                .getElementById('certificate-id')
                .value.trim();

            await verifyById(certificateId);
        }

        // METHOD 3: QR CODE

        else if (selectedMethod === 'qr') {

            if (!qrCertificateId) {

                showResult(
                    'Please scan or upload a QR code first.',
                    'warning'
                );

                return;
            }

            await verifyById(qrCertificateId);
        }

    } catch (error) {

        console.error(error);

        showResult(
            'Verification could not be completed. ' +
            'Please ensure the backend server is running.',
            'error'
        );

    } finally {

        verifyBtn.disabled = false;
        verifyBtn.textContent = 'Verify Certificate';
    }
});


// ====================================
// 8. FUNCTIONAL QR SCANNER
// ====================================

const qrScanner = new Html5Qrcode('qr-reader');

const scanBtn = document.getElementById('scan-btn');
const stopScanBtn = document.getElementById('stop-scan-btn');
const qrUploadBtn = document.getElementById('qr-upload-btn');
const qrImage = document.getElementById('qr-image');
const qrStatus = document.getElementById('qr-status');

let scannerRunning = false;
let scannerBusy = false;
let qrCertificateId = '';


// STOP CAMERA

async function stopScanner() {

    if (scannerRunning) {

        await qrScanner.stop();

        scannerRunning = false;
    }

    scanBtn.hidden = false;
    stopScanBtn.hidden = true;
}


// PROCESS QR DATA

async function processQR(decodedText) {

    qrCertificateId = '';

    await stopScanner();

    let id = decodedText.trim();

    try {

        const url = new URL(decodedText);

        id = url.searchParams.get('id') || '';

    } catch {

        // QR contains a plain certificate ID.
    }

    if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {

        qrStatus.textContent = 'Invalid certificate QR';

        showResult(
            'This QR does not contain a supported certificate ID.',
            'error'
        );

        return;
    }

    qrCertificateId = id;

    document.getElementById(
        'certificate-id'
    ).value = id;

    qrStatus.textContent = 'QR successfully decoded';

    showResult(
    'QR successfully scanned!\n\n' +
    'Certificate ID: ' + id +
    '\n\nClick Verify Certificate to check the registered record.',
    'success'
);
}


// START CAMERA

scanBtn.addEventListener('click', async () => {

    if (scannerBusy || scannerRunning) return;

    scannerBusy = true;
    scanBtn.disabled = true;
    qrUploadBtn.disabled = true;

    qrCertificateId = '';

    qrStatus.textContent = 'Starting camera...';

    try {

        await qrScanner.start(

            { facingMode: 'environment' },

            {
                fps: 10,
                qrbox: { width: 200, height: 200 }
            },

            async decodedText => {

                if (!scannerRunning || scannerBusy) return;

                scannerBusy = true;

                try {
                    await processQR(decodedText);
                } finally {
                    scannerBusy = false;
                }
            },

            () => {}
        );

        scannerRunning = true;

        if (selectedMethod !== 'qr') {
            await stopScanner();
            return;
        }

        scanBtn.hidden = true;
        stopScanBtn.hidden = false;

        qrStatus.textContent =
            'Position the QR code inside the frame';

    } catch (error) {

        qrStatus.textContent = 'Camera unavailable';

        showResult(
            'Unable to access camera. Check permissions or upload a QR image.',
            'warning'
        );

    } finally {

        scannerBusy = false;
        scanBtn.disabled = false;
        qrUploadBtn.disabled = false;
    }
});


// STOP CAMERA BUTTON

stopScanBtn.addEventListener('click', async () => {

    await stopScanner();

    qrStatus.textContent = 'Camera stopped';
});


// UPLOAD QR IMAGE

qrUploadBtn.addEventListener('click', () => {

    qrImage.click();
});

qrImage.addEventListener('change', async () => {

    const file = qrImage.files[0];

    if (!file || scannerBusy) return;

    scannerBusy = true;
    qrCertificateId = '';

    try {

        await stopScanner();

        qrStatus.textContent = 'Analyzing QR image...';

        const decodedText = await qrScanner.scanFile(
            file,
            true
        );

        await processQR(decodedText);

    } catch (error) {

        qrStatus.textContent = 'QR detection failed';

        showResult(
            'No readable QR code was found in the image.',
            'error'
        );

    } finally {

        scannerBusy = false;
        qrImage.value = '';
    }
});


// STOP CAMERA WHEN SWITCHING TABS

tabs.forEach(tab => {

    tab.addEventListener('click', async () => {

        if (tab.dataset.method !== 'qr') {

            await stopScanner();
        }
    });
});

// ====================================




// ====================================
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


// 10. AUTOMATIC VERIFICATION FROM QR LINK

const urlParams = new URLSearchParams(
    window.location.search
);

const incomingId = urlParams.get('id');

if (incomingId) {

    const idTab = document.querySelector(
        '.tab[data-method="id"]'
    );

    if (idTab) {

        idTab.click();

        document.getElementById(
            'certificate-id'
        ).value = incomingId;

        verifyBtn.click();
    }
}

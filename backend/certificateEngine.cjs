
const crypto = require("node:crypto");
const QRCode = require("qrcode");
const { PDFDocument } = require("pdf-lib");

// Generate a unique certificate ID
function generateID() {
    return crypto.randomUUID();
}

// Generate SHA-256 hash
function generateHash(pdfBytes) {
    return crypto
        .createHash("sha256")
        .update(pdfBytes)
        .digest("hex");
}

// Generate QR and embed it into PDF
async function prepareCertificate(pdfBytes, baseURL) {

    const certificateID = generateID();

    const verificationURL =
    `${baseURL}/verify.html?id=${certificateID}`;

    const qrImage = await QRCode.toBuffer(
        verificationURL
    );

    const pdfDoc = await PDFDocument.load(pdfBytes);

    // Add a verification page
    const page = pdfDoc.addPage([595, 842]);

    const embeddedQR = await pdfDoc.embedPng(qrImage);

    page.drawText("CertiShield - Verification", {
        x: 50,
        y: 770,
        size: 24
    });

    page.drawImage(embeddedQR, {
        x: 50,
        y: 550,
        width: 180,
        height: 180
    });

    page.drawText(`Certificate ID: ${certificateID}`, {
        x: 50,
        y: 510,
        size: 12
    });

    const finalPDF = Buffer.from(await pdfDoc.save());

    const hash = generateHash(finalPDF);

    return {
        certificateID,
        verificationURL,
        finalPDF,
        hash
    };
}

module.exports = {
    generateID,
    generateHash,
    prepareCertificate
};

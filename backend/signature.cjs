
const crypto = require("node:crypto");
const fs = require("node:fs");

// Load cryptographic keys
const path = require("node:path");

const privateKey = fs.readFileSync(
    path.join(__dirname, "private.pem")
);

const publicKey = fs.readFileSync(
    path.join(__dirname, "public.pem")
);

const options = {
    padding: crypto.constants.RSA_PKCS1_PSS_PADDING,
    saltLength: 32
};

// Digitally sign a certificate
function signCertificate(pdfBytes) {
    return crypto.sign("sha256", pdfBytes, {
        key: privateKey,
        ...options
    });
}

// Verify a certificate's signature
function verifySignature(pdfBytes, signature) {
    return crypto.verify("sha256", pdfBytes, {
        key: publicKey,
        ...options
    }, signature);
}

module.exports = {
    signCertificate,
    verifySignature
};

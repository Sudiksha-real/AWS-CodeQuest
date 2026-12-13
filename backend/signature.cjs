const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");

// Load private key from environment or local file

const privateKey = process.env.RSA_PRIVATE_KEY
    ? Buffer.from(process.env.RSA_PRIVATE_KEY, "base64")
    : fs.readFileSync(
        path.join(__dirname, "private.pem")
    );

// Derive public key from private key

const publicKey = crypto.createPublicKey(privateKey);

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
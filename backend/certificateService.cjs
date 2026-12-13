
const {
    prepareCertificate,
    generateHash
} = require("./certificateEngine.cjs");

const {
    signCertificate,
    verifySignature
} = require("./signature.cjs");

// Issue a new certificate
async function issueCertificate(pdfBytes, baseURL) {

    const result = await prepareCertificate(
        pdfBytes, baseURL
    );

    const signature = signCertificate(result.finalPDF);

    return {
        certificateID: result.certificateID,
        verificationURL: result.verificationURL,
        finalPDF: result.finalPDF,
        hash: result.hash,
        signature: signature.toString("base64"),
        issuedAt: new Date().toISOString(),
        revoked: false
    };
}

// Verify an uploaded certificate
function verifyCertificate(pdfBytes, record) {

    const hashMatch =
        generateHash(pdfBytes) === record.hash;

    const signatureValid = verifySignature(
        pdfBytes,
        Buffer.from(record.signature, "base64")
    );

    return {
        certificateID: record.certificateID,
        hashMatch,
        signatureValid,
        revoked: record.revoked,
        genuine: hashMatch &&
                 signatureValid &&
                 record.revoked === false
    };
}

module.exports = {
    issueCertificate,
    verifyCertificate
};

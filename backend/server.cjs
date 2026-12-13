
const express = require("express");
const multer = require("multer");
const cors = require("cors");
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");

const {
    issueCertificate,
    verifyCertificate
} = require("./certificateService.cjs");

const app = express();
const PORT = process.env.PORT || 3000;

const BASE_URL =
    process.env.PUBLIC_BASE_URL ||
    process.env.RENDER_EXTERNAL_URL ||
    "http://localhost:5173";

app.use(cors({
    origin: BASE_URL
}));

app.use(express.json());


// ========================================
// 1. AUTHENTICATION
// ========================================

const ADMIN_EMAIL = process.env.ADMIN_EMAIL;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD;

const sessions = new Map();

app.post("/api/login", (req, res) => {

    const { email, password } = req.body;

    if (
        !ADMIN_EMAIL ||
        !ADMIN_PASSWORD ||
        email !== ADMIN_EMAIL ||
        password !== ADMIN_PASSWORD
    ) {
        return res.status(401).json({
            message: "Invalid email or password"
        });
    }

    const token = crypto
        .randomBytes(32)
        .toString("hex");

    sessions.set(
        token,
        Date.now() + 3600000
    );

    res.json({
        success: true,
        token
    });
});

function requireAuth(req, res, next) {

    const token =
        req.headers.authorization?.split(" ")[1];

    const expiry = sessions.get(token);

    if (!expiry || Date.now() >= expiry) {

        sessions.delete(token);

        return res.status(401).json({
            message: "Unauthorized. Please login."
        });
    }

    next();
}

app.post("/api/logout", requireAuth, (req, res) => {

    const token =
        req.headers.authorization.split(" ")[1];

    sessions.delete(token);

    res.json({ success: true });
});


// ========================================
// 2. FILE UPLOAD CONFIGURATION
// ========================================

const upload = multer({
    storage: multer.memoryStorage(),
    limits: {
        fileSize: 10 * 1024 * 1024
    }
});


// ========================================
// 3. DATABASE
// ========================================

const DATA_DIR = path.join(__dirname, "data");

const DB_FILE = path.join(
    DATA_DIR,
    "certificates.json"
);

fs.mkdirSync(DATA_DIR, {
    recursive: true
});

if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, "[]");
}

function readRecords() {

    return JSON.parse(
        fs.readFileSync(DB_FILE, "utf8")
    );
}

function saveRecords(records) {

    fs.writeFileSync(
        DB_FILE,
        JSON.stringify(records, null, 2)
    );
}


// ========================================
// 4. DASHBOARD STATISTICS AND HISTORY
// ========================================

app.get("/api/certificates", requireAuth, (req, res) => {

    const records = readRecords();

    const certificates = records.map(record => ({

        certificateID: record.certificateID,

        studentName: record.studentName,

        institutionName: record.institutionName,

        courseName: record.courseName,

        issueDate: record.issueDate,

        issuedAt: record.issuedAt,

        revoked: Boolean(record.revoked)

    }));

    res.json({

        total: certificates.length,

        secured: certificates.filter(
            item => !item.revoked
        ).length,

        revoked: certificates.filter(
            item => item.revoked
        ).length,

        certificates
    });
});


// ========================================
// 5. SERVER HEALTH
// ========================================

app.get("/api/health", (req, res) => {

    res.json({
        status: "online",
        service: "CertiShield Engine"
    });
});


// ========================================
// 6. ISSUE CERTIFICATE
// ========================================

app.post(
    "/api/issue",

    requireAuth,

    upload.single("certificate"),

    async (req, res) => {

        try {

            if (
                !req.file ||
                req.file.buffer
                    .subarray(0, 5)
                    .toString() !== "%PDF-"
            ) {
                return res.status(400).json({
                    message: "Valid PDF required"
                });
            }

            const studentName =
                String(req.body.studentName || "").trim();

            const institutionName =
                String(req.body.institutionName || "").trim();

            const courseName =
                String(req.body.courseName || "").trim();

            const issueDate =
                String(req.body.issueDate || "").trim();

            if (
                !studentName ||
                !institutionName ||
                !courseName ||
                !issueDate
            ) {
                return res.status(400).json({
                    message: "All certificate details are required"
                });
            }

            const result = await issueCertificate(
                req.file.buffer,
                BASE_URL
            );

            const { finalPDF, ...record } = result;

            record.studentName = studentName;
            record.institutionName = institutionName;
            record.courseName = courseName;
            record.issueDate = issueDate;

            const records = readRecords();

            records.push(record);

            saveRecords(records);

            res.json({

                success: true,

                certificateID: record.certificateID,

                hash: record.hash,

                verificationURL: record.verificationURL,

                pdf: Buffer.from(finalPDF).toString("base64")

            });

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Certificate processing failed"
            });
        }
    }
);


// ========================================
// 7. VERIFY CERTIFICATE BY ID
// ========================================

app.get("/api/certificate/:id", (req, res) => {

    const record = readRecords().find(
        item => item.certificateID === req.params.id
    );

    if (!record) {

        return res.status(404).json({

            found: false,

            message: "Certificate not registered"

        });
    }

    res.json({

        found: true,

        certificateID: record.certificateID,

        issuedAt: record.issuedAt,

        revoked: Boolean(record.revoked)

    });
});


// ========================================
// 8. VERIFY UPLOADED PDF
// ========================================

app.post(
    "/api/verify",

    upload.single("certificate"),

    (req, res) => {

        try {

            if (!req.file) {

                return res.status(400).json({
                    message: "PDF required"
                });
            }

            const records = readRecords();

            const record = records.find(
                item => verifyCertificate(
                    req.file.buffer,
                    item
                ).hashMatch
            );

            if (!record) {

                return res.json({

                    genuine: false,

                    message:
                        "No matching registered PDF. File may be modified or unregistered."

                });
            }

            res.json(
                verifyCertificate(
                    req.file.buffer,
                    record
                )
            );

        } catch (error) {

            console.error(error);

            res.status(500).json({
                message: "Verification failed"
            });
        }
    }
);


// ========================================
// 9. SERVE FRONTEND AFTER DEPLOYMENT
// ========================================

app.use(
    express.static(
        path.join(__dirname, "..", "dist")
    )
);


// ========================================
// 10. ERROR HANDLING
// ========================================

app.use((error, req, res, next) => {

    console.error(error);

    res.status(400).json({
        message: "Invalid upload or file too large"
    });
});


// ========================================
// 11. START SERVER
// ========================================

app.listen(
    PORT,

    process.env.HOST || "127.0.0.1",

    () => {

        console.log("CertiShield Backend is running");

        console.log(`http://localhost:${PORT}`);

    }
);

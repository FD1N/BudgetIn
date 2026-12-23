
const express = require("express");
const { body } = require("express-validator");
const { register, login } = require("../controllers/authController");

const router = express.Router();

router.post(
    "/register",
    [
        body("name")
            .trim()
            .notEmpty()
            .withMessage("Nama wajib diisi"),

        body("email")
            .trim()
            .isEmail()
            .withMessage("Format email tidak valid")
            .normalizeEmail(),

        body("password")
            .isLength({ min: 8 })
            .withMessage("Password minimal 8 karakter")
    ],
    register
);

router.post(
    "/login",
    [
        body("email")
            .trim()
            .isEmail()
            .withMessage("Format email tidak valid")
            .normalizeEmail(),

        body("password")
            .notEmpty()
            .withMessage("Password wajib diisi")
    ],
    login
);

module.exports = router;

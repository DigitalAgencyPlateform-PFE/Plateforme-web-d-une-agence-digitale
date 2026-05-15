import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { prisma } from "../utils/prisma";

const router = Router();

router.post("/login", async (req, res) => {
  try {
    console.log(" LOGIN REQUEST HIT");
    console.log("BODY:", req.body);
    console.log("JWT LOGIN SECRET:", process.env.JWT_SECRET);

    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ error: "Missing credentials" });
    }

    const user = await prisma.user.findUnique({ where: { email } });

    console.log("USER FOUND:", user);

    if (!user) {
      return res.status(401).json({ error: "Invalid credentials (user not found)" });
    }

    const ok = await bcrypt.compare(password, user.password_hash);

    console.log("PASSWORD MATCH:", ok);

    if (!ok) {
      return res.status(401).json({ error: "Invalid credentials (password wrong)" });
    }

    const token = jwt.sign(
      { id: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET || "secret",
      { expiresIn: "7d" }
    );

    console.log("TOKEN GENERATED SUCCESSFULLY");

    res.json({
      token,
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    });

  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

router.post("/register", async (req, res) => {
  try {
    console.log("REGISTER REQUEST HIT");

    const { name, email, password } = req.body;

    const exists = await prisma.user.findUnique({ where: { email } });

    if (exists) {
      return res.status(400).json({ error: "Email already used" });
    }

    const hash = await bcrypt.hash(password, 10);

    const user = await prisma.user.create({
      data: {
        name,
        email,
        password_hash: hash,
        role: "admin",
      },
    });

    console.log("USER CREATED:", user.email);

    res.json({ id: user.id, email: user.email });

  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.status(500).json({ error: "Server error" });
  }
});

export default router;
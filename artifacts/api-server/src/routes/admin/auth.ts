import { Router } from "express";
import jwt from "jsonwebtoken";

const router = Router();

router.post("/admin/auth/login", (req, res) => {
  const { password } = req.body as { password?: string };
  const adminPassword = process.env.ADMIN_PASSWORD;
  const jwtSecret = process.env.ADMIN_JWT_SECRET;

  if (!adminPassword || !jwtSecret) {
    res.status(500).json({ error: "Admin credentials not configured" });
    return;
  }
  if (password !== adminPassword) {
    res.status(401).json({ error: "Invalid password" });
    return;
  }

  const token = jwt.sign({ role: "admin" }, jwtSecret, { expiresIn: "24h" });
  res.json({ token });
});

export default router;

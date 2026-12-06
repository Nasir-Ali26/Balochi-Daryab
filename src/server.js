import "dotenv/config";
import bcrypt from "bcryptjs";
import cors from "cors";
import express from "express";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { readFileSync } from "node:fs";
import {
  AdminUser,
  Bahr,
  PoetryExample,
  TaqtiData,
  WebsiteSetting,
  Word,
} from "./models.js";
import { analyzeText } from "./prosody.js";

const seedData = JSON.parse(
  readFileSync(new URL("./data/seed-data.json", import.meta.url), "utf8"),
);
const requiredEnvironment = ["MONGODB_URI", "JWT_SECRET", "ADMIN_USERNAME", "ADMIN_PASSWORD"];
for (const name of requiredEnvironment) {
  if (!process.env[name]) throw new Error(`Missing required environment variable: ${name}`);
}

const app = express();
const MAX_LOGIN_ATTEMPTS = 3;
const LOGIN_LOCKOUT_MS = 24 * 60 * 60 * 1000;
const allowedOrigins = new Set([
  process.env.CLIENT_ORIGIN || "http://localhost:5173",
]);
if (process.env.NODE_ENV !== "production") {
  allowedOrigins.add("http://localhost:5173");
  allowedOrigins.add("http://127.0.0.1:5173");
}
app.use(
  cors({
    origin: [...allowedOrigins],
  }),
);
app.use(express.json({ limit: "1mb" }));

const requireAdmin = (req, res, next) => {
  const token = req.headers.authorization?.replace(/^Bearer\s+/i, "");
  if (!token) return res.status(401).json({ error: "Admin sign-in is required." });
  try {
    req.admin = jwt.verify(token, process.env.JWT_SECRET);
    return next();
  } catch {
    return res.status(401).json({ error: "Admin session is invalid or expired." });
  }
};

const asyncRoute = (handler) => (req, res, next) =>
  Promise.resolve(handler(req, res, next)).catch(next);

const loginLockoutMessage = (lockUntil) => {
  const remainingHours = Math.max(
    1,
    Math.ceil((new Date(lockUntil).getTime() - Date.now()) / (60 * 60 * 1000)),
  );
  return `3 وار غلط کوشش ءَ پد ایڈمین لاگ ان بند انت۔ ${remainingHours} گھنٹگ پد پدا کوشش کن۔`;
};

const cleanWordInput = (body) => ({
  word: String(body.word ?? "").trim(),
  code: String(body.code ?? "").trim(),
  syllables: Array.isArray(body.syllables)
    ? body.syllables.map((item) => String(item).trim()).filter(Boolean)
    : String(body.syllables ?? "")
        .split(/\s+/)
        .filter(Boolean),
  hija: String(body.hija ?? "").trim(),
  usool: String(body.usool ?? "").trim(),
  meaning: String(body.meaning ?? "").trim(),
});

const cleanBahrInput = (body) => ({
  name: String(body.name ?? "").trim(),
  arkan: String(body.arkan ?? "").trim(),
  arkanHija: String(body.arkanHija ?? "").trim(),
  pattern: String(body.pattern ?? "").trim(),
  usool: String(body.usool ?? "").trim(),
  example: String(body.example ?? "").trim(),
});

const validateWord = (entry) => {
  if (!entry.word || !entry.code || !/^[=-]+$/.test(entry.code)) {
    return "Word and a prosody pattern using only = and - are required.";
  }
  return null;
};

const validateBahr = (entry) => {
  if (!entry.name || !entry.arkan || !entry.pattern || !/^[=\-\s]+$/.test(entry.pattern)) {
    return "Bahr name, arkan, and a pattern using only = and - are required.";
  }
  return null;
};

app.get("/api/health", (_req, res) => res.json({ status: "ok" }));

app.post(
  "/api/auth/login",
  asyncRoute(async (req, res) => {
    const username = String(req.body.username ?? "").trim();
    const password = String(req.body.password ?? "");
    const user = await AdminUser.findOne({ username }).select("+passwordHash");
    if (!user) {
      return res.status(401).json({ error: "نام یا پاس ورڈ درست نہ انت۔" });
    }

    const now = new Date();
    if (user.lockUntil && user.lockUntil > now) {
      return res.status(423).json({ error: loginLockoutMessage(user.lockUntil) });
    }

    if (!(await bcrypt.compare(password, user.passwordHash))) {
      const lockUntil = new Date(now.getTime() + LOGIN_LOCKOUT_MS);
      const updatedUser = await AdminUser.findOneAndUpdate(
        {
          _id: user._id,
          $or: [{ lockUntil: null }, { lockUntil: { $lte: now } }],
        },
        [
          {
            $set: {
              failedLoginAttempts: {
                $add: [
                  {
                    $cond: [
                      {
                        $and: [
                          { $ne: [{ $ifNull: ["$lockUntil", null] }, null] },
                          { $lte: ["$lockUntil", now] },
                        ],
                      },
                      0,
                      { $ifNull: ["$failedLoginAttempts", 0] },
                    ],
                  },
                  1,
                ],
              },
            },
          },
          {
            $set: {
              lockUntil: {
                $cond: [
                  { $gte: ["$failedLoginAttempts", MAX_LOGIN_ATTEMPTS] },
                  lockUntil,
                  null,
                ],
              },
            },
          },
        ],
        { new: true },
      ).lean();

      if (!updatedUser) {
        const latestUser = await AdminUser.findById(user._id).select("lockUntil").lean();
        if (!latestUser?.lockUntil) {
          return res.status(401).json({ error: "نام یا پاس ورڈ درست نہ انت۔" });
        }
        return res.status(423).json({ error: loginLockoutMessage(latestUser.lockUntil) });
      }

      if (updatedUser.failedLoginAttempts >= MAX_LOGIN_ATTEMPTS) {
        return res.status(423).json({ error: loginLockoutMessage(updatedUser.lockUntil) });
      }
      return res.status(401).json({ error: "نام یا پاس ورڈ درست نہ انت۔" });
    }

    const unlockedUser = await AdminUser.findOneAndUpdate(
      {
        _id: user._id,
        $or: [{ lockUntil: null }, { lockUntil: { $lte: now } }],
      },
      { $set: { failedLoginAttempts: 0, lockUntil: null } },
      { new: true },
    );
    if (!unlockedUser) {
      const latestUser = await AdminUser.findById(user._id).select("lockUntil").lean();
      if (!latestUser?.lockUntil) {
        return res.status(401).json({ error: "نام یا پاس ورڈ درست نہ انت۔" });
      }
      return res.status(423).json({ error: loginLockoutMessage(latestUser.lockUntil) });
    }

    const token = jwt.sign({ sub: user.id, username: user.username }, process.env.JWT_SECRET, {
      expiresIn: "8h",
    });
    return res.json({ token, username: user.username });
  }),
);

app.get(
  "/api/words",
  asyncRoute(async (req, res) => {
    const search = String(req.query.search ?? "").trim();
    const query = search ? { word: { $regex: search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } } : {};
    const words = await Word.find(query).sort({ _id: 1 }).limit(200).lean();
    return res.json(words);
  }),
);

app.get(
  "/api/words/lookup",
  asyncRoute(async (req, res) => {
    const term = String(req.query.term ?? "").trim();
    if (!term) return res.status(400).json({ error: "گال نبشتہ کن۔" });
    const result = await analyzeText(term, await Word.find().lean(), []);
    const entry = result.lines[0]?.words[0]?.entry;
    if (!entry) return res.status(404).json({ error: "اے گال لبز بلد ءَ ھست نہ انت۔" });
    return res.json({ query: term, entry });
  }),
);

app.get(
  "/api/bahrs",
  asyncRoute(async (_req, res) => res.json(await Bahr.find().sort({ _id: 1 }).lean())),
);

app.get(
  "/api/examples",
  asyncRoute(async (_req, res) => res.json(await PoetryExample.find().sort({ _id: 1 }).lean())),
);

app.get(
  "/api/settings",
  asyncRoute(async (_req, res) => {
    const settings = await WebsiteSetting.find().lean();
    return res.json(Object.fromEntries(settings.map(({ key, value }) => [key, value])));
  }),
);

app.post(
  "/api/taqti",
  asyncRoute(async (req, res) => {
    const text = String(req.body.text ?? "").trim();
    if (!text || text.length > 15000) {
      return res.status(400).json({ error: "شئیر نبشتہ کن (زیادہ ءَ 15,000 حرف نہ بیت)۔" });
    }
    const [words, bahrs] = await Promise.all([Word.find().lean(), Bahr.find().lean()]);
    const analysis = analyzeText(text, words, bahrs);
    const saved = await TaqtiData.create({ text, lines: analysis.lines });
    return res.status(201).json({ ...analysis, id: saved.id });
  }),
);

app.get(
  "/api/admin/me",
  requireAdmin,
  (req, res) => res.json({ username: req.admin.username }),
);

app.put(
  "/api/admin/password",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const currentPassword = String(req.body.currentPassword ?? "");
    const newPassword = String(req.body.newPassword ?? "");
    if (newPassword.length < 8 || Buffer.byteLength(newPassword, "utf8") > 72) {
      return res.status(400).json({ error: "نوکیں پاس ورڈ 8 حرف چہ کم ءُ 72 بائٹ چہ گیش نہ بیت۔" });
    }

    const user = await AdminUser.findById(req.admin.sub).select("+passwordHash");
    if (!user || !(await bcrypt.compare(currentPassword, user.passwordHash))) {
      return res.status(401).json({ error: "پرانیں پاس ورڈ درست نہ انت۔" });
    }
    if (await bcrypt.compare(newPassword, user.passwordHash)) {
      return res.status(400).json({ error: "نوکیں پاس ورڈ پرانیں پاس ورڈ چہ جدا بہ بیت۔" });
    }

    user.passwordHash = await bcrypt.hash(newPassword, 12);
    await user.save();
    return res.json({ message: "پاس ورڈ محفوظ بوت۔" });
  }),
);

app.post(
  "/api/admin/words",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const entry = cleanWordInput(req.body);
    const error = validateWord(entry);
    if (error) return res.status(400).json({ error });
    const created = await Word.create(entry);
    return res.status(201).json(created);
  }),
);

app.put(
  "/api/admin/words/:id",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const entry = cleanWordInput(req.body);
    const error = validateWord(entry);
    if (error) return res.status(400).json({ error });
    const updated = await Word.findByIdAndUpdate(req.params.id, entry, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: "گال نہ درکپت۔" });
    return res.json(updated);
  }),
);

app.delete(
  "/api/admin/words/:id",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const deleted = await Word.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "گال نہ درکپت۔" });
    return res.status(204).end();
  }),
);

app.post(
  "/api/admin/bahrs",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const entry = cleanBahrInput(req.body);
    const error = validateBahr(entry);
    if (error) return res.status(400).json({ error });
    return res.status(201).json(await Bahr.create(entry));
  }),
);

app.put(
  "/api/admin/bahrs/:id",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const entry = cleanBahrInput(req.body);
    const error = validateBahr(entry);
    if (error) return res.status(400).json({ error });
    const updated = await Bahr.findByIdAndUpdate(req.params.id, entry, {
      new: true,
      runValidators: true,
    });
    if (!updated) return res.status(404).json({ error: "دریاب نہ درکپت۔" });
    return res.json(updated);
  }),
);

app.delete(
  "/api/admin/bahrs/:id",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const deleted = await Bahr.findByIdAndDelete(req.params.id);
    if (!deleted) return res.status(404).json({ error: "دریاب نہ درکپت۔" });
    return res.status(204).end();
  }),
);

app.put(
  "/api/admin/settings",
  requireAdmin,
  asyncRoute(async (req, res) => {
    const allowed = ["noticeText", "siteTitle", "maintenanceMessage", "maintenanceMode"];
    const updates = {};
    for (const key of allowed) {
      const isBooleanSetting = key === "maintenanceMode";
      if (isBooleanSetting ? typeof req.body[key] === "boolean" : typeof req.body[key] === "string") {
        updates[key] = await WebsiteSetting.findOneAndUpdate(
          { key },
          { value: req.body[key] },
          { new: true, upsert: true, setDefaultsOnInsert: true },
        );
      }
    }
    return res.json(Object.fromEntries(Object.entries(updates).map(([key, setting]) => [key, setting.value])));
  }),
);

app.get(
  "/api/admin/taqti",
  requireAdmin,
  asyncRoute(async (_req, res) =>
    res.json(await TaqtiData.find().sort({ createdAt: -1 }).limit(50).lean()),
  ),
);

app.get(
  "/api/admin/backup",
  requireAdmin,
  asyncRoute(async (_req, res) => {
    const [words, bahrs, examples, settings] = await Promise.all([
      Word.find().lean(),
      Bahr.find().lean(),
      PoetryExample.find().lean(),
      WebsiteSetting.find().lean(),
    ]);
    return res.json({
      exportedAt: new Date().toISOString(),
      words,
      bahrs,
      poetryExamples: examples,
      settings: Object.fromEntries(settings.map(({ key, value }) => [key, value])),
    });
  }),
);

app.use((error, _req, res, _next) => {
  if (error?.code === 11000) return res.status(409).json({ error: "اے گال یا دریاب پدراں ھست۔" });
  if (error instanceof mongoose.Error.CastError) return res.status(400).json({ error: "درخواست ءِ شناخت درست نہ انت۔" });
  console.error(error);
  return res.status(500).json({ error: "سرور ءَ مسئلہ پیش آتک۔" });
});

const initializeDatabase = async () => {
  await mongoose.connect(process.env.MONGODB_URI);

  if ((await Word.countDocuments()) === 0) {
    await Word.insertMany(
      Object.entries(seedData.words).map(([word, entry]) => ({ word, ...entry })),
    );
  }
  if ((await Bahr.countDocuments()) === 0) {
    await Bahr.insertMany(seedData.bahrs);
  }
  if ((await PoetryExample.countDocuments()) === 0) {
    const examples = seedData.bahrs
      .filter(({ example }) => example)
      .map(({ example, name }) => ({ text: example, bahrName: name }));
    await PoetryExample.insertMany(examples);
  }
  const defaultSettings = {
    siteTitle: "بلوچی دریاب",
    noticeText: "تنیگہ کار سرجم نہ انت ھر وھد ءَ سرجم بیت گڑا ھمد ءَ وانگ ءَ دست کپیت",
    maintenanceMode: false,
    maintenanceMessage: "اے ویب سائیٹ ھالے مرمت ءِ ھاتر ءَ بند انت۔ مھربانی کن پدا وھدے بہ آزما۔",
  };
  for (const [key, value] of Object.entries(defaultSettings)) {
    await WebsiteSetting.updateOne(
      { key },
      { $setOnInsert: { value } },
      { upsert: true },
    );
  }

  const existingAdmin = await AdminUser.exists({ username: process.env.ADMIN_USERNAME });
  if (!existingAdmin) {
    const passwordHash = await bcrypt.hash(process.env.ADMIN_PASSWORD, 12);
    await AdminUser.create({ username: process.env.ADMIN_USERNAME, passwordHash });
  }
};

const start = async () => {
  await initializeDatabase();
  const port = Number(process.env.PORT || 4000);
  app.listen(port, () => console.log(`Balochi Daryab API listening on http://localhost:${port}`));
};

start().catch((error) => {
  console.error("Could not start Balochi Daryab API:", error);
  process.exitCode = 1;
});

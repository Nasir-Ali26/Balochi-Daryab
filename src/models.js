import mongoose from "mongoose";

const wordSchema = new mongoose.Schema(
  {
    word: { type: String, required: true, trim: true, unique: true },
    code: { type: String, required: true, trim: true },
    syllables: { type: [String], default: [] },
    hija: { type: String, default: "" },
    usool: { type: String, default: "" },
    meaning: { type: String, default: "" },
  },
  { timestamps: true, collection: "words" },
);

const bahrSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    arkan: { type: String, required: true, trim: true },
    arkanHija: { type: String, default: "" },
    pattern: { type: String, required: true, trim: true },
    usool: { type: String, default: "" },
    example: { type: String, default: "" },
  },
  { timestamps: true, collection: "bahrs" },
);

const poetryExampleSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    bahrName: { type: String, default: "" },
  },
  { timestamps: true, collection: "poetryexamples" },
);

const taqtiDataSchema = new mongoose.Schema(
  {
    text: { type: String, required: true, maxlength: 15000 },
    lines: { type: [mongoose.Schema.Types.Mixed], default: [] },
  },
  { timestamps: true, collection: "taqtidata" },
);

const settingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    value: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true, collection: "websitesettings" },
);

const adminUserSchema = new mongoose.Schema(
  {
    username: { type: String, required: true, unique: true },
    passwordHash: { type: String, required: true, select: false },
    failedLoginAttempts: { type: Number, default: 0 },
    lockUntil: { type: Date, default: null },
  },
  { timestamps: true, collection: "adminusers" },
);

export const Word = mongoose.model("Word", wordSchema);
export const Bahr = mongoose.model("Bahr", bahrSchema);
export const PoetryExample = mongoose.model("PoetryExample", poetryExampleSchema);
export const TaqtiData = mongoose.model("TaqtiData", taqtiDataSchema);
export const WebsiteSetting = mongoose.model("WebsiteSetting", settingSchema);
export const AdminUser = mongoose.model("AdminUser", adminUserSchema);

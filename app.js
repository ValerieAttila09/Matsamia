// app.js
require("dotenv").config()
const express = require("express")
const path = require("path")
const cookieParser = require("cookie-parser")
const jwt = require("jsonwebtoken")
const multer = require("multer")
const fs = require("fs-extra")
const cors = require("cors")
const nodemailer = require("nodemailer")
const { Telegraf } = require("telegraf")

// === KONFIGURASI DASAR ===
const app = express()
const PORT = process.env.PORT || 3000
const SECRET_KEY = process.env.SECRET_KEY || "change_this_secret_in_prod"
const ADMIN_PATH = process.env.ADMIN_PATH || "admin-panel"
const DATA_DIR = path.join(__dirname, "data")
const PHOTOS_FILE = path.join(DATA_DIR, "photos.json")
const SYS_FILE = path.join(DATA_DIR, "system.json")

// Pastikan folder data & file JSON ada
fs.ensureDirSync(DATA_DIR)
if (!fs.existsSync(PHOTOS_FILE)) fs.writeJSONSync(PHOTOS_FILE, [])
if (!fs.existsSync(SYS_FILE)) fs.writeJSONSync(SYS_FILE, { active: true, loggedIn: [] })

// === TELEGRAM BOT ===
let bot = null
if (process.env.BOT_TOKEN && process.env.BOT_ADMIN_ID) {
  bot = new Telegraf(process.env.BOT_TOKEN)
  const readSys = () => fs.readJSONSync(SYS_FILE)
  const writeSys = (d) => fs.writeJSONSync(SYS_FILE, d, { spaces: 2 })
  const log = (msg) => {
    console.log(`[BOT] ${msg}`)
    bot.telegram.sendMessage(process.env.BOT_ADMIN_ID, `📋 LOG: ${msg}`).catch(() => {})
  }
  const isLoggedIn = (id) => readSys().loggedIn.includes(id)
  const startTime = Date.now()

  bot.start((ctx) => ctx.reply(`🤖 Halo ${ctx.from.first_name || "Admin"}! Gunakan /menu untuk bantuan.`))

  bot.command("login", (ctx) => {
    const [user, pass] = ctx.message.text.split(" ").slice(1)
    if (user === process.env.ADMIN_USER && pass === process.env.ADMIN_PASS) {
      const sys = readSys()
      if (!sys.loggedIn.includes(ctx.chat.id)) sys.loggedIn.push(ctx.chat.id)
      writeSys(sys)
      ctx.reply("✅ Login berhasil!")
      log(`${ctx.from.username || ctx.chat.id} login.`)
    } else ctx.reply("❌ Username atau password salah.")
  })

  bot.command("logout", (ctx) => {
    const sys = readSys()
    sys.loggedIn = sys.loggedIn.filter((id) => id !== ctx.chat.id)
    writeSys(sys)
    ctx.reply("✅ Logout berhasil.")
  })

  bot.command("status", (ctx) => {
    if (!isLoggedIn(ctx.chat.id)) return ctx.reply("❌ Belum login.")
    const sys = readSys()
    ctx.reply(`Status website: ${sys.active ? "🟢 AKTIF" : "🔴 NONAKTIF"}`)
  })

  bot.command("on", (ctx) => {
    if (!isLoggedIn(ctx.chat.id)) return ctx.reply("❌ Belum login.")
    const sys = readSys()
    sys.active = true
    writeSys(sys)
    ctx.reply("✅ Website diaktifkan.")
    log("Website diaktifkan.")
  })

  bot.command("off", (ctx) => {
    if (!isLoggedIn(ctx.chat.id)) return ctx.reply("❌ Belum login.")
    const sys = readSys()
    sys.active = false
    writeSys(sys)
    ctx.reply("🛑 Website dinonaktifkan.")
    log("Website dinonaktifkan.")
  })

  bot.command("menu", (ctx) => {
    ctx.replyWithMarkdown(`
📋 *Menu Admin Bot*
/login <user> <pass>
/logout
/status
/on
/off
/toggle
/log <pesan>
/users
/uptime
/joke
/fortune
`)
  })

  bot.command("toggle", (ctx) => {
    if (!isLoggedIn(ctx.chat.id)) return ctx.reply("❌ Belum login.")
    const sys = readSys()
    sys.active = !sys.active
    writeSys(sys)
    ctx.reply(sys.active ? "✅ Aktifkan" : "🛑 Nonaktifkan")
    log(`Website di-toggle.`)
  })

  bot.command("uptime", (ctx) => {
    const diff = Date.now() - startTime
    const sec = Math.floor(diff / 1000) % 60
    const min = Math.floor(diff / (1000 * 60)) % 60
    const hr = Math.floor(diff / (1000 * 60 * 60))
    ctx.reply(`⏱️ ${hr} jam ${min} menit ${sec} detik`)
  })

  bot.catch((err) => console.error("[BOT ERROR]", err))
  bot.launch().then(() => log("Bot Telegram siap digunakan!"))
} else {
  console.warn("[BOT] BOT_TOKEN atau BOT_ADMIN_ID belum diatur. Bot tidak aktif.")
}

// === WEB APP ===
app.set("view engine", "ejs")
app.set("views", path.join(__dirname, "views"))
app.use(cors())
app.use(express.json())
app.use(express.urlencoded({ extended: true }))
app.use(cookieParser())
app.use(express.static(path.join(__dirname, "public")))

// Middleware sistem aktif
app.use((req, res, next) => {
  const sys = fs.readJSONSync(SYS_FILE)
  if (!sys.active && !req.url.includes("/admin"))
    return res.status(503).send("<h1>🛑 Website dinonaktifkan oleh admin.</h1>")
  next()
})

// Upload
const uploadDir = path.join(__dirname, "public", "uploads")
fs.ensureDirSync(uploadDir)
const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDir),
  filename: (_, file, cb) =>
    cb(null, Date.now() + "-" + Math.random().toString(36).slice(2, 8) + path.extname(file.originalname)),
})
const upload = multer({ storage })

// Helpers
const readPhotos = async () => fs.readJSON(PHOTOS_FILE)
const writePhotos = async (d) => fs.writeJSON(PHOTOS_FILE, d, { spaces: 2 })

const verifyToken = (req, res, next) => {
  const token = req.cookies.jwt
  if (!token) return res.redirect(`/${ADMIN_PATH}/login`)
  try {
    const decoded = jwt.verify(token, SECRET_KEY)
    req.user = decoded
    next()
  } catch {
    res.clearCookie("jwt")
    res.redirect(`/${ADMIN_PATH}/login`)
  }
}

// === ROUTES ===

// Public
app.get("/mts14", async (_, res) => {
  try {
    const photos = await readPhotos()
    res.render("mts14/index", { latest: photos.slice(0, 6) })
  } catch (err) {
    console.error("[FS ERROR]", err)
    res.status(500).send("Terjadi kesalahan saat memuat data.")
  }
})

app.get("/mts14/kegiatan", async (_, res) => {
  try {
    const photos = await readPhotos()
    res.render("mts14/kegiatan", { activities: photos })
  } catch (err) {
    console.error("[FS ERROR]", err)
    res.status(500).send("Terjadi kesalahan saat memuat data.")
  }
})

app.get("/mts14/kegiatan/:id", async (req, res) => {
  try {
    const photos = await readPhotos()
    const item = photos.find((p) => p.id === req.params.id)
    if (!item) return res.status(404).send("Not found")
    res.render("mts14/kegiatan_detail", { item })
  } catch (err) {
    console.error("[FS ERROR]", err)
    res.status(500).send("Terjadi kesalahan saat memuat data.")
  }
})

app.get("/mts14/about", (_, res) => res.render("mts14/about"))
app.get("/mts14/kontak", (_, res) => res.render("mts14/kontak", { success: null, error: null }))

// Kirim email
app.post("/sendmail", async (req, res) => {
  const { nama, email, pesan } = req.body
  if (!nama || !email || !pesan)
    return res.render("mts14/kontak", { success: false, error: "Semua kolom harus diisi!" })
  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: { user: process.env.MAIL_USER, pass: process.env.MAIL_PASS },
    })
    await transporter.sendMail({
      from: `"MTs14 Website" <${process.env.MAIL_USER}>`,
      to: process.env.MAIL_TARGET || process.env.MAIL_USER,
      subject: `Pesan dari ${nama}`,
      text: `Nama: ${nama}\nEmail: ${email}\nPesan:\n${pesan}`,
    })
    if (bot)
      bot.telegram
        .sendMessage(process.env.BOT_ADMIN_ID, `📧 Pesan dari ${nama} (${email}) berhasil dikirim.`)
        .catch(() => {})
    res.render("mts14/kontak", { success: true, error: null })
  } catch (err) {
    console.error("[EMAIL ERROR]", err.message)
    res.render("mts14/kontak", { success: false, error: err.message })
  }
})

// Admin
app.get(`/${ADMIN_PATH}/login`, (req, res) => res.render("login", { error: null, adminPath: ADMIN_PATH }))

app.post(`/${ADMIN_PATH}/login`, (req, res) => {
  const { username, password } = req.body
  const adminUser = process.env.ADMIN_USER || "admin"
  const adminPass = process.env.ADMIN_PASS || "password"

  if (username !== adminUser || password !== adminPass) {
    return res.render("login", { error: "Username atau password salah", adminPath: ADMIN_PATH })
  }

  const token = jwt.sign({ username }, SECRET_KEY, { expiresIn: "1h" })
  const isProduction = process.env.NODE_ENV === "production"
  res.cookie("jwt", token, { httpOnly: true, secure: isProduction, maxAge: 3600000 })
  res.redirect(`/${ADMIN_PATH}/dashboard`)
})

app.get(`/${ADMIN_PATH}/dashboard`, verifyToken, async (req, res) => {
  try {
    const photos = await readPhotos()
    res.render("dashboard", { username: req.user.username, adminPath: ADMIN_PATH, photos })
  } catch (err) {
    console.error("[FS ERROR]", err)
    res.status(500).send("Terjadi kesalahan saat memuat data admin.")
  }
})

app.get(`/${ADMIN_PATH}/photos`, verifyToken, async (req, res) => {
  try {
    const photos = await readPhotos()
    res.render("photos", { username: req.user.username, adminPath: ADMIN_PATH, photos })
  } catch (err) {
    console.error("[FS ERROR]", err)
    res.status(500).send("Terjadi kesalahan saat memuat data admin.")
  }
})

app.post(`/${ADMIN_PATH}/photos`, verifyToken, upload.single("photo"), async (req, res) => {
  try {
    const { title, summary, content, date } = req.body
    const photos = await readPhotos()
    const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 8)
    photos.unshift({
      id,
      title,
      summary,
      content,
      date: date || new Date().toISOString(),
      photo: req.file ? `/uploads/${req.file.filename}` : null,
    })
    await writePhotos(photos)
    res.redirect(`/${ADMIN_PATH}/dashboard`)
  } catch (err) {
    console.error("[FS ERROR]", err)
    // Sebaiknya render halaman error di sini
    res.status(500).send("Gagal menyimpan data foto.")
  }
})

// Default route
app.get("/", (_, res) => res.redirect("/mts14"))

// 404 Handler
app.use((req, res, next) => {
  res.status(404).send("Maaf, halaman tidak ditemukan.")
})

// === START SERVER ===
app.listen(PORT, () => {
  console.log(`🚀 Server berjalan: http://localhost:${PORT}`)
  console.log(`🔒 Admin path: http://localhost:${PORT}/${ADMIN_PATH}/login`)
  if (bot)
    bot.telegram.sendMessage(process.env.BOT_ADMIN_ID, "Server web berhasil dijalankan!").catch(() => {})
})
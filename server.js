const express = require("express");
const sqlite3 = require("sqlite3").verbose();

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(express.static("public"));

const db = new sqlite3.Database(
    "./veritabani.sqlite",
    sqlite3.OPEN_READWRITE,
    (err) => {
        if (err) {
            return console.error("Bağlantı Kurulamadı:", err.message);
        }
        console.log("Bağlantı Başarılı");
    }
);

db.run(
    `CREATE TABLE IF NOT EXISTS uyeler (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        ad TEXT NOT NULL,
        soyad TEXT NOT NULL,
        eposta TEXT UNIQUE NOT NULL,
        sifre TEXT NOT NULL,
        dogum_tarihi TEXT,
        cinsiyet TEXT,
        eposta_bildirim INTEGER,
        sms_bildirim INTEGER,
        durum TEXT DEFAULT 'aktif',
        kayit_tarihi TEXT
    )`,
    (err) => {
        if (err) return console.error("Üyeler Tablosu Oluşturulamadı:", err.message);
        console.log("Üyeler Tablosu Hazır");
    }
);

db.run(
    `CREATE TABLE IF NOT EXISTS menu (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        urun_adi TEXT NOT NULL,
        kategori TEXT NOT NULL,
        aciklama TEXT,
        fiyat_kucuk REAL NOT NULL,
        fiyat_orta REAL NOT NULL,
        fiyat_buyuk REAL NOT NULL
    )`,
    (err) => {
        if (err) return console.error("Menü Tablosu Oluşturulamadı:", err.message);
        console.log("Menü Tablosu Hazır");
    }
);

db.run(
    `CREATE TABLE IF NOT EXISTS duyurular (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        baslik TEXT NOT NULL,
        icerik TEXT NOT NULL,
        tarih TEXT
    )`,
    (err) => {
        if (err) return console.error("Duyurular Tablosu Oluşturulamadı:", err.message);
        console.log("Duyurular Tablosu Hazır");
    }
);

app.post("/api/giris", (req, res) => {
    const sqlselect = `SELECT id, ad, soyad, eposta, durum FROM uyeler WHERE eposta = ? AND sifre = ?`;
    db.all(sqlselect, [req.body.eposta, req.body.sifre], (err, rows) => {
        if (err) return res.json({ hata: "Giriş yapılamadı: " + err.message });
        if (rows.length === 0) return res.json({ hata: "E-posta veya şifre hatalı!" });
        if (rows[0].durum === "pasif") return res.json({ hata: "Hesabınız pasif durumdadır. Giriş yapamazsınız." });
        res.json({ mesaj: "Giriş başarılı, panele yönlendiriliyorsunuz.", uye: rows[0] });
    });
});

app.get("/api/uyeler", (req, res) => {
    const sqlselect = `SELECT id, ad, soyad, eposta, dogum_tarihi, cinsiyet, eposta_bildirim, sms_bildirim, durum
                       FROM uyeler ORDER BY id DESC`;
    db.all(sqlselect, (err, rows) => {
        if (err) return res.json({ hata: "Üyeler gelemedi: " + err.message });
        res.json(rows);
    });
});

app.get("/api/uyeler/:id", (req, res) => {
    const sqlselect = `SELECT ad, soyad, eposta, dogum_tarihi, cinsiyet, eposta_bildirim, sms_bildirim, kayit_tarihi
                       FROM uyeler WHERE id = ?`;
    db.all(sqlselect, [req.params.id], (err, rows) => {
        if (err) return res.json({ hata: "Üye gelemedi: " + err.message });
        if (rows.length === 0) return res.json({ hata: "Üye bulunamadı." });
        res.json(rows[0]);
    });
});

app.post("/api/uyeler", (req, res) => {
    const u = req.body;
    if (!u.ad || !u.soyad || !u.eposta || !u.sifre) {
        return res.json({ hata: "Ad, soyad, e-posta ve şifre alanları zorunludur." });
    }
    const sqlinsert = `INSERT INTO uyeler (ad, soyad, eposta, sifre, dogum_tarihi, cinsiyet, eposta_bildirim, sms_bildirim, kayit_tarihi)
                       VALUES (?, ?, ?, ?, ?, ?, ?, ?, date('now', 'localtime'))`;
    const veriler = [u.ad, u.soyad, u.eposta, u.sifre, u.dogum_tarihi, u.cinsiyet, u.eposta_bildirim, u.sms_bildirim];
    db.run(sqlinsert, veriler, (err) => {
        if (err) {
            console.error("Kayıt Eklenemedi:", err.message);
            return res.json({ hata: "Kayıt eklenemedi. Bu e-posta adresi daha önce kullanılmış olabilir." });
        }
        res.json({ mesaj: "Kayıt Eklendi" });
    });
});

app.put("/api/uyeler/:id/sifre", (req, res) => {
    if (!req.body.sifre) return res.json({ hata: "Yeni şifre boş olamaz." });
    const sqlupdate = `UPDATE uyeler SET sifre = ? WHERE id = ?`;
    db.run(sqlupdate, [req.body.sifre, req.params.id], (err) => {
        if (err) return res.json({ hata: "Şifre güncellenemedi: " + err.message });
        res.json({ mesaj: "Şifreniz başarıyla güncellendi." });
    });
});

app.put("/api/uyeler/:id/durum", (req, res) => {
    const sqlupdate = `UPDATE uyeler SET durum = ? WHERE id = ? AND eposta != 'admin@karamel.com'`;
    db.run(sqlupdate, [req.body.durum, req.params.id], (err) => {
        if (err) return res.json({ hata: "Durum güncellenemedi: " + err.message });
        res.json({ mesaj: "Üye durumu güncellendi." });
    });
});

app.delete("/api/uyeler/:id", (req, res) => {
    const sqldelete = `DELETE FROM uyeler WHERE id = ? AND eposta != 'admin@karamel.com'`;
    db.run(sqldelete, [req.params.id], (err) => {
        if (err) return res.json({ hata: "Üye silinemedi: " + err.message });
        res.json({ mesaj: "Üye hesabı başarıyla silindi." });
    });
});

app.get("/api/menu", (req, res) => {
    const sqlselect = `SELECT * FROM menu`;
    db.all(sqlselect, (err, rows) => {
        if (err) return res.json({ hata: "Menü gelemedi: " + err.message });
        res.json(rows);
    });
});

app.get("/api/menu/:id", (req, res) => {
    const sqlselect = `SELECT * FROM menu WHERE id = ?`;
    db.all(sqlselect, [req.params.id], (err, rows) => {
        if (err) return res.json({ hata: "Ürün gelemedi: " + err.message });
        if (rows.length === 0) return res.json({ hata: "Ürün bulunamadı." });
        res.json(rows[0]);
    });
});

app.post("/api/menu", (req, res) => {
    const u = req.body;
    if (!u.urun_adi || !u.fiyat_kucuk || !u.fiyat_orta || !u.fiyat_buyuk) {
        return res.json({ hata: "Ürün adı ve tüm boy fiyatları zorunludur." });
    }
    const sqlinsert = `INSERT INTO menu (urun_adi, kategori, aciklama, fiyat_kucuk, fiyat_orta, fiyat_buyuk)
                       VALUES (?, ?, ?, ?, ?, ?)`;
    db.run(sqlinsert, [u.urun_adi, u.kategori, u.aciklama, u.fiyat_kucuk, u.fiyat_orta, u.fiyat_buyuk], (err) => {
        if (err) return res.json({ hata: "Ürün eklenemedi: " + err.message });
        res.json({ mesaj: "Ürün menüye başarıyla eklendi." });
    });
});

app.put("/api/menu/:id", (req, res) => {
    const u = req.body;
    if (!u.urun_adi || !u.fiyat_kucuk || !u.fiyat_orta || !u.fiyat_buyuk) {
        return res.json({ hata: "Ürün adı ve tüm boy fiyatları zorunludur." });
    }
    const sqlupdate = `UPDATE menu
                       SET urun_adi = ?, kategori = ?, aciklama = ?, fiyat_kucuk = ?, fiyat_orta = ?, fiyat_buyuk = ?
                       WHERE id = ?`;
    db.run(sqlupdate, [u.urun_adi, u.kategori, u.aciklama, u.fiyat_kucuk, u.fiyat_orta, u.fiyat_buyuk, req.params.id], (err) => {
        if (err) return res.json({ hata: "Ürün güncellenemedi: " + err.message });
        res.json({ mesaj: "Ürün bilgileri ve fiyatları güncellendi." });
    });
});

app.delete("/api/menu/:id", (req, res) => {
    const sqldelete = `DELETE FROM menu WHERE id = ?`;
    db.run(sqldelete, [req.params.id], (err) => {
        if (err) return res.json({ hata: "Ürün silinemedi: " + err.message });
        res.json({ mesaj: "Ürün menüden başarıyla silindi." });
    });
});

app.get("/api/duyurular", (req, res) => {
    const sqlselect = `SELECT * FROM duyurular ORDER BY id DESC`;
    db.all(sqlselect, (err, rows) => {
        if (err) return res.json({ hata: "Duyurular gelemedi: " + err.message });
        res.json(rows);
    });
});

app.post("/api/duyurular", (req, res) => {
    const d = req.body;
    if (!d.baslik || !d.icerik) return res.json({ hata: "Başlık ve içerik alanları zorunludur." });
    const sqlinsert = `INSERT INTO duyurular (baslik, icerik, tarih)
                       VALUES (?, ?, IFNULL(?, date('now', 'localtime')))`;
    db.run(sqlinsert, [d.baslik, d.icerik, d.tarih || null], (err) => {
        if (err) return res.json({ hata: "Duyuru eklenemedi: " + err.message });
        res.json({ mesaj: "Duyuru başarıyla eklendi." });
    });
});

app.delete("/api/duyurular/:id", (req, res) => {
    const sqldelete = `DELETE FROM duyurular WHERE id = ?`;
    db.run(sqldelete, [req.params.id], (err) => {
        if (err) return res.json({ hata: "Duyuru silinemedi: " + err.message });
        res.json({ mesaj: "Duyuru başarıyla silindi." });
    });
});

app.listen(PORT, () => {
    console.log("Karamel Kafe http://localhost:" + PORT + " adresinde çalışıyor.");
});

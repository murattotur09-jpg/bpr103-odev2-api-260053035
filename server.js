import express from "express";
import cors from "cors";
import { urunleriOku, urunleriYaz, siparisleriOku, siparisleriYaz } from "./depo.js";
import {
  KATEGORILER,
  DURUMLAR,
  idSayiyaCevir,
  urunDenetle,
  siparisDenetle,
  durumGecisiDenetle
} from "./denetim.js";

const app = express();
const PORT = process.env.PORT || 3000;

app.use(
  cors({
    origin: [
      "https://murattotur09-jpg.github.io",
      "http://localhost:5173"
    ]
  })
);

app.use(express.json());

// Kök yol
app.get("/", (req, res) => {
  res.json({
    ad: "Anteiku Kafe API",
    yollar: [
      "GET /api/urunler",
      "GET /api/urunler/istatistik",
      "GET /api/urunler/:id",
      "POST /api/urunler",
      "PUT /api/urunler/:id",
      "DELETE /api/urunler/:id",
      "GET /api/siparisler",
      "GET /api/siparisler/:id",
      "POST /api/siparisler",
      "PUT /api/siparisler/:id",
      "DELETE /api/siparisler/:id"
    ]
  });
});

// Ürün istatistikleri (:id yolundan önce tanımlanmalıdır)
app.get("/api/urunler/istatistik", async (req, res, next) => {
  try {
    const urunler = await urunleriOku();
    const kategoriler = {};
    for (const kat of KATEGORILER) {
      kategoriler[kat] = 0;
    }

    let toplamFiyat = 0;
    let stoktaOlmayan = 0;

    for (const urun of urunler) {
      toplamFiyat += urun.fiyat;
      if (!urun.stokta) {
        stoktaOlmayan += 1;
      }
      if (kategoriler[urun.kategori] !== undefined) {
        kategoriler[urun.kategori] += 1;
      }
    }

    const ortalamaFiyat = urunler.length > 0 ? Math.round(toplamFiyat / urunler.length) : 0;

    res.json({
      urunSayisi: urunler.length,
      ortalamaFiyat,
      stoktaOlmayan,
      kategoriler
    });
  } catch (hata) {
    next(hata);
  }
});

// Ürünleri listele (filtre, arama, sıralama)
app.get("/api/urunler", async (req, res, next) => {
  try {
    const urunler = await urunleriOku();
    let sonuc = [...urunler];
    const { kategori, ara, vejetaryen, stokta, enFazlaFiyat, sirala } = req.query;

    if (kategori !== undefined) {
      if (typeof kategori !== "string" || !KATEGORILER.includes(kategori)) {
        return res.status(400).json({ hata: "Geçersiz kategori parametresi." });
      }
      sonuc = sonuc.filter((u) => u.kategori === kategori);
    }

    if (ara !== undefined) {
      const aranan = String(ara).toLocaleLowerCase("tr");
      sonuc = sonuc.filter(
        (u) =>
          u.ad.toLocaleLowerCase("tr").includes(aranan) ||
          u.aciklama.toLocaleLowerCase("tr").includes(aranan)
      );
    }

    if (vejetaryen !== undefined) {
      if (vejetaryen !== "true") {
        return res.status(400).json({ hata: "vejetaryen parametresi yalnızca true olabilir." });
      }
      sonuc = sonuc.filter((u) => u.vejetaryen === true);
    }

    if (stokta !== undefined) {
      if (stokta !== "true") {
        return res.status(400).json({ hata: "stokta parametresi yalnızca true olabilir." });
      }
      sonuc = sonuc.filter((u) => u.stokta === true);
    }

    if (enFazlaFiyat !== undefined) {
      const metin = String(enFazlaFiyat);
      if (metin.trim() === "" || Number.isNaN(Number(metin))) {
        return res.status(400).json({ hata: "enFazlaFiyat geçerli bir sayı olmalıdır." });
      }
      const ustSinir = Number(metin);
      sonuc = sonuc.filter((u) => u.fiyat <= ustSinir);
    }

    if (sirala !== undefined) {
      if (sirala === "fiyat-artan") {
        sonuc = [...sonuc].sort((a, b) => a.fiyat - b.fiyat);
      } else if (sirala === "fiyat-azalan") {
        sonuc = [...sonuc].sort((a, b) => b.fiyat - a.fiyat);
      } else {
        return res.status(400).json({ hata: "sirala parametresi fiyat-artan veya fiyat-azalan olmalıdır." });
      }
    }

    res.json(sonuc);
  } catch (hata) {
    next(hata);
  }
});

// Tek ürün getir
app.get("/api/urunler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Ürün ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const urunler = await urunleriOku();
    const urun = urunler.find((u) => u.id === id);
    if (!urun) {
      return res.status(404).json({ hata: "Ürün bulunamadı." });
    }

    res.json(urun);
  } catch (hata) {
    next(hata);
  }
});

// Yeni ürün ekle
app.post("/api/urunler", async (req, res, next) => {
  try {
    const govde = req.body ?? {};
    const ayrintilar = urunDenetle(govde);
    if (ayrintilar.length > 0) {
      return res.status(400).json({
        hata: "Ürün bilgileri geçersiz.",
        ayrintilar
      });
    }

    const urunler = await urunleriOku();
    const maxId = urunler.reduce((enBuyuk, u) => (u.id > enBuyuk ? u.id : enBuyuk), 0);
    const yeniUrun = {
      id: maxId + 1,
      ad: govde.ad.trim(),
      kategori: govde.kategori,
      fiyat: govde.fiyat,
      aciklama: govde.aciklama,
      vejetaryen: govde.vejetaryen,
      stokta: govde.stokta
    };

    const guncelListe = [...urunler, yeniUrun];
    await urunleriYaz(guncelListe);
    res.status(201).json(yeniUrun);
  } catch (hata) {
    next(hata);
  }
});

// Ürün güncelle
app.put("/api/urunler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Ürün ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const govde = req.body ?? {};
    const ayrintilar = urunDenetle(govde);
    if (ayrintilar.length > 0) {
      return res.status(400).json({
        hata: "Ürün bilgileri geçersiz.",
        ayrintilar
      });
    }

    const urunler = await urunleriOku();
    const indeks = urunler.findIndex((u) => u.id === id);
    if (indeks === -1) {
      return res.status(404).json({ hata: "Güncellenecek ürün bulunamadı." });
    }

    const guncelUrun = {
      id,
      ad: govde.ad.trim(),
      kategori: govde.kategori,
      fiyat: govde.fiyat,
      aciklama: govde.aciklama,
      vejetaryen: govde.vejetaryen,
      stokta: govde.stokta
    };

    const guncelListe = urunler.map((u) => (u.id === id ? guncelUrun : u));
    await urunleriYaz(guncelListe);
    res.json(guncelUrun);
  } catch (hata) {
    next(hata);
  }
});

// Ürün sil
app.delete("/api/urunler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Ürün ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const urunler = await urunleriOku();
    const varMi = urunler.some((u) => u.id === id);
    if (!varMi) {
      return res.status(404).json({ hata: "Silinecek ürün bulunamadı." });
    }

    const kalan = urunler.filter((u) => u.id !== id);
    await urunleriYaz(kalan);
    res.status(204).end();
  } catch (hata) {
    next(hata);
  }
});

// Siparişleri listele (en yeni en üstte)
app.get("/api/siparisler", async (req, res, next) => {
  try {
    const siparisler = await siparisleriOku();
    let sonuc = [...siparisler].sort((a, b) => b.id - a.id);

    if (req.query.durum !== undefined) {
      const durum = String(req.query.durum);
      if (!DURUMLAR.includes(durum)) {
        return res.status(400).json({ hata: "Geçersiz durum parametresi." });
      }
      sonuc = sonuc.filter((s) => s.durum === durum);
    }

    res.json(sonuc);
  } catch (hata) {
    next(hata);
  }
});

// Tek sipariş getir
app.get("/api/siparisler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Sipariş ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const siparisler = await siparisleriOku();
    const siparis = siparisler.find((s) => s.id === id);
    if (!siparis) {
      return res.status(404).json({ hata: "Sipariş bulunamadı." });
    }

    res.json(siparis);
  } catch (hata) {
    next(hata);
  }
});

// Yeni sipariş oluştur
app.post("/api/siparisler", async (req, res, next) => {
  try {
    const govde = req.body ?? {};
    const urunler = await urunleriOku();
    const ayrintilar = siparisDenetle(govde, urunler);
    if (ayrintilar.length > 0) {
      return res.status(400).json({
        hata: "Sipariş bilgileri geçersiz.",
        ayrintilar
      });
    }

    let toplam = 0;
    const kalemler = govde.kalemler.map((k) => {
      const urun = urunler.find((u) => u.id === k.urunId);
      const araToplam = urun.fiyat * k.adet;
      toplam += araToplam;
      return {
        urunId: urun.id,
        ad: urun.ad,
        adet: k.adet,
        birimFiyat: urun.fiyat,
        araToplam
      };
    });

    const siparisler = await siparisleriOku();
    const maxId = siparisler.reduce((enBuyuk, s) => (s.id > enBuyuk ? s.id : enBuyuk), 0);

    const yeniSiparis = {
      id: maxId + 1,
      masaNo: govde.masaNo,
      kalemler,
      toplam,
      durum: "hazirlaniyor",
      olusturmaTarihi: new Date().toISOString()
    };

    await siparisleriYaz([...siparisler, yeniSiparis]);
    res.status(201).json(yeniSiparis);
  } catch (hata) {
    next(hata);
  }
});

// Sipariş durumunu bir sonraki aşamaya geçir
app.put("/api/siparisler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Sipariş ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const govde = req.body ?? {};
    const siparisler = await siparisleriOku();
    const siparis = siparisler.find((s) => s.id === id);
    if (!siparis) {
      return res.status(404).json({ hata: "Sipariş bulunamadı." });
    }

    const gecisHatasi = durumGecisiDenetle(siparis.durum, govde.durum);
    if (gecisHatasi) {
      return res.status(400).json({ hata: gecisHatasi });
    }

    const guncelSiparis = { ...siparis, durum: govde.durum };
    const guncelListe = siparisler.map((s) => (s.id === id ? guncelSiparis : s));
    await siparisleriYaz(guncelListe);
    res.json(guncelSiparis);
  } catch (hata) {
    next(hata);
  }
});

// Sipariş iptal et (yalnızca hazirlaniyor durumunda)
app.delete("/api/siparisler/:id", async (req, res, next) => {
  try {
    const id = idSayiyaCevir(req.params.id);
    if (id === null) {
      return res.status(400).json({ hata: "Sipariş ID geçerli bir pozitif tam sayı olmalıdır." });
    }

    const siparisler = await siparisleriOku();
    const siparis = siparisler.find((s) => s.id === id);
    if (!siparis) {
      return res.status(404).json({ hata: "Sipariş bulunamadı." });
    }

    if (siparis.durum !== "hazirlaniyor") {
      return res.status(400).json({ hata: "Hazırlanmış bir sipariş iptal edilemez." });
    }

    const kalan = siparisler.filter((s) => s.id !== id);
    await siparisleriYaz(kalan);
    res.status(204).end();
  } catch (hata) {
    next(hata);
  }
});

// Tanımlanmamış tüm adresler için 404
app.use((req, res) => {
  res.status(404).json({ hata: "İstenen adres bulunamadı." });
});

// Hata yakalayıcı middleware
app.use((hata, req, res, next) => {
  if (hata.type === "entity.parse.failed") {
    return res.status(400).json({ hata: "Gönderilen veri geçerli bir JSON değil." });
  }
  console.error("Beklenmeyen sunucu hatası:", hata);
  res.status(500).json({ hata: "Sunucuda beklenmeyen bir hata oluştu." });
});

app.listen(PORT, () => {
  console.log(`Anteiku Kafe API çalışıyor: http://localhost:${PORT}`);
});

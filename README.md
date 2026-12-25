# BPR 103 Ödev 2 – Kafe Sipariş Sistemi

- Ders Kodu: BPR 103
- Ders Adı: Web Tasarımı ve Kodlama
- Dönem: 2026-2027 Güz
- Öğretim Elemanı: Öğr. Gör. Hüseyin Umut Yüksel
- Ödev No: 2
- Ödev Adı: Kafe Sipariş Sistemi
- Öğrenci Adı Soyadı: Murat Totur
- Öğrenci No: 260053035
- Program: Bilgisayar Programcılığı
- GitHub Kullanıcı Adı: murattotur09-jpg
- GitHub Repo Linki: https://github.com/murattotur09-jpg/bpr103-odev2-api-260053035, https://github.com/murattotur09-jpg/bpr103-odev2-web-260053035
- Yayın Adresi (Ön Yüz): https://murattotur09-jpg.github.io/bpr103-odev2-web-260053035/
- API Adresi: https://bpr103-odev2-api-260053035.onrender.com

## Yerel Kurulum ve Çalıştırma

```bash
npm install
npm run dev
```

Sunucu varsayılan olarak `http://localhost:3000` adresinde başlar (`process.env.PORT || 3000`).

## API Yolları

| Yöntem | Yol | Sorgu / Gövde | Başarılı | Hatalı |
| :--- | :--- | :--- | :---: | :---: |
| GET | `/` | — | 200 | — |
| GET | `/api/urunler` | `?kategori=`, `?ara=`, `?vejetaryen=true`, `?stokta=true`, `?enFazlaFiyat=`, `?sirala=` | 200 | 400 |
| GET | `/api/urunler/istatistik` | — | 200 | — |
| GET | `/api/urunler/:id` | — | 200 | 400, 404 |
| POST | `/api/urunler` | `{ ad, kategori, fiyat, aciklama, vejetaryen, stokta }` | 201 | 400 |
| PUT | `/api/urunler/:id` | `{ ad, kategori, fiyat, aciklama, vejetaryen, stokta }` | 200 | 400, 404 |
| DELETE | `/api/urunler/:id` | — | 204 | 400, 404 |
| GET | `/api/siparisler` | `?durum=hazirlaniyor|hazir|teslim-edildi` | 200 | 400 |
| GET | `/api/siparisler/:id` | — | 200 | 400, 404 |
| POST | `/api/siparisler` | `{ masaNo, kalemler: [{ urunId, adet }] }` | 201 | 400 |
| PUT | `/api/siparisler/:id` | `{ durum }` | 200 | 400, 404 |
| DELETE | `/api/siparisler/:id` | — | 204 | 400, 404 |

## Örnek `fetch` Kullanımları (Tarayıcı Konsolu)

```js
// 1. Ürünleri filtreleme ve enFazlaFiyat denemesi
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/urunler?kategori=tatli&enFazlaFiyat=150&sirala=fiyat-artan").then(r => r.json()).then(console.log);

// 2. İstatistikler
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/urunler/istatistik").then(r => r.json()).then(console.log);

// 3. Yeni ürün ekleme (hatalı - 400 denetim hatası)
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/urunler", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ad: "A", kategori: "tatli", fiyat: "85", aciklama: "", vejetaryen: true, stokta: true })
}).then(async r => console.log(r.status, await r.json()));

// 4. Bulunamayan ürün (404)
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/urunler/999").then(async r => console.log(r.status, await r.json()));

// 5. Yeni sipariş oluşturma
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/siparisler", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ masaNo: 5, kalemler: [{ urunId: 1, adet: 2 }], toplam: 1 })
}).then(async r => console.log(r.status, await r.json()));

// 6. Geçersiz durum geçişi (400)
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/siparisler/1", {
  method: "PUT",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ durum: "teslim-edildi" })
}).then(async r => console.log(r.status, await r.json()));

// 7. Tanımlanmamış adres (404)
fetch("https://bpr103-odev2-api-260053035.onrender.com/api/olmayan-yol").then(async r => console.log(r.status, await r.json()));
```

*(Ekran görüntülerini `ekran-goruntuleri/` klasörüne ekleyiniz.)*

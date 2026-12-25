export const KATEGORILER = ["kahve", "soguk-icecek", "tatli", "atistirmalik"];
export const DURUMLAR = ["hazirlaniyor", "hazir", "teslim-edildi"];

export function idSayiyaCevir(deger) {
  if (!/^\d+$/.test(String(deger))) {
    return null;
  }
  const sayi = Number(deger);
  return Number.isSafeInteger(sayi) && sayi > 0 ? sayi : null;
}

export function urunDenetle(govde = {}) {
  const hatalar = [];

  if (typeof govde.ad !== "string") {
    hatalar.push("Ürün adı metin olarak gönderilmelidir.");
  } else {
    const kirpilmisAd = govde.ad.trim();
    if (kirpilmisAd.length < 2 || kirpilmisAd.length > 40) {
      hatalar.push("Ürün adı 2 ile 40 karakter arasında olmalıdır.");
    }
  }

  if (typeof govde.kategori !== "string" || !KATEGORILER.includes(govde.kategori)) {
    hatalar.push(`Kategori şunlardan biri olmalıdır: ${KATEGORILER.join(", ")}.`);
  }

  if (!Number.isInteger(govde.fiyat) || govde.fiyat < 1 || govde.fiyat > 2000) {
    hatalar.push("Fiyat 1 ile 2000 arasında bir tam sayı olmalıdır.");
  }

  if (typeof govde.aciklama !== "string") {
    hatalar.push("Açıklama metin olarak gönderilmelidir.");
  } else if (govde.aciklama.length > 200) {
    hatalar.push("Açıklama en fazla 200 karakter olabilir.");
  }

  if (typeof govde.vejetaryen !== "boolean") {
    hatalar.push("Vejetaryen alanı true veya false olmalıdır.");
  }

  if (typeof govde.stokta !== "boolean") {
    hatalar.push("Stokta alanı true veya false olmalıdır.");
  }

  return hatalar;
}

export function siparisDenetle(govde = {}, urunler = []) {
  const hatalar = [];

  if (!Number.isInteger(govde.masaNo) || govde.masaNo < 1 || govde.masaNo > 30) {
    hatalar.push("Masa numarası 1 ile 30 arasında bir tam sayı olmalıdır.");
  }

  if (!Array.isArray(govde.kalemler) || govde.kalemler.length === 0) {
    hatalar.push("Sipariş en az bir kalem içermelidir.");
    return hatalar;
  }

  const gorulenUrunler = new Set();

  for (let i = 0; i < govde.kalemler.length; i++) {
    const kalem = govde.kalemler[i];
    const sira = i + 1;

    if (typeof kalem !== "object" || kalem === null || Array.isArray(kalem)) {
      hatalar.push(`${sira}. kalem geçerli bir nesne olmalıdır.`);
      continue;
    }

    if (!Number.isInteger(kalem.urunId) || kalem.urunId < 1) {
      hatalar.push(`${sira}. kalem: Geçerli bir ürün ID değeri gönderilmelidir.`);
    } else {
      if (gorulenUrunler.has(kalem.urunId)) {
        hatalar.push(`${sira}. kalem: Aynı ürün siparişte birden fazla kez geçemez.`);
      } else {
        gorulenUrunler.add(kalem.urunId);
      }

      const urun = urunler.find((u) => u.id === kalem.urunId);
      if (!urun) {
        hatalar.push(`${sira}. kalem: Ürün bulunamadı.`);
      } else if (!urun.stokta) {
        hatalar.push(`${sira}. kalem: Bu ürün şu an stokta yok.`);
      }
    }

    if (!Number.isInteger(kalem.adet) || kalem.adet < 1 || kalem.adet > 10) {
      hatalar.push(`${sira}. kalem: Adet 1 ile 10 arasında bir tam sayı olmalıdır.`);
    }
  }

  return hatalar;
}

export function durumGecisiDenetle(mevcutDurum, yeniDurum) {
  if (mevcutDurum === "teslim-edildi") {
    return "Teslim edilmiş bir sipariş değiştirilemez.";
  }

  if (typeof yeniDurum !== "string" || !DURUMLAR.includes(yeniDurum)) {
    return `Geçersiz durum. İzin verilen değerler: ${DURUMLAR.join(", ")}.`;
  }

  if (mevcutDurum === "hazirlaniyor" && yeniDurum !== "hazir") {
    return "Hazırlanan bir sipariş önce hazır durumuna geçmeli.";
  }

  if (mevcutDurum === "hazir" && yeniDurum !== "teslim-edildi") {
    return "Hazır durumundaki bir sipariş yalnızca teslim-edildi durumuna geçebilir.";
  }

  return null;
}

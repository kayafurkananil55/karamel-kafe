const aktifUye = JSON.parse(localStorage.getItem('karamelUye'));

window.onload = () => {
    if (aktifUye) navbarGuncelle();
    if (document.getElementById('anasayfa-duyurular')) duyurulariYukle();
    if (document.getElementById('tablo-sicak-kahveler')) menuYukle();
    if (document.getElementById('panel-alani')) panelYukle();
};

function temizle(metin) {
    return String(metin || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function yaz(id, metin) {
    document.getElementById(id).innerHTML = temizle(metin);
}

function deger(id) {
    return document.getElementById(id).value;
}

function mesajYazdir(kutuId, tur, metin) {
    document.getElementById(kutuId).innerHTML = '<div class="alert alert-' + tur + '" role="alert">' + temizle(metin) + '</div>';
}

function uyariVer(kutuId, tur, metin) {
    alert(metin);
    mesajYazdir(kutuId, tur, metin);
}

function panelHatasi(hata) {
    mesajYazdir('panel-mesaj', 'danger', hata);
}

function veriGetir(adres, islem, hataIslem) {
    fetch(adres)
        .then((cevap) => cevap.json())
        .then((veri) => {
            if (veri.hata) return hataIslem(veri.hata);
            islem(veri);
        })
        .catch(() => hataIslem('Sunucuya bağlanılamadı.'));
}

function veriGonder(adres, metod, veri, kutuId, islem) {
    fetch(adres, { method: metod, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(veri) })
        .then((cevap) => cevap.json())
        .then((sonuc) => {
            if (sonuc.hata) return uyariVer(kutuId, 'danger', sonuc.hata);
            islem(sonuc);
        })
        .catch(() => uyariVer(kutuId, 'danger', 'Sunucuya bağlanılamadı.'));
}

function cikisYap() {
    localStorage.removeItem('karamelUye');
    alert('Çıkış yapıldı.');
    window.location.href = 'giris.html';
}

function navbarGuncelle() {
    let sinif = 'menu-link';
    if (document.getElementById('panel-alani')) sinif = 'menu-link active';
    document.getElementById('navbar-kullanici-alani').innerHTML =
        '<a class="' + sinif + '" href="panel.html">Panelim</a>' +
        '<a class="menu-link-buton" href="giris.html" onclick="cikisYap()">Çıkış Yap</a>';
}

function duyurulariYukle() {
    const kutu = document.getElementById('anasayfa-duyurular');
    veriGetir('/api/duyurular', (duyurular) => {
        let html = '';
        for (let i = 0; i < duyurular.length; i++) {
            html += '<div class="duyuru-kart">' +
                '<div class="duyuru-tarih mb-1">' + temizle(duyurular[i].tarih) + '</div>' +
                '<h5 class="fw-bold mb-1">' + temizle(duyurular[i].baslik) + '</h5>' +
                '<p class="mb-0 text-secondary">' + temizle(duyurular[i].icerik) + '</p></div>';
        }
        kutu.innerHTML = html || '<p class="text-muted mb-0">Şu an aktif bir duyuru bulunmamaktadır.</p>';
    }, () => {
        kutu.innerHTML = '<p class="text-danger mb-0">Duyurular yüklenirken bir hata oluştu.</p>';
    });
}

function fiyatHucreleri(u) {
    return '<td>' + temizle(u.fiyat_kucuk) + ' TL</td><td>' + temizle(u.fiyat_orta) + ' TL</td><td>' + temizle(u.fiyat_buyuk) + ' TL</td>';
}

function kategoriYaz(urunler, kategori, tabloId) {
    let html = '';
    for (let i = 0; i < urunler.length; i++) {
        const u = urunler[i];
        if (u.kategori === kategori) {
            html += '<tr><td><strong>' + temizle(u.urun_adi) + '</strong></td><td>' + temizle(u.aciklama) + '</td>' + fiyatHucreleri(u) + '</tr>';
        }
    }
    document.getElementById(tabloId).innerHTML = html || '<tr><td colspan="5" class="text-center text-muted">Bu kategoride ürün bulunamadı.</td></tr>';
}

function menuYukle() {
    veriGetir('/api/menu', (urunler) => {
        kategoriYaz(urunler, 'Sıcak Kahveler', 'tablo-sicak-kahveler');
        kategoriYaz(urunler, 'Soğuk Kahveler', 'tablo-soguk-kahveler');
        kategoriYaz(urunler, 'Tatlılar', 'tablo-tatlilar');
    }, () => {
        const hata = '<tr><td colspan="5" class="text-center text-danger">Menü verileri yüklenirken hata oluştu.</td></tr>';
        document.getElementById('tablo-sicak-kahveler').innerHTML = hata;
        document.getElementById('tablo-soguk-kahveler').innerHTML = hata;
        document.getElementById('tablo-tatlilar').innerHTML = hata;
    });
}

function kayitOl(e) {
    e.preventDefault();
    const uye = {
        ad: deger('kayit-ad').trim(),
        soyad: deger('kayit-soyad').trim(),
        eposta: deger('kayit-eposta').trim(),
        sifre: deger('kayit-sifre'),
        dogum_tarihi: deger('kayit-dogum-tarihi'),
        cinsiyet: document.querySelector('input[name="cinsiyet"]:checked').value,
        eposta_bildirim: document.getElementById('tercih-eposta').checked,
        sms_bildirim: document.getElementById('tercih-sms').checked
    };
    if (!uye.ad || !uye.soyad || !uye.eposta || !uye.sifre || !uye.dogum_tarihi) {
        return uyariVer('kayit-mesaj', 'danger', 'Lütfen tüm zorunlu alanları (Ad, Soyad, E-posta, Şifre, Doğum Tarihi) doldurunuz.');
    }
    if (!uye.eposta.includes('@')) return uyariVer('kayit-mesaj', 'danger', 'Lütfen @ işareti içeren geçerli bir e-posta adresi giriniz.');
    if (uye.sifre.length < 4) return uyariVer('kayit-mesaj', 'danger', 'Şifreniz en az 4 karakter olmalıdır.');
    veriGonder('/api/uyeler', 'POST', uye, 'kayit-mesaj', () => {
        uyariVer('kayit-mesaj', 'success', 'Kayıt başarılı! Giriş sayfasına yönlendiriliyorsunuz.');
        document.getElementById('kayit-formu').reset();
        setTimeout(() => { window.location.href = 'giris.html'; }, 1200);
    });
}

function girisYap(e) {
    e.preventDefault();
    const eposta = deger('giris-eposta').trim();
    const sifre = deger('giris-sifre');
    if (!eposta || !sifre) return uyariVer('giris-mesaj', 'danger', 'Lütfen e-posta ve şifre alanlarını boş bırakmayınız.');
    if (!eposta.includes('@')) return uyariVer('giris-mesaj', 'danger', 'Lütfen @ işareti içeren geçerli bir e-posta adresi giriniz.');
    if (sifre.length < 4) return uyariVer('giris-mesaj', 'danger', 'Şifre en az 4 karakter olmalıdır.');
    veriGonder('/api/giris', 'POST', { eposta: eposta, sifre: sifre }, 'giris-mesaj', (sonuc) => {
        localStorage.setItem('karamelUye', JSON.stringify(sonuc.uye));
        uyariVer('giris-mesaj', 'success', sonuc.mesaj);
        window.location.href = 'panel.html';
    });
}

function panelYukle() {
    if (!aktifUye) return document.getElementById('panel-giris-uyari').classList.remove('d-none');
    document.getElementById('panel-icerik').classList.remove('d-none');
    yaz('panel-kullanici-ad', aktifUye.ad + ' ' + aktifUye.soyad);
    yaz('panel-kullanici-eposta', aktifUye.eposta);
    if (aktifUye.eposta === 'admin@karamel.com') {
        document.getElementById('admin-yonetim-bolumu').classList.remove('d-none');
        uyeTablosu();
        menuTablosu();
        duyuruTablosu();
    } else {
        document.getElementById('uye-ozel-bolumu').classList.remove('d-none');
        profilYukle();
    }
}

function bildirimMetni(u) {
    if (u.eposta_bildirim && u.sms_bildirim) return 'E-posta Bildirimi, SMS Bildirimi';
    if (u.eposta_bildirim) return 'E-posta Bildirimi';
    if (u.sms_bildirim) return 'SMS Bildirimi';
    return 'Seçilmedi';
}

function profilYukle() {
    veriGetir('/api/uyeler/' + aktifUye.id, (u) => {
        yaz('profil-ad-soyad', u.ad + ' ' + u.soyad);
        yaz('profil-eposta', u.eposta);
        yaz('profil-dogum', u.dogum_tarihi || 'Belirtilmedi');
        yaz('profil-cinsiyet', u.cinsiyet || 'Belirtilmedi');
        yaz('profil-bildirim', bildirimMetni(u));
        yaz('profil-kayit-tarihi', u.kayit_tarihi);
    }, panelHatasi);
}

function sifreGuncelle(e) {
    e.preventDefault();
    const sifre = deger('yeni-sifre');
    if (sifre.length < 4) return uyariVer('panel-mesaj', 'warning', 'Yeni şifreniz en az 4 karakter olmalıdır.');
    if (sifre !== deger('yeni-sifre-tekrar')) return uyariVer('panel-mesaj', 'danger', 'Girdiğiniz şifreler birbiriyle uyuşmuyor.');
    veriGonder('/api/uyeler/' + aktifUye.id + '/sifre', 'PUT', { sifre: sifre }, 'panel-mesaj', (sonuc) => {
        uyariVer('panel-mesaj', 'success', sonuc.mesaj);
        document.getElementById('uye-sifre-form').reset();
    });
}

function hesabimiSil() {
    if (!confirm('Hesabınızı kalıcı olarak silmek istediğinize emin misiniz?')) return;
    veriGonder('/api/uyeler/' + aktifUye.id, 'DELETE', {}, 'panel-mesaj', () => {
        localStorage.removeItem('karamelUye');
        alert('Hesabınız başarıyla silindi.');
        window.location.href = 'index.html';
    });
}

function tabloDoldur(adres, ad, bosSatir, satirYap) {
    veriGetir(adres, (kayitlar) => {
        let html = '';
        for (let i = 0; i < kayitlar.length; i++) {
            html += satirYap(kayitlar[i]);
        }
        document.getElementById('panel-' + ad + '-tablo').innerHTML = html || bosSatir;
        document.getElementById('ozet-' + ad + '-sayi').innerHTML = kayitlar.length;
    }, panelHatasi);
}

function uyeTablosu() {
    tabloDoldur('/api/uyeler', 'uye', '', (u) => {
        let durum = '<span class="durum-aktif">Aktif</span>';
        let buton = 'onclick="durumDegistir(' + u.id + ', \'pasif\')">Pasif Yap</button>';
        if (u.durum === 'pasif') {
            durum = '<span class="durum-pasif">Pasif</span>';
            buton = 'onclick="durumDegistir(' + u.id + ', \'aktif\')">Aktif Yap</button>';
        }
        let islemler = '<button class="btn btn-sm btn-warning me-1" ' + buton +
            '<button class="btn btn-sm btn-danger" onclick="uyeSil(' + u.id + ')">Sil</button>';
        if (u.eposta === 'admin@karamel.com') islemler = '<span class="text-muted small">Yönetici</span>';
        return '<tr><td>' + u.id + '</td><td><strong>' + temizle(u.ad + ' ' + u.soyad) + '</strong></td>' +
            '<td>' + temizle(u.eposta) + '</td><td>' + temizle(u.dogum_tarihi || '-') + '</td>' +
            '<td>' + temizle(u.cinsiyet || '-') + '</td><td>' + bildirimMetni(u) + '</td>' +
            '<td>' + durum + '</td><td>' + islemler + '</td></tr>';
    });
}

function menuTablosu() {
    tabloDoldur('/api/menu', 'menu', '<tr><td colspan="7" class="text-center text-muted">Kayıtlı ürün yok.</td></tr>', (u) => {
        return '<tr><td>' + u.id + '</td><td><strong>' + temizle(u.urun_adi) + '</strong></td>' +
            '<td><span class="badge kategori-rozet fw-semibold">' + temizle(u.kategori) + '</span></td>' + fiyatHucreleri(u) +
            '<td><button class="btn btn-sm btn-warning me-1" onclick="menuDuzenle(' + u.id + ')">Fiyat Güncelle</button> ' +
            '<button class="btn btn-sm btn-danger" onclick="menuSil(' + u.id + ')">Sil</button></td></tr>';
    });
}

function duyuruTablosu() {
    tabloDoldur('/api/duyurular', 'duyuru', '<tr><td colspan="5" class="text-center text-muted">Kayıtlı duyuru yok.</td></tr>', (d) => {
        return '<tr><td>' + d.id + '</td><td><strong>' + temizle(d.baslik) + '</strong></td>' +
            '<td>' + temizle(d.tarih) + '</td><td>' + temizle(d.icerik) + '</td>' +
            '<td><button class="btn btn-sm btn-danger" onclick="duyuruSil(' + d.id + ')">Sil</button></td></tr>';
    });
}

function durumDegistir(id, yeniDurum) {
    veriGonder('/api/uyeler/' + id + '/durum', 'PUT', { durum: yeniDurum }, 'panel-mesaj', (sonuc) => {
        mesajYazdir('panel-mesaj', 'success', sonuc.mesaj);
        uyeTablosu();
    });
}

function kayitSil(adres, soru, tabloYenile) {
    if (!confirm(soru)) return;
    veriGonder(adres, 'DELETE', {}, 'panel-mesaj', (sonuc) => {
        mesajYazdir('panel-mesaj', 'success', sonuc.mesaj);
        tabloYenile();
    });
}

function uyeSil(id) {
    kayitSil('/api/uyeler/' + id, 'Bu üyeyi silmek istediğinize emin misiniz?', uyeTablosu);
}

function menuSil(id) {
    kayitSil('/api/menu/' + id, 'Bu ürünü menüden silmek istediğinize emin misiniz?', menuTablosu);
}

function duyuruSil(id) {
    kayitSil('/api/duyurular/' + id, 'Bu duyuruyu silmek istediğinize emin misiniz?', duyuruTablosu);
}

function menuKaydet(e) {
    e.preventDefault();
    const id = deger('menu-id');
    const urun = {
        urun_adi: deger('menu-urun-adi').trim(),
        kategori: deger('menu-kategori'),
        aciklama: deger('menu-aciklama').trim(),
        fiyat_kucuk: Number(deger('menu-fiyat-kucuk')),
        fiyat_orta: Number(deger('menu-fiyat-orta')),
        fiyat_buyuk: Number(deger('menu-fiyat-buyuk'))
    };
    let adres = '/api/menu';
    let metod = 'POST';
    if (id !== '') {
        adres = '/api/menu/' + id;
        metod = 'PUT';
    }
    veriGonder(adres, metod, urun, 'panel-mesaj', (sonuc) => {
        uyariVer('panel-mesaj', 'success', sonuc.mesaj);
        menuFormTemizle();
        menuTablosu();
    });
}

function menuDuzenle(id) {
    veriGetir('/api/menu/' + id, (u) => {
        document.getElementById('menu-id').value = u.id;
        document.getElementById('menu-urun-adi').value = u.urun_adi;
        document.getElementById('menu-kategori').value = u.kategori;
        document.getElementById('menu-aciklama').value = u.aciklama;
        document.getElementById('menu-fiyat-kucuk').value = u.fiyat_kucuk;
        document.getElementById('menu-fiyat-orta').value = u.fiyat_orta;
        document.getElementById('menu-fiyat-buyuk').value = u.fiyat_buyuk;
        document.getElementById('menu-kaydet-btn').innerHTML = 'Ürünü Güncelle';
        document.getElementById('menu-iptal-btn').classList.remove('d-none');
    }, panelHatasi);
}

function menuFormTemizle() {
    document.getElementById('panel-menu-form').reset();
    document.getElementById('menu-id').value = '';
    document.getElementById('menu-kaydet-btn').innerHTML = 'Yeni Ürün Ekle';
    document.getElementById('menu-iptal-btn').classList.add('d-none');
}

function duyuruEkle(e) {
    e.preventDefault();
    const duyuru = {
        baslik: deger('duyuru-baslik').trim(),
        tarih: deger('duyuru-tarih'),
        icerik: deger('duyuru-icerik').trim()
    };
    veriGonder('/api/duyurular', 'POST', duyuru, 'panel-mesaj', (sonuc) => {
        uyariVer('panel-mesaj', 'success', sonuc.mesaj);
        document.getElementById('panel-duyuru-form').reset();
        duyuruTablosu();
    });
}

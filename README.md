# 10 Parmak

Türkçe F ve Q klavye için on parmak yazma programı: dersler, oyunlar ve piyano. İnternet gerektirmez.

## İndirme

**Kurulum dosyası (Windows):** Projeyi zip olarak indirdiyseniz [kurulum](kurulum) klasöründedir. Ayrıca: [Son sürüm sayfasından](https://github.com/sabribeyaz-bot/10-parmak/releases/latest) `10_Parmak_Kurulum_` ile başlayan exe'yi indirip çift tıklayın. Eski sürümün üstüne kurulur, kullanıcı kayıtları korunur, masaüstüne simge koyar. Ağda oynama da çalışır.

**Kurmadan, tek dosya:** [10_Parmak_3.1_tek_dosya.html](10_Parmak_3.1_tek_dosya.html) sayfasını açın, sağ üstteki indirme düğmesine (Download raw file) basın, inen dosyaya çift tıklayın. Dersler, bütün oyunlar ve piyano çalışır. Aynı ağda oynama bu dosyada yoktur, internette oynama çalışır.

**İnternette oynamak için:** Oyunlar sayfasında **İnternette oyna**'yı açın. Bir kişi bir kez oda kurup çıkan davet kodunu gönderir, 2-4 kişi kodla katılır. Oda ve arkadaşlar listede kalır; kod yeniden istenmez, kimin programı açık görünür. Oda kuracak kişinin kendi oyun sunucusu olmalıdır; sunucunun kaynağı ve kurulumu [sunucu](sunucu) klasöründedir.

**Ağda oynamak için:** Yeşil **Code** düğmesinden **Download ZIP** seçin, zip'i bir klasöre çıkarın, **10 Parmak.cmd** dosyasına çift tıklayın. Masaüstü kısayolu için **Masaustu kisayolu.cmd** dosyasını bir kez çalıştırın; eski sürümün kısayolunu da yeni sürüme çevirir. Masaüstündeki simgenin aynısı, program böyle açılınca görev çubuğunda da görünür, tek dosyalık sürüm tarayıcı sekmesinde açıldığı için orada tarayıcının simgesi kalır.

İlerlemeniz bu bilgisayarda, tarayıcının içinde saklanır. **10 Parmak.cmd** ile açarsanız kullanıcıların bir kopyası `%LOCALAPPDATA%\10Parmak-Kayit` klasöründe de tutulur; yeni sürüme geçince ya da başka tarayıcıda açılınca kullanıcılar oradan geri gelir. Tek dosyalık sürümü hep aynı tarayıcıda açın. Eski kurulumdan taşımak için açılış ekranındaki **Yedek** düğmesiyle dosya alın, yeni sürümde aynı düğmeyle yükleyin.

## Klavye görünümü

Tercihler'deki **Klavyem** bölümünden ya da klavyenin altındaki **Klavye seç** düğmesinden ekrandaki klavye seçilir: Standart, Logitech MX Keys S, MX Keys Mini, K120, Apple Magic Keyboard, Lenovo ThinkPad, Razer BlackWidow V4, Corsair K70, SteelSeries Apex Pro TKL, Keychron K2 ve HyperX Alloy Origins 60. Çizimler `web/js/klavyeler.js` ve `web/css/klavyeler.css` içindedir. Marka adları yalnızca klavyeyi tanıtmak içindir, bu program o firmalarla bağlantılı değildir.

## Dersler

Q ve F için ayrı ayrı 99 ders, ayrıca her 3 derste bir tekrar, karma rakam ve işaret dersleri ve 4 ek ders vardır. Her harf, rakam ve işaret kendi dersinde öğretilir. Dersi geçmek için genel barajın yanında yeni harfi de en az %95 doğru ve diğer harflere yakın hızda yazmak gerekir; yalnız o eksikse 1 dakikalık ek tur yeter. Ders uzunluğu Tercihler'den Kısa, Normal ya da Uzun seçilir.

Ders metinleri `araclar/ders_kaynak/` klasöründedir; `node araclar/ders_kaynak/ders_kur.js` komutu `web/js/dersler.js` dosyasını kurar.

## Kurulum exe'si hakkında

Exe, yaygın ve açık kaynaklı Inno Setup ile bu depodaki kaynaktan GitHub'ın Windows makinesinde üretilir (`araclar/kurulum.iss`). Yalnızca dosyaları kopyalar ve kısayol koyar; komut çalıştırmaz, yönetici izni istemez. Dijital imzalı olmadığı için Windows "bilinmeyen yayıncı" uyarısı gösterebilir. Virüs uyarısı çıkarsa Defender'ı kapatmayın, yukarıdaki ZIP ya da tek dosya yolunu kullanın.

Eski 2.3 kurulumu IExpress ile hazırlanmıştı ve Defender onu makine öğrenmesi tahminiyle (Trojan:Win32/Sabsik.FL.A!ml) engellemişti; o dosya kaldırıldı.

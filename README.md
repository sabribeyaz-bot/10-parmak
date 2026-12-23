# 10 Parmak

Türkçe F ve Q klavye için on parmak yazma programı: dersler, oyunlar ve piyano. İnternet gerektirmez.

## İndirme

**Kurulum dosyası (Windows):** [Son sürüm sayfasından](https://github.com/sabribeyaz-bot/10-parmak/releases/latest) `10_Parmak_Kurulum_` ile başlayan exe'yi indirip çift tıklayın. Eski sürümün üstüne kurulur, kullanıcı kayıtları korunur, masaüstüne simge koyar. Ağda oynama da çalışır.

**Kurmadan, tek dosya:** [10_Parmak_2.6_tek_dosya.html](10_Parmak_2.6_tek_dosya.html) sayfasını açın, sağ üstteki indirme düğmesine (Download raw file) basın, inen dosyaya çift tıklayın. Dersler, bütün oyunlar ve piyano çalışır. Ağda oynama bu dosyada yoktur.

**Ağda oynamak için:** Yeşil **Code** düğmesinden **Download ZIP** seçin, zip'i bir klasöre çıkarın, **10 Parmak.cmd** dosyasına çift tıklayın. Masaüstü kısayolu için **Masaustu kisayolu.cmd** dosyasını bir kez çalıştırın; eski sürümün kısayolunu da yeni sürüme çevirir. Masaüstündeki simgenin aynısı, program böyle açılınca görev çubuğunda da görünür, tek dosyalık sürüm tarayıcı sekmesinde açıldığı için orada tarayıcının simgesi kalır.

İlerlemeniz bu bilgisayarda, tarayıcının içinde saklanır. **10 Parmak.cmd** ile açarsanız kullanıcıların bir kopyası `%LOCALAPPDATA%\10Parmak-Kayit` klasöründe de tutulur; yeni sürüme geçince ya da başka tarayıcıda açılınca kullanıcılar oradan geri gelir. Tek dosyalık sürümü hep aynı tarayıcıda açın. Eski kurulumdan taşımak için açılış ekranındaki **Yedek** düğmesiyle dosya alın, yeni sürümde aynı düğmeyle yükleyin.

## Kurulum exe'si hakkında

Exe, yaygın ve açık kaynaklı Inno Setup ile bu depodaki kaynaktan GitHub'ın Windows makinesinde üretilir (`araclar/kurulum.iss`). Yalnızca dosyaları kopyalar ve kısayol koyar; komut çalıştırmaz, yönetici izni istemez. Dijital imzalı olmadığı için Windows "bilinmeyen yayıncı" uyarısı gösterebilir. Virüs uyarısı çıkarsa Defender'ı kapatmayın, yukarıdaki ZIP ya da tek dosya yolunu kullanın.

Eski 2.3 kurulumu IExpress ile hazırlanmıştı ve Defender onu makine öğrenmesi tahminiyle (Trojan:Win32/Sabsik.FL.A!ml) engellemişti; o dosya kaldırıldı.

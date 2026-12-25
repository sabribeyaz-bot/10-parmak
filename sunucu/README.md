# 10 Parmak internet oyun sunucusu

Oda kodunu bilen 2-4 oyuncunun durumunu birbirine iletir. Tek TCP kapısı kullanır (varsayılan 47811).

- **Şifreleme:** Adlar ve yarış bilgisi oyuncuların bilgisayarında oda koduyla (PBKDF2 + AES-256-GCM) şifrelenir. Sunucu oda kodunu bilmez, içeriği okuyamaz, diske yazmaz. Kendi HTTPS sertifikası gerekmez.
- **Sınırlar:** En çok 30 oda, adres başına 4 oda, 200 bağlantı, saniyede 60 istek. Yanlış oda kodu denemeleri yavaşlatılır.
- **Yetki:** root olarak başlarsa kapıyı açtıktan sonra boş bir klasöre kapanır ve yetkisiz bir kullanıcıya geçer.
- **Sunucu adresi bu depoda yazmaz.** Programda bir kez girilir, davet kodunun içinde gider.

## Derleme

`GO=/yol/go1.17/bin/go ./derle.sh` sunucuyu ZyXEL NSA221 (ARMv5, Linux 2.6.24) için derler ve `cikti/` içine NAS paketini koyar. Başka bir bilgisayarda çalıştırmak için `go build` yeterlidir.

## NSA221'e kurma

`nas-paketi/kur.py` paketi NAS'ın kendi paket yöneticisiyle kurar; NAS'a bağlanmak için ayrı bir projedeki `app/server.py` dosyasını kullanır. Paket NAS'ta 50010 kapısını kullanır: bu, FTP veri aralığının (50000-50010) modemde zaten yönlendirilmiş son kapısıdır, yeni yönlendirme gerekmez. Başka bir kurulumda kapı `init.d/OnParmak` içinde değiştirilir. NAS'ın yönetim kapıları (80, 443, 445) internete açılmamalıdır.

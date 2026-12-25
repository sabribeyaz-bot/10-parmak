"""10 Parmak oyun sunucusunu ZyXEL NSA221'e kurar (NAS'ın kendi paket sistemiyle).

NAS'a bağlanan kod nas221 projesindedir (app/server.py); parola yalnızca bu pencerede sorulur, hiçbir yere yazılmaz.
Kullanım: python kur.py <nas klasörü> [--kaldir]
"""
import ftplib, getpass, hashlib, io, socket, sys, time, traceback, urllib.request
from datetime import datetime
from pathlib import Path

BURASI = Path(__file__).resolve().parent
DEPO = "/admin/zy-pkgs"
AD, KAPI = "OnParmak", 50010  # kapı, NAS paketindeki init.d/OnParmak ile aynı olmalı
GUNLUK = BURASI / "kurulum-gunlugu.txt"


def yaz(s):
    print(s, flush=True)
    with GUNLUK.open("a", encoding="utf-8") as f:
        f.write(f"{datetime.now():%Y-%m-%d %H:%M:%S} {s}\n")


def parola_sor(uyari=""):
    """Parolayı küçük bir pencerede sorar (yıldızlı); pencere açılamazsa konsolda."""
    metin = f"{uyari}NAS yönetici (admin) parolasını yazıp Enter'a basın:"
    try:
        import tkinter
        from tkinter import simpledialog
        kok = tkinter.Tk()
    except Exception:
        return getpass.getpass(metin + " (yazarken görünmez) ")
    kok.withdraw()
    kok.attributes("-topmost", True)
    try:
        parola = simpledialog.askstring("10 Parmak - NAS kurulumu", metin, show="*", parent=kok)
    finally:
        kok.destroy()
    if not parola:
        raise SystemExit("Parola yazılmadı, kurulum yapılmadı.")
    return parola


def acik(host, port, sure=4):
    try:
        socket.create_connection((host, port), sure).close()
        return True
    except OSError:
        return False


def sunucu_yanit(host):
    try:
        r = urllib.request.build_opener(urllib.request.ProxyHandler({})).open(f"http://{host}:{KAPI}/10p/selam", data=b"", timeout=6)
        return b"program=10parmak" in r.read(200)
    except OSError as e:
        yaz(f"  {'NAS' if host.startswith('192.168.') else 'internet adresi'}: {getattr(e, 'reason', e)}")
        return False


def birlestir(eski, yeni):
    """NAS'ın paket listesindeki öteki paketler kalır, yalnız bizim kaydımız yenilenir."""
    bloklar = [b.strip("\n") for b in eski.replace("\r", "").split("\n\n") if b.strip()]
    bloklar = [b for b in bloklar if f"Package: {AD}" not in b.split("\n")]
    return "\n\n".join(bloklar + [yeni.strip()]) + "\n\n"


def durum(z):
    r = z.execute_one(f'zy-pkgs query "{AD}"', timeout=20)
    return r["rows"][0] if r["rows"] else {}


def main():
    klasor = Path(sys.argv[1])
    kaldir = "--kaldir" in sys.argv
    sys.path.insert(0, str(klasor / "app"))
    import server as nas

    if acik(nas.DEFAULT_HOST, 80):
        host, ftp, web = nas.DEFAULT_HOST, 21, None
    elif acik(nas.REMOTE_HOST, 42121) and acik(nas.REMOTE_HOST, nas.DEFAULT_WEB_PORT):
        host, ftp, web = nas.REMOTE_HOST, 42121, nas.DEFAULT_WEB_PORT
    else:
        raise SystemExit("NAS'a ulaşılamadı. NAS açık mı, bu bilgisayar internete bağlı mı?")
    yaz(f"NAS bulundu: {'aynı ağda' if web is None else 'internet üzerinden (şifreli)'}")
    for deneme in range(3):
        parola = parola_sor("Parola kabul edilmedi, yeniden deneyin.\n" if deneme else "")
        z = nas.ZySHClient(host, "admin", parola, web)
        if z.ensure_login():
            break
        yaz("NAS girişi kabul edilmedi.")
    else:
        raise SystemExit("Parola 3 kez kabul edilmedi. Doğru parolayla yeniden başlatın.")
    if z.default_password_warning:
        yaz("DİKKAT: NAS hâlâ fabrika parolasında. Bunu değiştirmeden NAS'ı internete açık tutmayın.")
    surum = z.execute_one("show system fwversion", timeout=20)["rows"]
    yaz(f"NAS yazılımı: {surum}")

    if kaldir:
        sonuc = z.execute_one(f'zy-pkgs disable "{AD}"', timeout=60)
        yaz(f"Kapatılıyor: {sonuc}")
        yaz("Sunucu kapatıldı. Paketi silmek için NAS panelinde Package Management > Uninstall yeterlidir.")
        return

    while not kur(nas, z, host, ftp, web, parola):
        # Düzeltilmiş paket bu klasöre konunca parola yeniden sorulmadan kurulur. Parola yalnız bu pencerenin belleğinde durur.
        yaz("Pencere açık kalsın: düzeltilmiş paket gelirse kendiliğinden kurulacak (en çok 2 saat).")
        eski, son = ozet(), time.time() + 7200
        while time.time() < son and (ozet() == eski or not paket_tam()):
            time.sleep(5)
        if time.time() >= son:
            raise SystemExit("Yeni paket gelmedi.")


def ozet():
    return [(p.name, p.stat().st_size, p.stat().st_mtime) for p in sorted(BURASI.glob(f"{AD}_*.zpkg"))] + [(BURASI / "ZYPKGS").stat().st_mtime]


def paketimiz():
    """ZYPKGS içinde adı geçen paket dosyası."""
    satir = dict(x.split(": ", 1) for x in (BURASI / "ZYPKGS").read_text("latin-1").splitlines() if ": " in x)
    return BURASI / satir["Filename"], satir["MD5SUM"]


def paket_tam():
    try:
        dosya, md5 = paketimiz()
        return hashlib.md5(dosya.read_bytes()).hexdigest() == md5
    except (OSError, KeyError):
        return False


def bekle(z, kosul, kac=40):
    for _ in range(kac):
        time.sleep(3)
        d = durum(z)
        if kosul(d):
            break
    return d


def kur(nas, z, host, ftp, web, parola):
    if not paket_tam():
        raise SystemExit("Paket dosyası eksik ya da bozuk.")
    paket = paketimiz()[0]
    s = nas.FTPSession(host, ftp, "admin", parola, web_port=web)
    f = s.open_transfer_client()
    try:
        try:
            f.mkd(DEPO)
        except ftplib.error_perm:
            pass
        f.cwd(DEPO)
        adlar = [n.rsplit("/", 1)[-1] for n in f.nlst()]
        yaz(f"Paket klasörü: {adlar}")
        eski = io.BytesIO()
        if "ZYPKGS" in adlar:
            f.retrbinary("RETR ZYPKGS", eski.write)
            (BURASI / f"ZYPKGS-yedek-{int(time.time())}.txt").write_bytes(eski.getvalue())
        yeni = birlestir(eski.getvalue().decode("latin-1"), (BURASI / "ZYPKGS").read_text("latin-1"))
        with paket.open("rb") as p:
            f.storbinary(f"STOR {paket.name}", p)
        f.storbinary("STOR ZYPKGS", io.BytesIO(yeni.encode("latin-1")))
        # Bu dosya varken NAS listeyi internetten indirip bizimkinin üstüne yazmaz (ZyXEL'in kendi paketleri de böyle kurulur)
        if "NO_UPDATE" not in adlar:
            f.storbinary("STOR NO_UPDATE", io.BytesIO(b""))
        f.voidcmd("TYPE I")
        if f.size(paket.name) != paket.stat().st_size:
            raise SystemExit("Paket NAS'a eksik kopyalandı. Yeniden deneyin.")
    finally:
        f.close()
        s.close()
    yaz("Paket NAS'a kopyalandı.")

    # Panelin kendi komutları: listeyi yenile, kur ve etkinleştir
    yaz(f"Liste: {z.execute_one('zy-pkgs update-list start', timeout=60)}")
    d = bekle(z, bool, 20)
    yaz(f"Listede: {d}")
    if not d:
        raise SystemExit("Paket NAS listesinde görünmedi. Günlüğe bakılacak.")
    if d.get("_status") != "Not Installed":
        sonuc = z.execute_one(f'zy-pkgs uninstall "{AD}" ""', timeout=60)
        yaz(f"Eski paket kaldırılıyor: {sonuc}")
        yaz(f"Durum: {bekle(z, lambda d: d.get('_status') == 'Not Installed')}")
    sonuc = z.execute_one(f'zy-pkgs install "{AD}" enable', timeout=60)
    yaz(f"Kurulum: {sonuc}")
    yaz(f"Durum: {bekle(z, lambda d: d.get('_status') == 'Enabled' or d.get('_errMsg'))}")
    time.sleep(12)
    ic = web is None and sunucu_yanit(host)
    dis = sunucu_yanit(nas.REMOTE_HOST)
    yaz(f"Sunucu yanıtı: aynı ağdan {'EVET' if ic else 'denenmedi' if web else 'HAYIR'}, internet adresinden {'EVET' if dis else 'HAYIR'}")
    if dis:
        yaz("BİTTİ: sunucu internetten de yanıt veriyor.")
    elif ic:
        yaz(f"Sunucu NAS'ta çalışıyor. Bu ağın içinden internet adresi denenemedi; dışarıdan denenmeli (kapı {KAPI}).")
    if not (ic or dis):
        durum_oku(nas, host, ftp, web, parola)
    return ic or dis


def durum_oku(nas, host, ftp, web, parola):
    """Sunucunun NAS'a yazdığı kısa durum dosyasını günlüğe ekler."""
    s = nas.FTPSession(host, ftp, "admin", parola, web_port=web)
    f = s.open_transfer_client()
    try:
        b = io.BytesIO()
        f.retrbinary(f"RETR {DEPO}/onparmak-durum.txt", b.write)
        yaz("NAS'taki durum:\n" + b.getvalue().decode("utf-8", "replace"))
    except ftplib.all_errors as e:
        yaz(f"NAS'taki durum okunamadı: {e}")
    finally:
        f.close()
        s.close()


if __name__ == "__main__":
    try:
        main()
    except SystemExit as e:
        if e.code:
            yaz(f"DURDU: {e.code}")
    except Exception as e:
        yaz(f"HATA: {type(e).__name__}: {e}")
        with GUNLUK.open("a", encoding="utf-8") as g:
            traceback.print_exc(file=g)

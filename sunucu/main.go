// 10 Parmak internet oyun sunucusu.
//
// Oda kodunu bilen 2-4 oyuncunun durumunu birbirine iletir. Oyuncu adları ve yarış bilgisi oyuncuların
// bilgisayarında oda koduyla şifrelenir (AES-GCM); sunucu yalnızca açamadığı metinleri bellekte tutar.
// Diske hiçbir şey yazmaz, dışarıya bağlantı kurmaz, komut çalıştırmaz.
//
// ZyXEL NSA221'in eski Linux çekirdeği (2.6.24) yüzünden Go 1.17 ile derlenir: derle.sh
package main

import (
	"crypto/subtle"
	"flag"
	"fmt"
	"io"
	"log"
	"net"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"sync"
	"syscall"
	"time"
)

const (
	enCokOyuncu  = 4
	enCokOda     = 30
	ipBasinaOda  = 4
	enCokBag     = 200
	ipBasinaBag  = 40
	enCokGovde   = 32 << 10
	enCokDurum   = 2400
	enCokMeta    = 24000
	oyuncuSuresi = 12 * time.Second // bu kadar ses çıkmayan oyuncu ayrılmış sayılır
	kuranSuresi  = 25 * time.Second // kuranın sesi kesilirse oda kapanır
	odaOmru      = 6 * time.Hour
)

type oyuncu struct {
	id, anahtar, durum string
	son                time.Time
}

type oda struct {
	kuran, ip   string // kuranın oyuncu kimliği ve adresi
	meta        string
	metaNo      int
	kilit       bool
	oyuncular   []*oyuncu // katılma sırasıyla
	acilis, son time.Time // son: kuranın son sesi
}

type kova struct {
	hak, yanlis float64 // istek hakkı; yanlış oda kodu hakkı
	son         time.Time
}

type sunucu struct {
	mu      sync.Mutex
	basla   time.Time
	odalar  map[string]*oda
	kovalar map[string]*kova
	simdi   func() time.Time
}

func yeni() *sunucu {
	return &sunucu{basla: time.Now(), odalar: map[string]*oda{}, kovalar: map[string]*kova{}, simdi: time.Now}
}

func gecerli(s string, enAz, enCok int) bool {
	if len(s) < enAz || len(s) > enCok {
		return false
	}
	for i := 0; i < len(s); i++ {
		c := s[i]
		if !(c >= '0' && c <= '9' || c >= 'a' && c <= 'z' || c >= 'A' && c <= 'Z' || c == '-' || c == '_') {
			return false
		}
	}
	return true
}

func form(govde string) map[string]string {
	f := map[string]string{}
	for _, l := range strings.Split(govde, "\n") {
		if i := strings.IndexByte(l, '='); i > 0 && i <= 8 {
			f[l[:i]] = strings.TrimSuffix(l[i+1:], "\r")
		}
	}
	return f
}

func (s *sunucu) kova(ip string, n time.Time) *kova {
	k := s.kovalar[ip]
	if k == nil {
		k = &kova{hak: 150, yanlis: 20, son: n}
		s.kovalar[ip] = k
	}
	gecen := n.Sub(k.son).Seconds()
	k.son = n
	if k.hak += gecen * 60; k.hak > 150 {
		k.hak = 150
	}
	if k.yanlis += gecen / 3; k.yanlis > 20 {
		k.yanlis = 20
	}
	return k
}

// Süresi geçenleri atar. mu tutulurken çağrılır.
func (s *sunucu) temizle(n time.Time) {
	for ad, o := range s.odalar {
		if n.Sub(o.son) > kuranSuresi || n.Sub(o.acilis) > odaOmru {
			delete(s.odalar, ad)
			continue
		}
		o.ele(n)
	}
	for ip, k := range s.kovalar {
		if n.Sub(k.son) > 5*time.Minute {
			delete(s.kovalar, ip)
		}
	}
}

func (o *oda) ele(n time.Time) {
	kalan := o.oyuncular[:0]
	for _, p := range o.oyuncular {
		if p.id == o.kuran || n.Sub(p.son) <= oyuncuSuresi {
			kalan = append(kalan, p)
		}
	}
	o.oyuncular = kalan
}

func (o *oda) cikar(id string) {
	for i, p := range o.oyuncular {
		if p.id == id {
			o.oyuncular = append(o.oyuncular[:i], o.oyuncular[i+1:]...)
			return
		}
	}
}

func (o *oda) bul(id string) *oyuncu {
	for _, p := range o.oyuncular {
		if p.id == id {
			return p
		}
	}
	return nil
}

func (s *sunucu) isle(yol, ip, govde string) string {
	s.mu.Lock()
	defer s.mu.Unlock()
	n := s.simdi()
	k := s.kova(ip, n)
	if k.hak < 1 {
		return "err=yavas"
	}
	k.hak--
	if yol == "/10p/selam" {
		return "ok=1\nprogram=10parmak\nsurum=1"
	}
	f := form(govde)
	ad, id, anahtar := f["oda"], f["id"], f["key"]
	if !gecerli(ad, 20, 40) || !gecerli(id, 6, 16) || !gecerli(anahtar, 8, 32) || !gecerli(f["d"], 0, enCokDurum) {
		return "err=istek"
	}
	switch yol {
	case "/10p/kur":
		s.temizle(n)
		if s.odalar[ad] != nil {
			return "err=var"
		}
		ayni := 0
		for _, o := range s.odalar {
			if o.ip == ip {
				ayni++
			}
		}
		if len(s.odalar) >= enCokOda || ayni >= ipBasinaOda {
			return "err=sunucudolu"
		}
		s.odalar[ad] = &oda{kuran: id, ip: ip, acilis: n, son: n, oyuncular: []*oyuncu{{id: id, anahtar: anahtar, son: n}}}
		return "ok=1"
	case "/10p/esitle":
		if k.yanlis < 1 {
			return "err=yavas"
		}
		o := s.odalar[ad]
		if o != nil && (n.Sub(o.son) > kuranSuresi || n.Sub(o.acilis) > odaOmru) {
			delete(s.odalar, ad)
			o = nil
		}
		if o == nil {
			k.yanlis--
			return "err=yok"
		}
		return s.esitle(ad, o, f, n)
	}
	return "err=istek"
}

func (s *sunucu) esitle(ad string, o *oda, f map[string]string, n time.Time) string {
	id := f["id"]
	o.ele(n)
	p := o.bul(id)
	if p != nil && subtle.ConstantTimeCompare([]byte(p.anahtar), []byte(f["key"])) != 1 {
		return "err=istek"
	}
	if f["bye"] != "" {
		if p != nil {
			if id == o.kuran {
				delete(s.odalar, ad)
			} else {
				o.cikar(id)
			}
		}
		return "ok=1"
	}
	if p == nil {
		if len(o.oyuncular) >= enCokOyuncu {
			return "err=dolu"
		}
		if o.kilit {
			return "err=basladi"
		}
		p = &oyuncu{id: id, anahtar: f["key"]}
		o.oyuncular = append(o.oyuncular, p)
	}
	p.durum, p.son = f["d"], n
	if id == o.kuran {
		o.son = n
		if m, var_ := f["meta"]; var_ {
			if !gecerli(m, 0, enCokMeta) {
				return "err=istek"
			}
			o.meta = m
			o.metaNo++
			o.kilit = f["kilit"] == "1"
		}
	}
	var b strings.Builder
	fmt.Fprintf(&b, "ok=1\nnow=%d\nmno=%d\n", n.Sub(s.basla).Milliseconds(), o.metaNo)
	// Büyük olan yarış bilgisi yalnızca değişince gönderilir
	if id != o.kuran && f["mno"] != fmt.Sprint(o.metaNo) {
		b.WriteString("meta=" + o.meta + "\n")
	}
	for _, q := range o.oyuncular {
		b.WriteString("p=" + q.id + "." + q.durum + "\n")
	}
	return b.String()
}

func (s *sunucu) ServeHTTP(w http.ResponseWriter, r *http.Request) {
	h := w.Header()
	h.Set("Content-Type", "text/plain; charset=us-ascii")
	h.Set("X-Content-Type-Options", "nosniff")
	h.Set("Cache-Control", "no-store")
	// Program sayfası dosyadan açılır (Origin: null). Sunucu çerez kullanmaz, oda kodu olmadan bilgi vermez.
	h.Set("Access-Control-Allow-Origin", "*")
	if r.Method != http.MethodPost || !strings.HasPrefix(r.URL.Path, "/10p/") {
		w.WriteHeader(http.StatusNotFound)
		return
	}
	govde, err := io.ReadAll(http.MaxBytesReader(w, r.Body, enCokGovde))
	if err != nil {
		w.WriteHeader(http.StatusBadRequest)
		return
	}
	ip, _, _ := net.SplitHostPort(r.RemoteAddr)
	io.WriteString(w, s.isle(r.URL.Path, ip, string(govde)))
}

// Bağlantı sayısını sınırlayan dinleyici: fazlası hemen kapatılır.
type sinirli struct {
	net.Listener
	mu     sync.Mutex
	toplam int
	ipler  map[string]int
}

type sayilan struct {
	net.Conn
	bir   sync.Once
	birak func()
}

func (c *sayilan) Close() error { c.bir.Do(c.birak); return c.Conn.Close() }

func (l *sinirli) Accept() (net.Conn, error) {
	for {
		c, err := l.Listener.Accept()
		if err != nil {
			return nil, err
		}
		ip, _, _ := net.SplitHostPort(c.RemoteAddr().String())
		l.mu.Lock()
		if l.toplam >= enCokBag || l.ipler[ip] >= ipBasinaBag {
			l.mu.Unlock()
			c.Close()
			continue
		}
		l.toplam++
		l.ipler[ip]++
		l.mu.Unlock()
		return &sayilan{Conn: c, birak: func() {
			l.mu.Lock()
			l.toplam--
			if l.ipler[ip]--; l.ipler[ip] == 0 {
				delete(l.ipler, ip)
			}
			l.mu.Unlock()
		}}, nil
	}
}

func main() {
	adres := flag.String("adres", ":47811", "dinlenecek adres")
	kafes := flag.String("kafes", "", "root ise: bu boş klasöre kapan ve yetkileri bırak")
	flag.Parse()
	log.SetFlags(log.LstdFlags)
	// NAS'ın çekirdeği (2.6.24) sinyal işleyicisinden dönerken programı düşürüyor (SIGILL). SIGPIPE'ın bu yüzden
	// işleyicisi olmamalı; Go'nun kendi SIGURG'u da init.d/OnParmak içinde GODEBUG=asyncpreemptoff=1 ile kapalı.
	signal.Ignore(syscall.SIGHUP, syscall.SIGPIPE)
	l, err := net.Listen("tcp4", *adres)
	if err != nil {
		log.Fatal(err)
	}
	if err := yetkiBirak(*kafes); err != nil {
		log.Fatal("yetkiler birakilamadi: ", err)
	}
	s := yeni()
	go func() {
		for range time.Tick(10 * time.Second) {
			s.mu.Lock()
			s.temizle(s.simdi())
			s.mu.Unlock()
		}
	}()
	srv := &http.Server{
		Handler: s, ReadHeaderTimeout: 5 * time.Second, ReadTimeout: 10 * time.Second, WriteTimeout: 10 * time.Second,
		IdleTimeout: 40 * time.Second, MaxHeaderBytes: 8 << 10, ErrorLog: log.New(io.Discard, "", 0),
	}
	log.Print("10 Parmak sunucusu acildi: ", *adres)
	log.Print(srv.Serve(&sinirli{Listener: l, ipler: map[string]int{}}))
	os.Exit(1)
}

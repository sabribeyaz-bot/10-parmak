package main

import (
	"fmt"
	"strings"
	"testing"
	"time"
)

const odaAdi = "abcdefghijklmnopqrstuv"

func kurulu(t *testing.T) (*sunucu, *time.Time) {
	s, n := yeni(), time.Now()
	s.simdi = func() time.Time { return n }
	bekle(t, s.isle("/10p/kur", "1.1.1.1", istek("kuran1", "")), "ok=1")
	return s, &n
}
func istek(id, ek string) string {
	return fmt.Sprintf("oda=%s\nid=%s\nkey=anahtar-%s\nd=D%s\n%s", odaAdi, id, id, id, ek)
}
func bekle(t *testing.T, yanit, icinde string) {
	t.Helper()
	if !strings.Contains(yanit, icinde) {
		t.Fatalf("%q bekleniyordu, gelen: %q", icinde, yanit)
	}
}

func TestOda(t *testing.T) {
	s, n := kurulu(t)
	e := func(id, ek string) string { return s.isle("/10p/esitle", "2.2.2.2", istek(id, ek)) }
	bekle(t, s.isle("/10p/kur", "1.1.1.1", istek("baska1", "")), "err=var")
	bekle(t, e("kuran1", "meta=M1\nkilit=0"), "mno=1")
	y := e("oyuncu2", "")
	bekle(t, y, "meta=M1\n")
	bekle(t, y, "p=kuran1.Dkuran1\np=oyuncu2.Doyuncu2\n")
	if strings.Contains(e("oyuncu2", "mno=1"), "meta=") {
		t.Fatal("degismeyen meta yeniden gonderildi")
	}
	// Katilan oyuncu yaris bilgisini degistiremez, baskasinin yerine gecemez, odayi kapatamaz
	e("oyuncu2", "meta=SAHTE\nkilit=1")
	bekle(t, e("oyuncu3", ""), "meta=M1\n")
	bekle(t, s.isle("/10p/esitle", "3.3.3.3", strings.Replace(istek("kuran1", "bye=1"), "anahtar-", "yanlis-", 1)), "err=istek")
	e("oyuncu4", "")
	bekle(t, e("oyuncu5", ""), "err=dolu")
	e("oyuncu4", "bye=1")
	e("kuran1", "meta=M2\nkilit=1")
	bekle(t, e("oyuncu5", ""), "err=basladi")
	bekle(t, e("oyuncu3", "mno=1"), "meta=M2\n")
	// Sesi kesilen oyuncu duser, kuran gidince oda kapanir
	*n = n.Add(13 * time.Second)
	if y := e("kuran1", ""); strings.Contains(y, "oyuncu2") {
		t.Fatal("ayrilan oyuncu duruyor")
	}
	*n = n.Add(26 * time.Second)
	bekle(t, e("oyuncu3", ""), "err=yok")
	bekle(t, s.isle("/10p/kur", "1.1.1.1", istek("kuran1", "")), "ok=1")
	e("kuran1", "bye=1")
	bekle(t, e("oyuncu3", ""), "err=yok")
}

func TestSinirlar(t *testing.T) {
	s, n := kurulu(t)
	for i := 0; i < 20; i++ {
		bekle(t, s.isle("/10p/esitle", "9.9.9.9", strings.Replace(istek("deneme", ""), "abc", "xyz", 1)), "err=yok")
	}
	bekle(t, s.isle("/10p/esitle", "9.9.9.9", istek("deneme", "")), "err=yavas")
	for i := 0; i < 3; i++ {
		bekle(t, s.isle("/10p/kur", "1.1.1.1", strings.Replace(istek("kuran1", ""), "abc", fmt.Sprintf("oda%d", i), 1)), "ok=1")
	}
	bekle(t, s.isle("/10p/kur", "1.1.1.1", strings.Replace(istek("kuran1", ""), "abc", "fazla", 1)), "err=sunucudolu")
	bekle(t, s.isle("/10p/esitle", "4.4.4.4", istek("bozuk1", "")+"\nd=a b"), "err=istek")
	*n = n.Add(6 * time.Minute)
	s.temizle(*n)
	if len(s.odalar) != 0 || len(s.kovalar) != 0 {
		t.Fatal("temizlenmedi")
	}
}

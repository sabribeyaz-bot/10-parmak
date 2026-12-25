package main

import (
	"errors"
	"os"
	"syscall"
)

const kimse = 47811 // NAS'ta hiçbir hesabın ve dosyanın kullanmadığı numara

// NAS'ta paketler root olarak başlar. Kapı açıldıktan sonra boş bir klasöre kapanıp yetkisiz kullanıcıya geçilir;
// sunucuda bir açık bulunsa bile NAS'ın dosyalarına ulaşılamaz.
func yetkiBirak(kafes string) error {
	if os.Getuid() != 0 {
		return nil
	}
	if kafes == "" {
		return errors.New("root olarak calisirken -kafes gerekli")
	}
	if err := syscall.Chroot(kafes); err != nil {
		return err
	}
	if err := os.Chdir("/"); err != nil {
		return err
	}
	if err := syscall.Setgroups([]int{kimse}); err != nil {
		return err
	}
	if err := syscall.Setgid(kimse); err != nil {
		return err
	}
	if err := syscall.Setuid(kimse); err != nil {
		return err
	}
	if syscall.Setuid(0) == nil {
		return errors.New("root geri alinabildi")
	}
	return nil
}

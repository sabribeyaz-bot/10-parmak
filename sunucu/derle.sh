#!/bin/sh
# Sunucuyu ZyXEL NSA221 (ARMv5, Linux 2.6.24) icin derler ve NAS paketini uretir: cikti/
# Go 1.17 gerekir: NAS'in cekirdegi 2.6.24, Go 1.18 en az 2.6.32 ister. Kullanim: GO=/yol/go1.17/bin/go ./derle.sh
set -e
cd "$(dirname "$0")"
GO=${GO:-go}; SURUM=1; SERI=004
$GO version | grep -q 'go1\.17' || { echo "Go 1.17 gerekli (GO=...)"; exit 1; }
$GO vet . && $GO test .
T=$(mktemp -d); trap 'rm -rf "$T"' EXIT
rm -rf cikti; mkdir cikti; cp -r nas-paketi/data nas-paketi/metafiles "$T"; mkdir "$T/data/bin"
CGO_ENABLED=0 GOOS=linux GOARCH=arm GOARM=5 $GO build -trimpath -ldflags "-s -w" -o "$T/data/bin/onparmak-sunucu" .
chmod 755 "$T"/data/bin/* "$T"/data/etc/init.d/* "$T"/metafiles/*
AD=OnParmak_${SURUM}_arm_$SERI.zpkg
TAR="tar --format=gnu --owner=0 --group=0 --numeric-owner --sort=name --mtime=2026-12-25"
KUR=$(du -sb "$T/data" | cut -f1)
kontrol() { printf 'Package: OnParmak\nVersion: %szypkg%s\nDescription: 10 Parmak internet oyun sunucusu\nDepends: \nSize: %s\nInstalled-Size: %s\nArchitecture: arm\nZy-Model: NSA-221\nIsBuiltin: N\nFilename: %s\n' $SURUM $SERI "$1" "$KUR" "$AD"; }
(cd "$T/data" && $TAR -czf ../data.tar.gz *)
kontrol "$(stat -c %s "$T/data.tar.gz")" > "$T/metafiles/control"
(cd "$T/metafiles" && $TAR -czf ../control.tar.gz *)
(cd "$T" && $TAR -czf "$AD" data.tar.gz control.tar.gz)
cp "$T/$AD" cikti/
{ cat "$T/metafiles/control"; echo "MD5SUM: $(md5sum "cikti/$AD" | cut -d' ' -f1)"; } > cikti/ZYPKGS
ls -l cikti

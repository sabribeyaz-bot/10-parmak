param([string]$os)
$ErrorActionPreference = 'Continue'
$cik = "$env:TEMP\simge"; New-Item -ItemType Directory -Force $cik | Out-Null
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -ReferencedAssemblies System.Drawing @'
using System; using System.Text; using System.Collections.Generic; using System.Runtime.InteropServices;
public class P {
 public delegate bool E(IntPtr h, IntPtr l);
 [DllImport("user32")] public static extern bool EnumWindows(E e, IntPtr l);
 [DllImport("user32")] public static extern bool IsWindowVisible(IntPtr h);
 [DllImport("user32",CharSet=CharSet.Unicode)] public static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
 [DllImport("user32",CharSet=CharSet.Unicode)] public static extern int GetClassName(IntPtr h, StringBuilder s, int n);
 [DllImport("user32")] public static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
 [DllImport("user32")] public static extern IntPtr SendMessage(IntPtr h, int m, IntPtr w, IntPtr l);
 [DllImport("shell32")] public static extern int SHGetPropertyStoreForWindow(IntPtr h, ref Guid g, out IPS s);
 [StructLayout(LayoutKind.Sequential)] public struct K { public Guid f; public uint p; }
 [StructLayout(LayoutKind.Sequential)] public struct V { public ushort t; ushort a,b,c; public IntPtr v; IntPtr w; }
 [ComImport,Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"),InterfaceType(ComInterfaceType.InterfaceIsIUnknown)] public interface IPS { void C(out uint n); void A(uint i, out K k); void G(ref K k, out V v); void S(ref K k, ref V v); void Commit(); }
 public static List<string> L(){ var r=new List<string>(); EnumWindows((h,l)=>{ if(!IsWindowVisible(h)) return true; var t=new StringBuilder(300); GetWindowText(h,t,300); if(t.Length==0) return true; var c=new StringBuilder(200); GetClassName(h,c,200); uint p; GetWindowThreadProcessId(h,out p); r.Add(h.ToInt64()+"|"+p+"|"+c+"|"+t); return true; },IntPtr.Zero); return r; }
 public static string Prop(IntPtr h, uint pid){ var g=new Guid("886D8EEB-8CF2-4446-8D02-CDBA1DBDCF99"); IPS s; if(SHGetPropertyStoreForWindow(h,ref g,out s)!=0) return "?"; var k=new K{f=new Guid("9F4C2855-9F79-4B39-A8D0-E1D42DE1D5F3"),p=pid}; V v; s.G(ref k,out v); return v.t==31?Marshal.PtrToStringUni(v.v):"("+v.t+")"; }
}
'@
function Cek($ad) { $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $m = New-Object Drawing.Bitmap $b.Width, $b.Height; $g = [Drawing.Graphics]::FromImage($m); try { $g.CopyFromScreen(0, 0, 0, 0, $m.Size); $m.Save("$cik\$ad.png") } catch { "ekran: $_" } }
function Pencereler($ad) {
  foreach ($w in [P]::L()) { $q = $w -split '\|', 4; $h = [IntPtr][int64]$q[0]; $pn = (Get-Process -Id $q[1] -ErrorAction SilentlyContinue).ProcessName
    "$ad :: $pn | $($q[2]) | $($q[3]) | kimlik=$([P]::Prop($h,5)) | simge=$([P]::Prop($h,3)) | komut=$([P]::Prop($h,2))"
    if ($q[3] -like '*10 Parmak*') { foreach ($k in 0, 1, 2) { $i = [P]::SendMessage($h, 0x7F, [IntPtr]$k, [IntPtr]::Zero); "  WM_GETICON $k = $i"; if ($i -ne [IntPtr]::Zero) { [Drawing.Icon]::FromHandle($i).ToBitmap().Save("$cik\$ad-ikon$k.png") } } } }
}
"oturum: $([Diagnostics.Process]::GetCurrentProcess().SessionId) explorer: $(@(Get-Process explorer -ErrorAction SilentlyContinue).Count) $((Get-CimInstance Win32_OperatingSystem).Caption)"
if (-not (Get-Process explorer -ErrorAction SilentlyContinue)) { Start-Process explorer; Start-Sleep 5 }


$lnk = Join-Path ([Environment]::GetFolderPath('Desktop')) '10 Parmak.lnk'
# once 2.4.1 kullanilmis gibi: ayni klasorde yeni simge ve kisayolu, sonra uzerine bu surum
$k = "$env:TEMP\on parmak"; New-Item -ItemType Directory $k | Out-Null
cmd /c "git archive --format=tar 50888e1 web `"Masaustu kisayolu.cmd`" `"10 Parmak.cmd`" ag_yardimcisi.ps1 -o `"$env:TEMP\e.tar`""; tar -xf "$env:TEMP\e.tar" -C $k
cmd /c "`"$k\Masaustu kisayolu.cmd`""; (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 3; Cek '1-once'
Copy-Item web, 'Masaustu kisayolu.cmd', '10 Parmak.cmd', ag_yardimcisi.ps1 $k -Recurse -Force
cmd /c "`"$k\Masaustu kisayolu.cmd`""; Start-Sleep 3; Cek '2-masaustu'
"kisayol: $((New-Object -ComObject WScript.Shell).CreateShortcut($lnk).IconLocation)"
Invoke-Item $lnk; Start-Sleep 14; Cek '3-acik'; Pencereler '3-acik'

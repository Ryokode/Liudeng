package main

import (
	"crypto/sha256"
	"encoding/hex"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

// Set by win/build.py. Keep the resource at the existing path so upgrades use
// the same local collection in the user's Edge profile.
var pageDigest string

func str(s string) *uint16  { v, _ := syscall.UTF16PtrFromString(s); return v }
func ptr(s *uint16) uintptr { return uintptr(unsafe.Pointer(s)) }
func fail(message string) {
	txt, title := str(message), str("Liudeng · 留灯")
	syscall.NewLazyDLL("user32.dll").NewProc("MessageBoxW").Call(0, ptr(txt), ptr(title), 0x30)
	runtime.KeepAlive(txt)
	runtime.KeepAlive(title)
	os.Exit(1)
}
func main() {
	origin, err := os.Executable()
	if err != nil {
		fail("Extract the archive and open Liudeng.exe.\n找不到启动器所在的文件夹。请先解压整个压缩包，再双击 Liudeng.exe。")
	}
	file := filepath.Join(filepath.Dir(origin), "Liudeng.html")
	page, err := localPage(file)
	if err != nil {
		fail("Extract the complete folder to a local disk.\n请先将整个文件夹解压到本地磁盘。")
	}
	if info, e := os.Lstat(file); e != nil || !info.Mode().IsRegular() || info.Size() > 8<<20 {
		fail("Missing client resource. Extract the complete archive.\n缺少客户端资源，请解压完整压缩包。")
	}
	data, err := os.ReadFile(file)
	sum := sha256.Sum256(data)
	if err != nil || hex.EncodeToString(sum[:]) != pageDigest {
		fail("The client files do not match. Extract them from the same ZIP.\n客户端资源不匹配，请使用同一压缩包中的全部文件。")
	}
	// A single argument goes to the browser directly, never through a shell.
	for _, key := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		base := os.Getenv(key)
		if !filepath.IsAbs(base) {
			continue
		}
		edge := filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe")
		if _, e := localPage(edge); e != nil {
			continue
		}
		if info, e := os.Stat(edge); e != nil || !info.Mode().IsRegular() {
			continue
		}
		cmd := exec.Command(edge, "--app="+page)
		if cmd.Start() == nil {
			_ = cmd.Process.Release()
			return
		}
	}
	fail("Microsoft Edge is required to open the app window.\n无法打开应用窗口，请检查本机的 Microsoft Edge 是否可用。")
}

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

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
		fail("Extract the full archive and open Liudeng.html.\n找不到启动器所在的文件夹。请解压整个压缩包，再双击 Liudeng.html。")
	}
	file := filepath.Join(filepath.Dir(origin), "Liudeng.html")
	page, err := localPage(file)
	if err != nil {
		fail("Extract the complete folder to a local disk.\n请先将整个文件夹解压到本地磁盘。")
	}
	if info, e := os.Stat(file); e != nil || !info.Mode().IsRegular() {
		fail("Liudeng.html is missing. Extract the entire archive.\n未找到同目录的 Liudeng.html。请先解压完整压缩包。")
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
	action, document := str("open"), str(file)
	ok, _, _ := syscall.NewLazyDLL("shell32.dll").NewProc("ShellExecuteW").Call(0, ptr(action), ptr(document), 0, 0, 1)
	runtime.KeepAlive(action)
	runtime.KeepAlive(document)
	if ok <= 32 {
		fail("Open Liudeng.html in Edge or Chrome.\n未能打开浏览器，请直接用 Microsoft Edge 或 Chrome 打开 Liudeng.html。")
	}
}

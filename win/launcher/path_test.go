package main

import (
	"net/url"
	"strings"
	"testing"
)

func TestLocalURL(t *testing.T) {
	for _, input := range []string{"C:\\Program Files\\Liudeng\\Liudeng.html", "D:\\桌面\\留灯 100% #1\\Liudeng.html", "D:\\夜晚 & 星光 (2)\\Liudeng.html", "c:\\a%20b\\Liudeng.html"} {
		got, err := localPage(input)
		if err != nil {
			t.Fatal(err)
		}
		u, err := url.Parse(got)
		if err != nil || u.Host != "" || u.Scheme != "file" || u.Fragment != "" || u.RawQuery != "" || u.Path != "/"+strings.ReplaceAll(input, "\\", "/") || strings.ContainsAny(got, " #") {
			t.Fatalf("invalid local URL for %q", input)
		}
	}
}
func TestUnsupported(t *testing.T) {
	for _, path := range []string{"", "C:", "foo.html", "https://example.invalid/file", "\\\\server\\share\\a.html", `\\?\UNC\server\share\a.html`, "D:\\bad\nname"} {
		if _, e := localPage(path); e == nil {
			t.Fatalf("unsupported path: %q", path)
		}
	}
}

package main

import (
	"errors"
	"net/url"
	"strings"
)

// Accept a local drive path only. URL-encode path data so a #, % or a
// non-ASCII name cannot accidentally become a query, fragment or flag.
func localPage(path string) (string, error) {
	path = strings.ReplaceAll(path, "\\", "/")
	if len(path) < 4 || path[1:3] != ":/" || !(path[0] >= 'a' && path[0] <= 'z' || path[0] >= 'A' && path[0] <= 'Z') || strings.ContainsAny(path, "\x00\r\n") {
		return "", errors.New("not a local drive path")
	}
	return (&url.URL{Scheme: "file", Path: "/" + path}).String(), nil
}

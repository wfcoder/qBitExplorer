// SPDX-License-Identifier: GPL-3.0-only

package main

import (
	"bytes"
	"encoding/binary"
	"encoding/json"
	"os"
	"strings"
	"testing"
)

func TestDestinations(t *testing.T) {
	b, e := os.ReadFile("testdata/locations.json")
	if e != nil {
		t.Fatal(e)
	}
	roots := map[string]string{}
	if json.Unmarshal(b, &roots) != nil || len(roots) != 3 {
		t.Fatal("expected three entries")
	}
	for k, v := range roots {
		for _, tail := range []string{"", "/", "/Série 01/Film & (2026) - 100% [4K].mkv", "/Film, 2026's cut.mkv", "/Episode.mkv.!qB"} {
			root, parts, err := translate(k+tail, roots)
			if err != nil || root != v || strings.Join(parts, "/") != strings.Trim(tail, "/") {
				t.Fatal(k, tail, err)
			}
		}
	}
	for _, p := range []string{"", "/config", "/media/Movies2/test", "/media/Movies/../secret", "/media/Movies/./secret", "/media/Movies/con.txt", "/media/Movies/Lpt1", "/media/Movies/evil. ", "/media/Movies//secret", "/media/Movies/c:abc", "/media/Movies/\\\\evil\\share", "/media/MMA/a\x00b", "/media/Movies/f*.txt", "/media/Movies/film.mkv:stream"} {
		if _, _, err := translate(p, roots); err == nil {
			t.Fatal("accepted", p)
		}
	}
}
func TestFrame(t *testing.T) {
	q := Request{Action: "reveal", Path: "/media/Movies/🎞 Film.mkv"}
	data, _ := json.Marshal(q)
	buf := &bytes.Buffer{}
	binary.Write(buf, binary.LittleEndian, uint32(len(data)))
	buf.Write(data)
	got, err := readRequest(buf)
	if err != nil || got.Path != q.Path || got.Action != q.Action {
		t.Fatal(got, err)
	}
	for _, bad := range []string{"", "\x00\x00\x00\x00", "\x01\x00\x01\x00", "\x05\x00\x00\x00a"} {
		if _, err := readRequest(strings.NewReader(bad)); err == nil {
			t.Fatal("accepted invalid frame")
		}
	}
}
func TestRoot(t *testing.T) {
	for _, p := range []string{"D:\\Films", "\\\\nas.example\\TV Shows", "\\\\10.0.0.1\\Media\\Movies"} {
		if !validRoot(p) {
			t.Fatal(p)
		}
	}
	for _, p := range []string{"C:\\", "C:\\..\\x", "\\\\?\\UNC\\host\\root", "\\\\.\\pipe\\x", "\\\\host", "C:\\A:stream", "https://example.org", "\\\\a@x\\Root"} {
		if validRoot(p) {
			t.Fatal(p)
		}
	}
}

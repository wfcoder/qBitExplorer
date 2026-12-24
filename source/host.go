// SPDX-License-Identifier: GPL-3.0-only

package main

import (
	"encoding/binary"
	"encoding/json"
	"errors"
	"io"
	"os"

	"regexp"
	"strings"
	"time"
)

type Request struct {
	Action string
	Path   string
	Roots  map[string]string
}
type Result struct {
	OK      bool   `json:"ok"`
	Message string `json:"message"`
}

var reserved = regexp.MustCompile("(?i)^(CON|PRN|AUX|NUL|CONIN[$]|CONOUT[$]|COM[0-9¹²³]|LPT[0-9¹²³]) *([.]|$)")

func translate(p string, roots map[string]string) (string, []string, error) {
	p = strings.TrimSuffix(p, "/")
	root := ""
	for k := range roots {
		if len(k) > len(root) && (p == k || strings.HasPrefix(p, k+"/")) {
			root = k
		}
	}
	if root == "" {
		return "", nil, errors.New("Unmapped location. Check the torrent save path in qBit Explorer settings.")
	}
	var parts []string
	if p != root {
		parts = strings.Split(p[len(root)+1:], "/")
	}
	for _, s := range parts {
		if s == "" || strings.ContainsAny(s, "\\:*?\"<>|") || strings.HasSuffix(s, ".") || strings.HasSuffix(s, " ") || reserved.MatchString(s) || strings.IndexFunc(s, func(r rune) bool { return r < 32 || r == 127 }) >= 0 {
			return "", nil, errors.New("Invalid Windows path. Try Open save folder.")
		}
	}
	return roots[root], parts, nil
}

var drive = regexp.MustCompile("^[a-zA-Z]:$")
var server = regexp.MustCompile("^[a-zA-Z0-9_][a-zA-Z0-9._-]*$")

func validRoot(root string) bool {
	parts := strings.Split(root, "\\")
	if len(parts) >= 4 && parts[0] == "" && parts[1] == "" && server.MatchString(parts[2]) && !strings.HasSuffix(parts[2], ".") {
		parts = parts[3:]
	} else if len(parts) >= 2 && drive.MatchString(parts[0]) {
		parts = parts[1:]
	} else {
		return false
	}
	for _, v := range parts {
		if v == "" || strings.Contains(v, "/") {
			return false
		}
		if _, _, err := translate("/x/"+v, map[string]string{"/x": "x"}); err != nil {
			return false
		}
	}
	return true
}
func run(req Request) Result {
	if req.Action != "reveal" && req.Action != "folder" && req.Action != "check" {
		return Result{false, "Unknown action."}
	}
	root, parts, err := translate(req.Path, req.Roots)
	if err != nil {
		return Result{false, err.Error()}
	}
	if !validRoot(root) {
		return Result{false, "Use a drive subfolder or a Windows network share."}
	}
	return show(root, parts, req.Action)
}
func readRequest(r io.Reader) (Request, error) {
	var size uint32
	var q Request
	if binary.Read(r, binary.LittleEndian, &size) != nil || size == 0 || size > 65536 {
		return q, errors.New("Invalid request size.")
	}
	b := make([]byte, size)
	if _, e := io.ReadFull(r, b); e != nil {
		return q, e
	}
	err := json.Unmarshal(b, &q)
	return q, err
}
func main() {
	q, err := readRequest(os.Stdin)
	if err != nil {
		return
	}
	c := make(chan Result, 1)
	go func() { c <- run(q) }()
	var res Result
	select {
	case res = <-c:
	case <-time.After(18 * time.Second):
		res = Result{false, "Windows timed out. Check the share in File Explorer."}
	}
	b, _ := json.Marshal(res)
	binary.Write(os.Stdout, binary.LittleEndian, uint32(len(b)))
	os.Stdout.Write(b)
}

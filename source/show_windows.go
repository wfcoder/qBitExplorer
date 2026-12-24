// SPDX-License-Identifier: GPL-3.0-only

package main

import (
	"fmt"
	"os"
	"path/filepath"
	"runtime"
	"syscall"
	"unsafe"
)

func show(root string, parts []string, action string) Result {
	if !filepath.IsAbs(root) || filepath.Clean(root) != root || len(filepath.VolumeName(root)) == 0 {
		return Result{false, "Invalid Windows root in settings."}
	}
	info, err := os.Stat(root)
	if err != nil || !info.IsDir() {
		return Result{false, "Cannot access " + root + ". Open this share in Explorer and check permissions."}
	}
	p := root
	for i, s := range parts {
		p = filepath.Join(p, s)
		ptr, err := syscall.UTF16PtrFromString(p)
		if err != nil {
			return Result{false, "Invalid path."}
		}
		a, err := syscall.GetFileAttributes(ptr)
		if err != nil {
			return Result{false, "Item unavailable. Check the share or try Open save folder."}
		}
		if a&syscall.FILE_ATTRIBUTE_REPARSE_POINT != 0 {
			return Result{false, "Links and junctions below a media root are blocked."}
		}
		if (action == "folder" || i < len(parts)-1) && a&syscall.FILE_ATTRIBUTE_DIRECTORY == 0 {
			return Result{false, "Expected a directory."}
		}
	}
	if action == "check" {
		return Result{true, "Accessible"}
	}
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	ole := syscall.NewLazyDLL("ole32.dll")
	shell := syscall.NewLazyDLL("shell32.dll")
	hr, _, _ := ole.NewProc("CoInitializeEx").Call(0, 2)
	if int32(hr) < 0 {
		return Result{false, "Windows Shell initialization failed."}
	}
	defer ole.NewProc("CoUninitialize").Call()
	path, _ := syscall.UTF16PtrFromString(p)
	if action == "folder" || len(parts) == 0 {
		verb, _ := syscall.UTF16PtrFromString("open")
		// SEE_MASK_NOASYNC | SEE_MASK_FLAG_NO_UI. Wait for the shell
		// handoff before Firefox closes this one-shot native host.
		info := shellExecuteInfo{mask: 0x100 | 0x400, verb: verb, file: path, show: 1}
		info.size = uint32(unsafe.Sizeof(info))
		ok, _, why := shell.NewProc("ShellExecuteExW").Call(uintptr(unsafe.Pointer(&info)))
		runtime.KeepAlive(&info)
		if ok == 0 {
			return Result{false, fmt.Sprintf("Cannot open %s: %v", p, why)}
		}
		return Result{true, "Sent to Explorer: " + p}
	}
	var id uintptr
	hr, _, _ = shell.NewProc("SHParseDisplayName").Call(uintptr(unsafe.Pointer(path)), 0, uintptr(unsafe.Pointer(&id)), 0, 0)
	if int32(hr) < 0 || id == 0 {
		return Result{false, "Explorer could not resolve the path. Try Open save folder."}
	}
	defer ole.NewProc("CoTaskMemFree").Call(id)
	hr, _, _ = shell.NewProc("SHOpenFolderAndSelectItems").Call(id, 0, 0, 0)
	if int32(hr) < 0 {
		return Result{false, fmt.Sprintf("Explorer failed (0x%08X).", uint32(hr))}
	}
	return Result{true, "Selected in Explorer."}
}

// SHELLEXECUTEINFOW for the Windows x64 shell.
type shellExecuteInfo struct {
	size, mask                        uint32
	window                            uintptr
	verb, file, parameters, directory *uint16
	show                              int32
	instance, list, class, key        uintptr
	hotKey                            uint32
	icon, process                     uintptr
}

var _ [112]byte = [unsafe.Sizeof(shellExecuteInfo{})]byte{}

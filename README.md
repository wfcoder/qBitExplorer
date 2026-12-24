# qBit Explorer

Right-click a completed torrent in the qBittorrent Web UI to find it in Windows File Explorer. Works with a local drive or a Windows share even when qBittorrent runs in Docker on another machine.

| Command | Explorer behavior |
| --- | --- |
| Open file location | Selects the downloaded file or torrent folder in its parent directory |
| Open save folder | Opens the torrent's save directory |

## Install

For Windows x64, Firefox desktop 140 or newer and the standard qBittorrent 5.3 Web UI. The Firefox add-on requires the companion Windows helper. No administrator access, additional listening port or NAS changes are required.

1. Download the Windows ZIP from Releases, extract it, review the unsigned helper and scripts, and run **Install.cmd** as your usual Windows user.
2. For permanent use, install the Mozilla-signed extension once available. For development, use **Load Temporary Add-on** at `about:debugging#/runtime/this-firefox` and select `%LOCALAPPDATA%\qBitExplorer\firefox\manifest.json`. Temporary extensions disappear on browser restart. Export mappings before switching installations.
3. Open the qBittorrent Web UI and sign in. In qBit Explorer settings, paste the exact Web UI address with its port and any path prefix. Select **Test connection** and allow access to the requested site.
4. Add a folder pair or import JSON. Select **Test folders**, then **Save settings**. Refresh the torrent list and right-click a completed torrent.

![Example settings using a simulated Web UI and sample data](docs/settings.png)

## How folders match

Use absolute, case-sensitive paths as seen inside qBittorrent. A Windows path must point to the same folder. The longest matching prefix wins.

~~~json
{
  "/downloads": "D:\\Downloads",
  "/downloads/shows": "\\\\nas.example\\Shows"
}
~~~

For example, a server path of `/downloads/shows/Season 1` maps to `\\nas.example\Shows\Season 1`. The folder check tests directory access only. Verify the actual file before acting on it. One Web UI address is supported at a time. No menu action deletes, moves or plays files.

## Troubleshooting

- **No menu.** Check site access, refresh the signed-in main torrent list and use the standard Web UI. Replacement UIs can have different menus.
- **Missing files.** Try Open save folder. Incomplete or renamed files, unavailable shares, incompatible Windows names and links below a mapping may prevent selection.
- **Helper unavailable.** Run Install.cmd under the same Windows account as Firefox. Test network paths directly in Explorer.
- **Remove.** Export settings if desired, remove the add-on from Firefox and run Uninstall.cmd. Keep mapping exports private.

## Development

The helper uses the Go standard library. From the source directory on Linux with Go 1.24 or later, run

~~~sh
go test ./...
GOOS=windows GOARCH=amd64 go vet ./...
GOOS=windows GOARCH=amd64 go build -buildvcs=false -trimpath -ldflags="-s -w -H windowsgui" -o ../qBitExplorer.exe .
~~~

Run `web-ext lint --source-dir firefox` from the repository root. The Firefox package contains the unmodified contents of firefox/ with manifest.json at its root. The helper registers under HKCU for the extension ID in Install.cmd. Preserve the ID for updates.

[Privacy](PRIVACY.md) · [Release history](CHANGELOG.md) · [License](LICENSE)

Independent project. No affiliation with qBittorrent or Mozilla.

## License

qBit Explorer is licensed under the [GNU General Public License, version 3 only](LICENSE) (GPL-3.0-only). This covers the extension and companion helper. The Windows archive includes the source and build instructions. See [NOTICE.txt](NOTICE.txt) and [the Go runtime license](Go-LICENSE.txt).

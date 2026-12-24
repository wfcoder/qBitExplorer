# qBit Explorer privacy notice

qBit Explorer connects Firefox to your own qBittorrent Web UI and a local Windows helper. The developer operates no data collection service. The extension includes no ads, analytics or remote code.

## What goes where

- **Firefox profile.** Your Web UI address and folder pairs are saved in local extension storage. Import and export read or write a JSON file that you choose. Keep that file private.
- **Your Web UI.** Testing the connection reads the app version from a matching open tab. Selecting a menu command sends the selected torrent hash to your server to retrieve its paths. Firefox uses the tab's authenticated session. The extension does not ask for your password. Use HTTPS, especially outside a trusted local network.
- **Windows helper.** A menu click sends the requested action, the torrent's content or save path and its single matching folder pair to a short-lived native process. Folder tests send each pair to the same helper for a directory access check. These paths may contain personal filenames. The helper checks paths and asks Windows Explorer to show them. It has no analytics or persistent request log.
- **File servers.** Windows may authenticate to configured shares with your Windows account. Only import trusted mappings. Your servers and Windows may independently record activity or recent locations.

## Controls

Site access is requested per host. Firefox's site permission spans ports. The extension checks the configured URL prefix before enabling the menu. Remove site permissions in Firefox to revoke access. Remove the extension to clear its settings under normal Firefox defaults, delete any export files separately, and run Uninstall.cmd to remove the local helper. Use only synthetic paths and redacted logs in public issues.

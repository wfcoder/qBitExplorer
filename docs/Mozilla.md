# Mozilla submission

Choose **On this site** in the [Developer Hub](https://addons.mozilla.org/developers/addon/submit/distribution). Select desktop Firefox only. Upload the Firefox ZIP. All scripts and styles are original readable source with no transpilation or bundling step. The standalone Windows executable goes in the GitHub release only.

## Listing

**License** — GNU General Public License v3.0 only (GPL-3.0-only). Do not select the “or later” option.

**Name** — qBit Explorer

**Summary** — Open qBittorrent Web UI downloads in Windows File Explorer. Requires the separate qBit Explorer Windows helper.

**Description**

Find a download straight from your torrent list. Right-click a completed torrent to highlight its file or folder, or open the folder where qBittorrent saved it.

This extension requires the free qBit Explorer Windows x64 helper from the linked project releases and the standard qBittorrent Web UI. Install the helper under your Windows account, sign in to your Web UI, and pair server folders with local folders or trusted network shares. No changes to your NAS are required.

Use Test connection to check your session and Test folders to check Windows access. You can back up your mappings as JSON. The extension supports one server at a time and uses your existing login. The Windows helper receives file paths to show items in Explorer. See the privacy notice for details.

**Category** — Download Management

Use the GitHub project homepage, releases and issues links after publication. Include the privacy notice from PRIVACY.md. Use the sample screenshot from docs/settings.png. Do not upload screenshots of private networks.

## Reviewer instructions

Install the Windows helper from the matching release. Its Go source and build instructions are in the repository. No developer service, paid subscription or external account is required. Use a local test qBittorrent Web UI and a test download you control. Map its server directory to the corresponding Windows directory. Test connection from an authenticated tab. Test folder access, save and right-click a completed item. Both actions should open Explorer. A temporary or unsigned build is for testing only.

Optional host access and scripting attach the menu to the chosen Web UI. Local storage keeps preferences. Native messaging provides Windows integration. Website content covers the file paths sent to the local helper. The Android minimum-version warning concerns a platform outside the submitted desktop target.

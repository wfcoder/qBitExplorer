# Test record for 0.1.1

- The earlier prototype opened both Explorer views on Windows. The generic preview confirmed ten accessible folders and a real qBittorrent 5.3.0 connection and menu.
- The distribution candidate passed Go unit tests and vet for Windows x64. Firefox 153 ran against a simulated authenticated server and a stand-in native host. Version checks before and after saving, folder checks and both menu commands passed.
- Mozilla web-ext lint reported no errors and one warning for Android 140. Target desktop Firefox only.
- Before broad distribution, test the final installer under a normal Windows account. Verify both commands on a single-file torrent and a multi-file folder. Check local and network folders, nested mappings, missing items, and uninstall.
- After Mozilla signing, back up the mappings, remove the temporary copy, install the signed add-on, restore the settings and verify persistence after restarting Firefox.

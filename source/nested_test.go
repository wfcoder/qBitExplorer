// SPDX-License-Identifier: GPL-3.0-only

package main

import "testing"

func TestNestedMapping(t *testing.T) {
	roots := map[string]string{"/video": "A", "/video/series": "B"}
	for path, expected := range map[string]string{"/video/series": "B", "/video/series/episode.mkv": "B", "/video/series2": "A"} {
		got, _, err := translate(path, roots)
		if err != nil || got != expected {
			t.Fatalf("%s mapped to %s", path, got)
		}
	}
}

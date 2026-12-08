//go:build !windows

package main

import "errors"

func openAppWindow(url string) bool { return false }

func shortcutStatus() map[string]bool { return map[string]bool{} }

func setShortcut(where string, on bool) error {
	return errors.New("shortcuts are only available on Windows")
}

func runWindow(url string) bool { return false }

func setTaskbarBadge(n int) {}

func focusExistingWindow() bool { return false }

func showStillAlert(text string) string { return "none" }

func closeStillAlert() {}

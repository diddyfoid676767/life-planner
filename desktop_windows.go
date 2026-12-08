//go:build windows

package main

import (
	"os"
	"os/exec"
	"path/filepath"
	"strings"
	"syscall"
)

// openAppWindow opens the planner in its own window (Edge or Chrome "app"
// mode: no tabs or address bar) so it feels like a normal desktop app.
func openAppWindow(url string) bool {
	var cands []string
	for _, env := range []string{"ProgramFiles(x86)", "ProgramFiles", "LocalAppData"} {
		base := os.Getenv(env)
		if base == "" {
			continue
		}
		cands = append(cands,
			filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe"),
			filepath.Join(base, "Google", "Chrome", "Application", "chrome.exe"))
	}
	for _, c := range cands {
		if _, err := os.Stat(c); err != nil {
			continue
		}
		if exec.Command(c, "--app="+url, "--window-size=1320,880").Start() == nil {
			claimTaskbarIdentity()
			return true
		}
	}
	return false
}

func hiddenCmd(name string, args ...string) *exec.Cmd {
	cmd := exec.Command(name, args...)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true, CreationFlags: 0x08000000}
	return cmd
}

func shortcutDirs() map[string]string {
	app := os.Getenv("APPDATA")
	home, _ := os.UserHomeDir()
	desk := filepath.Join(home, "Desktop")
	if od := os.Getenv("OneDrive"); od != "" {
		if _, err := os.Stat(filepath.Join(od, "Desktop")); err == nil {
			desk = filepath.Join(od, "Desktop")
		}
	}
	return map[string]string{
		"desktop":   desk,
		"startmenu": filepath.Join(app, "Microsoft", "Windows", "Start Menu", "Programs"),
		"startup":   filepath.Join(app, "Microsoft", "Windows", "Start Menu", "Programs", "Startup"),
	}
}

func shortcutStatus() map[string]bool {
	out := map[string]bool{}
	for k, d := range shortcutDirs() {
		_, err := os.Stat(filepath.Join(d, "Solis.lnk"))
		_, err2 := os.Stat(filepath.Join(d, "Life Planner.lnk")) // before the rename
		out[k] = err == nil || err2 == nil
	}
	return out
}

func setShortcut(where string, on bool) error {
	dir, ok := shortcutDirs()[where]
	if !ok {
		return os.ErrInvalid
	}
	lnk := filepath.Join(dir, "Solis.lnk")
	os.Remove(filepath.Join(dir, "Life Planner.lnk")) // the old name
	if !on {
		err := os.Remove(lnk)
		if os.IsNotExist(err) {
			return nil
		}
		return err
	}
	exe := exePath()
	q := func(s string) string { return "'" + strings.ReplaceAll(s, "'", "''") + "'" }
	ps := "$s=(New-Object -ComObject WScript.Shell).CreateShortcut(" + q(lnk) + ");" +
		"$s.TargetPath=" + q(exe) + ";$s.WorkingDirectory=" + q(filepath.Dir(exe)) + ";" +
		"$s.IconLocation=" + q(exe+",0") + ";$s.Description='Solis';$s.Save()"
	return hiddenCmd("powershell", "-NoProfile", "-NonInteractive", "-Command", ps).Run()
}

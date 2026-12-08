package main

import (
	"strings"
	"time"
)

// cut shortens s to at most n characters (runes), trimming spaces first.
func cut(s string, n int) string {
	s = strings.TrimSpace(s)
	if r := []rune(s); len(r) > n {
		return string(r[:n])
	}
	return s
}

func isYmd(s string) bool {
	_, err := time.Parse("2006-01-02", s)
	return err == nil
}

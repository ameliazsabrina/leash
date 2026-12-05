package leash

import (
	"strings"
	"testing"
)

func TestRenderHome(t *testing.T) {
	if got := Render(""); !strings.Contains(got, "# Leash") {
		t.Errorf("Render(\"\") = %q, want a page titled Leash", got)
	}
}

func TestRenderUnknown(t *testing.T) {
	if got := Render("nope"); !strings.Contains(got, "Not found") {
		t.Errorf("Render(\"nope\") = %q, want Not found", got)
	}
}

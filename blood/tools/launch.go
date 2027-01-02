// Start the local game with the installed Edge, or the default browser.
package main

import (
	"net/url"
	"os"
	"os/exec"
	"path/filepath"
)

func main() {
	self, err := os.Executable()
	if err != nil {
		return
	}
	game := filepath.Join(filepath.Dir(self), "index.html")
	target := (&url.URL{Scheme: "file", Path: "/" + filepath.ToSlash(game)}).String()
	for _, dir := range []string{"ProgramFiles(x86)", "ProgramFiles", "LOCALAPPDATA"} {
		base := os.Getenv(dir)
		if base == "" {
			continue
		}
		app := filepath.Join(base, "Microsoft", "Edge", "Application", "msedge.exe")
		if exec.Command(app, "--app="+target, "--window-size=1440,880").Start() == nil {
			return
		}
	}
	exec.Command(filepath.Join(os.Getenv("SystemRoot"), "System32", "rundll32.exe"), "url.dll,FileProtocolHandler", target).Start()
}

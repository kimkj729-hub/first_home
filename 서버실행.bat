@echo off
rem Science1 preview server: opens http://localhost:8765 in the default browser.
rem Close this window to stop the server.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0tools\serve.ps1" -Open

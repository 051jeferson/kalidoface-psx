@echo off
rem Double-click: opens Kalidoface PSX in a Chrome window that keeps drawing
rem while covered, for OBS Window Capture. Arguments pass through.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0obs-chrome.ps1" %*

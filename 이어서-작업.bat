@echo off
chcp 65001 >nul
title CARDRAW - Claude Code
rem This session was started in C:\WINDOWS\system32, and Claude Code looks up saved sessions by
rem the folder they were started in, so resume from that same folder.
cd /d C:\WINDOWS\system32
claude --resume 2d62fbde-46f9-401a-98d1-fc3b98b9effe
if errorlevel 1 (
  echo.
  echo Could not resume the session. Check that the claude command is installed and on PATH.
  pause
)

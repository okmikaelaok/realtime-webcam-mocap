@echo off
setlocal
set "BLENDER=%ProgramFiles(x86)%\Steam\steamapps\common\Blender\blender.exe"
if not exist "%BLENDER%" set "BLENDER=blender.exe"
"%BLENDER%" -b --factory-startup "%~dp0Street.blend" --python-exit-code 1 -P "%~dp0tools\export.py"
if errorlevel 1 (
  echo Export failed. The existing GLB was kept.
  pause
  exit /b 1
)
echo Street.glb exported and verified.
pause

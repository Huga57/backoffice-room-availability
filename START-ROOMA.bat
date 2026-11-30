@echo off
setlocal enabledelayedexpansion
title ROOMA - Nyalakan Server
color 0B

echo ============================================
echo   ROOMA - Room Availability Management
echo   Menyalakan MySQL + Apache XAMPP...
echo ============================================
echo.

if not exist "C:\xampp\mysql\bin\mysqld.exe" (
  echo [X] XAMPP tidak ditemukan di C:\xampp
  pause
  exit /b
)

start "" /b "C:\xampp\mysql\bin\mysqld.exe" --defaults-file=C:\xampp\mysql\bin\my.ini --standalone
start "" /b "C:\xampp\apache\bin\httpd.exe"
timeout /t 6 >nul

set "IP="
for /f %%i in ('powershell -NoProfile -Command "(Find-NetRoute -RemoteIPAddress 8.8.8.8 ^| Select-Object -First 1).IPAddress"') do set "IP=%%i"

echo.
echo   URL di komputer ini :
echo   http://localhost/room-availability-management/
echo.
if defined IP (
  echo   URL dari HP (harus Wi-Fi yang sama) :
  echo   http://!IP!/room-availability-management/
) else (
  echo   [!] IP tidak terdeteksi, cek koneksi Wi-Fi.
)
echo.
echo   HP harus tersambung ke Wi-Fi yang sama dengan laptop ini.
echo   Kalau tetap tidak bisa, kemungkinan Wi-Fi sekolah memisahkan
echo   antar perangkat (AP isolation) - pakai hotspot dari HP.
echo.
echo   Tutup jendela ini kalau server sudah tidak dipakai.
echo ============================================

start "" http://localhost/room-availability-management/
pause

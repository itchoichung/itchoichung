@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo ============================================================
echo  itchoichung - cai dat cap nhat bieu do gia tu fdata
echo ============================================================
echo.
echo Buoc 1: dan GitHub token (xem huong dan). Khi dan se khong hien chu.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0capnhat-bieudo.ps1" -Setup
echo.
echo Buoc 2: tao lich chay tu dong (hang ngay, 18:00 den 21:00, moi 1 gio)
schtasks /Create /F /TN "itchoichung cap nhat bieu do" /SC DAILY /ST 18:00 /RI 60 /DU 03:01 /TR "powershell -NoProfile -WindowStyle Hidden -ExecutionPolicy Bypass -File \"%~dp0capnhat-bieudo.ps1\""
echo.
echo Buoc 3: chay thu ngay bay gio
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0capnhat-bieudo.ps1"
echo.
echo Xong. Nhat ky: %USERPROFILE%\.itchoichung\nhat-ky.txt
pause

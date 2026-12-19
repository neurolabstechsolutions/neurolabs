@echo off
title Neurolabs ERP - Sistema Contable y Facturacion DIAN
cd /d "%~dp0"
echo ========================================================
echo   INICIANDO NEUROLABS TECH SOLUTIONS S.A.S. - ERP
echo   Sistema Contable y Facturacion Electronica DIAN
echo ========================================================
start "" ".\node_modules\electron\dist\electron.exe" .

@echo off
setlocal enabledelayedexpansion
cd /d "%~dp0"
echo ===============================================
echo   SPA Novidades - iniciando o servidor local
echo ===============================================
echo.

rem Verifica se a porta 3737 ja esta ocupada - o motivo mais comum e uma
rem janela preta de uma vez anterior que ficou aberta (ou minimizada) em
rem segundo plano, ainda rodando uma versao antiga do sistema. Nesse caso
rem "iniciar" de novo nao atualiza nada: o servidor velho continua no ar.
rem
rem Importante: nao filtramos pela palavra "LISTENING" na coluna de estado,
rem porque em Windows configurado em portugues o netstat mostra esse estado
rem como "ESCUTANDO" - se filtrassemos pelo texto em ingles, a deteccao
rem falhava silenciosamente em maquinas em portugues e o processo antigo
rem nunca era encerrado. Em vez disso, olhamos a coluna de endereco local
rem (sempre no mesmo formato/idioma) e conferimos se ela termina em ":3737".
set PORT_PID=
for /f "tokens=2,5" %%a in ('netstat -ano ^| findstr /C:":3737"') do (
  set "LADDR=%%a"
  if "!LADDR:~-5!"==":3737" set "PORT_PID=%%b"
)

if defined PORT_PID (
  tasklist /fi "PID eq !PORT_PID!" /fi "IMAGENAME eq node.exe" 2>nul | findstr /i "node.exe" >nul
  if !errorlevel! equ 0 (
    echo Encontrei uma versao antiga do servidor ainda rodando de uma vez
    echo anterior ^(provavelmente uma janela preta que ficou aberta^).
    echo Encerrando ela automaticamente para iniciar a versao atual...
    taskkill /F /PID !PORT_PID! >nul 2>&1

    rem Confirma que a porta realmente ficou livre antes de seguir em frente,
    rem em vez de simplesmente confiar que o taskkill funcionou. Sem isso,
    rem se por algum motivo o processo nao morrer a tempo, o npm start a
    rem seguir falha silenciosamente e quem fica respondendo em localhost:3737
    rem continua sendo o processo velho - o mesmo sintoma de sempre.
    set STILL_PID=1
    for /l %%i in (1,1,5) do (
      if defined STILL_PID (
        timeout /t 1 >nul
        set STILL_PID=
        for /f "tokens=2,5" %%a in ('netstat -ano ^| findstr /C:":3737"') do (
          set "LADDR2=%%a"
          if "!LADDR2:~-5!"==":3737" set "STILL_PID=%%b"
        )
      )
    )
    if defined STILL_PID (
      echo.
      echo ===============================================
      echo   ATENCAO
      echo ===============================================
      echo Encontrei um processo antigo na porta 3737 mas nao consegui
      echo encerra-lo automaticamente.
      echo Por favor, reinicie o computador e tente novamente - isso
      echo garante que nenhum processo antigo fique preso na porta 3737.
      echo.
      pause
      exit /b 1
    )
    echo Versao antiga encerrada com sucesso.
    echo.
  ) else (
    echo ===============================================
    echo   ATENCAO
    echo ===============================================
    echo A porta 3737 ja esta sendo usada por outro programa do seu
    echo computador ^(nao parece ser o SPA Novidades^).
    echo Feche esse outro programa e tente novamente, ou reinicie o
    echo computador.
    echo.
    pause
    exit /b 1
  )
)

if not exist node_modules (
  echo Primeira vez rodando: instalando dependencias, aguarde...
  call npm install
  echo.
)
echo Abrindo o navegador em alguns segundos, aguarde...
start "" cmd /c "timeout /t 3 >nul && start http://localhost:3737/admin.html"
echo.
echo NAO FECHE esta janela preta enquanto estiver usando o sistema.
echo Para parar o servidor, feche esta janela ou pressione Ctrl+C.
echo Se voce fechar esta janela no X em vez de Ctrl+C, e normal o Windows
echo perguntar se quer mesmo fechar o programa em segundo plano - pode
echo confirmar.
echo.
call npm start
if errorlevel 1 (
  echo.
  echo ===============================================
  echo   O SERVIDOR PAROU COM UM ERRO
  echo ===============================================
  echo Se a mensagem acima mencionar a porta 3737 ja estar em uso
  echo ^(EADDRINUSE^), reinicie o computador e rode este arquivo de novo.
  echo.
)
pause

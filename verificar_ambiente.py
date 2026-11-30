"""Confere se a máquina está pronta para a oficina.

    python verificar_ambiente.py      (Mac/Linux: python3 verificar_ambiente.py)

Só usa a biblioteca padrão. Não instala nada: apenas diz o que falta.
Roda até em Python antigo, para conseguir avisar que é preciso atualizar.
"""
from __future__ import annotations

import re
import shutil
import subprocess
import sys
from pathlib import Path

try:  # terminais do Windows nem sempre usam UTF-8; sem isso os ✅ quebram o script
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except (AttributeError, ValueError):
    pass

RAIZ = Path(__file__).resolve().parent
OK, FALTA, AVISO = "✅", "❌", "⚠️ "
problemas = 0


def versao(cmd: list[str]) -> tuple[int, ...] | None:
    exe = shutil.which(cmd[0])
    if not exe:
        return None
    try:
        saida = subprocess.run([exe, *cmd[1:]], capture_output=True, text=True, timeout=15).stdout
    except (OSError, subprocess.SubprocessError):
        return None
    m = re.search(r"(\d+)\.(\d+)(?:\.(\d+))?", saida)
    return tuple(int(x) for x in m.groups() if x is not None) if m else None


def checar(nome: str, atual: tuple[int, ...] | None, minimo: tuple[int, ...], dica: str) -> None:
    global problemas
    minimo_txt = ".".join(map(str, minimo))
    if atual is None:
        problemas += 1
        print(f"{FALTA} {nome}: não encontrado (precisa de {minimo_txt}+). {dica}")
    elif atual < minimo:
        problemas += 1
        print(f"{FALTA} {nome} {'.'.join(map(str, atual))}: precisa de {minimo_txt}+. {dica}")
    else:
        print(f"{OK} {nome} {'.'.join(map(str, atual))}")


print("Conferindo o ambiente da oficina...\n")
dica = "Veja INSTALACAO.md, passo 2."
checar("Python", sys.version_info[:3], (3, 10), dica)
checar("Git", versao(["git", "--version"]), (2, 0), dica)
checar("Node.js", versao(["node", "--version"]), (22, 13), dica)
checar("npm", versao(["npm", "--version"]), (10, 0), "Vem junto com o Node.js.")

print()
if (RAIZ / ".env").exists():
    print(f"{OK} .env existe")
else:
    print(f"{AVISO} .env ainda não existe: copie o .env.example (INSTALACAO.md, passo 5).")
if (RAIZ / "data" / "db" / "magas_store.db").exists():
    print(f"{OK} banco criado")
else:
    print(f"{AVISO} banco ainda não criado: rode npm run db:init.")
if (RAIZ / "node_modules").exists():
    print(f"{OK} dependências da API instaladas")
else:
    print(f"{AVISO} dependências da API ainda não instaladas: rode npm install.")
if (RAIZ / "agent" / ".venv").exists():
    print(f"{OK} ambiente virtual do agente criado")
else:
    print(f"{AVISO} ambiente virtual do agente ainda não criado (INSTALACAO.md, passo 5).")

print()
if problemas:
    print(f"Faltam {problemas} programa(s). Instale e rode este script de novo.")
    sys.exit(1)
print("Programas OK! Se ainda houver ⚠️ acima, siga o passo 5 do INSTALACAO.md.")

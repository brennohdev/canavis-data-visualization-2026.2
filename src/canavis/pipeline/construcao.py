from __future__ import annotations
import hashlib
import json
from collections.abc import Callable, Mapping
from datetime import UTC, datetime
from pathlib import Path
ARQUIVO_CONSTRUCAO = "construcao.json"
ARQUIVO_COLETAS = "coletas.json"
Relogio = Callable[[], datetime]
def agora_utc() -> datetime:
    return datetime.now(UTC)
def formatar_instante(instante: datetime) -> str:
    return instante.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")
def sha256_de(arquivo: Path) -> str:
    return hashlib.sha256(arquivo.read_bytes()).hexdigest()
def registrar_coletas(destino: Path, fontes: list[str], relogio: Relogio = agora_utc) -> Path:
    arquivo = destino / ARQUIVO_COLETAS
    atuais = ler_coletas(destino)
    instante = formatar_instante(relogio())
    atuais.update({fonte: instante for fonte in fontes})
    destino.mkdir(parents=True, exist_ok=True)
    arquivo.write_text(json.dumps(atuais, indent=2, sort_keys=True) + "\n", encoding="utf-8")
    return arquivo
def ler_coletas(pasta: Path) -> dict[str, str]:
    arquivo = pasta / ARQUIVO_COLETAS
    if not arquivo.is_file():
        return {}
    return json.loads(arquivo.read_text(encoding="utf-8"))
def registrar_construcao(
    destino: Path,
    tabelas: Mapping[str, Path],
    linhas: Mapping[str, int],
    coletas: Mapping[str, str],
    relogio: Relogio = agora_utc,
) -> Path:
    conteudo = {
        "construido_em": formatar_instante(relogio()),
        "coletas": dict(sorted(coletas.items())),
        "tabelas": {
            nome: {"linhas": linhas[nome], "sha256": sha256_de(caminho)}
            for nome, caminho in sorted(tabelas.items())
        },
    }
    arquivo = destino / ARQUIVO_CONSTRUCAO
    arquivo.write_text(json.dumps(conteudo, indent=2) + "\n", encoding="utf-8")
    return arquivo

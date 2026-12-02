import argparse
from pathlib import Path

import yaml

RAIZ = Path(__file__).resolve().parents[1]
CATALOGO = RAIZ / "config" / "regras.yaml"
DESTINO = RAIZ / "docs" / "entrega-etapa3" / "tabela-3.3-regras.md"


def gerar() -> str:
    dados = yaml.safe_load(CATALOGO.read_text(encoding="utf-8"))
    regras = dados["regras"]
    if list(regras) != [f"R{i:02d}" for i in range(1, 17)]:
        raise ValueError("O catálogo deve listar R01 a R16 em ordem.")
    linhas = [
        "# Tabela 3.3 — Regras de texto dinâmico",
        "",
        "Gerada por `python scripts/gerar_tabela_33.py` a partir de `config/regras.yaml`.",
        "Os limiares são hipóteses para calibração.",
        "",
        "| Regra | Função | Condição | Modelo | Caso-limite |",
        "|---|---|---|---|---|",
    ]
    for chave, regra in regras.items():
        campos = [chave, *(regra[c] for c in ("funcao", "condicao", "modelo", "caso_limite"))]
        linhas.append("| " + " | ".join(c.replace("|", "\\|") for c in campos) + " |")
    return "\n".join(linhas) + "\n"


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--check", action="store_true", help="Verifica a tabela versionada")
    args = parser.parse_args()
    texto = gerar()
    if args.check:
        if not DESTINO.is_file() or DESTINO.read_text(encoding="utf-8") != texto:
            parser.exit(1, "Tabela 3.3 desatualizada. Execute scripts/gerar_tabela_33.py.\n")
    else:
        DESTINO.write_text(texto, encoding="utf-8")


if __name__ == "__main__":
    main()

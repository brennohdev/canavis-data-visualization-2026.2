import json
import sys
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[1]
sys.path[:0] = [str(RAIZ / "src"), str(RAIZ / "apps" / "api" / "src")]

from canavis_api.composicao import create_app
from canavis_api.settings import Settings

DESTINO = RAIZ / "apps" / "api" / "openapi.json"


def gerar_texto() -> str:
    settings = Settings(data_dir=Path("data/processed"), static_dir=Path("apps/web/dist"))
    contrato = create_app(settings).openapi()
    for operacoes in contrato["paths"].values():
        for operacao in operacoes.values():
            erro = operacao.get("responses", {}).get("422")
            if erro and erro.get("description") == "Unprocessable Entity":
                erro["description"] = "Unprocessable Content"
    return json.dumps(contrato, indent=2, ensure_ascii=False) + "\n"


def main() -> None:
    DESTINO.write_text(gerar_texto(), encoding="utf-8")


if __name__ == "__main__":
    main()

import json
import logging
from pathlib import Path

from canavis_api.dominio.indicadores import Construcao

ARQUIVO_CONSTRUCAO = "construcao.json"

_log = logging.getLogger(__name__)


class ConstrucaoJson:
    def __init__(self, data_dir: Path) -> None:
        self._arquivo = data_dir / ARQUIVO_CONSTRUCAO

    def carregar(self) -> Construcao | None:
        if not self._arquivo.is_file():
            return None
        try:
            bruto = json.loads(self._arquivo.read_text(encoding="utf-8"))
            return Construcao(str(bruto["construido_em"]), dict(bruto.get("coletas", {})))
        except (OSError, ValueError, KeyError, TypeError):
            _log.warning("Registro de construção ilegível em %s", self._arquivo)
            return None

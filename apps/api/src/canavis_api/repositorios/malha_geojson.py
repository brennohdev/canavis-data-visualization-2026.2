import json
import logging
from pathlib import Path

from canavis_api.dominio.indicadores import Nivel
from canavis_api.dominio.malha import AreaMalha, Malha

ARQUIVO_POR_NIVEL = {
    Nivel.UF: "uf.geojson",
    Nivel.MICRORREGIAO: "microrregioes_pb.geojson",
}
_log = logging.getLogger(__name__)


class MalhaGeoJson:
    def __init__(self, geo_dir: Path) -> None:
        self._geo_dir = geo_dir
        self._memoria: dict[Nivel, Malha] = {}

    def malha(self, nivel: Nivel) -> Malha | None:
        if nivel in self._memoria:
            return self._memoria[nivel]
        nome = ARQUIVO_POR_NIVEL.get(nivel)
        arquivo = None if nome is None else self._geo_dir / nome
        if arquivo is None or not arquivo.is_file():
            return None
        try:
            bruto = json.loads(arquivo.read_text(encoding="utf-8"))
            malha = Malha(
                atribuicao=str(bruto["atribuicao"]),
                areas=tuple(
                    AreaMalha(str(f["properties"]["territorio_id"]), dict(f["geometry"]))
                    for f in bruto["features"]
                ),
            )
        except (OSError, ValueError, KeyError, TypeError):
            _log.warning("Malha ilegível em %s", arquivo)
            return None
        self._memoria[nivel] = malha
        return malha

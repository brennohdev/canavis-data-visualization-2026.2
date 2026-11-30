from pathlib import Path

import yaml

from canavis.config import carregar_indicadores_de
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.indicadores import IndicadorCatalogo, Metodologia, Parametro


class CatalogoYaml:
    def __init__(self, arquivo: Path) -> None:
        self._arquivo = arquivo

    def carregar(self) -> Metodologia:
        try:
            bruto = carregar_indicadores_de(self._arquivo)
        except (OSError, ValueError, yaml.YAMLError) as erro:
            raise DadosIndisponiveis() from erro
        parametros = tuple(
            Parametro(nome, float(p["valor"]), p["unidade"], p["status"], str(p["origem"]).strip())
            for nome, p in bruto["parametros"].items()
        )
        indicadores = tuple(
            IndicadorCatalogo(
                id=i["id"],
                nome=i["nome"],
                definicao=str(i["definicao"]).strip(),
                formula=i["formula"],
                unidade=i["unidade"],
                sentido=i["sentido"],
                fonte_id=i["fonte"]["fonte_id"],
                ultimo_ano=i["fonte"].get("ultimo_ano"),
                niveis=tuple(i["niveis"]),
                tratamento_ausencia=str(i["tratamento_ausencia"]).strip(),
                limitacoes=tuple(str(x).strip() for x in i["limitacoes"]),
            )
            for i in bruto["indicadores"]
        )
        return Metodologia(int(bruto["versao"]), parametros, indicadores)

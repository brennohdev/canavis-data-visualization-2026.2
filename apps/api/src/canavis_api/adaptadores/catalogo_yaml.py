from pathlib import Path

import yaml

from canavis.config import carregar_indicadores_de
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.indicadores import (
    FonteForaDoApp,
    GrupoDeFontes,
    IndicadorCatalogo,
    LimitacaoGeral,
    Metodologia,
    NotaFonte,
    Parametro,
)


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
                periodicidade=i["periodicidade"],
                fonte_id=i["fonte"]["fonte_id"],
                ultimo_ano=i["fonte"].get("ultimo_ano"),
                niveis=tuple(i["niveis"]),
                tratamento_ausencia=str(i["tratamento_ausencia"]).strip(),
                limitacoes=tuple(str(x).strip() for x in i["limitacoes"]),
                nome_tecnico=_opcional(i, "nome_tecnico"),
            )
            for i in bruto["indicadores"]
        )
        limitacoes = tuple(
            LimitacaoGeral(
                i["id"],
                i["titulo"],
                str(i["texto"]).strip(),
                tuple(str(r) for r in i["referencias"]),
                _opcional(i, "nome_tecnico"),
            )
            for i in bruto.get("limitacoes_gerais", [])
        )
        notas = tuple(
            NotaFonte(
                i["fonte_id"],
                _opcional(i, "nome"),
                str(i["licenca"]).strip(),
                i["termos_url"],
                bool(i["confirmada"]),
                _opcional(i, "nota"),
            )
            for i in bruto.get("fontes", [])
        )
        fora = tuple(
            FonteForaDoApp(
                i["fonte_id"],
                i["nome"],
                i["url"],
                str(i["licenca"]).strip(),
                i["termos_url"],
                bool(i["confirmada"]),
                _opcional(i, "nota"),
            )
            for i in bruto.get("fontes_fora_do_app", [])
        )
        grupos = tuple(
            GrupoDeFontes(i["id"], i["titulo"], tuple(i["fontes"]))
            for i in bruto.get("grupos_de_fontes", [])
        )
        return Metodologia(
            int(bruto["versao"]), parametros, indicadores, limitacoes, notas, fora, grupos
        )


def _opcional(item: dict, chave: str) -> str | None:
    valor = item.get(chave)
    return None if valor is None else str(valor).strip()

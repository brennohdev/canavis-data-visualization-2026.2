import logging
from dataclasses import asdict
from pathlib import Path

import yaml

from canavis.domain.regras import Contexto, Limiares, Tendencia, avaliar, priorizar
from canavis.domain.regras.cenarios import ContextoMeta, ContextoPreco, ler_meta, ler_preco
from canavis_api.dominio.cenarios import LeituraMeta, LeituraPreco
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.insights import Insight

logger = logging.getLogger(__name__)


class EngineRegras:
    def __init__(self, caminho: Path) -> None:
        self._caminho = caminho

    def minimo_produtores(self) -> int:
        return self._limiares().produtores_min

    def _limiares(self) -> Limiares:
        try:
            catalogo = yaml.safe_load(self._caminho.read_text(encoding="utf-8"))
            if catalogo["versao"] != 1:
                raise ValueError("Versão do catálogo de regras desconhecida.")
            return Limiares(**catalogo["limiares"])
        except (OSError, ValueError, KeyError, TypeError, yaml.YAMLError) as erro:
            logger.exception("Falha na leitura dos limiares de texto")
            raise DadosIndisponiveis() from erro

    def avaliar(self, contexto: dict, limite: int | None) -> tuple[Insight, ...]:
        limites = self._limiares()
        tendencias = contexto.get("tendencias", ())
        anteriores = {
            t.janela: t.classe for t in tendencias if t.sem_ultimo_ano and t.status == "ok"
        }
        montadas = {
            t.janela: Tendencia(
                t.classe,
                t.inclinacao_t_ha_ano,
                t.ic95_inferior,
                t.ic95_superior,
                anteriores.get(t.janela),
                t.robusta_concorda,
            )
            for t in tendencias
            if not t.sem_ultimo_ano and t.ano_final == contexto["ano"]
        }
        itens = avaliar(Contexto(**(contexto | {"tendencias": montadas})), limites)
        if limite is not None:
            recusa = tuple(i for i in itens if i.regra_id == "R12")
            itens = recusa or priorizar(itens, limite)
        return tuple(Insight(**asdict(i)) for i in itens)

    def ler_meta(self, dados: LeituraMeta) -> Insight:
        return Insight(**asdict(ler_meta(ContextoMeta(**asdict(dados)), self._limiares())))

    def ler_preco(self, dados: LeituraPreco) -> Insight:
        return Insight(**asdict(ler_preco(ContextoPreco(**asdict(dados)), self._limiares())))

from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    JANELAS_DE_TENDENCIA,
    IndicadorSerie,
    Nivel,
    Tendencias,
    TendenciaTerritorio,
)
from canavis_api.dominio.territorio import uf_por_sigla


class ConsultarTendencias:
    def __init__(self, repositorio: IndicadoresRepositorio, calculo: CalculoIndicadores) -> None:
        self._repositorio = repositorio
        self._calculo = calculo

    def executar(self, nivel: Nivel, sigla_uf: str | None, janela: int) -> Tendencias:
        if nivel is Nivel.MUNICIPIO:
            raise ParametroInvalido("nivel", "use uf ou microrregiao")
        if janela not in JANELAS_DE_TENDENCIA:
            raise ParametroInvalido("janela", "use 5, 10 ou 21 anos")
        cod_uf = None
        if sigla_uf is not None:
            uf = uf_por_sigla(sigla_uf)
            if uf is None:
                raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
            cod_uf = uf.cod_ibge
        itens = []
        for territorio in self._repositorio.territorios(nivel, cod_uf):
            pontos = self._repositorio.serie(
                territorio.territorio_id, nivel, IndicadorSerie.PRODUTIVIDADE_T_HA
            )
            calculadas = self._calculo.tendencias(
                [ponto.ano for ponto in pontos], [ponto.valor for ponto in pontos]
            )
            com = next((t for t in calculadas if t.janela == janela and not t.sem_ultimo_ano), None)
            sem = next((t for t in calculadas if t.janela == janela and t.sem_ultimo_ano), None)
            if com is None:
                continue
            itens.append(
                TendenciaTerritorio(
                    territorio_id=territorio.territorio_id,
                    nome=territorio.nome,
                    status=com.status,
                    classe=com.classe,
                    classe_sem_ultimo_ano=None if sem is None or sem.status != "ok" else sem.classe,
                    inclinacao_t_ha_ano=com.inclinacao_t_ha_ano,
                    ic95_inferior=com.ic95_inferior,
                    ic95_superior=com.ic95_superior,
                    inclinacao_robusta_t_ha_ano=com.inclinacao_robusta_t_ha_ano,
                    robusta_concorda=com.robusta_concorda,
                    n=com.n,
                    ano_inicial=com.ano_inicial,
                    ano_final=com.ano_final,
                )
            )
        return Tendencias(nivel=nivel, janela=janela, itens=tuple(itens))

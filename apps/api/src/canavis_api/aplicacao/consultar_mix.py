from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import ParametroInvalido, TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import Mix, PontoMix
from canavis_api.dominio.territorio import uf_por_sigla


class ConsultarMix:
    def __init__(self, repositorio: IndicadoresRepositorio, calculo: CalculoIndicadores) -> None:
        self._repositorio = repositorio
        self._calculo = calculo

    def executar(self, sigla_uf: str, ano_inicial: int | None, ano_final: int | None) -> Mix:
        if ano_inicial is not None and ano_final is not None and ano_inicial > ano_final:
            raise ParametroInvalido("ano_inicial", "deve ser menor ou igual a «ano_final»")
        uf = uf_por_sigla(sigla_uf)
        if uf is None:
            raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
        linhas = self._repositorio.industria(f"uf:{uf.cod_ibge}")
        pontos = []
        for linha in linhas:
            if (ano_inicial is not None and linha.ano < ano_inicial) or (
                ano_final is not None and linha.ano > ano_final
            ):
                continue
            args = (
                linha.producao_acucar_mil_t,
                linha.producao_etanol_anidro_mil_l,
                linha.producao_etanol_hidratado_mil_l,
            )
            pontos.append(
                PontoMix(
                    ano=linha.ano,
                    safra=linha.safra,
                    situacao_levantamento=linha.situacao_levantamento,
                    producao_acucar_mil_t=linha.producao_acucar_mil_t,
                    producao_etanol_anidro_mil_l=linha.producao_etanol_anidro_mil_l,
                    producao_etanol_hidratado_mil_l=linha.producao_etanol_hidratado_mil_l,
                    atr_acucar_kg=self._calculo.atr_acucar_kg(linha.producao_acucar_mil_t),
                    atr_etanol_kg=self._calculo.atr_etanol_kg(
                        linha.producao_etanol_anidro_mil_l, linha.producao_etanol_hidratado_mil_l
                    ),
                    share_atr_acucar=self._calculo.share_atr_acucar(*args),
                    share_atr_etanol=self._calculo.share_atr_etanol(*args),
                )
            )
        return Mix(uf=uf.sigla, pontos=tuple(pontos))

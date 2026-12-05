from canavis_api.aplicacao.portas import MalhaRepositorio
from canavis_api.dominio.erros import DadosIndisponiveis, ParametroInvalido
from canavis_api.dominio.indicadores import Nivel
from canavis_api.dominio.malha import Malha

SIGLA_COM_MALHA_DE_MICRORREGIAO = "PB"


class ConsultarMalha:
    def __init__(self, repositorio: MalhaRepositorio) -> None:
        self._repositorio = repositorio

    def executar(self, nivel: Nivel, sigla_uf: str | None) -> Malha:
        if nivel is Nivel.MUNICIPIO:
            raise ParametroInvalido("nivel", "só há malha de UFs e de microrregiões da Paraíba")
        if (
            nivel is Nivel.MICRORREGIAO
            and (sigla_uf or "").upper() != SIGLA_COM_MALHA_DE_MICRORREGIAO
        ):
            raise ParametroInvalido("uf", "só há malha de microrregiões para a Paraíba (PB)")
        malha = self._repositorio.malha(nivel)
        if malha is None:
            raise DadosIndisponiveis()
        return malha

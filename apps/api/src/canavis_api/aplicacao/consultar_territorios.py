from canavis_api.aplicacao.portas import IndicadoresRepositorio
from canavis_api.dominio.indicadores import Nivel, Territorio
from canavis_api.dominio.territorio import uf_por_sigla


class ConsultarTerritorios:
    def __init__(self, repositorio: IndicadoresRepositorio) -> None:
        self._repositorio = repositorio

    def executar(self, nivel: Nivel | None, sigla_uf: str | None) -> tuple[Territorio, ...]:
        cod_uf = None
        if sigla_uf is not None:
            uf = uf_por_sigla(sigla_uf)
            if uf is None:
                return ()
            cod_uf = uf.cod_ibge
        return self._repositorio.territorios(nivel, cod_uf)

from canavis_api.aplicacao.portas import CatalogoRepositorio
from canavis_api.dominio.indicadores import Metodologia


class ConsultarMetodologia:
    def __init__(self, catalogo: CatalogoRepositorio) -> None:
        self._catalogo = catalogo

    def executar(self) -> Metodologia:
        return self._catalogo.carregar()

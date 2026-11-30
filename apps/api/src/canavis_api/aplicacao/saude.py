from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.aplicacao.portas import ProducaoRepositorio
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.indicadores import Saude


class VerificarDados:
    def __init__(self, repositorio: ProducaoRepositorio) -> None:
        self._repositorio = repositorio

    def executar(self) -> bool:
        return self._repositorio.disponivel()


class ConsultarSaude:
    def __init__(self, verificar_dados: VerificarDados, fontes: ConsultarFontes) -> None:
        self._verificar_dados = verificar_dados
        self._fontes = fontes

    def executar(self) -> Saude:
        if not self._verificar_dados.executar():
            return Saude(dados=False, fontes=())
        try:
            return Saude(dados=True, fontes=self._fontes.gold())
        except DadosIndisponiveis:
            return Saude(dados=False, fontes=())

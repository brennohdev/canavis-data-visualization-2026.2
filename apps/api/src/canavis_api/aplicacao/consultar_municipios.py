from canavis_api.aplicacao.ano_padrao import ano_padrao
from canavis_api.aplicacao.portas import CalculoIndicadores, IndicadoresRepositorio
from canavis_api.dominio.erros import TerritorioNaoEncontrado
from canavis_api.dominio.indicadores import (
    SEM_REGISTRO,
    CoberturaMunicipios,
    ItemMunicipio,
    LinhaProducao,
    Municipios,
    Nivel,
    Ordem,
    OrdenarMunicipios,
)
from canavis_api.dominio.territorio import uf_por_sigla

_CHAVES = {
    OrdenarMunicipios.PRODUTIVIDADE_T_HA: lambda item: item.produtividade_t_ha,
    OrdenarMunicipios.QUANTIDADE_PRODUZIDA_T: lambda item: item.quantidade_produzida_t,
    OrdenarMunicipios.AREA_COLHIDA_HA: lambda item: item.area_colhida_ha,
    OrdenarMunicipios.PARTICIPACAO_AREA_PB: lambda item: item.participacao_area_pb,
}


class ConsultarMunicipios:
    def __init__(self, repositorio: IndicadoresRepositorio, calculo: CalculoIndicadores) -> None:
        self._repositorio = repositorio
        self._calculo = calculo

    def executar(
        self,
        sigla_uf: str,
        ano: int | None,
        ordenar: OrdenarMunicipios,
        ordem: Ordem,
        microrregiao: str | None = None,
    ) -> Municipios:
        uf = uf_por_sigla(sigla_uf)
        if uf is None:
            raise TerritorioNaoEncontrado(sigla_uf.strip().upper())
        if (
            microrregiao is not None
            and self._repositorio.territorio(f"microrregiao:{microrregiao}") is None
        ):
            raise TerritorioNaoEncontrado(f"microrregiao:{microrregiao}")
        ano = ano if ano is not None else ano_padrao(self._repositorio, self._calculo)
        area_uf = next(
            (
                linha.area_colhida_ha
                for linha in self._repositorio.linhas(Nivel.UF, ano)
                if linha.uf == uf.sigla
            ),
            None,
        )
        linhas = [
            linha
            for linha in self._repositorio.linhas(Nivel.MUNICIPIO, ano)
            if linha.uf == uf.sigla and (microrregiao is None or linha.microrregiao == microrregiao)
        ]
        itens = [self._item(linha, area_uf) for linha in linhas]
        return Municipios(
            ano=ano,
            cobertura=self._cobertura(itens),
            itens=tuple(self._ordenar(itens, ordenar, ordem)),
        )

    def _item(self, linha: LinhaProducao, area_uf: float | None) -> ItemMunicipio:
        return ItemMunicipio(
            territorio_id=linha.territorio_id,
            nome=linha.nome,
            quantidade_produzida_t=linha.quantidade_produzida_t,
            area_colhida_ha=linha.area_colhida_ha,
            produtividade_t_ha=linha.produtividade_t_ha,
            participacao_area_pb=self._calculo.participacao(linha.area_colhida_ha, area_uf),
            situacao=linha.situacao,
            microrregiao=linha.microrregiao,
        )

    def _cobertura(self, itens: list[ItemMunicipio]) -> CoberturaMunicipios:
        def contar(situacao: str) -> int:
            return sum(1 for item in itens if item.situacao == situacao)

        return CoberturaMunicipios(
            presente=contar("presente"),
            sem_producao=contar("sem_producao"),
            suprimido=contar("suprimido"),
            sem_registro=contar(SEM_REGISTRO),
        )

    def _ordenar(
        self, itens: list[ItemMunicipio], ordenar: OrdenarMunicipios, ordem: Ordem
    ) -> list[ItemMunicipio]:
        decrescente = ordem is Ordem.DESC
        if ordenar is OrdenarMunicipios.NOME:
            return itens[::-1] if decrescente else list(itens)
        chave = _CHAVES[ordenar]
        com_valor = sorted(
            (item for item in itens if chave(item) is not None), key=chave, reverse=decrescente
        )
        return com_valor + [item for item in itens if chave(item) is None]

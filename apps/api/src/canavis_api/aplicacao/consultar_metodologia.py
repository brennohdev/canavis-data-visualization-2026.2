from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.aplicacao.portas import CatalogoRepositorio, ConstrucaoRepositorio
from canavis_api.dominio.erros import DadosIndisponiveis
from canavis_api.dominio.indicadores import (
    Atualizacao,
    FonteDados,
    FonteMetodologia,
    GrupoDeFontes,
    Metodologia,
    MetodologiaPublicada,
)

FONTE_DE_REFERENCIA = "ibge_pam_1612"
COLETA_DA_FONTE = {"ibge_pam_1612": "ibge_pam"}
GRUPO_RESTANTE = GrupoDeFontes("outras", "Outras", ())


class ConsultarMetodologia:
    def __init__(
        self,
        catalogo: CatalogoRepositorio,
        fontes: ConsultarFontes,
        construcao: ConstrucaoRepositorio,
    ) -> None:
        self._catalogo = catalogo
        self._fontes = fontes
        self._construcao = construcao

    def executar(self) -> MetodologiaPublicada:
        catalogo = self._catalogo.carregar()
        registro = self._construcao.carregar()
        coletas = {} if registro is None else registro.coletas
        dados = self._fontes_dados()
        grupos = self._grupos(catalogo)
        fontes = self._ordenar(self._montar(catalogo, dados, coletas), grupos)
        return MetodologiaPublicada(
            versao=catalogo.versao,
            parametros=catalogo.parametros,
            indicadores=catalogo.indicadores,
            limitacoes=catalogo.limitacoes,
            grupos_de_fontes=tuple(g for g in grupos if any(f.grupo_id == g.id for f in fontes)),
            fontes=fontes,
            atualizacao=Atualizacao(
                periodo_de_referencia_ate=next(
                    (f.ultimo_ano for f in dados if f.fonte_id == FONTE_DE_REFERENCIA), None
                ),
                ultima_coleta=max((f.coletado_em for f in fontes if f.coletado_em), default=None),
                processado_em=None if registro is None else registro.construido_em,
            ),
        )

    def _fontes_dados(self) -> tuple[FonteDados, ...]:
        try:
            return self._fontes.executar()
        except DadosIndisponiveis:
            return ()

    def _grupos(self, catalogo: Metodologia) -> tuple[GrupoDeFontes, ...]:
        if any(g.id == GRUPO_RESTANTE.id for g in catalogo.grupos_de_fontes):
            return catalogo.grupos_de_fontes
        return (*catalogo.grupos_de_fontes, GRUPO_RESTANTE)

    def _montar(
        self, catalogo: Metodologia, dados: tuple[FonteDados, ...], coletas: dict[str, str]
    ) -> tuple[FonteMetodologia, ...]:
        notas = {n.fonte_id: n for n in catalogo.notas_fontes}
        grupo_de = {fonte_id: g.id for g in catalogo.grupos_de_fontes for fonte_id in g.fontes}
        em_uso = []
        for fonte in dados:
            nota = notas.get(fonte.fonte_id)
            em_uso.append(
                FonteMetodologia(
                    fonte_id=fonte.fonte_id,
                    nome=fonte.nome,
                    url=fonte.url,
                    licenca=nota.licenca if nota else fonte.licenca,
                    termos_url=nota.termos_url if nota else None,
                    termos_confirmados=nota.confirmada if nota else False,
                    nao_oficial=fonte.nao_oficial,
                    em_uso=True,
                    nota=nota.nota if nota else None,
                    grupo_id=grupo_de.get(fonte.fonte_id, GRUPO_RESTANTE.id),
                    ultimo_ano=fonte.ultimo_ano,
                    dado_ate=fonte.dado_ate,
                    coletado_em=fonte.coletado_em
                    or coletas.get(COLETA_DA_FONTE.get(fonte.fonte_id, fonte.fonte_id)),
                )
            )
        fora = [
            FonteMetodologia(
                fonte_id=f.fonte_id,
                nome=f.nome,
                url=f.url,
                licenca=f.licenca,
                termos_url=f.termos_url,
                termos_confirmados=f.confirmada,
                nao_oficial=False,
                em_uso=False,
                nota=f.nota,
                grupo_id=grupo_de.get(f.fonte_id, GRUPO_RESTANTE.id),
                ultimo_ano=None,
                dado_ate=None,
                coletado_em=None,
            )
            for f in catalogo.fontes_fora_do_app
        ]
        return tuple(em_uso + fora)

    def _ordenar(
        self, fontes: tuple[FonteMetodologia, ...], grupos: tuple[GrupoDeFontes, ...]
    ) -> tuple[FonteMetodologia, ...]:
        ordem_dos_grupos = {g.id: i for i, g in enumerate(grupos)}
        posicao = {fonte_id: i for g in grupos for i, fonte_id in enumerate(g.fontes)}
        return tuple(
            sorted(
                fontes,
                key=lambda f: (
                    ordem_dos_grupos[f.grupo_id],
                    posicao.get(f.fonte_id, len(posicao)),
                    f.fonte_id,
                ),
            )
        )

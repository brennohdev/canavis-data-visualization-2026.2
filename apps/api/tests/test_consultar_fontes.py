from datetime import date

from canavis_api.aplicacao.consultar_fontes import ConsultarFontes
from canavis_api.aplicacao.consultar_metodologia import ConsultarMetodologia
from canavis_api.aplicacao.consultar_territorios import ConsultarTerritorios
from canavis_api.aplicacao.saude import ConsultarSaude, VerificarDados
from canavis_api.dominio.erros import DadosIndisponiveis, MercadoIndisponivel
from canavis_api.dominio.indicadores import Atualizacao, FonteGold, Metodologia, Nivel, Territorio
from canavis_api.dominio.mercado import FonteMercado


class RepositorioFalso:
    def __init__(self):
        self.chamadas = []

    def territorios(self, nivel, cod_uf):
        self.chamadas.append((nivel, cod_uf))
        return (Territorio("uf:25", "Paraíba", "uf", "PB", None),)

    def fontes_gold(self):
        return (
            FonteGold("pam", "PAM", "anual", "u1"),
            FonteGold("conab", "CONAB", "safra", "u2"),
            FonteGold("vazia", "Vazia", "anual", "u3"),
        )

    def anos_presentes(self):
        return (("pam", 2022), ("pam", 2023), ("conab", 2026))

    def situacao_ultimo_levantamento(self, fonte_id):
        return "PREVISAO" if fonte_id == "conab" else None


class CalculoFalso:
    def ultimo_ano_por_fonte(self, anos_presentes):
        resultado = {}
        for fonte, ano in anos_presentes:
            resultado[fonte] = max(ano, resultado.get(fonte, 0))
        return resultado


class MercadoFalso:
    def __init__(self, indisponivel=False):
        self.indisponivel = indisponivel

    def fontes(self, fonte_ids):
        if self.indisponivel:
            raise MercadoIndisponivel()
        return (
            FonteMercado(
                "bcb",
                "BCB",
                "ok",
                "snapshot",
                "2026-05-01T00:00:00Z",
                3,
                "L",
                "",
                "u",
                False,
                None,
                "2026-04-28",
            ),
            FonteMercado(
                "sem", "Sem", "ausente", "snapshot", None, None, "", "", "u", False, None, None
            ),
        )


def _fontes(mercado=None):
    return ConsultarFontes(
        RepositorioFalso(), CalculoFalso(), mercado or MercadoFalso(), lambda: date(2026, 5, 10)
    )


def test_fontes_gold_com_defasagem_e_rotulo():
    fontes = {f.fonte_id: f for f in _fontes().gold()}
    assert (fontes["pam"].primeiro_ano, fontes["pam"].ultimo_ano, fontes["pam"].defasagem_anos) == (
        2022,
        2023,
        3,
    )
    assert fontes["pam"].rotulo_ultimo is None
    assert fontes["conab"].rotulo_ultimo == "estimativa" and fontes["conab"].defasagem_anos == 0
    assert fontes["vazia"].ultimo_ano is None and fontes["vazia"].defasagem_anos is None
    assert fontes["vazia"].status == "ausente"


def test_fontes_incluem_externas():
    fontes = {f.fonte_id: f for f in _fontes().executar()}
    assert fontes["bcb"].tipo == "externa" and fontes["bcb"].ultimo_ano == 2026
    assert fontes["bcb"].defasagem_dias == 3 and fontes["bcb"].defasagem_anos == 0
    assert fontes["sem"].ultimo_ano is None
    assert fontes["pam"].tipo == "gold"


def test_fontes_sem_mercado_devolve_so_gold():
    fontes = _fontes(MercadoFalso(indisponivel=True)).executar()
    assert {f.tipo for f in fontes} == {"gold"}


def test_saude():
    class Producao:
        def __init__(self, ok):
            self.ok = ok

        def disponivel(self):
            return self.ok

    assert ConsultarSaude(VerificarDados(Producao(False)), _fontes()).executar().fontes == ()
    saude = ConsultarSaude(VerificarDados(Producao(True)), _fontes()).executar()
    assert saude.dados and len(saude.fontes) == 3


def test_saude_degradada_quando_gold_falha():
    class Quebrado(RepositorioFalso):
        def anos_presentes(self):
            raise DadosIndisponiveis()

    class Producao:
        def disponivel(self):
            return True

    fontes = ConsultarFontes(Quebrado(), CalculoFalso(), MercadoFalso(), date.today)
    saude = ConsultarSaude(VerificarDados(Producao()), fontes).executar()
    assert saude.dados is False and saude.fontes == ()


def test_territorios_converte_sigla_em_codigo():
    repositorio = RepositorioFalso()
    caso = ConsultarTerritorios(repositorio)
    assert caso.executar(Nivel.UF, "pb")
    assert repositorio.chamadas == [(Nivel.UF, "25")]
    assert caso.executar(None, "XX") == ()
    assert len(repositorio.chamadas) == 1


class FontesIndisponiveis:
    def executar(self):
        raise DadosIndisponiveis()


def test_metodologia_repassa_catalogo_e_sobrevive_sem_dados_da_gold():
    metodologia = Metodologia(1, (), ())

    class Catalogo:
        def carregar(self):
            return metodologia

    class SemRegistro:
        def carregar(self):
            return None

    resultado = ConsultarMetodologia(Catalogo(), FontesIndisponiveis(), SemRegistro()).executar()
    assert resultado.versao == 1
    assert resultado.fontes == ()
    assert resultado.atualizacao == Atualizacao(None, None, None)

from pathlib import Path

from canavis_api.dominio.indicadores import Nivel
from canavis_api.repositorios.gold_duckdb import GoldDuckDB
from canavis_api.repositorios.indicadores_duckdb import IndicadoresDuckDB

DADOS = Path(__file__).resolve().parents[3] / "data" / "processed"
repositorio = IndicadoresDuckDB(GoldDuckDB(DADOS))


def test_territorios_uf():
    ufs = repositorio.territorios(Nivel.UF, None)
    assert len(ufs) == 27
    pb = next(t for t in ufs if t.territorio_id == "uf:25")
    assert (pb.nome, pb.nivel, pb.uf, pb.tier) == ("Paraíba", "uf", "PB", "media escala")


def test_territorios_filtra_por_uf_e_ordena_por_nome():
    municipios = repositorio.territorios(Nivel.MUNICIPIO, "25")
    assert municipios and all(t.uf == "PB" and t.nivel == "municipio" for t in municipios)
    assert municipios[0].nome == "Água Branca - PB"


def test_territorios_sem_filtro():
    assert len(repositorio.territorios(None, None)) == 273


def test_fontes_e_anos():
    assert {f.fonte_id for f in repositorio.fontes_gold()} == {
        "ibge_pam_1612",
        "conab_cana",
        "anp_vendas_etanol",
    }
    anos = repositorio.anos_presentes()
    assert ("ibge_pam_1612", 2023) in anos and ("ibge_pam_1612", 2024) not in anos


def test_situacao_ultimo_levantamento():
    assert repositorio.situacao_ultimo_levantamento("conab_cana") == "PREVISAO"
    assert repositorio.situacao_ultimo_levantamento("ibge_pam_1612") is None


def test_quebra_devolve_o_ano_candidato_e_nao_o_sinalizador():
    assert repositorio.quebra("uf:25", Nivel.UF, 2023) == (2013, False)
    assert repositorio.quebra("uf:25", Nivel.UF, 2013) is None
    assert repositorio.quebra("uf:25", Nivel.UF, 2005) is None

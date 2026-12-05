from pathlib import Path

import pytest

from canavis_api.dominio.erros import ConsultaDemorada, DadosIndisponiveis
from canavis_api.repositorios.gold_duckdb import VIEWS, GoldDuckDB

DADOS = Path(__file__).resolve().parents[3] / "data" / "processed"
PESADA = "SELECT count(*) FROM range(100000000000) AS a, range(1000000) AS b"


def test_views_leem_os_parquet():
    gold = GoldDuckDB(DADOS)
    for view in VIEWS:
        assert gold.executar(f"SELECT count(*) FROM {view}")[0][0] > 0


def test_parametros_sao_vinculados():
    linhas = GoldDuckDB(DADOS).executar(
        "SELECT nome_territorio FROM v_dim_territorio WHERE territorio_id = ?", ["uf:25"]
    )
    assert linhas == [("Paraíba",)]
    assert (
        GoldDuckDB(DADOS).executar(
            "SELECT nome_territorio FROM v_dim_territorio WHERE territorio_id = ?",
            ["uf:25' OR '1'='1"],
        )
        == []
    )


def test_acesso_externo_bloqueado():
    externo = DADOS.parent / "external" / "bcb_sgs.parquet"
    with pytest.raises(DadosIndisponiveis):
        GoldDuckDB(DADOS).executar("SELECT * FROM read_parquet(?)", [str(externo)])


def test_configuracao_travada():
    with pytest.raises(DadosIndisponiveis):
        GoldDuckDB(DADOS).executar("SET enable_external_access=true")


def test_consulta_estoura_timeout():
    gold = GoldDuckDB(DADOS, timeout_s=0.3)
    with pytest.raises(ConsultaDemorada):
        gold.executar(PESADA)
    assert gold.executar("SELECT count(*) FROM v_dim_fonte")[0][0] == 3


def test_parquet_ausente(tmp_path):
    with pytest.raises(DadosIndisponiveis):
        GoldDuckDB(tmp_path).executar("SELECT 1")


def test_nova_tentativa_apos_ausencia(tmp_path):
    gold = GoldDuckDB(tmp_path)
    with pytest.raises(DadosIndisponiveis):
        gold.executar("SELECT 1")
    for nome in VIEWS.values():
        (tmp_path / nome).write_bytes((DADOS / nome).read_bytes())
    assert gold.executar("SELECT count(*) FROM v_dim_fonte")[0][0] == 3


def test_parquet_corrompido(tmp_path):
    for nome in VIEWS.values():
        (tmp_path / nome).write_text("lixo")
    with pytest.raises(DadosIndisponiveis):
        GoldDuckDB(tmp_path).executar("SELECT 1")


def test_caminho_com_aspas(tmp_path):
    pasta = tmp_path / "d'ados"
    pasta.mkdir()
    for nome in VIEWS.values():
        (pasta / nome).write_bytes((DADOS / nome).read_bytes())
    assert GoldDuckDB(pasta).executar("SELECT count(*) FROM v_dim_fonte")[0][0] == 3

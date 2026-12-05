import json
from datetime import UTC, datetime, timedelta, timezone

import pandas as pd

from canavis import storage
from canavis.pipeline import construcao

INSTANTE = datetime(2026, 12, 2, 23, 34, 47, tzinfo=UTC)


def _relogio(instante=INSTANTE):
    return lambda: instante


def test_formata_o_instante_em_utc_sem_depender_do_fuso_de_entrada():
    brasilia = datetime(2026, 12, 2, 20, 34, 47, tzinfo=timezone(timedelta(hours=-3)))
    assert construcao.formatar_instante(brasilia) == "2026-12-02T23:34:47Z"


def test_registra_a_construcao_com_o_relogio_injetado(tmp_path):
    quadro = pd.DataFrame({"a": [1, 2, 3]})
    caminho = storage.write(quadro, tmp_path, "fato_teste")
    arquivo = construcao.registrar_construcao(
        tmp_path,
        {"fato_teste": caminho},
        {"fato_teste": 3},
        {"ibge_pam": "2026-09-20T10:00:00Z"},
        _relogio(),
    )
    conteudo = json.loads(arquivo.read_text(encoding="utf-8"))
    assert arquivo.name == construcao.ARQUIVO_CONSTRUCAO
    assert conteudo["construido_em"] == "2026-12-02T23:34:47Z"
    assert conteudo["coletas"] == {"ibge_pam": "2026-09-20T10:00:00Z"}
    assert conteudo["tabelas"]["fato_teste"]["linhas"] == 3
    assert conteudo["tabelas"]["fato_teste"]["sha256"] == construcao.sha256_de(caminho)


def test_o_registro_repete_o_mesmo_texto_com_o_mesmo_relogio(tmp_path):
    caminho = storage.write(pd.DataFrame({"a": [1]}), tmp_path, "fato_teste")
    args = (tmp_path, {"fato_teste": caminho}, {"fato_teste": 1}, {})
    primeiro = construcao.registrar_construcao(*args, _relogio()).read_text(encoding="utf-8")
    segundo = construcao.registrar_construcao(*args, _relogio()).read_text(encoding="utf-8")
    assert primeiro == segundo


def test_registra_a_coleta_de_cada_fonte_sem_apagar_as_anteriores(tmp_path):
    construcao.registrar_coletas(tmp_path, ["ibge_pam"], _relogio())
    depois = INSTANTE + timedelta(days=1)
    construcao.registrar_coletas(tmp_path, ["conab_cana"], _relogio(depois))
    assert construcao.ler_coletas(tmp_path) == {
        "conab_cana": "2026-12-03T23:34:47Z",
        "ibge_pam": "2026-12-02T23:34:47Z",
    }


def test_sem_registro_de_coletas_devolve_vazio(tmp_path):
    assert construcao.ler_coletas(tmp_path) == {}
